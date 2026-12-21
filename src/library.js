;(()=>{
const read=k=>{try{return JSON.parse(localStorage.getItem('relay.search.'+k)||'[]').filter(x=>typeof x==='string')}catch{return []}}
const write=(k,rows)=>{try{localStorage.setItem('relay.search.'+k,JSON.stringify(rows.slice(0,20)))}catch{}}
window.saveSearch=(k,s)=>{
 s=s.trim()
 if(!s||s.length>100||/https?:|[?&=]/i.test(s))return
 write(k,[s,...read(k).filter(x=>x.toLowerCase()!==s.toLowerCase())])
}
const list=el('div','recentSearch');list.hidden=true;document.body.append(list)
function link(input,kind,run){
 function show(){
  list.replaceChildren()
  if(!kind()){list.hidden=true;return}
  const key=kind(),matches=read(key).filter(x=>x.toLowerCase().includes(input.value.trim().toLowerCase()))
  list.hidden=!matches.length
  if(list.hidden)return
  const rect=input.getBoundingClientRect()
  Object.assign(list.style,{left:rect.left+'px',top:rect.bottom+8+'px',width:rect.width+'px'})
  for(const s of matches){
   const b=button(list,'Search '+s,'clock-3',()=>{list.hidden=true;input.value=s;run(s)})
   b.append(s)
  }
  const clear=button(list,'Clear local search history','x',()=>{write(key,[]);list.hidden=true})
  clear.append('Clear history')
 }
 input.addEventListener('focus',show)
 input.addEventListener('input',()=>{if(input===q&&input.value)list.hidden=true;else show()})
 input.addEventListener('keydown',e=>{if(['Escape','Enter'].includes(e.key))list.hidden=true})
 input.addEventListener('blur',()=>setTimeout(()=>{if(!list.contains(document.activeElement)&&document.activeElement!==input)list.hidden=true},120))
}
addEventListener('pointerdown',e=>{if(!list.contains(e.target))list.hidden=true},true)
addEventListener('resize',()=>list.hidden=true)
directory.addEventListener('scroll',()=>list.hidden=true)
link(q,()=>['youtube','shorts'].includes(mode)?'youtube':'twitch',s=>{if(mode==='youtube'||mode==='shorts')browseYT(s);else browse('results',s)})
$('header form').addEventListener('submit',()=>{if(!['youtube','shorts'].includes(mode)&&!ytKey(q.value))saveSearch('twitch',q.value)},true)
window.relaySearchBox=(head,term,open)=>{
 const f=el('form','videoSearch'),input=el('input')
 input.placeholder='Search YouTube';input.setAttribute('aria-label',input.placeholder);input.maxLength=100
 input.value=term.startsWith(':')?'':term
 f.append(input);button(f,'Search YouTube','search',()=>f.requestSubmit()).type='button'
 f.onsubmit=e=>{e.preventDefault();if(input.value.trim())open(input.value.trim())}
 head.children[0].after(f);link(input,()=> 'youtube',open)
}
const pane=el('div','watchNext')
pane.hidden=true;document.body.append(pane)
function close(){pane.hidden=true}
addEventListener('keydown',e=>{if(e.key==='Escape')close()})
addEventListener('pointerdown',e=>{if(!pane.contains(e.target))close()},true)
window.showNextVideos=n=>{
 if(mode!=='watch')return
 pane.replaceChildren();pane.hidden=false
 const head=el('div','row'),h=el('h2','fill')
 h.textContent='Watch more';head.append(h);button(head,'Close suggestions','x',close);pane.append(head)
 const known=new Map(Object.entries(pref.ytDetails||{}).map(([k,v])=>[k,{...v,title:ytTitle(k)}]))
 for(const [k,v] of window.relayVideos||[])known.set(k,v)
 const source=known.get(n)||{},words=s=>new Set((s||'').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[])
 const terms=words(source.title)
 const score=x=>(x.channel&&x.channel===source.channel?20:0)+[...words(x.title)].filter(w=>terms.has(w)).length
 const entries=[...known].filter(([k])=>/^yt:[\w-]{11}$/.test(k)&&!rooms.has(k)).reverse().sort((a,b)=>score(b[1])-score(a[1]))
 for(const [k,x] of entries.slice(0,24)){
  const b=el('button'),im=el('img'),label=el('span'),sub=el('small')
  im.src='https://i.ytimg.com/vi/'+k.slice(3)+'/mqdefault.jpg';im.loading='lazy'
  label.textContent=x.title||ytTitle(k);sub.textContent=x.channel||'YouTube';label.append(sub);b.append(im,label)
  b.onclick=()=>{close();pref.ytDetails[k]={channel:x.channel,avatar:x.avatar,live:!!x.live};ytRemember(k,x.title);submit(k)}
  pane.append(b)
 }
 const more=el('button','box');more.textContent='Find more on YouTube';more.onclick=()=>{close();browseYT(source.channel||':home')};pane.append(more)
}
})()
