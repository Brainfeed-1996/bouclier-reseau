"""Blocked IP data model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class BlockedIP(BaseModel):
    """A blocked IP address with associated firewall rule."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    ip_address: str
    reason: Optional[str] = None
    blocked_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = None
    is_active: bool = True
    source: Literal["manual", "auto"] = "manual"
    direction: str = Field(default="inbound", description="inbound or outbound")
    rule_id: str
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


class UnblockIPRequest(BaseModel):
    """Request to unblock an IP."""

    ip: str


class UnblockIPResponse(BaseModel):
    """Response from unblock operation."""

    unblocked: bool
    ip: str
    message: str
