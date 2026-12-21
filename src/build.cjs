require('./icon.cjs')
const fs=require('fs'),read=x=>fs.readFileSync(x,'utf8');
let html=read('index.html').replace('</style>',read('settings.css')+read('glass-theme.css')+read('controls.css')+read('window.css')+read('edge.css')+read('directory.css')+read('discover.css')+read('channels.css')+read('playback.css')+read('studio.css')+read('grid.css')+read('drag.css')+read('transport.css')+read('drawer.css')+read('sidebar.css')+read('youtube.css')+read('hover.css')+read('comments.css')+read('media.css')+read('compact.css')+'</style>').replace('FONTDATA',fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64'));
html=html.replaceAll('LOGODATA',fs.readFileSync('medium.png').toString('base64'))
let sprite='thumbs-up thumbs-down panel-left list-video sliders-horizontal skip-forward bell music palette camera pause grip-vertical picture-in-picture-2 compass users circle-user minus square copy chevron-left chevron-right message-square grid-2x2 gift star plus panels-top-left panel-right leaf volume-x volume-2 maximize-2 minimize-2 external-link x search refresh-cw trophy arrow-up-right radio bookmark clock-3 play circle-pause chevron-down check tv-minimal layers-3 gamepad-2 badge-check settings-2 layout-grid monitor expand shrink circle-help inbox heart menu'.split(' ').map(n=>'<symbol id="i-'+n+'" viewBox="0 0 24 24">'+read('node_modules/lucide-static/icons/'+n+'.svg').split('<svg')[1].split('>').slice(1).join('>').split('</svg>')[0]+'</symbol>').join('');
fs.writeFileSync('ui',html.replace('SPRITE',sprite)+'<script>'+read('options.js')+'\n'+read('ytplayer.js')+'\n'+read('room.js')+'</script><script>'+read('feed.js')+'</script><script>'+read('chat.js')+'\n'+read('monitor.js')+'\n'+read('window.js')+'\n'+read('edge.js')+'\n'+read('directory.js')+'\n'+read('account.js')+'\n'+read('category.js')+'\n'+read('browse.js')+'\n'+read('channels.js')+'\n'+read('discover.js')+'\n'+read('split.js')+'\n'+read('autolive.js')+'\n'+read('studio.js')+'\n'+read('transport.js')+'\n'+read('social.js')+'\n'+read('updates.js')+'\n'+read('sidebar.js')+'\n'+read('hover.js')+'\n'+read('youtube.js')+'\n'+read('drawer.js')+'\n'+read('comments.js')+'\n'+read('media.js')+'\n'+read('mixer.js')+'\n'+read('compact.js')+'\n'+read('library.js')+'</script></html>');






