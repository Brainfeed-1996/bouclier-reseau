# uninstall.ps1 - Clean uninstall
$ErrorActionPreference = "Continue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Write-Host "Uninstalling Bouclier Reseau..." -ForegroundColor Cyan
# Remove firewall rule
Remove-NetFirewallRule -DisplayName "Bouclier Reseau Backend" -ErrorAction SilentlyContinue
# Remove venv
$venv = Join-Path $ProjectRoot "backend\.venv"
if (Test-Path $venv) { Remove-Item -Recurse -Force $venv }
# Remove node_modules
$nm = Join-Path $ProjectRoot "frontend\node_modules"
if (Test-Path $nm) { Remove-Item -Recurse -Force $nm }
# Remove desktop shortcut
$sc = Join-Path ([Environment]::GetFolderPath("Desktop")) "Launch Bouclier Reseau.lnk"
if (Test-Path $sc) { Remove-Item -Force $sc }
Write-Host "Uninstall complete." -ForegroundColor Green
