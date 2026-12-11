"""Application configuration model (API-facing)."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class AppConfig(BaseModel):
    """User-configurable settings exposed through the REST API."""

    language: str = Field(default="fr")
    monitor_interval: float = Field(default=2.0, ge=0.5, le=60.0)
    bandwidth_window: int = Field(default=30, ge=5, le=600)
    port_scan_threshold: int = Field(default=50, ge=5, le=1000)
    dns_cache_ttl: int = Field(default=3600, ge=60, le=86400)

    voice_enabled: bool = True
    voice_rate: int = Field(default=160, ge=80, le=400)
    voice_volume: float = Field(default=1.0, ge=0.0, le=1.0)
    voice_name: Optional[str] = None

    firewall_enabled: bool = True
    log_level: str = Field(default="INFO")

    cors_origins: List[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )