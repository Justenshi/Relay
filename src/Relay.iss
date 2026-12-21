#define Version GetFileVersion("..\outputs\Relay.exe")
[Setup]
#ifdef TestSetup
AppId=RelayIsolatedTest4C0E56
AppName=Relay installer test
DefaultDirName={src}\installed
OutputDir=installer-test
#else
AppId={{BC7064CA-0622-4ED6-9A2D-3252C26D5714}
AppName=Relay
DefaultDirName={localappdata}\Programs\Relay
OutputDir=..\outputs
AppMutex=Local\RelayNative48643
#endif
AppVersion={#Version}
AppPublisher=Relay
VersionInfoVersion={#Version}
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputBaseFilename=RelaySetup
SetupIconFile=Relay.ico
UninstallDisplayIcon={app}\Relay.exe
DisableProgramGroupPage=yes
DisableDirPage=yes
WizardStyle=modern
CloseApplications=no
Compression=lzma2
SolidCompression=yes
[Files]
Source: "NAudio.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "Patch.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "Relay.ico"; DestDir: "{app}"; DestName: "Relay-160.ico"; Flags: ignoreversion
Source: "..\outputs\Relay.exe"; DestDir: "{app}"
Source: "README.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "Lucide.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "Manrope.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "WebView2-License.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "WebView2-Notices.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "Artwork.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "Resvg.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
#ifndef TestSetup
[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"
[Icons]
Name: "{autoprograms}\Relay"; Filename: "{app}\Relay.exe"; IconFilename: "{app}\Relay-160.ico"
Name: "{autodesktop}\Relay"; Filename: "{app}\Relay.exe"; IconFilename: "{app}\Relay-160.ico"; Tasks: desktopicon
[Run]
Filename: "{app}\Relay.exe"; Flags: nowait skipifnotsilent; Check: RelaunchRelay
Filename: "{app}\Relay.exe"; Description: "Launch Relay"; Flags: postinstall nowait skipifsilent
#endif
[Code]
function RelaunchRelay: Boolean;
var i: Integer;
begin
  Result := False;
  for i := 1 to ParamCount do if ParamStr(i) = '/RELAYLAUNCH' then Result := True;
end;
procedure CurPageChanged(CurPageID: Integer);
begin
  if (CurPageID = wpReady) and FileExists(ExpandConstant('{app}\Relay.exe')) then
  begin
    WizardForm.ReadyLabel.Caption := 'Update Relay in place and keep your saved room and preferences.';
    WizardForm.NextButton.Caption := 'Update';
  end;
end;
