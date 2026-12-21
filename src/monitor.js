const meter=el('button','meter')
meter.title='Relay resource usage • average video FPS'
$('#pause').before(meter)
let reading={},sampleTimer,collecting=false
function paint(){
let list=[]
for(let r of rooms.values())if(r.ready)try{
let s=r.player.getPlaybackStats()
if(s?.videoResolution&&!r.player.isPaused())list.push([r.n,s])
}catch{}
let fps=list.length?Math.round(list.reduce((v,[n,s])=>v+s.fps,0)/list.length):null
let pct=x=>x==null?'—':x.toFixed(1)+'%'
let ram=reading.ram
let values=[['FPS',fps??'—'],['CPU',pct(reading.cpu)],['RAM',ram?(ram>=1024?(ram/1024).toFixed(2)+' GB':ram+' MB'):'—'],['GPU',pct(reading.gpu)]]
meter.innerHTML=values.map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')
if(!$('#usage'))return
$('#usage').innerHTML=values.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')
$('#streams').innerHTML=list.length?'<div class="row stat dim"><span>Channel</span><span>Video</span><span>FPS</span><span>Skipped</span></div>'+list.map(([n,s])=>'<div class="row stat"><span>'+esc(n)+'</span><span>'+esc(s.videoResolution)+'</span><span>'+Math.round(s.fps)+'</span><span>'+s.skippedFrames+'</span></div>').join(''):'<p>Waiting for video playback statistics.</p>'
$('#processes').textContent=reading.processes?reading.processes+' processes · updated '+new Date().toLocaleTimeString():'Waiting for Windows process data.'
}
async function collect(){
if(collecting||document.hidden||!pref.adaptive&&!pref.meter||(!pref.adaptive&&pref.eco&&!$('#tray').matches(':hover,:focus-within,.shown')&&!(dialog.open&&$('#usage'))))return
collecting=true
try{reading=await (await fetch('/metrics',{signal:AbortSignal.timeout(6000)})).json();window.loadSample?.(reading)}catch{reading={}}
finally{collecting=false;paint()}
}
function showMonitor(){
modal('Resource monitor','<div id=usage></div><small id=processes></small><div id=streams></div><p>FPS averages reporting Twitch videos. Skipped frames accumulate during playback. CPU covers total processor capacity. RAM sums working sets and can count shared memory twice. GPU shows the busiest engine.</p><p>Includes Relay and its WebView2 processes, including extra windows opened there. A dash means no reading is available.</p><button class=box id=adjust>Performance settings</button>')
$('#adjust').onclick=()=>configure();paint();collect()
}
$('#tray').addEventListener('pointerenter',()=>{if(pref.eco)collect()})
meter.onclick=showMonitor
function startMonitor(){
clearInterval(sampleTimer);meter.hidden=!pref.meter
if(pref.adaptive||pref.meter){paint();collect();sampleTimer=setInterval(collect,pref.interval*1000)}
}
startMonitor()

