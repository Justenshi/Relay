using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

sealed partial class NativeWindow {
 WebView2 reader;
 int drawerId,insideCount;
 void CloseReader(){
  drawerId=0;
  if(reader!=null){reader.Dispose();reader=null;}
  if(social!=null&&accountPanel==null)DisplaySocial();
 }
 bool DrawerCommand(string cmd){
  if(!cmd.StartsWith("drawer:"))return false;
  if(cmd=="drawer:close"){CloseReader();return true;}
  if(cmd=="drawer:details"||cmd.StartsWith("drawer:item:")){
   var v=reader;
   if(v==null||v.CoreWebView2==null)return true;
   reader=null;
   ShowInside(v);
   var m=Regex.Match(cmd,@"^drawer:item:(\d+):(\d{1,3})$");
   if(m.Success&&m.Groups[1].Value==drawerId.ToString())
    ScrollToRow(v,m.Groups[2].Value);
   return true;
  }
  var match=Regex.Match(cmd,@"^drawer:(inventory|notifications|campaigns):(\d{1,8})$");
  if(match.Success)ReadDrawer(match.Groups[1].Value,int.Parse(match.Groups[2].Value));
  return true;
 }
 async void ScrollToRow(WebView2 v,string index){
  try{
   await Task.Delay(180);
   if(!v.IsDisposed)await v.CoreWebView2.ExecuteScriptAsync("(()=>{const n=window.relayRows?.["+index+"];if(n?.isConnected){n.scrollIntoView({block:'center'});n.style.outline='2px solid #aa83ff'}})()");
  }catch{}
 }
 async void ReadDrawer(string kind,int id){
  CloseReader();drawerId=id;
  if(social!=null)social.Hide();
  var v=reader=new WebView2{Visible=false,Size=new Size(1100,810),DefaultBackgroundColor=BackColor};
  Controls.Add(v);
  try{
   await v.EnsureCoreWebView2Async(env);
   if(v!=reader)return;
   var c=v.CoreWebView2;
   c.Settings.IsWebMessageEnabled=false;
   c.DownloadStarting+=(s,e)=>{e.Cancel=true;};
   c.Settings.IsStatusBarEnabled=false;
   c.NewWindowRequested+=Popup;
   c.NavigationStarting+=(s,a)=>{Uri u;if(!Uri.TryCreate(a.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!=""||!(u.Host=="twitch.tv"||u.Host.EndsWith(".twitch.tv",StringComparison.OrdinalIgnoreCase)))a.Cancel=true;};
   c.Navigate("https://www.twitch.tv/drops/"+(kind=="campaigns"?"campaigns":"inventory"));
   string script=Encoding.UTF8.GetString(Relay.Resource("extract"))+"('"+kind+"')";
   string previous="";
   for(int i=0;i<32&&v==reader;i++){
    await Task.Delay(450);
    if(v!=reader)return;
    string json=await c.ExecuteScriptAsync(script);
    if(v!=reader)return;
    if(json!="null"&&json==previous&&json.Length<500000){
     await c.ExecuteScriptAsync("document.querySelector('[data-a-target=user-menu-toggle]')?.click()");
     await Task.Delay(350);if(v!=reader)return;
     var who=await c.ExecuteScriptAsync("document.querySelector('[data-a-target=user-display-name],[data-a-target=user-menu-display-name]')?.innerText.trim()||document.querySelector('[data-a-target=user-menu-item-channel]')?.getAttribute('href')?.split('/')[1]||''");
     await c.ExecuteScriptAsync("document.querySelector('[data-a-target=user-menu-toggle]')?.click()");
     if(v==reader&&!IsDisposed)web.CoreWebView2.PostWebMessageAsJson("{\"drawer\":"+id+",\"viewer\":"+who+","+json.Substring(1));return;
    }
    previous=json;
   }
  }catch{}
  if(v==reader&&!IsDisposed)web.CoreWebView2.PostWebMessageAsJson("{\"drawer\":"+id+",\"status\":\"failed\"}");
 }
 void ShowInside(WebView2 v){
  var panel=new Panel{Dock=DockStyle.Fill,BackColor=BackColor};
  insideCount++;panel.Disposed+=delegate{insideCount--;if(!IsDisposed&&!Disposing&&insideCount==0&&social!=null)DisplaySocial();};
  var bar=new FlowLayoutPanel{AutoSize=true,Dock=DockStyle.Top,Padding=new Padding(8)};
  var close=new Button{Text="Back to Relay",AutoSize=true,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
  var back=new Button{Text="Back",AutoSize=true,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
  var label=new Label{AutoSize=true,ForeColor=Color.White,Padding=new Padding(8,7,0,0)};
  bar.Controls.AddRange(new Control[]{close,back,label});
  v.Dock=DockStyle.Fill;panel.Controls.Add(v);panel.Controls.Add(bar);
  Controls.Add(panel);panel.BringToFront();v.Visible=true;
  var core=v.CoreWebView2;
  Action title=()=>{Uri uri;if(Uri.TryCreate(core.Source,UriKind.Absolute,out uri))label.Text=uri.Host;back.Enabled=core.CanGoBack;};
  core.SourceChanged+=delegate{title();};core.HistoryChanged+=delegate{title();};title();
  close.Click+=delegate{panel.Dispose();web.Focus();};
  back.Click+=delegate{if(core.CanGoBack)core.GoBack();};
  core.WindowCloseRequested+=delegate{if(!panel.IsDisposed)panel.BeginInvoke(new Action(panel.Dispose));};
  v.KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Escape&&!panel.IsDisposed){e.Handled=true;panel.BeginInvoke(new Action(panel.Dispose));}};
 }
}
