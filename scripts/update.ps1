# update.ps1 - Update dependencies and rebuild
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $ProjectRoot "backend")
& ".\.venv\Scripts\pip.exe" install -r requirements.txt --upgrade
Set-Location (Join-Path $ProjectRoot "frontend")
npm install
npm run build
Write-Host "Update complete." -ForegroundColor Green
