(kind=>{
 if(location.origin!=='https://www.twitch.tv'||!location.pathname.startsWith('/drops/'))return null
 const visible=x=>x&&x.getClientRects().length
 const one=(root,sel)=>[...root.querySelectorAll(sel)].find(visible)
 if(one(document,'[data-a-target="login-button"]'))return {status:'login'}
 const root=one(document,'main,[role=main]')||document.body
 let nodes=[]
 if(kind==='notifications'){
  const toggle=one(document,'[data-a-target="notifications-button"],[data-test-selector="notifications-button"],button[aria-label*="Notification" i],button[aria-label*="Notifikation" i]')
  if(!toggle)return null
  if(!window.relayRequested&&toggle.getAttribute('aria-expanded')!=='true'){
   window.relayRequested=true;toggle.click();return null
  }
  const menu=one(document,'[data-a-target="notifications-dropdown"],[data-test-selector="notifications-dropdown"],[class*="notifications-dropdown" i],[class*="notifications-inbox" i],[data-a-target="notifications-list"],[class*="notifications-list" i],[role="dialog"]')
  const candidates=(menu||document).querySelectorAll('[data-a-target*="notification-item"],[data-test-selector*="notification-item"],[class*="notification-item" i],[class*="notification-card" i]')
  nodes=[...candidates]
  if(!nodes.length&&menu)nodes=[...menu.querySelectorAll('li,a[href],[role=link],button')].filter(x=>x.innerText?.trim().length>20)
  if(!nodes.length&&menu)nodes=[...menu.querySelectorAll('img')].map(img=>{let e=img.parentElement;while(e&&e!==menu&&!e.innerText?.trim())e=e.parentElement;return e===menu?null:e}).filter(Boolean)
 }else if(kind==='campaigns'){
  nodes=[...root.querySelectorAll('[data-test-selector="drops-campaign"],[class*="drops-campaign"],[aria-expanded]')]
 }else{
  const pictures=[...root.querySelectorAll('img')].filter(x=>visible(x)&&/jtvnw\.net/.test(x.src))
  for(const img of pictures){
   let card=img.parentElement
   while(card&&card!==root&&(!card.innerText?.trim()||card.innerText.trim().length<3)&&card.parentElement?.querySelectorAll('img').length===1)card=card.parentElement
   if(card&&card!==root&&(card.innerText?.trim()||img.alt))nodes.push(card)
  }
  if(!nodes.length)nodes=[...root.querySelectorAll('[class*="drop-reward"],[class*="inventory-card"],[data-test-selector*="drop-reward"]')]
 }
 const rows=[],used=new Set()
 window.relayRows=[]
 for(const n of nodes){
  if(!visible(n))continue
  const img=n.querySelector('img')
  const text=(n.innerText?.trim()||img?.alt||'').replace(/\n+/g,'\n').slice(0,320)
  const key=text+(img?.src||'')
  if(!text||used.has(key))continue
  used.add(key);window.relayRows.push(n)
  rows.push({text,label:img?.alt||'',image:img?.src||''})
  if(rows.length>=150)break
 }
 return rows.length?{rows}:null
})
