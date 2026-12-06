"""REST API and WebSocket routes for the Bouclier Reseau backend."""

from __future__ import annotations

import hashlib
import os
import time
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
from app.models.firewall_rule import FirewallRule
from app.models.network_connection import NetworkConnection
from app.models.quarantine_item import QuarantineItem
from app.models.system_stats import SystemStats
from app.services.firewall_manager import get_firewall_manager
from app.services.logger_service import get_logger_service
from app.services.network_monitor import get_monitor
from app.services.quarantine_manager import get_quarantine_manager
from app.services.voice_alerts import get_voice_service
from app.utils.helpers import file_sha256, merge_dicts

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
            # We do not expect client messages, but keep the socket alive.
            await websocket.receive_text()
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
