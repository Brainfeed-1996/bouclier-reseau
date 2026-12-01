# run.ps1 - One-click launch for Bouclier Reseau (backend + frontend + tray)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"

function Info($m){ Write-Host $m -ForegroundColor Cyan }
function Ok($m){ Write-Host $m -ForegroundColor Green }
function Warn($m){ Write-Host $m -ForegroundColor Yellow }

# Start backend
Info "Starting backend (uvicorn)..."
Set-Location $BackendDir
$backendProc = Start-Process -FilePath ".\.venv\Scripts\python.exe" -ArgumentList "-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000" -PassThru -WindowStyle Hidden

# Health check
Info "Waiting for backend health..."
$ready = $false
for ($i=0; $i -lt 30; $i++) {
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) { $ready = $true; break }
    } catch { }
    Start-Sleep -Milliseconds 500
}
if (-not $ready) { Warn "Backend not responding yet; continuing anyway" } else { Ok "Backend ready" }

# Start frontend preview
Info "Starting frontend preview..."
Set-Location $FrontendDir
$frontendProc = Start-Process -FilePath "npm" -ArgumentList "run","preview" -PassThru -WindowStyle Hidden

Start-Sleep -Seconds 3
Ok "Opening browser..."
Start-Process "http://localhost:5173"

# Tray icon via pystray (optional)
$trayScript = Join-Path $PSScriptRoot "tray.py"
if (Test-Path $trayScript) {
    Info "Starting system tray icon..."
    Start-Process -FilePath ".\.venv\Scripts\python.exe" -ArgumentList $trayScript -WindowStyle Hidden
}

Write-Host "Press Ctrl+C to stop all services." -ForegroundColor Yellow

try {
    while ($true) {
        if ($backendProc.HasExited -or $frontendProc.HasExited) { break }
        Start-Sleep -Seconds 1
    }
} finally {
    Info "Stopping services..."
    if (-not $backendProc.HasExited) { Stop-Process -Id $backendProc.Id -Force }
    if (-not $frontendProc.HasExited) { Stop-Process -Id $frontendProc.Id -Force }
    Ok "Stopped."
}
