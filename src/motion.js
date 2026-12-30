;(function(){
const body=document.body,root=document.documentElement
const osQuiet=matchMedia('(prefers-reduced-motion: reduce)')
const activeMotion=new Set()
window.relayTiming=(ms,exit=false)=>({
 duration:window.busyRoom||!pref.motion?0:osQuiet.matches||pref.reduce?115:Math.round(ms*(pref.motion===3?1.38:1)),
 easing:exit?'cubic-bezier(.4,0,.8,.4)':'cubic-bezier(.22,1,.36,1)'
})
window.relayAnimate=(node,frames,options)=>{
 const a=node.animate(frames,options)
 activeMotion.add(a)
 const remove=()=>activeMotion.delete(a)
 a.finished.then(remove,remove)
 return a
}
function settle(){for(const a of activeMotion)if(a.playState==='running')a.finish()}
osQuiet.addEventListener('change',settle)
pref.reduce=pref.motion<2


const key=()=>JSON.stringify([...rooms.keys()].sort())
const state=()=>structuredClone({cols:pref.cols,freeLayout:pref.freeLayout||null,rowSlots:pref.rowSlots||{},primary:pref.primary||'',locks:pref.locks||[],order:[...rooms.keys()]})
let current=key(),stack=[]
const undo=button($('#presets').parentNode,'Undo layout · Ctrl+Z','undo-2',rollback)
undo.id='undoLayout';undo.disabled=true
window.markLayout=()=>{stack.push(state());if(stack.length>30)stack.shift();undo.disabled=false}
function apply(s){
 const {order,...settings}=structuredClone(s)
 Object.assign(pref,settings)
 if(order?.length===rooms.size&&order.every(n=>rooms.has(n))){
  const list=order.map(n=>rooms.get(n));rooms.clear()
  for(const r of list){rooms.set(r.n,r);if(wall.moveBefore)wall.moveBefore(r.card,null);else r.card.style.order=rooms.size}
 }
}
function rollback(){
 if(!stack.length||current!==key())return
 focus='';apply(stack.pop());undo.disabled=!stack.length;layout();save()
}
window.saveArrangement=()=>{
 if(!pref.memory||!rooms.size||current!==key())return
 pref.layouts=[{key:current,state:state()},...(pref.layouts||[]).filter(x=>x.key!==current)].slice(0,20)
}
window.restoreArrangement=()=>{
 if(current===key())return
 current=key();stack=[];undo.disabled=true
 const record=pref.memory&&pref.layouts?.find(x=>x.key===current)
 if(record&&!window.openingPreset)apply(record.state)
 else{
  if(!rooms.has(pref.primary))pref.primary=''
  pref.locks=(pref.locks||[]).filter(n=>rooms.has(n))
  if(pref.freeLayout)pref.freeLayout=Object.fromEntries(Object.entries(pref.freeLayout).filter(([n])=>rooms.has(n)))
 }
 queueMicrotask(save)
}
addEventListener('keydown',e=>{
 if(e.key==='Shift')window.freeShift=true
 if(e.ctrlKey&&e.key.toLowerCase()==='z'&&!dialog.open&&!e.target.closest('input,textarea,[contenteditable]')&&mode==='watch'){e.preventDefault();rollback()}
})
addEventListener('keyup',e=>{if(e.key==='Shift')window.freeShift=false})
addEventListener('blur',()=>window.freeShift=false)
window.magnet=(box,all,n)=>{
 for(const [x,w,W] of [['x','w',wall.clientWidth],['y','h',wall.clientHeight]]){
  let guides=[2,(W-box[w])/2,W-box[w]-2]
  for(const [id,t] of Object.entries(all))if(id!==n)guides.push(t[x],t[x]+t[w]-box[w],t[x]-box[w]-12,t[x]+t[w]+12)
  const target=guides.sort((a,b)=>Math.abs(a-box[x])-Math.abs(b-box[x]))[0]
  if(Math.abs(target-box[x])<=14)box[x]=Math.round(target)
 }
}
window.primaryLayout=()=>{
 const id=pref.primary
 if(!rooms.has(id)||rooms.size<2)return false
 const W=wall.clientWidth-4,H=wall.clientHeight-4,others=[...rooms.keys()].filter(n=>n!==id)
 const min=pref.liveTint||pref.hideBars?300:350
 if(W<812){const boxes={[id]:{x:2,y:2,w:W,h:Math.max(min,Math.floor(H*.68))}};others.forEach((n,i)=>boxes[n]={x:2,y:boxes[id].h+14+i*(min+12),w:W,h:min});paintTiles(boxes);return true}
 const side=Math.min(W-412,Math.max(400,Math.floor(W*.32))),w=W-side-12
 const h=Math.max(min,Math.floor((H+12)/others.length)-12)
 const boxes={[id]:{x:2,y:2,w,h:Math.max(min,H)}}
 others.forEach((n,i)=>boxes[n]={x:w+14,y:2+i*(h+12),w:side,h})
 paintTiles(boxes);gridButton.innerHTML=I('pin')+'Primary'+I('chevron-down');return true
}
function editTile(r){
 const n=r.n,locked=pref.locks?.includes(n)
 modal('Tile layout','<div class="tileOptions"></div>')
 const area=dialog.querySelector('.tileOptions')
 function option(title,icon,fn){const b=button(area,title,icon,()=>{dialog.close();markLayout();fn();layout();save()});b.append(title)}
 if(!pref.locks?.length&&rooms.size>1)option(pref.primary===n?'Unpin primary':'Pin as primary','pin',()=>{pref.primary=pref.primary===n?'':n;pref.freeLayout=null})
 option(locked?'Unlock size':'Lock size',locked?'lock-keyhole-open':'lock-keyhole',()=>{
  pref.freeLayout=snapshotTiles();pref.primary=''
  const locks=new Set(pref.locks||[]);if(locked)locks.delete(n);else locks.add(n);pref.locks=[...locks]
 })
 if(pref.locks?.length)option('Unlock all','lock-keyhole-open',()=>pref.locks=[])
 option('Restore equal grid','grid-2x2',()=>{pref.freeLayout=null;pref.primary='';pref.locks=[]})
}
window.decorateTile=r=>{
 if(r.menu||!r.card.isConnected)return
 const bar=r.card.querySelector('.bar')
 r.menu=button(bar,'Tile layout · Pin or lock','ellipsis',()=>editTile(r))
 bar.insertBefore(r.menu,bar.lastElementChild.previousElementSibling)
 if(pref.motion>1&&!osQuiet.matches&&!window.busyRoom&&!pref.freeLayout)
  relayAnimate(r.card,[{opacity:.35,scale:'.982'},{opacity:1,scale:'1'}],relayTiming(265))
 styleRoom()
}
const recent=button(undo.parentNode,'Recently watched','history',()=>{
 modal('Recently watched','<div class="tileOptions"></div>')
 const area=dialog.querySelector('.tileOptions')
 for(const n of pref.recent||[]){
  const b=button(area,'Open in watch room','play',()=>{dialog.close();backToRoom();submit(n)})
  b.append(n.startsWith('yt:')?ytTitle(n):n)
 }
 if(!area.children.length)area.textContent='No recent videos on this PC.'
 else{const b=button(area,'Clear history','x',()=>{pref.recent=[];save();dialog.close()});b.append('Clear history')}
})
setInterval(()=>{
 let changed=false
 for(const r of rooms.values()){
  r.card.classList.toggle("soundOn",!!(r.ready&&!r.silent&&!muted&&r.volume&&!r.player?.isPaused?.()&&mode!=="tiktok"));if(!r.ready||r.recorded||!pref.recentEnabled||!r.player?.isPaused||r.player.isPaused())continue
  r.recorded=true;pref.recent=[r.n,...(pref.recent||[]).filter(n=>n!==r.n)].slice(0,40);changed=true
 }
 if(changed)save()
},4000)
let sampleCount=0,coolCount=0
window.loadSample=m=>{
 const load=Math.max(+m.cpu||0,+m.gpu||0)
 sampleCount=load>=80?sampleCount+1:0;coolCount=load<62?coolCount+1:0
 const busy=!!(pref.adaptive&&(sampleCount>=3||window.busyRoom&&coolCount<5))
 if(busy!==window.busyRoom){window.busyRoom=busy;body.classList.toggle('pressure',busy);updateQuality();if(busy){settle();stopLivePeek()}}
}
let peek
window.stopLivePeek=()=>{if(!peek)return;clearTimeout(peek.timer);peek.frame?.remove();peek=null}
window.livePeek=(cover,n)=>{
 cover.onpointerenter=e=>{
  stopLivePeek()
  if(!pref.peek||window.busyRoom||e.pointerType==='touch'||!/^\w+$/.test(n))return
  peek={timer:setTimeout(()=>{
   if(!cover.isConnected||!cover.matches(':hover')||!peek)return
   const f=peek.frame=el('iframe','livePeek')
   f.title='Muted live preview';f.allow='autoplay';f.tabIndex=-1
   f.src='https://player.twitch.tv/?channel='+encodeURIComponent(n)+'&parent='+location.hostname+'&autoplay=true&muted=true&controls=false'
   const z=Math.min(1,cover.clientHeight/300,cover.clientWidth/400);if(z>0)Object.assign(f.style,{width:100/z+'%',height:100/z+'%',transformOrigin:'0 0',transform:'scale('+z+')'});cover.append(f)
  },650)}
 }
 cover.onpointerleave=stopLivePeek;cover.addEventListener('pointerdown',stopLivePeek)
}
document.addEventListener('visibilitychange',stopLivePeek)
let gain=1
const meterDot=el('span','levelDot');meterDot.title='Relay output · Windows peak';$('#roomMixer')?.append(meterDot)
window.chrome?.webview?.addEventListener('message',e=>{
 const peak=e.data?.roomPeak;if(!Number.isFinite(peak))return
 meterDot.style.setProperty('--level',Math.min(1,peak*3))
 const off=!pref.normalize||mode!=='watch'||muted
 gain=off?1:peak>.6?Math.max(.15,gain*.6/peak):peak<.25?Math.min(1,gain+.025):gain
 for(const r of rooms.values()){
  if(!r.ready||!r.player||r.n.startsWith('tt:'))continue
  const factor=r.silent?1:gain
  if(factor===1&&!r.attenuated)continue
  r.attenuated=factor<1;r.volumeChanged=Date.now();try{r.player.setVolume(r.volume*factor)}catch{r.attenuated=false}
 }
})
const bg=el('div');bg.id='roomBackdrop';body.prepend(bg)
let artKey='',generation=0,front=0
const fields=[0,1].map(()=>{
 const field=el('canvas');field.width=32;field.height=18;bg.append(field);return field
})
bg.setAttribute('aria-hidden','true')
function illuminate(src){
 if(src===artKey)return
 artKey=src
 const ticket=++generation
 if(!src){bg.classList.remove('lit');return}
 const image=new Image()
 image.onload=()=>{
  if(ticket!==generation)return
  const next=1-front,ctx=fields[next].getContext('2d')
  ctx.clearRect(0,0,32,18)
  ctx.filter='blur(3px) saturate(145%)'
  ctx.drawImage(image,-6,-4,44,26)
  fields[next].classList.add('visible')
  fields[front].classList.remove('visible')
  front=next;bg.classList.add('lit')
 }
 image.onerror=()=>{if(ticket===generation)bg.classList.remove('lit')}
 image.src=src
}
function light(){
 const r=rooms.get(focus||pref.primary)||[...rooms.values()].find(x=>!x.silent)||rooms.values().next().value
 const src=pref.lightCast&&pref.skin!==10&&!window.busyRoom&&mode==='watch'?r?.scene||'':''
 illuminate(src)
}
setInterval(light,4000)
const paper=el('div');paper.id='roomPaper';body.prepend(paper)
pref.backgroundMode??=localStorage.relayPaper?'wallpaper':pref.accent?'accent':'theme'
pref.tintStrength??=45
pref.bgStart??='#463065';pref.bgEnd??='#142839'
function wallpaper(){
 body.dataset.backdrop=pref.backgroundMode
 body.style.setProperty('--strength',pref.tintStrength/100)
 body.style.setProperty('--bgStart',pref.bgStart)
 body.style.setProperty('--bgEnd',pref.bgEnd)
 paper.style.backgroundImage=pref.backgroundMode==='wallpaper'&&localStorage.relayPaper?'url("'+localStorage.relayPaper+'")':'none'}
wallpaper()
window.styleRoom=()=>{
 if(!pref.adaptive&&window.busyRoom)loadSample({})
 if(body.dataset.motion!==String(pref.motion)){
  window.chrome?.webview?.postMessage('motion:'+pref.motion)
  settle()
 }else if(window.busyRoom)settle()
 body.dataset.motion=pref.motion;body.classList.toggle('simpleNav',!!pref.minimal)
 body.classList.toggle('oled',pref.skin===10)
 body.style.setProperty('--uiScale',pref.scale/100)
 body.style.setProperty('--glassBlur',pref.glassLevel*(rooms.size>=6?.19:rooms.size>=4?.25:.36)+'px')
 paper.style.filter='blur('+pref.wallBlur+'px)';paper.style.opacity=(100-pref.wallDim)/100
 for(const r of rooms.values()){
  const lock=pref.locks?.includes(r.n)
  r.card.classList.toggle('locked',!!lock)
  const icon=lock?'lock-keyhole':pref.primary===r.n?'pin':'ellipsis'
  if(r.menu&&r.menu.dataset.icon!==icon){r.menu.dataset.icon=icon;r.menu.innerHTML=I(icon)}
 }
 light()
}
window.appearanceExtras=()=>{
 const list=$('#options')
 function line(label,input){const row=el('label','setting row'),name=el('span','fill');name.textContent=label;row.append(name,input);list.append(row);return row}
 const accent=el('input');accent.id='accentPicker';accent.type='color';accent.value='#'+(pref.accent||getComputedStyle(root).getPropertyValue('--tone')).split(',').map(x=>(+x).toString(16).padStart(2,'0')).join('')
 accent.oninput=()=>{pref.accent=accent.value.slice(1).match(/../g).map(x=>parseInt(x,16)).join(',');if(pref.backgroundMode==='theme')pref.backgroundMode='accent';glassTone();sync();save()}
 line('Custom accent',accent)
 const reset=button(list,'Use theme accent','refresh-cw',()=>{delete pref.accent;glassTone();sync();save()});reset.append('Use theme accent');reset.className='box'
 const modeSelect=el('select');modeSelect.id='backgroundMode'
 for(const [key,label] of Object.entries({theme:'Theme',accent:'Match accent',color:'Custom color',gradient:'Gradient',wallpaper:'Wallpaper'}))modeSelect.add(new Option(label,key))
 line('Background',modeSelect)
 modeSelect.onchange=()=>{pref.backgroundMode=modeSelect.value;sync();save()}
 const colors=['bgStart','bgEnd'].map((key,i)=>{
  const input=el('input');input.type='color';input.id=key;input.value=pref[key]
  input.oninput=()=>{pref[key]=input.value;body.style.setProperty('--'+key,input.value);save()}
  return line(i?'Gradient end':'Background color',input)
 })
 for(const [key,title,max] of [['tintStrength','Tint intensity',100],['glassLevel','Glass blur',100],['wallBlur','Wallpaper blur',40],['wallDim','Wallpaper darkness',100]]){
  const c=el('input'),value=el('span','sliderValue'),unit=key==='wallBlur'?'px':'%'
  c.type='range';c.id=key;c.min=0;c.max=max;c.value=pref[key];c.setAttribute('aria-label',title)
  const row=line(title,c);row.append(value)
  const paint=()=>{value.textContent=c.value+unit;c.setAttribute('aria-valuetext',value.textContent)}
  paint();c.oninput=()=>{pref[key]=+c.value;paint();body.style.setProperty('--strength',pref.tintStrength/100);styleRoom()};c.onchange=()=>save()
 }
 const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp'
 file.hidden=true;file.setAttribute('aria-label','Wallpaper image');list.append(file)
 const choose=el('button','box');choose.type='button';choose.onclick=()=>file.click()
 const row=line('Wallpaper',choose)
 const status=el('small');row.after(status)
 window.syncBackground=sync
 function sync(){
  wallpaper()
  const kind=pref.backgroundMode
  reset.disabled=!pref.accent
  reset.title=pref.accent?'Restore the selected theme color':'Already using the theme color'
  modeSelect.value=kind
  colors[0].hidden=!['color','gradient'].includes(kind);colors[1].hidden=kind!=='gradient'
  const has=!!localStorage.relayPaper
  choose.textContent=has?'Change image':'Choose image'
  clear.disabled=!has
  status.textContent=pref.skin===10?'OLED hides wallpaper. Switch themes to see it.':has&&kind!=='wallpaper'?'Image saved · select Wallpaper to use it.':has?'Wallpaper applied · stored on this device':'Choose a JPG, PNG or WebP to see blur and darkness.'
 }
 file.onchange=async()=>{if(!file.files.length)return
 choose.disabled=clear.disabled=true
 try{
  const bitmap=await createImageBitmap(file.files[0]),c=el('canvas'),s=Math.min(1,1600/bitmap.width,1000/bitmap.height)
  c.width=Math.max(1,Math.round(bitmap.width*s));c.height=Math.max(1,Math.round(bitmap.height*s));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
  localStorage.relayPaper=c.toDataURL('image/jpeg',.78);pref.backgroundMode='wallpaper';save();wallpaper()
 }catch{toast('Could not save this image. Try a smaller picture.')}finally{file.value='';choose.disabled=false;sync()}}
 const clear=button(list,'Remove wallpaper','x',()=>{localStorage.removeItem('relayPaper');if(pref.backgroundMode==='wallpaper')pref.backgroundMode=pref.accent?'accent':'theme';save();sync()});clear.append('Remove wallpaper');clear.className='box';sync()
}
const nav=$('#sections'),line=el('i','liquid')
nav.append(line)
function align(){
 const active=nav.querySelector('.current:not([hidden])')
 if(!active?.offsetWidth){line.hidden=true;return}
 line.hidden=false
 const box=nav.getBoundingClientRect(),tab=active.getBoundingClientRect(),zoom=box.width/nav.offsetWidth||1
 line.style.width='100px'
 line.style.transformOrigin='left center'
 line.style.transform='translateX('+((tab.left-box.left)/zoom+nav.scrollLeft)+'px) scaleX('+tab.width/(100*zoom)+')'
}
new MutationObserver(align).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']})
const navSize=new ResizeObserver(align)
navSize.observe(nav)
nav.querySelectorAll('button').forEach(b=>navSize.observe(b))
nav.addEventListener('scroll',align,{passive:true})
document.fonts.ready.then(align)
// Animate direct icon exchanges only. Player frames and live counters are excluded.
const swapObserver=new MutationObserver(records=>{
 if(pref.reduce||osQuiet.matches||window.busyRoom)return
 for(const {target,addedNodes} of records){
  if(!target.matches?.('button')||!target.isConnected)continue
  for(const node of addedNodes)if(node instanceof SVGElement&&node.tagName==='svg'){
   relayAnimate(node,[{opacity:.15,scale:'.78',rotate:'-10deg'},{opacity:1,scale:'1',rotate:'0deg'}],relayTiming(175))
  }
 }
})
for(const el of [$('#transport'),$('#compactDock'),$('#mute'),$('#grid'),$('#eco')])
 if(el)swapObserver.observe(el,{childList:true,subtree:true})
const toastBox=$('#toast')
new MutationObserver(()=>{
 if(!toastBox.textContent)return
 for(const a of toastBox.getAnimations())if(a.animationName==='relayToast')a.currentTime=0
}).observe(toastBox,{childList:true})

for(const r of rooms.values())decorateTile(r)
styleRoom();align()
if(pref.restore&&session11?.names===JSON.stringify([...rooms.keys()])){
 if(rooms.has(session11.selected))selected=session11.selected
 folded=!!session11.folded
 if(session11.closed){chat.hidden=aside.hidden=true}
 else if(['chat','channels','rewards'].includes(session11.panel)){
  lastPanel=session11.panel;chat.hidden=lastPanel!=='chat';aside.hidden=!chat.hidden
  aside.classList.toggle('forYou',lastPanel==='channels')
  if(lastPanel==='channels')window.loadForYou?.()
 }
 chatUpdate();edgeState()
 requestAnimationFrame(()=>wall.scrollTop=session11.scroll||0)
}
let lastRecord=''
function record(){
 if(moving)return
 if(!pref.restore){if(lastRecord||localStorage.roomSession11)localStorage.removeItem('roomSession11');lastRecord='';return}
 const text=JSON.stringify({names:JSON.stringify([...rooms.keys()]),focus,selected,folded,scroll:wall.scrollTop,closed:chat.hidden&&aside.hidden,panel:lastPanel,stopped:paused||$('#transport').classList.contains('holding')})
 if(text!==lastRecord){localStorage.roomSession11=text;lastRecord=text;save()}
}
setInterval(record,1800);addEventListener('pagehide',record)
for(const name of ['chatToggle','minChat','panelToggle']){
 $('#'+name)?.addEventListener('click',e=>{
  if(paneVisible()){e.stopImmediatePropagation();window.dismissNext()}
 },true)
}
function paneVisible(){return chat.classList.contains('suggesting')}
addEventListener('load',()=>document.querySelectorAll('img').forEach(im=>{if(im.complete)im.dataset.loaded='1'}))

})()
document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)e.target.dataset.loaded='1'},true)
;(()=>{
const body=document.body,quiet=matchMedia('(prefers-reduced-motion: reduce)')
window.canGlide=()=>pref.motion>1&&!pref.reduce&&!quiet.matches&&!window.busyRoom
let route,frame
const rank={watch:0,discover:1,category:1,results:1,following:2,saved:2,youtube:3,shorts:3,tiktok:4}
window.routeMotion=(from,to)=>{
 cancelAnimationFrame(frame);route?.cancel()
 if(from===to||!canGlide())return
 const dir=Math.sign((rank[to]??1)-(rank[from]??1))
 frame=requestAnimationFrame(()=>{
  const target=to==='watch'?$('main>section>nav'):['tiktok','shorts'].includes(to)?directory.firstElementChild:directory
  if(!target||!canGlide())return
  route=relayAnimate(target,[{translate:dir*16+'px '+(dir?0:6)+'px',opacity:.68},{translate:'0px 0px',opacity:1}],relayTiming(225))
 })
}
const island=el('div'),notice=$('#toast')
island.id='relayIsland';body.append(island)
meter.id='islandStats';meter.className='';meter.innerHTML=I('activity')+'<b>Usage</b>'
island.append(meter,notice)
const badge=meter.querySelector('b')
function refreshIsland(){
 const pressure=body.classList.contains('pressure')
 const label=pressure?'Adaptive':'Usage';if(badge.textContent!==label)badge.textContent=label
 meter.title='Open resource monitor'
 if(meter.hidden!==(!pref.meter))meter.hidden=!pref.meter
}
const changes=new MutationObserver(refreshIsland)
changes.observe(body,{attributes:true,attributeFilter:['class']})

refreshIsland()
})()
