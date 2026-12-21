using System;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.WinForms;

partial class RelaySurface {
 public bool ScreenFilling;
 bool fitPending;
 [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr window);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point pt);
 [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,int flag);
 internal static Rectangle Within(Rectangle desired,Rectangle area){
  int w=Math.Min(desired.Width,area.Width),h=Math.Min(desired.Height,area.Height);
  int x=Math.Max(area.Left,Math.Min(desired.Left,area.Right-w));
  int y=Math.Max(area.Top,Math.Min(desired.Top,area.Bottom-h));
  return new Rectangle(x,y,w,h);
 }
 void AdjustDpi(IntPtr p){
  if(WindowState!=FormWindowState.Normal||p==IntPtr.Zero)return;
  var rect=Rectangle.FromLTRB(Marshal.ReadInt32(p,0),Marshal.ReadInt32(p,4),Marshal.ReadInt32(p,8),Marshal.ReadInt32(p,12));
  var screen=Screen.FromRectangle(rect);
  Bounds=ScreenFilling?screen.Bounds:Within(rect,screen.WorkingArea);
 }
 void QueueFit(){
  if(!IsHandleCreated||IsDisposed||fitPending)return;
  fitPending=true;
  BeginInvoke(new Action(delegate{
   fitPending=false;
   if(IsDisposed||WindowState!=FormWindowState.Normal)return;
   var screen=Screen.FromControl(this);
   var desired=ScreenFilling?screen.Bounds:Within(Bounds,screen.WorkingArea);
   if(Bounds!=desired)Bounds=desired;
  }));
 }
 // Start tracking only on a primary click in our own player. WebView2
 // dispatches mouse events on a separate input queue from WinForms.
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
 internal bool LeftPressed(){
  return IsHandleCreated&&GetForegroundWindow()==Handle&&GetAsyncKeyState(1)<0;
 }
 const int Layered=0x80000,Through=0x20,Extended=-20;
 [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr handle,uint color,byte alpha,uint flags);
 internal static bool ControlHeld(){return GetAsyncKeyState(0x11)<0;}
 int floatAlpha=255;
 internal bool VideoOnly;
 internal Action<bool> FloatControls;
 internal void FloatInput(bool interactive){
  if(IsDisposed||!IsHandleCreated)return;
  int flags=GetWindowLong(Handle,Extended);
  int next=interactive?(flags|Layered)&~Through:flags|Layered|Through;
  if(flags!=next)SetWindowLong(Handle,Extended,next);
  SetLayeredWindowAttributes(Handle,0,(byte)floatAlpha,2);
 }
 internal void FloatOpacity(int value){
  floatAlpha=(int)Math.Round(Math.Min(100,Math.Max(20,value))*2.55);
  FloatInput(ControlHeld());
 }
#if VERIFY
 internal bool TestHit(){return GetAncestor(WindowFromPoint(PointToScreen(new Point(120,100))),2)==Handle;}
#endif
 internal void ClickThrough(){
  bool enabled=ControlHeld();FloatInput(enabled);
  var poll=new Timer{Interval=25};
  poll.Tick+=delegate{
   bool next=ControlHeld();
   if(enabled==next)return;
   enabled=next;
   if(!next&&Capture)Capture=false;
   FloatInput(next);if(FloatControls!=null)FloatControls(next);
  };
  Disposed+=delegate{poll.Dispose();};
  poll.Start();
 }
 internal Action PlayerDown;
 internal void WatchHold(WebView2 view,bool floating){
  var timer=new Timer{Interval=15};
  Point start=Point.Empty,previous=start,anchor=start;
  bool drag=false;
  double scale=1;
  Action<string,Point> emit=(phase,pt)=>{
   if(floating||view.IsDisposed||view.CoreWebView2==null)return;
   try{
    var local=view.PointToClient(pt);
    int x=(int)Math.Round(local.X/scale),y=(int)Math.Round(local.Y/scale);
    view.CoreWebView2.PostWebMessageAsJson("{\"kind\":\"tileDrag\",\"phase\":\""+phase+"\",\"x\":"+x+",\"y\":"+y+",\"shift\":"+(GetAsyncKeyState(0x10)<0?"true":"false")+"}");
   }catch(InvalidOperationException){}
  };
  Action<bool> finish=cancel=>{
   timer.Stop();
   if(!drag)return;
   drag=false;
   emit(cancel?"cancel":"end",previous);
   if(Capture)Capture=false;
   if(floating&&!IsDisposed)QueueFit();
  };
  Deactivate+=delegate{finish(true);};
  Disposed+=delegate{timer.Dispose();};
  PlayerDown=()=>{
   if(!LeftPressed()||timer.Enabled||view.IsDisposed||!view.Visible)return;
   if(floating&&(!ControlHeld()||WindowState!=FormWindowState.Normal))return;
   start=previous=Cursor.Position;
   if(!view.ClientRectangle.Contains(view.PointToClient(start)))return;
   scale=Math.Max(.5,GetDpiForWindow(Handle)/96d*view.ZoomFactor);
   anchor=new Point(start.X-Left,start.Y-Top);
   timer.Start();
  };
  timer.Tick+=delegate{
   if(IsDisposed||view.IsDisposed||!IsHandleCreated||!view.Visible||GetForegroundWindow()!=Handle){finish(true);return;}
   var pt=Cursor.Position;
   bool pressed=LeftPressed()&&(!floating||ControlHeld());
   if(!drag&&pressed&&(Math.Abs(pt.X-start.X)>=5*scale||Math.Abs(pt.Y-start.Y)>=5*scale)){
    drag=true;
    if(floating)Capture=true;
    else emit("begin",start);
   }
   if(drag&&pt!=previous){
    if(floating)Location=new Point(pt.X-anchor.X,pt.Y-anchor.Y);
    else emit("move",pt);
    previous=pt;
   }
   if(!pressed)finish(false);
  };
 }
}

