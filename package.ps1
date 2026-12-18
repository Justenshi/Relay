param([switch]$TestSetup)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (!(Test-Path compiler/tools/ISCC.exe)) {
 Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/tools.innosetup/6.7.3/tools.innosetup.6.7.3.nupkg' -OutFile compiler.zip
 if ((Get-FileHash compiler.zip).Hash -ne 'F780898E402FF80612CC8D9FCB8C6E02932BD1CB4C900FFDAA31F9341CFB49F4'){throw 'Compiler checksum failed'}
 Expand-Archive compiler.zip -DestinationPath compiler -Force
}
if ((Get-AuthenticodeSignature compiler/tools/ISCC.exe).Status -ne 'Valid'){throw 'Compiler signature invalid'}
$flags=@('/Qp')
if($TestSetup){$flags+='/DTestSetup'}
& ./compiler/tools/ISCC.exe @flags Relay.iss
if ($LASTEXITCODE){throw 'Setup build failed'}
