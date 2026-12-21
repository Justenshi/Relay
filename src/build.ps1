param([switch]$Verify)
$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force ../outputs | Out-Null
if (!(Test-Path distribution.key)) {
 $bytes=New-Object byte[] 32
 $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 try {$rng.GetBytes($bytes)} finally {$rng.Dispose()}
 [IO.File]::WriteAllBytes((Join-Path $PSScriptRoot 'distribution.key'),$bytes)
}
foreach($lib in 'naudio.core','naudio.wasapi'){
 if(!(Test-Path "$lib/lib/netstandard2.0/$lib.dll")){
  Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/$lib/2.2.1/$lib.2.2.1.nupkg" -OutFile "$lib.zip"
  Expand-Archive "$lib.zip" $lib -Force
 }
}
node build.cjs
if ($LASTEXITCODE) {throw "UI build failed"}
if (!(Test-Path wv/lib/net462/Microsoft.Web.WebView2.Core.dll)) {
 Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile webview.zip
 Expand-Archive webview.zip wv -Force
}
$extra=@()
$target='../outputs/Relay.exe'
if ($Verify) {$target='Verify.exe';$extra=@('/define:VERIFY','Verify.cs')}
& C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe /nologo /target:winexe /platform:x64 /win32icon:Relay.ico /resource:ui,ui /resource:chrome.png,wallpaper "/out:$target" /reference:System.Web.Extensions.dll /reference:System.Security.dll /reference:wv/lib/net462/Microsoft.Web.WebView2.Core.dll /reference:wv/lib/net462/Microsoft.Web.WebView2.WinForms.dll /resource:wv/lib/net462/Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll /resource:wv/lib/net462/Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll /resource:wv/runtimes/win-x64/native/WebView2Loader.dll,WebView2Loader.dll /resource:extract.js,extract /reference:C:/Windows/Microsoft.NET/Framework64/v4.0.30319/netstandard.dll /reference:naudio.core/lib/netstandard2.0/NAudio.Core.dll /resource:naudio.core/lib/netstandard2.0/NAudio.Core.dll,NAudio.Core.dll /reference:naudio.wasapi/lib/netstandard2.0/NAudio.Wasapi.dll /resource:naudio.wasapi/lib/netstandard2.0/NAudio.Wasapi.dll,NAudio.Wasapi.dll Sound.cs Media.cs Comments.cs YtSession.cs Youtube.cs Drawer.cs /resource:UpdatePublic.xml,public.xml /resource:distribution.key,distribution Update.cs Relay.cs Meter.cs NativeWindow.cs Surface.cs Social.cs Twitch.cs Import.cs @extra
if($LASTEXITCODE){throw "Relay compile failed"}




