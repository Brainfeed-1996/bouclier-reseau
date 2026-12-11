"""FastAPI application entry point for the Bouclier Reseau backend."""

from __future__ import annotations

# Early logging setup for frozen mode (before any other imports that might fail)
import logging
import socket
import sys
from pathlib import Path

if getattr(sys, "frozen", False):
    # In PyInstaller onefile mode with console=False, stdout/stderr are None
    # Set up file logging immediately so we capture any startup errors
    log_dir = Path(sys.executable).resolve().parent / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        handlers=[
            logging.FileHandler(log_dir / "early_startup.log", encoding="utf-8"),
        ],
        force=True,
    )
    _early_logger = logging.getLogger("bouclier.early")
    _early_logger.info("=== Bouclier Reseau starting (frozen mode) ===")
    _early_logger.info("Executable: %s", sys.executable)
    _early_logger.info("MEIPASS: %s", getattr(sys, "_MEIPASS", "N/A"))

import asyncio
from contextlib import asynccontextmanager
from typing import Callable, Awaitable

from fastapi import FastAPI
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import FileResponse, JSONResponse, RedirectResponse, Response
from starlette.types import ASGIApp, Receive, Scope, Send

from app.api.routes import add_alert, router as api_router
from app.core.config import get_settings
from app.core.security import ensure_security
from app.models.alert import Alert
from app.services.logger_service import get_logger_service
from app.services.network_monitor import get_monitor
from app.services.voice_alerts import get_voice_service


def _create_bound_socket(host: str, preferred_port: int, max_attempts: int = 50) -> tuple[socket.socket, int]:
    """Create and bind a socket, returning (socket, actual_port)."""
    for port in range(preferred_port, preferred_port + max_attempts):
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.bind((host, port))
            sock.listen(128)
            return sock, port
        except OSError:
            continue
    raise RuntimeError(f"No free port found in range {preferred_port}-{preferred_port + max_attempts - 1}")


def _configure_uvicorn_logging() -> dict:
    """Return a uvicorn log_config dict that works in frozen (no-console) mode."""
    is_frozen = getattr(sys, "frozen", False)
    has_console = sys.stdout is not None and sys.stderr is not None

    # Base config from uvicorn's default
    config = {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "default": {
                "()": "uvicorn.logging.DefaultFormatter",
                "fmt": "%(levelprefix)s %(message)s",
                "use_colors": has_console,
            },
            "access": {
                "()": "uvicorn.logging.AccessFormatter",
                "fmt": '%(levelprefix)s %(client_addr)s - "%(request_line)s" %(status_code)s',
                "use_colors": has_console,
            },
        },
        "handlers": {
            "default": {
                "formatter": "default",
                "class": "logging.StreamHandler",
                "stream": "ext://sys.stderr" if has_console else "ext://sys.stdout",
            },
            "access": {
                "formatter": "access",
                "class": "logging.StreamHandler",
                "stream": "ext://sys.stdout" if has_console else "ext://sys.stdout",
            },
        },
        "loggers": {
            "uvicorn": {"handlers": ["default"], "level": "INFO", "propagate": False},
            "uvicorn.error": {"level": "INFO", "propagate": True},
            "uvicorn.access": {"handlers": ["access"], "level": "INFO", "propagate": False},
        },
    }

    # In frozen mode without console, redirect to file only
    if is_frozen and not has_console:
        log_dir = Path(sys.executable).resolve().parent / "logs"
        log_dir.mkdir(parents=True, exist_ok=True)
        config["handlers"]["default"] = {
            "formatter": "default",
            "class": "logging.FileHandler",
            "filename": str(log_dir / "uvicorn.log"),
            "encoding": "utf-8",
        }
        config["handlers"]["access"] = {
            "formatter": "access",
            "class": "logging.FileHandler",
            "filename": str(log_dir / "uvicorn_access.log"),
            "encoding": "utf-8",
        }

    return config


settings = get_settings()
_log = get_logger_service().get_logger("main")


async def _internal_alert_listener(payload: dict) -> None:
    """Persist alerts to the API store and announce them via TTS."""
    if payload.get("type") != "alert":
        return
    try:
        alert = Alert(**payload["alert"])
        add_alert(alert)
        await get_voice_service().announce_alert(alert.model_dump(mode="json"))
    except Exception as exc:  # pragma: no cover - defensive
        _log.debug("alert listener error: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    # --- Startup ---
    _log.info("starting %s v%s", settings.app_name, settings.app_version)
    security_error = ensure_security()
    if security_error:
        _log.warning(security_error)

    get_voice_service().start()

    monitor = get_monitor()
    monitor.add_listener(_internal_alert_listener)
    await monitor.start()
    # Kick off an initial scan in the background (non-blocking) so data is available
    # within the first polling interval without delaying server startup.
    asyncio.create_task(monitor.scan())

    tray = None
    tray_started = False
    if not settings.debug and settings.tray_enabled:
            from app.services.tray_service import TrayService

            loop = asyncio.get_running_loop()

            def scan_now() -> None:
                asyncio.run_coroutine_threadsafe(monitor.scan(), loop)

            def toggle_monitoring() -> None:
                if monitor._running:
                    asyncio.run_coroutine_threadsafe(monitor.stop(), loop)
                else:
                    asyncio.run_coroutine_threadsafe(monitor.start(), loop)

            def open_firewall() -> None:
                subprocess.Popen(["control", "firewall.cpl"], close_fds=True)

            def view_quarantine() -> None:
                os.startfile(str(settings.quarantine_dir))

            tray = TrayService(
                callbacks={
                    "show_dashboard": lambda: webbrowser.open(settings.dashboard_url),
                    "scan_now": scan_now,
                    "toggle_monitoring": toggle_monitoring,
                    "open_firewall": open_firewall,
                    "view_quarantine": view_quarantine,
                    "open_settings": lambda: webbrowser.open(settings.dashboard_url),
                }
            )
            tray._on_exit = tray.exit_requested.set
            tray.start()
            # Only consider tray "started" if it actually has a running thread
            tray_started = tray._thread is not None and tray._thread.is_alive()

            if tray_started:
                async def _tray_exit_watcher() -> None:
                    await loop.run_in_executor(None, tray.exit_requested.wait)
                    _log.info("tray exit requested; shutting down")
                    await monitor.stop()
                    get_voice_service().stop()
                    os._exit(0)

                asyncio.create_task(_tray_exit_watcher())
                _log.info("tray service integrated")
            else:
                _log.info("tray service unavailable, continuing without tray")
    else:
        _log.info("tray service skipped (dev mode or disabled)")

    _log.info("startup complete")
    try:
        yield
    finally:
        # --- Shutdown ---
        _log.info("shutting down")
        if tray is not None:
            tray.stop()
        await monitor.stop()
        get_voice_service().stop()
        _log.info("shutdown complete")


class HTTPOnlyCORSMiddleware:
    """ASGI middleware that applies CORS headers only to HTTP requests."""
    
    def __init__(self, app: ASGIApp, allowed_origins: list[str]):
        self.app = app
        self.allowed_origins = allowed_origins
    
    def _add_cors_headers(self, headers: list[tuple[bytes, bytes]], origin: str) -> list[tuple[bytes, bytes]]:
        if origin in self.allowed_origins:
            headers.append((b"access-control-allow-origin", origin.encode()))
            headers.append((b"access-control-allow-credentials", b"true"))
            headers.append((b"access-control-allow-methods", b"*"))
            headers.append((b"access-control-allow-headers", b"*"))
        return headers
    
    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            # Wrap send to add CORS headers
            async def send_with_cors(message):
                if message["type"] == "http.response.start":
                    origin = ""
                    for name, value in scope.get("headers", []):
                        if name == b"origin":
                            origin = value.decode()
                            break
                    message["headers"] = self._add_cors_headers(list(message.get("headers", [])), origin)
                await send(message)
            
            await self.app(scope, receive, send_with_cors)
        else:
            # WebSocket - skip CORS, let endpoint handle origin validation
            await self.app(scope, receive, send)


def create_app() -> FastAPI:
    """Application factory."""
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Network shield backend: monitoring, firewall, quarantine, alerts.",
        lifespan=lifespan,
    )
    
    # Add custom CORS middleware that only applies to HTTP
    app.add_middleware(HTTPOnlyCORSMiddleware, allowed_origins=settings.cors_origins)
    
    app.include_router(api_router, prefix=settings.api_prefix)

    @app.get("/health", tags=["system"])
    @app.get("/api/health", tags=["system"])
    async def health() -> dict:
        return {"status": "ok", "version": settings.app_version}

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon() -> Response:
        return Response(status_code=204)

    @app.get("/", tags=["system"])
    async def root() -> dict:
        return {
            "status": "ok",
            "version": settings.app_version,
            "docs": "/docs",
            "health": "/api/health",
        }

    @app.get("/.well-known/appspecific/com.chrome.devtools.json", include_in_schema=False)
    async def chrome_devtools_probe() -> Response:
        return Response(status_code=204)

    def _frontend_dist() -> Path | None:
        candidates: list[Path] = []
        if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
            candidates.append(Path(sys._MEIPASS) / "frontend" / "dist")  # type: ignore[attr-defined]
        candidates.append(Path(__file__).resolve().parents[2] / "frontend" / "dist")
        for candidate in candidates:
            if (candidate / "index.html").is_file():
                return candidate
        return None

    _dist = _frontend_dist()

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str, request: Request):
        if full_path == "api" or full_path.startswith(("api/", "docs", "redoc", "openapi.json")):
            return JSONResponse(status_code=404, content={"detail": "Not Found"})
        if _dist is not None:
            if full_path:
                _candidate = (_dist / full_path).resolve()
                if _candidate.is_relative_to(_dist.resolve()) and _candidate.is_file():
                    return FileResponse(_candidate)
            if "text/html" in request.headers.get("accept", ""):
                return FileResponse(_dist / "index.html")
            return JSONResponse(status_code=404, content={"detail": "Not Found"})
        if "text/html" in request.headers.get("accept", ""):
            return RedirectResponse(url=f"http://127.0.0.1:5173/{full_path}", status_code=307)
        return JSONResponse(status_code=404, content={"detail": "Not Found"})

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    # Create bound socket to avoid race condition, pass to uvicorn Server.serve()
    bound_socket, actual_port = _create_bound_socket(settings.host, settings.port)
    if actual_port != settings.port:
        _early_logger.warning("Port %d busy, using %d instead", settings.port, actual_port)
        print(f"[WARNING] Port {settings.port} busy, using {actual_port} instead", file=sys.stderr)

    config = uvicorn.Config(
        app,
        host=settings.host,
        port=actual_port,
        reload=settings.reload,
        log_config=_configure_uvicorn_logging(),
    )
    server = uvicorn.Server(config)
    # Pass pre-bound socket to avoid re-bind race
    server.run(sockets=[bound_socket])