;(function(){
const key='relay-sidebar-side'
let side=localStorage.getItem(key)==='left'?'left':'right'
const b=el('button','square sidebarSwitch')
b.type='button'
$('#settings').before(b)
function apply(){
 document.body.classList.toggle('sidebarLeft',side==='left')
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M'+(side==='left'?'15':'9')+' 4v16"/></svg>'
 b.title='Move sidebar to '+(side==='left'?'right':'left')
 b.setAttribute('aria-label',b.title);edgeState();for(const id of ['hide','minChat'])$('#'+id).title='Click or drag '+side+' to close'
}
b.onclick=()=>{if(moving||drag)return;side=side==='left'?'right':'left';localStorage.setItem(key,side);apply()}
apply()
})()

