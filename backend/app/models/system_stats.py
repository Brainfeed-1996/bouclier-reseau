"""System statistics data model."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field


class SystemStats(BaseModel):
    """A point-in-time snapshot of aggregate network statistics."""

    bytes_sent: int = 0
    bytes_recv: int = 0
    packets_sent: int = 0
    packets_recv: int = 0
    connections: int = 0
    bandwidth_up_bps: float = Field(default=0.0, description="Current upload rate in bytes per second")
    bandwidth_down_bps: float = Field(default=0.0, description="Current download rate in bytes per second")
    timestamp: datetime = Field(default_factory=datetime.utcnow)