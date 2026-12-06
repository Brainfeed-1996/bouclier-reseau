"""Blocked IP data model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class BlockedIP(BaseModel):
    """A blocked IP address with associated firewall rule."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    ip: str
    direction: str = Field(default="inbound", description="inbound or outbound")
    rule_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    reason: Optional[str] = None
    threat_level: Optional[str] = None
    process_name: Optional[str] = None


class AutoBlockRequest(BaseModel):
    """Request to automatically block all malicious IPs."""

    threat_levels: list[str] = Field(
        default=["malicious"],
        description="Threat levels to block (malicious, suspicious)",
    )
    direction: str = Field(default="inbound", description="inbound or outbound")
    dry_run: bool = Field(default=False, description="Only return what would be blocked")


class AutoBlockResponse(BaseModel):
    """Response from auto-block operation."""

    blocked_count: int
    blocked_ips: list[BlockedIP]
    errors: list[str]

