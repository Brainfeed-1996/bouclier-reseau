"""Application configuration management using Pydantic Settings."""

from __future__ import annotations

import sys
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


def _resolve_base_dir() -> Path:
    # Frozen (PyInstaller onefile): keep writable data (rules, history,
    # quarantine, logs) next to the executable so it survives restarts --
    # sys._MEIPASS is a fresh temp folder on every launch.
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    # Dev: the backend/ folder (two levels up from this file).
    return Path(__file__).resolve().parent.parent.parent


BASE_DIR = _resolve_base_dir()


class Settings(BaseSettings):
    """Centralised, environment-aware configuration for the backend."""

    model_config = SettingsConfigDict(
        env_prefix="BOUCLIER_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- Application ---
    app_name: str = "Bouclier Reseau"
    app_version: str = "1.1.1"
    api_prefix: str = "/api"
    debug: bool = True

    # --- Server ---
    host: str = "127.0.0.1"
    port: int = 8000
    reload: bool = False

    # --- CORS ---
    cors_origins: List[str] = Field(
        default_factory=lambda: [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    # --- Storage paths ---
    data_dir: Path = BASE_DIR / "data"
    log_dir: Path = BASE_DIR / "logs"
    quarantine_dir: Path = BASE_DIR / "quarantine"
    history_db: Path = BASE_DIR / "data" / "history.json"

    # --- Monitoring ---
    monitor_interval: float = 2.0          # seconds between polls
    history_limit: int = 5000              # max retained connection snapshots
    bandwidth_window: int = 30             # samples used for bandwidth calc
    dns_cache_ttl: int = 3600              # seconds
    port_scan_threshold: int = 50          # new ports before anomaly alert

    # --- Logging ---
    log_level: str = "INFO"
    log_max_bytes: int = 5 * 1024 * 1024   # 5 MB per file
    log_backup_count: int = 5

    # --- Voice alerts ---
    voice_enabled: bool = True
    voice_rate: int = 160                  # words per minute
    voice_volume: float = 1.0              # 0.0 - 1.0
    voice_name: str | None = None          # None -> system default

    # --- Firewall ---
    firewall_enabled: bool = True

    # --- Security ---
    require_admin: bool = True

    # --- System tray ---
    tray_enabled: bool = True
    dashboard_url: str = "http://127.0.0.1:5173"

    def ensure_dirs(self) -> None:
        """Create required directories on disk if they do not exist."""
        for directory in (self.data_dir, self.log_dir, self.quarantine_dir):
            Path(directory).mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance (singleton)."""
    settings = Settings()
    settings.ensure_dirs()
    return settings