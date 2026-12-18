const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert')
let htmlText
eval(fs.readFileSync('build.cjs','utf8').replace("require('./icon.cjs')","").replace("fs.writeFileSync('ui',","(content=>htmlText=content)(").replace("read=x=>fs.readFileSync(x,'utf8')","read=x=>fs.existsSync(x)?fs.readFileSync(x,'utf8'):''"))
;(async()=>{
let b=await chromium.launch({channel:'msedge'})
try{
let p=await b.newPage({viewport:{width:1540,height:960}})
p.setDefaultTimeout(2200);p.on('pageerror',e=>console.log(e.message))
await p.route('**/*',r=>r.request().url().startsWith('https://static-cdn.jtvnw.net/previews-ttv/')?r.continue():r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:htmlText}):r.abort())
await p.goto('http://localhost/')
await p.evaluate(()=>{
window.Twitch={Player:class {constructor(id){document.getElementById(id).append(el('iframe'))}addEventListener(){} }}
for(let n of ['pgl','shroud','eslcs','bob'])submit(n)
window.cards0=[...document.querySelectorAll('article iframe')]
})
await p.waitForTimeout(500)
await p.evaluate(()=>window.windows0=cards0.map(f=>f.contentWindow))
let state=()=>p.evaluate(()=>[snapshotTiles(),!!pref.freeLayout,wall.clientWidth,wall.scrollHeight])

for(let i=0;i<4;i++){
 let before=await state()
 let grip=await p.locator('article').nth(i).locator('.tileSizer:not([data-corner])').boundingBox()
 await p.mouse.move(grip.x+18,grip.y+18);await p.mouse.down()
 for(let n of [40,110,190,75,105]){
  await p.mouse.move(grip.x+18+n,grip.y+18+n/2,{steps:3});await p.waitForTimeout(30)
  assert.deepStrictEqual(await state(),before)
  assert(await p.locator('.splitPreview .selected').count())
 }
 await p.mouse.up();await p.waitForTimeout(220)
 const boxes=(await state())[0];console.log(i,boxes)
 assert.notDeepEqual(before[0],boxes)
 assert(await p.evaluate(()=>cards0.every((f,i)=>f.contentWindow===windows0[i])))
 await p.evaluate(()=>{pref.freeLayout=null;layout()});await p.waitForTimeout(270)
}
console.log('PASS stable throughout drag')
}finally{await b.close()}
})()