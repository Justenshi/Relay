;(function(){
if(!bridge)return
let state='idle',version='',notes='',percent=0,manual=false,queued=false,again=false
const send=x=>bridge.postMessage('update:'+x)
const check=()=>send(pref.betaBuild?'beta':'stable')
const busy=()=>['checking','downloading'].includes(state)
const text=()=>({idle:'Relay __RELAY_VERSION__',checking:'Checking for updates…',current:'You’re up to date · Relay __RELAY_VERSION__',available:'Relay '+version+' is available',ready:'Relay '+version+' is ready',downloading:'Downloading · '+percent+'%',error:'Update unavailable. Check your connection and try again.'}[state])
const css=el('style')
css.textContent='.choices{overflow-x:auto}.choices button{flex-shrink:0}.updateBox{margin:14px 0;padding:16px;border:1px solid #ffffff24;background:#ffffff09;border-radius:17px}.updateBox p{white-space:pre-line;line-height:1.55;max-height:160px;overflow:auto;color:#ccc}.updateBox progress{width:100%;accent-color:white}.updateBox .row{gap:8px;flex-wrap:wrap}.updateBox button{padding:0 16px}#settings.hasUpdate{position:relative}#settings.hasUpdate:after{content:"";position:absolute;right:0;top:0;width:8px;height:8px;border-radius:50%;background:#a7ffe7;box-shadow:0 0 9px #a7ffe7}'
document.head.append(css)
function paint(){
 const box=$('#updateBox')
 if(!box)return
 box.replaceChildren()
 const title=el('strong');title.textContent=text();box.append(title)
 if(notes&&['available','ready','downloading','current'].includes(state)){
  const desc=el('p');desc.textContent=notes;box.append(desc)
 }
 if(state==='downloading'){let meter=el('progress');meter.value=percent;meter.max=100;box.append(meter)}
 const row=el('div','row');row.style.marginTop='12px';box.append(row)
 function action(name,fn,primary=false){
  const b=el('button',primary?'mint':'box');b.textContent=name;b.onclick=fn;row.append(b)
 }
 if(state==='available')action('Update now',()=>{again=true;send('download')},true)
 if(state==='ready')action('Restart and update',()=>send('install'),true)
 if(!busy()&&!$('#updatePopup'))action('Check now',()=>{manual=true;check()})
 if($('#updatePopup'))action('Remind me later',()=>{again=false;dialog.close()})
 if(!$('#updatePopup')&&pref.history?.length){
  const history=el('details');history.innerHTML='<summary>Release history</summary>'
  for(const entry of pref.history){const item=el('p');item.textContent=entry.version+' · '+entry.notes;history.append(item)}
  box.append(history)
 }
}
function popup(){
 if(dialog.open||document.fullscreenElement){queued=true;return}
 queued=false;modal('Software update','<div id=updatePopup><div class=updateBox id=updateBox></div></div>');paint()
}
function resume(){if(queued&&['available','ready'].includes(state))popup()}
dialog.addEventListener('close',()=>{again=false;setTimeout(resume,100)})
document.addEventListener('fullscreenchange',resume)
window.updatePane=()=>{
 $('#options').insertAdjacentHTML('afterbegin','<div id=updateBox class=updateBox></div>');paint()
}
window.updatePref=k=>{
 if(k==='onExit')send(pref.onExit?'exit-on':'exit-off')
 if(k==='betaBuild'||(k==='autoCheck'&&pref.autoCheck)){manual=true;check()}
 if(k==='autoFetch'&&pref.autoFetch&&state==='available')send('download')
}
bridge.addEventListener('message',e=>{
 const m=e.data
 if(!m?.update)return
 state=m.update;version=m.version;notes=m.notes;percent=m.percent
 $('#settings').classList.toggle('hasUpdate',['ready','available','downloading'].includes(state))
 if(['available','current'].includes(state)){
  pref.history=[{version,notes},...(pref.history||[]).filter(x=>x.version!==version)].slice(0,8);save()
 }
 if(queued&&state==='current')queued=false
 if(state==='available'&&pref.autoFetch){send('download');return}
 if(state==='ready'){
  if(pref.onExit)send('exit-on')
  if(again){again=false;send('install');return}
 }
 if(state==='error'){again=false;if(manual&&!$('#updateBox'))toast(text())}
 if(['available','ready'].includes(state)&&!$('#updateBox'))popup()
 paint()
})
if(pref.autoCheck)setTimeout(check,1800)
})()
