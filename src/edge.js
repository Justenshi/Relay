function dividerShape(id){
return '<svg viewBox="0 0 38 96" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".72"/><stop offset=".5" stop-color="#fff"/><stop offset=".65" stop-color="#fff" stop-opacity=".72"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient></defs><path stroke="url(#'+id+')"/></svg>'
}
handle.innerHTML=dividerShape('openLine')
const tray=$('#tray')
tray.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target===tray)tray.classList.add('shown')})
document.addEventListener('pointerdown',e=>{if(!tray.contains(e.target))tray.classList.remove('shown')})
for(const [target,knob,name] of [[aside,$('#hide'),'rewards'],[chat,$('#minChat'),'chat']]){
 knob.innerHTML=dividerShape(name+'Line')
 let start=null,progress=0,swiped=false
 knob.onclick=()=>{if(!swiped)panel(target===aside?lastPanel:name);swiped=false}
 knob.onpointerdown=e=>{
  if(moving||drag||e.button)return
  swiped=false;start=e.clientX;progress=0;knob.setPointerCapture(e.pointerId)
 }
 knob.onpointermove=e=>{
  if(start===null||pref.reduce)return
  let left=document.body.classList.contains('sidebarLeft'),dx=(e.clientX-start)*(left?-1:1)
  if(!swiped&&dx<6)return
  swiped=true;progress=Math.min(1,Math.max(0,dx/target.offsetWidth))
  target.style.opacity=1-progress
  if(innerWidth>900)target.style[left?'marginLeft':'marginRight']=-progress*target.offsetWidth+'px'
  else target.style.transform='translateX('+(progress*100*(left?-1:1))+'%)'
 }
 knob.onpointerup=knob.onpointercancel=knob.onlostpointercapture=async e=>{
  if(start===null)return
  start=null
  if(!swiped)return
  moving=true
  let close=e.type==='pointerup'&&progress>.18
  target.style.opacity=target.style.marginRight=target.style.marginLeft=target.style.transform=''
  await slide(target,!close,1-progress)
  target.hidden=close;if(target!==aside)lastPanel=name;moving=false;chatUpdate();edgeState()
  setTimeout(()=>swiped=false,0)
 }
}

