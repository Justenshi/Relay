const {chromium}=require('playwright-core'), cp=require('child_process'),assert=require('assert')
;(async()=>{
let server=await chromium.launchServer({channel:'msedge'}),b=await chromium.connect(server.wsEndpoint()),exe=cp.spawn(process.argv[2]||'../outputs/Relay.exe',['--test',String(server.process().pid)],{windowsHide:true})
try{
const p=await b.newPage({viewport:{width:1540,height:960}})
p.setDefaultTimeout(3000)
p.on('pageerror',e=>console.log(e.message))
let reads=0
await p.route('**/metrics',r=>{reads++;r.fulfill({body:'{}'})})
await p.route('https://**',r=>r.abort())
await p.addInitScript(()=>{chrome.webview=new EventTarget;window.sent=[];chrome.webview.postMessage=m=>sent.push(m)})
await p.goto('http://localhost:48642/')
await p.evaluate(()=>{
pref.hideBars=false;window.Twitch={Player:class {
 static READY='ready'
 constructor(id){document.getElementById(id).append(el('iframe'));this.video='720p60'}
 addEventListener(ev,cb){if(ev==='ready')queueMicrotask(cb)}
 getQuality(){return this.video}
 setQuality(q){this.video=q}
 getQualities(){return ['360p','720p60'].map(group=>({group}))}
 play(){this.starts=(this.starts||0)+1} setVolume(){}setMuted(){}getVolume(){return .6}getMuted(){return true}
}}
for(let n of ['pgl','eslcs','shroud','summit1g'])submit(n)
queueMicrotask(()=>window.autoStarts=[...rooms.values()].map(r=>r.player.starts));window.frames0=[...document.querySelectorAll('article iframe')].map(f=>f.contentWindow)
})
await p.click('#presets');await p.fill('#saveRoom input','Weekend');await p.click('#saveRoom button');await p.waitForTimeout(300);await p.screenshot({path:'room-presets.png'});await p.keyboard.press('Escape')
let names=()=>p.evaluate(()=>[...rooms.keys()])
let start=await p.locator('article .bar strong').first().boundingBox(),end=await p.locator('article').nth(1).boundingBox()
await p.mouse.move(start.x+4,start.y+5);await p.mouse.down();await p.mouse.move(end.x+90,end.y+80,{steps:10});await p.mouse.up()
assert.deepEqual(await names(),['eslcs','pgl','shroud','summit1g'])
await p.click('#presets');await p.click('.presetRow .fill')
assert.deepEqual(await names(),['pgl','eslcs','shroud','summit1g'])
assert(await p.evaluate(()=>frames0.every((f,i)=>f===document.querySelectorAll('article iframe')[i].contentWindow)))
await p.click('#forward')
const q=()=>p.evaluate(()=>[...rooms.values()].map(r=>r.player.video))
assert((await q()).every(v=>v==='720p60'))
await p.click('#settings');await p.click('#opt-background');await p.keyboard.press('Escape')
assert.deepEqual(await q(),['720p60','360p','360p','360p'])
await p.click('#overview');assert((await q()).every(v=>v==='720p60'))
await p.evaluate(async()=>{
 pref.savedChannels=['pgl'];pref.liveAlerts=true
 let live=false;profiles=async()=>[{n:'pgl',live}]
 restartAlerts();await new Promise(r=>setTimeout(r,30))
 live=true
})
await p.clock.install();await p.evaluate(()=>{window.liveTest=false;profiles=async()=>[{n:'pgl',live:liveTest}];restartAlerts()})
await p.clock.fastForward(500);await p.evaluate(()=>liveTest=true);await p.clock.fastForward(121000);await p.clock.fastForward(121000)
assert.deepEqual(await p.evaluate(()=>sent.filter(x=>x.startsWith('went-live'))),['went-live:pgl'])
await p.evaluate(()=>{
 account='testuser';pref.liveAlerts=false;pref.followAlerts=true
 window.sampleLive=[{n:'already_live'}]
 window.relayFollows=async()=>window.sampleLive
 restartAlerts()
})
await p.evaluate(()=>sampleLive.push({n:'new_live'}))
await p.clock.fastForward(121000);await p.clock.fastForward(121000)
await p.evaluate(()=>{pref.followAlerts=false;restartAlerts();sampleLive.push({n:'disabled'})})
await p.clock.fastForward(121000)
assert.deepEqual(await p.evaluate(()=>sent.filter(x=>x.startsWith('went-live'))),['went-live:pgl','went-live:new_live'])
await p.evaluate(()=>{configure('Playback');document.querySelector('#testAlert').click();dialog.close()})
assert(await p.evaluate(()=>sent.includes('test-alert')))
assert.deepEqual(await p.evaluate(()=>autoStarts),[1,1,1,1]);console.log('PASS reorder, frame continuity, presets, quality, notifications')
console.log('Hidden monitor requests in Eco',reads)
await p.click('#eco')
await p.clock.fastForward(5500);await p.waitForTimeout(100)
console.log('Requests after Eco off',reads)
}finally{exe.kill();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

