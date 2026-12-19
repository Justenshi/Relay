$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
./package.ps1 -TestSetup
$dir="$PWD\installer-test\installed"
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RelayIsolatedTest4C0E56_is1'
function Invoke-SetupCheck($path,$options){
 $result=Start-Process -FilePath $path -WindowStyle Hidden -ArgumentList "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART $options" -Wait -PassThru
 if ($result.ExitCode -ne 0){throw "Setup failed $($result.ExitCode)"}
}
foreach ($phase in 'Install','Update'){
 Invoke-SetupCheck "$PWD\installer-test\RelaySetup.exe" "/DIR=""$dir"""
 if((Get-FileHash "$dir\Relay.exe").Hash -ne (Get-FileHash ../outputs/Relay.exe).Hash){throw 'Version mismatch'}
 if(!(Test-Path $key)){throw 'Missing Windows registration'}
 if(@(Get-ChildItem "$dir\unins*.exe").Count -ne 1){throw 'Duplicate uninstallers'}
 Write-Output "$phase passed $((Get-ItemProperty $key).DisplayVersion)"
}
Invoke-SetupCheck "$dir\unins000.exe" ''
if((Test-Path "$dir\Relay.exe") -or (Test-Path $key)){throw 'Uninstall failed'}
Write-Output 'Uninstall passed'
