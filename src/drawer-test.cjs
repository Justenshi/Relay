const {chromium}=require('playwright-core'), cp=require('child_process'),assert=require('assert')
;(async()=>{
let server=await chromium.launchServer({channel:'msedge'}),b=await chromium.connect(server.wsEndpoint()),exe=cp.spawn(process.argv[2]||'../outputs/Relay.exe',['--test',String(server.process().pid)],{windowsHide:true})
try{
const p=await b.newPage({viewport:{width:1540,height:960}})
p.setDefaultTimeout(3000)
p.on('pageerror',e=>console.log(e.message))
let reads=0
await p.route('**/metrics',r=>{reads++;r.fulfill({body:'{}'})})
await p.route('https://player.twitch.tv/**',r=>r.abort())
await p.addInitScript(()=>{chrome.webview=new EventTarget;window.sent=[];chrome.webview.postMessage=m=>sent.push(m)})
await p.goto('http://localhost:48642/')

for(const width of [1440,800,540]){
 await p.setViewportSize({width,height:800})
 for(const k of ['inventory','notifications']){
 await p.click('#hub-'+k)
 await p.evaluate(()=>{let id=Number(sent.at(-1).split(':').pop());chrome.webview.dispatchEvent(new MessageEvent('message',{data:{drawer:id,rows:[{text:'RuneScape Quest Icon\\nClaimed today'},{text:'World of Warcraft\\nProgress · 45 minutes'}]}}))})
 await p.waitForTimeout(300)
 assert.equal(await p.locator('.drawerRow').count(),2)
 const box=await p.locator('.relayDrawer').boundingBox();assert(box.x>=0&&box.x+box.width<=width)
 if(width===1440&&k==='inventory')await p.screenshot({path:'drawer-preview.png'})
 }
 await p.keyboard.press('Escape');await p.waitForTimeout(300);assert.equal(await p.locator('.relayDrawer.shown').count(),0)
}
console.log('PASS drawer switching, bounds and Escape')
}finally{exe.kill();await server.close()}
})()