function button(root,title,icon,fn){let b=el('button','square');b.title=title;b.setAttribute('aria-label',title);b.innerHTML=I(icon);b.onclick=fn;root.append(b);return b}
function add(n){
if(!parse(n)||rooms.has(n))return
const card=el('article'),video=el('div','video'),bar=el('div','bar'),r={card,n,video,silent:true,volume:pref.volume/100}
bar.style.setProperty('--scene','url(https://static-cdn.jtvnw.net/previews-ttv/live_user_'+n+'-640x360.jpg)');rooms.set(n,r);card.dataset.n=n;card.append(video,bar);wall.append(card)
const trigger=el('div','barEdge');card.append(trigger)
bar.innerHTML='<span class=avatar style="--color:'+['#78ebca','#bda2ff','#ffbf82','#81bcff','#f194b8'][(rooms.size-1)%5]+'">'+n.slice(0,2).toUpperCase()+'</span><strong>'+n+'</strong><div class=fill></div>'

const volume=el('div','volumeGroup')
bar.append(volume)
r.audio=button(volume,'Unmute','volume-x',()=>{
 if(muted){for(let a of rooms.values())a.silent=true;muted=false;r.silent=false}else r.silent=!r.silent
 if(!r.silent&&!r.volume)changeVolume(r,pref.volume)
 if(pref.solo&&!r.silent)for(let a of rooms.values())if(a!==r)a.silent=true
 mix()
})
let control=el('label','volumePanel')
control.innerHTML='<input type="range" min="0" max="100" step="1" aria-label="'+n+' volume"><output></output>'
volume.append(control)
r.range=control.firstChild;r.readout=control.lastChild
r.range.oninput=()=>{changeVolume(r,+r.range.value);if(r.volume&&(r.silent||muted))r.audio.click()}
volume.onwheel=e=>{if(!pref.wheel)return;e.preventDefault();changeVolume(r,Math.round(r.volume*100)-Math.sign(e.deltaY)*5)}
volumeDisplay(r)
r.soloButton=button(bar,'Listen only to this channel','radio',()=>{
 muted=false;for(let a of rooms.values())a.silent=a!==r
 if(!r.volume)changeVolume(r,pref.volume)
 mix()
 selected=n;chatUpdate.prev=focus
 if(chat.hidden)$('#chatToggle').click()
 window.refreshChat()
})
r.focusBtn=button(bar,'Focus or restore grid','maximize-2',()=>{focus=focus===n?'':n;layout()})
button(bar,'Pop out always on top','picture-in-picture-2',()=>window.popRelay(n))
button(bar,'Full screen','expand',()=>document.fullscreenElement?document.exitFullscreen():card.requestFullscreen())
button(bar,'Twitch channel and chat','external-link',()=>saveInRoom(n))
button(bar,'Close channel','x',()=>{release(r);card.remove();rooms.delete(n);if(focus===n)focus='';layout();save()})

}
function volumeDisplay(r){
 const value=Math.round(r.volume*100)
 r.range.value=value;r.readout.textContent=value+'%'
 r.range.setAttribute('aria-valuetext',value+' percent')
 r.range.style.setProperty('--level',value+'%')
}
function changeVolume(r,value){
 r.volume=Math.max(0,Math.min(100,value))/100;showSolo()
 volumeDisplay(r)
 if(r.ready){r.player.setVolume(r.volume);r.volumeChanged=Date.now()}
}
function requestStart(r){
 r.started=false
 let baseline=0;try{baseline=r.player.getCurrentTime?.()||0}catch{}
 const p=r.player,id=r.startId=(r.startId||0)+1
 function retry(i){
  if(r.startId!==id||r.player!==p||!r.ready||paused||rooms.get(r.n)!==r)return
  // Twitch can report unpaused while the initial Play overlay is still visible.
  try{if(i>0&&(p.getCurrentTime?.()>baseline||p.getPlaybackStats?.()?.fps>0))return}catch{}
  if(i===1||i===3||i===5)window.chrome?.webview?.postMessage('play-tile:'+r.n)
  else if(!r.started)try{p.play()}catch{}
  if(i<5)setTimeout(()=>retry(i+1),[850,1400,2400,3800,3500][i])
 }
 retry(0)
}
function release(r){r.startId=(r.startId||0)+1;r.playState="";r.card.classList.remove("needsPlay");r.ready=false;r.started=false;r.applied=undefined;r.lowered=false;r.restoreQuality=null;r.player=null;r.video.replaceChildren();r.preview=false}
function sync(r){
if((pref.sleep&&document.hidden)||(permitted&&!permitted.has(r))||paused||!window.Twitch){
if(!r.preview){release(r);r.preview=true
r.video.innerHTML='<img loading=lazy alt="" src="https://static-cdn.jtvnw.net/previews-ttv/live_user_'+r.n+'-640x360.jpg"><button title="Play stream">'+I('play')+'</button>'
r.video.querySelector('button').onclick=()=>{if(!window.Twitch)return window.open(tw+r.n,'_blank','noopener');priority=r.n;paused=false;layout()}}
}else if(!r.player){
release(r)
let mount=el('div');mount.id='player-'+r.n;r.video.append(mount)
let p=r.player=new Twitch.Player(mount.id,{channel:r.n,parent:[location.hostname],width:'100%',height:'100%',autoplay:true,muted:true})
p.addEventListener(Twitch.Player.PLAYING,()=>{if(r.player===p)r.started=true;if(r.player===p&&(backgroundStream(r)||pref.quality)&&!r.tuned&&p.getQualities()?.length){r.tuned=true;prefer(r)}});r.tuned=false;p.addEventListener(Twitch.Player.READY,()=>{if(r.player!==p)return;r.ready=true;r.sinceReady=Date.now();if(backgroundStream(r)||pref.quality)prefer(r);p.setVolume(r.volume);applyMix(r);statusLine();if($('#transport')?.classList.contains('holding'))p.pause();else requestStart(r)})
}
statusLine()
}
function applyMix(r){let off=muted||r.silent;r.card.classList.toggle('audio',!off);r.audio.innerHTML=I(off?'volume-x':'volume-2');r.audio.title=(off?'Unmute':'Mute')+' • wheel for volume';r.audio.setAttribute('aria-label',r.audio.title);if(r.ready&&r.applied!==off){r.changed=Date.now();r.player.setMuted(off);r.applied=off}}
function showSolo(){
 const audible=[...rooms.values()].filter(r=>!r.silent&&r.volume>0)
 for(let r of rooms.values()){
  let active=!paused&&!muted&&audible.length===1&&audible[0]===r
  if(active===r.indicating)continue
  r.indicating=active;r.soloButton.classList.toggle('soloActive',active)
  r.soloButton.setAttribute('aria-pressed',String(active))
 }
}
function mix(){for(let r of rooms.values())applyMix(r);showSolo();$('#mute').innerHTML=I(muted?'volume-2':'volume-x')+'<span class=label>'+(muted?'Restore mix':'Mute all')+'</span>';$('#mute').title=muted?'Restore mix':'Mute all'}
function statusLine(){let k=[...rooms.values()].filter(r=>r.player).length;$('#status').textContent=paused?'Preview mode · players unloaded':!window.Twitch&&rooms.size?'Player unavailable · open on Twitch':k+' player'+(k===1?'':'s')+' loaded'+(focus?' · Focus mode':'')}

const slot=el('div','vacant'),scrim=el('div','focusShade')
scrim.onclick=()=>switchChannel(0)
function stage(){
 let current=rooms.get(focus)
 if(!current)focus=''
 for(let r of rooms.values()){
  let active=current===r
  r.card.classList.toggle('spotlight',active)
  r.card.inert=!!current&&!active
  r.focusBtn.innerHTML=I(active?'minimize-2':'maximize-2')
  r.focusBtn.setAttribute('aria-pressed',String(active))
 }
 wall.classList.toggle('focused',!!current)
 if(!current){slot.remove();scrim.remove();return}
 if(current.card.previousSibling!==slot){
  slot.style.backgroundImage=current.card.querySelector('.bar').style.getPropertyValue('--scene')
  current.card.before(slot)
 }
 if(!scrim.isConnected)wall.append(scrim)
}
function snapshotTiles(){
 const box=wall.getBoundingClientRect()
 return Object.fromEntries([...rooms].map(([n,r])=>{
  const b=r.card.getBoundingClientRect()
  return [n,{x:Math.round(b.left-box.left),y:Math.round(b.top-box.top+wall.scrollTop),w:Math.round(b.width),h:Math.round(b.height)}]
 }))
}
function fitTileResize(source,n,wanted){
 // Try each possible number of neighbors beside the active tile. Prefer the
 // existing row and positions, then fit the other rows in the space left.
 const gap=12,W=wall.clientWidth-4,H=wall.clientHeight-4,bar=pref.hideBars?0:50,minH=300+bar
 const cols=Math.floor((W+gap)/(400+gap)),rows=Math.floor((H+gap)/(minH+gap))
 const names=[...rooms.keys()],count=names.length
 if(!cols||!rows||count>cols*rows)return null
 const original=source[n],others=names.filter(k=>k!==n)
 if(!original||others.some(k=>!Object.hasOwn(source,k)))return null
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,Math.round(v)))
 const cy=t=>t.y+t.h/2,cx=t=>t.x+t.w/2
 const simple={...original,w:clamp(wanted.w,400,W),h:clamp(wanted.h,minH,H)}
 if(simple.x+simple.w<=W+2&&simple.y+simple.h<=H+2&&others.every(k=>{
  const t=source[k]
  return t.x+t.w<=W+2&&t.y+t.h<=H+2&&(simple.x+simple.w+gap<=t.x||t.x+t.w+gap<=simple.x||simple.y+simple.h+gap<=t.y||t.y+t.h+gap<=simple.y)
 }))return {...source,[n]:simple}
 const orderX=(a,b)=>cx(source[a])-cx(source[b])
 others.sort((a,b)=>Math.abs(cy(source[a])-cy(original))-Math.abs(cy(source[b])-cy(original)))
 let best,cost=Infinity
 for(let side=0;side<=Math.min(count-1,cols-1);side++){
  const rowCount=Math.ceil((others.length-side)/cols)
  if(rowCount>=rows)continue
  const nearby=others.slice(0,side).concat(n).sort(orderX)
  const rest=others.slice(side).sort((a,b)=>cy(source[a])-cy(source[b]))
  const above=Math.min(rowCount,Math.round(rest.filter(k=>cy(source[k])<cy(original)).length/cols))
  const left=nearby.indexOf(n),right=side-left
  const w=clamp(wanted.w,400,W-side*(400+gap))
  const h=clamp(wanted.h,minH,H-rowCount*(minH+gap))
  const x=clamp(original.x,2+left*(400+gap),2+W-w-right*(400+gap))
  const y=clamp(original.y,2+above*(minH+gap),2+H-h-(rowCount-above)*(minH+gap))
  const out={[n]:{x,y,w,h}}
  function row(keys,start,end,top,bottom){
   if(!keys.length)return
   const span=Math.floor((end-start+gap)/keys.length)-gap
   for(const [i,key] of keys.entries()){
    const t=source[key],height=bottom-top
    const width=Math.min(span,Math.max(400,Math.round((height-bar)*16/9)),t.w)
    const high=Math.min(height,Math.max(minH,Math.round(width*9/16)+bar),t.h)
    const l=start+i*(span+gap)
    out[key]={x:clamp(t.x,l,l+span-width),y:clamp(t.y,top,bottom-high),w:width,h:high}
   }
  }
  row(nearby.slice(0,left),2,x-gap,y,y+h)
  row(nearby.slice(left+1),x+w+gap,W+2,y,y+h)
  for(let i=0;i<rowCount;i++){
   const keys=rest.slice(i*cols,(i+1)*cols).sort(orderX)
   const top=i<above?2:y+h+gap,end=i<above?y-gap:H+2
   const step=Math.floor((end-top+gap)/(i<above?above:rowCount-above))
   const t=top+step*(i<above?i:i-above)
   row(keys,2,W+2,t,t+step-gap)
  }
  let score=Math.hypot(w-wanted.w,h-wanted.h)*4+Math.hypot(x-original.x,y-original.y)
  for(const key of others){
   const a=source[key],b=out[key]
   score+=Math.hypot(cx(a)-cx(b),cy(a)-cy(b))*.35+Math.hypot(a.w-b.w,a.h-b.h)*.3
  }
  if(score<cost){best=out;cost=score}
 }
 return best
}

function packTiles(source,pinned){
 const width=wall.clientWidth,minH=pref.hideBars?300:350
 const placed=[],result={},names=[...rooms.keys()]
 if(pinned&&rooms.has(pinned))names.unshift(...names.splice(names.indexOf(pinned),1))
 for(const n of names){
  const wanted=Object.hasOwn(source,n)?source[n]:{x:2,y:2,w:Math.min(560,width-4),h:minH}
  const w=Math.min(width-4,Math.max(400,wanted.w)),h=Math.max(minH,wanted.h)
  const left=Math.round(Math.max(2,Math.min(width-w-2,wanted.x))),top=Math.max(2,Math.round(wanted.y))
  let x=left,y=top
  const hits=(px,py)=>placed.find(t=>px+w+10>t.x&&px<t.x+t.w+10&&py+h+10>t.y&&py<t.y+t.h+10)
  const block=hits(x,y)
  if(block){
   const spots=[[left,block.y-h-12],[block.x-w-12,top],[block.x+block.w+12,top]]
   const down=px=>{
    let py=top,t
    while((t=hits(px,py)))py=t.y+t.h+12
    return [px,py]
   }
   spots.push(down(left),down(2),down(width-w-2))
   let distance=Infinity
   for(const [a,b] of spots){
    if(a<2||a+w>width-2||b<2||hits(a,b))continue
    const d=Math.hypot(a-left,b-top)
    if(d<distance){x=a;y=b;distance=d}
   }
  }
  placed.push(result[n]={x,y,w,h})
 }
 if(!pinned&&names.length>1&&placed.some(t=>t.y+t.h>wall.clientHeight-2)){
  const first=names[0]
  return fitTileResize(result,first,result[first])||result
 }
 return result
}
function paintTiles(boxes){
 wall.classList.add('freeLayout')
 for(const [n,r] of rooms){
  const t=boxes[n]
  if(!t)continue
  for(const key of ['x','y','w','h'])r.card.style.setProperty('--free-'+key,t[key]+'px')
 }
}

function gridLimit(){
 return Math.max(1,Math.floor((wall.clientWidth+12)/416))
}
function resize(){
 if(wall.classList.contains('splitting'))return
 const barHeight=pref.hideBars?0:50,minHeight=300+barHeight
 const width=Math.max(1,wall.clientWidth-4),h=Math.max(1,wall.clientHeight-4),k=rooms.size
 const max=Math.min(gridLimit(),k||1),requested=Number(pref.cols)||0
 let cols=Math.min(max,requested||max)
 // Prefer the largest picture that fits all streams. If none fits, use the
 // widest grid so scrolling costs as few rows as possible.
 if(!requested&&k>2){
  let score=-1
  for(let n=1;n<=max;n++){
   const rows=Math.ceil(k/n),height=Math.floor((h+16)/rows)-16
   if(rows>1&&height<minHeight)continue
   const frame=Math.min((width+16)/n-16,(height-barHeight)*16/9)
   if(frame>score){score=frame;cols=n}
  }
 }
 const rows=Math.ceil(k/cols)||1,trio=k===3&&cols===2&&!requested
 const available=Math.floor((width+16)/cols)-16
 let row=Math.max(minHeight,Math.min(Math.floor(available*9/16)+barHeight,Math.floor((h+16)/rows)-16))
 if(requested)row=Math.max(minHeight,Math.round(available*9/16)+barHeight)
 if(trio)row=Math.max(minHeight,Math.min(Math.floor(available*9/16)+barHeight,h-minHeight-16))
 const tile=requested?available:Math.max(Math.min(400,available),Math.min(available,Math.ceil((row-barHeight)*16/9)))
 const remainder=k%cols
 const spare=h-(row+16)*(rows-1)
 const growLast=requested&&remainder&&spare>row&&cols%remainder===0
 const finalWidth=growLast?Math.min(Math.floor((width+16)/remainder)-16,Math.round((spare-barHeight)*16/9)):tile
 const lastHeight=growLast?Math.max(row,Math.floor(finalWidth*9/16)+barHeight):trio?Math.max(minHeight,Math.min(h-row-16,Math.floor(tile*.78*9/16)+barHeight)):row
 wall.classList.toggle('fit',!!k)
 wall.style.setProperty('--cols',cols)
 wall.style.setProperty('--tile',tile+'px')
 wall.style.setProperty('--row',row+'px')
 wall.style.gridTemplateRows=trio||growLast?'repeat('+(rows-1)+','+row+'px) '+lastHeight+'px':''
 wall.style.alignContent=k&&(row+16)*(rows-1)+lastHeight<=h?'center':'start'
 let i=0
 for(const r of rooms.values()){
  const target=r.n===focus?slot:r.card
  const count=Math.min(cols,k-Math.floor(i/cols)*cols)
  const fillLast=growLast&&count<cols
  const span=fillLast?2*cols/count:2
  target.style.gridColumn=(1+(fillLast?0:cols-count)+span*(i%cols))+' / span '+span
  target.style.gridRow=1+Math.floor(i/cols)
  target.style.maxWidth=fillLast?finalWidth+'px':trio&&i===2?Math.min(tile,Math.max(400,Math.round(tile*.78)))+'px':''
  i++
 }
 if(pref.freeLayout&&k&&!focus){
  paintTiles(packTiles(pref.freeLayout))
  gridButton.innerHTML=I('grid-2x2')+'Free'+I('chevron-down')
 }else wall.classList.remove('freeLayout')
 if(focus){
  const active=rooms.get(focus)?.card
  if(active){active.style.gridColumn=active.style.gridRow=active.style.maxWidth=''}
  let w=Math.min(width,Math.max(400,Math.min(width*.96,(h*.97-barHeight)*16/9)))
  wall.style.setProperty('--spotWidth',w+'px')
  wall.style.setProperty('--spotHeight',Math.min(h,Math.max(minHeight,w*9/16+barHeight))+'px')
  wall.style.setProperty('--spotY',wall.offsetTop+wall.clientHeight/2+'px')
  wall.style.setProperty('--shadeY',wall.offsetTop+'px')
 }
}
const gridMenu=el('div'),gridButton=$('#grid')
gridMenu.id='gridMenu';gridMenu.popover='auto'
gridMenu.setAttribute('role','group');gridMenu.setAttribute('aria-label','Grid layout')
gridButton.title='Choose a grid layout'
gridButton.setAttribute('aria-controls','gridMenu')
gridButton.setAttribute('aria-expanded','false')
document.body.append(gridMenu)
gridMenu.ontoggle=()=>gridButton.setAttribute('aria-expanded',String(gridMenu.matches(':popover-open')))
let closingGrid=false
gridButton.addEventListener('pointerdown',()=>{closingGrid=gridMenu.matches(':popover-open')})
function pickGrid(){
 if(closingGrid){closingGrid=false;gridMenu.hidePopover();return}
 if(gridMenu.matches(':popover-open'))return gridMenu.hidePopover()
 gridMenu.replaceChildren()
 const limit=gridLimit()
 for(let n=0;n<=4;n++){
  let b=el('button'),chosen=!pref.freeLayout&&n===(Number(pref.cols)||0)
  b.setAttribute('aria-pressed',String(chosen))
  b.innerHTML='<i style="--cells:'+(n||2)+'">'+'<b></b>'.repeat(n||4)+'</i>'+(n?n+' column'+(n===1?'':'s'):'Auto fit')+(chosen?I('check'):'')
  b.disabled=n>limit
  if(b.disabled)b.title='Widen the room to fit more columns'
  b.onclick=()=>{
   const before=new Map()
   if(!pref.reduce&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(let {card} of rooms.values())before.set(card,card.getBoundingClientRect())
   gridMenu.hidePopover();focus='';delete pref.freeLayout;pref.cols=n;layout();wall.scrollTop=0;save();gridButton.focus()
   for(let [card,a] of before){
    const z=card.getBoundingClientRect()
    if(!z.width||!z.height||z.top>innerHeight)continue
    card.animate([{transformOrigin:'0 0',transform:'translate('+(a.x-z.x)+'px,'+(a.y-z.y)+'px) scale('+a.width/z.width+','+a.height/z.height+')'},{transformOrigin:'0 0',transform:'none'}],{duration:225,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
  }
  gridMenu.append(b)
 }
 const free=el('button')
 free.setAttribute('aria-pressed',String(!!pref.freeLayout))
 free.innerHTML=I('maximize-2')+'Free layout'+(pref.freeLayout?I('check'):'')
 free.disabled=!rooms.size
 free.onclick=()=>{
  gridMenu.hidePopover()
  if(focus){focus='';layout()}
  pref.freeLayout=snapshotTiles()
  resize();save();toast('Drag a video to move · Drag any corner to resize')
 }
 gridMenu.append(free)
 if(pref.freeLayout){
  const reset=el('button')
  reset.innerHTML=I('layout-grid')+'Restore grid'
  reset.onclick=()=>{delete pref.freeLayout;focus='';gridMenu.hidePopover();layout();save()}
  gridMenu.append(reset)
 }
 const pos=gridButton.getBoundingClientRect()
 gridMenu.style.left=Math.max(8,Math.min(innerWidth-200,pos.right-192))+'px'
 gridMenu.style.top=Math.max(8,Math.min(innerHeight-292,pos.bottom+8))+'px'
 gridMenu.showPopover()
 ;(gridMenu.querySelector('[aria-pressed=true]:enabled')||gridMenu.querySelector('button:enabled')).focus({preventScroll:true})
}
window.addEventListener('resize',()=>{if(gridMenu.matches(':popover-open'))gridMenu.hidePopover()})
new ResizeObserver(resize).observe(wall)
function switchChannel(step){
let list=[...rooms.keys()]
if(!list.length)return
let index=list.indexOf(focus)
focus=step===0?'':list[index<0?(step>0?0:list.length-1):(index+step+list.length)%list.length]
layout()
}
$('#back').onclick=()=>switchChannel(-1)
$('#forward').onclick=()=>switchChannel(1)
$('#overview').onclick=()=>switchChannel(0)
function layout(){
wall.classList.toggle('hideBars',pref.hideBars)
document.body.classList.toggle('basic',!pref.depth)
$('#back').disabled=$('#forward').disabled=rooms.size<2
$('#overview').disabled=!focus
wall.style.setProperty('--wordmark',pref.wordmark/100);document.body.classList.toggle('flat',!pref.art);document.body.classList.toggle('solid',!pref.glass);
document.body.classList.toggle('reduce',pref.reduce)
$('#empty')?.remove()
if(!rooms.size){wall.innerHTML='<div id=empty>'+I('panels-top-left')+'<h1>Build your watch room</h1><p>Enter a Twitch name or paste a channel link above.<br>Pin free rewards in the sidebar as you browse.</p><button class=mint>'+I('plus')+'Add your first stream</button></div>';$('#empty button').onclick=()=>q.focus()}
$('#count').textContent=rooms.size
$('#eco').classList.toggle('on',pref.eco)
gridButton.innerHTML=I('grid-2x2')+(Number(pref.cols)||'Auto')+I('chevron-down')
$('#pause').disabled=!rooms.size||paused
playAll.disabled=!rooms.size
if(window.updateTransport)window.updateTransport()
stage();updateQuality();document.body.classList.toggle('efficient',pref.eco);allocate();for(let r of rooms.values())sync(r)
resize();mix();statusLine();if(window.refreshChat)window.refreshChat()
}
const playAll=el('button')
playAll.id='playAll';playAll.title='Play all and clear the active player limit'
playAll.innerHTML=I('play')+'<span>Play all</span>'
$('#pause').after(playAll)
$('#pause').innerHTML=I('square')+'<span>Stop all</span>'
$('#pause').title='Stop all and unload players'
$('#pause').onclick=()=>{paused=true;layout();window.relayPipAll?.(false)}
playAll.onclick=()=>{
 paused=false
 if(pref.cap){pref.cap=0;save();toast('Active player limit cleared')}
 layout()
 $('#transport')?.classList.remove('holding')
 for(let r of rooms.values())if(r.ready)requestStart(r)
 window.relayPipAll?.(true)
}
$('#eco').title='Reduce effects and idle work without changing quality'
gridButton.onclick=pickGrid
$('#eco').onclick=()=>{pref.eco=!pref.eco;layout();save();startMonitor();toast(pref.eco?'Eco mode · video quality unchanged':'Full visual effects')}
$('#mute').onclick=()=>{muted=!muted;mix()}
aside.hidden=innerWidth<=900


document.onkeydown=e=>{if(e.key==='Escape'&&focus&&!dialog.open){switchChannel(0);return}if(!pref.shortcuts||dialog.open||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==='/'){e.preventDefault();q.focus()}if(e.key==='m')$('#mute').click();if(e.key==='Escape'){focus='';layout()}}
if(pref.restore)for(let n of pref.channels||[])add(n)
layout()
let sdk=el('script');sdk.src='https://player.twitch.tv/js/embed/v1.js';sdk.onload=layout;document.head.append(sdk)
setInterval(()=>fetch('/ping').catch(()=>toast('Reopen Relay to reconnect to the local service.')),30000)

setInterval(()=>{
for(let r of rooms.values()){
if(!r.ready||Date.now()-r.changed<1500)continue
if(pref.eco&&document.hidden&&r.silent)continue
let vol=r.player.getVolume?.()
if(typeof vol==='number'&&!r.silent&&!muted&&Date.now()-(r.volumeChanged||0)>1400&&Math.abs(vol-r.volume)>.009){r.volume=vol;volumeDisplay(r)}
let actual=r.player.getMuted()
if(typeof actual!=='boolean'||actual===(muted||r.silent))continue
r.applied=actual
if(!muted)r.silent=actual
applyMix(r)
}showSolo()},1000)





