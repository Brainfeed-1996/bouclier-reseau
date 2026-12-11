# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller spec for Bouclier Reseau.

Generated to mirror [tool.pyinstaller] in pyproject.toml.
Build with: pyinstaller bouclier.spec
"""

import os

block_cipher = None

# All paths are relative to the project root (the build runs from here,
# see build_exe.ps1 which sets the location to the project root first).
PROJECT_ROOT = os.getcwd()
BACKEND_DIR = os.path.join(PROJECT_ROOT, "backend")

ENTRY_POINT = "backend/app/main.py"
APP_NAME = "BouclierReseau"
ICON = os.path.join(PROJECT_ROOT, "assets", "icon.ico")
VERSION_FILE = os.path.join(PROJECT_ROOT, "assets", "version.txt")
MANIFEST = os.path.join(PROJECT_ROOT, "assets", "app.manifest")

# Frontend production output + tray icon asset bundled at runtime.
datas = [
    (os.path.join(PROJECT_ROOT, "frontend", "dist"), "frontend/dist"),
    (os.path.join(PROJECT_ROOT, "assets", "icon.ico"), "assets"),
    # Offline GeoIP country database (read at _MEIPASS/data/geo/... in frozen mode).
    (os.path.join(PROJECT_ROOT, "backend", "data", "geo", "dbip-country-lite.mmdb"), "data/geo"),
]

hiddenimports = [
    "pystray",
    "pystray._win32",
    "PIL",
    "PIL.Image",
    "win32api",
    "win32con",
    "win32gui",
    "win32com.shell",
    "pythoncom",
    "pywintypes",
    "fastapi",
    "uvicorn",
    "psutil",
    "pydantic",
    "pydantic_settings",
    "websockets",
    "watchdog",
    "pyttsx3",
    "aiofiles",
    "geoip2",
    "geoip2.database",
    "app",
    "app.api",
    "app.api.routes",
    "app.core",
    "app.core.config",
    "app.core.security",
    "app.models",
    "app.models.alert",
    "app.services",
    "app.services.logger_service",
    "app.services.network_monitor",
    "app.services.voice_alerts",
    "app.services.firewall_manager",
]

a = Analysis(
    [ENTRY_POINT],
    pathex=[BACKEND_DIR],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    name=APP_NAME,
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=ICON,
    version=VERSION_FILE,
    manifest=MANIFEST,
)
