const {chromium}=require('playwright-core'),cp=require('child_process'),assert=require('assert')
;(async()=>{
let server=await chromium.launchServer({channel:'msedge'}),b=await chromium.connect(server.wsEndpoint()),exe=cp.spawn(process.argv[2]||'../outputs/Relay.exe',['--test',String(server.process().pid)],{windowsHide:true})
try{
let p=await b.newPage({viewport:{width:1366,height:768}})
p.setDefaultTimeout(4000)
await p.addInitScript(()=>{
 let target=new EventTarget()
 target.postMessage=msg=>{
 if(!msg.startsWith('{'))return
 let {op,id,cursor}=JSON.parse(msg)
 const examples={status:{login:'example'},online:{data:[{user_login:'liveone',user_name:'LiveOne',viewer_count:3,game_name:'Chess'}],pagination:{}},
 following:cursor?{data:[{broadcaster_login:'last',broadcaster_name:'Last'}],pagination:{}}:{data:[{broadcaster_login:'liveone',broadcaster_name:'LiveOne'},{broadcaster_login:'two',broadcaster_name:'Two'}],pagination:{cursor:'pageTwo'}}}
 setTimeout(()=>target.dispatchEvent(new MessageEvent('message',{data:{relayId:id,result:examples[op]}})),10)
 }
 window.chrome.webview=target
})
await p.goto('http://localhost:48642/')
await p.waitForFunction(()=>account==='example')
await p.click('#following');await p.waitForSelector('.channelTile');assert.equal(await p.locator('.channelTile').count(),1)
await p.click('#every');await p.waitForFunction(()=>rows.length===3)
assert.equal(await p.locator('.poster').count(),1)
await p.fill('#findWithin','last');assert.equal(await p.locator('.channelTile').count(),1)
console.log('PASS Following pagination, live, offline, dedup and filter')
for(let width of [1550,1366,1210,1140,1000,910,800,540]){
 await p.setViewportSize({width,height:800})
 console.log(width,await p.evaluate(()=>[...document.querySelectorAll('header,section>nav')].map(e=>[e.scrollWidth-e.clientWidth,e.lastElementChild.getBoundingClientRect().right<=e.getBoundingClientRect().right])))
}
}finally{exe.kill();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
