"""System tray integration for Bouclier Reseau.

Uses ``pystray`` to render a persistent notification-area icon with a context
menu that drives the FastAPI backend running in the same process.

The service is optional: if ``pystray``/``Pillow`` are unavailable or
``settings.tray_enabled`` is false, the module still imports cleanly and
``TrayService.start()`` is a no-op.
"""

from __future__ import annotations

import os
import sys
import threading
import webbrowser
from typing import Callable, Dict, Optional

from app.core.config import get_settings
from app.services.logger_service import get_logger_service

_log = get_logger_service().get_logger("tray")

try:  # pragma: no cover - optional dependency
    import pystray
    from PIL import Image
    _TRAY_AVAILABLE = True
except Exception as exc:  # pragma: no cover - optional dependency
    pystray = None  # type: ignore[assignment]
    Image = None  # type: ignore[assignment]
    _TRAY_AVAILABLE = False
    _log.debug("tray dependencies unavailable: %s", exc)


def resource_path(relative: str) -> str:
    """Resolve an asset path for both dev and PyInstaller bundled modes."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, relative)  # type: ignore[attr-defined]
    here = os.path.abspath(__file__)
    root = here
    for _ in range(8):
        if os.path.exists(os.path.join(root, "pyproject.toml")) or os.path.exists(
            os.path.join(root, "assets", "icon.ico")
        ):
            break
        new_root = os.path.dirname(root)
        if new_root == root:
            break
        root = new_root
    return os.path.join(root, relative)


class TrayService:
    """Background system-tray icon driven by the backend process."""

    def __init__(
        self,
        callbacks: Optional[Dict[str, Callable]] = None,
        settings=None,
    ) -> None:
        self._settings = settings or get_settings()
        self._log = get_logger_service().get_logger("tray")
        cb = callbacks or {}
        self._on_show_dashboard = cb.get("show_dashboard", self._default_show_dashboard)
        self._on_scan_now = cb.get("scan_now", lambda: None)
        self._on_toggle_monitoring = cb.get("toggle_monitoring", lambda: None)
        self._on_open_firewall = cb.get("open_firewall", lambda: None)
        self._on_view_quarantine = cb.get("view_quarantine", lambda: None)
        self._on_open_settings = cb.get("open_settings", lambda: None)
        self._on_exit = cb.get("exit", self._default_exit)

        self._icon: Optional["pystray.Icon"] = None  # type: ignore[name-defined]
        self._thread: Optional[threading.Thread] = None
        self._stopped = threading.Event()
        self.exit_requested = threading.Event()

    # ------------------------------------------------------------------ #
    # Default callbacks (overridable by the caller / main.py)
    # ------------------------------------------------------------------ #
    def _default_show_dashboard(self) -> None:
        url = self._settings.dashboard_url
        if getattr(sys, "frozen", False):
            # Packaged exe serves the frontend itself on the API port.
            url = f"http://{self._settings.host}:{self._settings.port}"
        webbrowser.open(url)

    def _default_exit(self) -> None:
        self.exit_requested.set()

    # ------------------------------------------------------------------ #
    # Lifecycle
    # ------------------------------------------------------------------ #
    @property
    def available(self) -> bool:
        return _TRAY_AVAILABLE and bool(self._settings.tray_enabled)

    def start(self) -> None:
        """Launch the tray icon in a background daemon thread."""
        if not self.available:
            self._log.info("tray service disabled or unavailable")
            # Do NOT set exit_requested - let the main app continue without tray
            return
        if self._thread and self._thread.is_alive():
            return
        self._stopped.clear()
        self._thread = threading.Thread(target=self._run, name="bouclier-tray", daemon=True)
        self._thread.start()
        self._log.info("tray service started")

    def _run(self) -> None:
        try:
            self._icon = self._build_icon()
            self._icon.run()
        except Exception as exc:  # pragma: no cover - defensive
            self._log.error("tray service error: %s", exc)
        finally:
            self._stopped.set()
            self.exit_requested.set()

    def stop(self, timeout: float = 5.0) -> None:
        """Request a graceful shutdown of the tray icon."""
        self._stopped.set()
        if self._icon is not None:
            try:
                self._icon.stop()
            except Exception as exc:  # pragma: no cover - defensive
                self._log.debug("tray stop error: %s", exc)
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=timeout)
        self._log.info("tray service stopped")

    # ------------------------------------------------------------------ #
    # Icon / menu construction
    # ------------------------------------------------------------------ #
    def _load_image(self):
        if Image is None:
            return None
        path = resource_path("assets/icon.ico")
        if not os.path.exists(path):
            path = resource_path("assets/icon.svg")
        try:
            return Image.open(path)
        except Exception as exc:  # pragma: no cover - defensive
            self._log.warning("could not load tray icon %s: %s", path, exc)
            return None

    def _build_icon(self):
        image = self._load_image()
        if image is None:
            raise RuntimeError("tray icon image could not be loaded")

        menu = pystray.Menu(  # type: ignore[attr-defined]
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Show Dashboard",
                lambda _i, _a: self._safe(self._on_show_dashboard),
                default=True,
            ),
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Scan Now",
                lambda _i, _a: self._safe(self._on_scan_now),
            ),
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Pause/Resume Monitoring",
                lambda _i, _a: self._safe(self._on_toggle_monitoring),
            ),
            pystray.Menu.SEPARATOR,
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Open Firewall",
                lambda _i, _a: self._safe(self._on_open_firewall),
            ),
            pystray.MenuItem(  # type: ignore[attr-defined]
                "View Quarantine",
                lambda _i, _a: self._safe(self._on_view_quarantine),
            ),
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Settings",
                lambda _i, _a: self._safe(self._on_open_settings),
            ),
            pystray.Menu.SEPARATOR,
            pystray.MenuItem(  # type: ignore[attr-defined]
                "Exit",
                lambda _i, _a: self._safe(self._on_exit),
            ),
        )

        icon = pystray.Icon(  # type: ignore[attr-defined]
            "Bouclier Reseau",
            image,
            title=self._settings.app_name,
            menu=menu,
        )
        try:
            icon.notify(self._settings.app_name, "Protection active")
        except Exception:  # pragma: no cover - notification best effort
            pass
        return icon

    # ------------------------------------------------------------------ #
    # Notifications
    # ------------------------------------------------------------------ #
    def notify(self, title: str, message: str) -> None:
        """Show a Windows toast/balloon notification for an alert."""
        if self._icon is None:
            return
        try:
            self._icon.notify(title, message)  # type: ignore[attr-defined]
        except Exception as exc:  # pragma: no cover - best effort
            self._log.debug("tray notification failed: %s", exc)

    # ------------------------------------------------------------------ #
    # Internals
    # ------------------------------------------------------------------ #
    def _safe(self, fn: Callable) -> None:
        try:
            fn()
        except Exception as exc:  # pragma: no cover - defensive
            self._log.error("tray callback error: %s", exc)
