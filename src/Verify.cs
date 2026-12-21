using System;
using System.IO;
using System.Threading.Tasks;
sealed partial class NativeWindow{
 async void CheckWindow(){
 try{
 var core=web.CoreWebView2;
 Action<string> log=s=>File.AppendAllText("av.log",s+Environment.NewLine);
 await Task.Delay(750);
 log(await core.ExecuteScriptAsync("window.openRelayMixer();window.ac=new AudioContext();window.srcNode=ac.createConstantSource();srcNode.offset.value=0;srcNode.connect(ac.destination);srcNode.start();ac.resume();document.querySelector('#masterGain').value"));
 await Task.Delay(1800);ScanSound(false);await Task.Delay(350);
 log(await core.ExecuteScriptAsync("[ac.state,document.querySelector('#sessionInfo').textContent]"));
 FloatChannel("yt:demoSample0|0|0");
 await Task.Delay(3600);
 var f=floats["yt:demoSample0"];
 var c=((Microsoft.Web.WebView2.WinForms.WebView2)f.Controls[0]).CoreWebView2;
 foreach(var size in new[]{new System.Drawing.Size(660,554),new System.Drawing.Size(480,330)}){
 f.Size=size;await Task.Delay(350);
 log(await c.ExecuteScriptAsync("[screen.width,innerWidth,innerHeight,document.querySelector('#screen').tagName,document.querySelector('#screen').offsetWidth,document.querySelector('#screen').offsetHeight]"));
 }
 f.Close();
 }catch(Exception e){File.AppendAllText("av.log",e.ToString());}finally{Close();}
 }
}
