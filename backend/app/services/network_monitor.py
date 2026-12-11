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
import ipaddress
import os
import socket
import sys
import time
from collections import deque
from datetime import datetime
from pathlib import Path
from typing import Awaitable, Callable, Deque, Dict, List, Optional, Set

import psutil

from app.core.config import get_settings
from app.models.alert import Alert
from app.models.firewall_rule import FirewallRule
from app.models.network_connection import NetworkConnection
from app.models.system_stats import SystemStats
from app.services.firewall_manager import get_firewall_manager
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

        # GeoIP country resolution (offline DB-IP Lite MMDB, optional):
        # ip -> ISO 3166-1 alpha-2 code ("" if unknown/private).
        self._geoip_cache: Dict[str, str] = {}
        self._geoip_reader = None
        try:
            import geoip2.database  # type: ignore[import-untyped]

            _mmdb = Path(__file__).resolve().parents[2] / "data" / "geo" / "dbip-country-lite.mmdb"
            if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
                _mmdb = Path(sys._MEIPASS) / "data" / "geo" / "dbip-country-lite.mmdb"  # type: ignore[attr-defined]
            if _mmdb.exists():
                self._geoip_reader = geoip2.database.Reader(str(_mmdb))
                self._logger.info("GeoIP database loaded: %s", _mmdb)
            else:
                self._logger.warning("GeoIP database not found at %s (country resolution disabled)", _mmdb)
        except Exception as exc:  # pragma: no cover - defensive
            self._logger.warning("GeoIP unavailable: %s", exc)

        # Bandwidth sampling
        self._last_net: Optional[psutil._common.snetio] = None  # type: ignore[name-defined]
        self._last_net_time: float = 0.0
        self._bandwidth: Deque[tuple[float, float, float]] = deque(
            maxlen=self._settings.bandwidth_window
        )  # (ts, bytes_sent/s, bytes_recv/s)

        # Per-connection cumulative byte counters, keyed by NetworkConnection.key.
        self._conn_bytes: Dict[str, dict] = {}

        # Reverse DNS: IPs pending asynchronous resolution (kept out of the scan
        # loop because socket.gethostbyaddr blocks and can exceed the scan timeout).
        self._dns_pending: Set[str] = set()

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
        self._dns_task = asyncio.create_task(self._dns_resolver(), name="dns-resolver")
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
        if self._dns_task:
            self._dns_task.cancel()
            try:
                await self._dns_task
            except asyncio.CancelledError:
                pass
            self._dns_task = None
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
        try:
            connections = await asyncio.wait_for(
                loop.run_in_executor(None, self._collect_connections), timeout=10.0
            )
        except asyncio.TimeoutError:
            self._logger.warning("connection scan timed out; keeping previous snapshot")
            connections = list(self._connections.values())
        self._connections = {c.key: c for c in connections}
        self._evaluate_rule_hits(list(connections))

        try:
            stats = await asyncio.wait_for(
                loop.run_in_executor(None, self._collect_stats), timeout=10.0
            )
        except asyncio.TimeoutError:
            self._logger.warning("stats scan timed out; keeping previous stats")
            stats = getattr(self, "_current_stats", None) or SystemStats()
        self._current_stats = stats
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

    def _resolve_country(self, ip: str) -> str:
        """Resolve an IP to its ISO country code via the offline GeoIP DB.

        Returns "" for private/reserved/loopback addresses, unknown IPs,
        or when the database is unavailable. Results are cached per IP.
        """
        if not ip or ip == "0.0.0.0":
            return ""
        cached = self._geoip_cache.get(ip)
        if cached is not None:
            return cached
        code = ""
        if self._geoip_reader is not None:
            try:
                addr = ipaddress.ip_address(ip)
                if not addr.is_private:
                    resp = self._geoip_reader.country(ip)
                    code = resp.country.iso_code or ""
            except Exception:
                code = ""
        self._geoip_cache[ip] = code
        return code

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
            remote_addr = raddr.ip if raddr else "0.0.0.0"
            # Reverse DNS is resolved asynchronously (see _dns_resolver) to avoid
            # blocking socket.gethostbyaddr calls inside the scan loop.
            if remote_addr not in ("0.0.0.0", ""):
                self._dns_pending.add(remote_addr)
            remote_host = None

            # Determine threat level based on connection properties
            threat_level = self._assess_threat(pname, remote_addr, remote_port, proto)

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
                threat_level=threat_level,
                country=self._resolve_country(remote_addr),
            )
            results.append(nc)

            self._check_port_anomaly(nc, None)

        return results

    # ------------------------------------------------------------------ #
    # Firewall rule hit counting
    # ------------------------------------------------------------------ #
    @staticmethod
    def _rule_matches(rule: FirewallRule, conn: NetworkConnection) -> bool:
        """Return True when a live connection matches an enabled firewall rule."""
        if not rule.enabled:
            return False
        if rule.direction not in (conn.direction, "both"):
            return False
        if rule.protocol and rule.protocol.upper() != "ANY" and rule.protocol.upper() != conn.protocol:
            return False
        if rule.port is not None and rule.port not in (conn.local_port, conn.remote_port):
            return False
        if rule.program_path:
            pname = conn.process_name or ""
            if not pname:
                return False
            base = os.path.basename(rule.program_path).lower()
            if base != pname.lower() and pname.lower() not in rule.program_path.lower():
                return False
        return True

    def _evaluate_rule_hits(self, connections: List[NetworkConnection]) -> None:
        """Increment hit_count / last_hit on every rule matched by the current connections."""
        try:
            firewall = get_firewall_manager()
        except Exception as exc:  # pragma: no cover - defensive
            self._logger.debug("firewall manager unavailable for hit counting: %s", exc)
            return
        rules = firewall.list_rules()
        if not rules or not connections:
            return
        now = datetime.utcnow()
        for conn in connections:
            for rule in rules:
                if self._rule_matches(rule, conn):
                    rule.hit_count += 1
                    rule.last_hit = now

    def _collect_stats(self) -> SystemStats:
        """Compute aggregate statistics and update bandwidth history."""
        io = psutil.net_io_counters()
        now = time.time()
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
        now_dt = datetime.utcnow()
        for c in conns:
            current_keys.add(c.key)
            entry = self._conn_bytes.setdefault(
                c.key, {"bytes_sent": 0, "bytes_received": 0}
            )
            prev_sent = entry["bytes_sent"]
            prev_recv = entry["bytes_received"]
            entry["bytes_sent"] += share_sent
            entry["bytes_received"] += share_recv
            c.bytes_sent = entry["bytes_sent"]
            c.bytes_received = entry["bytes_received"]
            # Update last_activity if bytes actually changed
            if entry["bytes_sent"] != prev_sent or entry["bytes_received"] != prev_recv:
                c.last_activity = now_dt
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

    async def _dns_resolver(self) -> None:
        """Resolve pending remote IPs in the background without blocking scans."""
        loop = asyncio.get_running_loop()
        while self._running:
            ip = None
            if self._dns_pending:
                ip = self._dns_pending.pop()
            if ip:
                try:
                    result = await asyncio.wait_for(
                        loop.run_in_executor(None, socket.gethostbyaddr, ip), timeout=3.0
                    )
                    host = result[0] if result else None
                except Exception:
                    host = None
                self._dns_cache[ip] = (host, time.monotonic() + self._settings.dns_cache_ttl)
            await asyncio.sleep(0.5)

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

    def _assess_threat(self, process_name: Optional[str], remote_addr: str, remote_port: int, proto: str) -> str:
        """Basic threat assessment for a connection."""
        if not process_name:
            return "clean"
        pname = process_name.lower()
        # Suspicious: common malware ports or unknown processes on privileged ports
        suspicious_ports = {4444, 5555, 6666, 7777, 8888, 9999, 31337, 12345, 54321}
        if remote_port in suspicious_ports:
            return "suspicious"
        # Suspicious: non-system process on privileged port (< 1024)
        if remote_port < 1024 and not any(sys in pname for sys in ("system", "svchost", "lsass", "services")):
            return "suspicious"
        # Malicious: known bad IPs would go here (placeholder for threat intel)
        return "clean"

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