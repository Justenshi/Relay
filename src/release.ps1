$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
./build.ps1
./package.ps1
Compress-Archive -Path jitter.cjs,drawer-test.cjs,split.js,drawer.js,drawer.css,Drawer.cs,extract.js,Update.cs,UpdatePublic.xml,updates.js,Relay.cs,Meter.cs,NativeWindow.cs,Surface.cs,Social.cs,Twitch.cs,Import.cs,Verify.cs,window.css,window.js,edge.js,edge.css,directory.js,directory.css,browse.js,discover.js,discover.css,social.js,account.js,category.js,channels.js,channels.css,playback.css,studio.js,studio.css,studio-test.cjs,bar-test.cjs,free-auto.cjs,fit-check.cjs,directory-test.cjs,transport.js,transport.css,grid.css,drag.css,playback-check.cjs,search-test.cjs,follow-test.cjs,motion-test.cjs,Relay.ico,index.html,room.js,feed.js,chat.js,options.js,monitor.js,settings.css,glass-theme.css,chrome.png,Artwork.txt,build.cjs,build.ps1,package.json,package-lock.json,Lucide.txt,Manrope.txt,README.txt,icon.svg,icon.cjs,controls.css,Resvg.txt,WebView2-License.txt,WebView2-Notices.txt,Relay.iss,package.ps1,installer-test.ps1,release.ps1 -DestinationPath ../outputs/Relay-source.zip -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$bundle=[IO.Path]::GetFullPath("$PSScriptRoot/../outputs/Relay-Windows.zip")
$temp=Join-Path $PSScriptRoot ("bundle-"+[guid]::NewGuid().ToString()+".zip")
$zip=[IO.Compression.ZipFile]::Open($temp,'Create')
try {
 $groups=[ordered]@{
    Installer=@('../outputs/RelaySetup.exe')
    Documentation=@('README.txt')
    Licenses=@('Lucide.txt','Manrope.txt','WebView2-License.txt','WebView2-Notices.txt','Artwork.txt','Resvg.txt')
    Assets=@('Relay.ico')
    Portable=@('../outputs/Relay.exe')
    Source=@('../outputs/Relay-source.zip')
 }
 foreach ($group in $groups.Keys) {
   foreach ($file in $groups[$group]) {
     $item=Get-Item -LiteralPath $file
     [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$item.FullName,"$group/$($item.Name)")
   }
 }
} finally { $zip.Dispose() }
Move-Item -LiteralPath $temp -Destination $bundle -Force
