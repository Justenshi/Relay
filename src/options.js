const groups={
Performance:[
['adaptive','Adaptive performance','Simplify glass and motion under sustained load. Keeps your video quality setting.'],
['eco','Eco mode','Reduce visual effects and idle monitoring. Keep stream quality unchanged.'],
['background','Lower quality outside focus','Optional. Limit other streams to 360p during focus or fullscreen. Restore their quality when you return to the grid.'],
['cap','Active player limit','Extra streams stay as previews. Click one to give it priority.',{0:'Unlimited',1:'1 player',2:'2 players',3:'3 players',4:'4 players',6:'6 players',8:'8 players'}],
['quality','Preferred video quality','Use the nearest available lower resolution when possible.',{0:'Twitch Auto',160:'160p',360:'360p',480:'480p',720:'720p',1080:'1080p'}],
['sleep','Pause when minimized','Unload videos and chat while the window is hidden.'],
['meter','Resource monitor','Show a shortcut to resource usage and video FPS.'],
['interval','Sample interval','Longer intervals reduce monitoring overhead.',{2:'2 seconds',5:'5 seconds',10:'10 seconds'}]],
Playback:[
['normalize','Volume normalization','Reduce loud peaks across room players. Never boosts above your chosen volume.'],
['peek','Twitch live previews','Hover a live thumbnail for a muted preview.'],
['memory','Layout memory','Recall arrangements for up to 20 channel groups.'],
['recentEnabled','Recently watched','Store up to 40 room entries on this PC.'],
['followAlerts','Followed channels going live','Check Twitch every two minutes while Relay is open. Connect Twitch to receive alerts.'],
['liveAlerts','Favorite live alerts','Notify me when a starred channel goes live while Relay is running. Status checks use IVR every two minutes.'],
['restore','Restore channels on launch','Reopen the previous room automatically.'],
['startPaused','Start in preview mode','Wait for Play all before loading restored videos.'],
['volume','Starting volume','Applies when you unmute a new player.',{10:'10%',25:'25%',40:'40%',60:'60%',80:'80%',100:'100%'}],
['solo','One audible channel','Unmuting from the channel bar silences the other players.'],
['wheel','Scroll to adjust volume','Use the mouse wheel over a speaker button.'],
['follow','Chat follows focus','Switch the open chat when you focus a stream.']],
Motion:[['motion','Motion level','Control transitions and visual effects.',{0:'Off',1:'Reduced',2:'Balanced',3:'Cinematic'}]],
Appearance:[
['lightCast','Ambient lighting','Use colors from the active preview image when available.'],
['minimal','Minimal mode','Compact navigation with icon labels on hover.'],
['scale','Interface scale','Adjust controls and text.',{90:'Compact',100:'Standard',110:'Large'}],
['liveTint','Live frosted stream controls','Tint and blur the moving video behind each control bar.'],
['hideBars','Auto-hide stream controls','Hover at the lower edge of a stream to reveal its controls.'],
['ambient','Ambient glow','Soft light around the audible video or focused player.'],
['depth','Raised glass buttons','Switch off for flat controls and a simpler search bar.'],
['skin','Color theme','Sets default colors. Custom accents and backgrounds take priority.',{0:'Chrome',1:'Black cherry',2:'Polar night',3:'Jade mist',4:'Afterglow',5:'Twitch',6:'YouTube',7:'TikTok',8:'Auto · platform',9:'Compact Glass',10:'OLED Black'}],
['art','Glass theme','Show the Relay wallpaper and translucent panels.'],
['glass','Frosted controls','Tint each control bar with the channel preview.'],
['wordmark','Relay lettering','Adjust the opacity on the empty room background.',{0:'Hidden',30:'30%',65:'65%',85:'85%',100:'100%'}],
['edge','Sidebar edge handle','Reveal a handle on hover to reopen the last sidebar.'],
['shortcuts','Keyboard shortcuts','Use / for search, M for mute and Esc to exit focus.'],
['cols','Grid columns','Auto fits the layout to the number of streams.',{0:'Auto',1:'One',2:'Two',3:'Three',4:'Four'}]],
Rewards:[
['dropAlerts','New Drops campaigns','Show a Windows alert when a new campaign appears during refresh.'],
['automatic','Refresh listings','Check public listings every ten minutes.'],
['alerts','New badge alerts','Show a Windows alert when a free watch badge appears.'],
['paid','Subscription badges','Include the separate paid tab and paid favorites.']]
}
groups.Updates=[
['autoCheck','Check on launch','Look for a signed update when Relay opens.'],
['autoFetch','Download automatically','Download verified updates in the background.'],
['onExit','Install when closing','Install a downloaded update on normal exit without reopening Relay.'],
['betaBuild','Include beta releases','Try newer preview builds. Returning to stable never downgrades Relay.']]
const defaults={motion:pref.reduce?1:2,scale:100,glassLevel:55,wallBlur:12,wallDim:55,memory:true,recentEnabled:true,peek:true,adaptive:true,liveTint:true,skin:9,autoCheck:true,autoFetch:false,onExit:false,betaBuild:false,hideBars:false,background:false,liveAlerts:false,presets:[],cap:0,quality:0,sleep:false,meter:true,interval:2,restore:true,startPaused:false,volume:60,art:true,depth:true,wordmark:65,solo:false,wheel:true,follow:true,glass:true,edge:true,shortcuts:true,automatic:true,alerts:true,paid:true}
defaults.followAlerts=true;defaults.dropAlerts=true
for(let [k,v] of Object.entries(defaults))pref[k]??=v
if(!pref.continuousV1)Object.assign(pref,{continuousV1:true,eco:false,cap:0,sleep:false})
if(!pref.compactV7){if(pref.skin===0)pref.skin=9;pref.compactV7=true;localStorage.relay=JSON.stringify(pref)}
if(!pref.efficiencyV2){pref.eco=true;pref.efficiencyV2=true;localStorage.relay=JSON.stringify(pref)}
paused=pref.startPaused
let priority='', permitted=null
function allocate(){
let limit=pref.cap
if(!limit){permitted=null;return}
let eligible=[...rooms.values()].filter(r=>!window.floatingTiles?.has(r.n))
let score=r=>r.n===focus?5:r.n===priority?4:(!r.silent?2:0)+(r.player?1:0)
permitted=new Set(eligible.sort((a,b)=>score(b)-score(a)).slice(0,limit))
}
function backgroundStream(r){
 const active=document.fullscreenElement?.dataset.n||focus
 if(window.busyRoom&&rooms.size>1&&r.n!==(active||pref.primary||[...rooms.values()].find(x=>!x.silent)?.n||rooms.keys().next().value))return true
 return !!(pref.background&&active&&active!==r.n)
}
function updateQuality(){
 for(let r of rooms.values())if(r.ready&&!!r.lowered!==backgroundStream(r))prefer(r)
}
document.addEventListener('fullscreenchange',updateQuality)
function prefer(r){if(/^(yt|tt):/.test(r.n))return;
if(!r.ready)return
let p=r.player,options=p.getQualities()||[]
let lower=backgroundStream(r)
if(lower&&!r.lowered)r.restoreQuality=p.getQuality?.()
let original=r.lowered&&!lower?r.restoreQuality:null
r.lowered=lower
if(original&&original!=='auto'&&options.some(x=>x.group===original)){p.setQuality(original);return}
let quality=lower?Math.min(pref.quality||360,360):pref.quality
if(!quality){p.setQuality?.('auto');return}
let list=options.map(x=>x.group).filter(n=>/^\d+p/.test(n)).sort((a,b)=>parseInt(a)-parseInt(b))
let target=list.filter(n=>parseInt(n)<=quality).pop()||list[0]
if(target)p.setQuality(target)
}
function configure(page='Performance'){

modal('Settings · Relay __RELAY_VERSION__','<div class="tabs choices">'+Object.keys(groups).map(k=>'<button data-group="'+k+'" class="'+(k===page?'chosen':'')+'">'+k+'</button>').join('')+'</div><div id=options></div><div class=row id=actions></div>')
dialog.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>configure(b.dataset.group))
for(let [key,title,note,list] of groups[page]){
let label=el('label','setting row')
label.innerHTML='<span class=fill>'+title+'<small>'+note+'</small></span>'
let c=el(list?'select':'input');c.id='opt-'+key
if(list){for(let [v,s] of Object.entries(list))c.add(new Option(s,v));c.value=pref[key]}
else {c.type='checkbox';c.checked=pref[key]}
label.append(c);$('#options').append(label)
c.onchange=()=>{
pref[key]=list?Number(c.value):c.checked
if(key==='motion')pref.reduce=pref.motion<2
if(key==='adaptive')startMonitor()
if(key==='recentEnabled'&&!pref[key])pref.recent=[]
if(key==='memory'&&!pref[key])pref.layouts=[]
if(key==='peek'&&!pref[key])window.stopLivePeek?.()
save()
if(key==='cols'){pref.primary="";pref.locks=[];pref.freeLayout=null;save()}
if(key==='quality')for(let r of rooms.values()){r.restoreQuality=null;prefer(r)}
if(key==='liveAlerts'||key==='followAlerts')window.restartAlerts()
if(key==='eco')startMonitor()
if(key==='paid'){if(!pref.paid&&tab==='subs')$('#free').click();if(pref.paid)refresh();render()}
if(key==='automatic'&&pref.automatic)refresh()
if(key==='meter'||key==='interval')startMonitor()
edgeState();layout();if(key==='skin'){glassTone();window.syncBackground?.()}
}}
if(page==='Appearance')window.appearanceExtras?.();let area=$('#actions');if(page==='Updates')window.updatePane?.()
if(page==='Performance'){area.innerHTML='<button class=box id=low>Save power at current quality</button><button id=detail>View usage</button>'
$('#low').onclick=()=>{Object.assign(pref,{eco:true,sleep:false,cap:0,background:false,interval:5});save();layout();startMonitor();configure()}
$('#detail').onclick=()=>{if(!pref.meter){pref.meter=true;save();startMonitor()}showMonitor()}}
if(page==='Rewards'){area.innerHTML='<button id=reset class=box>Restore hidden rewards</button>'+link(tw+'drops/campaigns','Official campaigns')
$('#reset').onclick=()=>{pref.hidden=[];save();render();dialog.close()}}
if(page==='Playback'){
 area.innerHTML='<button class=box id=testAlert>Test notification</button>'+link('https://betterttv.com/','BetterTTV for Twitch')
 const audio=el('button','box');audio.textContent='Audio mixer';audio.onclick=()=>{dialog.close();window.openRelayMixer()};area.prepend(audio)
 $('#testAlert').onclick=()=>{
   bridge?.postMessage('test-alert')
   $('#testAlert').textContent=bridge?'Check Windows notifications':'Desktop only'
 }
}
}
$('#settings').onclick=()=>configure()
document.addEventListener('visibilitychange',()=>{if(pref.sleep)layout()})




