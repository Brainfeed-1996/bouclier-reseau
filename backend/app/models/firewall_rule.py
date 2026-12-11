"""Firewall rule data model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class FirewallRule(BaseModel):
    """A Windows Firewall rule managed by the application."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    name: str
    action: str = Field(default="block", description="block or allow")
    direction: str = Field(default="outbound", description="inbound or outbound")
    program_path: Optional[str] = None
    protocol: Optional[str] = None  # TCP / UDP / ANY
    port: Optional[int] = None
    enabled: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    hit_count: int = Field(default=0, description="Nombre de correspondances règle/trafic")
    last_hit: Optional[datetime] = None