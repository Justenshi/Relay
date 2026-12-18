;(function(){
const control=button($('#sections'),'Room presets','layers-3',presets)
control.id='presets'
function arrange(order){
 const next=order.map(n=>rooms.get(n))
 if(next.length!==rooms.size||next.some(r=>!r)||new Set(next).size!==rooms.size)return
 rooms.clear()
 next.forEach((r,i)=>{
  rooms.set(r.n,r)
  if(wall.moveBefore){
   const other=wall.children[i]
   if(other!==r.card)wall.moveBefore(r.card,other||null)
  }else r.card.style.order=i
 })
 layout();save()
}
function restore(item){
 window.backToRoom()
 focus='';stage()
 for(const [n,r] of rooms)if(!item.names.includes(n)){
  release(r);r.card.remove();rooms.delete(n)
 }
 for(const n of item.names)if(!rooms.has(n))add(n)
 pref.freeLayout=structuredClone(item.free||null);pref.cols=item.cols;paused=false;priority=''
 arrange(item.names)
 wall.scrollTop=0;dialog.close();toast('Opened '+item.label)
}
function presets(){
 modal('Room presets','<p>Save channels, their order and your custom layout. Opening a preset replaces the current room.</p><form id=saveRoom class=row><label class="field fill"><input aria-label="Room name" maxlength=36 required placeholder="Room name"></label><button class=mint>Save room</button></form><div id=roomList></div>')
 let form=$('#saveRoom'),input=form.querySelector('input')
 form.querySelector('button').disabled=!rooms.size
 if(!rooms.size)input.placeholder='Add streams before saving'
 form.onsubmit=e=>{
  e.preventDefault()
  const label=input.value.trim()
  if(!label||!rooms.size)return
  if(pref.presets.some(x=>x.label.toLowerCase()===label.toLowerCase())){input.setCustomValidity('Choose a different name.');input.reportValidity();return}
  pref.presets.unshift({label,names:[...rooms.keys()],cols:pref.cols||0,free:structuredClone(pref.freeLayout||null)})
  save();presets()
 }
 input.oninput=()=>input.setCustomValidity('')
 for(const item of pref.presets){
  const row=el('div','row presetRow'),open=el('button','fill')
  open.innerHTML='<strong>'+esc(item.label)+'</strong><small>'+esc(item.names.join(' · '))+'</small>'
  open.title='Open '+item.label;open.onclick=()=>restore(item)
  row.append(open)
  button(row,'Update with current room','refresh-cw',()=>{
   if(!rooms.size)return
   item.names=[...rooms.keys()];item.cols=pref.cols||0;item.free=structuredClone(pref.freeLayout||null);save();presets()
  }).disabled=!rooms.size
  const remove=button(row,'Delete preset','x',()=>{
   if(!remove.dataset.ask){remove.dataset.ask='1';remove.className='box';remove.textContent='Delete?';return}
   pref.presets=pref.presets.filter(x=>x!==item);save();presets()
  })
  $('#roomList').append(row)
 }
}
let nativeHandle
window.relayTileDrag=(phase,x,y)=>{
 if(phase==='begin'){
  if(nativeHandle||focus||document.fullscreenElement)return
  const card=document.elementFromPoint(x,y)?.closest('.video')?.closest('article')
  const name=card?.querySelector('strong[data-grab]')
  if(!name||!wall.contains(card)||(!pref.freeLayout&&rooms.size<2))return
  window.chrome?.webview?.postMessage('capture-drag');nativeHandle=name;name.onpointerdown({native:true,isPrimary:true,clientX:x,clientY:y})
  return
 }
 const handle=nativeHandle
 if(!handle)return
 if(phase==='move')handle.onpointermove?.({clientX:x,clientY:y})
 else handle.onpointerup?.({type:phase==='end'?'pointerup':'pointercancel'})
}
window.chrome?.webview?.addEventListener('message',e=>{
 const m=e.data
 if(m?.kind==='tileDrag')window.relayTileDrag(m.phase,m.x,m.y)
})
function changeTile(e,n,handle,sizing){
 if(e.button||!e.isPrimary||focus||document.fullscreenElement)return
 const initial=snapshotTiles(),box=initial[n],scroll=wall.scrollTop,card=rooms.get(n).card
 if(!e.native)handle.setPointerCapture(e.pointerId)
 let current,last,frame,preview
 const origin=wall.getBoundingClientRect()
 function outline(){
  if(!preview){
   preview=el('div','splitPreview')
   Object.assign(preview.style,{top:origin.top+'px',left:origin.left+'px',width:wall.clientWidth+'px',height:wall.clientHeight+'px'})
   for(const name of Object.keys(initial)){
    const cell=el('div',name===n?'selected':'neighbor')
    cell.dataset.name=name;cell.append(el('span'));preview.append(cell)
   }
   document.body.append(preview)
  }
  for(const cell of preview.children){
   const key=cell.dataset.name,t=current[key],b=initial[key]
   cell.hidden=key!==n&&t.x===b.x&&t.y===b.y&&t.w===b.w&&t.h===b.h
   Object.assign(cell.style,{transform:'translate('+t.x+'px,'+(t.y-wall.scrollTop)+'px)',width:t.w+'px',height:t.h+'px'})
   cell.firstChild.textContent=key+'  ·  '+t.w+' × '+t.h
  }
 }
 function draw(){
  frame=0
  const dx=last.clientX-e.clientX,dy=last.clientY-e.clientY+wall.scrollTop-scroll
  if(!current&&Math.hypot(dx,dy)<4)return
  wall.classList.add('manipulating');card.classList.add('editing')
  const size=sizing?{...box,w:Math.round(box.w+dx),h:Math.round(box.h+dy)}:{...box,x:box.x+dx,y:box.y+dy}
  current=sizing?(splitResize(initial,n,dx,dy,handle.dataset.corner||'se')||current||initial):freeMove(initial,n,size,last.clientX,last.clientY)
  wall.classList.toggle('splitting',sizing)
  if(sizing)outline();else paintTiles(current)
 }
 function done(ev){
  if(!e.native&&handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId)
  handle.onpointermove=handle.onpointerup=handle.onlostpointercapture=handle.onpointercancel=null
  window.removeEventListener('keydown',escape,true)
  window.removeEventListener('blur',done)
  window.removeEventListener('resize',done)
  nativeHandle=null
  if(frame){cancelAnimationFrame(frame);draw()}
  preview?.remove();wall.classList.remove('manipulating','splitting');card.classList.remove('editing')
  if(!current)return
  if(ev.type==='pointerup'){
   if(!pref.freeLayout)toast('Free layout · Choose Restore grid to reset')
   pref.freeLayout=current;save()
  }
  resize()
 }
 function escape(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();done(ev)}}
 handle.onpointermove=ev=>{last=ev;if(!frame)frame=requestAnimationFrame(draw)}
 handle.onpointerup=handle.onlostpointercapture=handle.onpointercancel=done
 window.addEventListener('keydown',escape,true)
 window.addEventListener('blur',done)
 window.addEventListener('resize',done)
}

function setup(){
 for(const [n,r] of rooms){
  const name=r.card.querySelector('.bar strong')
  if(!name||name.dataset.grab)continue
  name.dataset.grab='1';name.tabIndex=0;name.setAttribute('aria-label',n+' · Drag to rearrange or use Alt and arrow keys')
  name.insertAdjacentHTML('afterbegin',I('grip-vertical'))
  name.onkeydown=e=>{
   if(focus||!e.altKey||!e.key.startsWith('Arrow'))return
   e.preventDefault()
   const list=[...rooms.keys()],i=list.indexOf(n),to=i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
   if(list[to]){list.splice(i,1);list.splice(to,0,n);arrange(list);name.focus()}
  }
  const sizer=el('span','tileSizer')
  sizer.title='Drag to resize · Double-click to restore grid'
  sizer.onpointerdown=e=>changeTile(e,n,sizer,true)
  sizer.ondblclick=()=>{pref.freeLayout=null;layout();save()}
  r.card.append(sizer)
  for(const corner of ['nw','ne','sw']){
   const grip=sizer.cloneNode()
   grip.dataset.corner=corner
   grip.onpointerdown=e=>changeTile(e,n,grip,true)
   grip.ondblclick=sizer.ondblclick
   r.card.append(grip)
  }
  name.onpointerdown=e=>{
   if(pref.freeLayout)return changeTile(e,n,name,false)
   if(focus||e.button||!e.isPrimary||document.fullscreenElement||rooms.size<2)return
   const cards=[...rooms.values()].map(item=>item.card),from=cards.indexOf(r.card)
   const ghost=el('div','streamGhost'),caption=el('div','row'),position=el('small')
   ghost.setAttribute('aria-hidden','true')
   ghost.style.setProperty('--shot',r.card.querySelector('.bar').style.getPropertyValue('--scene'))
   caption.append(r.card.querySelector('.avatar').cloneNode(true),n,position)
   ghost.append(caption)
   let points,scroll,auto,x,y,index=-1,order
   if(!e.native)name.setPointerCapture(e.pointerId)
   const preview=()=>{
    const b=wall.getBoundingClientRect()
    if(x<b.left||x>b.right||y<b.top||y>b.bottom){ghost.classList.add('out');return}
    ghost.classList.remove('out')
    // Hit-test fixed slots, never shifting card positions, to avoid oscillation.
    let nearest=Infinity,target=from
    const rowY=y+wall.scrollTop-scroll
    points.forEach((rect,i)=>{
     let d=Math.hypot(Math.max(0,rect.left-x,x-rect.right),Math.max(0,rect.top-rowY,rowY-rect.bottom))
     if(d<nearest){nearest=d;target=i}
    })
    if(index===target)return
    index=target
    position.textContent=(index+1)+' / '+cards.length
    order=cards.slice()
    order.splice(from,1);order.splice(index,0,r.card)
    order.forEach((card,i)=>{
     const a=points[cards.indexOf(card)],z=points[i]
     card.style.transform='translate('+(z.x-a.x)+'px,'+(z.y-a.y)+'px) scale('+z.width/a.width+','+z.height/a.height+')'
    })
   }
   function tick(){
    const b=wall.getBoundingClientRect()
    if(x>=b.left&&x<=b.right){
     const velocity=Math.max(-17,Math.min(17,Math.max(0,y-b.bottom+44)-Math.max(0,b.top+44-y)))
     if(velocity){wall.scrollTop+=velocity;preview()}
    }
    auto=requestAnimationFrame(tick)
   }
   function move(ev){
    x=ev.clientX;y=ev.clientY
    if(!points){
     if(Math.hypot(x-e.clientX,y-e.clientY)<5)return
     points=cards.map(c=>c.getBoundingClientRect())
     scroll=wall.scrollTop
     document.body.append(ghost)
     wall.classList.add('sorting')
     r.card.classList.add('dragSource')
     tick()
    }
    ghost.style.transform='translate('+Math.min(innerWidth-ghost.offsetWidth-12,x+13)+'px,'+Math.max(10,Math.min(innerHeight-ghost.offsetHeight-10,y-ghost.offsetHeight*.72))+'px)'
    preview()
   }
   function escape(ev){
    if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();done(ev)}
   }
   function done(ev){
    name.onpointermove=name.onpointerup=name.onlostpointercapture=name.onpointercancel=null
    window.removeEventListener('keydown',escape,true)
    window.removeEventListener('blur',done)
    window.removeEventListener('resize',done)
    nativeHandle=null
    if(!e.native&&name.hasPointerCapture(e.pointerId))name.releasePointerCapture(e.pointerId)
    if(!points)return
    cancelAnimationFrame(auto)
    const commit=ev.type==='pointerup'&&order&&!ghost.classList.contains('out')&&index!==from
    const start=cards.map(c=>c.getBoundingClientRect())
    ghost.remove();wall.classList.remove('sorting');r.card.classList.remove('dragSource')
    for(let card of cards)card.style.transform=''
    if(commit)arrange(order.map(c=>c.dataset.n))
    if(pref.reduce)return
    // Finish a rapid drop or roll back an interrupted drag from its actual position.
    cards.forEach((c,i)=>{
     let a=start[i],z=c.getBoundingClientRect()
     if(!z.width||!z.height)return
     c.animate([{transformOrigin:'0 0',transform:'translate('+(a.x-z.x)+'px,'+(a.y-z.y)+'px) scale('+a.width/z.width+','+a.height/z.height+')',opacity:c===r.card ? .34:1},{transformOrigin:'0 0',transform:'none',opacity:1}],{duration:195,easing:'cubic-bezier(.2,.8,.2,1)'})
    })
   }
   window.addEventListener('keydown',escape,true)
   window.addEventListener('blur',done)
   window.addEventListener('resize',done)
   name.onpointermove=move;name.onpointerup=name.onlostpointercapture=name.onpointercancel=done
  }
 }
}
new MutationObserver(setup).observe(wall,{childList:true})
setup()
function playbackState(){
 if(document.hidden||paused||!rooms.size)return
 let active=0,loaded=0
 for(const r of rooms.values()){
  if(!r.player)continue
  loaded++
  if(!r.ready)continue
  try{
   const info=r.player.getPlaybackStats(),t=r.player.getCurrentTime()
   const advancing=t>0&&t>r.lastTime
   r.lastTime=t
   const running=!r.player.isPaused()&&(advancing||info?.fps>0)
   if(running)active++
   const pending=!running&&Date.now()-r.sinceReady>9000
   if(pending&&!r.card.querySelector('.checkPlay')){
    const check=button(r.card.querySelector('.bar'),'Check playback · Twitch may need a click in the video','play',()=>{
     if(r.player&&r.ready)requestStart(r)
     toast('If playback stays paused, click Play inside the Twitch video.')
    })
    check.classList.add('checkPlay');r.audio.parentNode.before(check)
   }
   r.card.classList.toggle('needsPlay',pending)
  }catch{}
 }
 if(loaded)$('#status').textContent=active+' playing · '+loaded+' loaded'+(focus?' · Focus':'')
}
setInterval(playbackState,5000)
$('#tray').addEventListener('pointerenter',playbackState)
const known=new Map()
let generation=0,timeout,previousFollows=null
const alerted=new Map()
function announce(x){
 if(Date.now()-(alerted.get(x.n)||0)<240000)return
 alerted.set(x.n,Date.now())
 toast(x.n+' is live'+(x.game?' · '+x.game:''))
 bridge?.postMessage('went-live:'+x.n)
}
async function check(){
 const batch=generation
 if(pref.followAlerts&&account){
  try{
   const live=await window.relayFollows()
   if(batch!==generation)return
   if(previousFollows){
    for(const x of live)if(!previousFollows.has(x.n))announce(x)
   }else if(live.length)toast('Live now · '+live.length+' in Following')
   previousFollows=new Set(live.map(x=>x.n))
  }catch{/* Keep the last successful snapshot during a network failure. */}
 }
 if(batch!==generation)return
 const names=pref.liveAlerts?[...pref.savedChannels]:[]
 for(let i=0;i<names.length&&batch===generation;i+=10){
  let list
  try{list=await profiles(names.slice(i,i+10))}catch{continue}
  if(batch!==generation)return
  for(let x of list){
   if(!saved(x.n))continue
   if(known.get(x.n)===false&&x.live)announce(x)
   known.set(x.n,x.live)
  }
 }
 if(batch===generation)timeout=setTimeout(check,120000)
}
window.favoriteChanged=n=>{if(pref.liveAlerts){known.delete(n);clearTimeout(timeout);generation++;timeout=setTimeout(check,800)}}
window.restartAlerts=()=>{
 clearTimeout(timeout);generation++;known.clear();previousFollows=null
 if(pref.liveAlerts||(pref.followAlerts&&account))check()
 else bridge?.postMessage('alerts-off')
}
window.addEventListener('relayidentity',()=>{alerted.clear();window.restartAlerts()})
if(pref.liveAlerts||(pref.followAlerts&&account))check()
})()


