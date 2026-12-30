;(function(){
const topics=['Games','IRL','Music & DJs','Creative','Esports'],icons=['gamepad-2','camera','music','palette','trophy']
const groups=[
 ['IRL',/just chatting|\birl\b|travel|outdoors|^sports$|fitness|special events|talk shows|food & drink|pools,|politics|always on|asmr|watch parties/i],
 ['Music & DJs',/^(music|djs|dj sets|karaoke|music .*)$/i],
 ['Creative',/^(art\b|makers|software|science|creative|craft|painting|drawing|game development|design|animation)/i],
 ['Esports',/counter.strike|valorant|overwatch|league of legends|dota 2|rocket league|fortnite|rainbow six|apex legends|starcraft|street fighter|teamfight tactics|tekken|pubg|marvel rivals|call of duty|esports/i],
 ['Shooter',/counter.strike|valorant|overwatch|apex legends|battlefield|escape from tarkov|destiny 2|call of duty|fortnite|rainbow six|pubg|delta force|warframe|marvel rivals|arc raiders/i],
 ['RPG',/runescape|warcraft|path of exile|final fantasy|diablo|genshin|baldur|elden ring|cyberpunk|pok.mon|guild wars|honkai|lost ark|fallout/i],
 ['Strategy',/chess|dota|hearthstone|starcraft|teamfight|age of empires|league of legends|civilization|balatro/i],
 ['Adventure',/minecraft|zelda|grand theft|roblox|red dead|terraria|rust|stardew|subnautica|sea of thieves/i]]
let topic='',games=[],gameCursor='',query='',timeout,searchVersion=0,livePage=0,backState
const shelves={
 IRL:['Just Chatting','IRL','Travel & Outdoors','Sports','Fitness & Health','Special Events','Talk Shows & Podcasts','Food & Drink','Pools, Hot Tubs, and Beaches','Politics','Always On','ASMR'],
 'Music & DJs':['Music','DJs','Karaoke'],
 Creative:['Art','Makers & Crafting','Software and Game Development','Science & Technology','Creative','Game Development'],
 Esports:['Counter-Strike','VALORANT','League of Legends','Dota 2','Fortnite','Rocket League','Overwatch 2','Apex Legends','Teamfight Tactics','Street Fighter 6','Marvel Rivals','TEKKEN 8']
}
let catalog=[],cache=new Map(),catalogTask,owner,expires=0
function warm(refresh=false){
 if(catalogTask&&!refresh&&owner===account&&Date.now()<expires)return catalogTask
 owner=account;expires=Date.now()+90000;cache=new Map();catalog=[]
 const names=Object.values(shelves).flat(),batch=cache
 catalogTask=(async()=>{
  const data=account?(await api('games',names.join('|'))).data:names.map(name=>({name}))
  if(batch!==cache)return []
  catalog=(data||[]).map(g=>({id:g.id,name:g.name,pic:g.box_art_url?.replace('{width}','285').replace('{height}','380')}))
  if(mode==='categories'&&shelves[topic])paintGames()
  return catalog
 })().catch(()=>[])
 if(account)for(const key of Object.keys(shelves))topicPage(key).catch(()=>{})
 return catalogTask
}
async function topicPage(key,cursor=''){
 const batch=cache,signed=!!account
 if(!cursor&&batch.has(key))return batch.get(key)
 const job=(async()=>{
  const cats=(await catalogTask).filter(g=>labels(g.name).includes(key))
  if(batch!==cache)return {list:[],next:''}
  const ids=cats.map(g=>g.id).filter(Boolean)
  if(signed&&ids.length){
   const r=await api('topicLive',ids.join(','),cursor)
   if(r.error)throw Error(r.error)
   return {list:r.data.map(fromHelix),next:r.pagination?.cursor||''}
  }
  if(signed&&!cats.length)throw Error('Topic unavailable. Refresh to retry.')
  const names=cats.length?cats.map(g=>g.name):shelves[key]
  const results=[]
  for(let i=0;i<names.length;i+=3){
   if(batch!==cache)break
   results.push(...await Promise.allSettled(names.slice(i,i+3).map(name=>categoryLive('',name))))
  }
  if(results.every(r=>r.status==='rejected'))throw Error('Live channels unavailable. Refresh to retry.')
  return {list:results.flatMap(r=>r.value||[]).sort((a,b)=>b.viewers-a.viewers),next:''}
 })()
 if(!cursor)batch.set(key,job)
 try{return await job}catch(err){if(!cursor)batch.delete(key);throw err}
}
window.topicLivePage=cursor=>{
 if(!shelves[topic])return null
 warm()
 return topicPage(topic,cursor)
}
function labels(name){
 let result=groups.filter(([,regex])=>regex.test(name||'')).map(([label])=>label)
 if(!result.some(t=>topics.slice(1,4).includes(t)))result.push('Games')
 return result
}
function matchTopic(name){return !topic||labels(name).includes(topic)}
function shell(){
 let bar=el('div','topicStrip')
 topics.forEach((name,i)=>{
  let b=el('button');b.innerHTML='<span>'+esc(name)+'</span>'+I(icons[i]);b.setAttribute('aria-pressed',String(topic===name));bar.append(b)
  b.onclick=()=>{
   topic=topic===name?'':name
   for(let a of bar.children)a.setAttribute('aria-pressed',String(a.textContent===topic))
   $('#tagFilter').value=''
   directory.scrollTop=0;warm();if(mode==='categories'){paintGames();fillTopic()}else browse('discover')
  }
 })
 let tabs=el('div','browseTabs')
 tabs.innerHTML='<button id=categoryTab>Categories</button><button id=liveChannels>Live channels</button>'
 directory.prepend(bar,tabs)
 $('#categoryTab').onclick=()=>openGames(true)
 $('#liveChannels').onclick=()=>browse('discover')
 $(mode==='categories'?'#categoryTab':'#liveChannels').classList.add('active')
}
function selects(gamesView){
 let head=directory.querySelector('.dirHead'),tag=el('select'),sort=el('select')
 tag.id='tagFilter';sort.id='sortDirectory'
 tag.setAttribute('aria-label','Filter by tag');sort.setAttribute('aria-label','Sort results')
 tag.add(new Option('All tags',''))
 for(let item of gamesView?['Recommended','Most viewed','Least viewed','Name A–Z']:['Recommended','Most viewers','Fewest viewers','Name A–Z','Live first'])sort.add(new Option(item,item))
 let search=head.querySelector('.field')
 search.after(tag,sort)
 tag.onchange=sort.onchange=gamesView?paintGames:paintGrid
}
function options(values){
 let tag=$('#tagFilter'),prev=tag.value
 tag.length=1
 for(let value of [...new Set([...values,prev].filter(Boolean))].sort())tag.add(new Option(value,value))
 tag.value=prev
}
function sortRows(list){
 let key=$('#sortDirectory')?.value
 if(key==='Name A–Z')list.sort((a,b)=>(a.name||a.n).localeCompare(b.name||b.n))
 if(key==='Live first')list.sort((a,b)=>Number(!!b.live)-Number(!!a.live))
 if(/^(Most|Least|Fewest)/.test(key))list.sort((a,b)=>a.viewers==null?Number(b.viewers!=null):b.viewers==null?-1:(a.viewers-b.viewers)*(key.startsWith('Most')?-1:1))
 return list
}
window.filteredDirectory=list=>{
 if(!$('#tagFilter'))return list
 const tags=r=>[...labels(r.game),...(r.tags||[]),r.language?.toUpperCase(),r.live?'Live':r.live===false?'Offline':'',r.game].filter(Boolean)
 options(rows.flatMap(tags))
 let tag=$('#tagFilter').value
 return sortRows(list.filter(r=>(mode!=='discover'||matchTopic(r.game))&&(!tag||tags(r).includes(tag))))
}
window.addDiscoveryControls=which=>{
 if(which==='discover'){
  shell();directory.querySelector('.dirHead h2').remove()
 }else if(which==='category'){
  const b=el('button','square')
  b.innerHTML=I('chevron-left');b.title='Back to categories';b.onclick=()=>openGames(true)
  directory.querySelector('.dirHead').prepend(b)
 }
 selects(false)
}
window.addFromBrowser=(n,b)=>{
 if(rooms.has(n)){toast('@'+n+' is already in your watch room');return}
 priority=n;paused=false;add(n);layout();save()
 if(!b)b=$('#streamsGrid .channelTile[data-login="'+n+'"]')
 if(b){b.title='Added '+n;const plus=b.querySelector('.channelInfo>svg');if(plus)plus.outerHTML=I('check')}
 toast('Added @'+n+' to your watch room')
}
async function publicGames(page){
 const t=el('template');t.innerHTML=await get(page===1?'/games':'/games/'+page)
 return [...t.content.querySelectorAll('.ranked-item')].map(row=>({
  name:row.querySelector('.ri-name a')?.textContent.trim(),
  viewers:Number(row.querySelector('.ri-value .to-number-lg')?.textContent),
  pic:row.querySelector('img')?.getAttribute('src')
 })).filter(x=>x.name)
}
async function publicFind(term){
 let slug=term.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100)
 if(!slug)return []
 const t=el('template');t.innerHTML=await get('/category/'+slug)
 return [...t.content.querySelectorAll('.media.result')].map(row=>({name:row.querySelector('h5')?.textContent.trim(),pic:row.querySelector('img')?.getAttribute('src')})).filter(x=>x.name)
}
let original=[],originCursor=''
async function fetchGames(ticket,append=false){
 const version=++searchVersion,more=$('#nextResults'),status=$('#dirStatus')
 status.textContent='Loading categories…';more.disabled=true
 let items=[],cursor=''
 try{
  if(account){
   const r=await api(query?'findGames':'topGames',query,append?gameCursor:'')
   if(r.error)throw Error(r.error)
   items=r.data.map(g=>({name:g.name,pic:g.box_art_url?.replace('{width}','285').replace('{height}','380')}))
   cursor=r.pagination?.cursor||''
   if(!query)try{
    livePage=append?livePage+3:1
    let counts=(await Promise.allSettled([livePage,livePage+1,livePage+2].map(publicGames))).flatMap(x=>x.value||[])
    for(let item of items)item.viewers=counts.find(x=>x.name===item.name)?.viewers
   }catch{}
  }else if(query)items=await publicFind(query)
  else{
   let page=append?Number(gameCursor):1
   let pages=await Promise.allSettled([page,page+1,page+2].map(publicGames))
   items=pages.flatMap(p=>p.value||[])
   if(!items.length)throw Error('Categories unavailable. Refresh to try again.')
   if(pages.some(x=>x.value?.length===20))cursor=String(page+3)
  }
  if(ticket!==viewId||version!==searchVersion)return
  let merged=append?games:query?original.filter(x=>x.name.toLowerCase().includes(query.toLowerCase())):[]
  const seen=new Set(merged.map(x=>x.name))
  games=[...merged,...items.filter(x=>!seen.has(x.name)&&seen.add(x.name))]
  gameCursor=games.length>merged.length?cursor:''
  if(!query){original=games;originCursor=gameCursor}
  status.textContent=account?'Twitch categories · Viewer counts via TwitchTracker':query?'Twitchmetrics results':'Live estimates via TwitchTracker'
  paintGames();if(!append)setTimeout(()=>{if(ticket===viewId)fillTopic()},0)
 }catch(err){
  if(ticket===viewId&&version===searchVersion)status.textContent=err.message||'Unable to load categories. Try refresh.'
 }finally{if(ticket===viewId&&version===searchVersion)more.disabled=false}
}
let fillToken=0,scrollTimer
directory.addEventListener('scroll',()=>{
 if(mode!=='categories'||query)return
 clearTimeout(scrollTimer)
 scrollTimer=setTimeout(()=>{
  if(mode==='categories'&&gameCursor&&!query&&!$('#nextResults')?.disabled&&directory.scrollTop+directory.clientHeight>=directory.scrollHeight-240)fillTopic()
 },120)
})
async function fillTopic(){
 if(shelves[topic]||!document.querySelector('#nextResults:enabled'))return
 const token=++fillToken,ticket=viewId
 for(let i=0;i<32&&!shelves[topic]&&token===fillToken&&ticket===viewId&&mode==='categories'&&gameCursor&&!query;i++){
  const grid=$('#categoryGrid'),btn=$('#nextResults')
  if(!grid||btn.disabled||grid.offsetHeight>directory.scrollTop+directory.clientHeight+150)return
  const prev=gameCursor;await fetchGames(ticket,true)
  if(prev===gameCursor)return
  await new Promise(resolve=>setTimeout(resolve,220))
 }
}
function paintGames(){
 if(mode!=='categories')return
 let grid=$('#categoryGrid');grid.replaceChildren()
 let pool=games
 if(shelves[topic]&&!query){
  const found=new Map(catalog.map(g=>[g.name.toLowerCase(),g]))
  for(const g of games)found.set(g.name.toLowerCase(),g)
  pool=[...found.values()]
 }
 options(pool.flatMap(x=>labels(x.name)))
 const tag=$('#tagFilter').value
 let list=sortRows(pool.filter(x=>matchTopic(x.name)&&(!tag||labels(x.name).includes(tag))))
 for(let r of list){
  let b=el('button','gameCard'),cover=el('span','gameArt'),im=el('img'),title=el('strong'),meta=el('small')
  cover.innerHTML=I('gamepad-2')
  im.loading='lazy';im.alt='';im.referrerPolicy='no-referrer'
  im.src=safePic(r.pic)?.replace(/-\d+x\d+\.jpg$/,'-285x380.jpg')||'https://static-cdn.jtvnw.net/ttv-boxart/'+encodeURIComponent(r.name)+'-285x380.jpg'
  let attempts=0;im.onerror=()=>{if(!attempts++){im.src='https://static-cdn.jtvnw.net/ttv-boxart/'+encodeURIComponent(r.name)+'-144x192.jpg';return}im.remove();cover.classList.add('missingArt');cover.dataset.label=r.name.slice(0,2).toUpperCase()};cover.append(im)
  title.textContent=r.name;b.title=r.name
  meta.textContent=r.viewers!=null?channelText({viewers:r.viewers})||'0 viewers':labels(r.name)[0]
  b.append(cover,title,meta)
  b.onclick=()=>{
   backState={tag:$('#tagFilter').value,sort:$('#sortDirectory').value,top:directory.scrollTop}
   window.browseCategory(r.name)
  }
  grid.append(b)
 }
 $('#resultCount').textContent=list.length+(list.length===1?' category':' categories')
 if(!list.length)grid.innerHTML='<p class=dim>No matches in these categories. Try a different filter or search.</p>'
 $('#nextResults').hidden=!gameCursor||(!query&&!!shelves[topic])
}
function openGames(restore=false){
 setView('categories');$('#discover').classList.add('current')
 if(!restore){query='';topic='';backState=null;games=[];original=[];gameCursor=''}
 directory.scrollTop=0
 directory.innerHTML='<div class="row dirHead"><div class=field>'+I('search')+'<input id=findWithin maxlength=80 placeholder="Search categories" aria-label="Search categories"></div><button id=reloadGrid class=square title="Refresh categories">'+I('refresh-cw')+'</button></div><div class="row byline"><small id=resultCount></small><small id=dirStatus role=status></small></div><div id=categoryGrid></div><button class=box id=nextResults hidden>Load more</button>'
 shell();selects(true)
 const input=$('#findWithin'),ticket=viewId
 input.value=query
 input.oninput=()=>{
  searchVersion++;clearTimeout(timeout);query=input.value.trim()
  if(!query&&original.length){games=original;gameCursor=originCursor;$('#nextResults').disabled=false;$('#dirStatus').textContent='';paintGames();return}
  timeout=setTimeout(()=>{if(ticket===viewId)fetchGames(ticket)},320)
 }
 warm();$('#reloadGrid').onclick=()=>{warm(true);fetchGames(ticket)}
 $('#nextResults').onclick=async()=>{await fetchGames(ticket,true);if(topic)fillTopic()}
 if(restore&&games.length){
  if(backState){
   options(games.flatMap(x=>labels(x.name)))
   $('#tagFilter').value=backState.tag
   $('#sortDirectory').value=backState.sort
  }
  paintGames()
  if(backState)directory.scrollTop=backState.top
  backState=null
 }else fetchGames(ticket)
}
window.refreshTopics=()=>warm(true);window.discoverCategories=openGames
})()

