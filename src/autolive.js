;(()=>{
// Match a stable Twitch broadcaster ID and remember the last broadcast handled.
const key=()=> 'relay.autolive.v1.'+account.toLowerCase()
function read(){
 if(!account)return {}
 try{return JSON.parse(localStorage.getItem(key())||'{}')||{}}catch{return {}}
}
function write(data){
 try{localStorage.setItem(key(),JSON.stringify(data));return true}
 catch{toast('Unable to save auto-add preferences');return false}
}
const uid=x=>/^\d+$/.test(x.channelId)?x.channelId:'login-'+x.n
window.autoLiveFilter=()=>{const chosen=read();return row=>Object.hasOwn(chosen,uid(row))};
window.hasAutoLive=()=>!!account&&Object.keys(read()).length>0
window.autoLiveButton=(tile,row)=>{
 if(!account||mode!=='following')return
 const owner=account,k=uid(row),b=el('button','autoLive')
 b.type='button'
 b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M14 2 4 14h7l-1 8 10-12h-7z"/></svg>'
 function paint(enabled){
  b.setAttribute('aria-pressed',String(enabled))
  b.title=enabled?'Auto-add on · Click to disable for @'+row.n:'Auto-add @'+row.n+' muted when their next stream starts'
  b.setAttribute('aria-label','Auto-add @'+row.n+' when live')
 }
 paint(Object.hasOwn(read(),k))
 b.onclick=()=>{
  if(account!==owner)return
  const data=read(),enabled=!Object.hasOwn(data,k)
  if(enabled)data[k]=row.broadcast||''
  else delete data[k]
  if(!write(data))return
  paint(enabled)
  toast(enabled?'@'+row.n+' will join muted next time they go live':'Auto-add off for @'+row.n)
  window.rescheduleAutoLive()
 }
 tile.append(b)
}
window.applyAutoLive=live=>{
 if(!account)return
 const data=read(),additions=[]
 let changed=false
 for(const x of live){
  const k=uid(x)
  if(!Object.hasOwn(data,k)||!x.broadcast||data[k]===x.broadcast)continue
  data[k]=x.broadcast;changed=true
  if(!rooms.has(x.n))additions.push(x.n)
 }
 if(!changed||!write(data)||!additions.length)return
 const added=[]
 for(const n of additions){
  if(rooms.has(n))continue
  add(n)
  if(rooms.has(n))added.push(n)
 }
 if(!added.length)return
 layout();save()
 if(mode==='following')paintGrid()
 toast('Auto-added '+added.map(n=>'@'+n).join(', ')+(paused?' · Room stopped':' · Muted'))
}
})()
