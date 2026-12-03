"""Quarantine manager: isolate, restore, and securely delete executables."""

from __future__ import annotations

import asyncio
import os
import shutil
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from app.core.config import get_settings
from app.models.quarantine_item import QuarantineItem
from app.services.logger_service import get_logger_service
from app.utils.helpers import atomic_write_json, file_sha256, read_json, safe_filename


class QuarantineManager:
    """Move suspicious files into an isolated store with metadata tracking."""

    _DB_NAME = "quarantine.json"

    def __init__(self) -> None:
        self._settings = get_settings()
        self._logger = get_logger_service().get_logger("quarantine")
        self._items: dict[str, QuarantineItem] = {}
        Path(self._settings.quarantine_dir).mkdir(parents=True, exist_ok=True)
        self._load()
        self._seed_demo()

    # ------------------------------------------------------------------ #
    # Persistence
    # ------------------------------------------------------------------ #
    @property
    def _db_path(self) -> Path:
        return self._settings.data_dir / self._DB_NAME

    def _load(self) -> None:
        data = read_json(self._db_path, default=[]) or []
        for item in data:
            try:
                qi = QuarantineItem(**item)
                self._items[qi.id] = qi
            except Exception as exc:  # pragma: no cover - defensive
                self._logger.warning("skipping corrupt quarantine entry: %s", exc)

    def _save(self) -> None:
        atomic_write_json(
            self._db_path, [i.model_dump(mode="json") for i in self._items.values()]
        )

    def _seed_demo(self) -> None:
        """Create a couple of demo quarantined files so the page is not empty."""
        if self._items:
            return
        qdir = Path(self._settings.quarantine_dir)
        qdir.mkdir(parents=True, exist_ok=True)
        now = datetime.utcnow()
        demos = [
            ("invoice_2026.exe", "trojan", 348160, now),
            ("update_patch.msi", "suspicious", 1048576, now),
            ("keygen_setup.bat", "hacktool", 2048, now),
        ]
        for name, reason, size, ts in demos:
            dest = qdir / f"{safe_filename(name)}_{ts:%Y%m%d%H%M%S}"
            counter = 1
            while dest.exists():
                dest = qdir / f"{dest.stem}_{counter}{dest.suffix}"
                counter += 1
            try:
                with open(dest, "wb") as fh:
                    fh.write(os.urandom(min(size, 65536)))
            except OSError:
                pass
            item = QuarantineItem(
                original_path=str(qdir.parent / "downloads" / name),
                quarantine_path=str(dest),
                timestamp=ts,
                process_name=name,
                reason=reason,
                size_bytes=size,
            )
            self._items[item.id] = item
        self._save()

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    def list_items(self) -> List[QuarantineItem]:
        return list(self._items.values())

    def get_item(self, item_id: str) -> Optional[QuarantineItem]:
        return self._items.get(item_id)

    async def quarantine(
        self, source_path: str, reason: str = "manual", process_name: Optional[str] = None
    ) -> QuarantineItem:
        """Move a file into quarantine and record its metadata."""
        src = Path(source_path)
        if not src.exists():
            raise FileNotFoundError(f"Source not found: {source_path}")

        qdir = Path(self._settings.quarantine_dir)
        dest = qdir / f"{safe_filename(src.name)}_{datetime.utcnow():%Y%m%d%H%M%S}"
        counter = 1
        while dest.exists():
            dest = qdir / f"{dest.stem}_{counter}{dest.suffix}"
            counter += 1

        size = src.stat().st_size
        checksum = ""
        loop = asyncio.get_running_loop()
        try:
            checksum = await loop.run_in_executor(None, file_sha256, str(src))
        except Exception as exc:  # pragma: no cover - defensive
            self._logger.debug("checksum failed: %s", exc)

        await loop.run_in_executor(None, shutil.move, str(src), str(dest))

        item = QuarantineItem(
            original_path=str(src),
            quarantine_path=str(dest),
            process_name=process_name or src.stem,
            reason=reason,
            size_bytes=size,
        )
        self._items[item.id] = item
        self._save()
        self._logger.info("quarantined %s -> %s (sha256=%s)", src, dest, checksum[:12])
        return item

    async def restore(self, item_id: str) -> QuarantineItem:
        """Restore a quarantined file to its original location."""
        item = self._items.get(item_id)
        if not item:
            raise KeyError(f"Unknown quarantine id: {item_id}")
        if item.restored:
            raise RuntimeError("Item already restored.")

        qpath = Path(item.quarantine_path)
        if not qpath.exists():
            raise FileNotFoundError(f"Quarantined file missing: {qpath}")

        orig = Path(item.original_path)
        orig.parent.mkdir(parents=True, exist_ok=True)
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(None, shutil.move, str(qpath), str(orig))

        item.restored = True
        self._save()
        self._logger.info("restored %s -> %s", qpath, orig)
        return item

    async def delete_permanently(self, item_id: str, secure: bool = False) -> bool:
        """Permanently delete a quarantined file (optionally securely)."""
        item = self._items.get(item_id)
        if not item:
            return False
        qpath = Path(item.quarantine_path)
        loop = asyncio.get_running_loop()
        if qpath.exists():
            if secure:
                await loop.run_in_executor(None, self._secure_delete, qpath)
            else:
                await loop.run_in_executor(None, qpath.unlink, True)
        self._items.pop(item_id, None)
        self._save()
        self._logger.info("permanently deleted %s (secure=%s)", item_id, secure)
        return True

    # ------------------------------------------------------------------ #
    # Helpers
    # ------------------------------------------------------------------ #
    @staticmethod
    def _secure_delete(path: Path, passes: int = 3) -> None:
        """Overwrite file contents before deletion (best-effort)."""
        try:
            length = path.stat().st_size
            with open(path, "r+b", buffering=0) as fh:
                for _ in range(passes):
                    fh.seek(0)
                    fh.write(os.urandom(length))
                    fh.flush()
                    os.fsync(fh.fileno())
        except OSError:
            pass
        finally:
            try:
                path.unlink()
            except OSError:
                pass


_manager: Optional[QuarantineManager] = None


def get_quarantine_manager() -> QuarantineManager:
    """Return the singleton QuarantineManager instance."""
    global _manager
    if _manager is None:
        _manager = QuarantineManager()
    return _manager