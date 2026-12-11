# build_exe.ps1 - Build Bouclier Reseau standalone executable + installer.
#
# Run from the project root: powershell -ExecutionPolicy Bypass -File build_exe.ps1
# Options:
#   -Debug         Build with console enabled for debugging
#   -NoClean       Skip cleaning build/ and dist/ directories

param(
    [switch]$Debug,
    [switch]$NoClean
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$AssetsDir   = Join-Path $ProjectRoot "assets"
$DistDir     = Join-Path $ProjectRoot "dist"
$BuildDir    = Join-Path $ProjectRoot "build"
$SpecFile    = Join-Path $ProjectRoot "bouclier.spec"

function Write-Hdr($m){ Write-Host "==> $m" -ForegroundColor Cyan }
function Write-Ok($m){ Write-Host "   $m" -ForegroundColor Green }
function Write-Warn($m){ Write-Host "   $m" -ForegroundColor Yellow }

# Use the virtual environment Python which already has all dependencies.
$VenvPython = Join-Path $BackendDir ".venv\Scripts\python.exe"
if (-not (Test-Path -LiteralPath $VenvPython)) {
    throw "Virtual environment not found. Run .\scripts\install.ps1 first."
}
$Python = $VenvPython
Write-Ok "Python: $Python"

# 0. Clean previous builds (unless -NoClean)
if (-not $NoClean) {
    Write-Hdr "Cleaning previous build artifacts..."
    if (Test-Path -LiteralPath $DistDir) { Remove-Item -LiteralPath $DistDir -Recurse -Force; Write-Ok "Removed $DistDir" }
    if (Test-Path -LiteralPath $BuildDir) { Remove-Item -LiteralPath $BuildDir -Recurse -Force; Write-Ok "Removed $BuildDir" }
}

# 1. Python build dependencies
Write-Hdr "Installing Python build dependencies..."
& $Python -m pip install --upgrade pip 2>&1 | Out-Null
& $Python -m pip install pyinstaller pystray pillow
if ($LASTEXITCODE -ne 0) { throw "Failed to install Python dependencies." }
Write-Ok "Python dependencies installed."

# 2. Frontend production build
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

# 3. PyInstaller standalone executable
Write-Hdr "Running PyInstaller..."
Set-Location $ProjectRoot
if (-not (Test-Path -LiteralPath $SpecFile)) { throw "Spec file not found: $SpecFile" }

# Build PyInstaller command with optional debug/console mode
$PyInstallerArgs = @("--clean", $SpecFile)
if ($Debug) {
    Write-Hdr "DEBUG MODE: Building with console enabled"
    # We need to modify the spec on-the-fly or pass --console
    # PyInstaller doesn't support --console flag directly with .spec, so we'll note this
    Write-Warn "Note: console mode requires editing bouclier.spec (console=True) or using --onedir with --console"
}

& $Python -m PyInstaller @PyInstallerArgs
if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed." }

$ExePath = Join-Path $DistDir "BouclierReseau.exe"
if (-not (Test-Path -LiteralPath $ExePath)) {
    $candidates = Get-ChildItem -LiteralPath $DistDir -Recurse -Filter "*.exe" | Select-Object -First 1
    if (-not $candidates) { throw "Built executable not found." }
    $ExePath = $candidates.FullName
}
Write-Ok "Executable: $ExePath"

# 4. Optional: create an Inno Setup installer
$IssScript = Join-Path $ProjectRoot "assets\BouclierReseau.iss"
$InstallerOut = Join-Path $ProjectRoot "BouclierReseau-Setup-1.1.1.exe"

$AppDir = Join-Path $DistDir "BouclierReseau"
$DirFiles = ""
if (Test-Path -LiteralPath $AppDir) {
    $DirFiles = "Source: `"$AppDir\*`"; DestDir: `{app}`; Flags: ignoreversion recursesubdirs createalldirs"
}

$iss = @"
[Setup]
AppName=Bouclier Reseau
AppVersion=1.1.1
AppPublisher=Xavier
DefaultDirName={pf}\Bouclier Reseau
DefaultGroupName=Bouclier Reseau
AllowNoIcons=yes
OutputDir=$ProjectRoot
OutputBaseFilename=BouclierReseau-Setup-1.1.1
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

$IsccExe = $null
$IsccPaths = @(
    "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
    "C:\Program Files\Inno Setup 6\ISCC.exe"
)
foreach ($p in $IsccPaths) {
    if (Test-Path -LiteralPath $p) { $IsccExe = $p; break }
}
$IsccCmd = Get-Command "ISCC" -ErrorAction SilentlyContinue
if ($IsccCmd) { $IsccExe = $IsccCmd.Source }

if ($IsccExe) {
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

# 5. Optional: sign the executable
$SignToolPaths = @(
    "C:\Program Files (x86)\Windows Kits\10\bin\x64\signtool.exe"
    "C:\Program Files (x86)\Windows Kits\10\bin\x86\signtool.exe"
)
$SignToolExe = $null
foreach ($p in $SignToolPaths) {
    if (Test-Path -LiteralPath $p) { $SignToolExe = $p; break }
}
$SignCmd = Get-Command "signtool" -ErrorAction SilentlyContinue
if ($SignCmd) { $SignToolExe = $SignCmd.Source }

if ($SignToolExe) {
    Write-Hdr "Signing executable..."
    & $SignToolExe sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 $ExePath
    if ($LASTEXITCODE -eq 0) { Write-Ok "Executable signed." } else { Write-Warn "Signing failed." }
} else {
    Write-Warn "signtool not found; skipping signature (optional)."
}

Write-Ok "Build complete."
