"""Text-to-speech voice alert service built on pyttsx3.

Speech is dispatched to a background thread so the async event loop is never
blocked. Priority/urgent alerts can interrupt or queue ahead of normal ones.
"""

from __future__ import annotations

import asyncio
import threading
from queue import PriorityQueue
from typing import Optional

from app.core.config import get_settings
from app.services.logger_service import get_logger_service

# Priority weights: lower number == higher priority.
_PRIORITY = {"urgent": 0, "warning": 1, "info": 2}


class VoiceAlertService:
    """Non-blocking TTS with a priority queue and worker thread."""

    def __init__(self) -> None:
        self._settings = get_settings()
        self._logger = get_logger_service().get_logger("voice")
        self._queue: "PriorityQueue[tuple[int, int, str]]" = PriorityQueue()
        self._counter = 0
        self._lock = threading.Lock()
        self._worker: Optional[threading.Thread] = None
        self._stop = threading.Event()
        self._engine = None

    # ------------------------------------------------------------------ #
    # Lifecycle
    # ------------------------------------------------------------------ #
    def start(self) -> None:
        """Initialise the TTS engine and start the worker thread."""
        if not self._settings.voice_enabled:
            self._logger.info("voice alerts disabled")
            return
        if self._worker and self._worker.is_alive():
            return
        self._stop.clear()
        self._init_engine()
        self._worker = threading.Thread(target=self._run, name="voice-worker", daemon=True)
        self._worker.start()
        self._logger.info("voice alert service started")

    def stop(self) -> None:
        """Signal the worker to stop and join it."""
        self._stop.set()
        self._queue.put((0, 0, ""))  # sentinel
        if self._worker and self._worker.is_alive():
            self._worker.join(timeout=3.0)
        self._worker = None

    def _init_engine(self) -> None:
        try:
            import pyttsx3

            self._engine = pyttsx3.init()
            self._engine.setProperty("rate", self._settings.voice_rate)
            self._engine.setProperty("volume", self._settings.voice_volume)
            if self._settings.voice_name:
                try:
                    self._engine.setProperty("voice", self._settings.voice_name)
                except Exception:
                    self._logger.debug("configured voice not available")
        except Exception as exc:  # pragma: no cover - platform specific
            self._logger.error("failed to init TTS engine: %s", exc)
            self._engine = None

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    async def speak(self, text: str, priority: str = "info") -> None:
        """Queue a message for speech synthesis (async, non-blocking)."""
        if not self._settings.voice_enabled or not text:
            return
        with self._lock:
            self._counter += 1
            seq = self._counter
        weight = _PRIORITY.get(priority.lower(), 2)
        self._queue.put((weight, seq, text))

    async def announce_alert(self, alert: dict) -> None:
        """Speak an alert dict using its severity as the priority."""
        severity = str(alert.get("severity", "info"))
        priority = "urgent" if severity == "critical" else severity
        message = alert.get("message", "")
        if alert.get("process_name"):
            message = f"{message} Process: {alert['process_name']}."
        await self.speak(message, priority=priority)

    # ------------------------------------------------------------------ #
    # Worker
    # ------------------------------------------------------------------ #
    def _run(self) -> None:
        while not self._stop.is_set():
            try:
                item = self._queue.get(timeout=0.5)
            except Exception:
                continue
            weight, _seq, text = item
            if weight == 0 and not text:
                break
            if self._engine is None:
                continue
            try:
                self._engine.say(text)
                self._engine.runAndWait()
            except Exception as exc:  # pragma: no cover - platform specific
                self._logger.error("speech failed: %s", exc)
                # Attempt to reinit once.
                self._init_engine()


_service: Optional[VoiceAlertService] = None


def get_voice_service() -> VoiceAlertService:
    """Return the singleton VoiceAlertService instance."""
    global _service
    if _service is None:
        _service = VoiceAlertService()
    return _service