"""Quarantine item data model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class QuarantineItem(BaseModel):
    """Metadata describing a quarantined executable."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    original_path: str
    quarantine_path: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    process_name: Optional[str] = None
    reason: Optional[str] = None
    size_bytes: int = 0
    restored: bool = False