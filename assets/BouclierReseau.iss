[Setup]
AppName=Bouclier Reseau
AppVersion=1.1.1
AppPublisher=Xavier
DefaultDirName={pf}\Bouclier Reseau
DefaultGroupName=Bouclier Reseau
AllowNoIcons=yes
OutputDir=C:\Users\Scott_Adams\Documents\Pour_Xavier\Bouclier_Reseau
OutputBaseFilename=BouclierReseau-Setup-1.1.1
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin
InstallIcon=C:\Users\Scott_Adams\Documents\Pour_Xavier\Bouclier_Reseau\dist\BouclierReseau.exe

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "C:\Users\Scott_Adams\Documents\Pour_Xavier\Bouclier_Reseau\dist\BouclierReseau.exe"; DestDir: "{app}"; Flags: ignoreversion


[Icons]
Name: "{group}\Bouclier Reseau"; Filename: "{app}\BouclierReseau.exe"
Name: "{autodesktop}\Bouclier Reseau"; Filename: "{app}\BouclierReseau.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\BouclierReseau.exe"; Description: "{cm:LaunchProgram, Bouclier Reseau}"; Flags: nowait postinstall skipifsilent
