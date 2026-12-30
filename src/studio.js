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
 pref.primary=item.primary||'';pref.locks=[...(item.locks||[])];window.openingPreset=true;try{arrange(item.names)}finally{window.openingPreset=false}
 wall.scrollTop=0;dialog.close();toast('Opened '+item.label)
}
function presets(){
 modal('Room presets','<p>Save channels, their order and your custom layout. Opening a preset replaces the current room.</p><form id=saveRoom class=row><label class="field fill"><input aria-label="Room name" maxlength=36 required placeholder="Room name"></label><button class=mint>Save room</button></form><div id=roomList></div>')
 const share=el('button','box');share.id='shareLineup';share.textContent='Share or import a lineup'
 $('#roomList').before(share)
 share.onclick=()=>{
  modal('Relay Together · Share a lineup','<p>Copy your channel names and video IDs to send to a friend, or paste a lineup below. Playback stays independent.</p><textarea id=lineup aria-label="Room lineup" maxlength=4096 rows=5></textarea><p id=lineupStatus></p><div class=row><button id=copyList>Copy my lineup</button><button class=mint id=joinList>Add to room</button></div>')
  const field=$('#lineup'),status=$('#lineupStatus'),join=$('#joinList'),copy=$('#copyList')
  const mine=[...rooms.keys()].join('\n')
  copy.disabled=!mine
  field.value=mine
  let pending=[]
  field.oninput=()=>{
   const ids=[...new Set(field.value.trim().split(/\s+/).filter(Boolean))]
   const valid=ids.length>0&&ids.length<=40&&ids.every(n=>parse(n)===n&&/^(?:[a-z0-9_]{1,25}|yt:[A-Za-z0-9_-]{11}|tt:[A-Za-z0-9_.]{1,32})$/.test(n))
   pending=valid?ids.filter(n=>!rooms.has(n)):[]
   join.disabled=!pending.length
   status.textContent=valid?(pending.length?pending.length+' new players. Your current streams stay open.':'All players are already in this room.'):'Paste up to 40 Relay channel names or video IDs.'
  }
  field.oninput()
  copy.onclick=async()=>{field.value=mine;field.oninput();field.select();try{await navigator.clipboard.writeText(mine);status.textContent='Lineup copied.'}catch{status.textContent='Press Ctrl+C to copy the selected lineup.'}}
  join.onclick=()=>{field.oninput();if(!pending.length)return;dialog.close();window.backToRoom();focus='';for(const n of pending)add(n);layout();save()}
 }
 let form=$('#saveRoom'),input=form.querySelector('input')
 form.querySelector('button').disabled=!rooms.size
 if(!rooms.size)input.placeholder='Add streams before saving'
 form.onsubmit=e=>{
  e.preventDefault()
  const label=input.value.trim()
  if(!label||!rooms.size)return
  if(pref.presets.some(x=>x.label.toLowerCase()===label.toLowerCase())){input.setCustomValidity('Choose a different name.');input.reportValidity();return}
  pref.presets.unshift({label,primary:pref.primary,locks:[...(pref.locks||[])],names:[...rooms.keys()],cols:pref.cols||0,free:structuredClone(pref.freeLayout||null)})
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
   item.primary=pref.primary;item.locks=[...(pref.locks||[])];item.names=[...rooms.keys()];item.cols=pref.cols||0;item.free=structuredClone(pref.freeLayout||null);save();presets()
  }).disabled=!rooms.size
  const remove=button(row,'Delete preset','x',()=>{
   if(!remove.dataset.ask){remove.dataset.ask='1';remove.className='box';remove.textContent='Delete?';return}
   pref.presets=pref.presets.filter(x=>x!==item);save();presets()
  })
  $('#roomList').append(row)
 }
}
let nativeHandle
window.relayTileDrag=(phase,x,y,shift=false)=>{
 if(phase==='begin'){
  if(nativeHandle||focus||document.fullscreenElement)return
  const card=document.elementFromPoint(x,y)?.closest('.video')?.closest('article')
  const name=card?.querySelector('strong[data-grab]')
  if(!name||!wall.contains(card)||(!pref.freeLayout&&rooms.size<2))return
  window.chrome?.webview?.postMessage('capture-drag');nativeHandle=name;name.onpointerdown({shiftKey:shift,native:true,isPrimary:true,clientX:x,clientY:y})
  return
 }
 const handle=nativeHandle
 if(!handle)return
 if(phase==='move')handle.onpointermove?.({shiftKey:shift,clientX:x,clientY:y})
 else handle.onpointerup?.({type:phase==='end'?'pointerup':'pointercancel',clientX:x,clientY:y,shiftKey:shift})
}
window.chrome?.webview?.addEventListener('message',e=>{
 const m=e.data
 if(m?.kind==='tileDrag')window.relayTileDrag(m.phase,m.x,m.y,m.shift)
})
function dragPreview(r,n){
   const ghost=el('div','streamGhost'),caption=el('div','row'),position=el('small')
   ghost.setAttribute('aria-hidden','true')
   ghost.style.setProperty('--shot',r.card.querySelector('.bar').style.getPropertyValue('--scene'))
   caption.append(r.card.querySelector('.avatar').cloneNode(true),n.startsWith('yt:')?ytTitle(n):n,position)
   ghost.append(caption)

 let w,h
 function show(){
  document.body.append(ghost)
  w=ghost.offsetWidth;h=ghost.offsetHeight
 }
 function follow(x,y){
  ghost.style.transform='translate3d('+Math.max(4,Math.min(innerWidth-w-12,x+13))+'px,'+Math.max(10,Math.min(innerHeight-h-10,y-h*.72))+'px,0)'
 }
 return {ghost,position,show,follow}
}
function changeTile(e,n,handle,sizing){
 if(e.button||!e.isPrimary||focus||document.fullscreenElement)return
 if(pref.locks?.includes(n)){toast('Unlock this tile before editing');return}
 const initial=snapshotTiles(),box=initial[n],scroll=wall.scrollTop,card=rooms.get(n).card
 if(!e.native)handle.setPointerCapture(e.pointerId);wall.classList.add('manipulating')
 let current,last,frame,preview,float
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
  const offset=wall.scrollTop
  for(const cell of preview.children){
   const key=cell.dataset.name,t=current[key],b=initial[key]
   cell.hidden=key!==n&&t.x===b.x&&t.y===b.y&&t.w===b.w&&t.h===b.h
   if(cell.hidden)continue
   Object.assign(cell.style,{transform:'translate('+t.x+'px,'+(t.y-offset)+'px)',width:t.w+'px',height:t.h+'px'})
   const label=sizing?key+'  ·  '+t.w+' × '+t.h:key===n?'Drop here':'New position'
   if(cell.firstChild.textContent!==label)cell.firstChild.textContent=label
  }
 }
 function draw(){
  frame=0
  const dx=last.clientX-e.clientX,dy=last.clientY-e.clientY+wall.scrollTop-scroll
  if(!current&&Math.hypot(dx,dy)<4)return
  wall.classList.add('manipulating');card.classList.add('editing')
  const size=sizing?{...box,w:Math.round(box.w+dx),h:Math.round(box.h+dy)}:{...box,x:box.x+dx,y:box.y+dy}
  if(!sizing&&!last.shiftKey&&!window.freeShift)window.magnet?.(size,initial,n)
  current=sizing?(splitResize(initial,n,dx,dy,handle.dataset.corner||'se')||current||initial):freeMove(initial,n,size,last.clientX,last.clientY)
  const blocked=c=>pref.locks?.some(k=>initial[k]&&JSON.stringify(initial[k])!==JSON.stringify(c[k]))
  if(blocked(current)){
   const corner=handle.dataset.corner||'se'
   const alternatives=sizing?[splitResize(initial,n,dx,0,corner),splitResize(initial,n,0,dy,corner)]:[]
   current=alternatives.find(c=>c&&!blocked(c))||initial
  }
  wall.classList.toggle('splitting',sizing)
  if(!sizing){
   if(!float){float=dragPreview(rooms.get(n),n);float.show()}
   const target=current[n],swap=Object.keys(initial).find(k=>k!==n&&initial[k]===target)
   const label=swap?'Swap':target===box?'Original':'Move'
   if(float.position.textContent!==label)float.position.textContent=label
   float.follow(last.clientX,last.clientY)
  }
  outline()
 }
 function done(ev){
  if(!e.native&&handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId)
  handle.onpointermove=handle.onpointerup=handle.onlostpointercapture=handle.onpointercancel=null
  window.removeEventListener('keydown',escape,true)
  window.removeEventListener('blur',done)
  window.removeEventListener('resize',done)
  nativeHandle=null
  if(frame)cancelAnimationFrame(frame)
  if(ev.type==='pointerup'&&Number.isFinite(ev.clientX)&&Number.isFinite(ev.clientY)){last=ev;draw()}else if(frame)draw()
  float?.ghost.remove();preview?.remove();wall.classList.remove('manipulating','splitting');card.classList.remove('editing')
  if(!current||current===initial)return
  if(ev.type==='pointerup'){
   if(!pref.freeLayout)toast('Free layout · Choose Restore grid to reset')
   window.markLayout?.();pref.primary='';pref.freeLayout=current;save()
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
  sizer.ondblclick=()=>{window.markLayout?.();pref.primary='';pref.locks=[];pref.freeLayout=null;layout();save()}
  r.card.append(sizer)
  for(const corner of ['nw','ne','sw']){
   const grip=sizer.cloneNode()
   grip.dataset.corner=corner
   grip.onpointerdown=e=>changeTile(e,n,grip,true)
   grip.ondblclick=sizer.ondblclick
   r.card.append(grip)
  }
  name.onpointerdown=e=>{
   if(pref.freeLayout||pref.primary||e.shiftKey||window.freeShift)return changeTile(e,n,name,false)
   if(focus||e.button||!e.isPrimary||document.fullscreenElement||rooms.size<2)return
   const cards=[...rooms.values()].map(item=>item.card),from=cards.indexOf(r.card)
   const {ghost,position,show,follow}=dragPreview(r,n)
   let previousScroll,points,scroll,auto,x,y,index=-1,order,snap=null
   const grid=wall.dropGrid,first=cards.length-grid.offsets.length
   const guide=el('div','dropGuide')
   const highlight=el('div','dropHighlight');guide.append(highlight);guide.setAttribute('aria-hidden','true')
   function snapRow(rowY,b){
    const count=grid.offsets.length
    if(!count||rowY<points[first].top-8)return null
    const width=points[0].width,step=(width+16)/2
    const small=points[first],left=points[0].left+(width-small.width)/2
    const end=2*(grid.cols-1)
    let pick=Math.max(0,Math.min(end,Math.round((x-left-small.width/2)/step)))
    if(snap&&Math.abs(x-(left+small.width/2+snap.pick*step))<step/2+10)pick=snap.pick
    // Keep siblings in place where possible. Push only those that would overlap.
    let best
    for(let i=0;i<count;i++){
     if(pick<i*2||pick>end-(count-1-i)*2)continue
     const slots=grid.offsets.slice()
     slots.splice(from>=first?from-first:i,1)
     slots.splice(i,0,pick)
     for(let j=i-1;j>=0;j--)slots[j]=Math.min(slots[j],slots[j+1]-2)
     for(let j=i+1;j<count;j++)slots[j]=Math.max(slots[j],slots[j-1]+2)
     const cost=slots.reduce((sum,v,j)=>sum+Math.abs(v-grid.offsets[j]),0)+Math.abs(first+i-from)*.01
     if(!best||cost<best.cost)best={cost,slots,target:first+i}
    }
    const top=small.top+scroll-wall.scrollTop
    const at=v=>left+v*step
    Object.assign(guide.style,{left:at(pick)+'px',top:top+'px',width:small.width+'px',height:small.height+'px',clipPath:'inset('+Math.max(0,b.top-top)+'px 0 '+Math.max(0,top+small.height-b.bottom)+'px 0 round 16px)'})
    guide.hidden=false
    return {...best,pick,at,end}
   }
   if(!e.native)name.setPointerCapture(e.pointerId)
   let glide
   const preview=()=>{
    const old=guide.hidden?null:[parseFloat(guide.style.left),parseFloat(guide.style.top)]
    const b=wall.getBoundingClientRect()
    if(x<b.left||x>b.right||y<b.top||y>b.bottom){ghost.classList.add('out');guide.hidden=true;return}
    ghost.classList.remove('out')
    // Hit-test fixed slots, never shifting card positions, to avoid oscillation.
    let nearest=Infinity,target=from
    const rowY=y+wall.scrollTop-scroll
    points.forEach((rect,i)=>{
     let d=Math.hypot(Math.max(0,rect.left-x,x-rect.right),Math.max(0,rect.top-rowY,rowY-rect.bottom))
     if(d<nearest){nearest=d;target=i}
    })
    const next=snapRow(rowY,b)
    if(next)target=next.target
    else{
     // Use the original rectangles and a small dead zone across gutters.
     if(index>=0&&!snap){
      const a=points[index]
      if(x>=a.left-13&&x<=a.right+13&&rowY>=a.top-13&&rowY<=a.bottom+13)target=index
     }
     const z=points[target],top=z.top+scroll-wall.scrollTop
     Object.assign(guide.style,{left:z.left+'px',top:top+'px',width:z.width+'px',height:z.height+'px',
      clipPath:'inset('+Math.max(0,b.top-top)+'px 0 '+Math.max(0,top+z.height-b.bottom)+'px 0 round 16px)'})
     guide.hidden=target===from
    }
    if(index===target&&next?.pick===snap?.pick)return
    snap=next;index=target
    glide?.cancel()
    if(!guide.hidden&&window.canGlide?.()){
     const dx=old?old[0]-parseFloat(guide.style.left):0,dy=old?old[1]-parseFloat(guide.style.top):0
     glide=relayAnimate(highlight,[{transform:'translate('+dx+'px,'+dy+'px) scale(.98)',opacity:.45},{transform:'none',opacity:1}],relayTiming(165))
    }
    position.textContent=index===from?'Move':'Swap · '+(index+1)
    if(snap&&from>=first)position.textContent=snap.pick===0?'Left':snap.pick===snap.end?'Right':snap.pick===snap.end/2?'Center':'Snap'
    guide.dataset.action=position.textContent;order=cards.slice()
    if(snap&&from>=first){order.splice(from,1);order.splice(index,0,r.card)}
    else [order[from],order[index]]=[cards[index],cards[from]]
   }
   let lastTick=0
   function tick(now=performance.now()){
    const elapsed=lastTick?Math.min(32,now-lastTick):0;lastTick=now
    const b=wall.getBoundingClientRect()
    if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom){
     const velocity=Math.max(-17,Math.min(17,Math.max(0,y-b.bottom+44)-Math.max(0,b.top+44-y)))
     if(velocity&&elapsed>0)wall.scrollTop+=velocity*elapsed*.06
     if(previousScroll!==wall.scrollTop){previousScroll=wall.scrollTop;preview()}
    }
    auto=requestAnimationFrame(tick)
   }
   function move(ev){
    x=ev.clientX;y=ev.clientY
    if(!points){
     if(Math.hypot(x-e.clientX,y-e.clientY)<5)return
     points=cards.map(c=>c.getBoundingClientRect())
     scroll=wall.scrollTop
     guide.hidden=true;document.body.append(guide);show()
     wall.classList.add('sorting')
     r.card.classList.add('dragSource')
     tick()
    }
    follow(x,y)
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
    if(ev.type==="pointerup"){if(Number.isFinite(ev.clientX)){x=ev.clientX;y=ev.clientY}preview()}
    cancelAnimationFrame(auto)
    const commit=ev.type==='pointerup'&&order&&!ghost.classList.contains('out')&&(index!==from||snap?.slots.some((v,i)=>v!==grid.offsets[i]))
    const start=points.map(a=>({x:a.x,y:a.y+scroll-wall.scrollTop,left:a.left,top:a.top+scroll-wall.scrollTop,width:a.width,height:a.height}))
    guide.remove();ghost.remove();wall.classList.remove('sorting');r.card.classList.remove('dragSource')
    const keepScroll=wall.scrollTop
    if(commit)window.markLayout?.();if(commit&&snap)(pref.rowSlots??={})[grid.key]=snap.slots
    if(commit){arrange(order.map(c=>c.dataset.n));wall.scrollTop=keepScroll}
    if(pref.reduce||window.busyRoom||matchMedia("(prefers-reduced-motion: reduce)").matches)return
    // Finish a rapid drop or roll back an interrupted drag from its actual position.
    const destinations=cards.map(c=>c.getBoundingClientRect())
    cards.forEach((c,i)=>{
     let a=start[i],z=destinations[i]
     if(a.left===z.left&&a.top===z.top)return
     if(!z.width||!z.height)return
     window.relayAnimate?.(c,[{transformOrigin:'0 0',transform:'translate('+(a.x-z.x)+'px,'+(a.y-z.y)+'px) scale('+a.width/z.width+','+a.height/z.height+')',opacity:c===r.card ? .34:1},{transformOrigin:'0 0',transform:'none',opacity:1}],relayTiming(195))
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
 if(account&&(pref.followAlerts||window.hasAutoLive())){
  try{
   const live=await window.relayFollows()
   if(batch!==generation)return
   window.applyAutoLive(live)
   if(pref.followAlerts&&previousFollows){
    for(const x of live)if(!previousFollows.has(x.n))announce(x)
   }else if(pref.followAlerts&&live.length)toast('Live now · '+live.length+' in Following')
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
window.rescheduleAutoLive=()=>{
 clearTimeout(timeout);generation++
 if(pref.liveAlerts||(pref.followAlerts&&account)||window.hasAutoLive())timeout=setTimeout(check,120000)
}
window.restartAlerts=()=>{
 clearTimeout(timeout);generation++;known.clear();previousFollows=null
 if(pref.liveAlerts||(pref.followAlerts&&account)||window.hasAutoLive())check()
 else bridge?.postMessage('alerts-off')
}
window.addEventListener('relayidentity',()=>{alerted.clear();window.restartAlerts()})
if(pref.liveAlerts||(pref.followAlerts&&account)||window.hasAutoLive())check()
})()


