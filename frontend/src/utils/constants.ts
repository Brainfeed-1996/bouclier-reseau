/**
 * Application-wide constants: enums, API endpoints, and default configuration.
 * Values mirror the Bouclier Reseau backend (FastAPI) models and routes.
 */

export const APP = {
  name: 'Bouclier Réseau',
  shortName: 'Bouclier',
  version: '1.0.0',
  description: 'Network Security Dashboard',
} as const

/** Base URL for the REST API (proxied to the backend by Vite in development). */
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

/** WebSocket endpoint (Socket.IO compatible gateway). */
export const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000'

/** REST endpoints, relative to {@link API_BASE_URL}. */
export const API_ENDPOINTS = {
  health: '/health',
  systemHealth: '/system/health',
  connections: '/connections',
  connectionsHistory: '/connections/history',
  firewallRules: '/firewall/rules',
  firewallRule: (id: string) => `/firewall/rules/${id}`,
  firewallBlockIp: '/firewall/block-ip',
  firewallUnblockIp: '/firewall/unblock-ip',
  firewallAutoBlockThreats: '/firewall/auto-block-threats',
  firewallBlockList: '/firewall/block-list',
  quarantine: '/quarantine',
  quarantineRestore: '/quarantine/restore',
  quarantineItem: (id: string) => `/quarantine/${id}`,
  quarantineScanFile: '/quarantine/scan-file',
  alerts: '/alerts',
  alertsAcknowledge: '/alerts/acknowledge',
  stats: '/stats',
  statsBandwidth: '/stats/bandwidth',
  statsInterfaces: '/stats/interfaces',
  config: '/config',
  scan: '/scan',
  ws: '/ws',
  reportsGenerate: '/reports/generate',
  reportsExport: '/reports/export',
  settingsExport: '/system/settings/export',
  settingsImport: '/system/settings/import',
} as const

// --------------------------------------------------------------------------- //
// Enums (const objects + companion union types)
// --------------------------------------------------------------------------- //

export const Severity = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const
export type Severity = (typeof Severity)[keyof typeof Severity]

export const FirewallAction = {
  ALLOW: 'allow',
  BLOCK: 'block',
  MONITOR: 'monitor',
} as const
export type FirewallAction = (typeof FirewallAction)[keyof typeof FirewallAction]

export const Direction = {
  INBOUND: 'inbound',
  OUTBOUND: 'outbound',
  BOTH: 'both',
} as const
export type Direction = (typeof Direction)[keyof typeof Direction]

export const Protocol = {
  TCP: 'TCP',
  UDP: 'UDP',
  TCP6: 'TCP6',
  UDP6: 'UDP6',
  ICMP: 'ICMP',
  ANY: 'ANY',
} as const
export type Protocol = (typeof Protocol)[keyof typeof Protocol]

export const ConnectionState = {
  ESTABLISHED: 'ESTABLISHED',
  LISTENING: 'LISTENING',
  SYN_SENT: 'SYN_SENT',
  SYN_RECV: 'SYN_RECV',
  FIN_WAIT: 'FIN_WAIT',
  TIME_WAIT: 'TIME_WAIT',
  CLOSE_WAIT: 'CLOSE_WAIT',
  CLOSED: 'CLOSED',
  UNKNOWN: 'UNKNOWN',
} as const
export type ConnectionState = (typeof ConnectionState)[keyof typeof ConnectionState]

export const ThreatLevel = {
  SAFE: 'safe',
  SUSPICIOUS: 'suspicious',
  MALICIOUS: 'malicious',
  UNKNOWN: 'unknown',
} as const
export type ThreatLevel = (typeof ThreatLevel)[keyof typeof ThreatLevel]

export const QuarantineSeverity = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const
export type QuarantineSeverity = (typeof QuarantineSeverity)[keyof typeof QuarantineSeverity]

export const LogLevel = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  CRITICAL: 'CRITICAL',
} as const
export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel]

export const ThemeMode = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const
export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode]

// --------------------------------------------------------------------------- //
// Default configuration (matches the frontend AppConfig interface)
// --------------------------------------------------------------------------- //

export const DEFAULT_CONFIG = {
  general: {
    autoStart: false,
    minimizeToTray: true,
    notificationsEnabled: true,
    language: 'en',
    theme: 'dark',
    updateInterval: 5,
  },
  network: {
    monitorInterfaces: [] as string[],
    capturePackets: true,
    resolveHostnames: true,
    geoIpEnabled: true,
    maxConnections: 1000,
    alertThresholds: {
      connectionsPerSecond: 100,
      bandwidthMBps: 10,
      suspiciousPorts: [21, 22, 23, 25, 135, 139, 445, 1433, 3389],
    },
  },
  firewall: {
    enabled: true,
    defaultInbound: 'block' as const,
    defaultOutbound: 'allow' as const,
    logBlocked: true,
    logAllowed: false,
    autoBlockThreats: true,
    blockLists: [] as string[],
  },
  quarantine: {
    autoQuarantine: true,
    maxSizeGB: 10,
    maxAgeDays: 30,
    scanOnRestore: true,
    deleteAfterDays: 90,
    excludedPaths: [] as string[],
  },
  voice: {
    enabled: true,
    voice: '',
    rate: 1,
    pitch: 1,
    volume: 1,
    announceThreats: true,
    announceConnections: false,
    announceBlocked: false,
    language: 'en-US',
  },
  appearance: {
    theme: 'dark' as const,
    accentColor: '#3b82f6',
    animationsEnabled: true,
    compactMode: false,
    showParticles: false,
    chartAnimationDuration: 300,
  },
} as const

/** Pagination defaults. */
export const PAGINATION = {
  defaultPage: 1,
  defaultPageSize: 25,
  pageSizeOptions: [10, 25, 50, 100],
} as const

/** React Query cache keys. */
export const QUERY_KEYS = {
  connections: ['connections'] as const,
  connectionsHistory: ['connections', 'history'] as const,
  firewallRules: ['firewall', 'rules'] as const,
  quarantine: ['quarantine'] as const,
  alerts: ['alerts'] as const,
  stats: ['stats'] as const,
  bandwidth: ['stats', 'bandwidth'] as const,
  config: ['config'] as const,
} as const