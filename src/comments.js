;(function(){
const tabs=el('div','discussionTabs'),pane=el('div','videoDiscussion')
tabs.innerHTML='<button>Twitch chat</button><button>YouTube comments</button>'
$('#fold').before(tabs);chat.append(pane)
pane.innerHTML='<div class="commentHead"><select aria-label="Video comments"></select><button class=square title="Refresh comments">'+I('refresh-cw')+'</button></div><input placeholder="Find in loaded comments" aria-label="Find in loaded comments"><div class="commentList"></div><small role=status></small><button class="moreComments">Load more comments</button>'
const [twTab,ytTab]=tabs.children,[refresh,more]=pane.querySelectorAll('button'),pick=pane.querySelector('select'),filter=pane.querySelector('input'),list=pane.querySelector('.commentList'),note=pane.querySelector('small')
let offset=0;const replyCards=new Map(),votes=new Map();let current='',reading=false,request=0,loaded='',busy=false,seen=new Set(),timeout
const live=()=>pref.ytDetails?.[current]?.live
const active=()=>!chat.classList.contains('suggesting')&&reading&&!chat.hidden&&rooms.has(current)
const choices=el('div','videoChoices'),foldVideo=el('button','videoFold'),stage=el('div','liveStage')
foldVideo.onclick=()=>{choices.hidden=!choices.hidden;foldVideo.setAttribute('aria-expanded',String(!choices.hidden))}
pick.hidden=true;pick.before(foldVideo);pane.querySelector('.commentHead').after(choices);pane.append(stage)
let roster=''
function close(){
 if(!loaded)return
 clearTimeout(timeout);request++;loaded='';busy=false;bridge?.postMessage('comments:close')
}
function fetchPage(reset){
 if(!active()||busy&&!reset)return
 if(reset){offset=0;replyCards.clear();votes.clear();seen.clear();list.replaceChildren();list.scrollTop=0;filter.value=''}
 loaded=current;busy=true;more.hidden=true;note.textContent='Loading comments…'
 clearTimeout(timeout)
 const id=++request
 bridge?.postMessage('comments:'+current.slice(3)+':'+id+':'+offset)
 timeout=setTimeout(()=>{if(request===id){busy=false;note.textContent='Comments unavailable. Try Refresh.'}},18000)
}
function render(row){
 const card=el('div','commentEntry'),header=el('div','commentAuthor'),name=el('strong'),when=el('small'),text=el('p')
 name.textContent=row.author;when.textContent=row.when||''
 const fallback=el('span','initial');fallback.textContent=(row.author||'').replace(/^@/,'')[0]||'•'
 if(/^https:\/\/[\w.-]+\.(ggpht|googleusercontent)\.com\//.test(row.image)){
 const pic=el('img');pic.alt='';pic.referrerPolicy='no-referrer';header.append(fallback);pic.onload=()=>fallback.replaceWith(pic);pic.src=row.image
 }
 if(!header.children.length)header.append(fallback)
 name.title=row.author;header.append(name,when)
 for(const chunk of row.text.split(/(\b(?:\d{1,2}:)?\d{1,3}:[0-5]\d\b)/)){
 if(!/^\d+:(?:\d+:)?\d\d$/.test(chunk)){text.append(chunk);continue}
 const jump=el('button');jump.textContent=chunk;jump.title='Jump to '+chunk
 jump.onclick=()=>{const r=rooms.get(current);if(!r?.ready)return toast('Start the video first');r.player.seekTo(chunk.split(':').reduce((a,v)=>a*60+Number(v),0));r.player.play()}
 text.append(jump)
 }
 card.append(header,text)
 const actions=el('div','voteRow')
 card.append(actions)
 const count=el('span')
 const up=button(actions,'Like comment','thumbs-up',()=>vote('like'))
 up.append(count)
 const down=button(actions,'Dislike comment','thumbs-down',()=>vote('dislike'))
 let timer
 function paint(state){
  clearTimeout(timer);up.disabled=down.disabled=false
  if(!state)return toast('Check your YouTube sign-in and refresh comments.')
  count.textContent=state.likes||''
  up.setAttribute('aria-pressed',String(!!state.up));down.setAttribute('aria-pressed',String(!!state.down))
 }
 paint(row)
 votes.set(row.id,paint)
 function vote(kind){
  if(!/^[a-zA-Z0-9_-]{1,160}$/.test(row.id))return toast('Voting unavailable for this comment.')
  up.disabled=down.disabled=true
  bridge?.postMessage('comments:vote:'+current.slice(3)+':'+row.id+':'+kind+':'+request)
  timer=setTimeout(()=>{if(card.isConnected)paint(null)},6000)
 }
 if(row.reply||row.replies?.length){
 const b=el('button','threadReplies'),box=el('div','threadBody')
 b.textContent=row.reply||'Show replies';actions.append(b);card.append(box)
 b.onclick=()=>{
 if(box.children.length){box.hidden=!box.hidden;return}
 b.disabled=true;b.textContent='Loading replies…'
 bridge?.postMessage('comments:replies:'+current.slice(3)+':'+row.index+':'+request)
 setTimeout(()=>{if(b.disabled){b.disabled=false;b.textContent='Retry replies'}},5500)
 }
 replyCards.set(row.index,rows=>{
 b.disabled=false;b.textContent=rows.length?'Replies · '+rows.length:'Retry replies'
 for(const reply of rows){const p=el('p');p.textContent=(reply.author||'')+' '+reply.text;box.append(p)}
 })
}
list.append(card)
}
filter.oninput=()=>{const s=filter.value.trim().toLowerCase();for(const c of list.children)c.hidden=!c.textContent.toLowerCase().includes(s)}
bridge?.addEventListener('message',e=>{
 const d=e.data;if(d?.voteId&&d.video===current.slice(3)&&active()){votes.get(d.voteId)?.(d.state);return}if(!d||d.request!==String(request)||!active())return
 if('replyData' in d){replyCards.get(d.index)?.(d.replyData?.rows?.[0]?.replies||[]);return}
 if(!("comments" in d))return
 clearTimeout(timeout);busy=false
 offset=d.comments?.next??(offset+(d.comments?.rows?.length||0))
 const before=seen.size
 for(const row of d.comments?.rows||[])if(!seen.has(row.id)){seen.add(row.id);render(row)}
 filter.oninput()
 note.textContent=d.comments?.notice||(seen.size?seen.size+' comments loaded':'Comments unavailable for this video.')
 more.hidden=!seen.size||seen.size===before&&!d.comments?.more
})
window.syncComments=()=>{
 const videos=[...rooms.keys()].filter(n=>n.startsWith('yt:'))
 tabs.hidden=!videos.length
 if(!videos.includes(current))current=videos[0]||''
 if(!current)reading=false
 chat.classList.toggle('readingYT',reading)
 twTab.setAttribute('aria-pressed',String(!reading));ytTab.setAttribute('aria-pressed',String(reading))
 ytTab.textContent='YouTube';twTab.textContent='Twitch'
 const visible=active()
 window.livePanel?.(visible&&live()?current:'',stage)
 if(!visible){close();return}
 pane.classList.toggle('isStream',!!live())
 const names=videos
 foldVideo.innerHTML='Channels ('+names.length+') '+I('chevron-down')
 const stamp=JSON.stringify([current,names.map(n=>[n,ytTitle(n),pref.ytDetails?.[n]?.avatar])])
 if(stamp!==roster){
  roster=stamp;choices.replaceChildren()
  for(const n of names){
   const b=el('button',n===current?'on':''),label=el('span')
   label.textContent=ytTitle(n);label.title=label.textContent
   b.append(rooms.get(n).card.querySelector('.avatar').cloneNode(true),label)
   if(n===current)b.insertAdjacentHTML('beforeend',I('check'))
   b.onclick=()=>showVideoComments(n);choices.append(b)
  }
 }
 if(live()){close();return}
 pick.title=ytTitle(current);pick.replaceChildren(...videos.map(n=>new Option(ytTitle(n),n,false,n===current)))
 if(current!==loaded)fetchPage(true)
}
window.showVideoComments=async n=>{
 if(!n?.startsWith('yt:')||!rooms.has(n))return
 current=n;reading=true
 if(chat.hidden)await panel('chat')
 syncComments();window.updateChatView?.()
}
window.showStreamChat=()=>{reading=false;syncComments();window.updateChatView?.()}
twTab.onclick=window.showStreamChat
const choose=prefix=>showVideoComments([focus,current,...rooms.keys()].find(n=>rooms.has(n)&&n.startsWith(prefix)))
ytTab.onclick=()=>choose('yt:')
pick.onchange=()=>showVideoComments(pick.value)
refresh.onclick=()=>live()?window.livePanel(current,stage,true):fetchPage(true);more.onclick=()=>fetchPage(false)
syncComments()
})()
