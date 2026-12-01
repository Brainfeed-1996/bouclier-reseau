# Roadmap — Bouclier Réseau (Network Shield)

**Version:** 1.0.0
**Platform:** Windows 10 (build ≥ 17763) / Windows 11
**Owner:** Xavier — Brainfeed-1996
**Last updated:** 2026-12-01

---

## 1. Current Status

**Status: Stable — v1.0.0 launched locally**

| Area | Status | Notes |
|------|--------|-------|
| French translation | Complete | `fr.json` is the default UI language; `en.json` fallback |
| WebSocket | Fixed | `/api/ws` streams `snapshot`, `update`, `alert`, `ping/pong`, `config`; Origin validation vs `BOUCLIER_CORS_ORIGINS`; auto-reconnect with 2 s back-off |
| Charts | Working | Recharts-based bandwidth and connection charts on Dashboard and Network pages |
| Backend | Running | FastAPI + Uvicorn on `127.0.0.1:8000`; `/health`, REST routes under `/api`, config live via `GET|PUT /api/config` |
| Frontend | Running | React 18 + Vite on `5173`; proxies `/api` to backend |
| Network monitor | Working | Live TCP/UDP connection table with process attribution, DNS resolution, bandwidth, per-connection cards |
| Firewall | Working | List/create/delete `Bouclier_*` rules via `netsh advfirewall` wrapper |
| Quarantine | Working | Move/restore/delete files in `backend/quarantine` |
| Alerts | Working | Port-anomaly and bandwidth-threshold alerts with ack, severity filtering, optional TTS voice |
| System tray | Working | `pystray` icon with dashboard, scan-now, monitoring toggle, firewall, quarantine, settings actions |
| Theming | Working | Light/dark toggle, persisted |
| Settings | Working | Live-editable config (monitor interval, voice, firewall, logging, CORS, language) |
| One-click installer | Working | `scripts\install.ps1` sets up venv, deps, frontend build, firewall exception, desktop shortcut |
| PyInstaller build | Working | `build_exe.ps1` / `bouclier.spec` produce a one-file GUI executable bundling backend + `frontend/dist` |

**Local launch:** `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` (backend) + `npm run dev` (frontend) → dashboard at `http://127.0.0.1:5173`.

---

## 2. Completed Tasks — Launch Locally

### Project scaffolding
- Created `backend/`, `frontend/`, `docs/`, `scripts/`, `tests/` directory structure
- Wrote `ANALYSE_ORIGINAL.md`, `ROADMAP.md` (docs/), `GUIDE_UTILISATEUR.md`, `README.md`
- Initialized git and `.gitignore`
- Added `assets/icon.ico`, `assets/icon.svg`, `assets/app.manifest`, `assets/version.txt`

### Backend (Python / FastAPI)
- `requirements.txt` pinned: fastapi 0.115.6, uvicorn 0.34.0, psutil 6.1.1, pywin32 308, pyttsx3 2.98, pystray 0.19.5, watchdog 6.0.0, aiofiles 24.1.0, websockets 14.1, python-multipart 0.0.20, pydantic 2.10.4, pydantic-settings 2.7.0, Pillow 10.4.0
- FastAPI app factory + lifespan + custom CORS middleware (`app/main.py`)
- `GET /health` health check
- `GET|PUT /api/config` live configuration (pydantic-settings, `BOUCLIER_` env prefix)
- `GET /api/connections`, `GET /api/connections/history`
- `GET|POST|DELETE /api/firewall/rules`
- `GET /api/quarantine`, `POST /api/quarantine/restore`, `DELETE /api/quarantine/{id}`
- `GET /api/alerts`, `POST /api/alerts/acknowledge`
- `GET /api/stats`, `GET /api/stats/bandwidth`
- `POST /api/scan` manual scan trigger
- `WebSocket /api/ws` with snapshot/update/alert/ping-pong/config message types
- JSON config persistence + structured logging with rotation
- System tray service (`pystray`) with contextual menu
- Network monitor loop: psutil TCP/UDP collection, reverse DNS cache, bandwidth measurement, configurable interval
- Anomaly detection: unknown programs, unusual ports, bandwidth threshold, port-scan
- Firewall wrapper: `netsh advfirewall` / PowerShell Allow/Block rules, list `Bouclier_*`, cleanup of opposite rules
- Quarantine: move/restore/delete (+ secure delete option), append logs for blocked/allowed
- pyttsx3 TTS alerts with configurable rate/volume/voice, urgent mode, UI test

### Frontend (React / TypeScript / Vite)
- Vite 5 + React 18 + TypeScript 5.2, Tailwind CSS 3.4, PostCSS
- React Router 6 + layout, shadcn/ui-style component kit
- Pages: Dashboard, Network Monitor, Firewall, Quarantine, Alerts, Reports, Settings
- Framer Motion animations, toast notifications, decision modals
- Recharts bandwidth/connection charts, animated network particles/flows, glassmorphism
- `@tanstack/react-query` server state, `zustand` client state
- i18next + react-i18next: `fr.json` (default) + `en.json` fallback, runtime language switch persisted in `localStorage`
- WebSocketProvider with auto-reconnect (2 s back-off), axios API client
- Light/dark theme toggle
- Production build (`vite build` → `dist/`), preview

### Tooling / packaging
- `scripts\install.ps1` one-click installer (version checks, venv, deps, frontend build, firewall exception, shortcut)
- `scripts\run.ps1`, `run_backend.ps1`, `run_frontend.ps1`
- `scripts\build.ps1`, `scripts\update.ps1`, `scripts\uninstall.ps1`, `scripts\create_shortcut.ps1`
- `scripts\tray.py` standalone tray helper
- `pyproject.toml` + `bouclier.spec` PyInstaller one-file GUI build

---

## 3. In Progress

No active work item is currently assigned. The v1.0.0 local launch is complete; the next step is to prioritize items from the Planned Features section below and create v1.1.0 planning issues.

Candidate immediate next steps (not yet started):
- Add unit test coverage for backend services (pytest)
- Add Spanish (`es.json`) and German (`de.json`) translation resources
- Fix known technical debt items (see section 5)

---

## 4. Planned Features

### Short-term (v1.1.0 — next 4–6 weeks)

| # | Feature | Description | Owner | Est. |
|---|---------|-------------|-------|------|
| S1 | Unit tests (backend) | pytest coverage for `network_monitor`, `firewall_manager`, `quarantine`, `voice_alerts` services; target ≥ 60% | — | 1–2 days |
| S2 | Spanish translation | `es.json` resource registered in `i18n/index.ts` | — | 0.5 day |
| S3 | German translation | `de.json` resource registered in `i18n/index.ts` | — | 0.5 day |
| S4 | Connection details modal | Per-connection card with process info, DNS history, bandwidth timeline | — | 1 day |
| S5 | Alert rules UI | Configure custom alert thresholds from Settings (port-scan threshold, bandwidth threshold) | — | 1 day |
| S6 | Export reports | CSV/PDF export of connection history and bandwidth reports from Reports page | — | 1 day |
| S7 | E2E smoke test | Playwright/Cypress flow: launch → dashboard loads → WebSocket connects → firewall rule created | — | 1–2 days |

### Medium-term (v1.2.0 — next 2–3 months)

| # | Feature | Description | Est. |
|---|---------|-------------|------|
| M1 | Portuguese (`pt.json`) and Italian (`it.json`) translations | Additional i18n resources | 1 day |
| M2 | Integration tests | Backend API contract tests (`/api/connections`, `/api/firewall/rules`, WebSocket) with TestClient | 2–3 days |
| M3 | Real-time notifications | Windows toast notifications for high-severity alerts (in addition to tray/toast) | 1 day |
| M4 | Block/allow from UI | One-click block/allow of a connection process via firewall rule creation | 1–2 days |
| M5 | Connection history trends | Multi-day bandwidth/connection trend charts in Reports | 2 days |
| M6 | Auto-update check | Check for new version on startup (GitHub releases or local feed) | 1–2 days |
| M7 | Start-at-login | Optional Windows startup registration (already planned, implement + toggle in Settings) | 0.5 day |

### Long-term (v2.0.0 — 6+ months)

| # | Feature | Description | Est. |
|---|---------|-------------|------|
| L1 | Anomaly ML baseline | Baseline normal traffic per process; flag statistical outliers | 1–2 weeks |
| L2 | Multi-host monitoring | Agent mode: remote Windows hosts report to a central Bouclier dashboard | 2–4 weeks |
| L3 | Packet inspection | Optional deep packet inspection / port-identify via raw sockets (admin) | 1–2 weeks |
| L4 | Scheduled scans | Cron-like recurring scan + report email/notification | 3–5 days |
| L5 | Rule templates | Predefined firewall rule templates (gaming, dev, streaming, block-all) | 2–3 days |
| L6 | Audit log | Immutable append-only audit log of all admin actions (firewall, quarantine, settings) | 3–5 days |
| L7 | Dark theme refinements + accessibility audit | WCAG AA contrast, keyboard navigation, ARIA labels across all pages | 1 week |

---

## 5. Technical Debt

| # | Issue | Impact | Priority | Fix |
|---|-------|--------|----------|-----|
| TD1 | `tests/` directory is empty | No automated test coverage; regressions possible | High | Add pytest unit tests + frontend vitest/RTL tests + CI |
| TD2 | Backend type annotations incomplete | `mypy` not enforced; runtime type bugs harder to catch | Medium | Add type hints, run `mypy app` in CI |
| TD3 | Frontend lint not zero-warnings | `eslint` may ship warnings | Medium | Reach `max-warnings 0`, add pre-commit hook |
| TD4 | WebSocket Origin check hardcodes origins | `routes.py` allowed list must stay in sync with `BOUCLIER_CORS_ORIGINS` | Medium | Derive allowed origins from settings at startup |
| TD5 | `pydantic` version drift | `requirements.txt` pins 2.10.4 but README references 2.14.4 | Low | Align versions across requirements.txt, README, pyproject.toml |
| TD6 | Quarantine secure-delete not verified | Secure delete option exposed but not tested | Low | Add restore/delete tests + verify shred behavior |
| TD7 | Frontend build not in CI | Production bundle not validated on every change | Medium | Add `npm run build` + `npm run lint` to CI pipeline |
| TD8 | Tray disabled in debug mode | Debug builds lose tray functionality inconsistently | Low | Document clearly; consider optional tray in debug |

---

## 6. Internationalization

Current languages:
- **French (`fr`)** — default, complete
- **English (`en`)** — fallback, complete

Planned additions:

| Priority | Language | Resource file | Target release | Status |
|----------|----------|---------------|----------------|--------|
| Short-term | Spanish | `frontend/src/i18n/resources/es.json` | v1.1.0 | Planned |
| Short-term | German | `frontend/src/i18n/resources/de.json` | v1.1.0 | Planned |
| Medium-term | Portuguese | `frontend/src/i18n/resources/pt.json` | v1.2.0 | Planned |
| Medium-term | Italian | `frontend/src/i18n/resources/it.json` | v1.2.0 | Planned |

How to add a language:
1. Copy `frontend/src/i18n/resources/fr.json` to `<lang>.json` and translate all values.
2. Register the resource in `frontend/src/i18n/index.ts` (add to `resources` map and supported languages list).
3. Add the language selector option in the Settings page.
4. Update README §8 Internationalization.

RTL languages (Arabic, Hebrew) are not planned for v1/v2; layout is LTR-only.

---

## 7. Architecture Improvements

### Planned refactoring

| # | Area | Description | Target |
|---|------|-------------|--------|
| ARCH1 | Service layer | Extract pure service classes from route handlers so they can be unit-tested without FastAPI/TestClient | v1.1.0 |
| ARCH2 | Config validation | Add pydantic field validators (port ranges, interval bounds, volume 0–1) with clear error messages returned by API | v1.1.0 |
| ARCH3 | WebSocket message schema | Versioned WebSocket message envelopes (`{ type, version, payload, ts }`) to support forward-compatible clients | v1.2.0 |
| ARCH4 | History storage | Replace `history.json` flat file with SQLite for connection history and bandwidth samples (faster queries, larger retention) | v1.2.0 |
| ARCH5 | Frontend state | Consolidate `zustand` stores; move WS-derived data into a single `useNetworkStore` with selectors | v1.2.0 |
| ARCH6 | Error boundary | React error boundaries per page + backend global exception handler with structured error responses | v1.2.0 |
| ARCH7 | Plugin architecture | Allow community alert/quarantine plugins via a simple Python entry-point interface | v2.0.0 |

### Dependency updates to monitor
- Python 3.14 → future 3.15+ compatibility (psutil/pywin32 wheels)
- FastAPI 0.115.x → 1.x when stable
- React 18 → React 19 (check `@tanstack/react-query` and `zustand` compat)
- Vite 5 → Vite 6

---

## 8. Testing

| Layer | Tool | Scope | Target | Status |
|-------|------|-------|--------|--------|
| Unit (backend) | `pytest` + `pytest-asyncio` | `network_monitor`, `firewall_manager`, `quarantine`, `voice_alerts`, config validation | ≥ 60% coverage | Not started |
| Unit (frontend) | `vitest` + React Testing Library | Components, hooks, i18n, formatters | ≥ 60% coverage | Not started |
| Integration (backend) | `fastapi.TestClient` | REST API contracts, WebSocket connect/snapshot/update, firewall+quarantine flows | All `/api` routes | Not started |
| Integration (frontend) | `@tanstack/react-query` mock + MSW | Page-level data flows, WS reconnect | Key user flows | Not started |
| E2E | Playwright (or Cypress) | Launch installer → backend → frontend → dashboard data → create firewall rule → quarantine restore | Critical path | Not started |
| Lint | `ruff` (backend), `eslint` (frontend) | Zero warnings | `max-warnings 0` | Partial (backend ruff available, frontend not zero) |
| Format | `black` (backend), `prettier` (frontend) | Enforced in CI | — | Available, not enforced |
| Type check | `mypy` (backend), `tsc` (frontend) | Clean | `mypy app`, `tsc --noEmit` | Partial |

Test commands (to add to CI):
```powershell
# backend
cd backend
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe -m ruff check .
.\.venv\Scripts\python.exe -m mypy app
# frontend
cd frontend
npm run lint
npm run test        # once vitest is added
npm run build
```

---

## 9. Documentation

| Doc | Location | Status | Next update |
|-----|----------|--------|-------------|
| README | `/README.md` | Current for v1.0.0 | Align pydantic version (2.10.4 vs 2.14.4); add testing + i18n contribution sections |
| User guide | `/docs/GUIDE_UTILISATEUR.md` (+ PDF) | Complete (French) | English version; v1.1.0 features |
| Original analysis | `/docs/ANALYSE_ORIGINAL.md` (+ PDF) | Complete | — |
| Roadmap | `/ROADMAP.md` (this file) | New | After each release |
| API docs | Auto-generated at `http://127.0.0.1:8000/docs` (Swagger) + `/api/redoc` | Live | OpenAPI export to `/docs/api-reference.md` |
| WebSocket API | `/README.md` §9 | Documented | Add message schema versioning notes |
| Contributing | — | Missing | Add `CONTRIBUTING.md` (setup, lint, test, PR workflow) |
| Changelog | — | Missing | Add `CHANGELOG.md` (Keep a Changelog format) |

---

## 10. Release Milestones

### v1.0.0 — Released (local launch)
- Full feature set complete (all 88 tasks from original roadmap done)
- French + English UI
- One-click installer, PyInstaller one-file build
- Local run: backend `:8000` + frontend `:5173`

### v1.1.0 — Stability & i18n (target: 4–6 weeks)
- Backend unit tests (≥ 60% coverage)
- Spanish + German translations
- Connection details modal
- Alert rules UI from Settings
- Report export (CSV/PDF)
- E2E smoke test
- Lint/format/type-check enforced in CI

### v1.2.0 — Observability & polish (target: 2–3 months)
- Portuguese + Italian translations
- Integration tests (backend API + WebSocket)
- SQLite history storage
- Windows toast notifications
- Block/allow from UI
- Connection history trends
- Auto-update check
- Start-at-login toggle
- WebSocket versioned message envelopes

### v2.0.0 — Intelligence & scale (target: 6+ months)
- ML-based anomaly baseline
- Multi-host / agent mode
- Optional packet inspection
- Scheduled scans + notifications
- Rule templates
- Immutable audit log
- Plugin architecture
- Accessibility audit (WCAG AA)

### Release process
1. Create release branch `release/vX.Y.Z` from `main`
2. Update `pyproject.toml` version and `assets/version.txt`
3. Run full test suite + lint + production build
4. Draft changelog entry, tag `vX.Y.Z`, build PyInstaller executable
5. Merge to `main`, create GitHub release with installer + executable assets