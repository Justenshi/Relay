using System;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Text.RegularExpressions;
sealed partial class NativeWindow {
 Panel accountPanel;
 async void SyncFollowing(string channel=null,string code=null){
  if(accountPanel!=null)return;
  var panel=accountPanel=new Panel{Dock=DockStyle.Fill,BackColor=Color.FromArgb(22,22,24)};
  panel.Tag=channel;
  var bar=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(8)};
  var view=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};
  var label=new Label{AutoSize=true,ForeColor=Color.White,Padding=new Padding(6,10,0,0),Text="Sign in on Twitch, then open Following."};
  Func<string,Button> button=t=>{
   var b=new Button{Text=t,AutoSize=true,Height=34,ForeColor=Color.White,FlatStyle=FlatStyle.Flat,Padding=new Padding(6,0,6,0)};
   b.FlatAppearance.BorderColor=Color.DimGray;bar.Controls.Add(b);return b;
  };
  var close=button("Back to Relay");var login=button("Log in");var list=button("Following");var use=button("Import 0");
  use.Enabled=false;
  bar.Controls.Add(label);
  panel.Controls.Add(view);panel.Controls.Add(bar);Controls.Add(panel);panel.BringToFront();
  var timer=new System.Windows.Forms.Timer{Interval=800};
  panel.Disposed+=delegate{
   timer.Dispose();accountPanel=null;
   if(!IsDisposed&&!Disposing&&web.CoreWebView2!=null){
    if(social!=null&&social.CoreWebView2!=null){social.CoreWebView2.Reload();DisplaySocial();}
    web.CoreWebView2.PostWebMessageAsString("session-return");
   }
  };
  close.Click+=delegate{panel.Dispose();web.Focus();};
  try{
   await view.EnsureCoreWebView2Async(env);
   if(panel.IsDisposed)return;
   var c=view.CoreWebView2;
   const string target="https://www.twitch.tv/directory/following/channels";
   var names=new HashSet<string>();
   var json=new JavaScriptSerializer();
   bool busy=false;
   c.NavigationStarting+=(s,e)=>{
    Uri u;
    if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||!(u.Host=="twitch.tv"||u.Host.EndsWith(".twitch.tv")))e.Cancel=true;
   };
   c.NewWindowRequested+=Popup;
   c.Settings.IsWebMessageEnabled=false;
   if(channel!=null){
    list.Visible=false;use.Visible=false;
    label.Text="Twitch  ·  "+(channel=="login"?"Sign in, then return to Relay":channel);
    c.SourceChanged+=delegate{Uri u;if(Uri.TryCreate(c.Source,UriKind.Absolute,out u))label.Text=u.Host+"  ·  Twitch session";};
    login.Click+=delegate{c.Navigate("https://www.twitch.tv/login");};
    if(code!=null){
     login.Visible=false;
     c.Navigate("https://www.twitch.tv/activate?public=true&device-code="+Uri.EscapeDataString(code));
    }else c.Navigate("https://www.twitch.tv/"+channel);
    return;
   }
   login.Click+=delegate{names.Clear();use.Enabled=false;use.Text="Import 0";c.Navigate("https://www.twitch.tv/login");};
   list.Click+=delegate{c.Navigate(target);};
   use.Click+=delegate{
    if(names.Count==0||web.CoreWebView2.Source!=origin)return;
    web.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {relayFollowImport=names}));
    panel.Dispose();web.Focus();
   };
   timer.Tick+=async delegate{
    if(busy||panel.IsDisposed)return;
    busy=true;
    try{
     if(c.Source.Split('?','#')[0].TrimEnd('/')!=target){label.Text="After signing in, select Following above.";return;}
     string data=await c.ExecuteScriptAsync(@"(()=>{
       if(location.origin+location.pathname.replace(/\/$/,'')!=='https://www.twitch.tv/directory/following/channels')return [];
       if(document.querySelector('[data-a-target=login-button]'))return [];
       const root=document.querySelector('main')||document.body;
       return [...new Set([...root.querySelectorAll('a[href]')].filter(a=>a.origin===location.origin && !a.closest('aside,nav,header,[data-a-target=side-nav-bar],[data-test-selector=side-nav]') && a.getClientRects().length && /^\/[a-zA-Z0-9_]{1,25}\/?$/.test(a.pathname)).map(a=>a.pathname.split('/')[1].toLowerCase()))]
      })()");
     if(panel.IsDisposed||c.Source.Split('?','#')[0].TrimEnd('/')!=target)return;
     foreach(string n in json.Deserialize<string[]>(data)??new string[0])
      if(Regex.IsMatch(n,"^[a-z0-9_]{1,25}$")&&!Regex.IsMatch(n,"^(directory|downloads|videos|settings|login|search|subscriptions|wallet|turbo|inventory|drops|friends|jobs|store|prime|p)$"))names.Add(n);
     use.Text="Import "+names.Count;use.Enabled=names.Count>0;
     label.Text=names.Count>0?"Scroll to load more channels, then select Import.":"Waiting for followed channels. Sign in if needed.";
    }catch{if(!panel.IsDisposed)label.Text="Could not read the list. Reopen Following.";}finally{busy=false;}
   };
   c.Navigate(target);timer.Start();
  }catch{if(!panel.IsDisposed)label.Text="Twitch unavailable. Go back and try again.";}
 }
}
