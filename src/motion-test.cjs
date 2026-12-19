const {chromium}=require('playwright-core'),cp=require('child_process'),assert=require('assert'),fs=require('fs')
;(async()=>{
let server=await chromium.launchServer({channel:'msedge'}),b=await chromium.connect(server.wsEndpoint()),exe=cp.spawn('../outputs/Relay.exe',['--test',String(server.process().pid)],{windowsHide:true})
try{
let p=await b.newPage({viewport:{width:1440,height:900}}),wait=n=>p.waitForTimeout(n)
await p.goto('http://localhost:48642/')
await wait(2500)
await p.screenshot({path:'edge.png'});let m=p.mouse
await p.evaluate(()=>{let cursor=document.createElement('div');cursor.id='demoCursor';cursor.style.cssText='position:fixed;z-index:99999;pointer-events:none;filter:drop-shadow(0 1px 3px #000b);left:0;top:0';cursor.innerHTML='<svg style="width:22px;height:26px" viewBox="0 0 22 26"><path style="fill:white;stroke:#111;stroke-width:1.3" d="M1 1L20 14L12 15L17 23L13 25L8 16L2 22Z"/></svg>';document.body.append(cursor);document.addEventListener('pointermove',e=>cursor.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)');document.addEventListener('pointerdown',()=>cursor.style.scale='.77');document.addEventListener('pointerup',()=>cursor.style.scale='1')})
await m.move(778,680)
let c=await p.context().newCDPSession(p),frames=[]
c.on('Page.screencastFrame',e=>{c.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});frames.push([e.metadata.timestamp,Buffer.from(e.data,'base64')])})
await c.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1440,maxHeight:900,everyNthFrame:1})
async function go(x,y,steps=24){await m.move(x,y,{steps});await wait(400)}
async function hit(){await m.down();await wait(100);await m.up();await wait(500)}
await wait(600);await go(730,889);await go(700,870,5);assert.equal(await p.locator("footer").evaluate(f=>getComputedStyle(f).opacity),"1")
await p.evaluate(()=>document.querySelector('#demoCursor').style.visibility='hidden');await p.screenshot({path:'hover.png'});await p.evaluate(()=>document.querySelector('#demoCursor').style.visibility='visible');await wait(440)
await go(870,690);assert.equal(await p.locator('footer').evaluate(f=>getComputedStyle(f).opacity),'0')
await go(1111,490);await hit();assert(await p.locator('#hide').isHidden())
await go(1431,496);await hit();assert(await p.locator('#hide').isVisible())
await go(1111,490);await m.down();await go(1290,490,20);await m.up();await wait(500)
assert(await p.locator('#hide').isHidden())
await go(1432,493,12);await m.down();await go(1170,493,20);await m.up();await wait(550)
assert(await p.locator('#hide').isVisible())
await go(835,685)
await c.send('Page.stopScreencast')
console.log('captured',frames.length)
let ff=cp.spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-vcodec','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','Relay-motion.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
let done=new Promise(resolve=>ff.on('close',resolve))
for(let i=0,t=frames[0][0];t<frames.at(-1)[0]+.65;t+=1/30){
while(i+1<frames.length&&frames[i+1][0]<=t)i++
if(!ff.stdin.write(frames[i][1]))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();assert.equal(await done,0)
await p.click('#chatToggle');await wait(800);await p.click('#minChat');await wait(400);assert(await p.locator('#chat').isHidden());console.log('PASS')
}finally{exe.kill();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



