;(function(){
if(!bridge)return
window.useSocialChat=true
let returnPlayer
window.sessionPaused=p=>!!p&&p===returnPlayer
function session(n){
 const current=rooms.get(n)
 if(current?.ready&&!current.player.isPaused()){
  returnPlayer=current.player
  returnPlayer.pause()
 }
 dialog.close()
 bridge.postMessage('session:'+n)
}
const sessionButton=button($('#chatTitle'),'Twitch session · sign in for chat','circle-user',()=>session('login'))
$('#pop').before(sessionButton)
document.addEventListener('click',e=>{
 const a=e.target.closest('dialog a')
 if(!a)return
 if(a.closest('#authBox')&&a.href.startsWith(tw+'activate?')){
  const code=new URL(a.href).searchParams.get('device-code')
  if(/^[a-z0-9-]{4,24}$/i.test(code)){
   e.preventDefault();bridge.postMessage('activate-relay:'+code)
  }
 }
 else if(a.href===tw+'login'){e.preventDefault();session('login')}
 else if(a.textContent.trim()==='Open full Twitch channel'){
  const n=parse(a.href)
  if(n){e.preventDefault();session(n)}
 }
},true)
window.addEventListener('relayidentity',()=>{if(account)bridge.postMessage('activation-complete')})
let last='',raf
function position(){
 raf=0
 const b=frame.getBoundingClientRect()
 const closed=chat.classList.contains('suggesting')||chat.classList.contains('readingYT')||chat.hidden||!selected||window.socialError||(pref.sleep&&document.hidden)
 let msg=closed&&!chat.classList.contains('readingYT')?'social-close':'social-hide'
 if(!closed&&!dialog.open&&!document.fullscreenElement?.matches('article,iframe')&&b.width>110&&b.height>80&&b.right<=innerWidth+1&&b.x>=0&&b.bottom<=innerHeight+1&&!wall.classList.contains('manipulating')&&!wall.classList.contains('sorting')&&!moving){
  const left=b.x,right=b.right
  msg=['social',selected,...[left,b.y,right-left,b.height-4].map(v=>Math.max(0,Math.round(v*devicePixelRatio)))].join(':')
 }
 if(msg!==last){last=msg;bridge.postMessage(msg)}
}
const queue=window.updateChatView=()=>{if(!raf)raf=requestAnimationFrame(position)}
new ResizeObserver(queue).observe(frame)
let changes=new MutationObserver(queue)
for(const elem of [chat,dialog,wall,channels,document.body])changes.observe(elem,{attributes:true,attributeFilter:['class','hidden','open','style']})
window.addEventListener('resize',queue)
window.addEventListener('focus',queue)
document.addEventListener('fullscreenchange',queue)
document.addEventListener('visibilitychange',queue)
bridge.addEventListener('message',e=>{
 if(e.data==='session-return'){
  if(returnPlayer&&!paused&&!document.querySelector('#transport')?.classList.contains('holding')){
   for(let r of rooms.values())if(r.player===returnPlayer){r.player.play();bridge.postMessage('play-tile:'+r.n)}
  }
  returnPlayer=null
  if(account)syncFollowNames()
  last='';queue()
 }
 if(e.data==='social-failed'){window.socialError=true;chatUpdate();toast('Using embedded chat.')}
})
window.refreshChat=()=>{chatUpdate();queue()}
queue()
})()

