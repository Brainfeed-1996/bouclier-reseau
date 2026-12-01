"""Structured logging service with rotating file handlers."""

from __future__ import annotations

import json
import logging
import logging.handlers
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

from app.core.config import get_settings

_LEVELS = {
    "DEBUG": logging.DEBUG,
    "INFO": logging.INFO,
    "WARNING": logging.WARNING,
    "ERROR": logging.ERROR,
    "CRITICAL": logging.CRITICAL,
}


class JsonFormatter(logging.Formatter):
    """Format log records as single-line JSON objects."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.utcfromtimestamp(record.created).isoformat() + "Z",
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        extra = getattr(record, "extra_data", None)
        if isinstance(extra, dict):
            payload.update(extra)
        return json.dumps(payload, default=str)


class LoggerService:
    """Central logging facade configured from application settings."""

    def __init__(self) -> None:
        settings = get_settings()
        self._settings = settings
        self._loggers: dict[str, logging.Logger] = {}
        self._configure_root()

    def _configure_root(self) -> None:
        root = logging.getLogger("bouclier")
        root.setLevel(_LEVELS.get(self._settings.log_level.upper(), logging.INFO))
        if root.handlers:
            return

        Path(self._settings.log_dir).mkdir(parents=True, exist_ok=True)

        console = logging.StreamHandler()
        console.setFormatter(
            logging.Formatter("%(asctime)s | %(levelname)-8s | %(name)s | %(message)s")
        )
        root.addHandler(console)

        file_handler = logging.handlers.RotatingFileHandler(
            Path(self._settings.log_dir) / "bouclier.log",
            maxBytes=self._settings.log_max_bytes,
            backupCount=self._settings.log_backup_count,
            encoding="utf-8",
        )
        file_handler.setFormatter(JsonFormatter())
        root.addHandler(file_handler)

    def get_logger(self, name: str) -> logging.Logger:
        """Return (and cache) a namespaced child logger."""
        if name not in self._loggers:
            self._loggers[name] = logging.getLogger(f"bouclier.{name}")
        return self._loggers[name]

    def log_alert(self, alert: dict[str, Any]) -> None:
        """Emit a structured alert record at WARNING level or above."""
        logger = self.get_logger("alerts")
        level = _LEVELS.get(str(alert.get("severity", "info")).upper(), logging.WARNING)
        logger.log(level, alert.get("message", "alert"), extra={"extra_data": alert})

    def write_report(self, title: str, lines: list[str]) -> Path:
        """Write a human-readable report file and return its path."""
        ts = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        path = Path(self._settings.log_dir) / f"report_{ts}.txt"
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(f"{title}\n{'=' * len(title)}\n")
            fh.write(f"Generated: {datetime.utcnow().isoformat()}Z\n\n")
            fh.write("\n".join(lines))
        return path

    def set_level(self, level: str) -> None:
        """Dynamically change the root log level."""
        logging.getLogger("bouclier").setLevel(
            _LEVELS.get(level.upper(), logging.INFO)
        )


_logger_service: Optional[LoggerService] = None


def get_logger_service() -> LoggerService:
    """Return the singleton LoggerService instance."""
    global _logger_service
    if _logger_service is None:
        _logger_service = LoggerService()
    return _logger_service