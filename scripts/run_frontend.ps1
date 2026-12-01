# run_frontend.ps1 - Run frontend in dev mode
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $ProjectRoot "frontend")
Write-Host "Starting frontend dev server..." -ForegroundColor Cyan
npm run dev
