;(()=>{
 let active=null
 function stop(){
  if(!active)return
  const a=active;active=null
  clearTimeout(a.timer)
  a.dead=true
  a.player?.destroy?.()
  a.layer?.remove();a.slider?.remove()
  a.thumb.style.visibility=''
  a.thumb.classList.remove('ytPreviewing')
 }
 window.stopYtHover=stop
 window.ytHover=(thumb,n)=>{
  if(!/^yt:[\w-]{11}$/.test(n))return
  const card=thumb.parentElement
  function begin(pinned){
   if(active?.thumb===thumb){
    if(pinned){stop();}else return
   }else stop()
   const a={thumb,pinned};active=a
   const layer=document.createElement('div')
   layer.className='ytPreviewLayer'+(pinned?' pinned':'')
   a.layer=layer
   const mount=document.createElement('div')
   layer.append(mount)
   card.append(layer)
   thumb.classList.add('ytPreviewing')
   let level=Math.max(0,Math.min(100,Number(pref.previewVolume??15)))
   if(pinned){
    const row=el('label','previewVolume'),range=el('input'),out=el('output')
    range.type='range';range.min=0;range.max=100;range.value=level;range.setAttribute('aria-label','Preview volume')
    row.innerHTML=I('volume-2');row.append(range,out);out.textContent=level+'%'
    range.oninput=()=>{level=+range.value;out.textContent=level+'%';pref.previewVolume=level
      a.player?.setVolume?.(level);if(level)a.player?.unMute?.();else a.player?.mute?.()}
    range.onchange=save;card.insertBefore(row,thumb.nextSibling);a.slider=row
    thumb.style.visibility='hidden'
    const close=document.createElement('button')
    close.type='button';close.className='ytPreviewClose';close.textContent='×';close.setAttribute('aria-label','Close video preview')
    close.onclick=e=>{e.stopPropagation();stop();thumb.focus()}
    layer.append(close)
   }
   youtubeApi().then(YT=>{
    if(a.dead||!layer.isConnected)return
    a.player=new YT.Player(mount,{videoId:n.slice(3),width:'100%',height:'100%',
     playerVars:{autoplay:0,playsinline:1,controls:pinned?1:0,origin:location.origin},
     events:{onReady:e=>{if(a.dead)return;e.target.mute();if(pinned){e.target.setVolume?.(level);if(level)e.target.unMute?.()};e.target.playVideo()},
      onError:()=>{if(active===a){stop();if(pinned)toast('This video cannot be previewed here.')}}}})
   }).catch(()=>{if(active===a)stop()})
  }
  thumb.addEventListener('pointerenter',e=>{if(pref.devHover)return;
   if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches||active?.pinned)return
   if(active?.thumb===thumb)return
   stop()
   const a={thumb}
   active=a
   a.timer=setTimeout(()=>{if(active===a){active=null;begin(false)}},700)
  })
  thumb.addEventListener('pointerleave',()=>{if(active?.thumb===thumb&&!active.pinned)stop()})
  thumb.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();begin(true)},true)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('blur',()=>{if(!active?.pinned)stop()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.stopImmediatePropagation();const t=active.thumb;stop();t.focus()}},true)
})()

