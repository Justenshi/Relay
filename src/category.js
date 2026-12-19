window.categoryLive=async (slug,name)=>{
 const key=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
 const keys=new Set([key(name),key(slug)].filter(Boolean))
 const same=v=>v&&keys.has(key(v))
 if(account){
  let r=await api('game',name)
  if(r.data?.length)return normalize(r.data.map(fromHelix))
 }
 const list=publicRows.filter(r=>same(r.game))
 let id=''
 const t=el('template')
 for(let term of new Set([slug,name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')])){
  if(!/^[a-z0-9-]{1,120}$/.test(term))continue
  try{
   t.innerHTML=await get('/category/'+term)
   for(let a of t.content.querySelectorAll('a[href^="/g/"]')){
    let v=a.getAttribute('href').slice(3)
    if(/^\d+-[a-z0-9-]+$/.test(v)&&(same(v.replace(/^\d+-/,''))||same(a.textContent.trim()))){id=v;break}
   }
   if(id)break
  }catch{}
 }
 if(id){
  try{
   t.innerHTML=await get('/gameLive/'+id.split('-')[0])
   for(let a of t.content.querySelectorAll('td.cell-slot a[href^="/"]')){
    let n=parse(a.getAttribute('href').slice(1))
    if(n)list.push({n})
   }
  }catch{}
  if(normalize(list).length<6)try{
   t.innerHTML=await get('/rank/'+id)
   for(let a of t.content.querySelectorAll('a[href^="/c/"]')){
    let n=parse(a.getAttribute('href').replace(/^\/c\/\d+-/,''))
    if(n)list.push({n})
   }
  }catch{}
 }
 let names=normalize(list).slice(0,40).map(x=>x.n)
 if(!names.length)throw Error('Category unavailable')
 let chunks=[]
 while(names.length)chunks.push(profiles(names.splice(0,10)))
 const results=await Promise.allSettled(chunks)
 if(results.every(r=>r.status==='rejected'))throw Error('Channel status unavailable')
 return results.flatMap(r=>r.value||[]).filter(x=>x.live&&same(x.game)).sort((a,b)=>b.viewers-a.viewers)
}
