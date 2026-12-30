using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.WinForms;

sealed partial class NativeWindow {
 WebView2 youtubeView;
 int youtubeGeneration;
 string youtubeQuery;
 HashSet<string> youtubeSeen=new HashSet<string>();
 const string YoutubeRead=@"(()=>{
 const items=[], seen=new Set();


 const channelId=(href)=>{try {const u=new URL(href,location.href);return u.pathname.split('/')[1]?.startsWith('@')?'channel:'+u.pathname.split('/')[1]:null;}catch{return null;}};
 const channels=location.pathname==='/feed/channels';
 const cards=channels?document.querySelectorAll('ytd-channel-renderer,ytd-grid-channel-renderer'):document.querySelectorAll('ytd-video-renderer,ytd-rich-item-renderer,ytd-playlist-video-renderer,ytd-grid-video-renderer,ytd-playlist-renderer,ytd-grid-playlist-renderer,.yt-lockup-view-model,yt-lockup-view-model,ytd-channel-renderer,ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,ytd-grid-channel-renderer');
 for(const card of cards){
 const links=[...card.querySelectorAll('a[href]')];
 const ch=card.querySelector('ytd-channel-name a,#channel-name a,a#channel-title,a#main-link[href^=""/@""]');
 const cl=links.find(a=>channelId(a.href));
 if(channels){
  if(!cl)continue;
  const id=channelId(cl.href);
  if(seen.has(id))continue;
  let handle=id.slice(8);
  try{handle=decodeURIComponent(handle)}catch{}
  const read=selector=>card.querySelector(selector)?.textContent.trim()||'';
  const label=card.querySelector('#channel-title #text,ytd-channel-name #text,#channel-title yt-formatted-string,.yt-channel-name #text');
  let title=(label?.getAttribute('title')||label?.textContent||read('#channel-title')||cl.title||handle).trim().replace(/\s+/g,' ');
  const half=title.slice(0,Math.floor(title.length/2)).trim();
  if(!label&&half&&title===half+' '+half)title=half;
  const count=[read('#subscribers'),read('#subscriber-count'),read('#video-count')].find(v=>v&&!v.startsWith('@')&&/\d/.test(v)&&v.length<70)||'';
  const image=card.querySelector('#avatar img,#channel-thumbnail img,yt-img-shadow img,img');
  if(image)image.loading='eager';
  const avatar=[image?.currentSrc,image?.src,image?.getAttribute('data-src'),image?.srcset?.split(' ')[0]].map(v=>v?.replace(/^\/\//,'https://')).find(v=>/^https:\/\/[\w.-]+\.(ggpht|googleusercontent|ytimg)\.com\//i.test(v))||'';
  seen.add(id);items.push({id,title,channel:handle,handle:id,avatar,count});
  continue;
 }
 const video=links.find(a=>{try{let u=new URL(a.href);return u.searchParams.has('v')||u.pathname.startsWith('/shorts/');}catch{return false;}});
 const playlist=links.find(a=>{try{return new URL(a.href).searchParams.has('list');}catch{return false;}});
 let key=null, link=null;
 const isChannel=card.matches('ytd-channel-renderer,ytd-grid-channel-renderer,ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer');
 if(isChannel&&cl){key=channelId(cl.href);link=cl;}
 else if((location.pathname==='/feed/playlists'||card.matches('ytd-playlist-renderer,ytd-grid-playlist-renderer'))&&playlist){key='playlist:'+new URL(playlist.href).searchParams.get('list');link=playlist;}
 else if(video){let u=new URL(video.href);key=u.searchParams.get('v')||u.pathname.split('/')[2];link=video;}
 else if(playlist){key='playlist:'+new URL(playlist.href).searchParams.get('list');link=playlist;}
 if(!key||seen.has(key))continue;
 const t=card.querySelector('a.ytLockupMetadataViewModelTitle,a#video-title,#video-title-link,#video-title,a#playlist-title,.yt-lockup-metadata-view-model__title,.yt-lockup-metadata-view-model__title a,#channel-title,#main-link #channel-title');
 let title=(t?.getAttribute('title')||t?.textContent||link.getAttribute('title')||link.getAttribute('aria-label')||link.textContent||'').trim();
 if(!title||/^(?:Mix(?: - .*)?|[0-9:]+)$/i.test(title))continue;
 const avatar=[...card.querySelectorAll('img')].find(im=>/ggpht|googleusercontent/.test(im.src))||card.querySelector('yt-img-shadow#avatar img,#avatar img,#channel-thumbnail img,.yt-lockup-metadata-view-model__avatar img');
 const dur=card.querySelector('.ytBadgeShapeText,ytd-thumbnail-overlay-time-status-renderer #text,yt-thumbnail-overlay-badge-view-model .yt-badge-shape__text,.yt-badge-shape__text');
 const thumb=card.querySelector('ytd-thumbnail img,yt-thumbnail-view-model img');
 seen.add(key);
 const live=!!card.querySelector('ytd-badge-supported-renderer .badge-style-type-live-now,[overlay-style=LIVE],.yt-badge-shape--live,.ytBadgeShapeLive,.ytBadgeShapeThumbnailLive,[class*=badge-shape--live],.yt-badge-shape--thumbnail-live,[class*=LiveBadge]')||/^(live|live now|direkt|en directo)$/i.test(dur?.textContent?.trim());
 items.push({live,published:card.innerText.match(/[^\n]{0,20}(?:minutes? ago|hours? ago|minuter sedan|timmar sedan|timme sedan|today|idag)/i)?.[0]||'',short:link.pathname.startsWith('/shorts/'),id:key,title,handle:cl?channelId(cl.href):null,channel:(ch?.textContent?.trim()||links.find(a=>channelId(a.href)&&a.textContent.trim())?.textContent||'').trim(),avatar:avatar?.currentSrc||avatar?.src||'',duration:(dur?.textContent||'').trim(),thumbnail:thumb?.currentSrc||thumb?.src||''});
 }
 const pics=new Map();
 for(const x of items)if(x.handle&&/^https:/.test(x.avatar))pics.set(x.handle,x.avatar);
 for(const x of items)if(!/^https:/.test(x.avatar)&&pics.has(x.handle))x.avatar=pics.get(x.handle);
 return {items,premium:document.querySelector('ytd-topbar-logo-renderer [aria-label*=Premium], ytd-topbar-logo-renderer [title*=Premium]')?true:null,more:!!document.querySelector('ytd-continuation-item-renderer,yt-continuation-item-view-model')};
 })()";
 static async Task CompleteCreator(Dictionary<string,object> item){
  string id=Convert.ToString(item["id"]);
  if(!System.Text.RegularExpressions.Regex.IsMatch(id,@"^[A-Za-z0-9_-]{11}$")||!String.IsNullOrWhiteSpace(Convert.ToString(item["channel"])))return;
  try{
   using(var client=new System.Net.WebClient()){
    client.Encoding=System.Text.Encoding.UTF8;
    var read=client.DownloadStringTaskAsync("https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D"+id);
    if(await Task.WhenAny(read,Task.Delay(3200))!=read){client.CancelAsync();return;}
    var o=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(await read);
    item["channel"]=o["author_name"];item["title"]=o["title"];
    var u=new Uri(Convert.ToString(o["author_url"]));
    if(u.Host=="www.youtube.com"||u.Host=="youtube.com")item["authorUrl"]=u.AbsoluteUri;
    if(u.AbsolutePath.StartsWith("/@"))item["handle"]="channel:"+u.AbsolutePath.Substring(1);
   }
  }catch{}
 }
 static async Task FillPicture(Dictionary<string,object> row){
  if(!row.ContainsKey("authorUrl")||Convert.ToString(row["avatar"]).StartsWith("https://"))return;
  try{
   var url=new Uri(Convert.ToString(row["authorUrl"]));
   if(url.Scheme!="https"||!url.IsDefaultPort||!(url.AbsolutePath.StartsWith("/channel/")||url.AbsolutePath.StartsWith("/@")))return;
   var request=(System.Net.HttpWebRequest)System.Net.WebRequest.Create(url);
   request.AllowAutoRedirect=false;request.UserAgent="Relay Desktop/1.5";
   request.AutomaticDecompression=System.Net.DecompressionMethods.GZip;
   using(var limit=new System.Threading.Timer(o=>request.Abort(),null,2000,-1))
   using(var response=await request.GetResponseAsync())
   using(var reader=new System.IO.StreamReader(response.GetResponseStream())){
    var buffer=new char[380000];
    string head=new string(buffer,0,await reader.ReadBlockAsync(buffer,0,buffer.Length));
    var m=System.Text.RegularExpressions.Regex.Match(head,@"<meta[^>]+property=""og:image""[^>]+content=""(https://[^""]+)""");
    if(m.Success)row["avatar"]=System.Net.WebUtility.HtmlDecode(m.Groups[1].Value);
   }
  }catch{}
 }
 internal async void YoutubeSearch(string json){
 var ser=new JavaScriptSerializer(); object id=null;
 try{
 var request=ser.Deserialize<Dictionary<string,object>>(json);
 id=request["id"]; string q=Convert.ToString(request["q"]);
 bool more=request.ContainsKey("more")&&Convert.ToBoolean(request["more"]);
 int generation=++youtubeGeneration;
 if(youtubeView==null||youtubeView.CoreWebView2==null){
 if(youtubeView!=null)youtubeView.Dispose();
 youtubeView=new WebView2{Visible=true,Width=1280,Height=900,TabStop=false};
 Controls.Add(youtubeView);youtubeView.SendToBack();youtubeView.CoreWebView2InitializationCompleted+=(sender,args)=>{if(args.IsSuccess)((WebView2)sender).CoreWebView2.IsMuted=true;};
 await youtubeView.EnsureCoreWebView2Async(env);if(generation!=youtubeGeneration)return;
 youtubeView.CoreWebView2.Settings.IsWebMessageEnabled=false;
 youtubeView.CoreWebView2.NavigationStarting+=(s,e)=>{if(!YtOrigin(e.Uri))e.Cancel=true;};
 youtubeView.CoreWebView2.DownloadStarting+=(s,e)=>{e.Cancel=true;};
 youtubeView.CoreWebView2.Settings.AreDevToolsEnabled=false;
 youtubeView.CoreWebView2.NewWindowRequested+=(s,e)=>{e.Handled=true;};
 }
 if(generation!=youtubeGeneration)return;
 var core=youtubeView.CoreWebView2;
 bool append=more&&youtubeQuery==q;
 if(!append){
 youtubeQuery=q; youtubeSeen.Clear();
 string url=q==":channels"?"https://www.youtube.com/feed/channels":(q==":subscriptions"||q==":live")?"https://www.youtube.com/feed/subscriptions":
 q==":playlists"?"https://www.youtube.com/feed/playlists":
 q==":home"?"https://www.youtube.com/":
 q.StartsWith(":playlist:")?"https://www.youtube.com/playlist?list="+Uri.EscapeDataString(q.Substring(10)):
 q.StartsWith(":channel:")?"https://www.youtube.com/"+Uri.EscapeDataString(Uri.UnescapeDataString(q.Substring(9))).Replace("%40","@"):
 "https://www.youtube.com/results?search_query="+Uri.EscapeDataString(q);
 core.Navigate(url);
 }else{
 await core.ExecuteScriptAsync("window.scrollTo(0,document.documentElement.scrollHeight)");
 }
 Dictionary<string,object> parsed=null;
 System.Collections.IList fresh=null;
 for(int i=0;i<30;i++){
 await Task.Delay(500);
 if(IsDisposed||generation!=youtubeGeneration)return;
 if(!core.Source.StartsWith("https://www.youtube.com/",StringComparison.OrdinalIgnoreCase))continue;
 if(q==":channels"&&!core.Source.StartsWith("https://www.youtube.com/feed/channels"))continue;
 string result=await core.ExecuteScriptAsync(YoutubeRead);
 if(result=="null")continue;
 parsed=ser.Deserialize<Dictionary<string,object>>(result);
 var all=parsed["items"] as System.Collections.IList;
 var list=new List<object>();
 if(all!=null)foreach(object entry in all){
 var item=entry as Dictionary<string,object>;
 if(item==null)continue;
 string key=Convert.ToString(item["id"]);
 if(q==":channels"&&key.StartsWith("channel:@")&&Convert.ToString(item["avatar"])=="")item["authorUrl"]="https://www.youtube.com/"+key.Substring(8);
 if(q==":channels"&&!key.StartsWith("channel:"))continue;
 if(q!=":channels"&&key.StartsWith("channel:"))continue;
 if(q==":live"&&(!item.ContainsKey("live")||!Convert.ToBoolean(item["live"])))continue;
 if(!youtubeSeen.Contains(key))list.Add(item);
 }
 fresh=list;
 if(list.Count>0&&i>=2){
 var jobs=new List<Task>();foreach(Dictionary<string,object> item in list)if(jobs.Count<18&&String.IsNullOrWhiteSpace(Convert.ToString(item["channel"])))jobs.Add(CompleteCreator(item));
 {

 var end=await core.ExecuteScriptAsync("document.documentElement.scrollHeight");
 int height;
 if(int.TryParse(end,out height)){
 int start=q==":channels"?Math.Max(0,height-18000):Math.Max(0,height-8000);
 for(int pos=start;pos<height-700;pos+=750){
 if(generation!=youtubeGeneration)return;
 await core.ExecuteScriptAsync("window.scrollTo(0,"+pos+")");
 await Task.Delay(q==":channels"?160:105);
 }
 }
 await Task.Delay(250);
 if(generation!=youtubeGeneration)return;
 var updated=await core.ExecuteScriptAsync(YoutubeRead);
 if(updated!="null"){
 var meta=ser.Deserialize<Dictionary<string,object>>(updated)["items"] as System.Collections.IList;
 if(meta!=null)foreach(Dictionary<string,object> row in meta){
 var img=Convert.ToString(row["avatar"]);
 if(!img.StartsWith("https://"))continue;
 foreach(Dictionary<string,object> item in list)if(Equals(row["id"],item["id"]))item["avatar"]=img;
 }
 }
 }
 await Task.WhenAll(jobs);
 var byAuthor=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
 var byName=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
 foreach(Dictionary<string,object> row in list){
  string author=Convert.ToString(row["handle"]),pic=Convert.ToString(row["avatar"]);
  if(author.Length>0&&pic.StartsWith("https://"))byAuthor[author]=pic;
  string display=Convert.ToString(row["channel"]);
  if(display.Length>0&&pic.StartsWith("https://")){
    if(!byName.ContainsKey(display))byName[display]=pic;
    else if(byName[display].Split('=')[0]!=pic.Split('=')[0])byName[display]="";
  }
 }
 foreach(Dictionary<string,object> row in list){
  string pic;
  if(!Convert.ToString(row["avatar"]).StartsWith("https://")&&(byAuthor.TryGetValue(Convert.ToString(row["handle"]),out pic)||byName.TryGetValue(Convert.ToString(row["channel"]),out pic)))row["avatar"]=pic;
 }
 var photos=new List<Task>();
 foreach(Dictionary<string,object> row in list)if(photos.Count<4&&row.ContainsKey("authorUrl")&&!Convert.ToString(row["avatar"]).StartsWith("https://"))photos.Add(FillPicture(row));
 await Task.WhenAll(photos);
 break;
 }
 if(q==":live"&&i==6)break;
 if(append&&i==8)await core.ExecuteScriptAsync("window.scrollTo(0,document.documentElement.scrollHeight)");
 }
 if(generation!=youtubeGeneration)return;
 if(fresh!=null)foreach(Dictionary<string,object> item in fresh){item.Remove("authorUrl");youtubeSeen.Add(Convert.ToString(item["id"]));}
 await YtStatus(false);YoutubeReply(ser,id,fresh??new object[0],youtubeSeen.Count==0?q==":live"?"No live subscriptions found. Sign in or refresh later.":"No results available. YouTube may require sign-in or consent.":null,parsed!=null?parsed["premium"]:null,parsed!=null&&Convert.ToBoolean(parsed["more"]));
 }catch(Exception e){YoutubeReply(ser,id,new object[0],e.Message,null,false);}
 }
 void YoutubeReply(JavaScriptSerializer ser,object id,object items,string error,object premium,bool more){
 try{
 if(!IsDisposed&&web.CoreWebView2!=null&&web.CoreWebView2.Source==origin)
 web.CoreWebView2.ExecuteScriptAsync("window.ytResults&&window.ytResults.apply(null,"+ser.Serialize(new object[]{id,items,error,premium,more})+")");
 }catch(InvalidOperationException){}
 }
}
