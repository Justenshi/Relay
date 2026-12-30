using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.WinForms;

sealed partial class NativeWindow {
 WebView2 commentView;
 int commentRun;
 string commentVideo;
 const string CommentRead=@"(()=>{
 const list=document.querySelector('ytd-comments#comments')||document.querySelector('ytd-comments');
 const threads=list?[...list.querySelectorAll('ytd-comment-thread-renderer')]:[];
 const rows=[];
 for(const thread of threads.slice(OFFSET,OFFSET+60)){
  const main=thread.querySelector('ytd-comment-view-model,ytd-comment-renderer')||thread;
  const text=main.querySelector('#content-text')?.textContent?.trim();
  if(!text)continue;
  const author=main.querySelector('#author-text')?.textContent.trim()||'';
  const stamp=main.querySelector('#published-time-text a,a[href*=lc]');
  const id=stamp?new URL(stamp.href,location.href).searchParams.get('lc'):null;
  const img=main.querySelector('#author-thumbnail img,#author-thumbnail-button img');
  const reply=thread.querySelector('ytd-comment-replies-renderer #more-replies button,ytd-comment-replies-renderer #expander button');
 const replies=[...thread.querySelectorAll('ytd-comment-replies-renderer ytd-comment-view-model,ytd-comment-replies-renderer ytd-comment-renderer')].map(r=>({author:r.querySelector('#author-text')?.textContent.trim(),text:r.querySelector('#content-text')?.textContent.trim()})).filter(r=>r.text);
  const pressed=selector=>main.querySelector(selector)?.getAttribute('aria-pressed')==='true';
  rows.push({up:pressed('#like-button button'),down:pressed('#dislike-button button'),replies,index:threads.indexOf(thread),id:id||author+text.slice(0,100),author,text:text.slice(0,10000),when:stamp?.textContent.trim(),image:img?.src||'',likes:main.querySelector('#vote-count-middle')?.textContent.trim(),reply:reply?.textContent.trim()});
 }
 return {rows,next:Math.min(threads.length,OFFSET+60),notice:list?.querySelector('ytd-message-renderer')?.textContent.trim()||'',more:threads.length>OFFSET+60||!!list?.querySelector('ytd-continuation-item-renderer')};
 })()";
 async void ReadComments(string cmd){
  if(Regex.IsMatch(cmd,@"^creator:[a-zA-Z0-9_-]{11}\z")){
   try{
    var creator=new Dictionary<string,object>{{"id",cmd.Substring(8)},{"channel",""},{"avatar",""}};
    await CompleteCreator(creator);await FillPicture(creator);
    if(!IsDisposed)web.CoreWebView2.PostWebMessageAsJson(new JavaScriptSerializer().Serialize(new {creator}));
   }catch{}
   return;
  }
  var vote=Regex.Match(cmd,@"^vote:([a-zA-Z0-9_-]{11}):([a-zA-Z0-9_-]{1,160}):(like|dislike):([0-9]{1,10})\z");
  if(vote.Success){
   var view=commentView;
   if(view==null||commentVideo!=vote.Groups[1].Value)return;
   string key=vote.Groups[2].Value;
   try{
    string find=@"(()=>{for(const t of document.querySelectorAll('ytd-comments ytd-comment-thread-renderer')){
     const c=t.querySelector('ytd-comment-view-model,ytd-comment-renderer');
     const a=c?.querySelector('#published-time-text a,a[href*=lc]');
     if(a&&new URL(a.href,location.href).searchParams.get('lc')==='KEY')return c;
    }})()".Replace("KEY",key);
    string result=await view.CoreWebView2.ExecuteScriptAsync("(()=>{const c="+find+";const b=c?.querySelector('#"+vote.Groups[3].Value+"-button button');if(!b||b.disabled||!document.querySelector('ytd-masthead #avatar-btn'))return null;const prev=b.getAttribute('aria-pressed');b.click();return prev})()");
    await Task.Delay(950);
    if(view!=commentView||IsDisposed)return;
    string state="null";
    if(result!="null")state=await view.CoreWebView2.ExecuteScriptAsync("(()=>{const c="+find+";if(!c)return null;const on=id=>c.querySelector(id+' button')?.getAttribute('aria-pressed')==='true';return {up:on('#like-button'),down:on('#dislike-button'),likes:c.querySelector('#vote-count-middle')?.textContent.trim()}})()");
    web.CoreWebView2.PostWebMessageAsJson("{\"voteId\":\""+key+"\",\"video\":\""+commentVideo+"\",\"state\":"+state+"}");
   }catch{}
   return;
  }
  var thread=Regex.Match(cmd,@"^replies:([\w-]{11}):([0-9]{1,6}):([0-9]{1,10})\z");
  if(thread.Success){
   var v=commentView;
   if(v==null||thread.Groups[1].Value!=commentVideo)return;
   try{
    string index=thread.Groups[2].Value;
    await v.CoreWebView2.ExecuteScriptAsync("document.querySelectorAll('ytd-comments ytd-comment-thread-renderer')["+index+"]?.querySelector('ytd-comment-replies-renderer #more-replies button,ytd-comment-replies-renderer #expander button')?.click()");
    for(int attempt=0;attempt<10;attempt++){
     await Task.Delay(350);if(v!=commentView)return;
     string ready=await v.CoreWebView2.ExecuteScriptAsync("!!document.querySelectorAll('ytd-comments ytd-comment-thread-renderer')["+index+"]?.querySelector('ytd-comment-replies-renderer #content-text')");
     if(ready=="true")break;
    }
    if(v!=commentView)return;
    string rows=await v.CoreWebView2.ExecuteScriptAsync(CommentRead.Replace("OFFSET",index).Replace("+60","+1"));
    if(v==commentView)web.CoreWebView2.PostWebMessageAsJson("{\"replyData\":"+rows+",\"request\":\""+thread.Groups[3].Value+"\",\"index\":"+index+"}");
   }catch{}
   return;
  }
  if(!Regex.IsMatch(cmd,@"^(close|[\w-]{11}:[0-9]{1,10}:[0-9]{1,7})\z"))return;
  int run=++commentRun;
  string[] parts=cmd.Split(':');
  if(cmd=="close"||commentVideo!=parts[0]||parts[2]=="0"){
   if(commentView!=null)commentView.Dispose();
   commentView=null;commentVideo=null;
  }
  if(cmd=="close")return;
  var serializer=new JavaScriptSerializer{MaxJsonLength=8000000};
  try{
   int count=int.Parse(parts[2]);
   if(commentView==null){
    commentVideo=parts[0];
    var v=commentView=new WebView2{Width=1120,Height=820,TabStop=false};
    Controls.Add(v);v.SendToBack();
    await v.EnsureCoreWebView2Async(env);
    if(run!=commentRun)return;
    var c=v.CoreWebView2;
    c.IsMuted=true;c.Settings.IsWebMessageEnabled=false;
    c.DownloadStarting+=(s,e)=>{e.Cancel=true;};
    c.NewWindowRequested+=(s,e)=>e.Handled=true;
    c.NavigationStarting+=(s,e)=>{if(!e.Uri.StartsWith("https://www.youtube.com/watch?"))e.Cancel=true;};
    await c.AddScriptToExecuteOnDocumentCreatedAsync("if(top===window)addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement)e.target.pause()},true)");
    if(run!=commentRun)return;
    c.Navigate("https://www.youtube.com/watch?v="+commentVideo);
   }
   var core=commentView.CoreWebView2;
   string result="null";
   for(int i=0;i<24;i++){
    await Task.Delay(500);if(run!=commentRun||IsDisposed)return;
    if(i%4==0)await core.ExecuteScriptAsync(count==0?
     "document.querySelector('ytd-comments')?.scrollIntoView();window.scrollBy(0,350)":
     "Array.from(document.querySelectorAll('ytd-comment-thread-renderer')).pop()?.scrollIntoView();window.scrollBy(0,350)");
    result=await core.ExecuteScriptAsync(CommentRead.Replace("OFFSET",count.ToString()));
    if(result=="null")continue;
    var data=serializer.Deserialize<Dictionary<string,object>>(result);
    if((i>=3&&((System.Collections.IList)data["rows"]).Count>0)||Convert.ToString(data["notice"]).Length>0)break;
   }
   if(run==commentRun&&!IsDisposed)web.CoreWebView2.PostWebMessageAsJson("{\"comments\":"+result+",\"request\":\""+parts[1]+"\"}");
  }catch{if(run==commentRun&&!IsDisposed)web.CoreWebView2.PostWebMessageAsJson("{\"comments\":null,\"request\":\""+parts[1]+"\"}");}
 }
}
