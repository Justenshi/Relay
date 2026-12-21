using System;
using System.Collections.Generic;
using System.Drawing;
using System.Windows.Forms;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed partial class NativeWindow {
 readonly HashSet<CoreWebView2Frame> playerFrames=new HashSet<CoreWebView2Frame>();
 async System.Threading.Tasks.Task TrackPlayers(CoreWebView2 core,RelaySurface surface){
  core.FrameCreated+=(s,e)=>{
   var f=e.Frame;
   f.WebMessageReceived+=(sender,a)=>{
    if(!a.Source.StartsWith("https://player.twitch.tv/",StringComparison.OrdinalIgnoreCase)&&!Regex.IsMatch(a.Source,@"^https://www\.youtube(?:-nocookie)?\.com/embed/[\w-]{11}(?:\?|$)"))return;
    if(a.WebMessageAsJson=="\"relay-player-down\"")surface.PlayerDown();
   };
   playerFrames.Add(f);
   f.Destroyed+=delegate{playerFrames.Remove(f);};
  };
  await core.AddScriptToExecuteOnDocumentCreatedAsync(@"(()=>{
   const yt=['https://www.youtube.com','https://www.youtube-nocookie.com'].includes(location.origin)&&location.pathname.startsWith('/embed/')
   const player=yt||location.origin==='https://player.twitch.tv'
   if(!player&&!(location.hostname==='localhost'&&window===top))return
   let down=null,block=false
   addEventListener('pointerdown',e=>{
    down=null;block=false
    if(!e.isTrusted||!e.isPrimary||e.button!==0||document.fullscreenElement)return
    if(!player&&!e.target.closest('.video'))return
    if(yt&&e.target.closest('.ytp-chrome-bottom,.ytp-settings-menu,.ytp-popup,button,a'))return
    if(e.target.closest('input,textarea,select,[role=slider],[role=menuitem],[role=dialog],[contenteditable=true]'))return
    down=[e.clientX,e.clientY]
    chrome.webview.postMessage('relay-player-down')
   },true)
   addEventListener('pointermove',e=>{
    if(down&&(e.buttons&1)&&Math.max(Math.abs(e.clientX-down[0]),Math.abs(e.clientY-down[1]))>=5)block=true
   },true)
   addEventListener('dragstart',e=>{if(down)e.preventDefault()},true)
   addEventListener('click',e=>{
    if(block&&e.isTrusted&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    down=null;block=false
   },true)
  })()");
 }
 // A user-initiated room command targets only the ordinary Play overlay.
 // Never click consent, maturity, sign-in or ad prompts.
 async void StartOverlay(CoreWebView2Frame f,string channel){
  try{
   await f.ExecuteScriptAsync(@"(()=>{
    if(location.origin!=='https://player.twitch.tv'||!(',"+channel+@",').includes(','+new URLSearchParams(location.search).get('channel')+','))return;
    if(document.querySelector('[role=dialog]'))return;
    const play=document.querySelector('button[data-a-target=player-overlay-play-button]');
    if(play&&!play.disabled&&play.getClientRects().length){
     const b=play.getBoundingClientRect();
     if(b.width>0&&b.height>0){play.click();return}
    }
    if(!document.querySelector('video[src]'))return;
    const video=[...document.querySelectorAll('video')].find(v=>v.getBoundingClientRect().width>0);
    if(video?.paused&&!video.ended&&!document.querySelector('[role=dialog]')){
     const toggle=document.querySelector('button[data-a-target=player-play-pause-button]');
     if(toggle&&!toggle.disabled&&toggle.getClientRects().length)toggle.click();
    }
   })()");
  }catch(InvalidOperationException){}catch(System.Runtime.InteropServices.COMException){}
 }
 WebView2 social;
 string socialName="";
 bool socialLoading;
 Rectangle socialBounds;
 bool ChatCommand(string m){
  if(m.StartsWith("activate-relay:")){
   var code=m.Substring(15);
   if(Regex.IsMatch(code,"^[A-Za-z0-9-]{4,24}$"))SyncFollowing("activate",code);
   return true;
  }
  if(m=="activation-complete"){
   if(accountPanel!=null&&accountPanel.Tag as string=="activate"){accountPanel.Dispose();web.Focus();}
   return true;
  }
  if(DrawerCommand(m))return true;
  if(m.StartsWith("session:")){
   var n=m.Substring(8);
   if(Regex.IsMatch(n,"^[a-z0-9_]{1,25}$"))SyncFollowing(n);
   return true;
  }
  if(m.StartsWith("play-tile:")){
   var channel=m.Substring(10);
   if(Regex.IsMatch(channel,"^[a-z0-9_]{1,25}(,[a-z0-9_]{1,25}){0,99}$"))
    foreach(var f in new List<CoreWebView2Frame>(playerFrames))StartOverlay(f,channel);
   return true;
  }
  if(m=="social-hide"){if(social!=null)social.Hide();socialBounds=Rectangle.Empty;return true;}
  if(m=="social-close"){
   socialBounds=Rectangle.Empty;socialName="";
   if(social!=null){social.Dispose();social=null;}
   return true;
  }
  if(!m.StartsWith("social:"))return false;
  var a=m.Split(':');
  if(a.Length!=6||!Regex.IsMatch(a[1],"^[a-z0-9_]{1,25}$"))return true;
  int[] v=new int[4];
  for(int i=0;i<4;i++)if(!int.TryParse(a[i+2],out v[i])||v[i]<0||v[i]>32000)return true;
  socialBounds=Rectangle.Intersect(web.Bounds,new Rectangle(v[0],v[1],v[2],v[3]));
  socialName=a[1];
  DisplaySocial();
  return true;
 }
 async void DisplaySocial(){
  if(socialLoading)return;
  try{
   if(social==null){
    socialLoading=true;
    var view=social=new WebView2{Visible=false,DefaultBackgroundColor=BackColor};
    Controls.Add(view);view.Bounds=socialBounds;
    await view.EnsureCoreWebView2Async(env);
    if(view!=social||IsDisposed)return;
    var c=view.CoreWebView2;
    c.Settings.IsWebMessageEnabled=false;
    c.Settings.IsStatusBarEnabled=false;
    c.Settings.IsZoomControlEnabled=false;
    c.NewWindowRequested+=Popup;
    c.NavigationStarting+=(s,e)=>{
     Uri u;
     if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||!(u.Host=="twitch.tv"||u.Host.EndsWith(".twitch.tv")))e.Cancel=true;
    };
   }
   if(socialBounds.Width<100||socialBounds.Height<70||accountPanel!=null||drawerId!=0||insideCount>0){social.Hide();return;}
   social.Bounds=socialBounds;social.BringToFront();social.Show();
   if((string)social.Tag!=socialName){
    social.Tag=socialName;
    social.CoreWebView2.Navigate("https://www.twitch.tv/popout/"+socialName+"/chat?popout=&darkpopout");
   }
  }catch{
   if(!IsDisposed&&social!=null){
    social.Dispose();social=null;
    web.CoreWebView2.PostWebMessageAsString("social-failed");
   }
  }finally{socialLoading=false;}
 }
}
