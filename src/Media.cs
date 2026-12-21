using System;
using System.Collections.Generic;
using System.Drawing;
using System.Web.Script.Serialization;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;

sealed partial class NativeWindow {
 class Slot {public WebView2 view; public string path; public Rectangle rect; public int sound; public bool paused; public int generation;}
 readonly Dictionary<string,Slot> slots=new Dictionary<string,Slot>();
 readonly JavaScriptSerializer mediaJson=new JavaScriptSerializer();
 void ReplyMedia(object data){
  if(!IsDisposed&&web.CoreWebView2.Source==origin)web.CoreWebView2.PostWebMessageAsJson(mediaJson.Serialize(data));
 }
 void PlaceMedia(Slot slot){
  var v=slot.view;
  if(v.IsDisposed||v.CoreWebView2==null)return;
  var r=Rectangle.Intersect(web.Bounds,slot.rect);
  if(r.Width<90||r.Height<60||accountPanel!=null||insideCount>0||drawerId!=0){v.Hide();return;}
  v.Bounds=r;v.Show();v.BringToFront();
 }
 async Task WatchMedia(string key,Slot slot){
  var v=slot.view;
  var c=v.CoreWebView2;
  int generation=-1;string previous="";bool adjusted=false;
  while(!v.IsDisposed&&!IsDisposed){
   await Task.Delay(key=="pulse"?5000:key=="feed"||key=="shorts"?450:1200);
   if(v.IsDisposed||IsDisposed)return;
   if(key=="feed"||key=="shorts"){
    if(slot.paused||!v.Visible)continue;
    if(generation!=slot.generation){previous="";generation=slot.generation;}
    try{
     var report=await FeedSound(slot);
     if(key=="feed"&&report!=null&&report!="null"&&report!=previous&&!v.IsDisposed&&!slot.paused){
      var info=mediaJson.Deserialize<Dictionary<string,object>>(report);
      info["slot"]=key;ReplyMedia(info);previous=report;
     }
    }catch(System.Runtime.InteropServices.COMException){}
    continue;
   }
   if(key=="pulse"){
    if(!c.Source.StartsWith("https://www.twitch.tv/drops/"))continue;
    string status=await c.ExecuteScriptAsync(@"(()=>{
     const bell=document.querySelector('[data-a-target=notifications-button],[data-test-selector=notifications-button]');
     const badge=bell?.querySelector('[class*=badge i],[data-a-target*=count i]')||bell;
     const count=badge?.innerText?.match(/\d+/)?.[0]||'';
     const drops=[...document.querySelectorAll('button:not(:disabled)')].filter(b=>/^(claim( now| drop| reward)?|hämta( nu)?|lös in)$/i.test(b.innerText.trim())).map(b=>b.parentElement.parentElement.innerText.slice(0,100));
     const profile=document.querySelector('[data-a-target=user-menu-toggle]');
     if(profile&&!window.relayChecked){profile.click();window.relayChecked=true}
     const viewer=document.querySelector('[data-a-target=user-display-name],[data-a-target=user-menu-display-name]')?.innerText.trim()||document.querySelector('[data-a-target=user-menu-item-channel]')?.getAttribute('href')?.split('/')[1]||'';
     const claimed=[...document.querySelectorAll('main [data-test-selector*=claimed],main [class*=claimed-reward i]')].filter(n=>!/unclaimed/i.test(n.className+' '+n.getAttribute('data-test-selector'))).flatMap(n=>[...n.querySelectorAll('img[alt]')].map(i=>i.alt)).filter(Boolean);
     return {alertData:true,count,viewer,claimed,drops:drops.join('|')};
    })()");
    if(status!="null"&&!v.IsDisposed&&status!=previous){ReplyMedia(mediaJson.DeserializeObject(status));previous=status;}
   }else if(c.Source.StartsWith("https://www.tiktok.com/")){
    string status=await c.ExecuteScriptAsync(@"(()=>{
     const video=[...document.querySelectorAll('video')].filter(v=>v.clientWidth&&v.clientHeight).sort((a,b)=>{const area=v=>{const r=v.getBoundingClientRect();return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))*r.width};return area(b)-area(a)})[0];
     let link=video;
     for(let i=0;i<6&&link&&!link.querySelector('a[href*=""/live""]');i++)link=link.parentElement;
     const anchor=link?.querySelector('a[href*=""/live""]');
     const handle=(location.pathname==='/live'?anchor?.pathname||'':location.pathname).match(/^\/@([\w.]{1,32})\/live\/?$/)?.[1];
     if(!handle||!video||video.readyState<2||video.ended)return {tikLive:''};
     const user=document.querySelector('[data-e2e=live-creator-name],[data-e2e=live-title],a[href=""/@'+handle+'""]');
     const image=document.querySelector('[data-e2e=room-header-anchor-avatar] img,img[data-e2e=room-header-anchor-avatar]')||anchor?.querySelector('img')||user?.closest('a')?.querySelector('img')||document.querySelector('[data-e2e=live-avatar] img');
     return {tikLive:handle,photo:image?.src||''};
    })()");
    if(status!="null"&&!v.IsDisposed&&status!=previous){
     if(!adjusted&&slot.path=="room"&&status.Contains("photo")){adjusted=true;await SetTile(slot);}
     var data=mediaJson.Deserialize<Dictionary<string,object>>(status);data["slot"]=key;ReplyMedia(data);previous=status;
    }
   }
  }
 }
 async void Media(string msg){
  try{
   if(msg.StartsWith("photo:")){
    string handle=msg.Substring(6);
    if(handle.Length>200||!Regex.IsMatch(handle,@"^@[\w.%\-]+\z")||youtubeView==null||youtubeView.CoreWebView2==null||!youtubeView.CoreWebView2.Source.StartsWith("https://www.youtube.com/"))return;
    string safe=mediaJson.Serialize(handle);
    var core=youtubeView.CoreWebView2;
    await core.ExecuteScriptAsync("(()=>{const h="+safe+";window.relayPics??={};fetch('/'+h,{signal:AbortSignal.timeout(7000)}).then(r=>r.text()).then(s=>{const d=new DOMParser().parseFromString(s,'text/html');window.relayPics[h]=d.querySelector('meta[property=\"og:image\"]')?.content||''}).catch(()=>window.relayPics[h]='')})()");
    for(int i=0;i<20;i++){
     await Task.Delay(400);if(IsDisposed)return;
     var result=await core.ExecuteScriptAsync("window.relayPics?.["+safe+"]??null");
     if(result!="null"){ReplyMedia(new {photoFor=handle,src=mediaJson.Deserialize<string>(result)});break;}
    }
    return;
   }
   var fields=msg.Split('|');
   if(fields.Length!=8)return;
   string key=fields[0],path=fields[1];
   if(!Regex.IsMatch(key,@"^(feed|shorts|pulse|talk|tt:[a-zA-Z0-9._]{1,32})\z"))return;
   Slot slot;
   slots.TryGetValue(key,out slot);
   if(slot!=null&&slot.path!=path){slots.Remove(key);slot.view.Dispose();slot=null;}
   if(path=="close")return;
   string url=null;
   if(key=="feed"||key=="shorts"){
    if(path=="tok")url="https://www.tiktok.com/foryou";
    if(path=="follow")url="https://www.tiktok.com/following";
    if(path=="tvlive")url="https://www.tiktok.com/live";
    if(path=="login")url="https://www.tiktok.com/login";
    if(Regex.IsMatch(path,@"^shorts(/[\w-]{11})?\z"))url="https://www.youtube.com/"+path;
   }
   if(key=="talk"&&Regex.IsMatch(path,@"^[a-zA-Z0-9_-]{11}\z"))url="https://www.youtube.com/live_chat?is_popout=1&v="+path;
   if(key=="pulse"&&path=="alerts")url="https://www.twitch.tv/drops/inventory";
   if(key.StartsWith("tt:")&&path=="room")url="https://www.tiktok.com/@"+key.Substring(3)+"/live";
   if(url==null)return;
   var rect=new Rectangle(int.Parse(fields[2]),int.Parse(fields[3]),int.Parse(fields[4]),int.Parse(fields[5]));
   int sound=Math.Max(0,Math.Min(100,int.Parse(fields[6])));
   bool pause=fields[7]=="1";
   bool create=slot==null;
   if(create){
    slot=new Slot{path=path,view=new WebView2{Visible=false,Size=new Size(1100,800),DefaultBackgroundColor=BackColor}};
    slots[key]=slot;Controls.Add(slot.view);
   }
   var v=slot.view;
   bool changed=slot.sound!=sound||pause!=slot.paused;
   bool switched=slot.paused!=pause; if(switched)slot.generation++;
   slot.rect=rect;slot.sound=sound;slot.paused=pause;
   if(create){
    await v.EnsureCoreWebView2Async(env);if(v.IsDisposed)return;
var c=v.CoreWebView2;
    try{c.Profile.PreferredColorScheme=Microsoft.Web.WebView2.Core.CoreWebView2PreferredColorScheme.Dark;}catch{}
    if(key=="feed"||key=="shorts")await c.AddScriptToExecuteOnDocumentCreatedAsync(@"(()=>{
     const yt=location.hostname==='www.youtube.com';
     if(!yt&&location.hostname!=='www.tiktok.com')return;
     function dark(){let root=document.documentElement;if(!root)return;
      if(yt&&!root.hasAttribute('dark'))root.setAttribute('dark','');
      if(!yt&&root.dataset.theme!=='dark')root.dataset.theme='dark';
      root.style.colorScheme='dark';
     }
     document.addEventListener('DOMContentLoaded',()=>{dark();new MutationObserver(dark).observe(document.documentElement,{attributes:true,attributeFilter:['dark','data-theme']})});
    })()");

    c.Settings.IsWebMessageEnabled=false;c.Settings.IsStatusBarEnabled=false;c.Settings.AreDevToolsEnabled=false;
    c.NavigationStarting+=(s,e)=>{

     Uri u;
     if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort){e.Cancel=true;return;}
     string h=u.Host;
     if(url.Contains("tiktok.com"))e.Cancel=!(h=="tiktok.com"||h.EndsWith(".tiktok.com"));
     else if(key=="pulse")e.Cancel=h!="www.twitch.tv";
     else e.Cancel=!(h=="www.youtube.com"||h=="accounts.google.com"||h=="consent.youtube.com");
    };
    c.NewWindowRequested+=(s,e)=>{
     e.Handled=true;
     if(key=="feed"&&Regex.IsMatch(e.Uri,@"^https://www\.tiktok\.com/@[\w.]+/live(?:[/?]|$)"))c.Navigate(e.Uri);
    };
    c.IsMuted=slot.paused||(key!="feed"&&slot.sound==0);
    if(path=="room"){
     await c.AddScriptToExecuteOnDocumentCreatedAsync(@"if(top===window&&location.hostname==='www.tiktok.com'){
      document.addEventListener('DOMContentLoaded',()=>{
       const style=document.createElement('style');style.textContent='body:has(video){overflow:hidden!important} video{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;object-fit:contain!important;background:black!important;z-index:2147483640!important}';
       document.head.append(style)
      });
     }");
     if(v.IsDisposed)return;
    }
    if(path=="room")c.NavigationCompleted+=async(s,e)=>{try{await SetTile(slot);}catch{}};
    if(key=="shorts"){
     c.IsMuted=true;
     await c.AddScriptToExecuteOnDocumentCreatedAsync(@"(()=>{
 if(window!==top||location.hostname!=='www.youtube.com')return
 const proto=HTMLMediaElement.prototype
 const original=Object.getOwnPropertyDescriptor(proto,'volume')
 let gain=INITIAL_GAIN/100
 const apply=v=>{
  if(!(v instanceof HTMLVideoElement))return
  if(original.get.call(v)!==gain)original.set.call(v,gain)
 }
 // Only this dedicated Shorts document uses the Relay slider.
 Object.defineProperty(proto,'volume',{...original,set(value){
  original.set.call(this,this instanceof HTMLVideoElement?gain:value)
 }})
 for(const event of ['play','playing','loadedmetadata','volumechange','loadstart'])document.addEventListener(event,e=>apply(e.target),true)
 window.relayShortGain=level=>{
  if(!Number.isFinite(level)||level<0||level>100)return
  gain=level/100
  document.querySelectorAll('video').forEach(v=>{apply(v);if(level>0&&v.muted&&!v.paused)v.muted=false})
 }
})()
".Replace("INITIAL_GAIN",slot.sound.ToString()));
     if(v.IsDisposed)return;
     c.ContentLoading+=(s,e)=>{c.IsMuted=true;};
     c.DOMContentLoaded+=async(s,e)=>{try{await SetShorts(slot);}catch{}};
    }
    c.Navigate(url);PlaceMedia(slot);
    if(key=="feed"||key=="pulse"||path=="room")await WatchMedia(key,slot);
   }else if(v.CoreWebView2!=null){
    PlaceMedia(slot);
    if(key=="feed"||key=="shorts"){
     var core=v.CoreWebView2;
     if(key=="shorts"){if(changed)await SetShorts(slot);return;}
     core.IsMuted=pause;
     if(switched&&pause)await core.ExecuteScriptAsync("window.relayResume=[...document.querySelectorAll('video')].filter(v=>!v.paused&&!v.ended);window.relayResume.forEach(v=>v.pause())");
     else if(changed){
      await FeedSound(slot);
      if(switched&&!slot.paused&&!v.IsDisposed)await core.ExecuteScriptAsync("window.relayResume?.filter(v=>v.isConnected).forEach(v=>v.play().catch(()=>{}));window.relayResume=null");
     }
    }
    if(changed&&path=="room")await SetTile(slot);
   }
  }catch(Exception){if(!IsDisposed)ReplyMedia(new {mediaError=true});}
 }
 async Task SetShorts(Slot slot){
  var c=slot.view.CoreWebView2;
  int level=slot.sound;
  if(level==0)c.IsMuted=true;
  var ok=await c.ExecuteScriptAsync("typeof window.relayShortGain==='function'&&(window.relayShortGain("+level+"),true)");
  if(!slot.view.IsDisposed&&slot.sound==level&&ok=="true")c.IsMuted=level==0;
 }
 Task<string> FeedSound(Slot slot){
  return slot.view.CoreWebView2.ExecuteScriptAsync(@"(level=>{
 const shorts=location.hostname==='www.youtube.com'
 if(!shorts&&location.hostname!=='www.tiktok.com')return null
 let v=null,max=0
 for(const x of document.querySelectorAll('video')){
  const r=x.getBoundingClientRect()
  const area=(Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))*Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left)))
  if(area>max){max=area;v=x}
 }
 if(!v)return {tikLive:'',isLive:false}
 const root=v.closest('article,[data-e2e=""recommend-list-item-container""],[data-e2e=""feed-item""]')||v.parentElement?.parentElement?.parentElement
 const url=location.pathname.match(/^\/@([\w.]{1,32})\/live\/?$/)
 const link=root?.querySelector('a[href*=""/live""]')?.pathname.match(/^\/@([\w.]{1,32})\/live\/?$/)
 const handle=url?.[1]||link?.[1]||''
 const live=!shorts&&!!(handle||root?.querySelector('[data-e2e=""live-badge""],[data-e2e=""live-card""],[data-e2e=""live-preview""]')||location.pathname==='/live'&&v.duration===Infinity)
 const prev=window.relayLevel
 if(prev&&(prev.video!==v||!shorts&&!live)){
  prev.video.volume=prev.volume;prev.video.muted=prev.muted;window.relayLevel=null
 }
 if(shorts||live){
  const state=window.relayLevel??={video:v,volume:v.volume,muted:v.muted}
  if(state.level!==level||state.src!==v.currentSrc||v.volume!==level/100){
   v.volume=level/100;v.muted=level===0;state.level=level;state.src=v.currentSrc
  }
 }
 return {tikLive:handle,isLive:live}
}
)("+slot.sound+")");
 }
 async Task SetTile(Slot slot){
  var c=slot.view.CoreWebView2;c.IsMuted=slot.sound==0;
  await c.ExecuteScriptAsync("document.querySelectorAll('video').forEach(v=>{v.volume="+slot.sound+"/100;v.muted="+(slot.sound==0?"true":"false")+";v."+(slot.paused?"pause":"play")+"()})");
 }
}
