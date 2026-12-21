const localFollows=()=>pref.importedFollows||[]
window.hasFollows=()=>!!account||!!localFollows().length
let importedCache,followingSet=new Set(),followGeneration=0
function resetFollowing(){
 followsChecked=false;importedCache=null;followingSet.clear();followGeneration++
 $('.tw span').textContent=account||(localFollows().length?'Imported · '+localFollows().length:'Connect Twitch')
 $('.tw').title=account?'Manage '+account:'Manage Twitch and imported channels'
 window.dispatchEvent(new Event('relayidentity'))
 markFollowed()
 if(account)syncFollowNames()
}
let followsChecked=false,inFlightFollows
async function syncFollowNames(){
 if(!account)return
 const version=followGeneration
 if(inFlightFollows===version)return
 inFlightFollows=version
 try{
  const names=new Set()
  let cursor=''
  do{
   const page=await api('following','',cursor)
   if(version!==followGeneration||!page?.data)return
   for(const item of page.data)if(item.broadcaster_login)names.add(item.broadcaster_login.toLowerCase())
   cursor=page.pagination?.cursor||''
  }while(cursor)
  followingSet=names;followsChecked=true;markFollowed()
 }finally{if(inFlightFollows===version)inFlightFollows=undefined}
}
setInterval(()=>{if(account&&!document.hidden&&rooms.size)syncFollowNames()},300000)
function markFollowed(){
 for(let [n,r] of rooms){
 if(n.includes(':'))continue
 let name=r.card.querySelector('.bar strong')
 if(!name)continue
 let known=account?followingSet.has(n):localFollows().includes(n)
 name.classList.toggle('isFollowed',known)
 name.title=known?(account?'Following on Twitch':'In imported follows'):n
 const details=r.card.querySelector('button[title="Twitch channel and chat"],.channelDetails')
 if(details){
  details.classList.add('channelDetails')
  details.title=known?'Following · channel and chat':'Twitch channel and chat'
  details.setAttribute('aria-label',details.title)
 }
 }
}
new MutationObserver(markFollowed).observe(wall,{childList:true})
async function importedRows(){
 if(importedCache&&Date.now()-importedCache.time<90000)return importedCache.pending
 const names=localFollows()
 let pending=(async()=>{
  let found=[],pos=0
  async function chunk(){
   while(pos<names.length&&names===localFollows()){
    let batch=names.slice(pos,pos+=10)
    try{found.push(...await profiles(batch))}catch{}
   }
  }
  await Promise.all([chunk(),chunk()])
  return normalize([...found,...names.map(n=>({n}))]).sort((a,b)=>(b.viewers||0)-(a.viewers||0))
 })()
 importedCache={time:Date.now(),pending}
 return pending
}
window.relayFollows=async()=>{
 if(!account)return (await importedRows()).filter(x=>x.live)
 const version=followGeneration
 let cursor='',result=[]
 do{
 let r=await api('online','',cursor)
 if(version!==followGeneration)return []
 if(r.error)throw Error(r.error)
 result.push(...r.data.map(fromHelix));cursor=r.pagination?.cursor||''
 }while(cursor)
 for(let row of result)followingSet.add(row.n)
 markFollowed()
 return normalize(result)
}
bridge?.addEventListener('message',e=>{
 let list=e.data?.relayFollowImport
 if(!Array.isArray(list))return
 pref.importedFollows=[...new Set(list.map(x=>parse(x)).filter(Boolean))]
 save();resetFollowing();followLive=false;browse('following')
 toast('Imported '+localFollows().length+' followed channels')
})
function connect(){
 if(account)return authorizeApi()
 let current=localFollows().length
 modal('Twitch account','<p>Sync your followed channels and see who’s live. Each person connects their own Twitch account once.</p><button class=mint id=advancedSync>'+I('refresh-cw')+'Connect with Twitch</button><p>'+(current?current+' channels imported on this PC. ':'')+'You can also import the list manually. Imported names are stored locally and checked through IVR.</p><button class=box id=importNow>'+I('users')+(current?'Update imported list':'Import manually')+'</button>'+(current?'<button class=box id=clearList>Remove imported list</button>':''))
 $('#importNow').onclick=()=>{
 if(!bridge)return toast('Open Relay Desktop to import your channels.')
 dialog.close();bridge.postMessage('sync-following')
 }
 $('#advancedSync').onclick=()=>{authorizeApi();$('#begin')?.click()}
 if(current)$('#clearList').onclick=()=>{delete pref.importedFollows;save();resetFollowing();dialog.close();browse('following')}
}
$('.tw').onclick=e=>{e.preventDefault();connect()}
resetFollowing()

