# Bouclier Réseau (Network Shield)

Bouclier Réseau ("Network Shield") is a real-time **network monitoring and
protection** application for Windows. It continuously inspects live TCP/UDP
connections, attributes them to owning processes, raises anomaly alerts,
manages firewall rules, and quarantines suspicious files — all streamed live to
an interactive React dashboard over WebSocket.

> **Author:** Xavier — Brainfeed-1996
> **Version:** 1.1.0
> **Platform:** Windows 10 (build ≥ 17763) / Windows 11

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Prerequisites](#3-prerequisites)
4. [Installation](#4-installation)
5. [Running the Application](#5-running-the-application)
6. [Configuration](#6-configuration)
7. [Features](#7-features)
8. [Internationalization](#8-internationalization)
9. [Accessibility](#9-accessibility)
10. [Visual Design & Motion](#10-visual-design--motion)
11. [WebSocket API](#11-websocket-api)
12. [Troubleshooting](#12-troubleshooting)
13. [Development](#13-development)
14. [License](#14-license)

---

## 1. Project Overview

Bouclier Réseau is a desktop-oriented security console that combines a Python
**FastAPI** backend (system-level network inspection and control) with a
**React + TypeScript** frontend (visualization and interaction). It is designed
to run locally on a Windows workstation, optionally with administrator
privileges so it can read raw connection tables, create Windows Firewall rules,
and manage the quarantine store.

Core responsibilities:

- **Collect** live network connections and per-process attribution (`psutil` +
  optional raw Windows API tables).
- **Analyze** bandwidth, connection history, and port-scan anomalies.
- **Protect** by creating/deleting firewall rules and quarantining threats.
- **Alert** via in-app notifications and optional text-to-speech (TTS).
- **Present** everything in a real-time dashboard with charts and reports.

---

## 2. Architecture

```
Bouclier_Reseau/
├── backend/                 # FastAPI backend (Python 3.14)
│   ├── app/
│   │   ├── main.py          # App factory, lifespan, custom CORS middleware
│   │   ├── api/             # REST + WebSocket routes (routes.py)
│   │   ├── core/            # Settings (config.py), security helpers
│   │   ├── models/          # Pydantic models (alert, firewall, connection, …)
│   │   ├── services/        # network_monitor, firewall_manager, quarantine,
│   │   │                    #   voice_alerts, tray_service, logger_service
│   │   └── utils/           # Helpers
│   ├── requirements.txt     # Pinned backend dependencies
│   └── .venv/               # Virtual environment (created during install)
├── frontend/                # React 18 + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── pages/           # Dashboard, Network, Firewall, Quarantine,
│   │   │                    #   Alerts, Reports, Settings
│   │   ├── components/      # UI kit + network/firewall widgets
│   │   │   └── ui/          # CustomCursor, HelpTooltip, LanguageSwitcher,
│   │   │                    #   ParticleNetwork, PageLoader, Reveal,
│   │   │                    #   AnimatedCounter, Skeleton, Sidebar, …
│   │   ├── context/         # App, Theme, WebSocket, Help providers
│   │   ├── hooks/           # Data + WebSocket + i18n + voice + scroll-reveal
│   │   ├── i18n/            # fr.json (default) / en.json resources
│   │   ├── styles/          # globals.css, tailwind.css, animations.css
│   │   └── utils/           # API client, constants, formatters
│   ├── vite.config.ts       # Dev server + /api proxy
│   └── package.json
├── assets/                  # Icons, manifest, version
├── docs/                    # User guide, roadmap, analysis
├── scripts/                 # install / run / build PowerShell helpers
├── tests/                   # Test suite
├── build_exe.ps1            # PyInstaller one-file build (Windows)
└── pyproject.toml           # Python packaging + PyInstaller config
```

### Backend stack

- **FastAPI 0.115.6** + **Uvicorn 0.34.0** (ASGI server)
- **Pydantic 2.14.4** + **pydantic-settings 2.7.0** (validation & config)
- **psutil 6.1.1** + **pywin32 308** (system / connection / firewall access)
- **pyttsx3 2.98** (voice alerts), **watchdog 6.0.0** (file watching)
- **websockets 14.1**, **aiofiles 24.1.0**, **python-multipart 0.0.20**

### Frontend stack

- **React 18.2**, **React DOM 18.2**, **React Router 6**
- **Vite 5**, **TypeScript 5.2**
- **Tailwind CSS 3.4**, **PostCSS**, **Autoprefixer**
- **@tanstack/react-query 5** (server state), **zustand 4** (client state)
- **recharts** (charts), **framer-motion 11** (animation & transitions), **lucide-react** (icons)
- **i18next 27 / react-i18next 18** (translations), **axios** (HTTP), **react-hot-toast**
- **clsx** + **tailwind-merge** (conditional classes), **date-fns** (date formatting)

### Real-time communication

A single WebSocket endpoint (`/api/ws`) streams `snapshot`, `update`, and
`alert` messages from the backend's `NetworkMonitor` background loop to the
frontend's `WebSocketProvider`, which normalizes payloads into the app store.
The frontend transparently reconnects (2 s back-off) if the socket drops.

---

## 3. Prerequisites

| Component | Requirement |
|-----------|-------------|
| Operating System | Windows 10 (build ≥ 17763) or Windows 11 |
| Python | **3.14+** (3.14.6 recommended; 3.11+ minimum) |
| Node.js | **18+** (20+ recommended) |
| Package manager | **npm** (bundled with Node.js) or **pnpm** |
| Privileges | **Administrator** recommended (firewall rules, raw tables, shortcuts) |

Verify your toolchain:

```powershell
python --version      # Python 3.14.x
node --version        # v18+ / v20+
npm --version
```

---

## 4. Installation

### 4.1 One-click installer (recommended)

From an **elevated** PowerShell prompt in the project root:

```powershell
.\scripts\install.ps1
```

The script verifies Windows/Python/Node versions, creates the backend virtual
environment, installs backend + frontend dependencies (including
**framer-motion**, **i18next**, **react-i18next**), builds the frontend,
registers a Windows Firewall exception for port 8000, and creates a desktop
shortcut.

### 4.2 Manual installation — Backend

```powershell
cd backend

# Create and activate a virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Upgrade pip, then install pinned dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt
```

`requirements.txt` pins the stack, including **pydantic 2.14.4** and
**pywin32 308**. After installing `pywin32`, run its post-install step so the
`win32*` modules load correctly:

```powershell
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

### 4.3 Manual installation — Frontend

```powershell
cd frontend

# npm
npm install

# or pnpm
pnpm install
```

`npm install` pulls the full UI stack, including **framer-motion** (animation,
transitions, custom cursor, counters), **i18next** + **react-i18next**
(translations), **recharts**, **@tanstack/react-query**, **zustand**, and
**react-hot-toast**.

### 4.4 Configure the Vite dev proxy

`frontend/vite.config.ts` already proxies `/api` to the backend:

```ts
server: {
  host: '127.0.0.1',
  port: 5173,
  proxy: {
    '/api': { target: 'http://localhost:8000', changeOrigin: true },
  },
}
```

If your backend runs on a different host/port, update `target` accordingly (and
keep it in sync with `BOUCLIER_PORT` / `BOUCLIER_CORS_ORIGINS`).

---

## 5. Running the Application

Start the **backend** (from `backend/`, venv active):

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# or simply:
python -m app.main
```

Start the **frontend** (from `frontend/`, in a second terminal):

```powershell
npm run dev
```

Open the dashboard at **http://127.0.0.1:5173**. The backend health check is
available at **http://127.0.0.1:8000/health** and interactive API docs at
**http://127.0.0.1:8000/docs**.

Convenience scripts:

```powershell
.\scripts\run_backend.ps1     # backend only
.\scripts\run_frontend.ps1    # frontend only
.\scripts\run.ps1             # both together
```

---

## 6. Configuration

The backend is configured through **environment variables** (prefix
`BOUCLIER_`) or a `.env` file placed in `backend/` (see
`app/core/config.py`). All settings are optional and fall back to sensible
defaults.

| Variable | Default | Description |
|----------|---------|-------------|
| `BOUCLIER_APP_NAME` | `Bouclier Reseau` | Application name |
| `BOUCLIER_APP_VERSION` | `1.1.0` | Application version |
| `BOUCLIER_API_PREFIX` | `/api` | REST/WebSocket route prefix |
| `BOUCLIER_DEBUG` | `true` | Debug mode (disables tray) |
| `BOUCLIER_HOST` | `127.0.0.1` | Bind host |
| `BOUCLIER_PORT` | `8000` | Bind port |
| `BOUCLIER_RELOAD` | `false` | Uvicorn auto-reload |
| `BOUCLIER_CORS_ORIGINS` | `localhost:3000,5173` | Allowed origins (JSON list) |
| `BOUCLIER_DATA_DIR` | `backend/data` | Data directory |
| `BOUCLIER_LOG_DIR` | `backend/logs` | Log directory |
| `BOUCLIER_QUARANTINE_DIR` | `backend/quarantine` | Quarantine store |
| `BOUCLIER_HISTORY_DB` | `backend/data/history.json` | History database |
| `BOUCLIER_MONITOR_INTERVAL` | `2.0` | Seconds between scans |
| `BOUCLIER_HISTORY_LIMIT` | `5000` | Retained snapshots |
| `BOUCLIER_BANDWIDTH_WINDOW` | `30` | Bandwidth samples |
| `BOUCLIER_DNS_CACHE_TTL` | `3600` | DNS cache TTL (s) |
| `BOUCLIER_PORT_SCAN_THRESHOLD` | `50` | New ports before anomaly alert |
| `BOUCLIER_LOG_LEVEL` | `INFO` | Logging level |
| `BOUCLIER_LOG_MAX_BYTES` | `5242880` | Log rotation size |
| `BOUCLIER_LOG_BACKUP_COUNT` | `5` | Rotated log files |
| `BOUCLIER_VOICE_ENABLED` | `true` | Enable TTS alerts |
| `BOUCLIER_VOICE_RATE` | `160` | TTS words per minute |
| `BOUCLIER_VOICE_VOLUME` | `1.0` | TTS volume (0–1) |
| `BOUCLIER_VOICE_NAME` | _(system default)_ | TTS voice name |
| `BOUCLIER_FIREWALL_ENABLED` | `true` | Enable firewall management |
| `BOUCLIER_REQUIRE_ADMIN` | `true` | Require admin for privileged ops |
| `BOUCLIER_TRAY_ENABLED` | `true` | System tray integration |
| `BOUCLIER_DASHBOARD_URL` | `http://127.0.0.1:5173` | Dashboard URL opened from tray |

Frontend variables (Vite, `VITE_` prefix, e.g. in `frontend/.env`):

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_WS_URL` | `ws://localhost:8000/api/ws` | WebSocket endpoint |
| `VITE_API_URL` | _(uses proxy)_ | REST base URL override |

Example `backend/.env`:

```dotenv
BOUCLIER_DEBUG=false
BOUCLIER_PORT=8000
BOUCLIER_LOG_LEVEL=INFO
BOUCLIER_MONITOR_INTERVAL=2.0
BOUCLIER_VOICE_ENABLED=true
```

Runtime configuration can also be read/updated live via `GET /api/config` and
`PUT /api/config`.

---

## 7. Features

| Area | Description |
|------|-------------|
| **Dashboard** | At-a-glance stats, live bandwidth/connection charts, recent alerts. |
| **Network Monitor** | Live connection table with process attribution, state, direction, DNS resolution; per-connection cards and charts; manual scan trigger; sortable columns. |
| **Firewall** | List, create, and delete firewall rules (action, direction, protocol, port, program path). |
| **Quarantine** | List quarantined items, restore, or delete permanently (optionally secure delete); drag-and-drop import; detail panel with SHA256, process and network context. |
| **Alerts** | Alert feed with severity/ack filtering and acknowledgment; optional voice announcements. |
| **Reports** | Historical connection snapshots and bandwidth reports. |
| **Settings** | Live-editable configuration (monitor interval, voice, firewall, logging, CORS, language). |
| **Internationalization** | Full French (default, 1000+ keys) + English UI with a sidebar language switcher; runtime switch persisted. |
| **Help & tooltips** | Contextual, accessible help tooltips with rich content (title, description, shortcut, docs link), globally toggleable. |
| **Custom cursor** | Spring-smoothed desktop cursor with `default` / `hover` / `click` / `text` states; auto-disabled on touch devices. |
| **Animations** | Page transitions, scroll-reveal, animated counters, skeleton loaders, particle background, micro-interactions. |
| **Accessibility** | Respects `prefers-reduced-motion`; ARIA roles/labels, keyboard navigation, screen-reader-only loaders. |
| **System Tray** | Tray icon (non-debug) with dashboard, scan-now, toggle monitoring, firewall, quarantine, and settings actions. |
| **Theming** | Light/dark/system theme toggle. |

REST endpoints (all under `/api`): `GET /connections`,
`GET /connections/history`, `GET|POST /firewall/rules`,
`DELETE /firewall/rules/{id}`, `GET /quarantine`, `POST /quarantine/restore`,
`DELETE /quarantine/{id}`, `GET /alerts`, `POST /alerts/acknowledge`,
`GET /stats`, `GET /stats/bandwidth`, `GET|PUT /config`, `POST /scan`.

---

## 8. Internationalization

The UI is fully internationalized with **i18next** + **react-i18next**.

- Default language: **French (`fr`)** — **1000+ keys** (`frontend/src/i18n/resources/fr.json`).
- Fallback language: **English (`en`)** (`frontend/src/i18n/resources/en.json`).
- Initialization: `frontend/src/i18n/index.ts` (reads `localStorage.language`, defaults to `fr`).
- **Language switcher**: `frontend/src/components/ui/LanguageSwitcher.tsx`, embedded in the **Sidebar**
  (flag grid 🇬🇧 / 🇫🇷, `aria-pressed`, animated). The choice persists in `localStorage`.
- All pages, navigation, settings, tooltips and help content resolve strings through `t()`.

To add a language:

1. Copy `frontend/src/i18n/resources/fr.json` to `<lang>.json` and translate all values.
2. Register the resource in `frontend/src/i18n/index.ts` (add to the `resources` map).
3. Add the language to the `LANGS` array in `LanguageSwitcher.tsx`.
4. Update this section.

---

## 9. Accessibility

Bouclier Réseau aims for WCAG-conscious behaviour across the UI:

- **Reduced motion**: a global `@media (prefers-reduced-motion: reduce)` rule
  disables/shortens CSS animations and transitions, and JS-driven motion
  (page transitions, particle background, scroll-reveal, animated counters)
  checks `prefers-reduced-motion` and renders a static / immediate state.
- **Keyboard & focus**: interactive elements are reachable by keyboard with
  visible focus; the custom cursor never interferes with focus rings.
- **ARIA**: navigation uses `role`/`aria-current`, the language switcher and
  theme toggle expose `aria-pressed`, tooltips wire `aria-describedby`, and
  loading skeletons use `role="status"` / `aria-live` / `aria-busy`.
- **Screen readers**: decorative canvases are `aria-hidden`, and loaders
  include screen-reader-only status text.

---

## 10. Visual Design & Motion

The interface is a dark, glassmorphic security console with a layered motion
system (all motion respects reduced-motion preferences):

- **Particle background** — `ParticleNetwork` canvas with DPR-aware rendering,
  spatial-grid neighbour search, offscreen glow sprites, and tab-visibility
  pausing.
- **Page transitions** — route changes fade/slide/blur via `AnimatePresence`.
- **Scroll animations** — `Reveal` + `useScrollReveal` (IntersectionObserver)
  fade/slide content in as it enters the viewport.
- **Animated counters** — `AnimatedCounter` eases numbers up with `requestAnimationFrame`.
- **Skeleton loaders** — `Skeleton` primitives and `PageLoader` layout variants
  (dashboard / table / charts / list / form) minimise layout shift.
- **Glassmorphism** — `glass`, `glass-strong`, `glass-card` utilities layer
  backdrop blur, translucent fills, and subtle borders.
- **Custom cursor** — `CustomCursor` spring ring + dot with contextual states.
- **Micro-interactions** — hover/active/focus transitions, stagger delays,
  status pulses, glow/shake feedback, and animated network flows.

---

## 11. WebSocket API

**Endpoint:** `ws://<host>:8000/api/ws` (default `ws://localhost:8000/api/ws`).

The server validates the `Origin` header against the configured CORS origins
(`localhost:5173`, `127.0.0.1:5173`, `localhost:3000`, `127.0.0.1:3000`) and
closes with code `4008` on mismatch. On connect it immediately sends an initial
snapshot, then streams updates on every monitor tick.

### Message types

| Type | Direction | Payload | Description |
|------|-----------|---------|-------------|
| `snapshot` | server → client | `{ connections: NetworkConnection[] }` | Initial full connection list sent on connect. |
| `update` | server → client | `{ connections: NetworkConnection[], stats: SystemStats }` | Periodic refresh from the monitor loop. |
| `alert` | server → client | `{ alert: Alert }` | Anomaly/threat alert (e.g. port anomaly). |
| `ping` / `pong` | client ↔ server | `{ timestamp }` | Keep-alive / heartbeat. |
| `config` | server → client | `{ payload: AppConfig }` | Configuration change notification. |

Clients may send `pong` (and any text to keep the socket alive); the server
does not require inbound messages. The frontend auto-reconnects after 2 s.

Example client (browser):

```js
const ws = new WebSocket('ws://localhost:8000/api/ws')
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data)
  if (msg.type === 'update') console.log(msg.connections, msg.stats)
  if (msg.type === 'alert') console.warn(msg.alert)
}
```

---

## 12. Troubleshooting

**WebSocket connection fails / closes with 4008**
The `Origin` must match an allowed origin. Ensure the frontend runs on
`localhost:5173` (or add your origin to `BOUCLIER_CORS_ORIGINS` and the
allowed list in `routes.py`). Verify `VITE_WS_URL` points to the correct host
and that the backend is running.

**Port already in use (8000 or 5173)**
Change the backend port with `BOUCLIER_PORT` (and update the Vite proxy
`target` / `VITE_WS_URL`), or free the port:

```powershell
Get-NetTCPConnection -LocalPort 8000 | Select-Object OwningProcess
Stop-Process -Id <pid>
```

**`pydantic-core` / `pydantic` import or build errors**
Confirm the pinned version is installed inside the venv:

```powershell
.\.venv\Scripts\python.exe -c "import pydantic; print(pydantic.VERSION)"
```

If a wheel is missing for your Python build, recreate the venv with a matching
Python (3.14 recommended) and reinstall. Avoid mixing global and venv packages.

**`pywin32` / `win32api` ImportError**
Run the post-install step:

```powershell
.\.venv\Scripts\python.exe .\.venv\Scripts\pywin32_postinstall.py -install
```

**Access denied reading connections / firewall rules**
Run the backend (and installer) **as Administrator**; `psutil` and firewall
management require elevation.

**Frontend shows no data**
Confirm the backend `/health` responds, the Vite proxy targets the right port,
and the WebSocket is connected (see browser console logs from
`WebSocketProvider`).

**Language switch does not persist / UI stays in English**
The app defaults to **French**. Use the **language switcher in the sidebar** to
change language; the choice is stored under `localStorage.language`. Clear that
key (or use a private window) to reset to the French default.

**Animations or cursor feel wrong / unwanted**
The app honours `prefers-reduced-motion` (enable "Reduce motion" in Windows
Settings to disable animations). The custom cursor is automatically disabled on
touch / coarse-pointer devices. Help tooltips can be toggled from the Help
settings (persisted in `localStorage.helpEnabled`).

---

## 13. Development

### Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload        # run with hot reload
pytest                               # run tests
ruff check .                         # lint
black --check .                      # format check
mypy app                             # type check
```

### Frontend

```powershell
cd frontend
npm run dev        # dev server
npm run build      # tsc + vite production build (outputs dist/)
npm run preview    # preview production build
npm run lint       # eslint (max-warnings 0)
npm run format     # prettier
```

### Building a standalone Windows executable

```powershell
.\build_exe.ps1
```

This uses PyInstaller (config in `pyproject.toml` / `bouclier.spec`) to produce
a one-file GUI executable bundling the backend and the built `frontend/dist`.

---

## 14. License

Released under the **MIT License**.

```
MIT License

Copyright (c) 2026 Brainfeed-1996

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```