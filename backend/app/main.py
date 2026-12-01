"""FastAPI application entry point for the Bouclier Reseau backend."""

from __future__ import annotations

import asyncio
import os
import subprocess
import webbrowser
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import add_alert, router as api_router
from app.core.config import get_settings
from app.core.security import ensure_security
from app.models.alert import Alert
from app.services.logger_service import get_logger_service
from app.services.network_monitor import get_monitor
from app.services.voice_alerts import get_voice_service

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

    tray = None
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
                "exit": tray.exit_requested.set,
            }
        )
        tray.start()

        async def _tray_exit_watcher() -> None:
            await loop.run_in_executor(None, tray.exit_requested.wait)
            _log.info("tray exit requested; shutting down")
            await monitor.stop()
            get_voice_service().stop()
            os._exit(0)

        asyncio.create_task(_tray_exit_watcher())
        _log.info("tray service integrated")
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


def create_app() -> FastAPI:
    """Application factory."""
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Network shield backend: monitoring, firewall, quarantine, alerts.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(api_router, prefix=settings.api_prefix)

    @app.get("/health", tags=["system"])
    async def health() -> dict:
        return {"status": "ok", "version": settings.app_version}

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
