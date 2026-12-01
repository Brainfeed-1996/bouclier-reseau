import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format as df, subDays, parseISO } from 'date-fns'
import {
  Activity,
  Archive,
  BarChart3,
  Calendar,
  Check,
  Clock,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  LayoutTemplate,
  ListChecks,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Server,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  ConfirmModal,
  Select,
  Switch,
  Tabs,
  Tooltip,
  AreaChartComponent,
  BarChartComponent,
  PieChartComponent,
} from '@/components/ui'
import {
  useConnections,
  useAlerts as useAlertsContext,
  useFirewallRules,
  useQuarantine as useQuarantineContext,
  useStats,
} from '@/context/AppContext'
import { useTheme } from '@/hooks'
import { useToast } from '@/hooks/useToast'
import {
  formatBytes,
  formatDate,
  formatNumber,
  formatPercent,
  toDate,
} from '@/utils/formatters'
import type {
  NetworkConnection,
  FirewallRule,
  QuarantineItem,
  Alert,
  NetworkStats,
  SystemStats,
} from '@/types'

type ReportType = 'network' | 'security' | 'firewall' | 'quarantine' | 'system'
type ReportFormat = 'pdf' | 'html' | 'json' | 'csv'
type ReportTemplateId = 'executive' | 'technical' | 'compliance' | 'custom'
type ScheduleFrequency = 'daily' | 'weekly' | 'monthly'

type SectionKind = 'chart' | 'table'

interface SectionDef {
  id: string
  label: string
  kind: SectionKind
}

interface SummaryStat {
  label: string
  value: number
  format: 'number' | 'bytes' | 'percent'
}

interface ChartDatum {
  name: string
  value: number
  color: string
}

interface ProcessDatum {
  name: string
  connections: number
  bandwidth: number
}

interface TimelineDatum {
  time: string
  critical: number
  warning: number
  info: number
  [key: string]: string | number
}

interface ConnectionRow {
  id: string
  process: string
  protocol: string
  local: string
  remote: string
  state: string
  threat: string
}

interface RuleRow {
  id: string
  name: string
  action: string
  direction: string
  enabled: boolean
  hits: number
}

interface QuarantineRow {
  id: string
  file: string
  threat: string
  severity: string
  size: number
  detected: string
}

interface AlertRow {
  id: string
  title: string
  severity: string
  type: string
  time: string
}

interface InterfaceRow {
  name: string
  ip: string
  mac: string
  speed: number
  isUp: boolean
}

interface ReportSnapshot {
  type: ReportType
  title: string
  template: ReportTemplateId
  format: ReportFormat
  generatedAt: string
  dateRange: { from: string; to: string }
  sections: string[]
  summary: SummaryStat[]
  charts: {
    alertsBySeverity: ChartDatum[]
    alertsTimeline: TimelineDatum[]
    connectionsByProtocol: ChartDatum[]
    topProcesses: ProcessDatum[]
    firewallByAction: ChartDatum[]
    firewallHits: { name: string; hits: number }[]
    quarantineBySeverity: ChartDatum[]
    quarantineTimeline: TimelineDatum[]
    systemMetrics: ChartDatum[]
  }
  tables: {
    connections: ConnectionRow[]
    rules: RuleRow[]
    quarantine: QuarantineRow[]
    alerts: AlertRow[]
    interfaces: InterfaceRow[]
  }
}

interface ReportConfig {
  type: ReportType
  template: ReportTemplateId
  format: ReportFormat
  title: string
  dateRange: { from: string; to: string }
  sections: string[]
  schedule: { enabled: boolean; frequency: ScheduleFrequency; time: string }
}

interface GeneratedReport {
  id: string
  snapshot: ReportSnapshot
  createdAt: string
  size: number
}

interface ScheduledReport {
  id: string
  title: string
  type: ReportType
  frequency: ScheduleFrequency
  time: string
  format: ReportFormat
  createdAt: string
}

interface ReportData {
  connections: NetworkConnection[]
  alerts: Alert[]
  rules: FirewallRule[]
  quarantine: QuarantineItem[]
  stats: NetworkStats | null
  systemStats: SystemStats | null
}

const COLORS = {
  blue: '#3b82f6',
  green: '#22c55e',
  red: '#ef4444',
  amber: '#f59e0b',
  purple: '#a855f7',
  cyan: '#06b6d4',
  pink: '#ec4899',
  lime: '#84cc16',
  slate: '#64748b',
} as const

const REPORT_TYPES: {
  value: ReportType
  label: string
  icon: ReactNode
  description: string
}[] = [
  { value: 'network', label: 'Network Activity', icon: <Activity className="w-4 h-4" />, description: 'Connections, protocols and processes' },
  { value: 'security', label: 'Security', icon: <Shield className="w-4 h-4" />, description: 'Alerts, threats and timelines' },
  { value: 'firewall', label: 'Firewall', icon: <ShieldAlert className="w-4 h-4" />, description: 'Rules, actions and hit counts' },
  { value: 'quarantine', label: 'Quarantine', icon: <Archive className="w-4 h-4" />, description: 'Isolated files and detections' },
  { value: 'system', label: 'System Health', icon: <Server className="w-4 h-4" />, description: 'CPU, memory, disk and interfaces' },
]

const TEMPLATES: {
  value: ReportTemplateId
  label: string
  icon: ReactNode
  description: string
}[] = [
  { value: 'executive', label: 'Executive', icon: <BarChart3 className="w-4 h-4" />, description: 'High-level charts, minimal detail' },
  { value: 'technical', label: 'Technical', icon: <ListChecks className="w-4 h-4" />, description: 'Full detail with data tables' },
  { value: 'compliance', label: 'Compliance', icon: <Shield className="w-4 h-4" />, description: 'Audit tables and severity' },
  { value: 'custom', label: 'Custom', icon: <LayoutTemplate className="w-4 h-4" />, description: 'Pick your own sections' },
]

const FORMATS: {
  value: ReportFormat
  label: string
  icon: ReactNode
  mime: string
  ext: string
}[] = [
  { value: 'pdf', label: 'PDF', icon: <Printer className="w-4 h-4" />, mime: 'application/pdf', ext: 'pdf' },
  { value: 'html', label: 'HTML', icon: <FileText className="w-4 h-4" />, mime: 'text/html', ext: 'html' },
  { value: 'json', label: 'JSON', icon: <FileJson className="w-4 h-4" />, mime: 'application/json', ext: 'json' },
  { value: 'csv', label: 'CSV', icon: <FileSpreadsheet className="w-4 h-4" />, mime: 'text/csv', ext: 'csv' },
]

const REPORT_SECTIONS: Record<ReportType, SectionDef[]> = {
  network: [
    { id: 'connectionsProtocol', label: 'Protocol Distribution', kind: 'chart' },
    { id: 'topProcesses', label: 'Top Processes by Bandwidth', kind: 'chart' },
    { id: 'connectionsTable', label: 'Connections Detail', kind: 'table' },
  ],
  security: [
    { id: 'alertsSeverity', label: 'Alerts by Severity', kind: 'chart' },
    { id: 'alertsTimeline', label: 'Alert Timeline', kind: 'chart' },
    { id: 'alertsTable', label: 'Alerts Detail', kind: 'table' },
  ],
  firewall: [
    { id: 'firewallActions', label: 'Rules by Action', kind: 'chart' },
    { id: 'firewallHits', label: 'Top Rules by Hits', kind: 'chart' },
    { id: 'rulesTable', label: 'Rules Detail', kind: 'table' },
  ],
  quarantine: [
    { id: 'quarantineSeverity', label: 'Threats by Severity', kind: 'chart' },
    { id: 'quarantineTimeline', label: 'Detection Timeline', kind: 'chart' },
    { id: 'quarantineTable', label: 'Quarantined Files', kind: 'table' },
  ],
  system: [
    { id: 'systemMetrics', label: 'Resource Usage', kind: 'chart' },
    { id: 'systemInterfaces', label: 'Network Interfaces', kind: 'table' },
  ],
}

const REPORTS_KEY = 'bouclier.reports'
const SCHEDULES_KEY = 'bouclier.schedules'

const PRINT_CSS = `
@media print {
  @page { margin: 12mm; }
  body * { visibility: hidden !important; }
  #report-print-root, #report-print-root * { visibility: visible !important; }
  #report-print-root {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    background: #ffffff !important;
    padding: 0 !important;
  }
}
`

function cn(...inputs: (string | undefined | null | false)[]): string {
  return twMerge(clsx(inputs))
}

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    void 0
  }
}

function toInputDate(value: Date): string {
  return df(value, 'yyyy-MM-dd')
}

function pct(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0
}

function formatStat(stat: SummaryStat): string {
  if (stat.format === 'bytes') return formatBytes(stat.value)
  if (stat.format === 'percent') return formatPercent(stat.value)
  return formatNumber(stat.value)
}

function getSections(type: ReportType): SectionDef[] {
  return REPORT_SECTIONS[type]
}

function defaultSections(type: ReportType): string[] {
  return getSections(type).map((s) => s.id)
}

function applyTemplate(template: ReportTemplateId, type: ReportType, current: string[]): string[] {
  const sections = getSections(type)
  switch (template) {
    case 'executive': {
      const charts = sections.filter((s) => s.kind === 'chart').slice(0, 2).map((s) => s.id)
      return charts
    }
    case 'technical':
      return sections.map((s) => s.id)
    case 'compliance': {
      const tables = sections.filter((s) => s.kind === 'table').map((s) => s.id)
      const severity = sections.find((s) => s.id.includes('Severity'))?.id
      return severity ? [...tables, severity] : tables
    }
    case 'custom':
    default:
      return current
  }
}

function inRange(value: Date | string | number | undefined, from: string, to: string): boolean {
  if (!from && !to) return true
  const date = toDate(value as Date | string | number)
  if (!date || Number.isNaN(date.getTime())) return false
  const fromMs = from ? parseISO(from).getTime() : -Infinity
  const toMs = to ? parseISO(`${to}T23:59:59`).getTime() : Infinity
  const t = date.getTime()
  return t >= fromMs && t <= toMs
}

function buildTimeline(
  items: { time: number; severity: 'critical' | 'warning' | 'info' }[],
  fromMs: number,
  toMs: number,
  buckets: number,
  labelFormat: string,
): TimelineDatum[] {
  const span = Math.max(1, toMs - fromMs)
  const step = span / buckets
  const result: TimelineDatum[] = Array.from({ length: buckets }, (_, i) => {
    const start = fromMs + i * step
    return { time: df(new Date(start), labelFormat), critical: 0, warning: 0, info: 0 }
  })
  items.forEach((item) => {
    if (item.time < fromMs || item.time > toMs) return
    const idx = Math.min(buckets - 1, Math.floor((item.time - fromMs) / step))
    if (idx >= 0 && idx < buckets) result[idx][item.severity] += 1
  })
  return result
}

function buildSnapshot(
  config: ReportConfig,
  data: ReportData,
  sections: string[],
): ReportSnapshot {
  const { type, template, format, title } = config
  const fromMs = config.dateRange.from ? parseISO(config.dateRange.from).getTime() : 0
  const toMs = config.dateRange.to ? parseISO(`${config.dateRange.to}T23:59:59`).getTime() : Date.now()
  const effectiveFrom = fromMs || 0
  const effectiveTo = toMs || Date.now()
  const span = Math.max(1, effectiveTo - effectiveFrom)
  const labelFormat = span <= 2 * 86400000 ? 'HH:mm' : 'MMM d'

  const connections = data.connections.filter((c) =>
    inRange(c.lastActivity ?? c.startTime, config.dateRange.from, config.dateRange.to),
  )
  const alerts = data.alerts.filter((a) => inRange(a.timestamp, config.dateRange.from, config.dateRange.to))
  const rules = data.rules
  const quarantine = data.quarantine.filter((q) =>
    inRange(q.quarantinedAt ?? q.detectedAt, config.dateRange.from, config.dateRange.to),
  )

  const alertsBySeverity: ChartDatum[] = [
    { name: 'Critical', value: alerts.filter((a) => a.severity === 'critical').length, color: COLORS.red },
    { name: 'Warning', value: alerts.filter((a) => a.severity === 'warning').length, color: COLORS.amber },
    { name: 'Info', value: alerts.filter((a) => a.severity === 'info').length, color: COLORS.blue },
  ]

  const alertsTimeline = buildTimeline(
    alerts.map((a) => ({
      time: new Date(a.timestamp).getTime(),
      severity: a.severity,
    })),
    effectiveFrom,
    effectiveTo,
    12,
    labelFormat,
  )

  const protocolRaw = data.stats?.connectionsByProtocol ?? {}
  const connectionsByProtocol: ChartDatum[] = Object.entries(
    connections.reduce<Record<string, number>>((acc, c) => {
      acc[c.protocol] = (acc[c.protocol] ?? 0) + 1
      return acc
    }, protocolRaw as Record<string, number>),
  ).map(([name, value], i) => ({
    name,
    value,
    color: [COLORS.blue, COLORS.green, COLORS.amber, COLORS.red, COLORS.purple][i % 5],
  }))

  const processMap = new Map<string, ProcessDatum>()
  if (data.stats?.topProcesses?.length) {
    data.stats.topProcesses.forEach((p) => {
      processMap.set(`${p.pid}-${p.name}`, {
        name: p.name,
        connections: p.connections,
        bandwidth: p.bandwidthUp + p.bandwidthDown,
      })
    })
  } else {
    connections.forEach((c) => {
      const key = `${c.pid}-${c.processName}`
      const existing = processMap.get(key) ?? { name: c.processName, connections: 0, bandwidth: 0 }
      existing.connections += 1
      existing.bandwidth += (c.bytesSent ?? 0) + (c.bytesReceived ?? 0)
      processMap.set(key, existing)
    })
  }
  const topProcesses = Array.from(processMap.values())
    .sort((a, b) => b.bandwidth - a.bandwidth)
    .slice(0, 6)

  const firewallByAction: ChartDatum[] = [
    { name: 'Allow', value: rules.filter((r) => r.action === 'allow').length, color: COLORS.green },
    { name: 'Block', value: rules.filter((r) => r.action === 'block').length, color: COLORS.red },
    { name: 'Monitor', value: rules.filter((r) => r.action === 'monitor').length, color: COLORS.amber },
  ]

  const firewallHits = [...rules]
    .sort((a, b) => (b.hitCount ?? 0) - (a.hitCount ?? 0))
    .slice(0, 5)
    .map((r) => ({ name: r.name, hits: r.hitCount ?? 0 }))

  const quarantineBySeverity: ChartDatum[] = [
    { name: 'Critical', value: quarantine.filter((q) => q.severity === 'critical').length, color: COLORS.red },
    { name: 'High', value: quarantine.filter((q) => q.severity === 'high').length, color: COLORS.amber },
    { name: 'Medium', value: quarantine.filter((q) => q.severity === 'medium').length, color: COLORS.blue },
    { name: 'Low', value: quarantine.filter((q) => q.severity === 'low').length, color: COLORS.green },
  ]

  const quarantineTimeline = buildTimeline(
    quarantine.map((q) => {
      const d = new Date(q.quarantinedAt ?? q.detectedAt).getTime()
      const sev: 'critical' | 'warning' | 'info' =
        q.severity === 'critical' || q.severity === 'high' ? 'critical' : q.severity === 'medium' ? 'warning' : 'info'
      return { time: d, severity: sev }
    }),
    effectiveFrom,
    effectiveTo,
    12,
    labelFormat,
  )

  const systemMetrics: ChartDatum[] = [
    { name: 'CPU', value: data.systemStats?.cpuUsage ?? 0, color: COLORS.blue },
    { name: 'Memory', value: data.systemStats?.memoryUsage ?? 0, color: COLORS.purple },
    { name: 'Disk', value: data.systemStats?.diskUsage ?? 0, color: COLORS.amber },
  ]

  let summary: SummaryStat[] = []
  switch (type) {
    case 'network':
      summary = [
        { label: 'Connections', value: connections.length, format: 'number' },
        { label: 'Established', value: connections.filter((c) => c.state === 'ESTABLISHED').length, format: 'number' },
        { label: 'Protocols', value: connectionsByProtocol.length, format: 'number' },
        { label: 'Processes', value: topProcesses.length, format: 'number' },
      ]
      break
    case 'security':
      summary = [
        { label: 'Total Alerts', value: alerts.length, format: 'number' },
        { label: 'Critical', value: alerts.filter((a) => a.severity === 'critical').length, format: 'number' },
        { label: 'Warning', value: alerts.filter((a) => a.severity === 'warning').length, format: 'number' },
        { label: 'Info', value: alerts.filter((a) => a.severity === 'info').length, format: 'number' },
      ]
      break
    case 'firewall':
      summary = [
        { label: 'Total Rules', value: rules.length, format: 'number' },
        { label: 'Enabled', value: rules.filter((r) => r.enabled).length, format: 'number' },
        { label: 'Block Rules', value: rules.filter((r) => r.action === 'block').length, format: 'number' },
        { label: 'Total Hits', value: rules.reduce((s, r) => s + (r.hitCount ?? 0), 0), format: 'number' },
      ]
      break
    case 'quarantine':
      summary = [
        { label: 'Quarantined', value: quarantine.length, format: 'number' },
        { label: 'Critical', value: quarantine.filter((q) => q.severity === 'critical').length, format: 'number' },
        { label: 'High', value: quarantine.filter((q) => q.severity === 'high').length, format: 'number' },
        { label: 'Restorable', value: quarantine.filter((q) => q.canRestore).length, format: 'number' },
      ]
      break
    case 'system':
      summary = [
        { label: 'CPU Usage', value: data.systemStats?.cpuUsage ?? 0, format: 'percent' },
        { label: 'Memory', value: data.systemStats?.memoryUsage ?? 0, format: 'percent' },
        { label: 'Disk', value: data.systemStats?.diskUsage ?? 0, format: 'percent' },
        { label: 'Uptime', value: data.systemStats?.uptime ?? 0, format: 'number' },
      ]
      break
  }

  const connectionRows: ConnectionRow[] = connections.slice(0, 50).map((c) => ({
    id: c.id,
    process: c.processName,
    protocol: c.protocol,
    local: `${c.localAddress}:${c.localPort}`,
    remote: `${c.remoteAddress}:${c.remotePort}`,
    state: c.state,
    threat: c.threatLevel,
  }))

  const ruleRows: RuleRow[] = rules.map((r) => ({
    id: r.id,
    name: r.name,
    action: r.action,
    direction: r.direction,
    enabled: r.enabled,
    hits: r.hitCount ?? 0,
  }))

  const quarantineRows: QuarantineRow[] = quarantine.slice(0, 50).map((q) => ({
    id: q.id,
    file: q.fileName,
    threat: q.threatName,
    severity: q.severity,
    size: q.fileSize,
    detected: formatDate(q.quarantinedAt ?? q.detectedAt, 'MMM d, yyyy'),
  }))

  const alertRows: AlertRow[] = alerts.slice(0, 50).map((a) => ({
    id: a.id,
    title: a.title,
    severity: a.severity,
    type: a.type,
    time: formatDate(a.timestamp, 'MMM d, HH:mm'),
  }))

  const interfaceRows: InterfaceRow[] = (data.systemStats?.networkInterfaces ?? []).map((i) => ({
    name: i.name,
    ip: i.ipAddress,
    mac: i.macAddress,
    speed: i.speed,
    isUp: i.isUp,
  }))

  return {
    type,
    title,
    template,
    format,
    generatedAt: new Date().toISOString(),
    dateRange: config.dateRange,
    sections,
    summary,
    charts: {
      alertsBySeverity,
      alertsTimeline,
      connectionsByProtocol,
      topProcesses,
      firewallByAction,
      firewallHits,
      quarantineBySeverity,
      quarantineTimeline,
      systemMetrics,
    },
    tables: {
      connections: connectionRows,
      rules: ruleRows,
      quarantine: quarantineRows,
      alerts: alertRows,
      interfaces: interfaceRows,
    },
  }
}

function downloadBlob(content: string, mime: string, filename: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function escapeHTML(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function snapshotToHTML(snapshot: ReportSnapshot): string {
  const typeLabel = REPORT_TYPES.find((t) => t.value === snapshot.type)?.label ?? snapshot.type
  const templateLabel = TEMPLATES.find((t) => t.value === snapshot.template)?.label ?? snapshot.template
  const summaryCards = snapshot.summary
    .map(
      (s) => `<div class="kpi"><div class="kpi-label">${escapeHTML(s.label)}</div><div class="kpi-value">${escapeHTML(formatStat(s))}</div></div>`,
    )
    .join('')

  const chartBlock = (title: string, data: ChartDatum[]): string => {
    const total = data.reduce((s, d) => s + d.value, 0) || 1
    const rows = data
      .map((d) => {
        const w = Math.round((d.value / total) * 100)
        return `<div class="bar-row"><span class="bar-label">${escapeHTML(d.name)}</span><span class="bar-track"><span class="bar-fill" style="width:${w}%;background:${d.color}"></span></span><span class="bar-value">${escapeHTML(formatNumber(d.value))}</span></div>`
      })
      .join('')
    return `<section><h2>${escapeHTML(title)}</h2>${rows || '<p class="muted">No data</p>'}</section>`
  }

  const tableBlock = (title: string, headers: string[], rows: (string | number)[][]): string => {
    const head = headers.map((h) => `<th>${escapeHTML(h)}</th>`).join('')
    const body = rows
      .map((r) => `<tr>${r.map((c) => `<td>${escapeHTML(String(c))}</td>`).join('')}</tr>`)
      .join('')
    return `<section><h2>${escapeHTML(title)}</h2><table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${headers.length}" class="muted">No data</td></tr>`}</tbody></table></section>`
  }

  const sections: string[] = []
  snapshot.sections.forEach((id) => {
    switch (id) {
      case 'connectionsProtocol':
        sections.push(chartBlock('Protocol Distribution', snapshot.charts.connectionsByProtocol))
        break
      case 'topProcesses':
        sections.push(
          tableBlock(
            'Top Processes by Bandwidth',
            ['Process', 'Connections', 'Bandwidth'],
            snapshot.charts.topProcesses.map((p) => [p.name, p.connections, formatBytes(p.bandwidth)]),
          ),
        )
        break
      case 'connectionsTable':
        sections.push(
          tableBlock(
            'Connections Detail',
            ['Process', 'Protocol', 'Local', 'Remote', 'State', 'Threat'],
            snapshot.tables.connections.map((c) => [c.process, c.protocol, c.local, c.remote, c.state, c.threat]),
          ),
        )
        break
      case 'alertsSeverity':
        sections.push(chartBlock('Alerts by Severity', snapshot.charts.alertsBySeverity))
        break
      case 'alertsTimeline':
        sections.push(
          tableBlock(
            'Alert Timeline',
            ['Time', 'Critical', 'Warning', 'Info'],
            snapshot.charts.alertsTimeline.map((t) => [t.time, t.critical, t.warning, t.info]),
          ),
        )
        break
      case 'alertsTable':
        sections.push(
          tableBlock(
            'Alerts Detail',
            ['Title', 'Severity', 'Type', 'Time'],
            snapshot.tables.alerts.map((a) => [a.title, a.severity, a.type, a.time]),
          ),
        )
        break
      case 'firewallActions':
        sections.push(chartBlock('Rules by Action', snapshot.charts.firewallByAction))
        break
      case 'firewallHits':
        sections.push(
          tableBlock(
            'Top Rules by Hits',
            ['Rule', 'Hits'],
            snapshot.charts.firewallHits.map((r) => [r.name, r.hits]),
          ),
        )
        break
      case 'rulesTable':
        sections.push(
          tableBlock(
            'Rules Detail',
            ['Name', 'Action', 'Direction', 'Enabled', 'Hits'],
            snapshot.tables.rules.map((r) => [r.name, r.action, r.direction, r.enabled ? 'Yes' : 'No', r.hits]),
          ),
        )
        break
      case 'quarantineSeverity':
        sections.push(chartBlock('Threats by Severity', snapshot.charts.quarantineBySeverity))
        break
      case 'quarantineTimeline':
        sections.push(
          tableBlock(
            'Detection Timeline',
            ['Time', 'Critical/High', 'Medium', 'Low'],
            snapshot.charts.quarantineTimeline.map((t) => [t.time, t.critical, t.warning, t.info]),
          ),
        )
        break
      case 'quarantineTable':
        sections.push(
          tableBlock(
            'Quarantined Files',
            ['File', 'Threat', 'Severity', 'Size', 'Detected'],
            snapshot.tables.quarantine.map((q) => [q.file, q.threat, q.severity, formatBytes(q.size), q.detected]),
          ),
        )
        break
      case 'systemMetrics':
        sections.push(chartBlock('Resource Usage', snapshot.charts.systemMetrics))
        break
      case 'systemInterfaces':
        sections.push(
          tableBlock(
            'Network Interfaces',
            ['Name', 'IP', 'MAC', 'Speed', 'Up'],
            snapshot.tables.interfaces.map((i) => [i.name, i.ip, i.mac, `${i.speed} Mbps`, i.isUp ? 'Yes' : 'No']),
          ),
        )
        break
    }
  })

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>${escapeHTML(snapshot.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Inter, system-ui, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px; }
  .report { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
  .header { border-bottom: 2px solid #3b82f6; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { margin: 0 0 4px; font-size: 24px; }
  .meta { color: #64748b; font-size: 13px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
  .kpi { background: #f1f5f9; border-radius: 12px; padding: 12px; }
  .kpi-label { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
  .kpi-value { font-size: 20px; font-weight: 700; }
  section { margin-bottom: 28px; }
  section h2 { font-size: 16px; margin: 0 0 12px; color: #1e293b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f1f5f9; color: #475569; text-transform: uppercase; font-size: 11px; }
  .bar-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 13px; }
  .bar-label { width: 120px; color: #334155; }
  .bar-track { flex: 1; height: 10px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
  .bar-fill { display: block; height: 100%; border-radius: 999px; }
  .bar-value { width: 70px; text-align: right; font-family: monospace; color: #475569; }
  .muted { color: #94a3b8; }
</style></head>
<body><div class="report">
  <div class="header">
    <h1>${escapeHTML(snapshot.title)}</h1>
    <div class="meta">${escapeHTML(typeLabel)} • ${escapeHTML(templateLabel)} template • ${escapeHTML(formatDate(snapshot.dateRange.from))} → ${escapeHTML(formatDate(snapshot.dateRange.to))} • Generated ${escapeHTML(formatDate(snapshot.generatedAt))}</div>
  </div>
  <div class="kpis">${summaryCards}</div>
  ${sections.join('')}
</div></body></html>`
}

function snapshotToCSV(snapshot: ReportSnapshot): string {
  const rows: string[][] = [['section', 'metric', 'value']]
  snapshot.summary.forEach((s) => rows.push(['summary', s.label, formatStat(s)]))

  const pushChart = (section: string, data: ChartDatum[]) => {
    data.forEach((d) => rows.push([section, d.name, String(d.value)]))
  }
  snapshot.sections.forEach((id) => {
    switch (id) {
      case 'connectionsProtocol':
        pushChart('connectionsProtocol', snapshot.charts.connectionsByProtocol)
        break
      case 'topProcesses':
        snapshot.charts.topProcesses.forEach((p) => rows.push(['topProcesses', p.name, `${p.connections} / ${formatBytes(p.bandwidth)}`]))
        break
      case 'connectionsTable':
        snapshot.tables.connections.forEach((c) => rows.push(['connections', c.process, `${c.protocol} ${c.local} -> ${c.remote} ${c.state} ${c.threat}`]))
        break
      case 'alertsSeverity':
        pushChart('alertsSeverity', snapshot.charts.alertsBySeverity)
        break
      case 'alertsTimeline':
        snapshot.charts.alertsTimeline.forEach((t) => rows.push(['alertsTimeline', t.time, `C${t.critical} W${t.warning} I${t.info}`]))
        break
      case 'alertsTable':
        snapshot.tables.alerts.forEach((a) => rows.push(['alerts', a.title, `${a.severity} ${a.type} ${a.time}`]))
        break
      case 'firewallActions':
        pushChart('firewallActions', snapshot.charts.firewallByAction)
        break
      case 'firewallHits':
        snapshot.charts.firewallHits.forEach((r) => rows.push(['firewallHits', r.name, String(r.hits)]))
        break
      case 'rulesTable':
        snapshot.tables.rules.forEach((r) => rows.push(['rules', r.name, `${r.action} ${r.direction} ${r.enabled ? 'on' : 'off'} ${r.hits}`]))
        break
      case 'quarantineSeverity':
        pushChart('quarantineSeverity', snapshot.charts.quarantineBySeverity)
        break
      case 'quarantineTimeline':
        snapshot.charts.quarantineTimeline.forEach((t) => rows.push(['quarantineTimeline', t.time, `C${t.critical} M${t.warning} L${t.info}`]))
        break
      case 'quarantineTable':
        snapshot.tables.quarantine.forEach((q) => rows.push(['quarantine', q.file, `${q.threat} ${q.severity} ${formatBytes(q.size)} ${q.detected}`]))
        break
      case 'systemMetrics':
        pushChart('systemMetrics', snapshot.charts.systemMetrics)
        break
      case 'systemInterfaces':
        snapshot.tables.interfaces.forEach((i) => rows.push(['interfaces', i.name, `${i.ip} ${i.mac} ${i.speed} ${i.isUp ? 'up' : 'down'}`]))
        break
    }
  })

  return rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
}

function ReportPreview({
  snapshot,
  light = false,
  compact = false,
}: {
  snapshot: ReportSnapshot
  light?: boolean
  compact?: boolean
}) {
  const typeLabel = REPORT_TYPES.find((t) => t.value === snapshot.type)?.label ?? snapshot.type
  const templateLabel = TEMPLATES.find((t) => t.value === snapshot.template)?.label ?? snapshot.template
  const chartHeight = compact ? 130 : 210

  const text = light ? 'text-slate-900' : 'text-white'
  const subtext = light ? 'text-slate-500' : 'text-gray-400'
  const panel = light ? 'bg-slate-50 border-slate-200' : 'bg-white/5 border-white/10'
  const heading = light ? 'text-slate-700' : 'text-gray-300'

  const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className={cn('rounded-xl border p-3', panel)}>
      <h4 className={cn('text-xs font-semibold uppercase tracking-wider mb-2', heading)}>{title}</h4>
      {children}
    </div>
  )

  const Empty = () => <p className={cn('text-xs py-4 text-center', subtext)}>No data for this range</p>

  const renderSection = (id: string) => {
    switch (id) {
      case 'connectionsProtocol':
        return (
          <Section title="Protocol Distribution">
            {snapshot.charts.connectionsByProtocol.length > 0 ? (
              <PieChartComponent
                data={snapshot.charts.connectionsByProtocol}
                height={chartHeight}
                innerRadius={compact ? 34 : 55}
                outerRadius={compact ? 52 : 85}
                showLabels={!compact}
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'topProcesses':
        return (
          <Section title="Top Processes by Bandwidth">
            {snapshot.charts.topProcesses.length > 0 ? (
              <BarChartComponent
                data={snapshot.charts.topProcesses.map((p) => ({ name: p.name, value: p.bandwidth }))}
                xKey="name"
                bars={[{ key: 'value', label: 'Bandwidth', color: COLORS.blue }]}
                height={chartHeight}
                horizontal
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'connectionsTable':
        return (
          <Section title="Connections Detail">
            <div className="overflow-x-auto">
              <table className={cn('w-full text-xs', light ? 'text-slate-700' : 'text-gray-300')}>
                <thead>
                  <tr className={subtext}>
                    <th className="text-left py-1 pr-2">Process</th>
                    <th className="text-left py-1 pr-2">Proto</th>
                    <th className="text-left py-1 pr-2">Remote</th>
                    <th className="text-left py-1 pr-2">State</th>
                    <th className="text-left py-1">Threat</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.tables.connections.slice(0, compact ? 5 : 12).map((c) => (
                    <tr key={c.id} className={light ? 'border-t border-slate-200' : 'border-t border-white/5'}>
                      <td className="py-1 pr-2 truncate max-w-[120px]">{c.process}</td>
                      <td className="py-1 pr-2 font-mono">{c.protocol}</td>
                      <td className="py-1 pr-2 font-mono truncate max-w-[140px]">{c.remote}</td>
                      <td className="py-1 pr-2">{c.state}</td>
                      <td className="py-1">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px]"
                          style={{
                            color:
                              c.threat === 'malicious'
                                ? COLORS.red
                                : c.threat === 'suspicious'
                                  ? COLORS.amber
                                  : COLORS.green,
                          }}
                        >
                          {c.threat}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {snapshot.tables.connections.length === 0 && (
                    <tr>
                      <td colSpan={5} className={cn('py-4 text-center', subtext)}>
                        No connections
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )
      case 'alertsSeverity':
        return (
          <Section title="Alerts by Severity">
            {snapshot.charts.alertsBySeverity.some((d) => d.value > 0) ? (
              <PieChartComponent
                data={snapshot.charts.alertsBySeverity}
                height={chartHeight}
                innerRadius={compact ? 34 : 55}
                outerRadius={compact ? 52 : 85}
                showLabels={!compact}
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'alertsTimeline':
        return (
          <Section title="Alert Timeline">
            {snapshot.charts.alertsTimeline.some((t) => t.critical + t.warning + t.info > 0) ? (
              <AreaChartComponent
                data={snapshot.charts.alertsTimeline}
                xKey="time"
                areas={[
                  { key: 'critical', label: 'Critical', color: COLORS.red, opacity: 0.4 },
                  { key: 'warning', label: 'Warning', color: COLORS.amber, opacity: 0.4 },
                  { key: 'info', label: 'Info', color: COLORS.blue, opacity: 0.4 },
                ]}
                height={chartHeight}
                stacked
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'alertsTable':
        return (
          <Section title="Alerts Detail">
            <div className="overflow-x-auto">
              <table className={cn('w-full text-xs', light ? 'text-slate-700' : 'text-gray-300')}>
                <thead>
                  <tr className={subtext}>
                    <th className="text-left py-1 pr-2">Title</th>
                    <th className="text-left py-1 pr-2">Severity</th>
                    <th className="text-left py-1 pr-2">Type</th>
                    <th className="text-left py-1">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.tables.alerts.slice(0, compact ? 5 : 12).map((a) => (
                    <tr key={a.id} className={light ? 'border-t border-slate-200' : 'border-t border-white/5'}>
                      <td className="py-1 pr-2 truncate max-w-[180px]">{a.title}</td>
                      <td className="py-1 pr-2 capitalize">{a.severity}</td>
                      <td className="py-1 pr-2 capitalize">{a.type}</td>
                      <td className="py-1 font-mono text-[10px]">{a.time}</td>
                    </tr>
                  ))}
                  {snapshot.tables.alerts.length === 0 && (
                    <tr>
                      <td colSpan={4} className={cn('py-4 text-center', subtext)}>
                        No alerts
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )
      case 'firewallActions':
        return (
          <Section title="Rules by Action">
            {snapshot.charts.firewallByAction.some((d) => d.value > 0) ? (
              <PieChartComponent
                data={snapshot.charts.firewallByAction}
                height={chartHeight}
                innerRadius={compact ? 34 : 55}
                outerRadius={compact ? 52 : 85}
                showLabels={!compact}
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'firewallHits':
        return (
          <Section title="Top Rules by Hits">
            {snapshot.charts.firewallHits.some((r) => r.hits > 0) ? (
              <BarChartComponent
                data={snapshot.charts.firewallHits.map((r) => ({ name: r.name, value: r.hits }))}
                xKey="name"
                bars={[{ key: 'value', label: 'Hits', color: COLORS.amber }]}
                height={chartHeight}
                horizontal
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'rulesTable':
        return (
          <Section title="Rules Detail">
            <div className="overflow-x-auto">
              <table className={cn('w-full text-xs', light ? 'text-slate-700' : 'text-gray-300')}>
                <thead>
                  <tr className={subtext}>
                    <th className="text-left py-1 pr-2">Name</th>
                    <th className="text-left py-1 pr-2">Action</th>
                    <th className="text-left py-1 pr-2">Direction</th>
                    <th className="text-left py-1 pr-2">Enabled</th>
                    <th className="text-left py-1">Hits</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.tables.rules.slice(0, compact ? 5 : 12).map((r) => (
                    <tr key={r.id} className={light ? 'border-t border-slate-200' : 'border-t border-white/5'}>
                      <td className="py-1 pr-2 truncate max-w-[160px]">{r.name}</td>
                      <td className="py-1 pr-2 capitalize">{r.action}</td>
                      <td className="py-1 pr-2 capitalize">{r.direction}</td>
                      <td className="py-1 pr-2">{r.enabled ? 'Yes' : 'No'}</td>
                      <td className="py-1 font-mono">{r.hits}</td>
                    </tr>
                  ))}
                  {snapshot.tables.rules.length === 0 && (
                    <tr>
                      <td colSpan={5} className={cn('py-4 text-center', subtext)}>
                        No rules
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )
      case 'quarantineSeverity':
        return (
          <Section title="Threats by Severity">
            {snapshot.charts.quarantineBySeverity.some((d) => d.value > 0) ? (
              <PieChartComponent
                data={snapshot.charts.quarantineBySeverity}
                height={chartHeight}
                innerRadius={compact ? 34 : 55}
                outerRadius={compact ? 52 : 85}
                showLabels={!compact}
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'quarantineTimeline':
        return (
          <Section title="Detection Timeline">
            {snapshot.charts.quarantineTimeline.some((t) => t.critical + t.warning + t.info > 0) ? (
              <AreaChartComponent
                data={snapshot.charts.quarantineTimeline}
                xKey="time"
                areas={[
                  { key: 'critical', label: 'Critical/High', color: COLORS.red, opacity: 0.4 },
                  { key: 'warning', label: 'Medium', color: COLORS.amber, opacity: 0.4 },
                  { key: 'info', label: 'Low', color: COLORS.green, opacity: 0.4 },
                ]}
                height={chartHeight}
                stacked
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'quarantineTable':
        return (
          <Section title="Quarantined Files">
            <div className="overflow-x-auto">
              <table className={cn('w-full text-xs', light ? 'text-slate-700' : 'text-gray-300')}>
                <thead>
                  <tr className={subtext}>
                    <th className="text-left py-1 pr-2">File</th>
                    <th className="text-left py-1 pr-2">Threat</th>
                    <th className="text-left py-1 pr-2">Severity</th>
                    <th className="text-left py-1 pr-2">Size</th>
                    <th className="text-left py-1">Detected</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.tables.quarantine.slice(0, compact ? 5 : 12).map((q) => (
                    <tr key={q.id} className={light ? 'border-t border-slate-200' : 'border-t border-white/5'}>
                      <td className="py-1 pr-2 truncate max-w-[160px]">{q.file}</td>
                      <td className="py-1 pr-2 truncate max-w-[120px]">{q.threat}</td>
                      <td className="py-1 pr-2 capitalize">{q.severity}</td>
                      <td className="py-1 pr-2 font-mono">{formatBytes(q.size)}</td>
                      <td className="py-1 font-mono text-[10px]">{q.detected}</td>
                    </tr>
                  ))}
                  {snapshot.tables.quarantine.length === 0 && (
                    <tr>
                      <td colSpan={5} className={cn('py-4 text-center', subtext)}>
                        No quarantined files
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )
      case 'systemMetrics':
        return (
          <Section title="Resource Usage">
            {snapshot.charts.systemMetrics.some((d) => d.value > 0) ? (
              <BarChartComponent
                data={snapshot.charts.systemMetrics.map((d) => ({ name: d.name, value: d.value }))}
                xKey="name"
                bars={[{ key: 'value', label: 'Usage %', color: COLORS.blue }]}
                height={chartHeight}
                animated
              />
            ) : (
              <Empty />
            )}
          </Section>
        )
      case 'systemInterfaces':
        return (
          <Section title="Network Interfaces">
            <div className="overflow-x-auto">
              <table className={cn('w-full text-xs', light ? 'text-slate-700' : 'text-gray-300')}>
                <thead>
                  <tr className={subtext}>
                    <th className="text-left py-1 pr-2">Name</th>
                    <th className="text-left py-1 pr-2">IP</th>
                    <th className="text-left py-1 pr-2">MAC</th>
                    <th className="text-left py-1 pr-2">Speed</th>
                    <th className="text-left py-1">Up</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.tables.interfaces.slice(0, compact ? 5 : 12).map((i) => (
                    <tr key={i.name} className={light ? 'border-t border-slate-200' : 'border-t border-white/5'}>
                      <td className="py-1 pr-2">{i.name}</td>
                      <td className="py-1 pr-2 font-mono">{i.ip}</td>
                      <td className="py-1 pr-2 font-mono text-[10px]">{i.mac}</td>
                      <td className="py-1 pr-2 font-mono">{i.speed} Mbps</td>
                      <td className="py-1">{i.isUp ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                  {snapshot.tables.interfaces.length === 0 && (
                    <tr>
                      <td colSpan={5} className={cn('py-4 text-center', subtext)}>
                        No interfaces
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )
      default:
        return null
    }
  }

  return (
    <div className={cn('space-y-4', text)}>
      <div className={cn('border-b pb-3', light ? 'border-slate-200' : 'border-white/10')}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className={cn('font-bold', compact ? 'text-base' : 'text-xl')}>{snapshot.title}</h3>
          <div className="flex items-center gap-2">
            <Badge variant="info" size="sm">
              {typeLabel}
            </Badge>
            <Badge variant="neutral" size="sm">
              {templateLabel}
            </Badge>
          </div>
        </div>
        <p className={cn('text-xs mt-1', subtext)}>
          {formatDate(snapshot.dateRange.from)} → {formatDate(snapshot.dateRange.to)} • Generated{' '}
          {formatDate(snapshot.generatedAt)}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {snapshot.summary.map((s) => (
          <div key={s.label} className={cn('rounded-xl border p-2.5', panel)}>
            <p className={cn('text-[10px] uppercase tracking-wider', subtext)}>{s.label}</p>
            <p className={cn('font-bold font-mono', compact ? 'text-lg' : 'text-2xl')}>{formatStat(s)}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">{snapshot.sections.map((id) => <div key={id}>{renderSection(id)}</div>)}</div>

      {snapshot.sections.length === 0 && (
        <p className={cn('text-sm py-6 text-center', subtext)}>
          No sections selected — enable sections in the builder.
        </p>
      )}
    </div>
  )
}

function ReportBuilder({
  config,
  onChange,
  onGenerate,
  generating,
}: {
  config: ReportConfig
  onChange: (next: ReportConfig) => void
  onGenerate: () => void
  generating: boolean
}) {
  const sections = getSections(config.type)
  const activeType = REPORT_TYPES.find((t) => t.value === config.type)!

  const setType = (type: ReportType) => {
    onChange({ ...config, type, sections: defaultSections(type) })
  }

  const setTemplate = (template: ReportTemplateId) => {
    onChange({ ...config, template, sections: applyTemplate(template, config.type, config.sections) })
  }

  const toggleSection = (id: string) => {
    onChange({
      ...config,
      sections: config.sections.includes(id)
        ? config.sections.filter((s) => s !== id)
        : [...config.sections, id],
    })
  }

  const setPreset = (days: number | 'all') => {
    const now = new Date()
    const from = days === 'all' ? new Date(0) : subDays(now, days)
    onChange({
      ...config,
      dateRange: { from: toInputDate(from), to: toInputDate(now) },
    })
  }

  return (
    <Card variant="glass-strong" padding="lg" className="space-y-5">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-shield-blue-500/15 border border-shield-blue-500/30 flex items-center justify-center">
          <FileText className="w-5 h-5 text-shield-blue-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Report Builder</h3>
          <p className="text-xs text-gray-400">{activeType.description}</p>
        </div>
      </div>

      <div>
        <label className="label">Report Type</label>
        <Tabs
          tabs={REPORT_TYPES.map((t) => ({ label: t.label, value: t.value, icon: t.icon }))}
          activeTab={config.type}
          onChange={(v) => setType(v as ReportType)}
          className="flex-wrap"
        />
      </div>

      <div>
        <label className="label">Template</label>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => (
            <motion.button
              key={t.value}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setTemplate(t.value)}
              className={cn(
                'text-left p-3 rounded-xl border transition-all',
                config.template === t.value
                  ? 'bg-shield-blue-500/15 border-shield-blue-500/50 shadow-glow-blue'
                  : 'bg-white/5 border-white/10 hover:border-shield-blue-500/30',
              )}
            >
              <div className="flex items-center gap-2 text-white text-sm font-medium">
                <span className={config.template === t.value ? 'text-shield-blue-400' : 'text-gray-400'}>{t.icon}</span>
                {t.label}
              </div>
              <p className="text-[11px] text-gray-400 mt-1">{t.description}</p>
            </motion.button>
          ))}
        </div>
      </div>

      <Input
        label="Report Title"
        value={config.title}
        onChange={(e) => onChange({ ...config, title: e.target.value })}
        placeholder="e.g., Weekly Security Overview"
      />

      <div>
        <label className="label">Date Range</label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            value={config.dateRange.from}
            onChange={(e) => onChange({ ...config, dateRange: { ...config.dateRange, from: e.target.value } })}
          />
          <Input
            type="date"
            value={config.dateRange.to}
            onChange={(e) => onChange({ ...config, dateRange: { ...config.dateRange, to: e.target.value } })}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[
            { label: '24h', days: 1 },
            { label: '7d', days: 7 },
            { label: '30d', days: 30 },
            { label: 'All', days: 'all' as const },
          ].map((p) => (
            <Button key={p.label} variant="ghost" size="sm" onClick={() => setPreset(p.days)}>
              <Calendar className="w-3 h-3" />
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label mb-0">Sections</label>
          <span className="text-[11px] text-gray-500">{config.sections.length} enabled</span>
        </div>
        <div className="mt-2 space-y-1.5">
          {sections.map((s) => (
            <div
              key={s.id}
              className={cn(
                'flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors',
                config.sections.includes(s.id)
                  ? 'bg-shield-blue-500/10 border-shield-blue-500/30'
                  : 'bg-white/5 border-white/10',
              )}
              onClick={() => toggleSection(s.id)}
            >
              <span className="text-sm text-gray-200 flex items-center gap-2">
                {s.kind === 'chart' ? <BarChart3 className="w-4 h-4 text-gray-400" /> : <ListChecks className="w-4 h-4 text-gray-400" />}
                {s.label}
              </span>
              <span
                className={cn(
                  'w-5 h-5 rounded-md border flex items-center justify-center',
                  config.sections.includes(s.id)
                    ? 'bg-shield-blue-500 border-shield-blue-500 text-white'
                    : 'border-border-light',
                )}
              >
                {config.sections.includes(s.id) && <Check className="w-3.5 h-3.5" />}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Format</label>
        <div className="grid grid-cols-4 gap-2">
          {FORMATS.map((f) => (
            <motion.button
              key={f.value}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onChange({ ...config, format: f.value })}
              className={cn(
                'flex flex-col items-center gap-1 p-2.5 rounded-xl border transition-all',
                config.format === f.value
                  ? 'bg-shield-blue-500/15 border-shield-blue-500/50 text-shield-blue-300'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:border-shield-blue-500/30',
              )}
            >
              {f.icon}
              <span className="text-xs font-medium">{f.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-3">
        <Switch
          checked={config.schedule.enabled}
          onChange={(e) => onChange({ ...config, schedule: { ...config.schedule, enabled: e.target.checked } })}
          label="Schedule recurring report"
          description="Repeats automatically on the selected cadence"
          size="sm"
        />
        <AnimatePresence>
          {config.schedule.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-2 gap-2 overflow-hidden"
            >
              <Select
                label="Frequency"
                value={config.schedule.frequency}
                options={[
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'monthly', label: 'Monthly' },
                ]}
                onChange={(e) =>
                  onChange({
                    ...config,
                    schedule: { ...config.schedule, frequency: e.target.value as ScheduleFrequency },
                  })
                }
              />
              <Input
                label="Time"
                type="time"
                value={config.schedule.time}
                onChange={(e) => onChange({ ...config, schedule: { ...config.schedule, time: e.target.value } })}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Button fullWidth size="lg" loading={generating} leftIcon={<Save className="w-4 h-4" />} onClick={onGenerate}>
        Generate Report
      </Button>
    </Card>
  )
}

function GeneratedReports({
  reports,
  onPreview,
  onDownload,
  onDelete,
}: {
  reports: GeneratedReport[]
  onPreview: (report: GeneratedReport) => void
  onDownload: (report: GeneratedReport) => void
  onDelete: (report: GeneratedReport) => void
}) {
  return (
    <Card variant="glass-strong" padding="lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-shield-green-500/15 border border-shield-green-500/30 flex items-center justify-center">
            <FileText className="w-5 h-5 text-shield-green-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Generated Reports</h3>
            <p className="text-xs text-gray-400">{reports.length} saved locally</p>
          </div>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="py-10 flex flex-col items-center justify-center text-gray-500">
          <FileText className="w-10 h-10 mb-3 opacity-40" />
          <p className="text-sm">No reports yet. Build one above to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reports.map((report) => {
            const typeLabel = REPORT_TYPES.find((t) => t.value === report.snapshot.type)?.label ?? report.snapshot.type
            const formatLabel = FORMATS.find((f) => f.value === report.snapshot.format)?.label ?? report.snapshot.format
            return (
              <motion.div
                key={report.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-white/5 hover:border-shield-blue-500/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-shield-blue-500/15 border border-shield-blue-500/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-shield-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-white truncate">{report.snapshot.title}</span>
                    <Badge variant="info" size="sm">
                      {typeLabel}
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {formatLabel}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {formatDate(report.createdAt)} • {formatBytes(report.size)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Tooltip content="Preview">
                    <Button variant="ghost" size="icon" aria-label="Preview" onClick={() => onPreview(report)}>
                      <Eye className="w-4 h-4 text-gray-400" />
                    </Button>
                  </Tooltip>
                  <Tooltip content="Download">
                    <Button variant="ghost" size="icon" aria-label="Download" onClick={() => onDownload(report)}>
                      <Download className="w-4 h-4 text-gray-400" />
                    </Button>
                  </Tooltip>
                  <Tooltip content="Delete">
                    <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => onDelete(report)}>
                      <Trash2 className="w-4 h-4 text-gray-500 hover:text-shield-red-400" />
                    </Button>
                  </Tooltip>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

function SchedulesList({
  schedules,
  onDelete,
}: {
  schedules: ScheduledReport[]
  onDelete: (schedule: ScheduledReport) => void
}) {
  if (schedules.length === 0) return null
  return (
    <Card variant="glass-strong" padding="lg">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-9 h-9 rounded-xl bg-shield-amber-500/15 border border-shield-amber-500/30 flex items-center justify-center">
          <Clock className="w-5 h-5 text-shield-amber-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Active Schedules</h3>
          <p className="text-xs text-gray-400">{schedules.length} recurring</p>
        </div>
      </div>
      <div className="space-y-2">
        {schedules.map((s) => (
          <div
            key={s.id}
            className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-white/5"
          >
            <Clock className="w-4 h-4 text-shield-amber-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-sm text-white truncate">{s.title}</span>
              <p className="text-[11px] text-gray-400 capitalize">
                {s.frequency} at {s.time || '—'} • {s.format.toUpperCase()}
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Delete schedule" onClick={() => onDelete(s)}>
              <Trash2 className="w-4 h-4 text-gray-500 hover:text-shield-red-400" />
            </Button>
          </div>
        ))}
      </div>
    </Card>
  )
}

export default function Reports() {
  const { connections } = useConnections()
  const { alerts } = useAlertsContext()
  const { rules } = useFirewallRules()
  const { items: quarantine } = useQuarantineContext()
  const { stats, systemStats } = useStats()
  const { isDark } = useTheme()
  const toast = useToast()

  const data: ReportData = useMemo(
    () => ({ connections, alerts, rules, quarantine, stats, systemStats }),
    [connections, alerts, rules, quarantine, stats, systemStats],
  )

  const [config, setConfig] = useState<ReportConfig>(() => {
    const now = new Date()
    return {
      type: 'network',
      template: 'technical',
      format: 'pdf',
      title: 'Network Activity Report',
      dateRange: { from: toInputDate(subDays(now, 7)), to: toInputDate(now) },
      sections: defaultSections('network'),
      schedule: { enabled: false, frequency: 'weekly', time: '09:00' },
    }
  })

  const [reports, setReports] = useState<GeneratedReport[]>(() => loadJSON<GeneratedReport[]>(REPORTS_KEY, []))
  const [schedules, setSchedules] = useState<ScheduledReport[]>(() => loadJSON<ScheduledReport[]>(SCHEDULES_KEY, []))
  const [generating, setGenerating] = useState(false)
  const [previewReport, setPreviewReport] = useState<GeneratedReport | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GeneratedReport | null>(null)
  const [printSnapshot, setPrintSnapshot] = useState<ReportSnapshot | null>(null)
  const printTriggered = useRef(false)

  useEffect(() => {
    saveJSON(REPORTS_KEY, reports)
  }, [reports])

  useEffect(() => {
    saveJSON(SCHEDULES_KEY, schedules)
  }, [schedules])

  const liveSnapshot = useMemo(
    () => buildSnapshot(config, data, config.sections),
    [config, data],
  )

  useEffect(() => {
    if (!printSnapshot || printTriggered.current) return
    printTriggered.current = true
    const timer = setTimeout(() => {
      window.print()
    }, 300)
    const clear = () => {
      printTriggered.current = false
      setPrintSnapshot(null)
    }
    window.addEventListener('afterprint', clear)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('afterprint', clear)
    }
  }, [printSnapshot])

  const handleExport = useCallback(
    (snapshot: ReportSnapshot) => {
      const formatMeta = FORMATS.find((f) => f.value === snapshot.format)!
      const base = snapshot.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'report'
      const filename = `${base}-${df(new Date(), 'yyyyMMdd-HHmm')}.${formatMeta.ext}`

      if (snapshot.format === 'pdf') {
        setPrintSnapshot(snapshot)
        toast.info('Opening print dialog — choose "Save as PDF"')
        return
      }

      if (snapshot.format === 'html') {
        downloadBlob(snapshotToHTML(snapshot), formatMeta.mime, filename)
      } else if (snapshot.format === 'json') {
        downloadBlob(JSON.stringify(snapshot, null, 2), formatMeta.mime, filename)
      } else {
        downloadBlob(snapshotToCSV(snapshot), formatMeta.mime, filename)
      }
      toast.success(`Downloaded ${formatMeta.label} report`)
    },
    [toast],
  )

  const handleGenerate = useCallback(() => {
    if (!config.title.trim()) {
      toast.error('Please provide a report title')
      return
    }
    if (config.sections.length === 0) {
      toast.error('Select at least one section')
      return
    }
    setGenerating(true)
    const snapshot = buildSnapshot(config, data, config.sections)
    const size = new Blob([JSON.stringify(snapshot)]).size
    const report: GeneratedReport = {
      id: uid(),
      snapshot,
      createdAt: new Date().toISOString(),
      size,
    }
    setReports((prev) => [report, ...prev].slice(0, 50))

    if (config.schedule.enabled) {
      const schedule: ScheduledReport = {
        id: uid(),
        title: config.title,
        type: config.type,
        frequency: config.schedule.frequency,
        time: config.schedule.time,
        format: config.format,
        createdAt: new Date().toISOString(),
      }
      setSchedules((prev) => [schedule, ...prev].slice(0, 20))
      toast.success('Report generated and schedule saved')
    } else {
      toast.success('Report generated')
    }

    setTimeout(() => setGenerating(false), 400)
    handleExport(snapshot)
  }, [config, data, handleExport, toast])

  const handleDelete = useCallback(() => {
    if (!deleteTarget) return
    setReports((prev) => prev.filter((r) => r.id !== deleteTarget.id))
    setDeleteTarget(null)
    toast.info('Report deleted')
  }, [deleteTarget, toast])

  const handleDeleteSchedule = useCallback(
    (schedule: ScheduledReport) => {
      setSchedules((prev) => prev.filter((s) => s.id !== schedule.id))
      toast.info('Schedule removed')
    },
    [toast],
  )

  return (
    <div className="space-y-6">
      <style>{PRINT_CSS}</style>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-shield-blue-400" />
            Reports
          </h2>
          <p className="text-gray-400">Build, preview and export aggregated activity across the shield.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isDark ? 'info' : 'warning'} size="sm" dot>
            {isDark ? 'Dark' : 'Light'} theme
          </Badge>
          <Button
            variant="secondary"
            leftIcon={<RefreshCw className="w-4 h-4" />}
            onClick={() => {
              setConfig((c) => ({ ...c }))
              toast.info('Preview refreshed')
            }}
          >
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5">
          <ReportBuilder
            config={config}
            onChange={setConfig}
            onGenerate={handleGenerate}
            generating={generating}
          />
        </div>

        <div className="xl:col-span-7">
          <Card variant="glass-strong" padding="lg" className="xl:sticky xl:top-20">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-shield-purple-500/15 border border-shield-purple-500/30 flex items-center justify-center">
                  <Eye className="w-5 h-5 text-shield-purple-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Live Preview</h3>
                  <p className="text-xs text-gray-400">Updates in real time as you edit</p>
                </div>
              </div>
              <Badge variant="success" size="sm" dot pulse>
                Live
              </Badge>
            </div>

            <div className="rounded-2xl border border-white/10 bg-background-dark/60 p-4 max-h-[70vh] overflow-y-auto">
              <ReportPreview snapshot={liveSnapshot} light={!isDark} compact />
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              <Button
                variant="primary"
                leftIcon={<Printer className="w-4 h-4" />}
                onClick={() => handleExport(liveSnapshot)}
              >
                Export {FORMATS.find((f) => f.value === config.format)?.label}
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={handleGenerate}
                loading={generating}
              >
                Save to list
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <GeneratedReports
        reports={reports}
        onPreview={setPreviewReport}
        onDownload={(report) => handleExport(report.snapshot)}
        onDelete={setDeleteTarget}
      />

      <SchedulesList schedules={schedules} onDelete={handleDeleteSchedule} />

      <Modal
        isOpen={previewReport !== null}
        onClose={() => setPreviewReport(null)}
        title={previewReport?.snapshot.title}
        description={
          previewReport
            ? `${REPORT_TYPES.find((t) => t.value === previewReport.snapshot.type)?.label} • ${formatDate(previewReport.createdAt)}`
            : undefined
        }
        size="xl"
      >
        {previewReport && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-background-dark/60 p-4 max-h-[60vh] overflow-y-auto">
              <ReportPreview snapshot={previewReport.snapshot} light={!isDark} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPreviewReport(null)}>
                Close
              </Button>
              <Button
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => handleExport(previewReport.snapshot)}
              >
                Download
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Report"
        message={`Permanently delete "${deleteTarget?.snapshot.title ?? ''}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />

      {printSnapshot && (
        <div
          id="report-print-root"
          style={{ position: 'fixed', left: '-100000px', top: 0, width: '820px' }}
        >
          <ReportPreview snapshot={printSnapshot} light />
        </div>
      )}
    </div>
  )
}