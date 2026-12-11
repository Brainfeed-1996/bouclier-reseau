"""REST API and WebSocket routes for the Bouclier Reseau backend."""

from __future__ import annotations

import hashlib
import json
import os
import time
import uuid
from datetime import datetime
from pathlib import Path

import asyncio
from collections import deque
from typing import Deque, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
import psutil

from app.core.config import get_settings
from app.models.alert import Alert
from app.models.app_config import AppConfig
from app.models.blocked_ip import AutoBlockRequest, AutoBlockResponse, BlockedIP, UnblockIPRequest, UnblockIPResponse
from app.models.firewall_rule import FirewallRule
from app.models.network_connection import NetworkConnection
from app.models.quarantine_item import QuarantineItem
from app.models.report import (
    GeneratedReport,
    ReportConfig,
    ReportGenerateRequest,
    ReportGenerateResponse,
    ReportSnapshot,
    SettingsExportResponse,
    SettingsImportRequest,
)
from app.models.system_stats import SystemStats
from app.services.firewall_manager import get_firewall_manager
from app.services.logger_service import get_logger_service
from app.services.network_monitor import get_monitor
from app.services.quarantine_manager import get_quarantine_manager
from app.services.voice_alerts import get_voice_service
from app.utils.helpers import atomic_write_json, file_sha256, merge_dicts, read_json

router = APIRouter()
_log = get_logger_service().get_logger("api")

# In-memory alert ring buffer (newest last).
_ALERTS: Deque[Alert] = deque(maxlen=1000)


def add_alert(alert: Alert) -> None:
    """Register an alert so it is queryable via the API."""
    _ALERTS.append(alert)


def _seed_demo_alerts() -> None:
    """Populate a few demo alerts so the Alerts page is never empty."""
    from datetime import datetime, timedelta

    now = datetime.utcnow()
    samples = [
        Alert(type="threat", severity="critical", message="Connexion malveillante bloquee vers 185.220.101.4 (port 443)", process_name="svchost.exe", timestamp=now - timedelta(minutes=2)),
        Alert(type="network", severity="warning", message="Anomalie de scan de ports detectee (12 nouveaux ports)", process_name="chrome.exe", timestamp=now - timedelta(minutes=8)),
        Alert(type="firewall", severity="warning", message="Nouvelle regle de pare-feu proposee pour un processus inconnu", process_name="update_service.exe", timestamp=now - timedelta(minutes=15)),
        Alert(type="quarantine", severity="critical", message="Fichier suspect mis en quarantaine automatiquement", process_name="invoice_2026.exe", timestamp=now - timedelta(minutes=23)),
        Alert(type="connection", severity="info", message="Nouvelle connexion sortante vers un domaine de reputation inconnue", process_name="teams.exe", timestamp=now - timedelta(minutes=31)),
        Alert(type="system", severity="info", message="Analyse reseau periodique terminee sans erreur", process_name="system", timestamp=now - timedelta(minutes=45)),
    ]
    for sample in samples:
        _ALERTS.append(sample)


_seed_demo_alerts()


# --------------------------------------------------------------------------- #
# Request schemas
# --------------------------------------------------------------------------- #
class RuleCreate(BaseModel):
    name: str
    action: str = "block"
    direction: str = "outbound"
    program_path: Optional[str] = None
    protocol: Optional[str] = None
    port: Optional[int] = None
    enabled: bool = True


class RuleUpdate(BaseModel):
    name: Optional[str] = None
    action: Optional[str] = None
    direction: Optional[str] = None
    program_path: Optional[str] = None
    protocol: Optional[str] = None
    port: Optional[int] = None
    enabled: Optional[bool] = None


class SecureDeleteRequest(BaseModel):
    ids: List[str]
    secureWipe: bool = True


class RestoreRequest(BaseModel):
    id: str


class AcknowledgeRequest(BaseModel):
    id: str


class ScanRequest(BaseModel):
    reason: Optional[str] = "manual"


# --------------------------------------------------------------------------- #
# Connections
# --------------------------------------------------------------------------- #
@router.get("/connections", response_model=List[NetworkConnection])
async def get_connections() -> List[NetworkConnection]:
    """Return the current snapshot of network connections."""
    return get_monitor().get_connections()


@router.get("/connections/history")
async def get_connections_history(limit: int = Query(default=50, ge=1, le=1000)) -> dict:
    """Return historical connection snapshots (most recent last)."""
    history = get_monitor().get_history()
    tail = history[-limit:]
    return {
        "count": len(tail),
        "snapshots": [
            [c.model_dump(mode="json") for c in snapshot] for snapshot in tail
        ],
    }


# --------------------------------------------------------------------------- #
# Firewall
# --------------------------------------------------------------------------- #
@router.get("/firewall/rules", response_model=List[FirewallRule])
async def list_firewall_rules() -> List[FirewallRule]:
    return get_firewall_manager().list_rules()


@router.post("/firewall/rules", response_model=FirewallRule, status_code=201)
async def create_firewall_rule(payload: RuleCreate) -> FirewallRule:
    try:
        rule = FirewallRule(**payload.model_dump())
        return await get_firewall_manager().create_rule(rule)
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:  # pragma: no cover - defensive
        _log.error("create rule failed: %s", exc)
        raise HTTPException(status_code=500, detail="Failed to create firewall rule")


@router.put("/firewall/rules/{rule_id}", response_model=FirewallRule)
async def update_firewall_rule(rule_id: str, payload: RuleUpdate) -> FirewallRule:
    rule = await get_firewall_manager().update_rule(
        rule_id, payload.model_dump(exclude_unset=True)
    )
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule


@router.delete("/firewall/rules/{rule_id}")
async def delete_firewall_rule(rule_id: str) -> dict:
    ok = await get_firewall_manager().delete_rule(rule_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Rule not found")
    return {"deleted": rule_id}


# --------------------------------------------------------------------------- #
# Quarantine
# --------------------------------------------------------------------------- #
@router.get("/quarantine", response_model=List[QuarantineItem])
async def list_quarantine() -> List[QuarantineItem]:
    return get_quarantine_manager().list_items()


@router.post("/quarantine/restore", response_model=QuarantineItem)
async def restore_quarantine(payload: RestoreRequest) -> QuarantineItem:
    try:
        return await get_quarantine_manager().restore(payload.id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except (RuntimeError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/quarantine/{item_id}")
async def delete_quarantine(item_id: str, secure: bool = False) -> dict:
    ok = await get_quarantine_manager().delete_permanently(item_id, secure=secure)
    if not ok:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"deleted": item_id, "secure": secure}


@router.post("/quarantine/secure-delete")
async def secure_delete_quarantine(payload: SecureDeleteRequest) -> dict:
    deleted: List[str] = []
    missing: List[str] = []
    manager = get_quarantine_manager()
    for item_id in payload.ids:
        if await manager.delete_permanently(item_id, secure=payload.secureWipe):
            deleted.append(item_id)
        else:
            missing.append(item_id)
    return {"deleted": deleted, "missing": missing, "secure": payload.secureWipe}


# --------------------------------------------------------------------------- #
# Alerts
# --------------------------------------------------------------------------- #
@router.get("/alerts", response_model=List[Alert])
async def list_alerts(
    severity: Optional[str] = None,
    acknowledged: Optional[bool] = None,
    limit: int = Query(default=100, ge=1, le=1000),
) -> List[Alert]:
    items = list(_ALERTS)
    if severity:
        items = [a for a in items if a.severity == severity]
    if acknowledged is not None:
        items = [a for a in items if a.acknowledged == acknowledged]
    return items[-limit:]


@router.post("/alerts/acknowledge")
async def acknowledge_alert(payload: AcknowledgeRequest) -> dict:
    for alert in reversed(_ALERTS):
        if alert.id == payload.id:
            alert.acknowledged = True
            return {"acknowledged": alert.id}
    raise HTTPException(status_code=404, detail="Alert not found")


# --------------------------------------------------------------------------- #
# Stats
# --------------------------------------------------------------------------- #
@router.get("/stats", response_model=SystemStats)
async def get_stats() -> SystemStats:
    return get_monitor().get_recent_stats()


@router.get("/stats/bandwidth")
async def get_bandwidth() -> dict:
    bw = get_monitor().get_bandwidth()
    return {
        "samples": [
            {"timestamp": ts, "sent_bps": s, "recv_bps": r} for ts, s, r in bw
        ]
    }


@router.get("/stats/summary")
async def get_stats_summary() -> dict:
    """Dashboard stat cards computed from current connections + stats."""
    monitor = get_monitor()
    stats = monitor.get_recent_stats()
    connections = monitor.get_connections()

    total_connections = len(connections)
    active_connections = sum(1 for c in connections if c.is_active)
    blocked_connections = sum(1 for c in connections if c.threat_level == "malicious")

    by_protocol: Dict[str, int] = {}
    by_process: Dict[str, int] = {}
    for c in connections:
        by_protocol[c.protocol] = by_protocol.get(c.protocol, 0) + 1
        pname = c.process_name or "unknown"
        by_process[pname] = by_process.get(pname, 0) + 1

    top_processes = [
        {"process": name, "count": count}
        for name, count in sorted(
            by_process.items(), key=lambda item: item[1], reverse=True
        )[:5]
    ]

    return {
        "totalConnections": total_connections,
        "activeConnections": active_connections,
        "blockedConnections": blocked_connections,
        "bandwidthUp": stats.bandwidth_up_bps,
        "bandwidthDown": stats.bandwidth_down_bps,
        "connectionsByProtocol": by_protocol,
        "topProcesses": top_processes,
        "threatsDetected": len(_ALERTS),
    }


# --------------------------------------------------------------------------- #
# Configuration
# --------------------------------------------------------------------------- #
def _current_app_config() -> AppConfig:
    s = get_settings()
    return AppConfig(
        monitor_interval=s.monitor_interval,
        bandwidth_window=s.bandwidth_window,
        port_scan_threshold=s.port_scan_threshold,
        dns_cache_ttl=s.dns_cache_ttl,
        voice_enabled=s.voice_enabled,
        voice_rate=s.voice_rate,
        voice_volume=s.voice_volume,
        voice_name=s.voice_name,
        firewall_enabled=s.firewall_enabled,
        log_level=s.log_level,
        cors_origins=list(s.cors_origins),
    )


@router.get("/config", response_model=AppConfig)
async def get_config() -> AppConfig:
    return _current_app_config()


@router.put("/config", response_model=AppConfig)
async def update_config(payload: AppConfig) -> AppConfig:
    s = get_settings()
    current = _current_app_config().model_dump()
    merged = merge_dicts(current, payload.model_dump())
    # Apply to live settings object.
    for key, value in merged.items():
        if hasattr(s, key):
            setattr(s, key, value)
    # Propagate log level change.
    get_logger_service().set_level(s.log_level)
    _log.info("configuration updated")
    return _current_app_config()


# --------------------------------------------------------------------------- #
# Manual scan
# --------------------------------------------------------------------------- #
@router.post("/scan")
async def trigger_scan(payload: ScanRequest) -> dict:
    result = await get_monitor().scan()
    _log.info("manual scan triggered (%s)", payload.reason)
    return {"status": "ok", "connection_count": len(result.get("connections", []))}


# --------------------------------------------------------------------------- #
# WebSocket
# --------------------------------------------------------------------------- #
@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    """Stream real-time updates and alerts to a client."""
    # Accept with origin check for CORS - allow localhost frontend
    origin = websocket.headers.get("origin", "")
    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    if origin and origin not in allowed_origins:
        await websocket.close(code=4008)
        return
    await websocket.accept()
    monitor = get_monitor()

    async def _listener(payload: dict) -> None:
        try:
            await websocket.send_json(payload)
        except Exception:
            pass

    monitor.add_listener(_listener)
    try:
        # Send an initial snapshot immediately.
        await websocket.send_json(
            {
                "type": "snapshot",
                "connections": [
                    c.model_dump(mode="json") for c in monitor.get_connections()
                ],
            }
        )
        while True:
            # Keep the socket alive and answer client heartbeats (ping -> pong)
            # so the frontend heartbeat timeout never fires spuriously.
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except (ValueError, TypeError):
                msg = {}
            if isinstance(msg, dict) and msg.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception as exc:  # pragma: no cover - defensive
        _log.debug("ws closed: %s", exc)
    finally:
        monitor.remove_listener(_listener)

# ---------------------------------------------------------------------------
# Firewall IP block/unblock
# ---------------------------------------------------------------------------
class BlockIpRequest(BaseModel):
    ip: str
    direction: str = "inbound"


@router.post("/firewall/block-ip")
async def block_ip(payload: BlockIpRequest) -> dict:
    from app.utils.helpers import is_valid_ip
    if not is_valid_ip(payload.ip):
        raise HTTPException(status_code=400, detail="Invalid IP")
    rule = FirewallRule(name=f"Block IP {payload.ip}", action="block", direction=payload.direction)
    created = await get_firewall_manager().create_rule(rule)
    return {"blocked": payload.ip, "rule_id": created.id}


@router.post("/firewall/unblock-ip")
async def unblock_ip(payload: BlockIpRequest) -> dict:
    # find rule by name
    for r in get_firewall_manager().list_rules():
        if r.name == f"Block IP {payload.ip}":
            await get_firewall_manager().delete_rule(r.id)
            return {"unblocked": payload.ip}
    raise HTTPException(status_code=404, detail="No block rule for IP")


# ---------------------------------------------------------------------------
# Stats interfaces
# ---------------------------------------------------------------------------
@router.get("/stats/interfaces")
async def get_interfaces() -> dict:
    addrs = psutil.net_if_addrs()
    io = psutil.net_io_counters(pernic=True)
    result = []
    for name, addr_list in addrs.items():
        counters = io.get(name)
        result.append({
            "name": name,
            "addresses": [a.address for a in addr_list],
            "bytes_sent": getattr(counters, "bytes_sent", 0) if counters else 0,
            "bytes_recv": getattr(counters, "bytes_recv", 0) if counters else 0,
            "packets_sent": getattr(counters, "packets_sent", 0) if counters else 0,
            "packets_recv": getattr(counters, "packets_recv", 0) if counters else 0,
        })
    return {"interfaces": result}


# ---------------------------------------------------------------------------
# Quarantine scan file
# ---------------------------------------------------------------------------
class ScanFileRequest(BaseModel):
    path: str


@router.post("/quarantine/scan-file")
async def scan_file(payload: ScanFileRequest) -> dict:
    p = Path(payload.path)
    if not p.exists() or not p.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    h = file_sha256(str(p))
    known = {"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"}
    return {"path": str(p), "sha256": h, "threat": h in known, "size": p.stat().st_size}


# ---------------------------------------------------------------------------
# Alerts history
# ---------------------------------------------------------------------------
@router.get("/alerts/history")
async def alerts_history(page: int = Query(default=1, ge=1), page_size: int = Query(default=50, ge=1, le=500)) -> dict:
    items = list(_ALERTS)
    total = len(items)
    start = (page - 1) * page_size
    chunk = items[start:start + page_size]
    return {"total": total, "page": page, "page_size": page_size, "items": [a.model_dump(mode="json") for a in chunk]}


# ---------------------------------------------------------------------------
# System health
# ---------------------------------------------------------------------------
@router.get("/system/health")
async def system_health() -> dict:
    cpu = psutil.cpu_percent(interval=0.1)
    mem = psutil.virtual_memory()
    disk = psutil.disk_usage("/")
    boot = psutil.boot_time()
    uptime = time.time() - boot
    return {
        "cpu_percent": cpu,
        "memory": {"total": mem.total, "used": mem.used, "percent": mem.percent},
        "disk": {"total": disk.total, "used": disk.used, "percent": disk.percent},
        "uptime_seconds": uptime,
    }


@router.get("/system/processes")
async def get_system_processes() -> dict:
    """Return list of processes with network consumption."""
    processes = []
    for proc in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent", "exe", "username"]):
        try:
            info = proc.info
            # Get network connections for this process
            connections = []
            try:
                for conn in proc.connections(kind="inet"):
                    connections.append({
                        "local_addr": conn.laddr.ip if conn.laddr else None,
                        "local_port": conn.laddr.port if conn.laddr else None,
                        "remote_addr": conn.raddr.ip if conn.raddr else None,
                        "remote_port": conn.raddr.port if conn.raddr else None,
                        "status": conn.status,
                    })
            except (psutil.AccessDenied, psutil.NoSuchProcess):
                pass

            processes.append({
                "pid": info.get("pid"),
                "name": info.get("name"),
                "cpu_percent": info.get("cpu_percent", 0),
                "memory_percent": info.get("memory_percent", 0),
                "exe": info.get("exe"),
                "username": info.get("username"),
                "connection_count": len(connections),
                "connections": connections,
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    # Sort by CPU usage descending
    processes.sort(key=lambda p: p.get("cpu_percent", 0), reverse=True)

    return {"processes": processes}


@router.get("/system/dns-cache")
async def get_dns_cache() -> dict:
    """Return current DNS cache from the network monitor."""
    monitor = get_monitor()
    cache_entries = []

    for ip, (hostname, expiry) in monitor._dns_cache.items():
        import time
        ttl_remaining = max(0, int(expiry - time.monotonic()))
        cache_entries.append({
            "ip": ip,
            "hostname": hostname,
            "ttl_seconds": ttl_remaining,
            "expired": ttl_remaining == 0,
        })

    # Sort by IP
    cache_entries.sort(key=lambda x: x["ip"])

    return {
        "entries": cache_entries,
        "total": len(cache_entries),
    }


# ---------------------------------------------------------------------------
# Firewall: Auto-block threats & Block list
# ---------------------------------------------------------------------------
@router.post("/firewall/auto-block-threats", response_model=AutoBlockResponse)
async def auto_block_threats(payload: AutoBlockRequest) -> AutoBlockResponse:
    """Automatically create firewall rules to block all detected malicious IPs."""
    monitor = get_monitor()
    firewall = get_firewall_manager()
    connections = monitor.get_connections()

    blocked_ips: list[BlockedIP] = []
    errors: list[str] = []

    threat_levels = set(payload.threat_levels)
    direction = payload.direction

    for conn in connections:
        if conn.threat_level not in threat_levels:
            continue
        if conn.remote_addr in ("0.0.0.0", "::", ""):
            continue

        # Check if already blocked
        already_blocked = False
        for rule in firewall.list_rules():
            if rule.name == f"Block IP {conn.remote_addr}":
                already_blocked = True
                break

        if already_blocked:
            continue

        if payload.dry_run:
            blocked_ips.append(
                BlockedIP(
                    ip_address=conn.remote_addr,
                    direction=direction,
                    rule_id="dry-run",
                    reason=f"Threat level: {conn.threat_level}",
                    threat_level=conn.threat_level,
                    process_name=conn.process_name,
                    source="auto",
                    is_active=True,
                )
            )
            continue

        try:
            rule = FirewallRule(
                name=f"Block IP {conn.remote_addr}",
                action="block",
                direction=direction,
            )
            created = await firewall.create_rule(rule)
            blocked_ips.append(
                BlockedIP(
                    ip_address=conn.remote_addr,
                    direction=direction,
                    rule_id=created.id,
                    reason=f"Threat level: {conn.threat_level}",
                    threat_level=conn.threat_level,
                    process_name=conn.process_name,
                    source="auto",
                    is_active=True,
                    blocked_at=created.created_at,
                )
            )
        except Exception as exc:
            _log.error("failed to block IP %s: %s", conn.remote_addr, exc)
            errors.append(f"{conn.remote_addr}: {exc}")

    return AutoBlockResponse(
        blocked_count=len(blocked_ips),
        blocked_ips=blocked_ips,
        errors=errors,
    )


@router.get("/firewall/block-list", response_model=list[BlockedIP])
async def get_block_list() -> list[BlockedIP]:
    """Return the list of currently blocked IPs (firewall rules created by Bouclier)."""
    firewall = get_firewall_manager()
    blocked_ips: list[BlockedIP] = []

    for rule in firewall.list_rules():
        if rule.name.startswith("Block IP "):
            ip = rule.name.replace("Block IP ", "")
            blocked_ips.append(
                BlockedIP(
                    id=rule.id,
                    ip_address=ip,
                    direction=rule.direction,
                    rule_id=rule.id,
                    blocked_at=rule.created_at,
                    is_active=rule.enabled,
                    source="manual",
                )
            )

    return blocked_ips


@router.delete("/firewall/block-list/{ip}", response_model=UnblockIPResponse)
async def unblock_ip_from_list(ip: str) -> UnblockIPResponse:
    """Unblock an IP by removing its firewall rule."""
    from app.utils.helpers import is_valid_ip

    if not is_valid_ip(ip):
        raise HTTPException(status_code=400, detail="Invalid IP")

    firewall = get_firewall_manager()

    # Find and delete the rule
    for rule in firewall.list_rules():
        if rule.name == f"Block IP {ip}":
            await firewall.delete_rule(rule.id)
            return UnblockIPResponse(unblocked=True, ip=ip, message=f"IP {ip} unblocked successfully")

    raise HTTPException(status_code=404, detail=f"No block rule found for IP {ip}")


# ---------------------------------------------------------------------------
# Reports: Generate, List, Get
# ---------------------------------------------------------------------------
_REPORTS_DB: dict[str, GeneratedReport] = {}


def _build_report_snapshot(config: ReportConfig) -> ReportSnapshot:
    """Build a report snapshot from current system data."""
    monitor = get_monitor()
    firewall = get_firewall_manager()
    quarantine = get_quarantine_manager()

    connections = monitor.get_connections()
    alerts_list = list(_ALERTS)
    rules = firewall.list_rules()
    quarantine_items = quarantine.list_items()
    stats = monitor.get_recent_stats()

    # Date range filtering
    from datetime import datetime

    from_ms = 0
    to_ms = int(datetime.utcnow().timestamp() * 1000)
    if config.date_range.get("from"):
        try:
            from_ms = int(datetime.fromisoformat(config.date_range["from"]).timestamp() * 1000)
        except Exception:
            pass
    if config.date_range.get("to"):
        try:
            to_ms = int(datetime.fromisoformat(config.date_range["to"]).timestamp() * 1000)
        except Exception:
            pass

    def in_range(ts: datetime) -> bool:
        ms = int(ts.timestamp() * 1000)
        return from_ms <= ms <= to_ms

    filtered_connections = [c for c in connections if in_range(c.last_activity)]
    filtered_alerts = [a for a in alerts_list if in_range(a.timestamp)]
    filtered_quarantine = [q for q in quarantine_items if in_range(q.quarantined_at or q.timestamp)]

    # Determine sections to include
    sections = config.sections or _default_sections(config.type)

    # Summary stats
    summary = _build_summary(config.type, filtered_connections, filtered_alerts, rules, filtered_quarantine, stats)

    # Charts
    charts = _build_charts(filtered_connections, filtered_alerts, rules, filtered_quarantine, stats)

    # Tables
    tables = _build_tables(filtered_connections, filtered_alerts, rules, filtered_quarantine, stats)

    return ReportSnapshot(
        type=config.type,
        title=config.title,
        template=config.template,
        format=config.format,
        date_range=config.date_range,
        sections=sections,
        summary=summary,
        charts=charts,
        tables=tables,
    )


def _default_sections(report_type: str) -> list[str]:
    defaults = {
        "network": ["connectionsProtocol", "topProcesses", "connectionsTable"],
        "security": ["alertsSeverity", "alertsTimeline", "alertsTable"],
        "firewall": ["firewallActions", "firewallHits", "rulesTable"],
        "quarantine": ["quarantineSeverity", "quarantineTimeline", "quarantineTable"],
        "system": ["systemMetrics", "systemInterfaces"],
    }
    return defaults.get(report_type, [])


def _build_summary(
    report_type: str,
    connections: list,
    alerts: list,
    rules: list,
    quarantine: list,
    stats,
) -> list:
    from app.models.report import ReportSummaryStat

    summary = []
    if report_type == "network":
        summary = [
            ReportSummaryStat(label="Connexions", value=len(connections), format="number"),
            ReportSummaryStat(label="Établies", value=sum(1 for c in connections if c.state == "ESTABLISHED"), format="number"),
            ReportSummaryStat(label="Protocoles", value=len(set(c.protocol for c in connections)), format="number"),
            ReportSummaryStat(label="Processus", value=len(set(c.process_name for c in connections if c.process_name)), format="number"),
        ]
    elif report_type == "security":
        summary = [
            ReportSummaryStat(label="Total alertes", value=len(alerts), format="number"),
            ReportSummaryStat(label="Critique", value=sum(1 for a in alerts if a.severity == "critical"), format="number"),
            ReportSummaryStat(label="Avertissement", value=sum(1 for a in alerts if a.severity == "warning"), format="number"),
            ReportSummaryStat(label="Info", value=sum(1 for a in alerts if a.severity == "info"), format="number"),
        ]
    elif report_type == "firewall":
        summary = [
            ReportSummaryStat(label="Total règles", value=len(rules), format="number"),
            ReportSummaryStat(label="Activé", value=sum(1 for r in rules if r.enabled), format="number"),
            ReportSummaryStat(label="Règles de blocage", value=sum(1 for r in rules if r.action == "block"), format="number"),
            ReportSummaryStat(label="Total coups", value=sum(r.hit_count for r in rules), format="number"),
        ]
    elif report_type == "quarantine":
        summary = [
            ReportSummaryStat(label="En quarantaine", value=len(quarantine), format="number"),
            ReportSummaryStat(label="Critique", value=sum(1 for q in quarantine if q.severity == "critical"), format="number"),
            ReportSummaryStat(label="Élevé", value=sum(1 for q in quarantine if q.severity == "high"), format="number"),
            ReportSummaryStat(label="Restaurable", value=sum(1 for q in quarantine if q.can_restore), format="number"),
        ]
    elif report_type == "system":
        summary = [
            ReportSummaryStat(label="Utilisation CPU", value=getattr(stats, "cpu_usage", 0), format="percent"),
            ReportSummaryStat(label="Mémoire", value=getattr(stats, "memory_usage", 0), format="percent"),
            ReportSummaryStat(label="Disque", value=getattr(stats, "disk_usage", 0), format="percent"),
            ReportSummaryStat(label="Temps de fonctionnement", value=getattr(stats, "uptime", 0), format="number"),
        ]
    return summary


def _build_charts(
    connections: list,
    alerts: list,
    rules: list,
    quarantine: list,
    stats,
) -> dict:
    from app.models.report import ChartDatum, ProcessDatum, TimelineDatum, ReportCharts

    COLORS = {
        "red": "#ef4444",
        "amber": "#f59e0b",
        "blue": "#3b82f6",
        "green": "#22c55e",
        "purple": "#a855f7",
    }

    # Alerts by severity
    alerts_by_severity = [
        ChartDatum(name="Critique", value=sum(1 for a in alerts if a.severity == "critical"), color=COLORS["red"]),
        ChartDatum(name="Avertissement", value=sum(1 for a in alerts if a.severity == "warning"), color=COLORS["amber"]),
        ChartDatum(name="Info", value=sum(1 for a in alerts if a.severity == "info"), color=COLORS["blue"]),
    ]

    # Alerts timeline (12 buckets)
    now = int(datetime.utcnow().timestamp() * 1000)
    alerts_timeline = []
    for i in range(12):
        bucket_start = now - (11 - i) * 3600000  # 1 hour buckets for last 12 hours
        bucket_end = bucket_start + 3600000
        bucket_alerts = [a for a in alerts if bucket_start <= int(a.timestamp.timestamp() * 1000) < bucket_end]
        alerts_timeline.append(
            TimelineDatum(
                time=datetime.fromtimestamp(bucket_start / 1000).strftime("%H:%M"),
                critical=sum(1 for a in bucket_alerts if a.severity == "critical"),
                warning=sum(1 for a in bucket_alerts if a.severity == "warning"),
                info=sum(1 for a in bucket_alerts if a.severity == "info"),
            )
        )

    # Connections by protocol
    protocol_counts: dict[str, int] = {}
    for c in connections:
        protocol_counts[c.protocol] = protocol_counts.get(c.protocol, 0) + 1
    connections_by_protocol = [
        ChartDatum(name=proto, value=count, color=list(COLORS.values())[i % len(COLORS)])
        for i, (proto, count) in enumerate(protocol_counts.items())
    ]

    # Top processes
    process_map: dict[str, ProcessDatum] = {}
    for c in connections:
        key = f"{c.pid}-{c.process_name}"
        existing = process_map.get(key)
        if not existing:
            process_map[key] = ProcessDatum(name=c.process_name or "Unknown", connections=1, bandwidth=(c.bytes_sent or 0) + (c.bytes_received or 0))
        else:
            existing.connections += 1
            existing.bandwidth += (c.bytes_sent or 0) + (c.bytes_received or 0)
    top_processes = sorted(process_map.values(), key=lambda p: p.bandwidth, reverse=True)[:6]

    # Firewall by action
    firewall_by_action = [
        ChartDatum(name="Autoriser", value=sum(1 for r in rules if r.action == "allow"), color=COLORS["green"]),
        ChartDatum(name="Bloquer", value=sum(1 for r in rules if r.action == "block"), color=COLORS["red"]),
        ChartDatum(name="Surveiller", value=sum(1 for r in rules if r.action == "monitor"), color=COLORS["amber"]),
    ]

    # Firewall hits
    firewall_hits = [
        {"name": r.name, "hits": r.hit_count}
        for r in sorted(rules, key=lambda r: r.hit_count, reverse=True)[:5]
    ]

    # Quarantine by severity
    quarantine_by_severity = [
        ChartDatum(name="Critique", value=sum(1 for q in quarantine if q.severity == "critical"), color=COLORS["red"]),
        ChartDatum(name="Élevé", value=sum(1 for q in quarantine if q.severity == "high"), color=COLORS["amber"]),
        ChartDatum(name="Moyen", value=sum(1 for q in quarantine if q.severity == "medium"), color=COLORS["blue"]),
        ChartDatum(name="Faible", value=sum(1 for q in quarantine if q.severity == "low"), color=COLORS["green"]),
    ]

    # Quarantine timeline
    quarantine_timeline = []
    for i in range(12):
        bucket_start = now - (11 - i) * 3600000
        bucket_end = bucket_start + 3600000
        bucket_q = [q for q in quarantine if bucket_start <= int((q.quarantined_at or q.timestamp).timestamp() * 1000) < bucket_end]
        crit_high = sum(1 for q in bucket_q if q.severity in ("critical", "high"))
        medium = sum(1 for q in bucket_q if q.severity == "medium")
        low = sum(1 for q in bucket_q if q.severity == "low")
        quarantine_timeline.append(
            TimelineDatum(
                time=datetime.fromtimestamp(bucket_start / 1000).strftime("%H:%M"),
                critical=crit_high,
                warning=medium,
                info=low,
            )
        )

    # System metrics
    system_metrics = [
        ChartDatum(name="CPU", value=getattr(stats, "cpu_usage", 0), color=COLORS["blue"]),
        ChartDatum(name="Mémoire", value=getattr(stats, "memory_usage", 0), color=COLORS["purple"]),
        ChartDatum(name="Disque", value=getattr(stats, "disk_usage", 0), color=COLORS["amber"]),
    ]

    return ReportCharts(
        alerts_by_severity=alerts_by_severity,
        alerts_timeline=alerts_timeline,
        connections_by_protocol=connections_by_protocol,
        top_processes=top_processes,
        firewall_by_action=firewall_by_action,
        firewall_hits=firewall_hits,
        quarantine_by_severity=quarantine_by_severity,
        quarantine_timeline=quarantine_timeline,
        system_metrics=system_metrics,
    ).model_dump()


def _build_tables(
    connections: list,
    alerts: list,
    rules: list,
    quarantine: list,
    stats,
) -> dict:
    return {
        "connections": [
            {
                "id": c.id,
                "process": c.process_name,
                "protocol": c.protocol,
                "local": f"{c.local_addr}:{c.local_port}",
                "remote": f"{c.remote_addr}:{c.remote_port}",
                "state": c.state,
                "threat": c.threat_level,
            }
            for c in connections[:50]
        ],
        "rules": [
            {
                "id": r.id,
                "name": r.name,
                "action": r.action,
                "direction": r.direction,
                "enabled": r.enabled,
                "hits": r.hit_count,
            }
            for r in rules
        ],
        "quarantine": [
            {
                "id": q.id,
                "file": q.file_name,
                "threat": q.threat_name,
                "severity": q.severity,
                "size": q.size_bytes,
                "detected": q.quarantined_at.isoformat() if q.quarantined_at else q.timestamp.isoformat(),
            }
            for q in quarantine[:50]
        ],
        "alerts": [
            {
                "id": a.id,
                "title": a.message,
                "severity": a.severity,
                "type": a.type,
                "time": a.timestamp.isoformat(),
            }
            for a in alerts[:50]
        ],
        "interfaces": [
            {
                "name": i.name,
                "ip": i.ip_address,
                "mac": i.mac_address,
                "speed": i.speed,
                "is_up": i.is_up,
            }
            for i in getattr(stats, "network_interfaces", [])
        ],
    }


@router.post("/reports/generate", response_model=ReportGenerateResponse)
async def generate_report(payload: ReportGenerateRequest) -> ReportGenerateResponse:
    """Generate a security report based on the provided configuration."""
    snapshot = _build_report_snapshot(payload.config)

    # Serialize snapshot to JSON for size calculation
    import json

    json_data = snapshot.model_dump_json()
    size = len(json_data.encode("utf-8"))

    report = GeneratedReport(
        id=uuid.uuid4().hex,
        title=payload.config.title,
        type=payload.config.type,
        format=payload.config.format,
        generated_at=datetime.utcnow(),
        data={"snapshot": snapshot.model_dump(mode="json")},
        size=size,
    )
    _REPORTS_DB[report.id] = report

    # Generate download URL
    download_url = f"/api/reports/export?report_id={report.id}&format={payload.config.format}"

    return ReportGenerateResponse(report=report, download_url=download_url)


@router.get("/reports/export")
async def export_report(report_id: str, format: str = "json") -> dict:
    """Export a generated report in the specified format."""
    report = _REPORTS_DB.get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    snapshot = report.snapshot

    if format == "json":
        return snapshot.model_dump(mode="json")

    if format == "html":
        html = _snapshot_to_html(snapshot)
        from fastapi.responses import HTMLResponse

        return HTMLResponse(content=html, media_type="text/html")

    if format == "csv":
        csv_content = _snapshot_to_csv(snapshot)
        from fastapi.responses import Response

        return Response(content=csv_content, media_type="text/csv", headers={
            "Content-Disposition": f"attachment; filename=report_{report_id}.csv"
        })

    if format == "pdf":
        # For PDF, return HTML that can be printed to PDF
        html = _snapshot_to_html(snapshot)
        from fastapi.responses import HTMLResponse

        return HTMLResponse(content=html, media_type="text/html")

    raise HTTPException(status_code=400, detail=f"Unsupported format: {format}")


@router.get("/reports", response_model=list[GeneratedReport])
async def list_reports() -> list[GeneratedReport]:
    """List all generated reports."""
    return list(_REPORTS_DB.values())


@router.get("/reports/{report_id}", response_model=GeneratedReport)
async def get_report(report_id: str) -> GeneratedReport:
    """Get a specific generated report by ID."""
    report = _REPORTS_DB.get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


def _snapshot_to_html(snapshot: ReportSnapshot) -> str:
    """Convert report snapshot to HTML."""
    html_parts = [
        "<!DOCTYPE html>",
        "<html lang=\"fr\">",
        "<head>",
        "<meta charset=\"utf-8\">",
        f"<title>{snapshot.title}</title>",
        "<style>",
        "body { font-family: system-ui, sans-serif; margin: 40px; color: #1e293b; }",
        "h1 { color: #1e293b; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }",
        "h2 { color: #334155; margin-top: 30px; }",
        ".meta { color: #64748b; margin-bottom: 20px; }",
        ".kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin: 20px 0; }",
        ".kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; }",
        ".kpi-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }",
        ".kpi-value { font-size: 24px; font-weight: 700; color: #1e293b; }",
        "table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }",
        "th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e2e8f0; }",
        "th { background: #f1f5f9; color: #475569; text-transform: uppercase; font-size: 11px; }",
        ".bar-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 13px; }",
        ".bar-label { width: 150px; color: #334155; }",
        ".bar-track { flex: 1; height: 10px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }",
        ".bar-fill { display: block; height: 100%; border-radius: 999px; }",
        ".bar-value { width: 80px; text-align: right; font-family: monospace; color: #475569; }",
        "</style>",
        "</head>",
        "<body>",
        f"<h1>{snapshot.title}</h1>",
        f"<div class=\"meta\">Type: {snapshot.type} • Template: {snapshot.template} • Format: {snapshot.format} • Generated: {snapshot.generated_at} • Range: {snapshot.date_range.get('from', 'all')} → {snapshot.date_range.get('to', 'now')}</div>",
        "<div class=\"kpis\">",
    ]

    for stat in snapshot.summary:
        value_str = str(stat.value)
        if stat.format == "bytes":
            value_str = f"{stat.value:,} bytes"
        elif stat.format == "percent":
            value_str = f"{stat.value}%"
        html_parts.append(
            f"<div class=\"kpi\"><div class=\"kpi-label\">{stat.label}</div><div class=\"kpi-value\">{value_str}</div></div>"
        )

    html_parts.append("</div>")

    # Render sections
    for section_id in snapshot.sections:
        html_parts.append(f"<h2>{section_id}</h2>")

        if section_id == "connectionsProtocol":
            html_parts.append(_render_bar_chart("Distribution des protocoles", snapshot.charts.get("connections_by_protocol", [])))
        elif section_id == "topProcesses":
            html_parts.append(_render_table("Principaux processus", ["Processus", "Connexions", "Bande passante"],
                [[p["name"], str(p["connections"]), f"{p['bandwidth']:,} bytes"] for p in snapshot.charts.get("top_processes", [])]))
        elif section_id == "connectionsTable":
            html_parts.append(_render_table("Détails connexions", ["Processus", "Protocole", "Local", "Distant", "État", "Menace"],
                [[c["process"], c["protocol"], c["local"], c["remote"], c["state"], c["threat"]] for c in snapshot.tables.get("connections", [])]))
        elif section_id == "alertsSeverity":
            html_parts.append(_render_bar_chart("Alertes par gravité", snapshot.charts.get("alerts_by_severity", [])))
        elif section_id == "alertsTimeline":
            html_parts.append(_render_table("Chronologie alertes", ["Temps", "Critique", "Avertissement", "Info"],
                [[t["time"], str(t["critical"]), str(t["warning"]), str(t["info"])] for t in snapshot.charts.get("alerts_timeline", [])]))
        elif section_id == "alertsTable":
            html_parts.append(_render_table("Détails alertes", ["Titre", "Gravité", "Type", "Temps"],
                [[a["title"], a["severity"], a["type"], a["time"]] for a in snapshot.tables.get("alerts", [])]))
        elif section_id == "firewallActions":
            html_parts.append(_render_bar_chart("Règles par action", snapshot.charts.get("firewall_by_action", [])))
        elif section_id == "firewallHits":
            html_parts.append(_render_table("Principales règles par coups", ["Règle", "Coups"],
                [[r["name"], str(r["hits"])] for r in snapshot.charts.get("firewall_hits", [])]))
        elif section_id == "rulesTable":
            html_parts.append(_render_table("Détails règles", ["Nom", "Action", "Direction", "Activé", "Coups"],
                [[r["name"], r["action"], r["direction"], "Oui" if r["enabled"] else "Non", str(r["hits"])] for r in snapshot.tables.get("rules", [])]))
        elif section_id == "quarantineSeverity":
            html_parts.append(_render_bar_chart("Menaces par gravité", snapshot.charts.get("quarantine_by_severity", [])))
        elif section_id == "quarantineTimeline":
            html_parts.append(_render_table("Chronologie détections", ["Temps", "Critique/Élevé", "Moyen", "Faible"],
                [[t["time"], str(t["critical"]), str(t["warning"]), str(t["info"])] for t in snapshot.charts.get("quarantine_timeline", [])]))
        elif section_id == "quarantineTable":
            html_parts.append(_render_table("Fichiers en quarantaine", ["Fichier", "Menace", "Gravité", "Taille", "Détecté"],
                [[q["file"], q["threat"], q["severity"], f"{q['size']:,} bytes", q["detected"]] for q in snapshot.tables.get("quarantine", [])]))
        elif section_id == "systemMetrics":
            html_parts.append(_render_bar_chart("Utilisation ressources", snapshot.charts.get("system_metrics", [])))
        elif section_id == "systemInterfaces":
            html_parts.append(_render_table("Interfaces réseau", ["Nom", "IP", "MAC", "Vitesse", "Up"],
                [[i["name"], i["ip"], i["mac"], f"{i['speed']} Mbps", "Oui" if i["is_up"] else "Non"] for i in snapshot.tables.get("interfaces", [])]))

    html_parts.append("</body></html>")
    return "\n".join(html_parts)


def _render_bar_chart(title: str, data: list) -> str:
    if not data:
        return f"<p>Aucune donnée pour {title}</p>"
    total = sum(d.get("value", 0) for d in data) or 1
    rows = []
    for d in data:
        w = round((d.get("value", 0) / total) * 100)
        color = d.get("color", "#3b82f6")
        rows.append(
            f"<div class=\"bar-row\"><span class=\"bar-label\">{d.get('name', '')}</span>"
            f"<span class=\"bar-track\"><span class=\"bar-fill\" style=\"width:{w}%;background:{color}\"></span></span>"
            f"<span class=\"bar-value\">{d.get('value', 0)}</span></div>"
        )
    return f"<section><h2>{title}</h2>{''.join(rows)}</section>"


def _render_table(title: str, headers: list, rows: list) -> str:
    if not rows:
        return f"<p>Aucune donnée pour {title}</p>"
    head = "".join(f"<th>{h}</th>" for h in headers)
    body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in row) + "</tr>" for row in rows)
    return f"<section><h2>{title}</h2><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></section>"


def _snapshot_to_csv(snapshot: ReportSnapshot) -> str:
    """Convert report snapshot to CSV."""
    import csv
    import io

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["Section", "Métrique", "Valeur"])

    for stat in snapshot.summary:
        value_str = str(stat.value)
        if stat.format == "bytes":
            value_str = f"{stat.value:,} bytes"
        elif stat.format == "percent":
            value_str = f"{stat.value}%"
        writer.writerow(["summary", stat.label, value_str])

    charts = snapshot.charts
    if isinstance(charts, dict):
        chart_dict = charts
    else:
        chart_dict = charts.model_dump()

    for section_id in snapshot.sections:
        if section_id in ("connectionsProtocol", "alertsSeverity", "firewallActions", "quarantineSeverity", "systemMetrics"):
            data = chart_dict.get(section_id.replace("Protocol", "_by_protocol").replace("Severity", "_by_severity").replace("Actions", "_by_action").replace("Metrics", "_metrics"), [])
            for d in data:
                writer.writerow([section_id, d.get("name", ""), str(d.get("value", 0))])
        elif section_id in ("topProcesses",):
            for p in chart_dict.get("top_processes", []):
                writer.writerow([section_id, p.get("name", ""), f"{p.get('connections', 0)} conns, {p.get('bandwidth', 0)} bytes"])
        elif section_id in ("alertsTimeline", "quarantineTimeline"):
            for t in chart_dict.get(section_id, []):
                writer.writerow([section_id, t.get("time", ""), f"C{t.get('critical',0)} W{t.get('warning',0)} I{t.get('info',0)}"])
        elif section_id in ("firewallHits",):
            for r in chart_dict.get("firewall_hits", []):
                writer.writerow([section_id, r.get("name", ""), str(r.get("hits", 0))])
        elif section_id in ("connectionsTable",):
            for c in snapshot.tables.get("connections", []):
                writer.writerow([section_id, c.get("process", ""), f"{c.get('protocol')} {c.get('local')} -> {c.get('remote')} {c.get('state')} {c.get('threat')}"])
        elif section_id in ("alertsTable",):
            for a in snapshot.tables.get("alerts", []):
                writer.writerow([section_id, a.get("title", ""), f"{a.get('severity')} {a.get('type')} {a.get('time')}"])
        elif section_id in ("rulesTable",):
            for r in snapshot.tables.get("rules", []):
                writer.writerow([section_id, r.get("name", ""), f"{r.get('action')} {r.get('direction')} {'on' if r.get('enabled') else 'off'} {r.get('hits',0)}"])
        elif section_id in ("quarantineTable",):
            for q in snapshot.tables.get("quarantine", []):
                writer.writerow([section_id, q.get("file", ""), f"{q.get('threat')} {q.get('severity')} {q.get('size',0)} {q.get('detected')}"])
        elif section_id in ("systemInterfaces",):
            for i in snapshot.tables.get("interfaces", []):
                writer.writerow([section_id, i.get("name", ""), f"{i.get('ip')} {i.get('mac')} {i.get('speed')} {i.get('is_up')}"])

    return output.getvalue()


# ---------------------------------------------------------------------------
# Settings: Export & Import
# ---------------------------------------------------------------------------
@router.get("/system/settings/export", response_model=SettingsExportResponse)
async def export_settings() -> SettingsExportResponse:
    """Export the current application configuration."""
    from app.core.config import get_settings

    s = get_settings()
    config_dict = {
        "monitor_interval": s.monitor_interval,
        "bandwidth_window": s.bandwidth_window,
        "port_scan_threshold": s.port_scan_threshold,
        "dns_cache_ttl": s.dns_cache_ttl,
        "voice_enabled": s.voice_enabled,
        "voice_rate": s.voice_rate,
        "voice_volume": s.voice_volume,
        "voice_name": s.voice_name,
        "firewall_enabled": s.firewall_enabled,
        "log_level": s.log_level,
        "cors_origins": list(s.cors_origins),
    }

    return SettingsExportResponse(config=config_dict)


@router.post("/system/settings/import")
async def import_settings(payload: SettingsImportRequest) -> dict:
    """Import application configuration."""
    from app.core.config import get_settings

    s = get_settings()
    current = {
        "monitor_interval": s.monitor_interval,
        "bandwidth_window": s.bandwidth_window,
        "port_scan_threshold": s.port_scan_threshold,
        "dns_cache_ttl": s.dns_cache_ttl,
        "voice_enabled": s.voice_enabled,
        "voice_rate": s.voice_rate,
        "voice_volume": s.voice_volume,
        "voice_name": s.voice_name,
        "firewall_enabled": s.firewall_enabled,
        "log_level": s.log_level,
        "cors_origins": list(s.cors_origins),
    }

    # Merge or replace
    if payload.merge:
        merged = {**current, **payload.config}
    else:
        merged = payload.config

    # Apply to live settings
    for key, value in merged.items():
        if hasattr(s, key):
            setattr(s, key, value)

    # Propagate log level change
    get_logger_service().set_level(s.log_level)
    _log.info("configuration imported")

    return {"status": "ok", "applied": list(merged.keys())}


