using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
sealed partial class NativeWindow{
 async void CheckWindow(){
 try{
 var core=web.CoreWebView2;
 await Task.Delay(2500);
 File.WriteAllText("native-test.log","");Action<string> log=s=>File.AppendAllText("native-test.log",s+Environment.NewLine);
 log("Window style "+FormBorderStyle+" Bounds "+Bounds+" Client "+ClientSize+" Web "+web.Bounds);
 log(await core.ExecuteScriptAsync("JSON.stringify([document.title,getComputedStyle(document.querySelector('header')).webkitAppRegion, document.querySelector('.meter').innerText])"));
 using(var file=File.Create("native.png"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
 await core.ExecuteScriptAsync("window.testResult='waiting';api('status').then(x=>window.testResult=x.error?'error':x.login?'connected':'signed out')");
 await Task.Delay(400);
 log(await core.ExecuteScriptAsync("window.testResult"));
 await core.ExecuteScriptAsync("document.querySelector('.tw').click();document.querySelector('#importNow').click()");
 await Task.Delay(6000);
 if(accountPanel==null)throw new Exception("Import did not open");
 foreach(Control ctrl in accountPanel.Controls){
  var importView=ctrl as Microsoft.Web.WebView2.WinForms.WebView2;
  if(importView!=null){
   log("Twitch panel "+importView.CoreWebView2.Source.Split('?')[0]);
   log(await importView.CoreWebView2.ExecuteScriptAsync("document.title"));
  }
 }
 accountPanel.Dispose();
 if(ClientSize!=Size||web.Bounds!=ClientRectangle)throw new Exception("Unexpected frame");
 var start=Bounds;Grip("se");startCursor.Offset(-80,-40);Grip("move");Grip("end");
 log("Resize "+Bounds);
 if(Width!=start.Width+80||Height!=start.Height+40)throw new Exception("Resize failed");
 Bounds=start;
 await Task.Delay(350);
 foreach(string cmd in new[]{"resizeWindow","resizeWindow","minWindow"}){
 await core.ExecuteScriptAsync("document.getElementById('"+cmd+"').click()");
 await Task.Delay(450);log(cmd+" "+WindowState+" "+Bounds);
 }
 WindowState=FormWindowState.Normal;
 await Task.Delay(300);
 Full(true);log("Full "+Bounds);Full(false);log("Exit full "+Bounds);
 await core.ExecuteScriptAsync("submit('summit1g')");
 await Task.Delay(4500);
 log(await core.ExecuteScriptAsync("JSON.stringify([rooms.size,rooms.get('summit1g').ready,document.querySelector('.meter').innerText])"));
 await core.ExecuteScriptAsync("document.getElementById('closeWindow').click()");
 await Task.Delay(900);
 if(!IsDisposed){log("close failed");Close();}
 }catch(Exception ex){if(!IsDisposed){File.WriteAllText("native-error.txt",ex.ToString());Close();}}
 }
}

