pref.hidden??=[]
const bases={subs:'https://badges.news',free:'https://badges.news',drops:'https://twitchdrops.app'},items=$('#items'),filter=$('#filter')
let errors={},busy=false
async function get(path){let res=await fetch(path,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error();return res.text()}
async function feed(type){
let badge=type!=='drops',html=await get('/'+type),tmp=el('template')
tmp.innerHTML=html
let rows=[...tmp.content.querySelectorAll(badge?'a.bn-arch-row':'a.game-card')]
if(!rows.length)throw Error()
let list=[]
for(let row of rows){
let path=row.getAttribute('href'),end=Date.parse(badge?row.querySelector('[data-countdown-iso]')?.dataset.countdownIso:row.dataset.end)
if(!(end>Date.now())||Date.parse(row.dataset.start)>Date.now()||!(badge?/^\/badge\/[\w-]+\/$/:/^\/game\/[\w-]+$/).test(path))continue
let name=row.querySelector(badge?'.bn-arch-rn':'.card-title')?.textContent.trim(),req=(badge?row.querySelector('.bn-arch-rm')?.textContent:row.querySelector('.lv-watch')?.textContent)?.split('·')[0].trim()
if(!name||!req||(type==="subs"?!/\bsub(?:s|scribe|scriptions?)?\b/i.test(req):(!/watch/i.test(req)||/subscribe|gift|purchase|paid/i.test(req))))continue
let src=row.querySelector('img')?.getAttribute('src')||'',img=src.startsWith('/icons/')?bases.free+src:src.startsWith('https://static-cdn.jtvnw.net/')?src:''
list.push({path,name,req,end,img,type,url:bases[type]+path,prizes:[...row.querySelectorAll('.reward-name')].map(e=>e.textContent.trim()).join(' · ')})}
data[type]=list;errors[type]=false
}
function remaining(end){let m=Math.ceil((end-Date.now())/60000);return m>=1440?Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h':m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m'}
const coach=el('button');coach.id='dropCoach';coach.hidden=true;items.before(coach)
function advise(list){
 coach.hidden=true;coach.onclick=null
 if(tab!=='drops'||errors.drops||!list.length)return
 const d=list.find(v=>pref.stars.includes(v.path))||list[0]
 const hours=d.req.match(/(\d+(?:[.,]\d+)?)\s*h/i),mins=d.req.match(/(\d+)\s*m/i)
 const time=(hours?Number(hours[1].replace(',','.'))*60:0)+(mins?+mins[1]:0)
 const spare=Math.floor((d.end-Date.now())/60000)-Math.ceil(time)
 const hint=!time?d.req:spare<0?'Check My Drops for partial progress':spare<1?'Start now':'Start within '+(spare>=60?Math.floor(spare/60)+'h ':'')+spare%60+'m from zero'
 coach.innerHTML=I('gift')+'<span>Drops assistant · '+(pref.stars.includes(d.path)?'Saved':'Ending soon')+'<strong>'+esc(d.name)+'</strong><small>'+esc(hint)+'</small></span>'+I('chevron-right')
 coach.onclick=()=>d.end>Date.now()?window.openReward(d):render()
 coach.hidden=false
}
function render(){$('#subs').hidden=!pref.paid;
window.updateRewardState?.();let scroll=items.scrollTop;items.replaceChildren()
for(let k of ['free','drops','subs','faves'])$('#'+k).classList.toggle('chosen',tab===k)
let all=tab==='faves'?[...data.free,...data.drops,...data.subs].filter(d=>(pref.paid||d.type!=='subs')&&pref.stars.includes(d.path)):data[tab]
let src=$('#source');src.href=tab==='subs'?bases.subs+'/badges/active/':tab==='free'?bases.free+'/badges/free/':tab==='drops'?bases.drops:tw+'drops/campaigns'
src.innerHTML=(tab==='subs'||tab==='free'?'badges.news':tab==='drops'?'twitchdrops.app':'Twitch campaigns')+I('arrow-up-right')
if(errors[tab])items.innerHTML='<p>Refresh failed. Check the source below for updates.</p>'
const eligible=all.filter(d=>d.end>Date.now()&&!window.rewardHidden?.(d)&&(d.name+' '+d.prizes).toLowerCase().includes(filter.value.toLowerCase())).sort((a,b)=>a.end-b.end);advise(eligible);for(let d of eligible){
let row=el('div','reward row'),b=el('button','fill')
b.innerHTML='<img loading=lazy alt="" src="'+esc(d.img)+'"><span>'+esc(d.name)+'<small>'+esc(d.req)+' · <span style="color:'+(d.end-Date.now()<86400000?'#ffc38b':'#d6d6d6')+'">'+remaining(d.end)+' left</span></small></span>'
b.onclick=()=>window.openReward(d);row.append(b)
let star=button(row,'Save or unsave reward','star',()=>{pref.stars=pref.stars.includes(d.path)?pref.stars.filter(x=>x!==d.path):[...pref.stars,d.path];save();render()})
star.classList.toggle('saved',pref.stars.includes(d.path));items.append(row)}
if(!items.children.length)items.innerHTML='<p>'+(busy?'Checking campaigns…':tab==='faves'?'Star a reward to follow it here.':'No matching rewards.')+'</p>'
items.scrollTop=scroll
}
async function details(d){
modal(d.name,'<p>'+(d.type==='subs'?'Paid offer · ':'')+esc(d.req)+' · Ends '+new Date(d.end).toLocaleString()+'</p><div id=more>Checking eligible streams…</div><p id=prizes>'+esc(d.prizes)+'</p>'+link(d.url,'Campaign details')+link(tw+'drops/campaigns','Verify eligibility on Twitch')+'<button id=dismiss class=box>Hide · claimed or ineligible</button>')
$('#dismiss').onclick=()=>{window.hideReward(d);save();dialog.close();render()}
let more=$('#more')
try{let html=await get(d.path),tmp=el('template');tmp.innerHTML=html
tmp.content.querySelectorAll('.drop-expired,.campaign-expired,.expired,.upcoming,.drop-upcoming').forEach(e=>e.remove());let category=tmp.content.querySelector('a[href^="https://www.twitch.tv/directory/category/"]')?.getAttribute('href')
let req=html.match(/Requirement: ([^"]{1,250}?) Currently observed/)?.[1]
more.innerHTML=req?'<p>'+esc(req)+'</p>':''
if(category){let go=button(more,'Browse in Relay','compass',()=>{dialog.close();window.openReward(d)});go.className='box';go.append('Browse streams in Relay')}
if(d.type==='drops'){
let rewards=[...tmp.content.querySelectorAll('.drop-card')].map(c=>[c.querySelector('.drop-name')?.textContent.trim(),c.querySelector('.drop-time')?.textContent.trim()]).filter(a=>a[0]&&/watch/i.test(a[1]))
if(rewards.length)more.nextElementSibling.innerHTML=rewards.map(([n,t])=>esc(n)+' · <span style="color:var(--a)">'+esc(t)+'</span>').join('<br>')
more.insertAdjacentHTML('beforeend','<small>Check for Drops Enabled on Twitch. Channels and deadlines can vary by reward.</small>')
}
let chans=new Set([...tmp.content.querySelectorAll('.campaign-banner a.channel-link')].map(a=>parse(a.getAttribute('href'))).filter(Boolean))
for(let n of chans){let b=button(more,'Add channel','plus',()=>{dialog.close();submit(n)});b.className='box';b.append(n)}
if(!more.children.length)more.textContent='See campaign details for eligible channels.'
}catch{more.textContent='Check the campaign link for participating streams.'}}
async function refresh(){
if(busy)return;busy=true;render()
await Promise.all(['free','drops','subs'].map(async k=>{if(k==='subs'&&!pref.paid)return;try{await feed(k)}catch{errors[k]=true}render()}))
busy=false;render()
if(!errors.drops&&data.drops.length){
 const ids=data.drops.map(d=>d.path)
 if(pref.dropAlerts&&pref.seenDrops&&ids.some(id=>!pref.seenDrops.includes(id)&&!window.rewardHidden?.(data.drops.find(d=>d.path===id)))){
  toast('New Drops campaigns · Check Rewards');window.chrome?.webview?.postMessage('new-drops')
 }
 pref.seenDrops=ids;save()
}
if(!errors.free){let ids=data.free.map(d=>d.path),fresh=data.free.filter(d=>!pref.seen?.includes(d.path)&&!window.rewardHidden?.(d))
if(pref.alerts&&pref.seen&&fresh.length){toast('New watch badge · '+fresh[0].name);window.chrome?.webview?.postMessage('new-badge')}
pref.seen=ids;save()}
}
for(let k of ['free','drops','subs','faves'])$('#'+k).onclick=()=>{tab=k;filter.value='';filter.placeholder=k==='free'||k==='subs'?'Search badges':'Search games or rewards';items.scrollTop=0;render()}
filter.oninput=render;$('#refresh').onclick=refresh;refresh();setInterval(()=>{if(pref.automatic)refresh()},600000);setInterval(render,60000)




