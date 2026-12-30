using System;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Text.RegularExpressions;
using System.Windows.Forms;
[assembly: AssemblyVersion("1.7.0.0")]
[assembly: AssemblyFileVersion("1.7.0.0")]
[assembly: AssemblyProduct("Relay")]
class Relay {
 static string host, page;
 static DateTime last=DateTime.UtcNow;
 static readonly Semaphore slots=new Semaphore(32,32);
 static string RequestPath(Stream stream){
  var input=new StringBuilder();
  var deadline=Stopwatch.StartNew();
  while(input.Length<16384 && deadline.ElapsedMilliseconds<4000){
   int b=stream.ReadByte();
   if(b<0)return null;
   input.Append((char)b);
   int n=input.Length;
   if(b!=10||n<4||input[n-4]!='\r'||input[n-3]!='\n'||input[n-2]!='\r')continue;
   var lines=input.ToString().Split(new[]{"\r\n"},StringSplitOptions.None);
   var request=lines[0].Split(' ');
   if(request.Length!=3||request[0]!="GET"||!request[2].StartsWith("HTTP/1."))return null;
   bool found=false;
   for(int i=1;i<lines.Length-2;i++){
    int j=lines[i].IndexOf(':');if(j<1)return null;
    string key=lines[i].Substring(0,j).Trim().ToLowerInvariant(),value=lines[i].Substring(j+1).Trim();
    if(key=="host"){if(found||!String.Equals(value,host,StringComparison.OrdinalIgnoreCase))return null;found=true;}
    if(key=="sec-fetch-site"&&value!="same-origin"&&value!="none")return null;
    if(key=="origin"&&value!="http://"+host)return null;
   }
   return found?request[1]:null;
  }
  return null;
 }
 static string ReadListing(string url){
  const int limit=8*1024*1024;
  var original=new Uri(url);
  var uri=original;
  for(int hop=0;hop<=3;hop++){
   var req=(HttpWebRequest)WebRequest.Create(uri);
   req.AllowAutoRedirect=false;req.Timeout=10000;req.ReadWriteTimeout=8000;
   req.UserAgent="Relay/1.0 desktop viewer";
   using(var response=(HttpWebResponse)req.GetResponse()){
    if((int)response.StatusCode>=300&&(int)response.StatusCode<400){
     Uri next;
     if(!Uri.TryCreate(uri,response.Headers["Location"],out next)||next.Scheme!="https"||
       next.Host!=original.Host||!next.IsDefaultPort||next.UserInfo!="")throw new InvalidDataException();
     uri=next;continue;
    }
    if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>limit)throw new InvalidDataException();
    using(var source=response.GetResponseStream())
    using(var output=new MemoryStream()){
     byte[] buffer=new byte[32768];int n;
     while((n=source.Read(buffer,0,buffer.Length))>0){
      if(output.Length+n>limit)throw new InvalidDataException();
      output.Write(buffer,0,n);
     }
     return Encoding.UTF8.GetString(output.ToArray());
    }
   }
  }
  throw new InvalidDataException();
 }
 static void Serve(object client){
 using(var c=(TcpClient)client)try{
 c.ReceiveTimeout=4000;
 c.SendTimeout=4000;
 var s=c.GetStream();
 string path=RequestPath(s);
 if(path==null)return;
 string data="", type="text/plain";
 if(path=="/art"){} else if(path=="/"){data=page;type="text/html";}
 else if(path=="/metrics")data=Meter.Read();
 else if(path=="/ping")last=DateTime.UtcNow;
 else{
 string url=path=="/subs"?"https://badges.news/badges/active/":path=="/drops"?"https://twitchdrops.app/":path=="/free"?"https://badges.news/badges/free/":Regex.IsMatch(path,@"^/badge/[a-z0-9-]{1,160}/$")?"https://badges.news"+path:Regex.IsMatch(path,@"^/game/[a-z0-9-]{1,160}$")?"https://twitchdrops.app"+path:null;
 if(path=="/directory")url="https://twitchtracker.com/channels/live";
 if(path=="/games")url="https://twitchtracker.com/games/live";
 if(Regex.IsMatch(path,@"^/games/[0-9]{1,3}$"))url="https://twitchtracker.com/games/live?page="+path.Substring(7);
 if(Regex.IsMatch(path,@"^/matches/[a-zA-Z0-9_]{2,25}$"))url="https://www.twitchmetrics.net/search?q="+path.Substring(9);
 if(Regex.IsMatch(path,@"^/profiles/[a-z0-9_]{1,25}(,[a-z0-9_]{1,25}){0,14}$"))url="https://api.ivr.fi/v2/twitch/user?login="+path.Substring(10);
 if(Regex.IsMatch(path,@"^/directory/[0-9]{1,3}$"))url="https://twitchtracker.com/channels/live?page="+path.Substring(11);
 if(Regex.IsMatch(path,@"^/category/[a-z0-9-]{1,120}$"))url="https://www.twitchmetrics.net/search/game?q="+path.Substring(10).Replace("-","+");
 if(Regex.IsMatch(path,@"^/rank/[0-9]{1,15}-[a-z0-9-]{1,150}$"))url="https://www.twitchmetrics.net/g/"+path.Substring(6);
 if(Regex.IsMatch(path,@"^/gameLive/[0-9]{1,15}$"))url="https://twitchtracker.com/games/"+path.Substring(10);
 if(url==null)return;
 data=ReadListing(url);
 }
 var bytes=Encoding.UTF8.GetBytes(data);
 if(path=="/art"){type="image/png";using(var art=typeof(Relay).Assembly.GetManifestResourceStream("wallpaper")){using(var memory=new MemoryStream()){art.CopyTo(memory);bytes=memory.ToArray();}}}
 string policy="";
 if(type=="text/html"){
  var random=new byte[24];
  using(var rng=System.Security.Cryptography.RandomNumberGenerator.Create())rng.GetBytes(random);
  string nonce=Convert.ToBase64String(random);
  bytes=Encoding.UTF8.GetBytes(data.Replace("<script>","<script nonce='"+nonce+"'>"));
  policy="Content-Security-Policy: base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; script-src 'nonce-"+nonce+"' https://player.twitch.tv https://www.youtube.com https://s.ytimg.com; frame-src https://*.twitch.tv https://*.youtube.com https://*.youtube-nocookie.com; worker-src 'none'\r\n";
 }
 var header=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nConnection: close\r\nReferrer-Policy: strict-origin-when-cross-origin\r\n"+policy+"Content-Type: "+type+"; charset=utf-8\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nCache-Control: no-store\r\nContent-Length: "+bytes.Length+"\r\n\r\n");
 s.Write(header,0,header.Length);s.Write(bytes,0,bytes.Length);
 }catch(Exception){}
 }
 internal static byte[] Resource(string name){
  using(var s=typeof(Relay).Assembly.GetManifestResourceStream(name))
  using(var memory=new MemoryStream()){s.CopyTo(memory);return memory.ToArray();}
 }
 internal static void Install(string path,string name){
  string file=Path.Combine(path,name);
  byte[] bytes=Resource(name);
  if(!File.Exists(file)||!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(file),bytes))File.WriteAllBytes(file,bytes);
 }
 [DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr mode);
 [STAThread] static void Main(string[] args){
 try{
 AppDomain.CurrentDomain.AssemblyResolve+=delegate(object o,ResolveEventArgs e){
 string name=new AssemblyName(e.Name).Name;
 return name=="NAudio.Core"||name=="NAudio.Wasapi"||name=="Microsoft.Web.WebView2.Core"||name=="Microsoft.Web.WebView2.WinForms"?Assembly.Load(Resource(name+".dll")):null;
 };
 try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}
 ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
 using(var r=new StreamReader(typeof(Relay).Assembly.GetManifestResourceStream("ui")))page=r.ReadToEnd().Replace("__RELAY_VERSION__",typeof(Relay).Assembly.GetName().Version.ToString(3));
 int port=args.Length>0&&args[0]=="--test"?48642:48643;
#if VERIFY
 port=48644;
#endif
 host="localhost:"+port;
 var server=new TcpListener(IPAddress.Loopback,port);
 NativeWindow mainWindow=null;
 using(var mutex=new Mutex(false,"Local\\RelayNative"+port)){
 if(!mutex.WaitOne(0))return;
 server.Start();
 if(port==48642 && args.Length==2)Meter.root=int.Parse(args[1]);
 Thread pump=new Thread(delegate(){
 try{while(true){
  var client=server.AcceptTcpClient();
  if(!slots.WaitOne(0)){client.Close();continue;}
  if(!ThreadPool.QueueUserWorkItem(o=>{try{Serve(o);}finally{slots.Release();}},client)){client.Close();slots.Release();}
 }}
 catch(SocketException){}catch(ObjectDisposedException){}
 });
 pump.IsBackground=true;pump.Start();
 if(port==48642){while((DateTime.UtcNow-last).TotalMinutes<4)Thread.Sleep(500);}
 else{
 Application.EnableVisualStyles();
 Application.SetCompatibleTextRenderingDefault(false);
 Application.Run(mainWindow=new NativeWindow("http://"+host+"/"));
 }
 server.Stop();mutex.ReleaseMutex();}
 if(mainWindow!=null)mainWindow.FinishUpdate();
 }catch(Exception e){
#if VERIFY
 File.WriteAllText("native-error.txt",e.ToString());
#else
 MessageBox.Show(e.Message,"Relay");
#endif
 }}
}

