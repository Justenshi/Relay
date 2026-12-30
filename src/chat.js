const chat=$('#chat'), channels=$('#channels'), frame=$('#conversation')
let selected='',folded=false
function chatUpdate(){
window.syncComments?.()
const twitchRooms=[...rooms].filter(([n])=>!/^(yt|tt):/.test(n))
if(!twitchRooms.some(([n])=>n===selected))selected=twitchRooms[0]?.[0]||''
$('#chatToggle').classList.toggle('on',!chat.hidden)
let showing=aside.classList.contains('forYou')
$('#side').classList.toggle('on',!aside.hidden&&!showing)
$('#forYouToggle')?.classList.toggle('on',!aside.hidden&&showing)
if(pref.follow&&focus&&twitchRooms.some(([n])=>n===focus)&&focus!==chatUpdate.prev)selected=focus;chatUpdate.prev=focus;if(chat.hidden||(pref.sleep&&document.hidden)){frame.replaceChildren();return}
channels.replaceChildren()
for(let [n,r] of twitchRooms){
let b=el('button',selected===n?'on':'')
b.append(window.profileBadge?.({n})||r.card.querySelector('.avatar').cloneNode(true),n)
if(n===selected)b.insertAdjacentHTML('beforeend','<span class=fill></span>'+I('check'))
b.onclick=()=>{selected=n;chatUpdate()};channels.append(b)}
channels.hidden=folded
$('#fold').innerHTML='Channels ('+twitchRooms.length+') '+I('chevron-down')
$('#fold').classList.toggle('folded',folded)
$('#chatName').textContent=selected?'# '+selected:'Add a stream to view chat'
$('#pop').hidden=!selected
$('#pop').href=tw+'popout/'+selected+'/chat?popout='
if(!selected){frame.replaceChildren();return}
if(window.useSocialChat && !window.socialError){frame.replaceChildren();window.updateChatView?.();return}
if(frame.firstChild?.dataset.n===selected)return
let f=el('iframe');f.title=selected+' Twitch chat';f.dataset.n=selected
f.src=tw+'embed/'+selected+'/chat?parent='+location.hostname+'&darkpopout'
frame.replaceChildren(f)
}
let lastPanel='chat',moving=false,drag=null
const handle=el('button','pull')
handle.innerHTML='<span>‹</span>';document.body.append(handle)
function edgeState(){window.syncCompactDock?.();
handle.hidden=!(chat.hidden&&aside.hidden)||pref.edge===false
handle.title='Open '+lastPanel+' • click or drag '+(document.body.classList.contains('sidebarLeft')?'right':'left')
handle.setAttribute('aria-label',handle.title)
}
async function slide(target,show,portion=0){
let width=target.getBoundingClientRect().width
if(!width||!window.relayTiming)return
const options=relayTiming(show?285:185,!show)
if(!options.duration)return
const quiet=pref.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches
const sign=document.body.classList.contains('sidebarLeft')?-1:1
const distance=quiet?0:innerWidth<=900||portion>0&&portion<1?width:Math.min(width*.13,48)
const frame=k=>({transform:'translateX('+sign*distance*k+'px)',opacity:1-k})
const a=relayAnimate(target,[frame(1-portion),frame(show?0:1)],{...options,fill:'both'})
try{await a.finished}catch{}finally{a.cancel()}
}
async function panel(which){
if(moving||drag)return
if(chat.classList.contains('suggesting')&&which!=='chat')window.dismissNext?.();moving=true;handle.hidden=true
let target=which==='chat'?chat:aside,old=!chat.hidden?chat:!aside.hidden?aside:null
let changing=target===aside&&old===aside&&which!==lastPanel
lastPanel=which
try{
if(target===aside){
 aside.classList.toggle('forYou',which==='channels')
 $('#hide').setAttribute('aria-label','Collapse '+which)
 if(which==='channels')window.loadForYou?.()
}
if(changing)return
if(old){await slide(old,false,1);old.hidden=true}
if(old!==target){target.hidden=false;window.syncCompactDock?.();chatUpdate();await slide(target,true)}
}finally{moving=false;chatUpdate();edgeState()}
}
handle.onpointerdown=e=>{
if(e.button||moving)return
handle.setPointerCapture(e.pointerId)
drag={x:e.clientX,target:lastPanel==='chat'?chat:aside,k:0}
}
handle.onpointermove=e=>{
if(!drag)return
let left=document.body.classList.contains('sidebarLeft'),delta=(drag.x-e.clientX)*(left?-1:1),t=drag.target
if(delta<5&&!drag.k)return
if(t.hidden){t.hidden=false;if(lastPanel==='channels')window.loadForYou?.();chatUpdate()}
drag.k=Math.min(1,Math.max(0,delta/t.offsetWidth))
t.style.transform=innerWidth>900?'none':'translateX('+((1-drag.k)*100*(left?-1:1))+'%)'
t.style.opacity=drag.k
if(innerWidth>900)t.style[left?'marginLeft':'marginRight']=-(1-drag.k)*t.offsetWidth+'px'
}
handle.onpointerup=handle.onpointercancel=async e=>{
if(!drag)return
let {target:t,k}=drag;drag=null
if(!k&&t.hidden)return
moving=true
let show=e.type==='pointerup'&&k>.23
t.style.transform=t.style.marginRight=t.style.marginLeft=t.style.opacity=''
await slide(t,show,k);t.hidden=!show;moving=false;chatUpdate();edgeState()
}
handle.onclick=()=>{if(!moving&&!handle.hidden)panel(lastPanel)}
edgeState()

$('#fold').onclick=()=>{folded=!folded;chatUpdate()}
$('#chatToggle').onclick=$('#minChat').onclick=()=>panel('chat')
$('#side').onclick=$('#hide').onclick=()=>panel('rewards')
chatUpdate()
window.refreshChat=chatUpdate


