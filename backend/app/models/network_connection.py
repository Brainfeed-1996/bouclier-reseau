"""Network connection data model."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class NetworkConnection(BaseModel):
    """A single tracked TCP/UDP connection."""

    pid: Optional[int] = None
    process_name: Optional[str] = None
    protocol: str = Field(..., description="TCP or UDP")
    local_addr: str = "0.0.0.0"
    remote_addr: str = "0.0.0.0"
    local_port: int = 0
    remote_port: int = 0
    state: str = Field(default="UNKNOWN", description="TCP state or UDP/empty")
    direction: str = Field(default="outbound", description="inbound or outbound")
    bytes_sent: int = Field(default=0, description="Cumulative bytes sent on this connection")
    bytes_received: int = Field(default=0, description="Cumulative bytes received on this connection")
    threat_level: str = Field(default="clean", description="threat level: clean, suspicious, malicious")
    country: str = Field(default="", description="ISO 3166-1 alpha-2 country code of the remote IP (GeoIP), empty if unknown/private")
    last_activity: datetime = Field(default_factory=datetime.utcnow, description="Last time bytes changed on this connection")
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    @property
    def key(self) -> str:
        """Stable identifier for de-duplication of connection snapshots."""
        return (
            f"{self.protocol}:{self.local_addr}:{self.local_port}-"
            f"{self.remote_addr}:{self.remote_port}:{self.pid}"
        )

    @property
    def is_active(self) -> bool:
        """Connection is active if ESTABLISHED or had recent activity (< 60s)."""
        if self.state == "ESTABLISHED":
            return True
        delta = (datetime.utcnow() - self.last_activity).total_seconds()
        return delta < 60