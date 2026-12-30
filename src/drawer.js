;(function(){
const head=$('#settings').parentElement
const tray=el('div','relayDrawer'),shade=el('div','drawerShade')
document.body.append(shade,tray)
tray.setAttribute('role','region')
const tools={},titles={inventory:'My Drops',notifications:'Notifications',campaigns:'Campaigns'}
let active='',seq=0,timeout
function close(){
 if(!active)return
 tools[active]?.setAttribute('aria-expanded','false')
 active='';seq++;clearTimeout(timeout)
 tray.classList.remove('shown');shade.hidden=true
 bridge?.postMessage('drawer:close');window.updateChatView?.()
}
shade.hidden=true;shade.onclick=close
function place(){
 if(!active)return
 const b=(tools[active]||tools.inventory).getBoundingClientRect()
 shade.style.top=Math.max(head.getBoundingClientRect().bottom,b.bottom+4)+'px'
 tray.style.top=b.bottom+12+'px'
 tray.style.right=Math.max(10,Math.min(innerWidth-tray.offsetWidth-10,innerWidth-b.right-16))+'px'
 tray.style.maxHeight=Math.max(160,innerHeight-b.bottom-26)+'px'
}
function empty(text){
 const list=tray.querySelector('.drawerList');list.replaceChildren()
 const p=el('p');p.textContent=text;list.append(p)
}
function open(which,refresh=false){
 if(active===which&&!refresh)return close()
 close();dialog.close();active=which;seq++
 tools[which]?.setAttribute('aria-expanded','true')
 tray.setAttribute('aria-label',titles[which])
 tray.innerHTML='<div class="row drawerTitle">'+I(which==='notifications'?'bell':'inbox')+'<h2 class=fill>'+titles[which]+'</h2></div><div class=drawerList aria-live=polite></div><div class="row drawerFoot"></div>'
 const top=tray.firstChild,foot=tray.lastChild
 button(top,'Refresh','refresh-cw',()=>open(which,true))
 button(top,'Close','x',close)
 if(which!=='notifications'){
  const b=el('button');b.textContent=which==='campaigns'?'My Drops':'Campaigns'
  b.onclick=()=>open(which==='campaigns'?'inventory':'campaigns');foot.append(b)
 }
 const detail=el('button','box');detail.textContent='View details in Relay';detail.disabled=true;detail.id='drawerDetails'
 detail.onclick=()=>{bridge?.postMessage('drawer:details');close()};foot.append(detail)
 empty('Loading '+titles[which].toLowerCase()+'…')
 shade.style.top=head.getBoundingClientRect().bottom+'px';shade.hidden=false;place();tray.classList.add('shown')
 bridge?.postMessage('drawer:'+which+':'+seq)
 timeout=setTimeout(()=>{detail.disabled=false;empty('Still waiting for Twitch. Refresh or view details in Relay.')},18000)
}
for(const [id,title,icon] of [['inventory','My Drops','inbox'],['notifications','Twitch notifications','bell']]){
 const b=tools[id]=button(head,title,icon,()=>open(id))
 b.id='hub-'+id;b.setAttribute('aria-expanded','false');$('#settings').before(b)
}
window.addEventListener('resize',place)

window.closeCompactDrawer=close
document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}},true)
document.addEventListener('pointerdown',e=>{if(active&&!tray.contains(e.target)&&!Object.values(tools).some(b=>b.contains(e.target)))close()},true)
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(!a)return
 for(const path of ['inventory','campaigns'])if(a.href===tw+'drops/'+path){
  e.preventDefault();e.stopImmediatePropagation();open(path)
 }
},true)
bridge?.addEventListener('message',e=>{
 const m=e.data
 if(m?.openDrawer&&Object.hasOwn(titles,m.openDrawer))return open(m.openDrawer,true)
 if(!active||m?.drawer!==seq)return
 clearTimeout(timeout);$('#drawerDetails').disabled=false
 if(m.status==='login'){
  empty('Sign in to Twitch inside Relay to see your account.')
  const b=el('button','mint');b.textContent='Sign in';b.onclick=()=>{close();bridge.postMessage('session:login')}
  tray.querySelector('.drawerList').append(b);return
 }
 window.drawerRead?.(active,m)
 if(!m.rows?.length)return empty(m.status==='empty'?'Nothing to show yet.':'Couldn’t load this list. Try Refresh or view details in Relay.')
 const list=tray.querySelector('.drawerList');list.replaceChildren()
 for(const [i,item] of m.rows.entries()){
  const row=el('button','drawerRow'),icon=el('span','drawerIcon')
  icon.innerHTML=I(active==='notifications'?'bell':'gift')
  if(/^https:\/\/[a-z0-9.-]+\.jtvnw\.net\//i.test(item.image)){
   const img=el('img');img.alt='';img.src=item.image;img.onerror=()=>img.remove();icon.append(img)
  }
  const desc=el('span','fill');desc.textContent=item.text
  if(active==='inventory'){
   const pair=item.text.match(/(\d+)\s*\/\s*(\d+)\s*m(?:in)?\b/i),percent=item.text.match(/(\d+)\s*%/)
   const total=pair?+pair[2]:100,value=pair?+pair[1]:percent?+percent[1]:-1
   if(value>=0&&value<=total&&total){
    const progress=el('progress');progress.max=total;progress.value=value;progress.setAttribute('aria-label','Drop progress');desc.append(progress)
    if(pair&&value<total)desc.append(document.createTextNode((total-value)+' min remaining'))
   }
  }
  row.append(icon,desc);row.insertAdjacentHTML('beforeend',I('chevron-right'))
  row.onclick=()=>{
   if(row.nextElementSibling?.classList.contains('itemDetail')){row.nextElementSibling.remove();return}
   list.querySelector('.itemDetail')?.remove()
   const more=el('button','itemDetail box');more.textContent='View this item in Relay'
   more.onclick=()=>{bridge.postMessage('drawer:item:'+seq+':'+i);close()}
   row.after(more)
  }
  list.append(row)
 }
})
})()
