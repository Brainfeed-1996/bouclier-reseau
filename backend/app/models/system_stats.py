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
    timestamp: datetime = Field(default_factory=datetime.utcnow)