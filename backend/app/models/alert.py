"""Alert data model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class Alert(BaseModel):
    """A security alert raised by the system."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    type: str = Field(..., description="e.g. port_anomaly, new_connection, firewall")
    severity: str = Field(default="info", description="info, warning, critical")
    message: str
    process_name: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    acknowledged: bool = False