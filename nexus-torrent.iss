; Nexus Torrent — Inno Setup Installer Script
; Requires Inno Setup 6+ (https://jrsoftware.org/isdl.php)
;
; Build: ISCC.exe nexus-torrent.iss

#define MyAppName "Nexus Torrent"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "The NEXUS Foundation"
#define MyAppURL "https://github.com/nexusfoundation/nexus-torrent"
#define MyAppExeName "start.bat"

[Setup]
AppId={{B8F7A3D2-9E4C-4F6B-8A1D-5C3E7F9B2A6D}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputBaseFilename=NexusTorrent-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
CloseApplications=no
DisableWelcomePage=no
;SetupIconFile=public\favicon.ico

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a &desktop shortcut"; GroupDescription: "Additional icons:"; Flags: checkedonce

[Files]
Source: "server.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "package.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "package-lock.json"; DestDir: "{app}"; Flags: ignoreversion
Source: ".env.example"; DestDir: "{app}"; Flags: ignoreversion
Source: "install.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "start.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "lib\*.js"; DestDir: "{app}\lib"; Flags: ignoreversion
Source: "public\index.html"; DestDir: "{app}\public"; Flags: ignoreversion
Source: "public\css\style.css"; DestDir: "{app}\public\css"; Flags: ignoreversion
Source: "public\js\index.js"; DestDir: "{app}\public\js"; Flags: ignoreversion

[Dirs]
Name: "{app}\downloads"; Permissions: users-modify
Name: "{app}\node_modules"

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; Comment: "Launch Nexus Torrent"
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{commondesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; Tasks: desktopicon; Comment: "Launch Nexus Torrent"

[Run]
Filename: "{app}\install.bat"; Description: "Install npm dependencies"; Flags: runhidden postinstall waituntilterminated; StatusMsg: "Installing npm dependencies (this may take a minute)..."
Filename: "{app}\{#MyAppExeName}"; Description: "Launch {#MyAppName}"; Flags: nowait postinstall skipifsilent; WorkingDir: "{app}"

[UninstallRun]
Filename: "{cmd}"; Parameters: "/c rmdir /s /q ""{app}\node_modules"""; Flags: runhidden

[Code]
function IsNodeInstalled: Boolean;
var
  ResultCode: Integer;
begin
  Result := Exec('where', 'node', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  if not Result then
    Result := Exec('node', '--version', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Result := Result and (ResultCode = 0);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    if not IsNodeInstalled then
    begin
      SuppressibleMsgBox(
        'Nexus Torrent requires Node.js 18 or later to run.' + #13#10 +
        'Please download it from https://nodejs.org' + #13#10#13#10 +
        'After installing Node.js, re-run this installer or manually run install.bat.',
        mbInformation, MB_OK, MB_OK);
    end;
  end;
end;
