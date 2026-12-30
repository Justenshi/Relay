;(function(){
const mark='<svg viewBox="0 0 28 20" width="21" height="16" aria-hidden="true" style="fill:#ff3547;stroke:none"><rect width="28" height="20" rx="6"/><path fill="white" d="M11 5v10l8-5z"/></svg>'
const tabBtn=button($('#sections'),'YouTube','play',()=>open(last,true))
tabBtn.className='';tabBtn.id='ytTab';tabBtn.innerHTML=mark+'<span>YouTube</span>'
$('#following').after(tabBtn)
let last=':home',ticket=0,premium=false
const titles=pref.ytTitles??={},history=pref.ytHistory??={},queue=pref.ytQueue??=[]
window.browseYT=term=>open(term);window.ytTitle=n=>titles[n]||'YouTube · '+n.slice(3)
window.ytResume=n=>history[n]||0
const isVideo=n=>/^yt:[a-zA-Z0-9_-]{11}$/.test(n)
function remember(n,title){
 if(!isVideo(n)||!title)return
 titles[n]=title.slice(0,180)
 const label=rooms.get(n)?.card.querySelector('.bar strong')
 if(label){const grip=label.querySelector('svg');const run=el("span","rollTitle");run.textContent=titles[n];label.replaceChildren(run);titleSizer.observe(label);if(grip)label.prepend(grip);sizeTitle(label);label.title=titles[n]}
}
window.ytRemember=remember
function track(){
 let dirty=false
 for(const [n,r] of rooms)if(isVideo(n)&&r.ready&&!r.ended){
 const t=Math.floor(r.player?.getCurrentTime?.()||0)
 if(t>0&&history[n]!==t){delete history[n];history[n]=t;dirty=true}
 }
 while(Object.keys(history).length>100)delete history[Object.keys(history)[0]]
 if(dirty)save()
}
setInterval(track,5000);addEventListener('pagehide',track)
window.ytEnded=n=>{
 delete history[n];if(!queue.length&&mode==='watch'&&rooms.has(n))window.showNextVideos?.(n)
 if(queue.length&&rooms.has(n)&&!paused){
 const next=queue.shift(),r=rooms.get(n)
 release(r);r.card.remove();rooms.delete(n);add(next);if(rooms.has(next))rooms.get(next).playRequested=true
 if(focus===n)focus=next;const successor=rooms.get(next);if(successor){successor.silent=r.silent;changeVolume(successor,r.volume*100)}
 layout();rooms.get(next)?.player?.play()
 }
 save();if(mode==='youtube'&&last===':queue')open(last)
}
function mixer(){
 modal('Room mixer','<div id=ytMixer></div>')
 const root=$('#ytMixer')
 for(const [n,r] of rooms){
 const row=el('label','ytMixRow'),name=el('span'),range=el('input'),read=el('output')
 name.textContent=isVideo(n)?ytTitle(n):n;range.type='range';range.value=Math.round(r.volume*100)
 read.textContent=range.value+'%'
 range.oninput=()=>{changeVolume(r,+range.value);read.textContent=range.value+'%'}
 row.append(name,range,read)
 const b=button(row,'Toggle sound',r.silent||muted?'volume-x':'volume-2',()=>{r.audio.click();mixer()})
 root.append(row)
 }
 if(!rooms.size)root.textContent='Add a stream or video to mix audio.'
}
const mixBtn=button($('#transport'),'Room mixer','sliders-horizontal',mixer)
mixBtn.id='mixRoom'
function syncVideos(){
 const videos=[...rooms.values()].filter(r=>isVideo(r.n)&&r.ready)
 if(videos.length<2)return toast('Start two YouTube videos first.')
 const t=(videos.find(r=>r.n===focus)||videos[0]).player.getCurrentTime()
 for(const r of videos){r.player.seekTo(t);r.player.play()}
 toast('Matched video timestamps')
}
window.ytViewChanged=which=>{
 tabBtn.classList.toggle('current',which==='youtube'||which==='shorts')
 q.placeholder=(which==='youtube'||which==='shorts')?'Search YouTube or paste a video link':'Search Twitch or paste a video link'
 if(which!=='youtube'){window.stopYtHover?.();ticket++;busy=false;if(q.value===last)q.value=''}
}
q.maxLength=1024
const original=$('form').onsubmit
$('form').onsubmit=e=>{
 const short=/^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/shorts\/([\w-]{11})(?:[?#]|$)/i.exec(q.value.trim());if(short){e.preventDefault();window.feedPanel('shorts',short[1]);return}
 const n=ytKey(q.value)
 if(n){e.preventDefault();submit(n);return}
 if(mode!=='youtube'&&mode!=='shorts')return original(e)
 e.preventDefault()
 const term=q.value.trim()
 if(term){clearMatches();open(term)}
 else q.focus()
}
let accountInfo={},asked=false,busy=false,more=false,scrollPos=0,items=[],seen=new Set(),retry=false
const details=pref.ytDetails??={}
const titleSizer=new ResizeObserver(entries=>{
 for(const {target} of entries)sizeTitle(target)
})
function sizeTitle(label){
 const run=label.querySelector('.rollTitle')
 if(!run)return
 const distance=Math.max(0,run.scrollWidth-run.clientWidth)
 run.style.setProperty('--shift',-distance+'px')
 run.style.setProperty('--duration',Math.max(9,4+distance/28)+'s')
 run.classList.toggle('long',distance>2)
}
const queried=new Set()
window.paintCreator=n=>{
 const bar=rooms.get(n)?.card.querySelector('.bar')
 if(!bar||!isVideo(n))return
 remember(n,ytTitle(n))
 const x=details[n]||{},face=picture(x.avatar,x.channel)
 face.classList.add('avatar');face.title=x.channel||'YouTube'
 bar.querySelector('.avatar').replaceWith(face)
 const lookup=()=>{if(!queried.has(n)){queried.add(n);bridge?.postMessage('comments:creator:'+n.slice(3))}}
 const img=face.querySelector('img')
 if(!img)lookup();else img.addEventListener('error',lookup)
 if(x.handle&&/^@[\w.%-]+$/.test(x.handle))window.resolvePhoto?.(face,x.handle)
}
bridge?.addEventListener('message',e=>{
 const x=e.data?.creator
 if(!x)return
 const n='yt:'+x.id
 if(!rooms.has(n)||!isVideo(n))return
 details[n]={...details[n],channel:x.channel||details[n]?.channel,avatar:x.avatar||details[n]?.avatar}
 remember(n,x.title);paintCreator(n);save()
})
for(const n of rooms.keys())paintCreator(n)
function picture(src,name){
 const avatar=el('span','ytFace')
 avatar.textContent=(name||'▶').trim().slice(0,1).toUpperCase()
 if(/^https:\/\/(?:[\w-]+\.)*(?:ggpht\.com|googleusercontent\.com|ytimg\.com)\//i.test(src)){
 const img=el('img');img.alt='';img.loading='eager';img.referrerPolicy='no-referrer'
 img.onload=()=>avatar.replaceChildren(img);avatar.append(img);img.src=src
 img.onerror=()=>img.remove()
 }
 return avatar
}
bridge?.addEventListener('message',e=>{if(e.data?.ytSession)window.ytSession(e.data.ytSession)})
function showAccount(){
 const a=$('#ytAccount');if(!a)return
 a.replaceChildren()
 if(accountInfo.signedIn)a.append(picture(accountInfo.avatar,accountInfo.name))
 else a.innerHTML=I('circle-user')
 a.append(accountInfo.signedIn?(accountInfo.name||'Connected'):'YouTube account')
 if(premium){let tag=el('small');tag.textContent='Premium';a.append(tag)}
 a.title=accountInfo.signedIn?'Manage your YouTube session':'Connect or check your YouTube session'
}
window.ytSession=info=>{
 accountInfo=info||{};premium=!!accountInfo.premium;showAccount()
 if(info?.returned&&mode==='youtube'){
 open(last);toast(info.signedIn?'YouTube connected · refreshing videos':'No signed-in YouTube session detected')
 }
}
window.browseVideo=open
function open(term,restore=false){
 if(!term.startsWith(':'))window.saveSearch?.('youtube',term)
 const reuse=restore&&term===last&&items.length&&!busy&&![':recent',':queue'].includes(term)
 window.stopYtHover?.();last=term;clearMatches();setView('youtube');ticket++
 if(!reuse){items=[];seen.clear();more=false;scrollPos=0}
 busy=false;retry=false
 q.value=term.startsWith(':')?'':term
 directory.innerHTML='<div class="ytPage"><div class="ytHead"><h2>'+mark+' YouTube</h2><button id="ytSync">'+I('refresh-cw')+' Sync videos</button><button id="ytAccount"></button></div><div class="ytNav"></div><p id="ytInfo" role="status"></p><div id="ytList"></div><button id="ytMore" hidden></button></div>'
 $('#ytSync').onclick=syncVideos
 $('#ytAccount').onclick=()=>{window.stopYtHover?.();bridge?.postMessage('ytAccount')}
 showAccount()
 if(!asked&&bridge){asked=true;bridge.postMessage('ytStatus')}
 for(const [k,name] of [[':home','Home'],[':subscriptions','Subscriptions'],[':live','Live'],[':shorts','Shorts'],[':channels','Channels'],[':playlists','Playlists'],[':recent','Continue watching'],[':queue','Queue · '+queue.length]]){
 let b=el('button');b.textContent=name;b.dataset.feed=k;b.classList.toggle('current',k===term);b.onclick=()=>k===":shorts"?window.feedPanel("shorts"):open(k);$('.ytNav').append(b)
 }
 button($('.ytNav'),'Refresh videos','refresh-cw',()=>open(term))
 $('#ytMore').onclick=()=>request(items.length>0)
 $('#ytInfo').textContent=term.startsWith(':')?'':'Results for “'+term+'”'
 if(reuse){items.forEach(renderCard);directory.scrollTop=scrollPos;footer();return}
 directory.scrollTop=0
 if(term===':queue'||term===':recent'){
 const list=term===':queue'?queue:Object.keys(history).reverse()
 items=list.map(n=>({...details[n],id:n.slice(3),title:ytTitle(n)}));items.forEach(renderCard)
 if(!items.length)$('#ytInfo').textContent=term===':queue'?'Use the list button on a video to queue it.':'Watch a video in your room to resume it here.'
 return
 }
 request(false)
}
function request(next){
 if(busy||mode!=='youtube')return
 busy=true;retry=false;footer()
 if(bridge)bridge.postMessage('ytSearch:'+JSON.stringify({id:++ticket,q:last,more:next}))
 else window.ytResults(ticket,[],'Open Relay Desktop for YouTube search.')
}
function footer(){
 const b=$('#ytMore')
 b.hidden=!busy&&!more&&!retry;b.disabled=busy
 b.textContent=busy?'Loading videos…':retry?'Try again':'Load more'
}
directory.addEventListener('scroll',()=>{
 if(mode!=='youtube')return
 scrollPos=directory.scrollTop
 if(scrollPos>0&&more&&!busy&&!retry&&scrollPos+directory.clientHeight>=directory.scrollHeight-240)request(true)
},{passive:true})
window.ytResults=(id,batch,error,paid,hasMore)=>{
 if(id!==ticket||mode!=='youtube')return
 busy=false;retry=!!error;more=!!hasMore
 if(paid){premium=true;showAccount()}
 for(const item of batch||[]){
 if(seen.has(item.id)||!renderCard(item))continue
 seen.add(item.id);items.push(item)
 }
 const status=$('#ytInfo')
 status.textContent=error||(!items.length?'No videos found. Try another search or check your YouTube account.':last.startsWith(':')?'':'Results for “'+last+'”')
 footer()
}
function renderCard(x){
 const n='yt:'+x.id,playlist=/^playlist:[\w-]+$/.test(x.id),creator=/^channel:@[^/?#]+$/.test(x.id)
 if(!isVideo(n)&&!playlist&&!creator)return false
 if(creator){
  const card=el('button','ytCard creatorCard'),meta=el('span'),name=el('strong'),handle=el('small')
  name.textContent=x.title
  handle.textContent=x.channel||x.id.slice(8)
  meta.append(name,handle)
  if(x.count){const count=el('small');count.textContent=x.count;meta.append(count)}
  card.title='Browse '+x.title+' · '+handle.textContent
  const face=picture(x.avatar,x.title);card.append(face,meta);window.resolvePhoto?.(face,x.id.slice(8),x.title)
  card.insertAdjacentHTML('beforeend',I('chevron-right'))
  card.onclick=()=>open(':'+x.id)
  $('#ytList').append(card)
  return true
 }
 if(last===':home'&&isVideo(n)&&!x.short){
   let shelf=x.live?'Live now':history[n]?'Continue watching':/minute|hour|today|timme|timmar|minut|idag/i.test(x.published||x.meta||x.time||'')?'New':'Recommended'
   let root=$('#ytList'),row=[...root.children].find(y=>y.dataset.shelf===shelf)
   if(!row){row=el('div','shelf');row.dataset.shelf=shelf;const h=el('h3');h.textContent=shelf;row.append(h);root.append(row)}
 }
 const card=el('div','ytCard'),thumb=el('button','ytThumb'),img=el('img'),info=el('div','ytCaption'),meta=el('div'),title=el('strong'),channel=el('small')
 img.loading='lazy';img.alt=''
 if(isVideo(n))img.src='https://i.ytimg.com/vi/'+x.id+'/mqdefault.jpg'
 else if(/^https:\/\/[\w.-]+\.(?:ytimg|ggpht|googleusercontent)\.com\//.test(x.thumbnail||x.avatar))img.src=x.thumbnail||x.avatar
 thumb.append(img);thumb.insertAdjacentHTML('beforeend',I('play'))
 if(x.live)thumb.classList.add('isLive')
 const duration=x.live?"LIVE":last===':recent'?'Resume '+Math.floor(history[n]/60)+':'+String(history[n]%60).padStart(2,'0'):x.duration
 if(duration){let badge=el('span','ytDuration');badge.textContent=duration;thumb.append(badge)}
 title.textContent=x.title;title.title=x.title;channel.textContent=x.channel||'';channel.title=channel.textContent
 meta.append(title,channel);info.append(picture(x.avatar,x.channel||x.title),meta)
 card.append(thumb,info)
 const shelf=x.live?'Live now':history[n]?'Continue watching':/minute|hour|today|timme|timmar|minut|idag/i.test(x.published||x.meta||x.time||'')?'New':'Recommended'
 const target=last===':home'&&isVideo(n)&&!x.short?[...$('#ytList').children].find(y=>y.dataset.shelf===shelf):null
 ;(target||$('#ytList')).append(card)
 if(isVideo(n)&&!x.short){window.relayVideos??=new Map;if(relayVideos.size>=400)for(const id of relayVideos.keys()){if(!rooms.has(id)){relayVideos.delete(id);break}}window.relayVideos.set(n,x)}
 if(playlist){
 thumb.title='Browse playlist';thumb.onclick=()=>open(':'+x.id)

 return true
 }
 if(x.short){thumb.onclick=()=>window.feedPanel('shorts',x.id);thumb.title='Open in Shorts';return true}
 const keep=()=>{remember(n,x.title);details[n]={live:!!x.live,channel:x.channel,avatar:x.avatar,duration:x.duration,handle:x.handle};paintCreator(n)};if(/^channel:@[^/?#]+$/.test(x.handle||'')){channel.classList.add('creatorLink');channel.tabIndex=0;channel.onclick=()=>open(':'+x.handle);channel.onkeydown=e=>{if(e.key==='Enter')channel.click()}}
 thumb.title='Play here · '+x.title
 thumb.setAttribute('aria-label',thumb.title)
 window.ytHover(thumb,n)
 button(info,rooms.has(n)?'Show in watch room':'Add to watch room',rooms.has(n)?'check':'plus',()=>{
 keep();if(queue.includes(n))queue.splice(queue.indexOf(n),1)
 scrollPos=directory.scrollTop
 window.stopYtHover?.();submit(n);save()
 })
 if(!rooms.has(n)){
 const toggle=button(info,'Add to queue','list-video',()=>{
 keep();if(queue.includes(n))queue.splice(queue.indexOf(n),1);else queue.push(n)
 save();if(last===':queue')return open(last)
 $('.ytNav [data-feed=":queue"]').textContent='Queue · '+queue.length;label()
 })
 function label(){const queued=queue.includes(n);toggle.innerHTML=I(queued?'x':'list-video');toggle.title=queued?'Remove from queue':'Add to queue';toggle.setAttribute('aria-label',toggle.title)}
 label()
 }
 return true
}
q.placeholder='Search Twitch or paste a video link'
for(const n of rooms.keys())if(isVideo(n))remember(n,ytTitle(n))
})()
