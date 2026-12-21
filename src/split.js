// A resize moves a shared edge. Keep the same neighbors throughout the gesture.
function splitResize(initial,name,dx,dy,corner){
 const out=structuredClone(initial),a=out[name],all=Object.values(out)
 const w=wall.clientWidth-2,h=Math.max(wall.clientHeight-2,...all.map(t=>t.y+t.h))
 if(all.some(t=>t.w<400||t.h<((pref.liveTint||pref.hideBars)?300:350)||t.x<0||t.y<0||t.x+t.w>w+2))return null
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(n)))
 function split(pos,span,other,extent,min,end,delta,reverse){
  if(!delta)return
  const stop=t=>t[pos]+t[span],overlap=(t,b)=>Math.min(t[other]+t[extent],b[other]+b[extent])-Math.max(t[other],b[other])>0
  // Resize a whole band vertically, but only the selected row horizontally.
  const band=pos==='y'?all.filter(t=>Math.abs(t.y-a.y)<3&&Math.abs(t.h-a.h)<3):[a]
  const before=all.filter(t=>!band.includes(t)&&band.some(b=>overlap(t,b))&&stop(t)<=a[pos])
  const after=all.filter(t=>!band.includes(t)&&band.some(b=>overlap(t,b))&&t[pos]>=stop(a))
  const immediate=list=>list.filter(t=>Math.min(Math.abs(stop(t)-a[pos]),Math.abs(t[pos]-stop(a)))<=24)
  const near=immediate(reverse?before:after)
  const far=immediate(reverse?after:before)
  if(!near.length&&(reverse?before:after).length)return
  const sign=reverse?-1:1
  let change=delta*sign
  // When the outer edge reaches the wall, borrow space from the opposite neighbor.
  const free=reverse?a[pos]-2:end-stop(a)
  if(!near.length&&far.length&&change>free){
   const extra=clamp(change-free,0,Math.min(...far.map(t=>t[span]-min)))
   for(const t of band){if(!reverse)t[pos]-=extra;t[span]+=extra}
   for(const t of far){if(reverse)t[pos]+=extra;t[span]-=extra}
   change=free
  }
  change=clamp(change,min-a[span],near.length?Math.min(...near.map(t=>t[span]-min)):free)
  for(const t of band){if(reverse)t[pos]-=change;t[span]+=change}
  for(const t of near){
   if(reverse?initial[name][pos]-(t[pos]+t[span])>24:t[pos]-(initial[name][pos]+initial[name][span])>24)continue
   if(!reverse)t[pos]+=change
   t[span]-=change
  }
 }
 split('x','w','y','h',400,w,dx,corner.includes('w'))
 split('y','h','x','w',(pref.liveTint||pref.hideBars)?300:350,h,dy,corner.includes('n'))
 for(const t of all){
  if(t.x<0||t.y<0||t.x+t.w>w+2||t.y+t.h>h)return null
  if(all.some(b=>b!==t&&t.x+t.w+10>b.x&&b.x+b.w+10>t.x&&t.y+t.h+10>b.y&&b.y+b.h+10>t.y))return null
 }
 return out
}
function freeMove(initial,name,size,x,y){
 const b=wall.getBoundingClientRect()
 const px=x-b.left,py=y-b.top+wall.scrollTop
 const hit=Object.entries(initial).find(([key,t])=>key!==name&&px>=t.x&&px<t.x+t.w&&py>=t.y&&py<t.y+t.h)
 if(hit)return {...initial,[name]:hit[1],[hit[0]]:initial[name]}
 const pos={...size,y:Math.max(2,Math.min(size.y,Math.max(wall.clientHeight,wall.scrollHeight)-size.h-2))}
 const next=packTiles({...initial,[name]:pos},name)
 return Object.values(next).some(t=>t.y+t.h>wall.clientHeight&&Object.values(initial).every(b=>b.y+b.h<=wall.clientHeight))?initial:next
}
