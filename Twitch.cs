using System;
using System.IO;
using System.Text;
using System.Net;
using System.Collections.Generic;
using System.Collections.Specialized;
using System.Web.Script.Serialization;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Threading;

sealed class Twitch {
 const string auth="https://id.twitch.tv/oauth2/",scope="user:read:follows";
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly SemaphoreSlim gate=new SemaphoreSlim(1);
 readonly string file;
 public const string AppId="YOUR_TWITCH_PUBLIC_CLIENT_ID";
 string client,token,refresh,login,uid,device,pending;
 DateTime checkedAt,nextPoll,expires;
 int interval;
 public Twitch(string home){
  file=Path.Combine(home,"twitch.bin");
  try{
   var data=Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(file),null,DataProtectionScope.CurrentUser)).Split('\n');
   client=data[0];token=data[1];refresh=data[2];
  }catch{token=null;}
 }
 void Clear(){
  token=login=uid=refresh=device=null;
  if(File.Exists(file))File.Delete(file);
 }
 static string S(Dictionary<string,object> d,string name){
  return d.ContainsKey(name)?Convert.ToString(d[name]):"";
 }
 static string E(string value){return Uri.EscapeDataString(value);}
 class Request:WebClient{
  protected override WebRequest GetWebRequest(Uri u){
   var r=(HttpWebRequest)base.GetWebRequest(u);r.Timeout=12000;r.AllowAutoRedirect=false;return r;
  }
 }
 Dictionary<string,object> Call(string url,NameValueCollection form=null,bool signed=false){
  using(var wc=new Request()){
   wc.Encoding=Encoding.UTF8;
   if(signed){wc.Headers["Authorization"]="Bearer "+token;wc.Headers["Client-Id"]=client;}
   string data;
   try{data=form==null?wc.DownloadString(url):Encoding.UTF8.GetString(wc.UploadValues(url,form));}
   catch(WebException e){
    var r=e.Response as HttpWebResponse;
    if(r==null)throw;
    using(r)using(var reader=new StreamReader(r.GetResponseStream())){
     string body=reader.ReadToEnd();
     if(body.Contains("authorization_pending"))return new Dictionary<string,object>{{"waiting",true}};
     if(r.StatusCode==HttpStatusCode.Unauthorized)throw new UnauthorizedAccessException();
     if(r.StatusCode==HttpStatusCode.BadRequest&&url==auth+"token"&&form["grant_type"]=="refresh_token")throw new UnauthorizedAccessException();
     throw;
    }
   }
   return json.Deserialize<Dictionary<string,object>>(data);
  }
 }
 void Store(Dictionary<string,object> d,string id){
  string bearer=S(d,"access_token"),renew=S(d,"refresh_token");
  if(bearer==""||renew=="")throw new InvalidDataException();
  client=id;token=bearer;refresh=renew;checkedAt=DateTime.MinValue;
  var bytes=Encoding.UTF8.GetBytes(client+"\n"+token+"\n"+refresh);
  File.WriteAllBytes(file,ProtectedData.Protect(bytes,null,DataProtectionScope.CurrentUser));
 }
 void Validate(){
  if(token==null||DateTime.UtcNow<checkedAt)return;
  Dictionary<string,object> v;
  try{v=Call("https://id.twitch.tv/oauth2/validate",null,true);}
  catch(UnauthorizedAccessException){
   Store(Call(auth+"token",new NameValueCollection{{"client_id",client},{"grant_type","refresh_token"},{"refresh_token",refresh}}),client);
   v=Call("https://id.twitch.tv/oauth2/validate",null,true);
  }
  if(S(v,"client_id")!=client||S(v,"user_id")==""||!json.Serialize(v["scopes"]).Contains(scope))throw new UnauthorizedAccessException();
  uid=S(v,"user_id");login=S(v,"login");
  checkedAt=DateTime.UtcNow.AddSeconds(Math.Max(1,Math.Min(3450,Convert.ToInt32(v["expires_in"])-60)));
 }
 object Handle(Dictionary<string,object> d){
  string op=S(d,"op"),arg=S(d,"value"),cursor=S(d,"cursor");
  if(op=="disconnect"){Clear();return new{login=""};}
  if(op=="begin"){
   arg=AppId;
   if(!Regex.IsMatch(arg,"^[a-zA-Z0-9]{10,64}$"))return new{error="Enter a public Twitch Client ID."};
   var a=Call(auth+"device",new NameValueCollection{{"client_id",arg},{"scopes",scope}});
   pending=arg;device=S(a,"device_code");interval=Math.Max(5,Convert.ToInt32(a["interval"]));
   nextPoll=DateTime.UtcNow.AddSeconds(interval);expires=DateTime.UtcNow.AddSeconds(Convert.ToInt32(a["expires_in"]));
   return new{code=S(a,"user_code"),interval=interval};
  }
  if(op=="poll"){
   if(device==null||DateTime.UtcNow>=expires)return new{error="Code expired. Start again."};
   if(DateTime.UtcNow<nextPoll)return new{waiting=true};
   nextPoll=DateTime.UtcNow.AddSeconds(interval);
   var a=Call(auth+"token",new NameValueCollection{{"client_id",pending},{"scopes",scope},{"device_code",device},{"grant_type","urn:ietf:params:oauth:grant-type:device_code"}});
   if(a.ContainsKey("waiting"))return new{waiting=true};
   device=null;Store(a,pending);
  }
  Validate();
  if(op=="status"||op=="poll")return new{login=login,publicId=AppId};
  if(token==null)return new{error="Connect Twitch to load your follows."};
  string path;
  switch(op){
   case "topGames":path="games/top?first=60";break;
   case "findGames":path="search/categories?first=60&query="+E(arg);break;
   case "people":
    if(!Regex.IsMatch(arg,@"^[a-zA-Z0-9_]{1,25}(,[a-zA-Z0-9_]{1,25}){0,99}$"))throw new InvalidDataException();
    path="users?login="+arg.Replace(",","&login=");break;
   case "games":
    var titles=arg.Split('|');
    if(titles.Length>100||arg.Length>2000)throw new InvalidDataException();
    path="games?name="+string.Join("&name=",Array.ConvertAll(titles,E));break;
   case "game":
    var matches=Call("https://api.twitch.tv/helix/search/categories?first=30&query="+E(arg),null,true);
    string game="";
    foreach(Dictionary<string,object> row in (System.Collections.IEnumerable)matches["data"]){
     if(String.Equals(S(row,"name"),arg,StringComparison.OrdinalIgnoreCase)){game=S(row,"id");break;}
    }
    if(game=="")return new{data=new object[0]};
    path="streams?first=60&game_id="+E(game);break;
   case "live":path="streams?first=48";break;
   case "search":path="search/channels?first=40&query="+E(arg);break;
   case "following":path="channels/followed?first=100&user_id="+uid;break;
   case "online":path="streams/followed?first=100&user_id="+uid;break;
   default:throw new InvalidDataException();
  }
  if(cursor!="")path+="&after="+E(cursor);
  return Call("https://api.twitch.tv/helix/"+path,null,true);
 }
 public async Task<string> Respond(string request){
  if(request.Length>3500)return null;
  await gate.WaitAsync();
  try{
   var d=json.Deserialize<Dictionary<string,object>>(request);
   object result;
   try{result=await Task.Run(()=>Handle(d));}
   catch(UnauthorizedAccessException){Clear();result=new{error="Twitch authorization expired. Connect again.",expired=true};}
   catch{result=new{error=S(d,"op")=="begin"?"Twitch could not start authorization. Check the public Client ID.":"Twitch could not complete this request. Try again."};}
   return json.Serialize(new{relayId=S(d,"id"),result=result});
  }catch{return null;}finally{gate.Release();}
 }
}
