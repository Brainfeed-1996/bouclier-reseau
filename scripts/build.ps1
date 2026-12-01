# build.ps1 - Build production frontend
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $ProjectRoot "frontend")
Write-Host "Building frontend..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -eq 0) { Write-Host "Build successful." -ForegroundColor Green } else { Write-Host "Build failed." -ForegroundColor Red }
