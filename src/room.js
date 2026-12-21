function button(root,title,icon,fn){let b=el('button','square');b.title=title;b.setAttribute('aria-label',title);b.innerHTML=I(icon);b.onclick=fn;root.append(b);return b}
function add(n){
const tik=n.startsWith('tt:'),isYT=n.startsWith('yt:')||tik
if(!parse(n)||rooms.has(n))return
const card=el('article'),video=el('div','video'),bar=el('div','bar'),r={card,n,video,silent:true,volume:Number.isFinite(pref.levels?.[n])?Math.min(1,Math.max(0,pref.levels[n])):pref.volume/100}
const scene=tik?'':isYT?'https://i.ytimg.com/vi/'+n.slice(3)+'/hqdefault.jpg':'https://static-cdn.jtvnw.net/previews-ttv/live_user_'+n+'-640x360.jpg';r.scene=scene;bar.style.setProperty('--scene','url('+scene+')');rooms.set(n,r);card.dataset.n=n;card.append(video,bar);wall.append(card)
queueMicrotask(()=>window.decorateTile?.(r));const trigger=el('div','barEdge');card.append(trigger)
bar.innerHTML='<span class=avatar style="--color:'+['#78ebca','#bda2ff','#ffbf82','#81bcff','#f194b8'][(rooms.size-1)%5]+'">'+n.slice(0,2).toUpperCase()+'</span><strong></strong><div class=fill></div>'
bar.querySelector('strong').textContent=tik?'@'+n.slice(3):isYT?(window.ytTitle?.(n)||n.slice(3)):n

if(isYT&&!tik)queueMicrotask(()=>window.paintCreator?.(n))
if(n.startsWith('yt:'))button(bar,'Watch more videos','list-video',()=>window.showNextVideos?.(n))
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
r.range.onchange=save;r.range.oninput=()=>{changeVolume(r,+r.range.value);if(r.volume&&(r.silent||muted))r.audio.click()}
volume.onwheel=e=>{if(!pref.wheel)return;e.preventDefault();changeVolume(r,Math.round(r.volume*100)-Math.sign(e.deltaY)*5)}
volumeDisplay(r)
r.soloButton=button(bar,'Listen only to this channel','radio',()=>{
 muted=false;for(let a of rooms.values())a.silent=a!==r
 if(!r.volume)changeVolume(r,pref.volume)
 mix()
 if(tik)return
 if(isYT){window.showVideoComments?.(n);return}window.showStreamChat?.();selected=n;chatUpdate.prev=focus
 if(chat.hidden)$('#chatToggle').click()
 window.refreshChat()
})
r.focusBtn=button(bar,'Focus or restore grid','maximize-2',()=>{focus=focus===n?'':n;layout()})
if(!tik)button(bar,'Pop out · Hold Ctrl and drag to move. Hold Ctrl to use controls.','picture-in-picture-2',()=>window.popRelay(n))
button(bar,'Full screen','expand',()=>document.fullscreenElement?document.exitFullscreen():card.requestFullscreen())
if(!tik)button(bar,isYT?'View video comments':'Twitch channel and chat',isYT?'message-square':'external-link',()=>isYT?window.showVideoComments(n):saveInRoom(n))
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
 volumeDisplay(r);floatMix(r)
 if(r.ready){r.player.setVolume(r.volume);r.volumeChanged=Date.now()}
}
function mayResume(r){
 return !paused&&!r.offline&&!r.n.includes(':')&&r.ready&&r.player&&rooms.get(r.n)===r&&
 !window.sessionPaused?.(r.player)&&!window.floatingTiles?.has(r.n)&&
 !$('#transport')?.classList.contains('holding')&&!(pref.sleep&&document.hidden)
}
function checkTwitch(){
 const now=Date.now()
 for(const r of rooms.values()){
  if(!mayResume(r)||now<r.nextCheck)continue
  try{
   if(r.player.isPaused?.()===true||r.blocked||!r.started){
    requestStart(r)
   }
  }catch{}
 }
}
setInterval(checkTwitch,2000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTwitch()})
function requestStart(r){
 if(/^(yt|tt):/.test(r.n)){r.player?.play();return}
 if(!mayResume(r))return
 r.nextCheck=Date.now()+15000
 r.started=false
 let baseline=0;try{baseline=r.player.getCurrentTime?.()||0}catch{}
 const p=r.player,id=r.startId=(r.startId||0)+1
 function retry(i){
  if(r.startId!==id||r.player!==p||!mayResume(r))return
  // Twitch can report unpaused while the initial Play overlay is still visible.
  try{
   if(i>0&&!r.blocked&&p.isPaused?.()!==true&&(r.started||p.getCurrentTime?.()>baseline||p.getPlaybackStats?.()?.fps>0)){
    r.started=true;r.nextCheck=0;return
   }
  }catch{}
  if(i===1||i===3||i===5)window.chrome?.webview?.postMessage('play-tile:'+r.n)
  else try{p.play()}catch{}
  if(i<5)setTimeout(()=>retry(i+1),[850,1400,2400,3800,3500][i])
 }
 retry(0)
}
function release(r){r.offline=false;r.blocked=false;r.nextCheck=0;r.player?.destroy?.();r.startId=(r.startId||0)+1;r.playState="";r.card.classList.remove("needsPlay");r.ready=false;r.started=false;r.applied=undefined;r.lowered=false;r.restoreQuality=null;r.player=null;r.video.replaceChildren();r.preview=false}
function sync(r){
const floating=window.floatingTiles?.has(r.n)
r.card.classList.toggle('onMonitor',!!floating)
if(floating){
 if(!r.video.querySelector('.floatNote')){
  release(r)
  const note=el('div','floatNote')
  note.innerHTML=I('picture-in-picture-2')+'<strong>Playing in pop-out</strong><small>Hold Ctrl to move or close it</small>'
  r.video.append(note)
 }
 return
}

if(r.n.startsWith('tt:')&&!window.tikPlayer)return
if((pref.sleep&&document.hidden)||(permitted&&!permitted.has(r))||paused||(!r.n.startsWith('tt:')&&(r.n.startsWith('yt:')?typeof youtubePlayer!=='function':!window.Twitch))){
if(!r.preview){release(r);r.preview=true
r.video.innerHTML='<img loading=lazy alt=""><button title="Play stream">'+I('play')+'</button>';r.video.querySelector('img').src=r.scene
r.video.querySelector('button').onclick=()=>{if(!r.n.includes(':')&&!window.Twitch)return window.open(tw+r.n,'_blank','noopener');priority=r.n;paused=false;layout()}}
}else if(!r.player){
release(r)
let mount=el('div');mount.id='player-'+r.n;r.video.append(mount)
if(r.n.startsWith('tt:')){r.player=window.tikPlayer(r);r.ready=true;applyMix(r);statusLine()}else if(r.n.startsWith('yt:')){
 const p=r.player=youtubePlayer(mount,r,()=>{
  if(r.player!==p)return
  r.ready=true;r.sinceReady=Date.now();p.setVolume(r.volume);applyMix(r);statusLine()
  if($('#transport')?.classList.contains('holding')||(!pref.ytDetails?.[r.n]?.live&&!r.playRequested))p.pause();else requestStart(r);r.playRequested=false
 })
 }else{
let p=r.player=new Twitch.Player(mount.id,{channel:r.n,parent:[location.hostname],width:'100%',height:'100%',autoplay:true,muted:true})
for(const [key,event] of [['PLAYBACK_BLOCKED','blocked'],['OFFLINE','offline'],['ONLINE','online']]){
 if(Twitch.Player[key])p.addEventListener(Twitch.Player[key],()=>{if(r.player!==p)return
  window.devPlayerEvent?.(r,event,0)
  if(event==='offline'){r.offline=true;r.startId++;r.started=false}
  if(event==='online'){const wasOffline=r.offline;r.offline=false;if(wasOffline&&mayResume(r))requestStart(r)}
  if(event==='blocked'){r.blocked=true;r.started=false}})
}
if(Twitch.Player.PAUSE)p.addEventListener(Twitch.Player.PAUSE,()=>{
 if(r.player!==p||!r.started)return
 r.started=false;r.nextCheck=Date.now()+500
})
p.addEventListener(Twitch.Player.PLAYING,()=>{if(r.player===p){
 if(paused||$('#transport')?.classList.contains('holding')){p.pause();return}
 r.offline=false;r.started=true;r.blocked=false;r.nextCheck=0
 }if(r.player===p&&(backgroundStream(r)||pref.quality)&&!r.tuned&&p.getQualities()?.length){r.tuned=true;prefer(r)}});r.tuned=false;p.addEventListener(Twitch.Player.READY,()=>{if(r.player!==p)return;r.ready=true;r.sinceReady=Date.now();if(backgroundStream(r)||pref.quality)prefer(r);p.setVolume(r.volume);applyMix(r);statusLine();if($('#transport')?.classList.contains('holding'))p.pause();else requestStart(r)})
}
}
statusLine()
}
function floatMix(r){
 if(window.floatingTiles?.has(r.n))window.chrome.webview.postMessage('floatSound:'+r.n+'|'+(document.body.dataset.platform==='tiktok'||muted||r.silent?0:Math.round(r.volume*100)))
}
function applyMix(r){floatMix(r);let off=document.body.dataset.platform==='tiktok'||muted||r.silent;r.card.classList.toggle('audio',!off);r.audio.innerHTML=I(off?'volume-x':'volume-2');r.audio.title=(off?'Unmute':'Mute')+' • wheel for volume';r.audio.setAttribute('aria-label',r.audio.title);if(r.ready&&r.applied!==off){r.changed=Date.now();r.player.setMuted(off);r.applied=off}}
function showSolo(){window.glassTone?.();
 const audible=[...rooms.values()].filter(r=>!r.silent&&r.volume>0)
 for(let r of rooms.values()){
  let active=!paused&&!muted&&audible.length===1&&audible[0]===r
  if(active===r.indicating)continue
  r.indicating=active;r.soloButton.classList.toggle('soloActive',active)
  r.soloButton.setAttribute('aria-pressed',String(active))
 }
}
function mix(){for(let r of rooms.values())applyMix(r);showSolo();$('#mute').innerHTML=I(muted?'volume-2':'volume-x')+'<span class=label>'+(muted?'Restore mix':'Mute all')+'</span>';$('#mute').title=muted?'Restore mix':'Mute all'}
function statusLine(){let k=[...rooms.values()].filter(r=>r.player).length;$('#status').textContent=paused?'Preview mode · players unloaded':!window.Twitch&&[...rooms.keys()].some(n=>!n.includes(':'))?'Player unavailable · open on Twitch':k+' player'+(k===1?'':'s')+' loaded'+(focus?' · Focus mode':'')}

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
 const gap=12,W=wall.clientWidth-4,H=wall.clientHeight-4,bar=(pref.liveTint||pref.hideBars)?0:50,minH=300+bar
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
 const width=wall.clientWidth,minH=(pref.liveTint||pref.hideBars)?300:350
 const placed=[],result={},names=[...rooms.keys()]
 if(pref.locks?.length)names.sort((a,b)=>Number(pref.locks.includes(b))-Number(pref.locks.includes(a)))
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
 if(!pinned&&!names.some(n=>pref.locks?.includes(n))&&names.length>1&&placed.some(t=>t.y+t.h>wall.clientHeight-2)){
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
 const barHeight=(pref.liveTint||pref.hideBars)?0:50,minHeight=300+barHeight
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
 const rows=Math.ceil(k/cols)||1
 const available=Math.floor((width+16)/cols)-16
 // Explicit columns are width-driven. Auto only scales down for a grid that fits.
 const budget=Math.floor((h+16)/rows)-16
 const fillWidth=requested||budget<minHeight
 const natural=Math.round(available*9/16)+barHeight
 const row=Math.max(minHeight,fillWidth?natural:Math.min(natural,budget))
 const tile=fillWidth?available:Math.min(available,Math.ceil((row-barHeight)*16/9))
 const remainder=k%cols
 const key=cols+':'+remainder
 const saved=pref.rowSlots?.[key]
 const offsets=Array.isArray(saved)&&saved.length===remainder&&saved.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=2*(cols-1)&&(!i||x>=saved[i-1]+2))
  ?saved:Array.from({length:remainder},(_,i)=>cols-remainder+2*i)
 wall.dropGrid={cols,key,offsets}
 const lastHeight=row
 wall.classList.toggle('fit',!!k)
 wall.style.setProperty('--cols',cols)
 wall.style.setProperty('--tile',tile+'px')
 wall.style.setProperty('--row',row+'px')
 wall.style.gridTemplateRows=''
 wall.style.alignContent=k&&(row+16)*(rows-1)+lastHeight<=h?'center':'start'
 let i=0
 for(const r of rooms.values()){
  const target=r.n===focus?slot:r.card
  const count=Math.min(cols,k-Math.floor(i/cols)*cols)
  const offset=count<cols?offsets[i%cols]:2*(i%cols)
  target.style.gridColumn=(1+offset)+' / span 2'
  target.style.gridRow=1+Math.floor(i/cols)
  target.style.maxWidth=''
  i++
 }
 if(!focus&&window.primaryLayout?.())return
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
   window.markLayout?.();pref.primary='';pref.locks=[];gridMenu.hidePopover();focus='';delete pref.freeLayout;pref.cols=n;layout();wall.scrollTop=0;save();gridButton.focus()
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
  window.markLayout?.();pref.primary='';pref.freeLayout=snapshotTiles()
  resize();save();toast('Drag a video to move · Drag any corner to resize')
 }
 gridMenu.append(free)
 if(pref.freeLayout){
  const reset=el('button')
  reset.innerHTML=I('layout-grid')+'Restore grid'
  reset.onclick=()=>{window.markLayout?.();pref.locks=[];pref.primary='';delete pref.freeLayout;focus='';gridMenu.hidePopover();layout();save()}
  gridMenu.append(reset)
 }

 const pos=gridButton.getBoundingClientRect()
 gridMenu.style.left=Math.max(8,Math.min(innerWidth-200,pos.right-192))+'px'
 gridMenu.style.top=Math.max(8,Math.min(innerHeight-292,pos.bottom+8))+'px'
 gridMenu.showPopover()
 ;(gridMenu.querySelector('[aria-pressed=true]:enabled')||gridMenu.querySelector('button:enabled')).focus({preventScroll:true})
}
window.addEventListener('resize',()=>{if(gridMenu.matches(':popover-open'))gridMenu.hidePopover()})
let resizeFrame=0
new ResizeObserver(()=>{
 if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize()})
}).observe(wall)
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
function layout(){window.restoreArrangement?.();window.styleRoom?.();window.glassTone?.();
wall.classList.toggle('liveTint',!!pref.liveTint);wall.classList.toggle('hideBars',pref.hideBars);wall.classList.toggle('ambient',!!pref.ambient)
document.body.classList.toggle('basic',!pref.depth)
$('#back').disabled=$('#forward').disabled=rooms.size<2
$('#overview').disabled=!focus
document.body.dataset.skin=pref.skin;wall.style.setProperty('--wordmark',pref.wordmark/100);document.body.classList.toggle('flat',!pref.art);document.body.classList.toggle('solid',!pref.glass);
document.body.classList.toggle('reduce',pref.reduce)
$('#empty')?.remove()
if(!rooms.size){wall.innerHTML='<div id=empty>'+I('panels-top-left')+'<h1>Build your watch room</h1><p>Enter a Twitch name or paste a YouTube video link.<br>Pin free rewards in the sidebar as you browse.</p><button class=mint>'+I('plus')+'Add your first stream</button></div>';$('#empty button').onclick=()=>q.focus()}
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
 for(let r of rooms.values()){if(r.ready)requestStart(r);else if(r.n.startsWith('yt:'))r.playRequested=true}
 window.relayPipAll?.(true)
}
$('#eco').title='Reduce effects and idle work without changing quality'
gridButton.onclick=pickGrid
$('#eco').onclick=()=>{pref.eco=!pref.eco;layout();save();startMonitor();toast(pref.eco?'Eco mode · video quality unchanged':'Full visual effects')}
$('#mute').onclick=()=>{muted=!muted;mix()}
aside.hidden=true;$('#chat').hidden=false


document.onkeydown=e=>{if(e.key==='Escape'&&focus&&!dialog.open){switchChannel(0);return}if(!pref.shortcuts||dialog.open||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==='/'){e.preventDefault();q.focus()}if(e.key==='m')$('#mute').click();if(e.key==='Escape'){focus='';layout()}}
let session11
try{session11=JSON.parse(localStorage.roomSession11||'null')}catch{}
if(pref.restore&&session11&&session11.names===JSON.stringify(pref.channels)){
 if(session11.stopped)paused=true
 if(pref.channels?.includes(session11.focus))focus=session11.focus
}
const launchRoom=(pref.channels||[]).filter(n=>typeof n==='string'&&parse(n))
const recover=()=>{if(!launchRoom.length)return;for(const n of launchRoom)if(!rooms.has(n))add(n);layout();toast('Room recovered · audio starts muted')}
window.chrome?.webview?.addEventListener('message',e=>{if(e.data?.recoverRoom)recover()})
if(pref.restore||performance.getEntriesByType('navigation')[0]?.type==='reload')for(let n of launchRoom)add(n)
layout()
let sdk=el('script');sdk.src='https://player.twitch.tv/js/embed/v1.js';sdk.onload=layout;document.head.append(sdk)
setInterval(()=>fetch('/ping').catch(()=>toast('Reopen Relay to reconnect to the local service.')),30000)

setInterval(()=>{
for(let r of rooms.values()){
if(!r.ready||Date.now()-r.changed<1500)continue
if(pref.eco&&document.hidden&&r.silent)continue
let vol=r.player.getVolume?.()
if(!r.attenuated&&typeof vol==='number'&&!r.silent&&!muted&&Date.now()-(r.volumeChanged||0)>1400&&Math.abs(vol-r.volume)>.009){r.volume=vol;volumeDisplay(r)}
let actual=r.player.getMuted()
if(typeof actual!=='boolean'||actual===(document.body.dataset.platform==='tiktok'||muted||r.silent))continue
r.applied=actual
if(document.body.dataset.platform==='tiktok'){r.applied=undefined;applyMix(r);continue}
if(!muted)r.silent=actual
applyMix(r)
}showSolo()},1000)







