level=>{
 const shorts=location.hostname==='www.youtube.com'
 if(!shorts&&location.hostname!=='www.tiktok.com')return null
 let v=null,max=0
 for(const x of document.querySelectorAll('video')){
  const r=x.getBoundingClientRect()
  const area=(Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))*Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left)))
  if(area>max){max=area;v=x}
 }
 if(!v)return {tikLive:'',isLive:false}
 const root=v.closest('article,[data-e2e="recommend-list-item-container"],[data-e2e="feed-item"]')||v.parentElement?.parentElement?.parentElement
 const url=location.pathname.match(/^\/@([\w.]{1,32})\/live\/?$/)
 const link=root?.querySelector('a[href*="/live"]')?.pathname.match(/^\/@([\w.]{1,32})\/live\/?$/)
 const handle=url?.[1]||link?.[1]||''
 const live=!shorts&&!!(handle||root?.querySelector('[data-e2e="live-badge"],[data-e2e="live-card"],[data-e2e="live-preview"]')||location.pathname==='/live'&&v.duration===Infinity)
 const prev=window.relayLevel
 if(prev&&(prev.video!==v||!shorts&&!live)){
  prev.video.volume=prev.volume;prev.video.muted=prev.muted;window.relayLevel=null
 }
 if(shorts||live){
  const state=window.relayLevel??={video:v,volume:v.volume,muted:v.muted}
  if(state.level!==level||state.src!==v.currentSrc||v.volume!==level/100){
   v.volume=level/100;v.muted=level===0;state.level=level;state.src=v.currentSrc
  }
 }
 return {tikLive:handle,isLive:live}
}
