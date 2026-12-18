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
console.log(await state())
let grip=await p.locator('.tileSizer').first().boundingBox()
await p.mouse.move(grip.x+17,grip.y+17);await p.mouse.down();await p.mouse.move(grip.x+168,grip.y+100,{steps:5});await p.mouse.up()
await p.waitForTimeout(300)
console.log(await state())
assert((await state())[1])
await p.evaluate(()=>{relayTileDrag('begin',90,250);relayTileDrag('move',220,280);relayTileDrag('end',220,280)})
await p.waitForTimeout(250)
console.log(await state())
await p.click('#grid');await p.getByText('Restore grid',{exact:true}).click()
console.log(await state())
assert(!(await state())[1])
await p.click('#grid');await p.getByText('1 column',{exact:true}).click()
await p.waitForTimeout(300)
console.log(await state())
assert((await state())[0].pgl.w>1100)
assert(await p.evaluate(()=>cards0.every((f,i)=>f.contentWindow===windows0[i])))
await p.evaluate(()=>{let r=rooms.get('bob');r.card.remove();rooms.delete('bob');pref.cols=2;layout()})
await p.waitForTimeout(300)
const z=await state()
console.log('2-column last row',z[0])
assert(z[0].eslcs.w>z[0].pgl.w)
await p.setViewportSize({width:2240,height:1300})
for(const cols of [3,4]){
 await p.evaluate(n=>{if(n===4)submit('bob');pref.cols=n;layout()},cols)
 await p.waitForTimeout(270)
 const data=await state()
 assert(data[0].pgl.w*cols>data[2]-80)
}
console.log('PASS')
}finally{await b.close()}
})()



