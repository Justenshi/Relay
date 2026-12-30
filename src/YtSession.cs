using System;
using System.Drawing;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;

sealed partial class NativeWindow {
 WebView2 ytAccountView;
 Panel ytAccountPanel;
 string ytLast="{\"signedIn\":false,\"name\":\"\",\"avatar\":\"\",\"premium\":false}";
 static bool YtOrigin(string value){
  Uri u;
  return Uri.TryCreate(value,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.IsDefaultPort&&u.UserInfo==""&&
   (u.Host=="youtube.com"||u.Host.EndsWith(".youtube.com",StringComparison.OrdinalIgnoreCase)||u.Host=="accounts.google.com"||u.Host=="myaccount.google.com");
 }
 const string YtRead=@"(()=>{let b=document.querySelector('button#avatar-btn, ytd-topbar-menu-button-renderer #avatar-btn');if(!b)return null;let im=b.querySelector('img');let name=b.getAttribute('aria-label')||'';if(/sign in/i.test(name))return null;let premium=!!document.querySelector('ytd-topbar-logo-renderer [title*=Premium], ytd-topbar-logo-renderer [aria-label*=Premium]');return {signedIn:true,name:document.querySelector('ytd-active-account-header-renderer #account-name,#account-name.ytd-active-account-header-renderer')?.textContent?.trim()||window.ytcfg?.get?.('ACCOUNT_NAME')||(/^(kontomeny|account menu|account|konto)$/i.test(name.trim())?'':name.replace(/^Account:?\s*/i,'')),avatar:im?im.src:'',premium}})()";
 async Task YtStatus(bool returned){
  try{
   var v=ytAccountView??youtubeView;
   if(v!=null&&!v.IsDisposed&&v.CoreWebView2!=null&&YtOrigin(v.CoreWebView2.Source)&&new Uri(v.CoreWebView2.Source).Host.EndsWith("youtube.com",StringComparison.OrdinalIgnoreCase)){
    string result=await v.CoreWebView2.ExecuteScriptAsync(YtRead);
    if(result!="null"){
     var serializer=new JavaScriptSerializer();
     var data=serializer.Deserialize<System.Collections.Generic.Dictionary<string,object>>(result);
     if(data!=null && v==youtubeView && String.IsNullOrWhiteSpace(Convert.ToString(data["name"]))){
      var core=v.CoreWebView2;
      if(await core.ExecuteScriptAsync("(()=>{let b=document.querySelector('#avatar-btn');if(!b||b.getAttribute('aria-expanded')==='true')return false;b.click();return true})()")=="true"){
       for(int i=0;i<5;i++){
        await Task.Delay(250);
        if(v.IsDisposed||v!=youtubeView||!YtOrigin(core.Source))return;
        var updated=await core.ExecuteScriptAsync(YtRead);
        if(updated=="null")break;
        data=serializer.Deserialize<System.Collections.Generic.Dictionary<string,object>>(updated);
        if(!String.IsNullOrWhiteSpace(Convert.ToString(data["name"])))break;
       }
       await core.ExecuteScriptAsync("if(document.querySelector('ytd-active-account-header-renderer')?.offsetWidth)document.querySelector('#avatar-btn')?.click()");
      }
     }
     if(data!=null)ytLast=serializer.Serialize(data);
    }else ytLast="{\"signedIn\":false,\"name\":\"\",\"avatar\":\"\",\"premium\":false}";
   }
   if(IsDisposed||web.CoreWebView2==null||web.CoreWebView2.Source!=origin)return;
   var ser=new JavaScriptSerializer();
   var obj=ser.Deserialize<System.Collections.Generic.Dictionary<string,object>>(ytLast);
   obj["returned"]=returned;
   web.CoreWebView2.PostWebMessageAsJson(ser.Serialize(new {ytSession=obj}));
  }catch(Exception){}
 }
 async void OpenYtAccount(){
  if(ytAccountPanel!=null)return;
  var panel=ytAccountPanel=new Panel{Dock=DockStyle.Fill,BackColor=BackColor};
  var v=ytAccountView=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};
  var bar=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(8)};
  var close=new Button{Text="Back to Relay",AutoSize=true,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
  var home=new Button{Text="YouTube",AutoSize=true,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
  bar.Controls.Add(close);bar.Controls.Add(home);
  panel.Controls.Add(v);panel.Controls.Add(bar);Controls.Add(panel);panel.BringToFront();insideCount++;panel.Disposed+=delegate{insideCount--;if(!IsDisposed&&social!=null)DisplaySocial();};
  close.Click+=async delegate{
   close.Enabled=false;
   await YtStatus(true);
   ytAccountView=null;ytAccountPanel=null;panel.Dispose();web.Focus();
  };
  home.Click+=delegate{if(v.CoreWebView2!=null)v.CoreWebView2.Navigate("https://www.youtube.com/");};
  try{
   await v.EnsureCoreWebView2Async(env);
   if(panel.IsDisposed)return;
   var c=v.CoreWebView2;
   c.Settings.IsWebMessageEnabled=false;
   c.NavigationStarting+=(s,e)=>{if(!YtOrigin(e.Uri))e.Cancel=true;};
   c.NewWindowRequested+=(s,e)=>{e.Handled=true;if(YtOrigin(e.Uri))c.Navigate(e.Uri);};
   c.NavigationCompleted+=async delegate{await YtStatus(false);};
   c.Navigate("https://www.youtube.com/");
  }catch{ytAccountView=null;ytAccountPanel=null;panel.Dispose();BeginInvoke(new Action(async ()=>await YtStatus(true)));}
 }
}
