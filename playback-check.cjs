const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert')
let htmlText
eval(fs.readFileSync('build.cjs','utf8').replace("require('./icon.cjs')","").replace("fs.writeFileSync('ui',","(content=>htmlText=content)(").replace("read=x=>fs.readFileSync(x,'utf8')","read=x=>fs.existsSync(x)?fs.readFileSync(x,'utf8'):''"))
;(async()=>{
let b=await chromium.launch({channel:'msedge'})
try{
let p=await b.newPage({viewport:{width:1540,height:960}})
p.setDefaultTimeout(2200);p.on('pageerror',e=>console.log(e.message))
await p.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:htmlText}):r.abort())
await p.goto('http://localhost/')
await p.evaluate(()=>{
pref.hideBars=false;window.Twitch={Player:class {constructor(id){document.getElementById(id).append(el('iframe'))}addEventListener(){} }}
for(let n of ['pgl','shroud','eslcs','bob'])submit(n)
window.cards0=[...document.querySelectorAll('article iframe')]
})
let peek=async()=>console.log(await p.evaluate(()=>[...document.querySelectorAll('#wall,article,.vacant,.focusShade,.volumePanel')].map(e=>[e.className,...['x','y','width','height'].map(k=>~~e.getBoundingClientRect()[k])])))
await p.waitForTimeout(300)
await p.locator('article').nth(1).locator('button[title^=Focus]').click()
await p.waitForTimeout(360);await peek()
await p.locator('.spotlight .volumeGroup').hover()
await p.waitForTimeout(200)
await p.locator('.spotlight .volumePanel input').fill('27')
await p.locator('.spotlight button[title^=Listen]').click()
await p.waitForTimeout(790)
assert((await p.locator('#chatName').innerText()).includes('shroud'))
await p.click('#forward');await p.click('#overview');await p.click('#grid');await p.locator('#gridMenu button').nth(1).click();await p.mouse.wheel(0,800)
assert(await p.evaluate(()=>cards0.every(f=>f.isConnected)))
await p.evaluate(()=>$('#pause').click())
assert(await p.evaluate(()=>cards0.every(f=>!f.isConnected)))
await p.evaluate(()=>$('#playAll').click())
assert.equal(await p.locator('article iframe').count(),4)
console.log('PASS')
}finally{await b.close()}
})()


