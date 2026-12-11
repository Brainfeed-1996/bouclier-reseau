import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import i18n from '@/i18n'
import type {
  NetworkConnection,
  FirewallRule,
  QuarantineItem,
  Alert,
  NetworkStats,
  AppConfig,
  SystemStats,
  SystemHealth,
  NetworkInterfaceDetail,
  BlockedIP,
  ProcessInfo,
  ReportListItem,
  ReportConfig,
  GeneratedReport,
  ReportType,
  ReportFormat,
  BackendNetworkConnection,
  BackendFirewallRule,
  BackendQuarantineItem,
  BackendAlert,
  BackendAppConfig,
  BackendSystemStats,
  BackendSystemHealth,
  BackendNetworkInterface,
} from '@/types'

export function convertBackendConnection(b: BackendNetworkConnection): NetworkConnection {
  return {
    id: `${b.pid ?? 0}-${b.protocol}-${b.local_port}-${b.remote_port}`,
    pid: b.pid ?? 0,
    processName: b.process_name ?? 'Unknown',
    processPath: '',
    localAddress: b.local_addr,
    localPort: b.local_port,
    remoteAddress: b.remote_addr,
    remotePort: b.remote_port,
    protocol: b.protocol as NetworkConnection['protocol'],
    state: b.state as NetworkConnection['state'],
    direction: b.direction as NetworkConnection['direction'],
    bytesSent: b.bytes_sent ?? 0,
    bytesReceived: b.bytes_received ?? 0,
    packetsSent: 0,
    packetsReceived: 0,
    country: b.country ?? '',
    startTime: new Date(b.timestamp),
    lastActivity: new Date(b.timestamp),
    threatLevel: 'unknown',
    tags: [],
  }
}

function convertBackendFirewallRule(b: BackendFirewallRule): FirewallRule {
  return {
    id: b.id,
    name: b.name,
    description: '',
    enabled: b.enabled,
    action: b.action as FirewallRule['action'],
    direction: b.direction as FirewallRule['direction'],
    protocol: b.protocol as FirewallRule['protocol'] ?? 'ANY',
    priority: 0,
    createdAt: new Date(b.created_at),
    updatedAt: new Date(b.created_at),
    hitCount: b.hit_count ?? 0,
    lastHit: b.last_hit ? new Date(b.last_hit) : undefined,
    tags: [],
    conflicts: [],
  }
}

export function convertBackendQuarantineItem(b: BackendQuarantineItem): QuarantineItem {
  return {
    id: b.id,
    fileName: b.file_name ?? b.original_path.split('\\').pop() ?? b.original_path,
    filePath: b.quarantine_path,
    fileSize: b.size_bytes,
    fileHash: b.file_hash ?? '',
    threatName: b.threat_name ?? b.reason ?? 'Unknown',
    threatType: (b.threat_type ?? 'suspicious') as QuarantineItem['threatType'],
    severity: (b.severity ?? 'medium') as QuarantineItem['severity'],
    detectedAt: b.detected_at ? new Date(b.detected_at) : new Date(b.timestamp),
    quarantinedAt: b.quarantined_at ? new Date(b.quarantined_at) : new Date(b.timestamp),
    originalLocation: b.original_path,
    processName: b.process_name ?? '',
    processId: b.process_id ?? undefined,
    signature: b.signature ?? '',
    engineVersion: b.engine_version ?? '',
    canRestore: b.can_restore ?? !b.restored,
    isFalsePositive: b.is_false_positive ?? false,
    scanResults: (b.scan_results ?? []).map((r) => ({
      engine: r.engine ?? 'unknown',
      detected: r.detected ?? false,
      threatName: r.threat_name,
      confidence: r.confidence ?? 0,
    })),
    reason: b.reason ?? undefined,
    sha256: b.sha256 ?? b.file_hash ?? '',
  }
}

function convertBackendAlert(b: BackendAlert): Alert {
  return {
    id: b.id,
    type: b.type as Alert['type'],
    severity: b.severity as Alert['severity'],
    title: b.message,
    message: b.message,
    source: b.process_name ?? 'system',
    timestamp: new Date(b.timestamp),
    acknowledged: b.acknowledged,
    dismissed: false,
    metadata: {},
    actions: [],
  }
}

function convertBackendConfig(b: BackendAppConfig): AppConfig {
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
  const lang = (typeof localStorage !== 'undefined' && localStorage.getItem('language')) || 'fr'
  return {
    general: {
      autoStart: false,
      minimizeToTray: false,
      notificationsEnabled: true,
      language: lang,
      theme: 'dark',
      updateInterval: Math.round(b.monitor_interval) || 2,
    },
    network: {
      monitorInterfaces: [],
      capturePackets: true,
      resolveHostnames: true,
      geoIpEnabled: false,
      maxConnections: 1000,
      alertThresholds: {
        connectionsPerSecond: b.port_scan_threshold,
        bandwidthMBps: 50,
        suspiciousPorts: [],
      },
      dnsCacheTtl: b.dns_cache_ttl,
    } as AppConfig['network'],
    firewall: {
      enabled: b.firewall_enabled,
      defaultInbound: 'block',
      defaultOutbound: 'allow',
      logBlocked: true,
      logAllowed: false,
      autoBlockThreats: false,
      blockLists: [],
    },
    quarantine: {
      autoQuarantine: true,
      maxSizeGB: 10,
      maxAgeDays: 30,
      scanOnRestore: true,
      deleteAfterDays: 0,
      excludedPaths: [],
    },
    voice: {
      enabled: b.voice_enabled,
      voice: b.voice_name ?? 'system',
      rate: clamp(b.voice_rate / 100, 0.5, 2),
      pitch: 1,
      volume: clamp(b.voice_volume, 0, 1),
      announceThreats: true,
      announceConnections: false,
      announceBlocked: true,
      language: lang,
    },
    appearance: {
      theme: 'dark',
      accentColor: '#3b82f6',
      animationsEnabled: true,
      compactMode: false,
      showParticles: true,
      chartAnimationDuration: 300,
    },
  }
}

export function convertBackendSystemStats(b: BackendSystemStats): NetworkStats {
  return {
    totalConnections: b.connections,
    activeConnections: b.connections,
    blockedConnections: 0,
    totalBandwidthUp: b.bytes_sent,
    totalBandwidthDown: b.bytes_recv,
    bandwidthUp: b.bandwidth_up_bps ?? 0,
    bandwidthDown: b.bandwidth_down_bps ?? 0,
    connectionsByProtocol: {},
    connectionsByCountry: {},
    topProcesses: [],
    suspiciousActivity: 0,
    threatsDetected: 0,
  }
}

export function convertBackendSystemHealth(b: BackendSystemHealth): SystemHealth {
  return {
    cpu_percent: b.cpu_percent,
    memory: b.memory,
    disk: b.disk,
    uptime_seconds: b.uptime_seconds,
  }
}

export function convertBackendNetworkInterface(b: BackendNetworkInterface): NetworkInterfaceDetail {
  return {
    name: b.name,
    addresses: b.addresses,
    bytes_sent: b.bytes_sent,
    bytes_recv: b.bytes_recv,
    packets_sent: b.packets_sent,
    packets_recv: b.packets_recv,
  }
}

interface AppState {
  connections: NetworkConnection[]
  firewallRules: FirewallRule[]
  quarantineItems: QuarantineItem[]
  alerts: Alert[]
  stats: NetworkStats | null
  systemStats: SystemStats | null
  systemHealth: SystemHealth | null
  networkInterfaces: NetworkInterfaceDetail[]
  blockedIPs: BlockedIP[]
  reports: GeneratedReport[]
  processes: ProcessInfo[]
  config: AppConfig | null
  isLoading: boolean
  error: string | null
  selectedConnection: NetworkConnection | null
  selectedRule: FirewallRule | null
  selectedQuarantineItem: QuarantineItem | null
}

type AppAction =
  | { type: 'SET_CONNECTIONS'; payload: NetworkConnection[] }
  | { type: 'ADD_CONNECTION'; payload: NetworkConnection }
  | { type: 'UPDATE_CONNECTION'; payload: NetworkConnection }
  | { type: 'REMOVE_CONNECTION'; payload: string }
  | { type: 'SET_FIREWALL_RULES'; payload: FirewallRule[] }
  | { type: 'ADD_FIREWALL_RULE'; payload: FirewallRule }
  | { type: 'UPDATE_FIREWALL_RULE'; payload: FirewallRule }
  | { type: 'REMOVE_FIREWALL_RULE'; payload: string }
  | { type: 'SET_QUARANTINE_ITEMS'; payload: QuarantineItem[] }
  | { type: 'ADD_QUARANTINE_ITEM'; payload: QuarantineItem }
  | { type: 'UPDATE_QUARANTINE_ITEM'; payload: QuarantineItem }
  | { type: 'REMOVE_QUARANTINE_ITEM'; payload: string }
  | { type: 'SET_ALERTS'; payload: Alert[] }
  | { type: 'ADD_ALERT'; payload: Alert }
  | { type: 'ACKNOWLEDGE_ALERT'; payload: string }
  | { type: 'DISMISS_ALERT'; payload: string }
  | { type: 'SET_STATS'; payload: NetworkStats }
  | { type: 'SET_SYSTEM_STATS'; payload: SystemStats }
  | { type: 'SET_SYSTEM_HEALTH'; payload: SystemHealth }
  | { type: 'SET_NETWORK_INTERFACES'; payload: NetworkInterfaceDetail[] }
  | { type: 'SET_BLOCKED_IPS'; payload: BlockedIP[] }
  | { type: 'ADD_BLOCKED_IP'; payload: BlockedIP }
  | { type: 'REMOVE_BLOCKED_IP'; payload: string }
  | { type: 'SET_REPORTS'; payload: GeneratedReport[] }
  | { type: 'ADD_REPORT'; payload: GeneratedReport }
  | { type: 'REMOVE_REPORT'; payload: string }
  | { type: 'SET_PROCESSES'; payload: ProcessInfo[] }
  | { type: 'SET_CONFIG'; payload: AppConfig }
  | { type: 'UPDATE_CONFIG'; payload: Partial<AppConfig> }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_SELECTED_CONNECTION'; payload: NetworkConnection | null }
  | { type: 'SET_SELECTED_RULE'; payload: FirewallRule | null }
  | { type: 'SET_SELECTED_QUARANTINE_ITEM'; payload: QuarantineItem | null }
  | { type: 'CLEAR_ALERTS' }

const initialState: AppState = {
  connections: [],
  firewallRules: [],
  quarantineItems: [],
  alerts: [],
  stats: null,
  systemStats: null,
  systemHealth: null,
  networkInterfaces: [],
  blockedIPs: [],
  reports: [],
  processes: [],
  config: null,
  isLoading: true,
  error: null,
  selectedConnection: null,
  selectedRule: null,
  selectedQuarantineItem: null,
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CONNECTIONS':
      return { ...state, connections: action.payload }
    case 'ADD_CONNECTION':
      return { ...state, connections: [action.payload, ...state.connections.slice(0, 999)] }
    case 'UPDATE_CONNECTION':
      return {
        ...state,
        connections: state.connections.map(c => c.id === action.payload.id ? action.payload : c),
        selectedConnection: state.selectedConnection?.id === action.payload.id ? action.payload : state.selectedConnection,
      }
    case 'REMOVE_CONNECTION':
      return {
        ...state,
        connections: state.connections.filter(c => c.id !== action.payload),
        selectedConnection: state.selectedConnection?.id === action.payload ? null : state.selectedConnection,
      }
    case 'SET_FIREWALL_RULES':
      return { ...state, firewallRules: action.payload }
    case 'ADD_FIREWALL_RULE':
      return { ...state, firewallRules: [...state.firewallRules, action.payload].sort((a, b) => a.priority - b.priority) }
    case 'UPDATE_FIREWALL_RULE':
      return {
        ...state,
        firewallRules: state.firewallRules.map(r => r.id === action.payload.id ? action.payload : r).sort((a, b) => a.priority - b.priority),
        selectedRule: state.selectedRule?.id === action.payload.id ? action.payload : state.selectedRule,
      }
    case 'REMOVE_FIREWALL_RULE':
      return {
        ...state,
        firewallRules: state.firewallRules.filter(r => r.id !== action.payload),
        selectedRule: state.selectedRule?.id === action.payload ? null : state.selectedRule,
      }
    case 'SET_QUARANTINE_ITEMS':
      return { ...state, quarantineItems: action.payload }
    case 'ADD_QUARANTINE_ITEM':
      return { ...state, quarantineItems: [action.payload, ...state.quarantineItems] }
    case 'UPDATE_QUARANTINE_ITEM':
      return {
        ...state,
        quarantineItems: state.quarantineItems.map(i => i.id === action.payload.id ? action.payload : i),
        selectedQuarantineItem: state.selectedQuarantineItem?.id === action.payload.id ? action.payload : state.selectedQuarantineItem,
      }
    case 'REMOVE_QUARANTINE_ITEM':
      return {
        ...state,
        quarantineItems: state.quarantineItems.filter(i => i.id !== action.payload),
        selectedQuarantineItem: state.selectedQuarantineItem?.id === action.payload ? null : state.selectedQuarantineItem,
      }
    case 'SET_ALERTS':
      return { ...state, alerts: action.payload }
    case 'ADD_ALERT':
      return { ...state, alerts: [action.payload, ...state.alerts.slice(0, 499)] }
    case 'ACKNOWLEDGE_ALERT':
      return { ...state, alerts: state.alerts.map(a => a.id === action.payload ? { ...a, acknowledged: true } : a) }
    case 'DISMISS_ALERT':
      return { ...state, alerts: state.alerts.map(a => a.id === action.payload ? { ...a, dismissed: true } : a) }
    case 'CLEAR_ALERTS':
      return { ...state, alerts: [] }
    case 'SET_STATS':
      return { ...state, stats: action.payload }
    case 'SET_SYSTEM_STATS':
      return { ...state, systemStats: action.payload }
    case 'SET_SYSTEM_HEALTH':
      return { ...state, systemHealth: action.payload }
    case 'SET_NETWORK_INTERFACES':
      return { ...state, networkInterfaces: action.payload }
    case 'SET_BLOCKED_IPS':
      return { ...state, blockedIPs: action.payload }
    case 'ADD_BLOCKED_IP':
      return { ...state, blockedIPs: [...state.blockedIPs, action.payload] }
    case 'REMOVE_BLOCKED_IP':
      return { ...state, blockedIPs: state.blockedIPs.filter(ip => ip.id !== action.payload) }
    case 'SET_REPORTS':
      return { ...state, reports: action.payload }
    case 'ADD_REPORT':
      return { ...state, reports: [action.payload, ...state.reports].slice(0, 50) }
    case 'REMOVE_REPORT':
      return { ...state, reports: state.reports.filter(r => r.id !== action.payload) }
    case 'SET_PROCESSES':
      return { ...state, processes: action.payload }
    case 'SET_CONFIG':
      return { ...state, config: action.payload }
    case 'UPDATE_CONFIG':
      return { ...state, config: state.config ? { ...state.config, ...action.payload } : action.payload as AppConfig }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false }
    case 'SET_SELECTED_CONNECTION':
      return { ...state, selectedConnection: action.payload }
    case 'SET_SELECTED_RULE':
      return { ...state, selectedRule: action.payload }
    case 'SET_SELECTED_QUARANTINE_ITEM':
      return { ...state, selectedQuarantineItem: action.payload }
    default:
      return state
  }
}

const AppContext = createContext<{
  state: AppState
  dispatch: React.Dispatch<AppAction>
  fetchData: () => Promise<void>
  fetchSystemHealth: () => Promise<void>
  fetchNetworkInterfaces: () => Promise<void>
  fetchBlockedIPs: () => Promise<void>
  acknowledgeAlert: (id: string) => void
  dismissAlert: (id: string) => void
  clearAlerts: () => void
  blockIP: (ip: string, direction?: string) => Promise<void>
  unblockIP: (ip: string) => Promise<void>
  fetchReports: () => Promise<void>
  fetchProcesses: () => Promise<void>
  generateReport: (config: ReportConfig) => Promise<GeneratedReport | null>
  exportSettings: () => Promise<void>
  importSettings: (file: File) => Promise<void>
  scanFile: (path: string) => Promise<{ path: string; sha256: string; threat: boolean; size: number } | null>
  autoBlockThreats: (threatLevels?: string[], direction?: string) => Promise<any>
  fetchBlockList: () => Promise<{ items: BlockedIP[] } | undefined>
} | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  const fetchData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    dispatch({ type: 'SET_ERROR', payload: null })
    let hasAnyData = false
    try {
      const [connectionsRes, rulesRes, quarantineRes, alertsRes, statsRes, configRes] = await Promise.allSettled([
        fetch('/api/connections').then(r => r.json()),
        fetch('/api/firewall/rules').then(r => r.json()),
        fetch('/api/quarantine').then(r => r.json()),
        fetch('/api/alerts').then(r => r.json()),
        fetch('/api/stats').then(r => r.json()),
        fetch('/api/config').then(r => r.json()),
      ])

      if (connectionsRes.status === 'fulfilled') {
        const converted = (connectionsRes.value as BackendNetworkConnection[]).map(convertBackendConnection)
        dispatch({ type: 'SET_CONNECTIONS', payload: converted })
        hasAnyData = true
      }
      if (rulesRes.status === 'fulfilled') {
        const converted = (rulesRes.value as BackendFirewallRule[]).map(convertBackendFirewallRule)
        dispatch({ type: 'SET_FIREWALL_RULES', payload: converted })
        hasAnyData = true
      }
      if (quarantineRes.status === 'fulfilled') {
        const converted = (quarantineRes.value as BackendQuarantineItem[]).map(convertBackendQuarantineItem)
        dispatch({ type: 'SET_QUARANTINE_ITEMS', payload: converted })
        hasAnyData = true
      }
      if (alertsRes.status === 'fulfilled') {
        const converted = (alertsRes.value as BackendAlert[]).map(convertBackendAlert)
        dispatch({ type: 'SET_ALERTS', payload: converted })
        hasAnyData = true
      }
      if (statsRes.status === 'fulfilled') {
        dispatch({ type: 'SET_STATS', payload: statsRes.value })
        hasAnyData = true
      }
      if (configRes.status === 'fulfilled') {
        dispatch({ type: 'SET_CONFIG', payload: convertBackendConfig(configRes.value as BackendAppConfig) })
        hasAnyData = true
      }

      if (!hasAnyData) {
        dispatch({ type: 'SET_ERROR', payload: 'Failed to load data from server' })
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load data' })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const fetchSystemHealth = useCallback(async () => {
    try {
      const response = await fetch('/api/system/health')
      if (response.ok) {
        const data = await response.json() as BackendSystemHealth
        dispatch({ type: 'SET_SYSTEM_HEALTH', payload: convertBackendSystemHealth(data) })
      }
    } catch (error) {
      console.error('Failed to fetch system health:', error)
    }
  }, [])

  const fetchNetworkInterfaces = useCallback(async () => {
    try {
      const response = await fetch('/api/stats/interfaces')
      if (response.ok) {
        const data = await response.json() as { interfaces: BackendNetworkInterface[] }
        const converted = data.interfaces.map(convertBackendNetworkInterface)
        dispatch({ type: 'SET_NETWORK_INTERFACES', payload: converted })
      }
    } catch (error) {
      console.error('Failed to fetch network interfaces:', error)
    }
  }, [])

  const fetchBlockedIPs = useCallback(async () => {
    try {
      const response = await fetch('/api/firewall/rules')
      if (response.ok) {
        const data = await response.json() as BackendFirewallRule[]
        const blockedIPs: BlockedIP[] = data
          .filter(r => r.name.startsWith('Block IP '))
          .map(r => ({
            id: r.id,
            ip: r.name.replace('Block IP ', ''),
            direction: r.direction as 'inbound' | 'outbound',
            createdAt: new Date(r.created_at),
            ruleId: r.id,
          }))
        dispatch({ type: 'SET_BLOCKED_IPS', payload: blockedIPs })
      }
    } catch (error) {
      console.error('Failed to fetch blocked IPs:', error)
    }
  }, [])

  const blockIP = useCallback(async (ip: string, direction = 'inbound') => {
    try {
      const response = await fetch('/api/firewall/block-ip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip, direction }),
      })
      if (response.ok) {
        await fetchBlockedIPs()
      } else {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to block IP')
      }
    } catch (error) {
      console.error('Failed to block IP:', error)
      throw error
    }
  }, [fetchBlockedIPs])

  const unblockIP = useCallback(async (ip: string) => {
    try {
      const response = await fetch('/api/firewall/unblock-ip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip }),
      })
      if (response.ok) {
        await fetchBlockedIPs()
      } else {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to unblock IP')
      }
    } catch (error) {
      console.error('Failed to unblock IP:', error)
      throw error
    }
  }, [fetchBlockedIPs])

  const fetchReports = useCallback(async () => {
    try {
      const response = await fetch('/api/reports')
      if (response.ok) {
        const data = await response.json() as { reports: GeneratedReport[] }
        const reports: GeneratedReport[] = (data.reports ?? []).map((r) => ({
          ...r,
          created_at: new Date(r.created_at).toISOString(),
        }))
        dispatch({ type: 'SET_REPORTS', payload: reports })
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error)
    }
  }, [])

  const fetchProcesses = useCallback(async () => {
    try {
      const response = await fetch('/api/system/processes')
      if (response.ok) {
        const data = await response.json() as { processes: ProcessInfo[] }
        const processes: ProcessInfo[] = (data.processes ?? []).map((p) => ({
          ...p,
          threatLevel: (p.threatLevel ?? 'unknown') as ProcessInfo['threatLevel'],
          status: (p.status ?? 'running') as ProcessInfo['status'],
        }))
        dispatch({ type: 'SET_PROCESSES', payload: processes })
      }
    } catch (error) {
      console.error('Failed to fetch processes:', error)
    }
  }, [])

  const generateReport = useCallback(async (config: ReportConfig): Promise<GeneratedReport | null> => {
    try {
      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config }),
      })
      if (response.ok) {
        const data = await response.json() as { report: GeneratedReport }
        const report: GeneratedReport = {
          ...data.report,
          created_at: new Date(data.report.created_at ?? data.report.created_at).toISOString(),
        }
        dispatch({ type: 'ADD_REPORT', payload: report })
        return report
      } else {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to generate report')
      }
    } catch (error) {
      console.error('Failed to generate report:', error)
      throw error
    }
  }, [])

  const exportSettings = useCallback(async () => {
    try {
      const response = await fetch('/api/system/settings/export')
      if (response.ok) {
        const data = await response.json() as { config: Record<string, unknown>; version?: string; exported_at?: string }
        const blob = new Blob([JSON.stringify(data.config, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `bouclier-reseau-config-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Failed to export settings:', error)
      throw error
    }
  }, [])

  const importSettings = useCallback(async (file: File) => {
    try {
      const text = await file.text()
      const config = JSON.parse(text) as Record<string, unknown>
      const response = await fetch('/api/system/settings/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, merge: true }),
      })
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to import settings')
      }
    } catch (error) {
      console.error('Failed to import settings:', error)
      throw error
    }
  }, [])

  const scanFile = useCallback(async (path: string) => {
    try {
      const response = await fetch('/api/quarantine/scan-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      })
      if (response.ok) {
        return await response.json() as { path: string; sha256: string; threat: boolean; size: number }
      } else {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to scan file')
      }
    } catch (error) {
      console.error('Failed to scan file:', error)
      throw error
    }
  }, [])

  const autoBlockThreats = useCallback(async (threatLevels = ['malicious'], direction = 'inbound') => {
    try {
      const response = await fetch('/api/firewall/auto-block-threats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threat_levels: threatLevels, direction }),
      })
      if (response.ok) {
        await fetchBlockedIPs()
        return await response.json()
      } else {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to auto-block threats')
      }
    } catch (error) {
      console.error('Failed to auto-block threats:', error)
      throw error
    }
  }, [fetchBlockedIPs])

  const fetchBlockList = useCallback(async () => {
    try {
      const response = await fetch('/api/firewall/block-list')
      if (response.ok) {
        return await response.json() as { items: BlockedIP[] }
      }
    } catch (error) {
      console.error('Failed to fetch block list:', error)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    // La langue est initialisée par i18n depuis localStorage (défaut 'fr').
    // On ne propage la config backend vers i18n que si aucune préférence
    // utilisateur n'est encore stockée (premier lancement), afin de ne
    // JAMAIS écraser le choix de l'utilisateur par le backend.
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('language') : null
    const lang = state.config?.general?.language
    if (!stored && lang && lang !== i18n.language) {
      i18n.changeLanguage(lang)
    }
  }, [state.config])

  const acknowledgeAlert = useCallback((id: string) => {
    dispatch({ type: 'ACKNOWLEDGE_ALERT', payload: id })
  }, [])

  const dismissAlert = useCallback((id: string) => {
    dispatch({ type: 'DISMISS_ALERT', payload: id })
  }, [])

  const clearAlerts = useCallback(() => {
    dispatch({ type: 'CLEAR_ALERTS' })
  }, [])

  return (
    <AppContext.Provider value={{
      state,
      dispatch,
      fetchData,
      fetchSystemHealth,
      fetchNetworkInterfaces,
      fetchBlockedIPs,
      acknowledgeAlert,
      dismissAlert,
      clearAlerts,
      blockIP,
      unblockIP,
      fetchReports,
      fetchProcesses,
      generateReport,
      exportSettings,
      importSettings,
      scanFile,
      autoBlockThreats,
      fetchBlockList,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}

export function useConnections() {
  const { state, dispatch } = useApp()
  return {
    connections: state.connections,
    selectedConnection: state.selectedConnection,
    setConnections: (connections: NetworkConnection[]) => dispatch({ type: 'SET_CONNECTIONS', payload: connections }),
    addConnection: (connection: NetworkConnection) => dispatch({ type: 'ADD_CONNECTION', payload: connection }),
    updateConnection: (connection: NetworkConnection) => dispatch({ type: 'UPDATE_CONNECTION', payload: connection }),
    removeConnection: (id: string) => dispatch({ type: 'REMOVE_CONNECTION', payload: id }),
    setSelectedConnection: (connection: NetworkConnection | null) => dispatch({ type: 'SET_SELECTED_CONNECTION', payload: connection }),
  }
}

export function useFirewallRules() {
  const { state, dispatch } = useApp()
  return {
    rules: state.firewallRules,
    selectedRule: state.selectedRule,
    setRules: (rules: FirewallRule[]) => dispatch({ type: 'SET_FIREWALL_RULES', payload: rules }),
    addRule: (rule: FirewallRule) => dispatch({ type: 'ADD_FIREWALL_RULE', payload: rule }),
    updateRule: (rule: FirewallRule) => dispatch({ type: 'UPDATE_FIREWALL_RULE', payload: rule }),
    removeRule: (id: string) => dispatch({ type: 'REMOVE_FIREWALL_RULE', payload: id }),
    setSelectedRule: (rule: FirewallRule | null) => dispatch({ type: 'SET_SELECTED_RULE', payload: rule }),
  }
}

export function useQuarantine() {
  const { state, dispatch } = useApp()
  return {
    items: state.quarantineItems,
    selectedItem: state.selectedQuarantineItem,
    setItems: useCallback((items: QuarantineItem[]) => dispatch({ type: 'SET_QUARANTINE_ITEMS', payload: items }), []),
    addItem: useCallback((item: QuarantineItem) => dispatch({ type: 'ADD_QUARANTINE_ITEM', payload: item }), []),
    updateItem: useCallback((item: QuarantineItem) => dispatch({ type: 'UPDATE_QUARANTINE_ITEM', payload: item }), []),
    removeItem: useCallback((id: string) => dispatch({ type: 'REMOVE_QUARANTINE_ITEM', payload: id }), []),
    setSelectedItem: useCallback((item: QuarantineItem | null) => dispatch({ type: 'SET_SELECTED_QUARANTINE_ITEM', payload: item }), []),
  }
}

export function useAlerts() {
  const { state, dispatch } = useApp()
  return {
    alerts: state.alerts,
    unreadCount: state.alerts.filter(a => !a.acknowledged && !a.dismissed).length,
    criticalCount: state.alerts.filter(a => a.severity === 'critical' && !a.dismissed).length,
    setAlerts: (alerts: Alert[]) => dispatch({ type: 'SET_ALERTS', payload: alerts }),
    addAlert: (alert: Alert) => dispatch({ type: 'ADD_ALERT', payload: alert }),
    acknowledgeAlert: (id: string) => dispatch({ type: 'ACKNOWLEDGE_ALERT', payload: id }),
    dismissAlert: (id: string) => dispatch({ type: 'DISMISS_ALERT', payload: id }),
    clearAlerts: () => dispatch({ type: 'CLEAR_ALERTS' }),
  }
}

export function useStats() {
  const { state } = useApp()
  return {
    stats: state.stats,
    systemStats: state.systemStats,
    setStats: (stats: NetworkStats) => useApp().dispatch({ type: 'SET_STATS', payload: stats }),
    setSystemStats: (stats: SystemStats) => useApp().dispatch({ type: 'SET_SYSTEM_STATS', payload: stats }),
  }
}

export function useSystemHealth() {
  const { state } = useApp()
  return {
    systemHealth: state.systemHealth,
    setSystemHealth: (health: SystemHealth) => useApp().dispatch({ type: 'SET_SYSTEM_HEALTH', payload: health }),
  }
}

export function useNetworkInterfaces() {
  const { state } = useApp()
  return {
    interfaces: state.networkInterfaces,
    setInterfaces: (interfaces: NetworkInterfaceDetail[]) => useApp().dispatch({ type: 'SET_NETWORK_INTERFACES', payload: interfaces }),
  }
}

export function useBlockedIPs() {
  const { state } = useApp()
  return {
    blockedIPs: state.blockedIPs,
    setBlockedIPs: (ips: BlockedIP[]) => useApp().dispatch({ type: 'SET_BLOCKED_IPS', payload: ips }),
  }
}

export function useConfig() {
  const { state, dispatch } = useApp()
  return {
    config: state.config,
    setConfig: (config: AppConfig) => dispatch({ type: 'SET_CONFIG', payload: config }),
    updateConfig: (config: Partial<AppConfig>) => dispatch({ type: 'UPDATE_CONFIG', payload: config }),
  }
}

export function useReports() {
  const { state, dispatch } = useApp()
  return {
    reports: state.reports,
    setReports: (reports: GeneratedReport[]) => dispatch({ type: 'SET_REPORTS', payload: reports }),
    addReport: (report: GeneratedReport) => dispatch({ type: 'ADD_REPORT', payload: report }),
    removeReport: (id: string) => dispatch({ type: 'REMOVE_REPORT', payload: id }),
  }
}

export function useProcesses() {
  const { state } = useApp()
  return {
    processes: state.processes,
    setProcesses: (processes: ProcessInfo[]) => useApp().dispatch({ type: 'SET_PROCESSES', payload: processes }),
  }
}

export function useBlockedIPsActions() {
  const { blockIP, unblockIP, fetchBlockedIPs } = useApp()
  return {
    blockIP,
    unblockIP,
    fetchBlockedIPs,
  }
}

export function useSettingsIo() {
  const { exportSettings, importSettings } = useApp()
  return {
    exportSettings,
    importSettings,
  }
}