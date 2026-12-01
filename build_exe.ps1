# build_exe.ps1 - Build Bouclier Reseau standalone executable + installer.
#
# Steps:
#   1. Install/refresh Python build dependencies (PyInstaller, pystray, Pillow, pywin32).
#   2. Build the frontend for production (npm run build).
#   3. Run PyInstaller against bouclier.spec (one-file, windowed, UPX, admin manifest).
#   4. Optionally create an Inno Setup installer (if ISCC is present).
#   5. Optionally sign the executable (if signtool is present).
#
# Run from the project root: powershell -ExecutionPolicy Bypass -File build_exe.ps1

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$AssetsDir   = Join-Path $ProjectRoot "assets"
$DistDir     = Join-Path $ProjectRoot "dist"
$SpecFile    = Join-Path $ProjectRoot "bouclier.spec"

function Write-Hdr($m){ Write-Host "==> $m" -ForegroundColor Cyan }
function Write-Ok($m){ Write-Host "   $m" -ForegroundColor Green }
function Write-Warn($m){ Write-Host "   $m" -ForegroundColor Yellow }

# --------------------------------------------------------------------------- #
# Locate a Python interpreter.
# --------------------------------------------------------------------------- #
function Find-Python {
    $candidates = @(
        (Get-Command "py" -ErrorAction SilentlyContinue).Source,
        "C:\Users\Scott_Adams\AppData\Local\Programs\Python\Python313\python.exe",
        (Get-Command "python" -ErrorAction SilentlyContinue).Source,
        (Get-Command "python3" -ErrorAction SilentlyContinue).Source,
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
    if ($candidates.Count -eq 0) { throw "No Python interpreter found." }
    return $candidates[0]
}

$Python = Find-Python
Write-Ok "Python: $Python"

# --------------------------------------------------------------------------- #
# 1. Python build dependencies
# --------------------------------------------------------------------------- #
Write-Hdr "Installing Python build dependencies..."
& $Python -m pip install --upgrade pip >$null 2>&1
& $Python -m pip install pyinstaller pystray pillow pywin32
if ($LASTEXITCODE -ne 0) { throw "Failed to install Python dependencies." }
Write-Ok "Python dependencies installed."

# --------------------------------------------------------------------------- #
# 2. Frontend production build
# --------------------------------------------------------------------------- #
Write-Hdr "Building frontend (production)..."
if (-not (Get-Command "npm" -ErrorAction SilentlyContinue)) { throw "npm is not installed." }
Set-Location $FrontendDir
if (-not (Test-Path "node_modules")) {
    Write-Hdr "Running npm ci..."
    npm ci
} else {
    Write-Hdr "Running npm install..."
    npm install
}
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }
Write-Ok "Frontend built into frontend/dist."

# --------------------------------------------------------------------------- #
# 3. PyInstaller standalone executable
# --------------------------------------------------------------------------- #
Write-Hdr "Running PyInstaller..."
Set-Location $ProjectRoot
if (-not (Test-Path -LiteralPath $SpecFile)) { throw "Spec file not found: $SpecFile" }
if (Test-Path -LiteralPath $DistDir) { Remove-Item -LiteralPath $DistDir -Recurse -Force }
& $Python -m PyInstaller --noconsole --clean $SpecFile
if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed." }

$ExePath = Join-Path $DistDir "BouclierReseau.exe"
if (-not (Test-Path -LiteralPath $ExePath)) {
    # One-folder fallback: locate the exe inside the app folder.
    $candidates = Get-ChildItem -LiteralPath $DistDir -Recurse -Filter "*.exe" | Select-Object -First 1
    if (-not $candidates) { throw "Built executable not found." }
    $ExePath = $candidates.FullName
}
Write-Ok "Executable: $ExePath"

# --------------------------------------------------------------------------- #
# 4. Optional: create an Inno Setup installer
# --------------------------------------------------------------------------- #
$IssScript = Join-Path $ProjectRoot "assets\BouclierReseau.iss"
$InstallerOut = Join-Path $ProjectRoot "BouclierReseau-Setup-1.0.0.exe"

# Determine layout: one-file (exe at dist root) or one-folder (dist/AppName/).
$AppDir = Join-Path $DistDir "BouclierReseau"
$DirFiles = ""
if (Test-Path -LiteralPath $AppDir) {
    $DirFiles = "Source: `"$AppDir\*`"; DestDir: `{app}`; Flags: ignoreversion recursesubdirs createalldirs"
}

# Generate an Inno Setup script referencing the built output.
$iss = @"
[Setup]
AppName=Bouclier Reseau
AppVersion=1.0.0
AppPublisher=Xavier
DefaultDirName={pf}\Bouclier Reseau
DefaultGroupName=Bouclier Reseau
AllowNoIcons=yes
OutputDir=$ProjectRoot
OutputBaseFilename=BouclierReseau-Setup-1.0.0
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin
InstallIcon=$ExePath

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "$ExePath"; DestDir: "{app}"; Flags: ignoreversion
$DirFiles

[Icons]
Name: "{group}\Bouclier Reseau"; Filename: "{app}\BouclierReseau.exe"
Name: "{autodesktop}\Bouclier Reseau"; Filename: "{app}\BouclierReseau.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\BouclierReseau.exe"; Description: "{cm:LaunchProgram, Bouclier Reseau}"; Flags: nowait postinstall skipifsilent
"@
$iss | Set-Content -LiteralPath $IssScript -Encoding UTF8

$Iscc = Get-Command "ISCC" -ErrorAction SilentlyContinue
$IsccPaths = @(
    "C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
    "C:\Program Files\Inno Setup 6\ISCC.exe",
) | Where-Object { Test-Path -LiteralPath $_ }
if ($Iscc -or $IsccPaths.Count -gt 0) {
    $IsccExe = if ($Iscc) { $Iscc.Source } else { $IsccPaths[0] }
    Write-Hdr "Building Inno Setup installer..."
    & $IsccExe /Q $IssScript
    if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $InstallerOut)) {
        Write-Ok "Installer: $InstallerOut"
    } else {
        Write-Warn "Inno Setup installer was not produced."
    }
} else {
    Write-Warn "Inno Setup (ISCC) not found; skipping installer creation."
    Write-Hdr "Inno Setup script written to: $IssScript"
}

# --------------------------------------------------------------------------- #
# 5. Optional: sign the executable
# --------------------------------------------------------------------------- #
$SignTool = Get-Command "signtool" -ErrorAction SilentlyContinue
$SignToolPaths = @(
    "C:\Program Files (x86)\Windows Kits\10\bin\x64\signtool.exe",
    "C:\Program Files (x86)\Windows Kits\10\bin\x86\signtool.exe",
) | Where-Object { Test-Path -LiteralPath $_ }
if ($SignTool -or $SignToolPaths.Count -gt 0) {
    $st = if ($SignTool) { $SignTool.Source } else { $SignToolPaths[0] }
    Write-Hdr "Signing executable..."
    & $st sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 $ExePath
    if ($LASTEXITCODE -eq 0) { Write-Ok "Executable signed." } else { Write-Warn "Signing failed." }
} else {
    Write-Warn "signtool not found; skipping signature (optional)."
}

Write-Ok "Build complete."
