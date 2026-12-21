;(function(){
const audio=button($('#settings').parentElement,'Audio mixer','volume-2',openMixer)
audio.id='roomMixer';$('#settings').before(audio)
let state={soundSessions:0,masterLevel:-1}
function refresh(){
 const mixer=$('#masterGain')
 if(!mixer)return
 $('#sessionInfo').textContent=state.soundSessions<0?'Windows audio unavailable':state.soundSessions?'Windows audio · '+state.soundSessions+' active session'+(state.soundSessions===1?'':'s'):'Start playback to connect Windows audio'
 if(state.masterLevel>=0&&document.activeElement!==mixer){
  mixer.value=state.masterLevel;mixer.nextElementSibling.textContent=mixer.value+'%'
 }
}
function openMixer(){
 modal('Audio mixer','<div id="mixRows"></div><small id="sessionInfo"></small>')
 const root=$('#mixRows')
 function row(label,value,change){
  const line=el('label','mixLine'),name=el('span'),range=el('input'),out=el('output')
  name.textContent=label;name.title=label
  range.type='range';range.min=0;range.max=100;range.value=Math.round(value);range.setAttribute('aria-label',label)
  out.textContent=range.value+'%'
  range.oninput=()=>{out.textContent=range.value+'%';change(+range.value)}
  line.append(name,range,out);root.append(line);return range
 }
 row('Relay volume',state.masterLevel<0?100:state.masterLevel,v=>{state.masterLevel=v;bridge?.postMessage('master:'+v)}).id='masterGain'
 for(const [n,r] of rooms){
  const slider=row(n.startsWith('yt:')?ytTitle(n):n.replace(/^tt:/,'@'),r.volume*100,v=>{changeVolume(r,v);save()})
  const toggle=button(slider.parentElement,'Mute','volume-x',()=>{r.audio.click();paint()})
  function paint(){const off=muted||r.silent;toggle.innerHTML=I(off?'volume-x':'volume-2');toggle.title=off?'Unmute':'Mute';toggle.setAttribute('aria-label',toggle.title+' '+n)}
  toggle.onclick=()=>{r.audio.click();for(const f of root.querySelectorAll('.mixLine'))f.repaint?.();save()}
  slider.parentElement.repaint=paint;paint()
 }
 refresh()
}
window.openRelayMixer=openMixer
bridge?.addEventListener('message',e=>{
 if(e.data?.soundSessions!=null){state=e.data;refresh()}
})
})()
