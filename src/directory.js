pref.savedChannels??=[]
function saved(n){return pref.savedChannels.includes(n)}
function starChannel(n,b){
 if(saved(n))pref.savedChannels=pref.savedChannels.filter(x=>x!==n)
 else pref.savedChannels.push(n)
 save()
 if(mode==='saved'){rows=rows.filter(r=>saved(r.n));paintGrid()}
 else if(b)setStar(n,b)
 window.favoriteChanged?.(n);toast(saved(n)?'Saved @'+n:'Removed @'+n+' from Saved')
}
function setStar(n,b){
 b.title=(saved(n)?'Unsave @':'Save @')+n
 b.setAttribute('aria-label',b.title)
 b.classList.toggle('saved',saved(n));b.setAttribute('aria-pressed',String(saved(n)))
}
async function profiles(names){
 let out=[]
 for(let i=0;i<names.length;i+=10){
  let chunk=names.slice(i,i+10)
  let a=JSON.parse(await get('/profiles/'+chunk.join(',')))
  if(!Array.isArray(a))throw Error('Channel lookup unavailable.')
  out.push(...a.map(v=>({n:parse(v.login),name:v.displayName,pic:v.logo,live:!!v.stream,title:v.stream?.title,game:v.stream?.game?.displayName,viewers:v.stream?.viewersCount})))
 }
 return normalize(out)
}
async function savedList(){
 let existing=pref.savedChannels.map(n=>({n}))
 try{
 let updates=await profiles(pref.savedChannels)
 return normalize([...updates,...existing]).sort((a,b)=>Number(!!b.live)-Number(!!a.live))
 }catch{return existing}
}
function saveInRoom(n){
 let known=account?followingSet.has(n):localFollows().includes(n)
 let line=known?(account?'Following as '+esc(account):'In imported follows'):account?(followsChecked?'Outside your following list':'Checking Twitch follows…'):'Connect Twitch to check follows'
 modal(n,'<p class=followNote id=followStatus>'+(known?I('heart'):'')+line+'</p><p>Use the full channel here in Relay for Twitch account actions. Embedded video can show a separate Follow prompt.</p>'+link(tw+n,'Open full Twitch channel')+'<button class=box id=pinChannel>'+I('star')+(saved(n)?'Remove from Saved':'Save channel')+'</button>'+link(tw+'popout/'+n+'/chat?popout=','Open Twitch chat'))
 const note=$('#followStatus')
 if(account)syncFollowNames().then(()=>{if(note.isConnected&&account&&followsChecked)note.innerHTML=followingSet.has(n)?I('heart')+' Following as '+esc(account):'Outside your following list'})
 $('#pinChannel').onclick=()=>{starChannel(n);dialog.close()}
}

const directory=$('#directory'),suggest=$('#suggest'),bridge=window.chrome?.webview
const tasks=new Map(),lookup=new Map()
let account='',requestId=0,mode='watch',viewId=0,searchId=0,delay,choice=-1,rows=[],publicRows=[],pageAfter='',term='',followLive=true
bridge?.addEventListener('message',e=>{
 let item=tasks.get(e.data?.relayId)
 if(item){tasks.delete(e.data.relayId);item(e.data.result)}
})
async function api(op,value='',cursor=''){
 if(!bridge)return {login:null,error:'Open Relay Desktop to connect Twitch.'}
 let id=String(++requestId)
 let result=await new Promise(resolve=>{
  let timeout=setTimeout(()=>{tasks.delete(id);resolve({error:'Twitch timed out. Try again.'})},25000)
  tasks.set(id,r=>{clearTimeout(timeout);resolve(r)})
  bridge.postMessage(JSON.stringify({id,op,value,cursor}))
 })
 if(result.expired)identity('')
 return result
}
function identity(name){
 account=name||'';lookup.clear();resetFollowing()


}
function authorizeApi(){
 if(account){
  modal(account,'<p>Relay syncs your follows. Chat uses your Twitch web session on this PC. If prompted, sign in once below and choose Back to Relay.</p>'+link(tw+'settings/connections','Manage Twitch permissions')+link(tw+'login','Sign in to Twitch for chat and channels')+'<button class=box id=forget>Disconnect from Relay</button>')
  $('#forget').onclick=async()=>{let r=await api('disconnect');if(!r.error){identity('');dialog.close();browse('following')}}
  return
 }
 modal('Connect Twitch','<p>Allow Relay Multiview Desktop to read the channels you follow. You’ll stay connected on this Windows account until Twitch requires another sign-in or you disconnect.</p><div id=authBox><button class=mint id=begin>Get a sign-in code</button></div><p id=authStatus role=status></p>')
 let status=$('#authStatus'),container=$('#authBox')
 $('#begin').onclick=async e=>{
  let button=e.target
  button.disabled=true;status.textContent='Requesting a sign-in code…'
  let r=await api('begin')
  if(r.error){button.disabled=false;status.textContent='Could not reach Twitch. Try again.';return}
  if(!dialog.open||!status.isConnected)return

  container.innerHTML='<h1>'+esc(r.code)+'</h1>'+link('https://www.twitch.tv/activate?public=true&device-code='+encodeURIComponent(r.code),'Authorize on Twitch')
  status.textContent='Approve read-only access on Twitch. Relay will return to Following automatically.'
  while(dialog.open&&status.isConnected){
   await new Promise(resolve=>setTimeout(resolve,r.interval*1000+300))
   if(!dialog.open||!status.isConnected)return
   let state=await api('poll')
   if(state.waiting)continue
   if(state.error){status.textContent=state.error;return}
   identity(state.login)
   if(status.isConnected&&dialog.open){dialog.close();browse('following')}
   return
  }
 }
}

const safePic=url=>/^https:\/\/(static-cdn\.jtvnw\.net|[a-z0-9.-]+\.ttvnw\.net)\//.test(url)?url:''
function imageFor(r,thumb=false){
 let im=el('img',thumb?'cover':'face')
 im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer'
 let url=thumb?'https://static-cdn.jtvnw.net/previews-ttv/live_user_'+r.n+'-640x360.jpg':safePic(r.pic)
 if(url)im.src=url;else im.classList.add('blank')
 im.onerror=()=>{im.removeAttribute('src');im.classList.add('blank')}
 return im
}
function fromHelix(a){
 return {channelId:a.broadcaster_id||a.user_id,broadcast:a.user_login?(a.id||a.started_at):null,n:parse(a.broadcaster_login||a.user_login||a.login||''),name:a.broadcaster_name||a.user_name||a.display_name,game:a.game_name,tags:a.tags||[],language:a.language,title:a.title,pic:a.profile_image_url||(a.broadcaster_login?a.thumbnail_url:''),live:a.is_live??!!a.viewer_count,viewers:a.viewer_count}
}
function normalize(arr){let byName=new Map();for(let x of arr)if(x.n&&!byName.has(x.n))byName.set(x.n,x);return [...byName.values()]}
async function publicLive(page=1){
 let t=el('template');t.innerHTML=await get(page===1?'/directory':'/directory/'+page)
 let list=[...t.content.querySelectorAll('tbody tr')].map(tr=>{
 let a=tr.querySelector('a[href]'),v=tr.querySelector('.viewers-value')
 return {n:parse(a?.getAttribute('href')?.slice(1)||''),pic:a?.querySelector('img')?.getAttribute('src'),name:tr.querySelector('td:nth-child(3) a')?.textContent.trim(),game:tr.querySelector('.meta')?.textContent.trim(),viewers:Number(v?.textContent),live:!!v}
 }).filter(r=>r.live&&r.n)
 if(!list.length)throw Error('Live directory unavailable. Try refresh or connect Twitch.')
 let results=normalize(list)
 try{let latest=await profiles(results.map(r=>r.n));if(latest.length)results=latest.filter(r=>r.live).sort((a,b)=>b.viewers-a.viewers)}catch{}
 publicRows=normalize([...results,...publicRows]).slice(0,200)
 return {list:results,next:t.content.querySelector('a[rel=next]')?String(page+1):''}
}
async function publicSearch(key){
 let hits=[],exact=parse(key)
 if(exact&&key.length>=2){
 try{
 let t=el('template');t.innerHTML=await get('/matches/'+exact)
 for(let a of t.content.querySelectorAll('a[href^="/c/"]')){
 let match=a.getAttribute('href').match(/^\/c\/\d+-([a-z0-9_]+)$/i)
 if(match&&a.querySelector('img'))hits.push({n:parse(match[1]),pic:a.querySelector('img').getAttribute('src')})
 }
 }catch{}
 }
 hits=normalize([...hits,...publicRows.filter(r=>r.n.includes(key))]).slice(0,12)
 let names=[...new Set([exact,...hits.map(r=>r.n)].filter(Boolean))]
 if(!names.length)return hits
 try{
 let profiles=JSON.parse(await get('/profiles/'+names.join(',')))
 if(Array.isArray(profiles))hits=normalize([...profiles.map(a=>({n:parse(a.login),name:a.displayName,pic:a.logo,live:!!a.stream,game:a.stream?.game?.displayName,viewers:a.stream?.viewersCount})),...hits])
 }catch{}
 return hits.sort((a,b)=>Number(b.n===exact)-Number(a.n===exact)||Number(!!b.live)-Number(!!a.live))
}
async function matches(key,cursor=''){
 let cached=lookup.get(key)
 if(!cursor&&cached&&Date.now()-cached.time<60000)return cached
 let list,next=''
 if(account){
  let r=await api('search',key,cursor)
  if(r.error)throw Error(r.error)
  list=normalize(r.data.map(fromHelix));next=r.pagination?.cursor||''
 }else list=await publicSearch(key)
 let result={list,next,time:Date.now()}
 if(!cursor){if(lookup.size>40)lookup.clear();lookup.set(key,result)}
 return result
}
function clearMatches(){
 clearTimeout(delay);searchId++;choice=-1;suggest.replaceChildren();q.setAttribute('aria-expanded','false')
}
function addLine(label,icon,fn){
 let b=button(suggest,label,icon,fn);b.type='button';b.className='match';b.append(label);return b
}
function channelText(r){
 let viewers=r.viewers?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(r.viewers)+' viewers':''
 return [r.live?'Live':r.live===false?'Offline':'',r.game,viewers].filter(Boolean).join(' · ')
}
function showMatches(s,list,loading=false){
 suggest.replaceChildren();choice=-1;q.setAttribute('aria-expanded','true')
 let n=parse(s),found=list.some(r=>r.n===n)
 for(let r of list.slice(0,6)){
  let b=addLine(r.name||r.n,rooms.has(r.n)?'check':'plus',()=>submit(r.n))
  b.innerHTML='<span class=fill>'+esc(r.name||r.n)+'<small>'+esc(channelText(r)||"Channel")+'</small></span>'+I(rooms.has(r.n)?'check':'plus')
  b.prepend(imageFor(r));if(r.live)b.classList.add('streaming')
 }
 if(n&&!found)addLine('Open @'+n,'plus',()=>submit(n))
 if(loading){let tip=el('small');tip.textContent='Searching channels…';suggest.append(tip)}
 else if(!list.length&&!n){let tip=el('small');tip.textContent='No matches. Try a Twitch login or channel link.';suggest.append(tip)}
 if(!s.includes('/')&&s.length>=2)addLine('Browse results for “'+s+'”','search',()=>{q.value='';clearMatches();q.blur();browse('results',s)})
}
function search(){if(mode==='youtube'||ytKey(q.value)){clearMatches();return}
 clearMatches()
 let s=q.value.trim().slice(0,65),ticket=searchId
 if(!s)return
 let key=s.toLowerCase().replace(/^@/,'')
 let go=!s.includes('/')&&key.length>=2
 let local=normalize([...rooms.keys()].filter(n=>n.includes(key)).map(n=>({n})).concat(publicRows.filter(r=>r.n.includes(key))))
 showMatches(s,local,go)
 if(!go)return
 delay=setTimeout(async()=>{
  let found
  try{found=(await matches(key)).list}catch{found=[]}
  if(ticket===searchId)showMatches(s,normalize([...found,...local]))
 },330)
}
q.maxLength=160;q.oninput=search;q.onfocus=search
q.onkeydown=e=>{
 let bs=[...suggest.querySelectorAll('button')]
 if(e.key==='Escape'){clearMatches();q.blur();return}
 if(!bs.length||!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault();choice=(choice+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length
 bs.forEach((b,i)=>b.classList.toggle('picked',i===choice));bs[choice].scrollIntoView({block:'nearest'})
}
function chooseResult(){
 let current=suggest.querySelector('.picked')
 if(current)return current.click()
 if(parse(q.value))return submit(parse(q.value))
 let s=q.value.trim()
 if(s.length>1){clearMatches();q.value='';q.blur();browse('results',s)}
 else toast('Enter a Twitch name or paste a channel link.')
}



