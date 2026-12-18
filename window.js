const desktopGroup=$('#desktopButtons'),whole=$('#roomFull'),sizeButton=$('#resizeWindow')
function labelWindow(b,name,icon){
 b.title=name;b.setAttribute('aria-label',name);b.innerHTML=I(icon)
}
function setSizeIcon(large){document.body.classList.toggle("maximized",large);labelWindow(sizeButton,large?'Restore down':'Maximize',large?'copy':'square');sizeButton.title+=' · Right-click to move to a display'}
sizeButton.oncontextmenu=e=>{e.preventDefault();controlWindow('screens')}
window.chrome?.webview?.addEventListener('message',e=>{
 if(!Array.isArray(e.data?.screens))return
 modal('Move Relay to a display','<div id=screenList></div>')
 e.data.screens.forEach((screen,index)=>{
  const b=button($('#screenList'),'Move to display '+(index+1),screen.current?'check':'monitor',()=>{dialog.close();controlWindow('screen:'+index)})
  b.className='box'
  b.append('Display '+(index+1)+' · '+screen.width+' × '+screen.height+(screen.primary?' · Main':''))
  b.disabled=screen.current
 })
})
function updateFull(){
 let active=document.fullscreenElement===document.documentElement
 labelWindow(whole,active?'Exit fullscreen':'Fullscreen room',active?'shrink':'expand')
}
async function controlWindow(op){
 try{
 if(op!=='state'&&document.fullscreenElement)await document.exitFullscreen()
 if(window.chrome?.webview){window.chrome.webview.postMessage(op);return}
 }catch{if(op==='state')return}
 if(op==='state')return
 toast('Launch Relay Desktop to use window controls.')
}
whole.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use F11 for fullscreen.')}}
document.addEventListener('fullscreenchange',updateFull)
$('#minWindow').onclick=()=>controlWindow('minimize')
sizeButton.onclick=()=>controlWindow('toggle')
$('#closeWindow').onclick=()=>controlWindow('close')
let windowUpdate
function refreshSize(){
 clearTimeout(windowUpdate)
 windowUpdate=setTimeout(()=>{if(!document.hidden&&!document.fullscreenElement)controlWindow('state')},220)
}
window.addEventListener('resize',refreshSize)
window.addEventListener('focus',refreshSize)
window.chrome?.webview?.addEventListener('message',e=>{if(e.data==='large'||e.data==='normal')setSizeIcon(e.data==='large');if(e.data==='float-error')toast('Unable to open the floating player.')})
updateFull();setSizeIcon(false);refreshSize()
if(window.chrome?.webview){
 for(const dir of ['n','s','e','w','ne','nw','se','sw']){
  let edge=document.createElement('div')
  edge.className='grip'
  edge.style.cursor=dir+'-resize'
  let x=dir.includes('w')?'left':'right',y=dir.includes('n')?'top':'bottom'
  edge.style[x]=edge.style[y]='0px'
  edge.style.width=dir.length===2?'11px':dir==='s'||dir==='n'?'100%':'5px'
  edge.style.height=dir.length===2?'11px':dir==='e'||dir==='w'?'100%':'5px'
  edge.onpointerdown=e=>{if(!e.button)window.chrome.webview.postMessage('size:'+dir)}
  document.body.append(edge)
 }
}
window.popRelay=n=>{
 if(!window.chrome?.webview)return toast('Launch Relay Desktop to float a player.')
 window.chrome.webview.postMessage('float:'+n.toLowerCase())
}
window.relayPipAll=play=>window.chrome?.webview?.postMessage(play?'float-play':'float-stop')
