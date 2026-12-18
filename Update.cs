using System;
using System.IO;
using System.Net;
using System.Text;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Text.RegularExpressions;

sealed partial class NativeWindow {
 const string Feed="";
 internal class Manifest {
  public string version{get;set;} public string channel{get;set;} public string notes{get;set;} public string hash{get;set;} public string encrypted{get;set;} public string signature{get;set;}
  public int size{get;set;}
  public string Message(){return String.Join("\n","Relay1",channel,version,hash,encrypted,size.ToString(System.Globalization.CultureInfo.InvariantCulture),notes);}
  public bool Valid(string track){
   Version v;
   if(channel!=track||!Version.TryParse(version,out v)||v.ToString()!=version||notes==null||notes.Length>3000||size<1||size>67108864||!Regex.IsMatch(hash??"",@"\A[a-f0-9]{64}\z")||!Regex.IsMatch(encrypted??"",@"\A[a-f0-9]{64}\z"))return false;
   using(var rsa=new RSACryptoServiceProvider()){
    rsa.PersistKeyInCsp=false;
    rsa.FromXmlString(Encoding.ASCII.GetString(Relay.Resource("public.xml")).Trim());
    return rsa.VerifyData(Encoding.UTF8.GetBytes(Message()),"SHA256",Convert.FromBase64String(signature));
   }
  }
 }
 internal static string Digest(byte[] bytes){
  using(var h=SHA256.Create())return BitConverter.ToString(h.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
 }
 internal static byte[] Unlock(Manifest m,byte[] b){
  if(b.Length!=m.size||Digest(b)!=m.encrypted)throw new InvalidDataException();
  using(var aes=Aes.Create()){
   var iv=new byte[16];Array.Copy(b,iv,16);
   using(var d=aes.CreateDecryptor(Relay.Resource("distribution"),iv)){
    var plain=d.TransformFinalBlock(b,16,b.Length-16);
    if(Digest(plain)!=m.hash)throw new InvalidDataException();
    return plain;
   }
  }
 }
 Manifest offered;
 bool checking,installOnExit,restartUpdate;
 string staged;
 void Report(string state,int percent=0){
  if(IsDisposed||web.IsDisposed||web.CoreWebView2==null||web.CoreWebView2.Source!=origin)return;
  web.CoreWebView2.PostWebMessageAsJson(new JavaScriptSerializer().Serialize(new {update=state,percent=percent,version=offered==null?"":offered.version,notes=offered==null?"":offered.notes}));
 }
 async Task<byte[]> Fetch(string file,int limit,bool progress){
  if(string.IsNullOrEmpty(Feed)) throw new InvalidOperationException("Updates unavailable for source builds.");
  var req=(HttpWebRequest)WebRequest.Create(Feed+file);
  req.UserAgent="Relay-Desktop";req.AllowAutoRedirect=false;
  using(var timer=new System.Threading.Timer(_=>req.Abort(),null,progress?120000:20000,-1))
  using(var response=(HttpWebResponse)await req.GetResponseAsync())
  using(var stream=response.GetResponseStream())
  using(var output=new MemoryStream()){
   if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>limit)throw new InvalidDataException();
   byte[] buf=new byte[65536];int n,last=-1;
   while((n=await stream.ReadAsync(buf,0,buf.Length))>0){
    if(output.Length+n>limit||IsDisposed)throw new InvalidDataException();
    output.Write(buf,0,n);
    int pct=(int)(output.Length*100/limit);
    if(progress&&last!=pct){last=pct;Report("downloading",pct);}
   }
   return output.ToArray();
  }
 }
 async Task<Manifest> ReadTrack(string name){
  var bytes=await Fetch(name+".json",32768,false);
  var m=new JavaScriptSerializer().Deserialize<Manifest>(Encoding.UTF8.GetString(bytes).TrimStart('\uFEFF'));
  if(m==null||!m.Valid(name))throw new InvalidDataException();
  return m;
 }
 async void UpdateCommand(string action){
  if(action=="exit-off"){installOnExit=false;return;}
  if(action=="exit-on"){installOnExit=staged!=null;return;}
  if(checking)return;
  checking=true;
  try{
   if(action=="stable"||action=="beta"){
    Report("checking");
    var m=await ReadTrack("stable");
    if(action=="beta"){
     var test=await ReadTrack("beta");
     if(new Version(test.version)>new Version(m.version))m=test;
    }
    if(offered==null||offered.hash!=m.hash){staged=null;installOnExit=false;}
    offered=m;
    if(new Version(m.version)<=typeof(Relay).Assembly.GetName().Version){Report("current");return;}
    Report(staged==null?"available":"ready");return;
   }
   if(offered==null||new Version(offered.version)<=typeof(Relay).Assembly.GetName().Version)return;
   if(action=="download"){
    Report("downloading");
    var m=offered;
    var file=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Relay","Updates",m.hash+".exe");
    Directory.CreateDirectory(Path.GetDirectoryName(file));
    if(!File.Exists(file)||Digest(File.ReadAllBytes(file))!=m.hash){
     var data=await Fetch(m.encrypted+".bin",m.size,true);
     var plain=await Task.Run(()=>Unlock(m,data));
     File.WriteAllBytes(file,plain);
    }
    staged=file;
    try{
     foreach(string old in Directory.GetFiles(Path.GetDirectoryName(file),"*.exe"))
      if(old!=file&&Regex.IsMatch(Path.GetFileName(old),"^[0-9a-f]{64}[.]exe$")&&Digest(File.ReadAllBytes(old))==Path.GetFileNameWithoutExtension(old))File.Delete(old);
    }catch(IOException){}
    Report("ready");return;
   }
   if(staged==null)return;

   if(action=="install"){restartUpdate=true;Close();}
  }catch(Exception){Report("error");}finally{checking=false;}
 }
 internal void FinishUpdate(){
  if(!(restartUpdate||installOnExit)||staged==null)return;
  try{
   using(var locked=new FileStream(staged,FileMode.Open,FileAccess.Read,FileShare.Read)){
    if(locked.Length>67108864||!offered.Valid(offered.channel))throw new InvalidDataException();
    using(var ms=new MemoryStream()){
     locked.CopyTo(ms);if(Digest(ms.ToArray())!=offered.hash)throw new InvalidDataException();
    }
    Process.Start(new ProcessStartInfo(staged,"/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /NORESTARTAPPLICATIONS"+(restartUpdate?" /RELAYLAUNCH":"")){UseShellExecute=false});
   }
  }catch{MessageBox.Show("Could not start the verified update. Reopen Relay and check for updates again.","Relay");}
 }
}
