"""Assorted helper utilities used across the backend."""

from __future__ import annotations

import hashlib
import ipaddress
import json
import os
import socket
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional


def utc_now() -> datetime:
    """Return the current UTC timestamp."""
    return datetime.utcnow()


def iso(dt: Optional[datetime] = None) -> str:
    """Serialise a datetime to an ISO-8601 string."""
    return (dt or utc_now()).isoformat()


def parse_iso(value: str) -> Optional[datetime]:
    """Parse an ISO-8601 string into a datetime, returning None on failure."""
    try:
        return datetime.fromisoformat(value)
    except (ValueError, TypeError):
        return None


def is_private_ip(addr: str) -> bool:
    """Return True if the address is private/loopback/link-local."""
    try:
        ip = ipaddress.ip_address(addr)
        return ip.is_private or ip.is_loopback or ip.is_link_local
    except ValueError:
        return False


def is_valid_ip(addr: str) -> bool:
    """Return True if ``addr`` is a valid IPv4/IPv6 address."""
    try:
        ipaddress.ip_address(addr)
        return True
    except ValueError:
        return False


def format_bytes(num: float) -> str:
    """Human-readable byte size (e.g. ``1.5 MB``)."""
    for unit in ("B", "KB", "MB", "GB", "TB", "PB"):
        if abs(num) < 1024.0:
            return f"{num:3.1f} {unit}"
        num /= 1024.0
    return f"{num:.1f} EB"


def format_bps(bytes_per_sec: float) -> str:
    """Human-readable transfer rate."""
    return f"{format_bytes(bytes_per_sec)}/s"


def safe_filename(name: str) -> str:
    """Return a filesystem-safe version of ``name``."""
    keep = "-_.() abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    return "".join(c for c in name if c in keep).strip() or "unnamed"


def file_sha256(path: str | os.PathLike[str], chunk_size: int = 65536) -> str:
    """Compute the SHA-256 hex digest of a file."""
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(chunk_size), b""):
            digest.update(chunk)
    return digest.hexdigest()


def atomic_write_json(path: str | os.PathLike[str], data: Any) -> None:
    """Write ``data`` as JSON atomically (temp file + replace)."""
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(target.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, default=str)
    os.replace(tmp, target)


def read_json(path: str | os.PathLike[str], default: Any = None) -> Any:
    """Read JSON from ``path``, returning ``default`` on any error."""
    try:
        with open(path, "r", encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, json.JSONDecodeError):
        return default


def throttle(last_call: float, min_interval: float) -> bool:
    """Return True if ``min_interval`` seconds elapsed since ``last_call``.

    Intended for rate-limiting repeated work. Returns the current timestamp
    when allowed so callers can store it.
    """
    now = time.monotonic()
    if now - last_call >= min_interval:
        return True
    return False


def resolve_hostname(host: str, timeout: float = 1.0) -> Optional[str]:
    """Best-effort reverse DNS lookup with timeout. Returns None on failure."""
    if not host or is_valid_ip(host) is False:
        return None
    original = socket.getdefaulttimeout()
    try:
        socket.setdefaulttimeout(timeout)
        return socket.gethostbyaddr(host)[0]
    except (socket.herror, socket.gaierror, socket.timeout, OSError):
        return None
    finally:
        socket.setdefaulttimeout(original)


def truncate(text: str, length: int = 120) -> str:
    """Truncate ``text`` to ``length`` characters with an ellipsis."""
    return text if len(text) <= length else text[: length - 3] + "..."


def merge_dicts(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    """Recursively merge ``override`` into ``base`` (returns a new dict)."""
    result = dict(base)
    for key, value in override.items():
        if key in result and isinstance(result[key], dict) and isinstance(value, dict):
            result[key] = merge_dicts(result[key], value)
        else:
            result[key] = value
    return result