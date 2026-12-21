;(function(){
const box=el('div','row')
box.id='transport';box.setAttribute('role','group');box.setAttribute('aria-label','Room playback')
$('#settings').before(box)
const play=button(box,'Play all','play',()=>playAll.click())
const hold=button(box,'Pause all without unloading players','pause',()=>{
 for(const r of rooms.values()){
  r.startId=(r.startId||0)+1; if(r.ready)r.player.pause()
  else if(r.player&&/^(yt|tt):/.test(r.n))r.player.pause();else if(r.player){
   const p=r.player
   p.addEventListener(Twitch.Player.READY,()=>{if(p===r.player&&box.classList.contains('holding'))p.pause()})
  }
 }
 window.relayPipAll?.(false)
 box.classList.add('holding')
 toast('Paused · players kept loaded')
})
const stop=button(box,'Stop all and unload players','square',()=>$('#pause').click())
play.id='topPlay';hold.id='topPause';stop.id='topStop'
for(let [b,text] of [[play,'Play all'],[hold,'Pause all'],[stop,'Stop all']]){
 b.className='';b.insertAdjacentHTML('beforeend','<span>'+text+'</span>')
}
window.updateTransport=()=>{
 play.disabled=playAll.disabled
 hold.disabled=stop.disabled=$('#pause').disabled
}
for(const b of [playAll,$('#pause')])b.addEventListener('click',()=>box.classList.remove('holding'))
updateTransport()
})()
