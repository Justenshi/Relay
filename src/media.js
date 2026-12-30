;(function(){
const pending=new Map(),cache=new Map(),jobs=[]
let running=0
function pump(){
 while(running<3&&jobs.length){
  const h=jobs.shift()
  if(!pending.get(h)?.some(f=>f.isConnected)){pending.delete(h);continue}
  running++
  const timer=setTimeout(()=>finish(h,''),10000)
  pending.get(h).timer=timer
  bridge?.postMessage('media:photo:'+h)
 }
}
function finish(h,url){
 const faces=pending.get(h)
 if(!faces)return
 clearTimeout(faces.timer);running--;pending.delete(h)
 if(/^https:\/\/[\w.-]+\.(ggpht|googleusercontent|ytimg)\.com\//i.test(url)){
  if(cache.size>=256)cache.delete(cache.keys().next().value)
  cache.set(h,url);faces.forEach(f=>setPic(f,url))
 }
 pump()
}
function setPic(face,url){
 const img=new Image();img.referrerPolicy='no-referrer';img.alt=''
 img.onload=()=>face.replaceChildren(img);img.src=url
}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  const f=e.target,h=f.dataset.handle;observer.unobserve(f)
  if(cache.has(h)){setPic(f,cache.get(h));continue}
  if(!pending.has(h)){pending.set(h,[]);jobs.push(h)}
  pending.get(h).push(f);pump()
 }
},{rootMargin:'280px'})
window.resolvePhoto=(face,h)=>{
 face.dataset.handle=h
 const img=face.querySelector('img')
 if(!img)observer.observe(face)
 else if(img.complete&&!img.naturalWidth)observer.observe(face);else img.addEventListener('error',()=>observer.observe(face))
}
const tt=button($('#sections'),'TikTok','music',()=>feedPanel(lastTik))
tt.id='tikTab';tt.className='';tt.insertAdjacentHTML('beforeend','<span>TikTok</span>');$('#ytTab').after(tt)
let lastTik='tok',volumeBox,feed='',target,live='',talk='',stage,actions
const players=new Map(),sent=new Map()
function send(key,path,rect=[0,0,0,0],sound=0,pause=false){
 const msg=[key,path,...rect,sound,+pause].join('|')
 if(sent.get(key)===msg)return
 sent.set(key,msg);bridge?.postMessage('media:'+msg)
}
function place(key,path,node,vol=100,hold=false){
 const r=node.getBoundingClientRect()
 const blocked=(key.startsWith('tt:')&&(mode!=='watch'||(focus&&focus!==key)||(!chat.hidden||!aside.hidden)&&innerWidth<=900))||dialog.open||$('.relayDrawer.shown')||moving||wall.matches('.manipulating,.sorting')||node.closest('[hidden]')||document.fullscreenElement&&!document.fullscreenElement.contains(node)
 const y=Math.max(0,r.top,key.startsWith('tt:')?wall.getBoundingClientRect().top:0)
 const rect=blocked?[0,0,0,0]:[r.x,y,r.width,Math.max(0,Math.min(innerHeight,r.bottom)-y)].map(v=>Math.round(v*devicePixelRatio))
 send(key,path,rect,vol,hold)
}
let queued=0
function schedule(){
 if(!queued&&(feed||talk||players.size))queued=requestAnimationFrame(()=>{queued=0;position()})
}
const geometry=new ResizeObserver(schedule)
const changes=new MutationObserver(schedule)
for(const element of [wall,chat,aside,dialog,document.body,directory,$('.relayDrawer')]){
 if(element)changes.observe(element,{attributes:true,attributeFilter:['class','hidden','open','inert','style']})
}
geometry.observe(wall)
function position(){
 if(feed&&target?.isConnected)place(feed.startsWith('shorts')?'shorts':'feed',feed,target,Number(volumeBox?.querySelector('input').value??100))
 if(talk.startsWith('yt:')&&stage?.isConnected)place('talk',talk.slice(3),stage,0)
 for(const [key,p] of players)place(key,'room',p.r.video,p.muted?0:Math.round(p.vol*100),p.held)
}
window.leaveFeed=()=>{
 if(feed.startsWith('shorts'))send('shorts','close');else if(feed)send('feed',feed,[0,0,0,0],0,true)
 if(target)geometry.unobserve(target);feed='';target=null;live='';tt.classList.remove('current')
}
function nav(root,name,fn,active=false){
 const b=el('button',active?'current':'');b.textContent=name;b.onclick=fn;root.append(b);return b
}
window.feedPanel=(kind,id='')=>{
 const shorts=kind==='shorts'
 if(!shorts&&kind!=='login')lastTik=kind
 setView(shorts?'shorts':'tiktok')
 feed=shorts&&id?'shorts/'+id:kind
 tt.classList.toggle('current',!shorts)
 directory.replaceChildren();directory.scrollTop=0
 const page=el('div','mediaPage'),navs=el('div','ytNav')
 target=el('div','feedStage');geometry.observe(target)
 page.append(navs,target);directory.append(page)
 if(shorts){
  nav(navs,'YouTube',()=>browseVideo(':home'))
  nav(navs,'Shorts',()=>feedPanel('shorts'),true)
  nav(navs,'Live',()=>browseVideo(':live'))
 }else{
  for(const [k,name] of [['tok','For You'],['follow','Following'],['tvlive','LIVE'],['login','Sign in']])nav(navs,name,()=>feedPanel(k),kind===k)
  actions=nav(navs,'+ Add LIVE',()=>{if(live)submit('tt:'+live)})
  actions.hidden=true
 }

 nav(navs,'Refresh',()=>{send(shorts?'shorts':'feed','close');feed='';feedPanel(kind,id)})
 const storeKey=shorts?'shortVolume':'liveVolume'
 volumeBox=el('div','feedVolume')
 const slider=el('input'),value=el('output')
 slider.type='range';slider.min=0;slider.max=100;slider.value=pref[storeKey]??(shorts?15:50)
 slider.setAttribute('aria-label',shorts?'Shorts volume':'TikTok LIVE volume')
 const mute=nav(volumeBox,'Mute',()=>{slider.value=+slider.value?0:last;slider.oninput()})
 let last=+slider.value||50
 function paint(){value.textContent=slider.value+'%';mute.textContent=+slider.value?'Mute':'Unmute'}
 slider.oninput=()=>{if(+slider.value)last=+slider.value;pref[storeKey]=+slider.value;paint();position();save()}
 paint();volumeBox.append(slider,value);volumeBox.hidden=!shorts;navs.append(volumeBox)

 target.textContent='Opening '+(shorts?'YouTube Shorts':'TikTok')+'…'
 requestAnimationFrame(position)
}
window.tikPlayer=r=>{
 const p={r,vol:r.volume,muted:true,held:false,getVolume(){return p.vol},getMuted(){return p.muted},setMuted(v){p.muted=v;position()},setVolume(v){p.vol=v;position()},play(){p.held=false;position()},pause(){p.held=true;position()},isPaused(){return p.held},destroy(){geometry.unobserve(r.video);players.delete(r.n);send(r.n,'close');sent.delete(r.n)}}
 geometry.observe(r.video);players.set(r.n,p);r.card.classList.add('tikTile')
 r.card.querySelector('.avatar').textContent=r.n.slice(3,4).toUpperCase()
 position();return p
}
window.livePanel=(n,root,reset)=>{
 if(n===talk&&!reset)return
 if(talk.startsWith('yt:'))send('talk','close')
 if(stage)geometry.unobserve(stage);talk=n;stage=root;geometry.observe(stage);stage.replaceChildren()
 position()
}
bridge?.addEventListener('message',e=>{
 const m=e.data
 if(!m||typeof m!=='object')return
 if(m.photoFor)finish(m.photoFor,m.src)
 if(m.slot==='feed'&&feed&&!feed.startsWith('shorts')){
  live=/^[\w.]{1,32}$/.test(m.tikLive)?m.tikLive:''
  volumeBox.hidden=!(live||m.isLive)
  actions.hidden=!live
  if(live)actions.textContent='+ Add @'+live+' to room'
 }
 if(players.has(m.slot)){
  const p=players.get(m.slot)
  if(/^https:\/\/[\w.-]+\.(tiktokcdn|tiktokcdn-us|tiktokcdn-eu|tiktok)\.com\//.test(m.photo||'')&&p.pic!==m.photo){
   p.pic=m.photo;setPic(p.r.card.querySelector('.avatar'),m.photo)
  }
 }
 if(m.mediaError&&target)target.textContent='Could not open this feed. Try Refresh.'
})
// A slow check covers native DPI and layout shifts without DOM events.
setInterval(()=>{if(!document.hidden)schedule()},2500)
for(const event of ['visibilitychange','fullscreenchange','transitionend','animationend'])document.addEventListener(event,schedule,true)
window.syncMediaBounds=schedule
window.addEventListener('resize',schedule)
wall.addEventListener('scroll',schedule,{passive:true})
layout()
})()

;(function(){
const box=el('div'),status=el('span'),reset=el('button'),sync=el('button')
box.id='rewardState';box.append(status,sync,reset);items.before(box)
sync.textContent='Sync';reset.textContent='Show all'
const clean=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const user=()=>clean(account)||'~guest'
const store=()=>pref.earned??={}
const record=()=>store()['user:'+user()]??={manual:[],owned:[]}
const entries=()=>[...data.free,...data.subs,...data.drops]
const key=d=>d.path+'|'+d.end
let reveal=false,verified=false
function matches(d){
 if(!d)return false
 const r=record()
 return r.manual.includes(key(d))||r.owned.includes(key(d))
}
window.rewardHidden=d=>!reveal&&matches(d)
window.hideReward=d=>{
 if(!matches(d))record().manual.push(key(d))
 reveal=false;save()
}
window.updateRewardState=()=>{
 const count=entries().filter(matches).length
 status.textContent=count?count+(reveal?' shown again':' hidden'):verified?'Inventory checked':'Check ownership'
 status.title=verified?'Matched by account and reward name':'Use the same Twitch account for Following and your Twitch session. Open Notifications to match earned badges.'
 reset.hidden=!count;reset.textContent=reveal?'Hide owned':'Show all'
}
reset.onclick=()=>{reveal=!reveal;render()}
sync.onclick=()=>{$('#hub-inventory').click();toast('Inventory checks Drops. Open Notifications to match earned badges.') }
function collect(m,kind){
 if(!account||clean(m.viewer)!==user()){if(kind==='inventory')toast('Connect the same Twitch account in Relay and Twitch to sync.');return}
 verified=true
 const r=record(),names=new Set((m.claimed||[]).map(clean))
 const awards=[]
 for(const row of m.rows||[]){
  const text=clean(row.text)
  if(kind==='inventory'&&/\b(claimed|hämtad|inlöst)\b/.test(text)&&!/(not claimed|unclaimed|ej hämtad|not yet)/.test(text)){
   if(row.label)names.add(clean(row.label))
   for(const line of row.text.split('\n'))names.add(clean(line))
  }
  if(kind==='notifications'&&/(you (earned|received|unlocked)|you.ve (earned|received|unlocked)|du har fått|du har låst upp)/.test(text))awards.push(text)
 }
 const all=entries()
 for(const d of all){
  if(matches(d))continue
  const title=clean(d.name)
  const prizes=d.type==='drops'?d.prizes.split(' · ').map(clean).filter(Boolean):[title]
  const found=d.type==='drops'?prizes.length&&prizes.every(p=>names.has(p)&&all.filter(x=>x.type==='drops'&&x.prizes.split(' · ').map(clean).includes(p)).length===1):
   title.length>=4&&all.filter(x=>clean(x.name)===title).length===1&&awards.some(t=>['“'+title+'”','"'+title+'"','”'+title+'”','‘'+title+'’'].some(s=>t.includes(s)))
  if(found)r.owned.push(key(d))
 }
 save();render()
}
window.drawerRead=(kind,m)=>{
 if(!['notifications','inventory'].includes(kind))return
 const id=kind==='inventory'?'drops':'count'
 if(m.rows||m.status==='empty'){
  const button=$('#hub-'+kind)
  button.classList.remove('hasNews')
  record()[id]=button.dataset.notice||'';save()
  collect(m,kind)
 }
}
function poll(){
 if(!bridge||document.hidden)return
 bridge.postMessage('media:pulse|alerts|0|0|0|0|0|0')
 clearTimeout(poll.end);poll.end=setTimeout(()=>bridge.postMessage('media:pulse|close|0|0|0|0|0|0'),24000)
}
bridge?.addEventListener('message',e=>{
 const m=e.data;if(!m?.alertData)return
 if(account&&m.viewer&&clean(m.viewer)!==user())return
 for(const [id,kind] of [['drops','inventory'],['count','notifications']]){
  const b=$('#hub-'+kind)
  b.dataset.notice=m[id]||''
  b.classList.toggle('hasNews',!!m[id]&&m[id]!==record()[id]&&b.getAttribute('aria-expanded')!=='true')
  if(!m[id])record()[id]=''
 }
 if(m.claimed?.length)collect(m,'inventory')
})
window.addEventListener('relayidentity',()=>{
 verified=false;reveal=false;render()
 for(const b of document.querySelectorAll('.hasNews'))b.classList.remove('hasNews')
 poll()
})
setTimeout(poll,6500);setInterval(poll,240000)
render()
})()
