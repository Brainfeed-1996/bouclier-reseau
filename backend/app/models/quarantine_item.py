"""Quarantine item data model."""

from __future__ import annotations

import hashlib
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from pydantic import BaseModel, Field


class QuarantineItem(BaseModel):
    """Metadata describing a quarantined executable."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    original_path: str
    quarantine_path: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    process_name: Optional[str] = None
    process_id: Optional[int] = None
    reason: Optional[str] = None
    size_bytes: int = 0
    file_name: Optional[str] = None
    file_hash: Optional[str] = None
    sha256: Optional[str] = None
    threat_type: str = "suspicious"
    threat_name: Optional[str] = None
    severity: str = "medium"
    detected_at: Optional[datetime] = None
    quarantined_at: Optional[datetime] = None
    restored: bool = False
    signature: Optional[str] = None
    engine_version: Optional[str] = None
    can_restore: bool = True
    is_false_positive: bool = False
    scan_results: List[dict] = Field(default_factory=list)

    def model_post_init(self, __context) -> None:
        if not self.file_name and self.original_path:
            self.file_name = Path(self.original_path).name
        if not self.threat_name and self.reason:
            self.threat_name = self.reason
        if not self.detected_at:
            self.detected_at = self.timestamp
        if not self.quarantined_at:
            self.quarantined_at = self.timestamp
        if self.sha256 is None and self.file_hash:
            self.sha256 = self.file_hash
