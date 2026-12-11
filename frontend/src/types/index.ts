export interface NetworkConnection {
  id: string
  pid: number
  processName: string
  processPath: string
  localAddress: string
  localPort: number
  remoteAddress: string
  remotePort: number
  protocol: 'TCP' | 'UDP' | 'TCP6' | 'UDP6'
  state: 'ESTABLISHED' | 'LISTENING' | 'SYN_SENT' | 'SYN_RECV' | 'FIN_WAIT' | 'TIME_WAIT' | 'CLOSE_WAIT' | 'CLOSED' | 'UNKNOWN'
  direction: 'inbound' | 'outbound'
  bytesSent: number
  bytesReceived: number
  packetsSent: number
  packetsReceived: number
  startTime: Date
  lastActivity: Date
  country?: string
  city?: string
  isp?: string
  hostname?: string
  threatLevel: 'safe' | 'suspicious' | 'malicious' | 'unknown'
  tags: string[]
}

export interface FirewallRule {
  id: string
  name: string
  description: string
  enabled: boolean
  action: 'allow' | 'block' | 'monitor'
  direction: 'inbound' | 'outbound' | 'both'
  protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY'
  localPort?: number | string
  remotePort?: number | string
  localAddress?: string
  remoteAddress?: string
  processPath?: string
  profile?: 'domain' | 'private' | 'public' | 'all'
  priority: number
  createdAt: Date
  updatedAt: Date
  hitCount: number
  lastHit?: Date
  tags: string[]
  conflicts: string[]
}

export interface QuarantineItem {
  id: string
  fileName: string
  filePath: string
  fileSize: number
  fileHash: string
  threatName: string
  threatType: 'virus' | 'trojan' | 'worm' | 'ransomware' | 'spyware' | 'adware' | 'rootkit' | 'keylogger' | 'exploit' | 'suspicious'
  severity: 'low' | 'medium' | 'high' | 'critical'
  detectedAt: Date
  quarantinedAt: Date
  originalLocation: string
  processName?: string
  processId?: number
  signature: string
  engineVersion: string
  canRestore: boolean
  isFalsePositive: boolean
  scanResults: ScanEngineResult[]
  reason?: string
  sha256?: string
}

export interface ScanEngineResult {
  engine: string
  detected: boolean
  threatName?: string
  confidence: number
}

export interface Alert {
  id: string
  type: 'connection' | 'firewall' | 'quarantine' | 'system' | 'network' | 'threat'
  severity: 'info' | 'warning' | 'critical'
  title: string
  message: string
  source: string
  timestamp: Date
  acknowledged: boolean
  dismissed: boolean
  metadata: Record<string, unknown>
  actions: AlertAction[]
}

export interface AlertAction {
  label: string
  action: string
  variant: 'primary' | 'secondary' | 'danger'
}

export interface NetworkStats {
  totalConnections: number
  activeConnections: number
  blockedConnections: number
  totalBandwidthUp: number
  totalBandwidthDown: number
  bandwidthUp: number
  bandwidthDown: number
  connectionsByProtocol: Record<string, number>
  connectionsByCountry: Record<string, number>
  topProcesses: ProcessStats[]
  suspiciousActivity: number
  threatsDetected: number
}

export interface ProcessStats {
  pid: number
  name: string
  path: string
  connections: number
  bandwidthUp: number
  bandwidthDown: number
  threatLevel: 'safe' | 'suspicious' | 'malicious' | 'unknown'
}

export interface SystemStats {
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  networkInterfaces: NetworkInterface[]
  uptime: number
}

export interface SystemHealth {
  cpu_percent: number
  memory: { total: number; used: number; percent: number }
  disk: { total: number; used: number; percent: number }
  uptime_seconds: number
}

export interface NetworkInterface {
  name: string
  ipAddress: string
  macAddress: string
  speed: number
  bytesSent: number
  bytesReceived: number
  isUp: boolean
}

export interface NetworkInterfaceDetail {
  name: string
  addresses: string[]
  bytes_sent: number
  bytes_recv: number
  packets_sent: number
  packets_recv: number
}

export interface BlockedIP {
  id: string
  ip: string
  direction: 'inbound' | 'outbound'
  createdAt: Date
  ruleId: string
  reason?: string
  expiresAt?: Date | null
  threatLevel?: ThreatLevel
}

export interface ProcessInfo {
  pid: number
  name: string
  path: string
  cpuUsage: number
  memoryUsage: number
  memoryPercent: number
  activeConnections: number
  threads: number
  status: 'running' | 'sleeping' | 'zombie' | 'unknown'
  threatLevel: ThreatLevel
  country?: string
  isBlocked: boolean
}

export interface ReportListItem {
  id: string
  title: string
  type: ReportType
  format: ReportFormat
  createdAt: Date
  size: number
  downloadUrl?: string
}

export interface AppConfig {
  general: {
    autoStart: boolean
    minimizeToTray: boolean
    notificationsEnabled: boolean
    language: string
    theme: 'dark'
    updateInterval: number
  }
  network: {
    monitorInterfaces: string[]
    capturePackets: boolean
    resolveHostnames: boolean
    geoIpEnabled: boolean
    maxConnections: number
    alertThresholds: {
      connectionsPerSecond: number
      bandwidthMBps: number
      suspiciousPorts: number[]
    }
    dnsCacheTtl: number
  }
  firewall: {
    enabled: boolean
    defaultInbound: 'allow' | 'block'
    defaultOutbound: 'allow' | 'block'
    logBlocked: boolean
    logAllowed: boolean
    autoBlockThreats: boolean
    blockLists: string[]
  }
  quarantine: {
    autoQuarantine: boolean
    maxSizeGB: number
    maxAgeDays: number
    scanOnRestore: boolean
    deleteAfterDays: number
    excludedPaths: string[]
  }
  voice: {
    enabled: boolean
    voice: string
    rate: number
    pitch: number
    volume: number
    announceThreats: boolean
    announceConnections: boolean
    announceBlocked: boolean
    language: string
  }
    appearance: {
      theme: 'dark'
      accentColor: string
    animationsEnabled: boolean
    compactMode: boolean
    showParticles: boolean
    chartAnimationDuration: number
  }
}

export interface WebSocketMessage {
  type: 'connection' | 'disconnection' | 'stats' | 'alert' | 'firewall' | 'quarantine' | 'config' | 'ping' | 'pong'
  payload: unknown
  timestamp: Date
}

export interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type TimeRange = '1h' | '6h' | '24h' | '7d' | '30d' | 'all'

export type ReportType = 'network' | 'security' | 'firewall' | 'quarantine' | 'system'
export type ReportFormat = 'pdf' | 'html' | 'json' | 'csv'

export type ConnectionState = 'ESTABLISHED' | 'LISTENING' | 'SYN_SENT' | 'SYN_RECV' | 'FIN_WAIT' | 'TIME_WAIT' | 'CLOSE_WAIT' | 'CLOSED' | 'UNKNOWN'

export type ThreatLevel = 'safe' | 'suspicious' | 'malicious' | 'unknown'

export type AlertSeverity = 'info' | 'warning' | 'critical'

export type FirewallAction = 'allow' | 'block' | 'monitor'

export type QuarantineSeverity = 'low' | 'medium' | 'high' | 'critical'

export type ThemeMode = 'dark'

// =========================================================================== //
// Backend DTOs — exact shapes returned by the FastAPI backend (snake_case).
// These mirror app/models/*.py and app/api/routes.py request schemas.
// =========================================================================== //

export interface BackendNetworkConnection {
  pid: number | null
  process_name: string | null
  protocol: string
  local_addr: string
  remote_addr: string
  local_port: number
  remote_port: number
  state: string
  direction: string
  timestamp: string
  bytes_sent?: number
  bytes_received?: number
  country?: string
}

export interface BackendFirewallRule {
  id: string
  name: string
  action: string
  direction: string
  program_path: string | null
  protocol: string | null
  port: number | null
  enabled: boolean
  created_at: string
  hit_count: number
  last_hit?: string | null
}

export interface BackendQuarantineItem {
  id: string
  original_path: string
  quarantine_path: string
  timestamp: string
  process_name: string | null
  process_id: number | null
  reason: string | null
  size_bytes: number
  file_name: string | null
  file_hash: string | null
  sha256: string | null
  threat_type: string
  threat_name: string | null
  severity: string
  detected_at: string | null
  quarantined_at: string | null
  restored: boolean
  signature: string | null
  engine_version: string | null
  can_restore: boolean | null
  is_false_positive: boolean | null
  scan_results: Array<{
    engine: string
    detected: boolean
    threat_name?: string
    confidence: number
  }>
}

export interface BackendAlert {
  id: string
  type: string
  severity: string
  message: string
  process_name: string | null
  timestamp: string
  acknowledged: boolean
}

export interface BackendSystemStats {
  bytes_sent: number
  bytes_recv: number
  packets_sent: number
  packets_recv: number
  connections: number
  timestamp: string
  bandwidth_up_bps?: number
  bandwidth_down_bps?: number
}

export interface BackendAppConfig {
  monitor_interval: number
  bandwidth_window: number
  port_scan_threshold: number
  dns_cache_ttl: number
  voice_enabled: boolean
  voice_rate: number
  voice_volume: number
  voice_name: string | null
  firewall_enabled: boolean
  log_level: string
  cors_origins: string[]
}

export interface BackendBandwidthSample {
  timestamp: string | number
  sent_bps: number
  recv_bps: number
}

export interface BackendConnectionsHistory {
  count: number
  snapshots: BackendNetworkConnection[][]
}

// --- Request payloads ----------------------------------------------------- //

export interface RuleCreatePayload {
  name: string
  action?: string
  direction?: string
  program_path?: string | null
  protocol?: string | null
  port?: number | null
  enabled?: boolean
}

export interface RestoreRequestPayload {
  id: string
}

export interface AcknowledgeRequestPayload {
  id: string
}

export interface ScanRequestPayload {
  reason?: string | null
}

// --- WebSocket payloads emitted by the backend ---------------------------- //

export interface WsSnapshotMessage {
  type: 'snapshot'
  connections: BackendNetworkConnection[]
}

export interface WsAlertMessage {
  type: 'alert'
  alert: BackendAlert
}

export type BackendWsMessage = WsSnapshotMessage | WsAlertMessage | { type: string; [key: string]: unknown }

// --- New backend DTOs ------------------------------------------------------ //

export interface BackendSystemHealth {
  cpu_percent: number
  memory: { total: number; used: number; percent: number }
  disk: { total: number; used: number; percent: number }
  uptime_seconds: number
}

export interface BackendNetworkInterface {
  name: string
  addresses: string[]
  bytes_sent: number
  bytes_recv: number
  packets_sent: number
  packets_recv: number
}

export interface BackendInterfacesResponse {
  interfaces: BackendNetworkInterface[]
}

export interface BlockIpRequest {
  ip: string
  direction?: string
}

export interface ScanFileRequest {
  path: string
}

export interface ScanFileResponse {
  path: string
  sha256: string
  threat: boolean
  size: number
}

// --- New backend DTOs for advanced security features ------------------------ //

export interface BlockedIPBackend {
  id: string
  ip: string
  direction: 'inbound' | 'outbound'
  rule_id: string
  created_at: string
  reason?: string
  threat_level?: string
  process_name?: string
}

export interface AutoBlockThreatsRequest {
  threat_levels?: string[]
  direction?: 'inbound' | 'outbound'
  dry_run?: boolean
}

export interface AutoBlockThreatsResponse {
  blocked_count: number
  blocked_ips: BlockedIPBackend[]
  errors: string[]
}

export interface BlockListResponse {
  items: BlockedIPBackend[]
}

export interface ReportSummaryStat {
  label: string
  value: number
  format: 'number' | 'bytes' | 'percent'
}

export interface ChartDatum {
  name: string
  value: number
  color?: string
}

export interface ProcessDatum {
  name: string
  connections: number
  bandwidth: number
}

export interface TimelineDatum {
  time: string
  critical: number
  warning: number
  info: number
}

export interface ReportCharts {
  alerts_by_severity: ChartDatum[]
  alerts_timeline: TimelineDatum[]
  connections_by_protocol: ChartDatum[]
  top_processes: ProcessDatum[]
  firewall_by_action: ChartDatum[]
  firewall_hits: { name: string; hits: number }[]
  quarantine_by_severity: ChartDatum[]
  quarantine_timeline: TimelineDatum[]
  system_metrics: ChartDatum[]
}

export interface ReportTables {
  connections: Array<{ id: string; process: string; protocol: string; local: string; remote: string; state: string; threat: string }>
  rules: Array<{ id: string; name: string; action: string; direction: string; enabled: boolean; hits: number }>
  quarantine: Array<{ id: string; file: string; threat: string; severity: string; size: number; detected: string }>
  alerts: Array<{ id: string; title: string; severity: string; type: string; time: string }>
  interfaces: Array<{ name: string; ip: string; mac: string; speed: number; is_up: boolean }>
}

export interface ReportSnapshot {
  type: 'network' | 'security' | 'firewall' | 'quarantine' | 'system'
  title: string
  template: 'executive' | 'technical' | 'compliance' | 'custom'
  format: 'pdf' | 'html' | 'json' | 'csv'
  generated_at: string
  date_range: { from: string; to: string }
  sections: string[]
  summary: ReportSummaryStat[]
  charts: ReportCharts
  tables: ReportTables
}

export interface GeneratedReport {
  id: string
  snapshot: ReportSnapshot
  created_at: string
  size: number
}

export interface ReportConfig {
  type: 'network' | 'security' | 'firewall' | 'quarantine' | 'system'
  template?: 'executive' | 'technical' | 'compliance' | 'custom'
  format?: 'pdf' | 'html' | 'json' | 'csv'
  title: string
  date_range: { from: string; to: string }
  sections?: string[]
  schedule?: { enabled: boolean; frequency: 'daily' | 'weekly' | 'monthly'; time: string }
}

export interface ReportGenerateRequest {
  config: ReportConfig
}

export interface ReportGenerateResponse {
  report: GeneratedReport
  download_url?: string
}

export interface ReportExportRequest {
  report_id: string
  format: 'pdf' | 'html' | 'json' | 'csv'
}

export interface SettingsExportResponse {
  version: string
  exported_at: string
  config: Record<string, unknown>
}

export interface SettingsImportRequest {
  config: Record<string, unknown>
  merge?: boolean
}

export interface SettingsImportResponse {
  status: string
  applied: string[]
}
