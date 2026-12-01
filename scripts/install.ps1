# install.ps1 - One-click installation for Bouclier Reseau (Windows 10/11)
# Run as Administrator for full features (firewall, shortcuts, system tray).

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$ScriptsDir  = $PSScriptRoot
$LogDir      = Join-Path $ProjectRoot "logs"
$LogFile     = Join-Path $LogDir "install.log"

if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir | Out-Null }

function Write-Log {
    param([string]$Message, [string]$Color = "White")
    $stamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    $line  = "[$stamp] $Message"
    Write-Host $Message -ForegroundColor $Color
    Add-Content -Path $LogFile -Value $line
}

function Step {
    param([string]$Text)
    Write-Log "==> $Text" "Cyan"
}

function Fail {
    param([string]$Text)
    Write-Log "ERROR: $Text" "Red"
    exit 1
}

# --- Admin check ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Log "Not running as Administrator. Some features (firewall, shortcuts to AllUsers) may be limited." "Yellow"
}

# --- Windows version check ---
Step "Checking Windows version"
$os = Get-CimInstance Win32_OperatingSystem
$build = [int]$os.BuildNumber
if ($build -lt 17763) { Fail "Windows 10 (build >= 17763) or Windows 11 required. Current build: $build" }
Write-Log "Windows OK (build $build)" "Green"

# --- Helper: ensure command ---
function Ensure-Command {
    param([string]$Name, [string]$WingetId, [string]$DownloadUrl)
    if (Get-Command $Name -ErrorAction SilentlyContinue) {
        Write-Log "$Name already installed" "Green"
        return
    }
    Step "Installing $Name"
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        winget install --id $WingetId -e --silent --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0) { Fail "winget failed to install $Name" }
    } else {
        Write-Log "winget not available; please install manually from $DownloadUrl" "Yellow"
        Start-Process $DownloadUrl
        Read-Host "Press Enter after installation completes"
    }
    # refresh PATH
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

Ensure-Command -Name "python"  -WingetId "Python.Python.3.11" -DownloadUrl "https://www.python.org/downloads/"
Ensure-Command -Name "node"     -WingetId "OpenJS.NodeJS.LTS"  -DownloadUrl "https://nodejs.org/en/download/"

# --- Python version check ---
Step "Verifying Python version"
$pyVer = & python --version 2>&1
Write-Log $pyVer "White"
if ($pyVer -notmatch "Python 3\.(1[1-9]|[2-9]\d)") { Fail "Python 3.11+ required" }

# --- Node version check ---
Step "Verifying Node.js version"
$nodeVer = & node --version 2>&1
Write-Log $nodeVer "White"
$nodeMajor = [int]($nodeVer -replace 'v(\d+)\..*','$1')
if ($nodeMajor -lt 20) { Fail "Node.js 20+ required (got $nodeVer)" }

# --- Backend venv ---
Step "Creating Python virtual environment"
Set-Location $BackendDir
if (Test-Path ".venv") { Remove-Item -Recurse -Force ".venv" }
python -m venv .venv
if (-not (Test-Path ".venv\Scripts\python.exe")) { Fail "venv creation failed" }

Step "Installing backend dependencies"
& ".venv\Scripts\python.exe" -m pip install --upgrade pip
& ".venv\Scripts\pip.exe" install -r requirements.txt
if ($LASTEXITCODE -ne 0) { Fail "pip install failed" }

# --- Frontend deps ---
Step "Installing frontend dependencies"
Set-Location $FrontendDir
npm install
if ($LASTEXITCODE -ne 0) { Fail "npm install failed" }

Step "Building frontend"
npm run build
if ($LASTEXITCODE -ne 0) { Fail "frontend build failed" }

# --- Firewall exception ---
Step "Registering Windows Firewall exception (port 8000)"
try {
    New-NetFirewallRule -DisplayName "Bouclier Reseau Backend" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow -ErrorAction Stop | Out-Null
    Write-Log "Firewall rule added" "Green"
} catch {
    Write-Log "Could not add firewall rule (run as admin): $($_.Exception.Message)" "Yellow"
}

# --- Desktop shortcut ---
Step "Creating desktop shortcut"
$WshShell = New-Object -ComObject WScript.Shell
$Desktop  = [Environment]::GetFolderPath("Desktop")
$Shortcut = $WshShell.CreateShortcut((Join-Path $Desktop "Launch Bouclier Reseau.lnk"))
$Shortcut.TargetPath = "powershell.exe"
$Shortcut.Arguments  = "-ExecutionPolicy Bypass -File `"$ScriptsDir\run.ps1`""
$Shortcut.WorkingDirectory = $ProjectRoot
$Shortcut.IconLocation = "shell32.dll,21"
$Shortcut.Description = "Launch Bouclier Reseau"
$Shortcut.Save()
Write-Log "Shortcut created on Desktop" "Green"

Write-Log "Installation complete!" "Green"
Write-Log "Run: .\scripts\run.ps1" "Cyan"
