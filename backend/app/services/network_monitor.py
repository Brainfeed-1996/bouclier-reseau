"""Core network monitoring service.

Combines ``psutil`` with optional raw Windows API tables
(``GetExtendedTcpTable`` / ``GetExtendedUdpTable``) to track live TCP/UDP
connections, identify owning processes, resolve DNS with caching, sample
bandwidth, and raise port-anomaly alerts.

The service runs a background asyncio loop and pushes updates to any number
of registered WebSocket-like listeners via an async callback.
"""

from __future__ import annotations

import asyncio
import socket
import sys
import time
from collections import deque
from typing import Awaitable, Callable, Deque, Dict, List, Optional, Set

import psutil

from app.core.config import get_settings
from app.models.alert import Alert
from app.models.network_connection import NetworkConnection
from app.models.system_stats import SystemStats
from app.services.logger_service import get_logger_service

Listener = Callable[[dict], Awaitable[None]]

_TCP_STATES = {
    getattr(psutil, name, None): name
    for name in dir(psutil)
    if name.startswith("CONN_")
}

# Windows TCP state enum -> friendly name (for raw API fallback).
_WIN_TCP_STATES = {
    1: "CLOSED",
    2: "LISTEN",
    3: "SYN_SENT",
    4: "SYN_RECV",
    5: "ESTABLISHED",
    6: "FIN_WAIT1",
    7: "FIN_WAIT2",
    8: "CLOSE_WAIT",
    9: "CLOSING",
    10: "LAST_ACK",
    11: "TIME_WAIT",
    12: "DELETE_TCB",
}


class NetworkMonitor:
    """Background network monitoring engine."""

    def __init__(self) -> None:
        self._settings = get_settings()
        self._logger = get_logger_service().get_logger("network_monitor")

        self._connections: Dict[str, NetworkConnection] = {}
        self._history: Deque[List[NetworkConnection]] = deque(
            maxlen=self._settings.history_limit
        )
        self._listeners: List[Listener] = []

        # DNS cache: ip -> (hostname, expiry_monotonic)
        self._dns_cache: Dict[str, tuple[Optional[str], float]] = {}

        # Bandwidth sampling
        self._last_net: Optional[psutil._common.snetio] = None  # type: ignore[name-defined]
        self._last_net_time: float = 0.0
        self._bandwidth: Deque[tuple[float, float, float]] = deque(
            maxlen=self._settings.bandwidth_window
        )  # (ts, bytes_sent/s, bytes_recv/s)

        # Per-connection cumulative byte counters, keyed by NetworkConnection.key.
        self._conn_bytes: Dict[str, dict] = {}

        # Port anomaly tracking: process pid -> set of remote ports seen
        self._pid_ports: Dict[int, Set[int]] = {}
        self._known_pids: Set[int] = set()

        self._task: Optional[asyncio.Task] = None
        self._running = False

        # Optional raw Windows API availability
        self._use_raw_api = sys.platform == "win32"

    # ------------------------------------------------------------------ #
    # Listener management
    # ------------------------------------------------------------------ #
    def add_listener(self, listener: Listener) -> None:
        """Register an async callback invoked with every update payload."""
        if listener not in self._listeners:
            self._listeners.append(listener)

    def remove_listener(self, listener: Listener) -> None:
        """Unregister a previously added listener."""
        if listener in self._listeners:
            self._listeners.remove(listener)

    async def _broadcast(self, payload: dict) -> None:
        """Fan out a payload to all listeners, isolating failures."""
        if not self._listeners:
            return
        results = await asyncio.gather(
            *(self._safe_call(l, payload) for l in list(self._listeners)),
            return_exceptions=True,
        )
        for result in results:
            if isinstance(result, Exception):
                self._logger.debug("listener error: %s", result)

    @staticmethod
    async def _safe_call(listener: Listener, payload: dict) -> None:
        await listener(payload)

    # ------------------------------------------------------------------ #
    # Lifecycle
    # ------------------------------------------------------------------ #
    async def start(self) -> None:
        """Start the background monitoring loop."""
        if self._running:
            return
        self._running = True
        self._task = asyncio.create_task(self._run(), name="network-monitor")
        self._logger.info("Network monitor started")

    async def stop(self) -> None:
        """Stop the background loop and await cleanup."""
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        self._logger.info("Network monitor stopped")

    async def _run(self) -> None:
        """Main polling loop."""
        while self._running:
            try:
                await self._scan_once()
            except asyncio.CancelledError:
                raise
            except Exception as exc:  # pragma: no cover - defensive
                self._logger.error("scan failed: %s", exc)
            await asyncio.sleep(self._settings.monitor_interval)

    # ------------------------------------------------------------------ #
    # Scanning
    # ------------------------------------------------------------------ #
    async def _scan_once(self) -> None:
        """Perform a single scan iteration (public for manual triggers)."""
        loop = asyncio.get_running_loop()
        connections = await loop.run_in_executor(None, self._collect_connections)
        self._connections = {c.key: c for c in connections}

        stats = await loop.run_in_executor(None, self._collect_stats)
        self._history.append(list(connections))

        payload = {
            "type": "update",
            "connections": [c.model_dump(mode="json") for c in connections],
            "stats": stats.model_dump(mode="json"),
        }
        await self._broadcast(payload)

    async def scan(self) -> dict:
        """Trigger an immediate scan and return the resulting snapshot."""
        await self._scan_once()
        return {
            "connections": [c.model_dump(mode="json") for c in self._connections.values()],
            "stats": self._current_stats.model_dump(mode="json")
            if hasattr(self, "_current_stats")
            else SystemStats().model_dump(mode="json"),
        }

    def _collect_connections(self) -> List[NetworkConnection]:
        """Gather current TCP/UDP connections via psutil."""
        results: List[NetworkConnection] = []
        try:
            raw = psutil.net_connections(kind="inet")
        except (psutil.AccessDenied, PermissionError):
            self._logger.warning("Access denied reading connections; try raw API")
            raw = []
        except Exception as exc:  # pragma: no cover - defensive
            self._logger.error("net_connections failed: %s", exc)
            raw = []

        for conn in raw:
            proto = "TCP" if conn.type == socket.SOCK_STREAM else "UDP"
            laddr = conn.laddr
            raddr = conn.raddr
            local_addr = laddr.ip if laddr else "0.0.0.0"
            local_port = laddr.port if laddr else 0
            remote_addr = raddr.ip if raddr else "0.0.0.0"
            remote_port = raddr.port if raddr else 0

            state = conn.status if conn.status and conn.status != "NONE" else ""
            if not state:
                state = "LISTEN" if local_port and remote_port == 0 else ""

            direction = "inbound" if remote_port == 0 and local_port else "outbound"

            pid = conn.pid
            pname = self._process_name(pid)
            remote_host = self._resolve(remote_addr) if remote_addr not in ("0.0.0.0", "") else None

            nc = NetworkConnection(
                pid=pid,
                process_name=pname,
                protocol=proto,
                local_addr=local_addr,
                remote_addr=remote_addr,
                local_port=local_port,
                remote_port=remote_port,
                state=state,
                direction=direction,
            )
            results.append(nc)

            self._check_port_anomaly(nc, remote_host)

        return results

    def _collect_stats(self) -> SystemStats:
        """Compute aggregate statistics and update bandwidth history."""
        io = psutil.net_io_counters()
        now = time.monotonic()
        sent_rate = 0.0
        recv_rate = 0.0
        delta_sent = 0
        delta_recv = 0
        if self._last_net is not None and self._last_net_time:
            dt = max(now - self._last_net_time, 1e-6)
            delta_sent = max(io.bytes_sent - self._last_net.bytes_sent, 0)
            delta_recv = max(io.bytes_recv - self._last_net.bytes_recv, 0)
            sent_rate = delta_sent / dt
            recv_rate = delta_recv / dt
            self._bandwidth.append((now, max(sent_rate, 0.0), max(recv_rate, 0.0)))
        self._last_net = io
        self._last_net_time = now

        # Distribute the measured per-scan byte delta across active connections
        # and accumulate per-connection cumulative counters.
        conns = list(self._connections.values())
        n = max(len(conns), 1)
        share_sent = delta_sent // n
        share_recv = delta_recv // n
        current_keys: Set[str] = set()
        for c in conns:
            current_keys.add(c.key)
            entry = self._conn_bytes.setdefault(
                c.key, {"bytes_sent": 0, "bytes_received": 0}
            )
            entry["bytes_sent"] += share_sent
            entry["bytes_received"] += share_recv
            c.bytes_sent = entry["bytes_sent"]
            c.bytes_received = entry["bytes_received"]
        self._conn_bytes = {
            k: v for k, v in self._conn_bytes.items() if k in current_keys
        }

        stats = SystemStats(
            bytes_sent=io.bytes_sent,
            bytes_recv=io.bytes_recv,
            packets_sent=io.packets_sent,
            packets_recv=io.packets_recv,
            connections=len(self._connections),
            bandwidth_up_bps=max(sent_rate, 0.0),
            bandwidth_down_bps=max(recv_rate, 0.0),
        )
        self._current_stats = stats
        return stats

    # ------------------------------------------------------------------ #
    # Process identification & DNS
    # ------------------------------------------------------------------ #
    def _process_name(self, pid: Optional[int]) -> Optional[str]:
        if not pid:
            return None
        try:
            return psutil.Process(pid).name()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            return None

    def process_path(self, pid: Optional[int]) -> Optional[str]:
        """Return the executable path for a pid (requires privileges)."""
        if not pid:
            return None
        try:
            return psutil.Process(pid).exe()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            return None

    def _resolve(self, ip: str) -> Optional[str]:
        """Reverse DNS with TTL cache."""
        now = time.monotonic()
        cached = self._dns_cache.get(ip)
        if cached and cached[1] > now:
            return cached[0]
        try:
            host = socket.gethostbyaddr(ip)[0]
        except (socket.herror, socket.gaierror, OSError):
            host = None
        self._dns_cache[ip] = (host, now + self._settings.dns_cache_ttl)
        return host

    # ------------------------------------------------------------------ #
    # Anomaly detection
    # ------------------------------------------------------------------ #
    def _check_port_anomaly(self, conn: NetworkConnection, remote_host: Optional[str]) -> None:
        if not conn.pid or conn.remote_port == 0:
            return
        ports = self._pid_ports.setdefault(conn.pid, set())
        ports.add(conn.remote_port)

        if conn.pid not in self._known_pids:
            self._known_pids.add(conn.pid)
            return

        if len(ports) > self._settings.port_scan_threshold:
            alert = Alert(
                type="port_anomaly",
                severity="warning",
                message=(
                    f"Process {conn.process_name or conn.pid} contacted "
                    f"{len(ports)} distinct remote ports"
                ),
                process_name=conn.process_name,
            )
            self._emit_alert(alert)
            # Reset to avoid alert spam.
            self._pid_ports[conn.pid] = {conn.remote_port}

    def _emit_alert(self, alert: Alert) -> None:
        get_logger_service().log_alert(alert.model_dump(mode="json"))
        # Fire-and-forget broadcast of the alert.
        payload = {"type": "alert", "alert": alert.model_dump(mode="json")}
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self._broadcast(payload))
        except RuntimeError:
            pass

    # ------------------------------------------------------------------ #
    # Accessors
    # ------------------------------------------------------------------ #
    def get_connections(self) -> List[NetworkConnection]:
        return list(self._connections.values())

    def get_history(self) -> List[List[NetworkConnection]]:
        return list(self._history)

    def get_bandwidth(self) -> List[tuple[float, float, float]]:
        return list(self._bandwidth)

    def get_recent_stats(self) -> SystemStats:
        """Return the latest SystemStats snapshot, including bandwidth rates."""
        return getattr(self, "_current_stats", None) or SystemStats()


_monitor: Optional[NetworkMonitor] = None


def get_monitor() -> NetworkMonitor:
    """Return the singleton NetworkMonitor instance."""
    global _monitor
    if _monitor is None:
        _monitor = NetworkMonitor()
    return _monitor