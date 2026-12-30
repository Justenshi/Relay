function setView(which){
 if(which!=='watch'&&chat.classList.contains('suggesting'))window.dismissNext?.();window.stopLivePeek?.();window.leaveFeed?.();window.routeMotion?.(mode,which);mode=which;document.body.dataset.platform=(which==='youtube'||which==='shorts')?'youtube':which==='tiktok'?'tiktok':'twitch';mix();viewId++;window.ytViewChanged?.(which)
 for(let id of ['watch','discover','following'])$('#'+id).classList.toggle('current',which===id||which==='saved'&&id==='following'||which==='results'&&id==='discover')
 directory.hidden=which==='watch'
 wall.inert=which!=='watch'
 document.body.classList.toggle('browsing',which!=='watch')
 if(which==='watch')directory.replaceChildren()
}
window.backToRoom=()=>setView('watch')
function paintGrid(){
 let grid=$('#streamsGrid')
 if(!grid)return
 grid.replaceChildren()
 let needle=$('#findWithin').value.trim().toLowerCase()
 let list=rows.filter(r=>[r.n,r.name,r.game,r.title].join(' ').toLowerCase().includes(needle))
 if($('#autoOnly')?.classList.contains('chosen'))list=list.filter(window.autoLiveFilter())
 list=window.filteredDirectory?.(list)||list
 for(let r of list){
  let b=el('button','channelTile');b.title=(rooms.has(r.n)?'Show ':'Add ')+r.n
  if(r.live){
   let cover=el('div','poster');cover.append(imageFor(r,true));window.livePeek?.(cover,r.n)
   cover.insertAdjacentHTML('beforeend','<b>Live</b>'+(r.viewers?'<span>'+esc(channelText({viewers:r.viewers}))+'</span>':''))
   b.append(cover)
  }
  let info=el('div','row channelInfo')
  info.append(window.profileBadge(r))
  let texts=el('div','fill')
  texts.innerHTML='<strong>'+esc(r.name||r.n)+'</strong><small>'+esc(r.game||r.title||(r.live?'Live now':r.live===false?'Offline':'Status unavailable'))+'</small>'
  info.append(texts);info.insertAdjacentHTML('beforeend',I(rooms.has(r.n)?'check':'plus'));b.append(info)
  b.dataset.login=r.n;b.onclick=()=>window.addFromBrowser(r.n,b);let tile=el('div','tileWrap');tile.append(b);let star=button(tile,'Save','star',()=>starChannel(r.n,star));setStar(r.n,star);window.autoLiveButton(tile,r);grid.append(tile)
 }
 $('#resultCount').textContent=list.length+' '+(list.length===1?'channel':'channels')
 if(mode==='saved'&&!pref.savedChannels.length){grid.innerHTML='<div class=join>'+I('star')+'<h2>Save your favorite channels</h2><p>Star channels in Discover to see them here. '+(account?'Your Twitch follows are in the All tab.':'Connect Twitch to import your full Following list.')+'</p><button id=goLive class=mint>Explore live channels</button></div>';$('#goLive').onclick=()=>browse('discover')}
 else if(!list.length)grid.innerHTML='<p class=dim>No matching channels here.</p>'
 $('#nextResults').hidden=!pageAfter
}
async function loadView(ticket,append=false){
 let status=$('#dirStatus')
 if(!status)return
 status.classList.remove('loaded');status.textContent='Loading channels…'
 $('#nextResults').disabled=true
 let list=[],cursor=''
 try{
 const targeted=mode==='discover'&&window.topicLivePage(append?pageAfter:'')
 if(targeted){const result=await targeted;list=result.list;cursor=result.next}
 else if(mode==='saved'){list=await savedList()}
 else if(mode==='following'&&!account){list=await importedRows();if(followLive)list=list.filter(x=>x.live)}
 else if(mode==='results'){
  let r=await matches(term,append?pageAfter:'');list=r.list;cursor=r.next
 }else if(mode==='discover'&&!account){let response=await publicLive(append?Number(pageAfter):1);list=response.list;cursor=response.next}
 else{
  let op=mode==='discover'?'live':'online'
  let r=await api(op,'',append?pageAfter:'')
  if(r.error)throw Error(r.error)
  list=r.data.map(fromHelix);cursor=r.pagination?.cursor||''
  if(ticket!==viewId)return
  if(mode==='following'&&!followLive){
   while(cursor&&ticket===viewId){
    let more=await api('online','',cursor)
    if(more.error)throw Error(more.error)
    list.push(...more.data.map(fromHelix));cursor=more.pagination?.cursor||''
   }
   do{
    let all=await api('following','',cursor)
    if(ticket!==viewId)return
    if(all.error)throw Error(all.error)
    list.push(...all.data.map(fromHelix));cursor=all.pagination?.cursor||''
   }while(cursor)
  }
 }
 if(ticket!==viewId)return
 if(account&&mode==='following'){if(!followLive)followingSet.clear();for(let x of list)followingSet.add(x.n);markFollowed()}
 rows=normalize(append?rows.concat(list):list);pageAfter=cursor
 if(mode==='following'&&account)status.classList.add('loaded')
 status.textContent=mode==='saved'?'Saved on this PC · Status from IVR':account?'Twitch · '+account:mode==='following'?'Imported list · Live status via IVR · Update from the account menu':mode==='discover'?'TwitchTracker and IVR · Public live listings may lag':'Twitchmetrics and IVR · Public results may be incomplete'
 paintGrid()
 }catch(e){if(ticket===viewId)status.textContent=e.message}
 finally{if(ticket===viewId)$('#nextResults').disabled=false}
}
function browse(which,s=''){
 setView(which);term=s.toLowerCase().replace(/^@/,'');rows=[];pageAfter=''
 if(which==='watch')return
 directory.scrollTop=0
 let follows=which==='following'||which==='saved'
 if(follows&&!hasFollows())mode='saved'
 directory.innerHTML='<div class="row dirHead"><h2>'+(follows?'Following':which==='discover'?'Live now':'Results for “'+esc(s)+'”')+'</h2><small id=resultCount></small><div class=fill></div>'+(follows?'<div class=tabs><button id=savedTab>Saved</button>'+(hasFollows()?'<button id=online>Live now</button><button id=every>All</button>':'<button id=connect>Connect Twitch</button>')+'</div>':'')+'<div class=field>'+I('search')+'<input id=findWithin placeholder="Filter channels or games" aria-label="Filter results"></div><button id=reloadGrid class=square title="Refresh channels">'+I('refresh-cw')+'</button></div><div class="row byline"><small id=dirStatus role=status></small></div><div id=streamsGrid></div><button class=box id=nextResults hidden>Load more</button>'
 if(follows){
  $('#savedTab').onclick=()=>browse('saved')
  $('#savedTab').classList.toggle('chosen',mode==='saved')
  if(!hasFollows())$('#connect').onclick=connect
  else{
  if(mode!=='saved')$(followLive?'#online':'#every').classList.add('chosen')
  $('#online').onclick=()=>{followLive=true;browse('following')}
  $('#every').onclick=()=>{followLive=false;browse('following')}
  }
 }
 $('#findWithin').oninput=paintGrid
 window.addDiscoveryControls?.(which)
 window.compactFilters?.(which)
 $('#reloadGrid').onclick=()=>{if(which==='discover')window.refreshTopics();lookup.clear();importedCache=null;browse(which,s)}
 $('#nextResults').onclick=()=>loadView(viewId,true)
 loadView(viewId)
}
$('#watch').onclick=window.backToRoom
$('#discover').onclick=()=>window.discoverCategories()
$('#following').onclick=()=>browse('following')
for(let id of ['back','forward','overview','grid'])$('#'+id).addEventListener('click',window.backToRoom)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&mode!=='watch'&&e.target.tagName!=='INPUT')window.backToRoom()})
async function checkAccount(){
 let r=await api('status')

 if(r.error&&bridge&&!r.expired){clearTimeout(checkAccount.retry);checkAccount.retry=setTimeout(checkAccount,120000)}
 if(r.login!==undefined&&r.login!==account){identity(r.login);if(mode==='following'||mode==='saved')browse('following')}
}
checkAccount();setInterval(checkAccount,55*60*1000)
setInterval(()=>{if(!document.hidden&&mode==='following'&&hasFollows()&&followLive&&!pageAfter&&!$('#findWithin')?.value)loadView(viewId)},90000)


