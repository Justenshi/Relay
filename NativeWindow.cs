using System;
using System.IO;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;

// Keep the standard overlapped window flags so Windows handles drag-to-snap,
// Win + arrows and monitor changes. Render the entire nonclient area ourselves.
partial class RelaySurface : Form {
 [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hwnd,int message,IntPtr wp,IntPtr lp);
 [DllImport("user32.dll")] static extern bool ReleaseCapture();
 protected override CreateParams CreateParams {
  get{
   var cp=base.CreateParams;
   cp.Style|=0xb0000;
   return cp;
  }
 }
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr wnd,int attr);
 [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr wnd,int attr,int value);
 protected override void OnHandleCreated(EventArgs e){
  base.OnHandleCreated(e);
  SetWindowLong(Handle,-16,(GetWindowLong(Handle,-16)&int.MaxValue)|0xcf0000);
 }
 [StructLayout(LayoutKind.Sequential)]
 struct Limits {public Point reserved, maximumSize,maximumPosition,minTrack,maxTrack;}
 protected override void WndProc(ref Message m){
  if(m.Msg==0x2e0){AdjustDpi(m.LParam);m.Result=IntPtr.Zero;return;}
  if(m.Msg==0x7e||m.Msg==0x232)QueueFit();
  if(m.Msg==0x7c&&unchecked((int)m.WParam.ToInt64())==-16){ // WM_STYLECHANGING
   var style=Marshal.ReadInt32(m.LParam,4);
   Marshal.WriteInt32(m.LParam,4,(style&int.MaxValue)|0xcf0000);
  }
  if(m.Msg==0x83){ // WM_NCCALCSIZE
   // Leave the native resize margins outside the work area on maximize.
   if((GetWindowLong(m.HWnd,-16)&0x21000000)==0x01000000){
    var p=m.LParam;
    var proposed=Rectangle.FromLTRB(Marshal.ReadInt32(p,0),Marshal.ReadInt32(p,4),Marshal.ReadInt32(p,8),Marshal.ReadInt32(p,12));
    var r=Screen.FromRectangle(proposed).WorkingArea;
    if(proposed.Contains(r)){
     Marshal.WriteInt32(p,0,r.Left);Marshal.WriteInt32(p,4,r.Top);
     Marshal.WriteInt32(p,8,r.Right);Marshal.WriteInt32(p,12,r.Bottom);
    }
   }
   m.Result=IntPtr.Zero;return;
  }
  if(m.Msg==0x24){ // WM_GETMINMAXINFO, maximize within monitor work area
   base.WndProc(ref m);
   var s=Screen.FromHandle(m.HWnd);
   var v=(Limits)Marshal.PtrToStructure(m.LParam,typeof(Limits));
   var r=s.WorkingArea;
   v.maximumPosition=new Point(r.Left-s.Bounds.Left,r.Top-s.Bounds.Top);
   v.maximumSize=new Point(r.Width,r.Height);
   Marshal.StructureToPtr(v,m.LParam,false);return;
  }
  base.WndProc(ref m);
 }
 internal void ResizeFrom(string dir){
  int i=Array.IndexOf(new[]{"w","e","n","nw","ne","s","sw","se"},dir);
  if(i<0||WindowState!=FormWindowState.Normal||!LeftPressed())return;
  var pt=Cursor.Position;
  ReleaseCapture();
  SendMessage(Handle,0xa1,(IntPtr)(10+i),(IntPtr)((pt.Y<<16)|(pt.X&65535)));
 }
}

sealed partial class NativeWindow : RelaySurface {
 readonly Dictionary<string,RelaySurface> floats=new Dictionary<string,RelaySurface>();
 readonly WebView2 web;
 readonly string origin;
 CoreWebView2Environment env;
 Rectangle saved;
 bool fullscreen,wasLarge;
 public NativeWindow(string url){
  origin=url;
  Text="Relay";
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  BackColor=Color.FromArgb(12,12,12);
  FormBorderStyle=FormBorderStyle.None;
  AutoScaleMode=AutoScaleMode.None;
  StartPosition=FormStartPosition.CenterScreen;
  var area=Screen.FromPoint(Cursor.Position).WorkingArea;
  MinimumSize=new Size(450,330);
  Size=new Size(Math.Min(1540,area.Width-40),Math.Min(960,area.Height-40));
  web=new WebView2{Bounds=ClientRectangle,DefaultBackgroundColor=BackColor};
  Controls.Add(web);
  Resize+=delegate{
   // WinForms assigns a tiny placeholder rectangle while minimized. Keep
   // the last visible viewport so the stream grid does not reflow.
   if(WindowState!=FormWindowState.Minimized&&ClientSize.Width>200&&ClientSize.Height>80)
    web.Bounds=ClientRectangle;
   Frame();
  };
  Shown+=delegate{StartWeb();};
  Frame();
 }
 void Frame(){


  if(web.CoreWebView2!=null&&web.CoreWebView2.Source==origin)
   web.CoreWebView2.PostWebMessageAsString(WindowState==FormWindowState.Maximized?"large":"normal");
 }
 Rectangle startBounds;
 Point startCursor;
 string grip;
 void Grip(string action){
  if(WindowState!=FormWindowState.Normal||fullscreen)return;
  if(action=="end"){grip=null;return;}
  if(action=="move"){
   if(grip==null)return;
   var p=Cursor.Position;
   int dx=p.X-startCursor.X,dy=p.Y-startCursor.Y;
   int left=startBounds.Left,right=startBounds.Right,top=startBounds.Top,bottom=startBounds.Bottom;
   if(grip.Contains("w"))left=Math.Min(left+dx,right-MinimumSize.Width);
   if(grip.Contains("e"))right=Math.Max(right+dx,left+MinimumSize.Width);
   if(grip.Contains("n"))top=Math.Min(top+dy,bottom-MinimumSize.Height);
   if(grip.Contains("s"))bottom=Math.Max(bottom+dy,top+MinimumSize.Height);
   Bounds=Rectangle.FromLTRB(left,top,right,bottom);
  }else if(action.Length<=2){
   grip=action;startCursor=Cursor.Position;startBounds=Bounds;
  }
 }

 NotifyIcon alertIcon;
 void Command(string action){
  if(action=="screens"){
   var displays=Screen.AllScreens;
   var current=Screen.FromControl(this);
   var items=new List<object>();
   foreach(var display in displays)items.Add(new {width=display.Bounds.Width,height=display.Bounds.Height,primary=display.Primary,current=display.DeviceName==current.DeviceName});
   web.CoreWebView2.PostWebMessageAsJson(new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(new {screens=items}));
   return;
  }
  if(action.StartsWith("screen:")){
   int index;
   var displays=Screen.AllScreens;
   if(fullscreen||!int.TryParse(action.Substring(7),out index)||index<0||index>=displays.Length)return;
   bool maximize=WindowState==FormWindowState.Maximized;
   var dest=displays[index].WorkingArea;
   var old=Screen.FromControl(this).WorkingArea;
   WindowState=FormWindowState.Normal;
   int w=(int)Math.Round((double)Width/old.Width*dest.Width),h=(int)Math.Round((double)Height/old.Height*dest.Height);
   w=Math.Max(MinimumSize.Width,Math.Min(w,dest.Width));
   h=Math.Max(MinimumSize.Height,Math.Min(h,dest.Height));
   Bounds=Within(new Rectangle(dest.Left+(dest.Width-w)/2,dest.Top+(dest.Height-h)/2,w,h),dest);
   if(maximize)WindowState=FormWindowState.Maximized;
   web.Bounds=ClientRectangle;Frame();
   return;
  }
  bool reward=action=="new-drops"||action=="new-badge";
  if(action.StartsWith("went-live:")||action=="test-alert"||reward){
   var name=reward?"reward":action=="test-alert"?"test":action.Substring(10);
   if(!Regex.IsMatch(name,"^[a-z0-9_]{1,25}$"))return;
   try{
    if(alertIcon==null){
     alertIcon=new NotifyIcon{Icon=Icon,Text="Relay",Visible=true};
     alertIcon.BalloonTipClicked+=delegate{if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;Activate();};
     alertIcon.DoubleClick+=delegate{if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;Activate();};
    }
    if(reward)alertIcon.ShowBalloonTip(7000,"Relay",action=="new-drops"?"New Drops campaigns in Rewards":"New watch badges in Rewards",ToolTipIcon.Info);
    else if(action=="test-alert")alertIcon.ShowBalloonTip(7000,"Relay","Live notifications are working.",ToolTipIcon.Info);
    else alertIcon.ShowBalloonTip(7000,name+" is live","Open Relay to watch "+name+".",ToolTipIcon.Info);
   }catch{}
   return;
  }
  if(action=="alerts-off"){if(alertIcon!=null){alertIcon.Dispose();alertIcon=null;}return;}
  if(action=="relay-player-down"){PlayerDown();return;}
  if(action=="capture-drag"){
   if(LeftPressed())Capture=true;
   return;
  }
  if(action.StartsWith("float:")){FloatChannel(action.Substring(6));return;}
  if(action=="float-play"||action=="float-stop"){FloatAll(action);return;}
  if(action.StartsWith("size:")){BeginInvoke(new Action(()=>ResizeFrom(action.Substring(5))));return;}
  if(action.StartsWith("grip:")){Grip(action.Substring(5));return;}
  switch(action){
   case "minimize": WindowState=FormWindowState.Minimized;break;
   case "toggle":
    
    WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;
    break;
   case "close":BeginInvoke(new Action(Close));break;
   case "state":Frame();break;
  }
 }
 void Full(bool active){
  if(active==fullscreen)return;
  fullscreen=active;
  ScreenFilling=active;
  if(active){
   var bounds=Screen.FromControl(this).Bounds;
   wasLarge=WindowState==FormWindowState.Maximized;
   saved=wasLarge?RestoreBounds:Bounds;
   WindowState=FormWindowState.Normal;Bounds=bounds;
  }else{
   Bounds=Within(saved,Screen.FromControl(this).WorkingArea);
   if(wasLarge)WindowState=FormWindowState.Maximized;
  }
  Frame();
 }
 async void StartWeb(){
  try{
   string home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Relay");
#if VERIFY
   home=Path.Combine(Environment.CurrentDirectory,"test-data");
#endif
   string loader=Path.Combine(home,"Runtime-4402-x64");
   Directory.CreateDirectory(loader);
   Relay.Install(loader,"WebView2Loader.dll");
   CoreWebView2Environment.SetLoaderDllFolderPath(loader);
   env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(home,"WebViewData"),new CoreWebView2EnvironmentOptions("--disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required"));
   await web.EnsureCoreWebView2Async(env);
   var core=web.CoreWebView2;
   WatchHold(web,false);
   Meter.root=(int)core.BrowserProcessId;
   core.Settings.IsNonClientRegionSupportEnabled=true;
   core.Settings.IsZoomControlEnabled=false;
   core.Settings.IsStatusBarEnabled=false;
   core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.NavigationStarting+=(s,e)=>{if(e.Uri!=origin)e.Cancel=true;};
   core.NewWindowRequested+=Popup;
   var twitch=new Twitch(home);
   core.WebMessageReceived+=async(s,e)=>{
    if(e.Source!=origin)return;
    try{
     string msg=e.TryGetWebMessageAsString();
     if(msg.StartsWith("update:")){UpdateCommand(msg.Substring(7));return;}
     if(ChatCommand(msg))return;
     if(msg=="sync-following"){SyncFollowing();return;} if(!msg.StartsWith("{")){Command(msg);return;}
     string reply=await twitch.Respond(msg);
     if(!IsDisposed&&reply!=null&&core.Source==origin)core.PostWebMessageAsJson(reply);
    }catch(InvalidOperationException){}catch(ArgumentException){}
   };
   core.ContainsFullScreenElementChanged+=delegate{Full(core.ContainsFullScreenElement);};
#if VERIFY
   core.NavigationCompleted+=delegate{CheckWindow();};
#endif
   await TrackPlayers(core,this);
   core.Navigate(origin);
  }catch(Exception e){
#if VERIFY
   File.WriteAllText("native-error.txt",e.ToString());
#else
   MessageBox.Show(this,e.Message,"Relay startup");
#endif
   Close();
  }
 }
 async void Popup(object sender,CoreWebView2NewWindowRequestedEventArgs e){
  e.Handled=true;
  Uri url;
  if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out url)||url.Scheme!="https")return;
  if(url.Host=="www.twitch.tv"&&accountPanel==null&&sender==web.CoreWebView2&&(url.AbsolutePath=="/drops/inventory"||url.AbsolutePath=="/drops/campaigns")){
   web.CoreWebView2.PostWebMessageAsJson("{\"openDrawer\":\""+url.AbsolutePath.Substring(7)+"\"}");return;
  }
  var def=e.GetDeferral();
  var v=new WebView2{Visible=false,DefaultBackgroundColor=BackColor};
  Controls.Add(v);
  try{
   await v.EnsureCoreWebView2Async(env);
   var c=v.CoreWebView2;
   c.NavigationStarting+=(s,a)=>{Uri u;if(!Uri.TryCreate(a.Uri,UriKind.Absolute,out u)||u.Scheme!="https")a.Cancel=true;};
   c.Settings.IsWebMessageEnabled=false;
   c.NewWindowRequested+=Popup;
   e.NewWindow=c;
   ShowInside(v);
  }catch{v.Dispose();}
  finally{def.Complete();}
 }
 protected override void OnFormClosed(FormClosedEventArgs e){
  foreach(var f in new List<RelaySurface>(floats.Values)) f.Close();
  if(alertIcon!=null)alertIcon.Dispose();
    base.OnFormClosed(e);
 }
 void FloatAll(string msg){
  foreach(var f in floats.Values){
   var v=(WebView2)f.Controls[0];
   if(v.CoreWebView2!=null)v.CoreWebView2.PostWebMessageAsString(msg);
  }
 }
 async void FloatChannel(string name){
  if(!Regex.IsMatch(name,@"^[a-z0-9_]{1,25}$"))return;
  RelaySurface f;
  if(floats.TryGetValue(name,out f)){
   if(f.WindowState==FormWindowState.Minimized)f.WindowState=FormWindowState.Normal;
   f.Activate();return;
  }
  var area=Screen.FromControl(this).WorkingArea;
  int off=18+(floats.Count%5)*32;
  f=new RelaySurface{FormBorderStyle=FormBorderStyle.None,Text=name+" | Relay",Icon=Icon,BackColor=BackColor,
   StartPosition=FormStartPosition.Manual,MinimumSize=new Size(400,300),TopMost=true,
   Bounds=Within(new Rectangle(area.Right-560-off,area.Bottom-315-off,560,315),area)};
  var v=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};
  f.Controls.Add(v);
  floats.Add(name,f);
  f.FormClosed+=delegate{floats.Remove(name);};
  f.Show(); // unowned, so minimizing the room leaves this window on screen
  try{
   await v.EnsureCoreWebView2Async(env);
   if(f.IsDisposed)return;
   var c=v.CoreWebView2;
   f.WatchHold(v,true);
   await TrackPlayers(c,f);
   if(f.IsDisposed)return;
   v.KeyDown+=(sender,key)=>{
    if(key.KeyCode==Keys.Escape&&!c.ContainsFullScreenElement){
     key.Handled=true;
     f.BeginInvoke(new Action(f.Close));
    }
   };
   c.Settings.IsNonClientRegionSupportEnabled=true;
   c.Settings.IsStatusBarEnabled=false;
   c.Settings.AreDefaultContextMenusEnabled=false;
   c.Settings.IsZoomControlEnabled=false;
   string url=origin+"float/"+name;
   var data=Encoding.UTF8.GetBytes(FloatPage.Replace("%channel%",name));
   c.AddWebResourceRequestedFilter(url,CoreWebView2WebResourceContext.Document);
   c.WebResourceRequested+=(s,a)=>{
    if(a.Request.Uri==url)a.Response=env.CreateWebResourceResponse(new MemoryStream(data),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
   };
   c.NavigationStarting+=(s,a)=>{if(a.Uri!=url)a.Cancel=true;};
   c.NewWindowRequested+=Popup;
   c.WebMessageReceived+=(s,a)=>{
    if(a.Source!=url)return;
    string m;
    try{m=a.TryGetWebMessageAsString();}catch(ArgumentException){return;}
    if(m=="close"){f.BeginInvoke(new Action(f.Close));return;}
    int amount;
    if(m.StartsWith("opacity:")&&int.TryParse(m.Substring(8),out amount))f.Opacity=Math.Max(20,Math.Min(100,amount))/100d;
    if(m=="return"){WindowState=WindowState==FormWindowState.Minimized?FormWindowState.Normal:WindowState;Activate();f.BeginInvoke(new Action(f.Close));}
    if(m.StartsWith("size:"))f.BeginInvoke(new Action(()=>f.ResizeFrom(m.Substring(5))));
   };
   c.Navigate(url);
  }catch(Exception){if(!f.IsDisposed)f.Close();if(!IsDisposed)web.CoreWebView2.PostWebMessageAsString("float-error");}
 }
 const string FloatPage=@"<!doctype html><meta charset=utf-8>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d0d0d;color:white;font:600 12px Segoe UI;overflow:hidden}
nav{position:fixed;z-index:2;top:6px;right:9px;padding-top:4px}
section{display:flex;align-items:center;gap:6px;padding:4px 6px 4px 12px;border-radius:24px;user-select:none;background:#19191ae6;border:1px solid #fff4;backdrop-filter:blur(16px);box-shadow:0 4px 24px #0007;opacity:0;transform:translateY(-8px);transition:.18s}
body:hover section,nav:is(:hover,:focus-within) section{opacity:1;transform:none}
nav span{display:grid;place-items:center;cursor:move;width:21px;height:25px;-webkit-app-region:drag;app-region:drag;font-size:17px}
button{background:none;color:#eee;border:0;border-radius:20px;cursor:pointer;height:25px;font-size:17px;width:26px}
button:hover{background:#fff3}button:last-child:hover{background:#a43239}
input{width:78px;accent-color:#f8f8f8;cursor:pointer;margin:0}output{min-width:31px;font-variant-numeric:tabular-nums}
main{width:100%;height:100vh}iframe{border:0}i{position:fixed;touch-action:none;z-index:3}
</style>
<nav><section><span title='Drag to move'>⠿</span><input aria-label='Window opacity' title='Window opacity' type=range min=20 max=100 value=100><output>100%</output><button title='Back to room' aria-label='Back to room' id='back'>↙</button><button title='Close (Esc)' aria-label='Close' id='close'>×</button></section></nav>
<main id='screen'></main>
<script>
const send=m=>chrome.webview.postMessage(m)
document.getElementById('close').onclick=()=>send('close')
document.getElementById('back').onclick=()=>send('return')
document.querySelector('input').oninput=e=>{
 const value=e.target.value
 document.querySelector('output').value=value+'%'
 send('opacity:'+value)
}
for(let d of ['w','e','n','s','nw','ne','se','sw']){
 let i=document.createElement('i'),corner=d.length===2
 i.style[d.includes('n')?'top':'bottom']=i.style[d.includes('w')?'left':'right']='0'
 i.style.width=corner?'10px':/[we]/.test(d)?'5px':'100%'
 i.style.height=corner?'10px':/[ns]/.test(d)?'5px':'100%'
 i.style.cursor=d+'-resize'
 i.onpointerdown=e=>{if(!e.button)send('size:'+d)}
 document.body.append(i)
}
let player,playing=true
chrome.webview.addEventListener('message',e=>{
 playing=e.data==='float-play'
 if(player)playing?player.play():player.pause()
})
</script>
<script src='https://player.twitch.tv/js/embed/v1.js'></script>
<script>
if(window.Twitch){
 player=new Twitch.Player('screen',{parent:[location.hostname],channel:'%channel%',muted:true,autoplay:playing,width:'100%',height:'100%'})
 player.addEventListener(Twitch.Player.READY,()=>{if(!playing)player.pause()})
}else document.querySelector('main').textContent='Player unavailable. Close and reopen this window to retry.'
</script>";
}





