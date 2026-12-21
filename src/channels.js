;(function(){
const side=$('#side'),toggle=button(side.parentElement,'Channels for you','heart',()=>panel('channels'))
toggle.id='forYouToggle'
side.before(toggle)
const tray=el('div')
tray.id='forYouPane'
tray.innerHTML='<nav>'+I('heart')+'<h2 class=fill>For you</h2></nav><div id=forYouRows></div>'
aside.append(tray)
const refreshButton=button(tray.querySelector('nav'),'Refresh channels','refresh-cw',()=>load(true))
const pane=$('#forYouRows')
let revision=0,stamp=0,cacheKey='',expanded=new Set()
function narrow(){if(innerWidth<=900&&!aside.hidden)panel(lastPanel)}
function choose(n){if(mode==='watch')submit(n);else window.addFromBrowser(n);narrow()}
function group(title){
 let group=el('div','fyGroup'),head=el('h3')
 head.textContent=title;group.append(head);pane.append(group)
 return group
}
function action(container,title,handler){
 let b=el('button','fyAction');b.textContent=title;b.onclick=handler;container.append(b)
 return b
}
function line(root,t){let s=el('small');s.textContent=t;root.append(s);return s}
const faces=new Map(),artwork=new Map()
function cached(map,key){
 const entry=map.get(key)
 return entry&&entry.until>Date.now()?entry.src:''
}
function remember(map,key,url){
 if(!safePic(url))return
 if(map.size>=600)map.delete(map.keys().next().value)
 map.set(key,{src:url,until:Date.now()+1800000})
}
function attachPicture(container,src,cls){
 if(!safePic(src))return
 const image=el('img',cls)
 image.alt='';image.loading=container.classList.contains('avatar')?'eager':'lazy';image.referrerPolicy='no-referrer'
 const small=cls==='face'?src.replace(/-profile_image-\d+x\d+\./,'-profile_image-70x70.'):src
 image.onerror=()=>{if(image.src===small&&small!==src)image.src=src;else{
 image.remove()
 if(cls==='face'&&container.dataset.login&&!container.dataset.retry){
  container.dataset.retry='1';faces.delete(container.dataset.login)
  setTimeout(()=>{if(container.isConnected)pictures.observe(container)},1500)
 }
}}
 image.onload=()=>image.classList.add('ready')
 image.src=small;container.append(image);return image
}
async function hydrateFaces(nodes){
 const names=[...new Set(nodes.map(x=>x.n))]
 while(names.length&&nodes.some(x=>x.container.isConnected)){
  const batch=names.splice(0,account?30:10)
  try{
   const people=account?(await api('people',batch.join(','))).data.map(fromHelix):await profiles(batch)
   for(let p of people)remember(faces,p.n,p.pic)
   const missing=batch.filter(n=>!cached(faces,n))
   if(account&&missing.length)try{for(const p of await profiles(missing))remember(faces,p.n,p.pic)}catch{}
   for(let {n,container} of nodes)if(batch.includes(n)&&container.isConnected)attachPicture(container,cached(faces,n),'face')
  }catch{}
 }
}
let queue=[],pending=false
const pictures=new IntersectionObserver(entries=>{
 for(const {isIntersecting,target} of entries)if(isIntersecting){
  pictures.unobserve(target)
  const container=target.matches('article')?target.querySelector('.bar .fyAvatar'):target
  if(!container)continue
  const n=container.dataset.login,url=cached(faces,n)
  if(url)attachPicture(container,url,'face')
  else queue.push({n,container})
 }
 if(queue.length&&!pending){
  pending=true
  setTimeout(()=>{pending=false;hydrateFaces(queue.splice(0).filter(x=>x.container.isConnected))},40)
 }
},{rootMargin:'250px'})
window.profileBadge=r=>{
 const avatar=el('span','fyAvatar')
 avatar.textContent=(r.name||r.n).slice(0,2).toUpperCase()
 avatar.dataset.login=r.n
 avatar.setAttribute('aria-hidden','true')
 if(safePic(r.pic))remember(faces,r.n,r.pic)
 const src=cached(faces,r.n)
 if(src)attachPicture(avatar,src,'face')
 else pictures.observe(avatar)
 return avatar
}
function loadTileFace(card){
 if(!card.matches?.('article[data-n]')||/^(yt|tt):/.test(card.dataset.n))return
 const avatar=card.querySelector('.bar .avatar')
 if(!avatar||avatar.classList.contains('fyAvatar'))return
 const badge=window.profileBadge({n:card.dataset.n})
 badge.classList.add('avatar')
 badge.style.setProperty('--color',avatar.style.getPropertyValue('--color'))
 avatar.replaceWith(badge)
 const image=badge.querySelector('img')
 if(image)image.loading='eager'
 else{
  pictures.unobserve(badge)
  pictures.observe(card)
 }
}
new MutationObserver(records=>{
 for(const change of records)for(const card of change.addedNodes)loadTileFace(card)
}).observe(wall,{childList:true})
for(const card of wall.children)loadTileFace(card)
async function hydrateArt(nodes){
 const needs=nodes.map(x=>x.name).filter(name=>!cached(artwork,name)&&!name.includes('|'))
 if(account&&needs.length){
  try{
   const games=await api('games',needs.join('|'))
   for(let game of games.data)remember(artwork,game.name,game.box_art_url.replace('{width}','90').replace('{height}','120'))
  }catch{}
 }
 for(let {name,container} of nodes){
  if(!container.isConnected)continue
  const src=cached(artwork,name)||'https://static-cdn.jtvnw.net/ttv-boxart/'+encodeURIComponent(name)+'-90x120.jpg'
  const image=attachPicture(container,src,'fyBoxArt')
  if(!image)continue
  image.onerror=async()=>{
   if(!image.isConnected)return
   image.remove()
   const slug=slugify(name)
   if(!slug||!container.isConnected)return
   try{
    const t=el('template');t.innerHTML=await get('/category/'+slug)
    const item=[...t.content.querySelectorAll('a[href^="/g/"]')].find(a=>a.querySelector('img')&&a.getAttribute('href').replace(/^\/g\/\d+-/,'')===slug)
    const cover=item?.querySelector('img')?.getAttribute('src')?.replace(/-52x72\.jpg$/,'-90x120.jpg')
    if(!cover||!safePic(cover)||cover===src)return
    remember(artwork,name,cover)
    if(container.isConnected)attachPicture(container,cover,'fyBoxArt')
   }catch{}
  }
  if(!cached(artwork,name)){
   fetch(src,{method:'HEAD',credentials:'omit',referrerPolicy:'no-referrer'}).then(response=>{
    if(response.url.includes('/404_boxart'))image.onerror()
    else if(response.ok)remember(artwork,name,src)
   }).catch(()=>{})
  }
 }
}
function list(root,items,key){
 const missing=[]
 for(let r of items.slice(0,expanded.has(key)?items.length:6)){
  let b=el('button','fyChannel'),text=el('div','fill'),name=el('strong')
  b.title=(rooms.has(r.n)?'Show ':'Add ')+(r.name||r.n)+' · '+channelText(r)
  b.onclick=()=>choose(r.n)
  name.textContent=r.name||r.n;text.append(name)
  line(text,r.game||r.title||(r.live?'Live now':r.live===false?'Offline':'Saved channel'))
  const avatar=el('span','fyAvatar')
  avatar.textContent=(r.name||r.n).slice(0,2).toUpperCase()
  avatar.setAttribute('aria-hidden','true')
  const src=safePic(r.pic)||cached(faces,r.n)
  if(src)attachPicture(avatar,src,'face')
  else missing.push({n:r.n,container:avatar})
  b.append(avatar,text)
  if(r.live)line(b,r.viewers?channelText({viewers:r.viewers}).replace(' viewers',''):'Live').className='fyLive'
  root.append(b)
 }
 if(missing.length)hydrateFaces(missing)
 if(items.length>6)action(root,expanded.has(key)?'Show less':'Show more',()=>{
  expanded.has(key)?expanded.delete(key):expanded.add(key)
  root.replaceChildren(root.firstChild);list(root,items,key)
 })
}
function slugify(name){return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
async function live(){
 if(!account)return (await publicLive()).list
 let r=await api('live')
 if(r.error)throw Error(r.error)
 return normalize(r.data.map(fromHelix)).slice(0,30)
}
async function load(force=false){
 const key=[account,window.hasFollows(),...pref.savedChannels].join(',')
 if(!force&&key===cacheKey&&Date.now()-stamp<60000)return
 cacheKey=key;stamp=Date.now()
 const id=++revision,connected=window.hasFollows(),scroll=pane.scrollTop
 refreshButton.disabled=true
 pane.replaceChildren()
 const follows=group('Followed channels'),savedGroup=pref.savedChannels.length?group('Saved channels'):null,now=group('Live channels'),recommended=group('Recommended categories')
 if(!connected)action(follows,'Connect Twitch',connect)
 const fill=async(root,promise,label)=>{
  let state=line(root,'Checking channels…')
  try{
   let result=await promise
   if(id!==revision)return []
   state.remove()
   if(!result.length)line(root,label==='follow'?'No followed channels live right now.':'No channels found.')
   list(root,result,label)
   return result
  }catch{state.textContent='Unavailable. Try refreshing.';stamp=0;return []}
 }
 const [followed,saved,streams]=await Promise.all([connected?fill(follows,window.relayFollows(),'follow'):[],savedGroup?fill(savedGroup,savedList(),'saved'):[],fill(now,live(),'live')])
 if(id!==revision)return
 refreshButton.disabled=false
 const picks=[...new Set([...followed,...saved,...streams].map(r=>r.game).filter(Boolean))].slice(0,7)
 const covers=[]
 for(let name of picks){
  let b=action(recommended,name,()=>showCategory({name,slug:slugify(name)}))
  let cover=el('span','fyCover')
  cover.innerHTML=I('gamepad-2')
  covers.push({name,container:cover})
  b.className='fyCategory';b.prepend(cover);b.insertAdjacentHTML('beforeend',I('chevron-right'))
 }
 hydrateArt(covers)
 if(!picks.length)line(recommended,'Categories appear when streams are live.')
 pane.scrollTop=scroll
}
window.loadForYou=load
function active(){return !aside.hidden&&aside.classList.contains('forYou')}
window.addEventListener('relayidentity',()=>{stamp=0;if(active())load(true)})
setInterval(()=>{if(active()&&!document.hidden&&!refreshButton.disabled)load()},90000)
function start(){
 narrow();setView('category');rows=[];pageAfter=''
 $('#discover').classList.add('current')
 directory.scrollTop=0;directory.innerHTML='<div class="row dirHead"><h2>Finding streams…</h2></div>'
 return viewId
}
async function showCategory(entry,d,alternates=[],picks=[]){
 let ticket=start()
 let {name,slug}=entry
 directory.innerHTML='<div class="row dirHead"><h2>'+esc(name)+'</h2><small id=resultCount></small><div class=fill></div><div class=field>'+I('search')+'<input id=findWithin placeholder="Filter channels" aria-label="Filter channels"></div></div><div id=campaignStrip></div><div class=byline><small id=dirStatus role=status>Looking for live streams…</small></div><div id=streamsGrid></div><button hidden id=nextResults></button>'
 button(directory.querySelector('.dirHead'),'Refresh channels','refresh-cw',()=>showCategory(entry,d,alternates,picks))
 $('#findWithin').oninput=paintGrid
 window.addDiscoveryControls?.('category')
 let strip=$('#campaignStrip'),status=$('#dirStatus')
 if(d){
  let info=el('div','fill')
  info.innerHTML='<strong>'+esc(d.name)+'</strong>'
  line(info,d.req+' · '+remaining(d.end)+' left · Check campaign requirements before watching.')
  strip.append(info)
  action(strip,'Requirements',()=>details(d)).className='box'
  if(alternates.length>1)for(let game of alternates)if(game.slug!==slug)action(strip,game.name,()=>showCategory(game,d,alternates,picks)).className='box'
 }
 try{
  let list=slug?await window.categoryLive(slug,name):await profiles(picks)
  if(ticket!==viewId)return
  rows=normalize(list)
  status.textContent=slug?'Category listings may lag. Rewards can be limited to select channels.':'Channels listed by the campaign'
  paintGrid()
 }catch{
  if(ticket!==viewId)return
  status.textContent='Could not load live channels. Try refreshing.'
 }
 if(picks.length){
  let box=el('div','campaignPicks')
  line(box,'Featured by the campaign')
  for(let n of picks)action(box,'@'+n,()=>choose(n))
  strip.append(box)
 }
}
window.browseCategory=name=>showCategory({name,slug:slugify(name)})
window.openReward=async d=>{
 let ticket=start()
 try{
  let t=el('template');t.innerHTML=await get(d.path)
  if(ticket!==viewId)return
  t.content.querySelectorAll('.drop-expired,.campaign-expired,.expired,.upcoming,.drop-upcoming').forEach(e=>e.remove())
  const options=new Map()
  for(let a of t.content.querySelectorAll('a[href^="https://www.twitch.tv/directory/category/"]')){
   let slug=new URL(a.getAttribute('href')).pathname.split('/')[3]
   if(!slug||options.has(slug))continue
   let name=d.type==='drops'?d.name:a.textContent.replace('↗','').trim()
   options.set(slug,{name:name||slug,slug})
  }
  let picks=[...new Set([...t.content.querySelectorAll('.campaign-banner a.channel-link')].map(a=>parse(a.getAttribute('href')||'')).filter(Boolean))]
  let games=[...options.values()]
  if(games.length||picks.length)return showCategory(games[0]||{name:d.name},d,games,picks)
 }catch{if(ticket!==viewId)return}
 window.backToRoom();details(d)
}
})()
