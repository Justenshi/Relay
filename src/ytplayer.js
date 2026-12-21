let youtubeApiPromise
function youtubeApi(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!youtubeApiPromise)youtubeApiPromise=new Promise((resolve,reject)=>{
  const previous=window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady=()=>{previous?.();resolve(window.YT)}
  const script=document.createElement('script')
  script.src='https://www.youtube.com/iframe_api'
  script.onerror=()=>{youtubeApiPromise=null;reject(new Error('YouTube unavailable'))}
  document.head.append(script)
 })
 return youtubeApiPromise
}
function youtubePlayer(mount,r,onReady){
 let native,dead=false,volume=r.volume,muted=true,holding=false
 const facade={
  isPaused:()=>native?.getPlayerState?.()!==1,getCurrentTime:()=>native?.getCurrentTime?.()||0,
  seekTo:t=>native?.seekTo?.(Math.max(0,Number(t)||0),true),
  play:()=>{holding=false;native?.playVideo?.()},
  pause:()=>{holding=true;native?.pauseVideo?.()},
  setVolume:v=>{volume=v;native?.setVolume?.(v*100)},
  getVolume:()=>native?.getVolume?native.getVolume()/100:volume,
  setMuted:v=>{muted=v;if(native?.mute) v?native.mute():native.unMute()},
  getMuted:()=>native?.isMuted?native.isMuted():muted,
  getQualities:()=>[],
  getPlaybackStats:()=>({}),
  destroy:()=>{dead=true;native?.destroy?.()}
 }
 youtubeApi().then(YT=>{
  if(dead)return
  native=new YT.Player(mount,{videoId:r.n.slice(3),width:'100%',height:'100%',
   playerVars:{start:Math.floor(r.floatTime??window.ytResume?.(r.n)??0),autoplay:pref.ytDetails?.[r.n]?.live?1:0,playsinline:1,origin:location.origin},
   events:{
    onReady:e=>{
     if(dead)return
     native=e.target;
     if(native.getVideoData?.()?.isLive&&pref.ytDetails){(pref.ytDetails[r.n]??={}).live=true;window.syncComments?.()}
     window.ytRemember?.(r.n,native.getVideoData?.().title)
     facade.setVolume(volume);facade.setMuted(muted)
     const resume=r.floatTime??window.ytResume?.(r.n);delete r.floatTime
     if(resume>0&&pref.ytDetails?.[r.n]?.live)facade.seekTo(resume)
     onReady()
     if(holding)facade.pause()
    },
    onStateChange:e=>{if(!dead&&e.data===3)window.devPlayerEvent?.(r,'buffering',0);
     if(dead)return
     if(e.data===1)r.started=true
     if(e.data===0){r.ended=true;window.ytEnded?.(r.n)}else if(e.data===1)r.ended=false
    },
    onError:e=>{if(!dead)window.devPlayerEvent?.(r,'error',e.data);if(!dead)toast('YouTube cannot play this video here')}
   }})
 }).catch(()=>{if(!dead)toast('YouTube player unavailable')})
 return facade
}
