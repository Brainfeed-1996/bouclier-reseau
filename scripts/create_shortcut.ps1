# create_shortcut.ps1 - Create "Launch Bouclier Reseau" desktop shortcut
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ScriptsDir  = $PSScriptRoot
$WshShell = New-Object -ComObject WScript.Shell
$Desktop  = [Environment]::GetFolderPath("Desktop")
$Shortcut = $WshShell.CreateShortcut((Join-Path $Desktop "Launch Bouclier Reseau.lnk"))
$Shortcut.TargetPath = "powershell.exe"
$Shortcut.Arguments  = "-ExecutionPolicy Bypass -File `"$ScriptsDir\run.ps1`""
$Shortcut.WorkingDirectory = $ProjectRoot
$Shortcut.IconLocation = "shell32.dll,21"
$Shortcut.Description = "Launch Bouclier Reseau"
$Shortcut.Save()
Write-Host "Shortcut created." -ForegroundColor Green
