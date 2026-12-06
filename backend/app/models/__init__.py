"""Pydantic data models for the Bouclier Reseau backend."""

from app.models.alert import Alert
from app.models.app_config import AppConfig
from app.models.blocked_ip import AutoBlockRequest, AutoBlockResponse, BlockedIP
from app.models.firewall_rule import FirewallRule
from app.models.network_connection import NetworkConnection
from app.models.quarantine_item import QuarantineItem
from app.models.report import (
    GeneratedReport,
    ReportCharts,
    ReportConfig,
    ReportGenerateRequest,
    ReportGenerateResponse,
    ReportSnapshot,
    ReportTables,
    SettingsExportResponse,
    SettingsImportRequest,
)
from app.models.system_stats import SystemStats

__all__ = [
    "Alert",
    "AppConfig",
    "AutoBlockRequest",
    "AutoBlockResponse",
    "BlockedIP",
    "FirewallRule",
    "GeneratedReport",
    "NetworkConnection",
    "QuarantineItem",
    "ReportCharts",
    "ReportConfig",
    "ReportGenerateRequest",
    "ReportGenerateResponse",
    "ReportSnapshot",
    "ReportTables",
    "SettingsExportResponse",
    "SettingsImportRequest",
    "SystemStats",
]