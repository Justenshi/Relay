(()=>{
 if(window!==top||location.hostname!=='www.youtube.com')return
 const proto=HTMLMediaElement.prototype
 const original=Object.getOwnPropertyDescriptor(proto,'volume')
 let gain=INITIAL_GAIN/100
 const apply=v=>{
  if(!(v instanceof HTMLVideoElement))return
  if(original.get.call(v)!==gain)original.set.call(v,gain)
 }
 // Only this dedicated Shorts document uses the Relay slider.
 Object.defineProperty(proto,'volume',{...original,set(value){
  original.set.call(this,this instanceof HTMLVideoElement?gain:value)
 }})
 for(const event of ['play','playing','loadedmetadata','volumechange','loadstart'])document.addEventListener(event,e=>apply(e.target),true)
 window.relayShortGain=level=>{
  if(!Number.isFinite(level)||level<0||level>100)return
  gain=level/100
  document.querySelectorAll('video').forEach(v=>{apply(v);if(level>0&&v.muted&&!v.paused)v.muted=false})
 }
})()
