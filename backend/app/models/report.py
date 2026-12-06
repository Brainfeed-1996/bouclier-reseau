"""Report data models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


ReportType = Literal["network", "security", "firewall", "quarantine", "system"]
ReportFormat = Literal["pdf", "html", "json", "csv"]
ReportTemplate = Literal["executive", "technical", "compliance", "custom"]


class ReportSection(BaseModel):
    """A section definition for a report."""

    id: str
    label: str
    kind: Literal["chart", "table"]


class ReportConfig(BaseModel):
    """Configuration for generating a report."""

    type: ReportType
    template: ReportTemplate = "technical"
    format: ReportFormat = "json"
    title: str = "Security Report"
    date_range: dict[str, str] = Field(
        default_factory=lambda: {"from": "", "to": ""}
    )
    sections: list[str] = Field(default_factory=list)
    schedule: dict[str, Any] = Field(
        default_factory=lambda: {
            "enabled": False,
            "frequency": "daily",
            "time": "00:00",
        }
    )


class ReportSummaryStat(BaseModel):
    """A summary statistic in a report."""

    label: str
    value: int | float
    format: Literal["number", "bytes", "percent"] = "number"


class ChartDatum(BaseModel):
    """A data point for charts."""

    name: str
    value: int | float
    color: str = ""


class ProcessDatum(BaseModel):
    """Process data for charts."""

    name: str
    connections: int
    bandwidth: int


class TimelineDatum(BaseModel):
    """Timeline data point."""

    time: str
    critical: int = 0
    warning: int = 0
    info: int = 0


class ReportCharts(BaseModel):
    """All chart data for a report."""

    alerts_by_severity: list[ChartDatum] = Field(default_factory=list)
    alerts_timeline: list[TimelineDatum] = Field(default_factory=list)
    connections_by_protocol: list[ChartDatum] = Field(default_factory=list)
    top_processes: list[ProcessDatum] = Field(default_factory=list)
    firewall_by_action: list[ChartDatum] = Field(default_factory=list)
    firewall_hits: list[dict[str, Any]] = Field(default_factory=list)
    quarantine_by_severity: list[ChartDatum] = Field(default_factory=list)
    quarantine_timeline: list[TimelineDatum] = Field(default_factory=list)
    system_metrics: list[ChartDatum] = Field(default_factory=list)


class ReportTables(BaseModel):
    """All table data for a report."""

    connections: list[dict[str, Any]] = Field(default_factory=list)
    rules: list[dict[str, Any]] = Field(default_factory=list)
    quarantine: list[dict[str, Any]] = Field(default_factory=list)
    alerts: list[dict[str, Any]] = Field(default_factory=list)
    interfaces: list[dict[str, Any]] = Field(default_factory=list)


class ReportSnapshot(BaseModel):
    """A complete report snapshot."""

    type: ReportType
    title: str
    template: ReportTemplate
    format: ReportFormat
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    date_range: dict[str, str]
    sections: list[str]
    summary: list[ReportSummaryStat]
    charts: ReportCharts
    tables: ReportTables


class GeneratedReport(BaseModel):
    """A generated report with metadata."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    title: str
    type: str
    format: str
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    file_path: Optional[str] = None
    data: dict = Field(default_factory=dict)
    size: int = 0

    @property
    def snapshot(self) -> ReportSnapshot:
        """Backward compatibility: return snapshot from data if available."""
        if "snapshot" in self.data:
            return ReportSnapshot(**self.data["snapshot"])
        return ReportSnapshot(
            type=self.type,
            title=self.title,
            template="technical",
            format=self.format,
            date_range={"from": "", "to": ""},
            sections=[],
            summary=[],
            charts=ReportCharts(),
            tables=ReportTables(),
        )


class ReportGenerateRequest(BaseModel):
    """Request to generate a report."""

    config: ReportConfig


class ReportGenerateResponse(BaseModel):
    """Response from report generation."""

    report: GeneratedReport
    download_url: Optional[str] = None


class ReportExportRequest(BaseModel):
    """Request to export a report."""

    report_id: str
    format: ReportFormat


class SettingsExportResponse(BaseModel):
    """Exported settings configuration."""

    version: str = "1.0"
    exported_at: datetime = Field(default_factory=datetime.utcnow)
    config: dict[str, Any]


class SettingsImportRequest(BaseModel):
    """Request to import settings."""

    config: dict[str, Any]
    merge: bool = Field(default=True, description="Merge with existing config")

