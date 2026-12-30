;(()=>{
const head=$('header'), bar=$('section>nav'), tabs=$('#sections')
bar.prepend(...['navigation','transport','roomMixer','presets'].map(id=>$('#'+id)).filter(Boolean))
head.querySelector('form').before(tabs)
$('#watch').insertAdjacentHTML('afterbegin',I('monitor'))
const dock=el('div');dock.id='compactDock'
for(const id of ['chatToggle','forYouToggle','side','hub-inventory','hub-notifications'])if($('#'+id))dock.append($('#'+id))
dock.append($('.sidebarSwitch'))
button(dock,'Close panel','x',()=>panel(lastPanel))
const toggle=button(head,'Toggle panel','panel-right',()=>panel(lastPanel))
toggle.id='panelToggle';$('#settings').before(toggle)
window.syncCompactDock=()=>{
 const target=!chat.hidden?chat:!aside.hidden?aside:head
 const closed=target===head
 if(dock.parentNode!==target){window.closeCompactDrawer?.();
  if(closed)toggle.before(dock);else target.prepend(dock)
 }
 toggle.title=(closed?'Open ':'Close ')+(lastPanel==='channels'?'For You':lastPanel)+' panel'
 toggle.setAttribute('aria-label',toggle.title)
 toggle.setAttribute('aria-expanded',!closed)
 const icon=document.body.classList.contains('sidebarLeft')?'panel-left':'panel-right'
 if(toggle.dataset.icon!==icon){toggle.dataset.icon=icon;toggle.innerHTML=I(icon)}
}
syncCompactDock()
const heading=el('h2','roomHeading');heading.textContent='Watch room';bar.prepend(heading)
window.compactFilters=which=>{
 if(!$('#savedTab'))return
 let tabs=$('#savedTab').parentElement
 tabs.append($('#savedTab'))
 if(account&&$('#every')){
 let auto=el('button');auto.id='autoOnly';auto.textContent='Auto-add';tabs.append(auto)
 auto.onclick=()=>{
  if(mode!=='following'||followLive){followLive=false;browse('following');return $('#autoOnly')?.click()}
  $('#every').classList.remove('chosen');$('#autoOnly').classList.add('chosen');paintGrid()
 }
 }
 const filters=el('div','cgFilters'),head=$('.dirHead')
 head.after(filters);filters.hidden=true
 for(let item of [head.querySelector('.field'),$('#tagFilter'),$('#reloadGrid')])if(item)filters.append(item)
 const btn=button(head,'Filters','sliders-horizontal',()=>{filters.hidden=!filters.hidden;btn.setAttribute('aria-expanded',!filters.hidden);if(!filters.hidden)$('#findWithin').focus()})
 btn.className='box';btn.append(' Filters');tabs.after(btn)
}
const colors=['207,218,234','252,114,151','121,184,255','100,230,191','255,173,104','174,116,255','255,79,99','60,237,232','194,151,255','194,151,255']
window.glassTone=()=>{
 let n=pref.skin
 if(+n===8){
 let key=focus||[...rooms.values()].find(r=>!r.silent)?.n||rooms.keys().next().value||''
 let source=document.body.dataset.platform
 n=mode==='watch'?(key.startsWith('yt:')?6:key.startsWith('tt:')?7:5):source==='youtube'?6:source==='tiktok'?7:5
 }
 const raw=pref.accent||(n===10?'220,220,225':colors[n]||colors[9])
 const rgb=raw.split(',').map(Number)
 function luminance(c){return c.reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*Math.pow((x/255+.055)/1.055,2.4),0)}
 let ink=rgb
 for(let i=1;i<=20&&luminance(ink)<.43;i++)ink=rgb.map(x=>Math.round(x+(255-x)*i/20))
 const root=document.documentElement
 for(const [key,value] of [['--tone',raw],['--cg',ink.join(',')]])if(root.style.getPropertyValue(key)!==value)root.style.setProperty(key,value)
 const picker=document.getElementById('accentPicker')
 if(picker)picker.value='#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')
}
new MutationObserver(glassTone).observe(document.body,{attributes:true,attributeFilter:['data-platform','data-skin']})
glassTone()
})()

