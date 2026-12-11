import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import {
  Search, Filter, ChevronUp, ChevronDown, ChevronsUpDown,
  Download, Upload, ExternalLink, Wifi, Shield, AlertTriangle,
  MapPin, Server, Cpu, MoreHorizontal, Globe, BarChart3,
  TrendingUp, TrendingDown, Activity, RotateCcw, Settings,
  X, Minus, Plus, Eye, EyeOff, Copy, FileText, Save,
  Clock, Info, Ban, Unlock, Share2, Keyboard,
  Zap, Target, Crosshair, Layers, Network as NetworkIcon,
  Folder, HelpCircle, Globe as GlobeIcon,
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { fr as frLocale, enUS as enLocale } from 'date-fns/locale'
import { copyToClipboard } from '@/utils/formatters'
import { Card } from '@/components/ui/Card'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Input'
import { Modal, Drawer } from '@/components/ui/Modal'
import { Tooltip } from '@/components/ui/Tooltip'
import { Tabs } from '@/components/ui/Sidebar'
import { PageLoader } from '@/components/ui/PageLoader'
import { ConnectionTable } from '@/components/network/ConnectionTable'
import { BandwidthChart, ProtocolDistribution, TopProcesses, PortScanner } from '@/components/network/Charts'
import { ConnectionCard } from '@/components/network/ConnectionCard'
import { useNetworkData, useConnectionFilters } from '@/hooks'
import { useToast } from '@/hooks/useToast'
import { useConnections, useFirewallRules, useApp } from '@/context/AppContext'
import type { NetworkConnection, FirewallRule } from '@/types'

declare global {
  interface Window {
    electronAPI?: {
      openPath?: (path: string) => void
    }
  }
}

const COMMON_PORTS: Record<number, string> = {
  22: 'SSH', 80: 'HTTP', 443: 'HTTPS', 53: 'DNS', 21: 'FTP',
  25: 'SMTP', 110: 'POP3', 143: 'IMAP', 993: 'IMAPS', 995: 'POP3S',
  3389: 'RDP', 5432: 'PostgreSQL', 3306: 'MySQL', 27017: 'MongoDB',
  6379: 'Redis', 8080: 'HTTP Proxy', 8443: 'HTTPS Alt',
  135: 'RPC', 139: 'NetBIOS', 445: 'SMB', 1433: 'MSSQL',
  5060: 'SIP', 5900: 'VNC', 8086: 'InfluxDB', 9000: 'SonarQube', 9092: 'Kafka',
  11211: 'Memcached', 27018: 'MongoDB',
}

const KNOWN_HOSTNAMES: Record<string, string> = {
  '8.8.8.8': 'dns.google',
  '8.8.4.4': 'dns.google',
  '1.1.1.1': 'one.one.one.one',
  '1.0.0.1': 'one.one.one.one',
  '9.9.9.9': 'dns.quad9.net',
  '149.112.112.112': 'dns.quad9.net',
  '208.67.222.222': 'resolver1.opendns.com',
  '208.67.220.220': 'resolver2.opendns.com',
  '151.101.1.140': 'github.com',
  '151.101.65.140': 'github.com',
  '151.101.129.140': 'github.com',
  '151.101.193.140': 'github.com',
  '142.250.185.206': 'google.com',
  '142.250.185.142': 'google.com',
  '172.217.16.142': 'google.com',
  '104.18.1.1': 'cloudflare.com',
  '104.18.2.1': 'cloudflare.com',
  '13.107.21.200': 'microsoft.com',
  '157.240.22.35': 'facebook.com',
  '104.244.42.1': 'twitter.com',
  '104.244.42.65': 'twitter.com',
  '52.94.225.0': 'amazonaws.com',
  '54.239.28.85': 'amazonaws.com',
}

const SUSPICIOUS_PORTS = [4444, 5555, 6666, 7777, 8888, 9999, 1234, 31337, 12345, 54321]

function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(2)} KB`
  return `${bytes} B`
}

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec >= 1e9) return `${(bytesPerSec / 1e9).toFixed(2)} GB/s`
  if (bytesPerSec >= 1e6) return `${(bytesPerSec / 1e6).toFixed(2)} MB/s`
  if (bytesPerSec >= 1e3) return `${(bytesPerSec / 1e3).toFixed(2)} KB/s`
  return `${bytesPerSec.toFixed(0)} B/s`
}

const PORT_SERVICE_FR: Record<string, string> = {
  'HTTP Proxy': 'Proxy HTTP',
  'HTTPS Alt': 'HTTPS alternatif',
}

function dateLocaleFor(language: string) {
  return language === 'fr' ? frLocale : enLocale
}

function getPortService(port: number, language: string, t: (key: string) => string): string {
  const name = COMMON_PORTS[port]
  if (!name) return t('common.unknown')
  if (language === 'fr') {
    const frName = PORT_SERVICE_FR[name]
    if (frName) return frName
  }
  return name
}

function isSuspiciousPort(port: number): boolean {
  return SUSPICIOUS_PORTS.includes(port)
}

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

function resolveHostnameForIP(ip: string): string {
  if (KNOWN_HOSTNAMES[ip]) return KNOWN_HOSTNAMES[ip]
  if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.16.') || ip.startsWith('127.')) {
    return `local-${ip.replace(/\./g, '-')}`
  }
  const hash = hashString(ip)
  const domains = ['example.com', 'test.local', 'internal.net', 'corp.example', 'dev.local']
  const tlds = ['.com', '.net', '.org', '.io', '.local', '.internal']
  return `host-${hash % 10000}.${domains[hash % domains.length]}${tlds[hash % tlds.length]}`
}

const continentPaths: string[] = [
  'M220,150 Q260,130 300,140 Q330,150 345,175 Q335,205 310,215 Q285,225 250,215 Q225,200 210,170 Q215,160 220,150',
  'M290,215 Q305,230 315,255 Q320,290 310,315 Q295,330 280,315 Q270,295 275,265 Q285,240 290,215',
  'M360,130 Q430,120 500,130 Q560,145 590,180 Q600,220 575,250 Q540,265 500,255 Q440,240 370,210 Q350,170 360,130',
  'M410,225 Q430,245 440,280 Q445,320 430,345 Q410,340 395,310 Q390,275 395,245 Q400,230 410,225',
  'M555,270 Q580,275 600,290 Q605,310 595,325 Q575,330 555,320 Q540,310 545,290 Q550,275 555,270',
  'M300,350 Q350,345 400,350 Q450,355 500,350 Q500,370 450,380 Q350,385 300,380 Q300,360 300,350',
]

const THREAT_RANK: Record<NetworkConnection['threatLevel'], number> = {
  safe: 0, suspicious: 1, unknown: 2, malicious: 3,
}

const THREAT_COLOR: Record<NetworkConnection['threatLevel'], string> = {
  safe: '#22c55e',
  suspicious: '#f59e0b',
  malicious: '#ef4444',
  unknown: '#6366f1',
}

const TIME_RANGE_MS: Record<string, number> = {
  '1m': 60 * 1000,
  '5m': 5 * 60 * 1000,
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
}

function getValue(connection: NetworkConnection, key: string) {
  switch (key) {
    case 'processName': return connection.processName
    case 'pid': return connection.pid
    case 'protocol': return connection.protocol
    case 'state': return connection.state
    case 'direction': return connection.direction
    case 'threatLevel': return connection.threatLevel
    case 'localAddress': return connection.localAddress
    case 'localPort': return connection.localPort
    case 'remoteAddress': return connection.remoteAddress
    case 'remotePort': return connection.remotePort
    case 'bytesSent': return connection.bytesSent
    case 'bytesReceived': return connection.bytesReceived
    case 'packetsSent': return connection.packetsSent
    case 'packetsReceived': return connection.packetsReceived
    case 'lastActivity': return new Date(connection.lastActivity).getTime()
    case 'startTime': return new Date(connection.startTime).getTime()
    default: return ''
  }
}

type ActiveTab = 'connections' | 'bandwidth' | 'processes' | 'ports' | 'geo' | 'dns'

interface WorldMapProps {
  topCountries: [string, number][]
  threatByCountry: Record<string, { count: number; worst: NetworkConnection['threatLevel'] }>
}

/** Localise un code pays ISO (ex. "FR") dans la langue courante de l'UI. */
function countryLabel(code: string, lng: string): string {
  if (!code) return code
  try {
    return new Intl.DisplayNames([lng], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

function WorldMap({ topCountries, threatByCountry }: WorldMapProps) {
  const { t, i18n } = useTranslation()
  const width = 700
  const height = 400
  const cx = width / 2
  const cy = height / 2
  const r = 160

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full"
      aria-label={t('network.geography.mapAriaLabel')}
      role="img"
    >
      <defs>
        <linearGradient id="geo-ocean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id="geo-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={width} height={height} fill="#0b1120" />
      <circle cx={cx} cy={cy} r={r} fill="url(#geo-ocean)" stroke="#334155" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="url(#geo-glow)" strokeWidth="4" className="opacity-50" />
      <g stroke="#1e293b" strokeWidth="1" strokeDasharray="2,4" opacity="0.35">
        {[0.78, 0.6, 0.4, 0.2, 0, -0.2, -0.4, -0.6, -0.78].map((ratio) => {
          const y = cy + ratio * r
          const rx = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)) * 0.9
          return <line key={ratio} x1={cx - rx} y1={y} x2={cx + rx} y2={y} />
        })}
        {[0, 45, 90, 135].map((deg) => {
          const a = (deg * Math.PI) / 180
          return (
            <path
              key={deg}
              d={`M${cx + Math.cos(a) * r * 0.95} ${cy + Math.sin(a) * r * 0.6} L${cx - Math.cos(a) * r * 0.95} ${cy - Math.sin(a) * r * 0.6}`}
              fill="none"
            />
          )
        })}
      </g>
      <g fill="#374151" opacity="0.5">
        {continentPaths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {topCountries.map(([country, count]) => {
        const stats = threatByCountry[country]
        const h = hashString(country)
        const angle = ((h % 360) * Math.PI) / 180
        const radius = 45 + (h % 100)
        const x = cx + Math.cos(angle) * radius
        const y = cy + Math.sin(angle) * radius * 0.62
        const color = THREAT_COLOR[stats?.worst ?? 'safe']
        const size = 5 + Math.min(Math.sqrt(count) * 2.5, 10)
        return (
          <motion.circle
            key={country}
            cx={x}
            cy={y}
            r={size}
            fill={color}
            stroke="#ffffff"
            strokeWidth={1.5}
            className={stats?.worst === 'malicious' ? 'animate-pulse' : ''}
          >
            <title>{t('network.geography.countryTooltip', { country: countryLabel(country, i18n.language), count, threat: t(`common.${stats?.worst ?? 'safe'}`) })}</title>
          </motion.circle>
        )
      })}
    </svg>
  )
}

function StatRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between p-3 glass rounded-xl">
      <span className="text-gray-300">{label}</span>
      <span className="font-mono text-xl font-bold text-shield-blue-400">{value}</span>
    </div>
  )
}

export default function Network() {
  const { t, i18n } = useTranslation()
  const { connections, setSelectedConnection } = useConnections()
  const language = i18n.language
  const dateLocale = dateLocaleFor(language)
  const { rules: firewallRules } = useFirewallRules()
  const { state, dispatch, fetchData } = useApp()
  const { getBandwidthHistory, getTopProcesses } = useNetworkData({ autoRefresh: true, refreshInterval: 5000 })
  const { filters, setFilters, applyFilters } = useConnectionFilters()
  const { success: toastSuccess, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [protocolFilter, setProtocolFilter] = useState<string[]>([])
  const [stateFilter, setStateFilter] = useState<string[]>([])
  const [directionFilter, setDirectionFilter] = useState<string[]>([])
  const [threatFilter, setThreatFilter] = useState<string[]>([])
  const [countryFilter, setCountryFilter] = useState<string[]>([])
  const [processFilter, setProcessFilter] = useState<string[]>([])
  const [showOnlySuspicious, setShowOnlySuspicious] = useState(false)
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'lastActivity', direction: 'desc' })
  const [selectedConnections, setSelectedConnections] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<ActiveTab>('connections')
  const [timeRange, setTimeRange] = useState<'1m' | '5m' | '15m' | '1h' | '6h' | '24h'>('5m')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(5000)
  const [dnsHostname, setDnsHostname] = useState('')
  const [dnsIp, setDnsIp] = useState('')
  const [dnsResult, setDnsResult] = useState<{ hostname: string; ip: string; source: string; resolvedAt: Date } | null>(null)
  const [detailConnection, setDetailConnection] = useState<NetworkConnection | null>(null)
  const [detailMode, setDetailMode] = useState<'modal' | 'drawer'>('drawer')
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv')
  const [showExportModal, setShowExportModal] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [keyboardNavigation, setKeyboardNavigation] = useState(false)
  const [focusedRowIndex, setFocusedRowIndex] = useState(-1)

  const connectionsWithHostnames = useMemo(() => {
    return connections.map(conn => ({
      ...conn,
      hostname: (conn.hostname ?? resolveHostnameForIP(conn.remoteAddress)) as string,
    }))
  }, [connections])

  const filteredConnections = useMemo(() => {
    let result = [...connectionsWithHostnames]

    if (search) {
      const lowerSearch = search.toLowerCase()
      result = result.filter(c =>
        c.processName.toLowerCase().includes(lowerSearch) ||
        c.processPath.toLowerCase().includes(lowerSearch) ||
        c.localAddress.includes(lowerSearch) ||
        c.remoteAddress.includes(lowerSearch)
      )
    }

    if (protocolFilter.length) result = result.filter(c => protocolFilter.includes(c.protocol))
    if (stateFilter.length) result = result.filter(c => stateFilter.includes(c.state))
    if (directionFilter.length) result = result.filter(c => directionFilter.includes(c.direction))
    if (threatFilter.length) result = result.filter(c => threatFilter.includes(c.threatLevel))
    if (countryFilter.length) result = result.filter(c => c.country && countryFilter.includes(c.country))
    if (processFilter.length) result = result.filter(c => processFilter.includes(c.processName))
    if (showOnlySuspicious) result = result.filter(c => c.threatLevel !== 'safe')

    if (sortConfig) {
      result.sort((a, b) => {
        const aVal = getValue(a, sortConfig.key)
        const bVal = getValue(b, sortConfig.key)
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    return result
  }, [connections, search, protocolFilter, stateFilter, directionFilter, threatFilter, showOnlySuspicious, sortConfig])

  const handleSort = useCallback((key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  const handleBlockConnection = useCallback((connection: NetworkConnection) => {
    const rule: FirewallRule = {
      id: crypto.randomUUID(),
      name: t('network.ruleNaming.blockName', {
        process: connection.processName,
        remote: `${connection.remoteAddress}:${connection.remotePort}`,
      }),
      description: t('network.ruleNaming.blockDescription'),
      enabled: true,
      action: 'block',
      direction: connection.direction === 'inbound' ? 'inbound' : 'outbound',
      protocol: connection.protocol.replace('6', '') as 'TCP' | 'UDP' | 'ICMP' | 'ANY',
      localPort: connection.localPort,
      remotePort: connection.remotePort,
      localAddress: connection.localAddress,
      remoteAddress: connection.remoteAddress,
      processPath: connection.processPath,
      priority: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
      hitCount: 0,
      tags: ['auto-block', 'network-monitor'],
      conflicts: [],
    }
    dispatch({ type: 'ADD_FIREWALL_RULE', payload: rule })
    toastSuccess(`Connexion bloquée : ${connection.processName} → ${connection.remoteAddress}:${connection.remotePort}`)
  }, [dispatch, toastSuccess])

  const handleAllowConnection = useCallback((connection: NetworkConnection) => {
    const rule: FirewallRule = {
      id: crypto.randomUUID(),
      name: t('network.ruleNaming.allowName', {
        process: connection.processName,
        remote: `${connection.remoteAddress}:${connection.remotePort}`,
      }),
      description: t('network.ruleNaming.allowDescription'),
      enabled: true,
      action: 'allow',
      direction: connection.direction === 'inbound' ? 'inbound' : 'outbound',
      protocol: connection.protocol.replace('6', '') as 'TCP' | 'UDP' | 'ICMP' | 'ANY',
      localPort: connection.localPort,
      remotePort: connection.remotePort,
      localAddress: connection.localAddress,
      remoteAddress: connection.remoteAddress,
      processPath: connection.processPath,
      priority: 100,
      createdAt: new Date(),
      updatedAt: new Date(),
      hitCount: 0,
      tags: ['auto-allow', 'network-monitor'],
      conflicts: [],
    }
    dispatch({ type: 'ADD_FIREWALL_RULE', payload: rule })
    toastSuccess(`Connexion autorisée : ${connection.processName} → ${connection.remoteAddress}:${connection.remotePort}`)
  }, [dispatch, toastSuccess])

  const handleQuarantineProcess = useCallback((connection: NetworkConnection) => {
    dispatch({ type: 'ADD_ALERT', payload: {
      id: crypto.randomUUID(),
      type: 'quarantine',
      severity: 'critical',
      title: t('network.quarantineAlert.title'),
      message: t('network.quarantineAlert.message', { process: connection.processName, pid: connection.pid }),
      source: t('network.header.title'),
      timestamp: new Date(),
      acknowledged: false,
      dismissed: false,
      metadata: { processName: connection.processName, pid: connection.pid, processPath: connection.processPath },
      actions: [{ label: t('network.quarantineAlert.confirmAction'), action: 'quarantine', variant: 'danger' }],
    }})
    toastSuccess(`Processus mis en quarantaine : ${connection.processName} (PID: ${connection.pid})`)
  }, [dispatch, toastSuccess])

  const handleViewDetails = useCallback((connection: NetworkConnection) => {
    setDetailConnection(connection)
    setSelectedConnection(connection)
  }, [setSelectedConnection])

  const handleRowClick = useCallback((connection: NetworkConnection) => {
    if (detailMode === 'drawer') {
      handleViewDetails(connection)
    }
  }, [handleViewDetails, detailMode])

  const handleSelectionChange = useCallback((selected: Set<string>) => {
    setSelectedConnections(selected)
  }, [])

  const protocols = useMemo(() => [...new Set(connections.map(c => c.protocol))].sort(), [connections])
  const states = useMemo(() => [...new Set(connections.map(c => c.state))].sort(), [connections])
  const countries = useMemo(() => [...new Set(connections.filter(c => c.country).map(c => c.country!))].sort(), [connections])
  const processes = useMemo(() => [...new Set(connections.map(c => c.processName))].sort(), [connections])

  const totalUpload = useMemo(() => connections.reduce((sum, c) => sum + c.bytesSent, 0), [connections])
  const totalDownload = useMemo(() => connections.reduce((sum, c) => sum + c.bytesReceived, 0), [connections])
  const activeConnections = useMemo(() => connections.filter(c => c.state === 'ESTABLISHED').length, [connections])
  const suspiciousCount = useMemo(() => connections.filter(c => c.threatLevel !== 'safe').length, [connections])

  const threatCounts = useMemo(() => {
    const counts: Record<NetworkConnection['threatLevel'], number> = { safe: 0, suspicious: 0, malicious: 0, unknown: 0 }
    connections.forEach(c => {
      counts[c.threatLevel] = (counts[c.threatLevel] || 0) + 1
    })
    return counts
  }, [connections])

  // Données géographiques collantes : une fois chargées, la carte et le top
  // des pays restent affichés en permanence (aucun clignotement lors des
  // actualisations automatiques). Seul un résultat non vide les remplace —
  // le bouton « Actualiser » recharge puis met à jour l'affichage.
  const lastGeoRef = useRef<{ top: [string, number][]; threat: Record<string, { count: number; worst: NetworkConnection['threatLevel'] }> }>({ top: [], threat: {} })
  const geoData = useMemo(() => {
    const map: Record<string, { count: number; worst: NetworkConnection['threatLevel'] }> = {}
    const countryCounts: Record<string, number> = {}
    connections.forEach(c => {
      if (!c.country) return
      countryCounts[c.country] = (countryCounts[c.country] || 0) + 1
      const cur = map[c.country] || { count: 0, worst: 'safe' }
      cur.count++
      if (THREAT_RANK[c.threatLevel] > THREAT_RANK[cur.worst]) cur.worst = c.threatLevel
      map[c.country] = cur
    })
    const top = Object.entries(countryCounts).sort(([, a], [, b]) => b - a).slice(0, 10) as [string, number][]
    if (top.length > 0) {
      lastGeoRef.current = { top, threat: map }
    }
    return lastGeoRef.current
  }, [connections])
  const threatByCountry = geoData.threat

  const portToProcessNames = useMemo(() => {
    const map: Record<number, string[]> = {}
    connections.forEach(c => {
      const bucket = map[c.remotePort] || (map[c.remotePort] = [])
      if (!bucket.includes(c.processName)) bucket.push(c.processName)
    })
    return map
  }, [connections])

  const dnsConnections = useMemo(() => connections.filter(c => c.remotePort === 53), [connections])

  const dnsQueryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    dnsConnections.forEach(c => {
      counts[c.remoteAddress] = (counts[c.remoteAddress] || 0) + 1
    })
    return Object.entries(counts).sort(([, a], [, b]) => b - a)
  }, [dnsConnections])

  const dnsStats = useMemo(
    () => ({
      total: dnsConnections.length,
      uniqueDomains: new Set(dnsConnections.map(c => c.remoteAddress)).size,
      uniqueProcesses: new Set(dnsConnections.map(c => c.processName)).size,
    }),
    [dnsConnections]
  )

  const topCountries = geoData.top

  const portAnalysis = useMemo(() => {
    const portCounts = connections.reduce((acc, conn) => {
      const port = conn.remotePort
      acc[port] = (acc[port] || 0) + 1
      return acc
    }, {} as Record<number, number>)

    return Object.entries(portCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 30)
      .map(([port, count]) => ({
        port: parseInt(port, 10),
        count,
        service: getPortService(parseInt(port, 10), language, t),
        suspicious: isSuspiciousPort(parseInt(port, 10)),
      }))
  }, [connections])

  const resolveHostname = useCallback(() => {
    if (!dnsHostname) return
    const live = dnsConnections.find(c => c.remoteAddress === dnsHostname)
    if (live) {
      setDnsResult({ hostname: dnsHostname, ip: live.remoteAddress, source: 'Live connection data', resolvedAt: new Date() })
      return
    }
    const ip = `198.51.100.${1 + (hashString(dnsHostname) % 254)}`
    setDnsResult({ hostname: dnsHostname, ip, source: 'Simulated (no DNS library)', resolvedAt: new Date() })
  }, [dnsHostname, dnsConnections])

  const lookupIp = useCallback(() => {
    const live = dnsConnections.find(c => c.remoteAddress === dnsIp)
    setDnsResult({
      hostname: live ? live.remoteAddress : t('network.dns.unknownHost'),
      ip: dnsIp,
      source: live ? 'Live connection data' : 'Simulated (no DNS library)',
      resolvedAt: new Date(),
    })
  }, [dnsIp, dnsConnections])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (detailConnection) {
          setDetailConnection(null)
          setSelectedConnection(null)
        }
        if (showExportModal) setShowExportModal(false)
        if (showShortcuts) setShowShortcuts(false)
      }
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault()
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement
        searchInput?.focus()
      }
      if (e.ctrlKey && e.key === 'e') {
        e.preventDefault()
        setShowExportModal(true)
      }
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault()
        setShowShortcuts(true)
      }
      if (e.key === 'ArrowDown' && keyboardNavigation && focusedRowIndex < filteredConnections.length - 1) {
        e.preventDefault()
        setFocusedRowIndex(prev => prev + 1)
      }
      if (e.key === 'ArrowUp' && keyboardNavigation && focusedRowIndex > 0) {
        e.preventDefault()
        setFocusedRowIndex(prev => prev - 1)
      }
      if (e.key === 'Enter' && keyboardNavigation && focusedRowIndex >= 0) {
        const conn = filteredConnections[focusedRowIndex]
        if (conn) handleViewDetails(conn)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [detailConnection, showExportModal, showShortcuts, keyboardNavigation, focusedRowIndex, filteredConnections, handleViewDetails, setSelectedConnection])

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportData = useCallback(() => {
    const data = filteredConnections.map(c => ({
      process: c.processName,
      pid: c.pid,
      protocol: c.protocol,
      localAddress: `${c.localAddress}:${c.localPort}`,
      remoteAddress: `${c.remoteAddress}:${c.remotePort}`,
      state: c.state,
      direction: c.direction,
      bytesSent: c.bytesSent,
      bytesReceived: c.bytesReceived,
      threatLevel: c.threatLevel,
      country: c.country || '',
      startTime: c.startTime.toISOString(),
      lastActivity: c.lastActivity.toISOString(),
    }))

    if (exportFormat === 'csv') {
      const headers = Object.keys(data[0] || {}).join(',')
      const rows = data.map(row => Object.values(row).map(v => `"${v}"`).join(',')).join('\n')
      const csv = headers + '\n' + rows
      downloadFile(csv, `connections-${Date.now()}.csv`, 'text/csv')
    } else {
      const json = JSON.stringify(data, null, 2)
      downloadFile(json, `connections-${Date.now()}.json`, 'application/json')
    }
    setShowExportModal(false)
  }, [filteredConnections, exportFormat])

  const getProcessFirewallRules = useCallback((processPath: string) => {
    return firewallRules.filter(r => r.processPath === processPath)
  }, [firewallRules])

  const getDNSResolutions = useCallback((conns: NetworkConnection[]) => {
    return conns
      .filter(c => c.remotePort === 53)
      .reduce((acc, conn) => {
        const domain = conn.remoteAddress
        acc[domain] = (acc[domain] || 0) + 1
        return acc
      }, {} as Record<string, number>)
  }, [])

  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    if (connections.length > 0 || !state.isLoading) {
      setHasLoaded(true)
    }
  }, [connections.length, state.isLoading])

  if (state.isLoading && connections.length === 0 && !hasLoaded) {
    return <PageLoader variant="table" title={t('network.header.title')} subtitle={t('network.header.loading')} />
  }

  const bandwidthHistory = getBandwidthHistory(TIME_RANGE_MS[timeRange])

  return (
    <div className="space-y-6">
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <div className="flex items-center gap-3">
            <motion.div
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-shield-blue-500 to-shield-blue-700"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            >
              <NetworkIcon className="w-6 h-6 text-white" />
            </motion.div>
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                {t('network.header.title')}
                <Badge variant="info" size="sm" pulse>{t('network.header.live', { count: connections.length })}</Badge>
              </h2>
              <p className="text-gray-400">{t('network.header.summary', { filtered: filteredConnections.length, established: activeConnections, suspicious: suspiciousCount })}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72 flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Tooltip title="Rechercher" description="Filtre les connexions par nom de processus, chemin d'exécution ou adresse IP locale/distante. Ciblez une connexion spécifique." shortcut="Ctrl+F" position="top">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('network.search.placeholder')}
                className="pl-9"
                onFocus={() => setKeyboardNavigation(false)}
              />
            </Tooltip>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip title="Filtrer par pays" description="N'affiche que les connexions provenant des pays sélectionnés." position="top">
              <Select
                placeholder={t('network.filters.country')}
                value={countryFilter.length > 0 ? countryFilter[0] : 'all'}
                options={[
                  { value: 'all', label: t('common.all') },
                  ...countries.map(c => ({ value: c, label: countryLabel(c, i18n.language) })),
                ]}
                onChange={(e) => {
                  const val = e.target.value
                  setCountryFilter(val === 'all' ? [] : [val])
                }}
                className="w-40"
              />
            </Tooltip>
            <Tooltip title="Filtrer par processus" description="N'affiche que les connexions du processus sélectionné." position="top">
              <Select
                placeholder={t('network.filters.process')}
                value={processFilter.length > 0 ? processFilter[0] : 'all'}
                options={[
                  { value: 'all', label: t('common.all') },
                  ...processes.map(p => ({ value: p, label: p })),
                ]}
                onChange={(e) => {
                  const val = e.target.value
                  setProcessFilter(val === 'all' ? [] : [val])
                }}
                className="w-40"
              />
            </Tooltip>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip title="Raccourcis clavier" description="Ouvre le panneau des raccourcis clavier disponibles (Recherche Ctrl+F, Export Ctrl+E, navigation aux flèches)." shortcut="Ctrl+K" position="top">
              <Button variant="ghost" size="icon" onClick={() => setShowShortcuts(true)} aria-label={t('network.search.shortcuts')}>
                <Keyboard className="w-5 h-5" />
              </Button>
            </Tooltip>
            <Tooltip title="Exporter les données" description="Télécharge la liste filtrée des connexions au format CSV ou JSON." shortcut="Ctrl+E" position="top">
              <Button variant="ghost" size="icon" onClick={() => setShowExportModal(true)} aria-label={t('network.search.export')}>
                <Save className="w-5 h-5" />
              </Button>
            </Tooltip>
            <Tooltip title="Actualiser" description="Recharge immédiatement la liste des connexions actives et les statistiques réseau en direct." position="top">
              <Button variant="outline" size="sm" onClick={() => fetchData()} aria-label={t('common.refresh')}>
                <RotateCcw className="w-4 h-4 mr-1" /> {t('common.refresh')}
              </Button>
            </Tooltip>
            <Tooltip title="Actualisation automatique" description="Définit l'intervalle de rafraîchissement automatique des données réseau. Sélectionnez 'Désactivé' pour arrêter l'actualisation." position="top">
              <Select
                placeholder={t('network.autoRefresh.label')}
                options={[
                  { value: '0', label: t('network.autoRefresh.off') },
                  { value: '1000', label: t('network.autoRefresh.1s') },
                  { value: '2000', label: t('network.autoRefresh.2s') },
                  { value: '5000', label: t('network.autoRefresh.5s') },
                  { value: '10000', label: t('network.autoRefresh.10s') },
                  { value: '30000', label: t('network.autoRefresh.30s') },
                ]}
                value={autoRefresh ? String(refreshInterval) : '0'}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10)
                  setAutoRefresh(val > 0)
                  if (val > 0) setRefreshInterval(val)
                }}
                className="w-32"
              />
            </Tooltip>
          </div>
        </div>
      </motion.div>

      <Tabs
        tabs={[
          { label: t('network.tabs.connections'), value: 'connections', icon: <Activity className="w-4 h-4" /> },
          { label: t('network.tabs.bandwidth'), value: 'bandwidth', icon: <TrendingUp className="w-4 h-4" /> },
          { label: t('network.tabs.processes'), value: 'processes', icon: <Cpu className="w-4 h-4" /> },
          { label: t('network.tabs.ports'), value: 'ports', icon: <Target className="w-4 h-4" /> },
          { label: t('network.tabs.geography'), value: 'geo', icon: <GlobeIcon className="w-4 h-4" /> },
          { label: t('network.tabs.dns'), value: 'dns', icon: <Crosshair className="w-4 h-4" /> },
        ]}
        activeTab={activeTab}
        onChange={(value: string) => setActiveTab(value as ActiveTab)}
        className="w-full"
      />

      <AnimatePresence mode="wait">
        {activeTab === 'connections' && (
          <motion.div key="connections" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <ConnectionTable
              connections={filteredConnections}
              onRowClick={handleRowClick}
              selectedConnections={selectedConnections}
              onSelectionChange={handleSelectionChange}
              onBlockConnection={handleBlockConnection}
              onQuarantineProcess={handleQuarantineProcess}
              onViewDetails={handleViewDetails}
              loading={state.isLoading && !hasLoaded}
            />
          </motion.div>
        )}

        {activeTab === 'bandwidth' && (
          <motion.div key="bandwidth" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BandwidthChart connections={connections} timeRange={timeRange} />
              <ProtocolDistribution connections={connections} />
            </div>
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TopProcesses connections={connections} limit={15} />
              <Card variant="glass" className="h-full">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">{t('network.bandwidth.interfaces')}</h3>
                  <Select
                    placeholder={t('network.bandwidth.timeRange')}
                    options={[
                      { value: '1m', label: t('network.bandwidth.range.1m') },
                      { value: '5m', label: t('network.bandwidth.range.5m') },
                      { value: '15m', label: t('network.bandwidth.range.15m') },
                      { value: '1h', label: t('network.bandwidth.range.1h') },
                      { value: '6h', label: t('network.bandwidth.range.6h') },
                      { value: '24h', label: t('network.bandwidth.range.24h') },
                    ]}
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value as any)}
                    className="w-36"
                  />
                </div>
                {state.systemStats?.networkInterfaces?.map((iface, index) => (
                  <motion.div key={iface.name} className="glass rounded-xl p-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', iface.isUp ? 'bg-shield-green-500/20' : 'bg-shield-red-500/20')}>
                          {iface.isUp ? <Wifi className="w-5 h-5 text-shield-green-400" /> : <Wifi className="w-5 h-5 text-shield-red-400" />}
                        </div>
                        <div>
                          <div className="font-medium text-white">{iface.name}</div>
                          <div className="text-xs text-gray-400">{iface.ipAddress} &bull; {iface.macAddress}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-400">↑ {formatSpeed(iface.bytesSent / 60)}/s</div>
                        <div className="text-xs text-gray-400">↓ {formatSpeed(iface.bytesReceived / 60)}/s</div>
                        <div className="text-xs text-gray-500 mt-1">{formatBytes(iface.bytesSent)} / {formatBytes(iface.bytesReceived)}</div>
                      </div>
                    </div>
                    <div className="mt-3 h-2 bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-shield-green-400 to-shield-blue-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min((iface.bytesSent + iface.bytesReceived) / 1e9, 1) * 100}%` }}
                        transition={{ duration: 800, delay: index * 0.1, ease: 'easeOut' }}
                      />
                    </div>
                  </motion.div>
                ))}
              </Card>
            </div>
          </motion.div>
        )}

        {activeTab === 'processes' && (
          <motion.div key="processes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TopProcesses connections={connections} limit={20} />
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">{t('network.processes.detailTitle')}</h3>
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {getTopProcesses(20).map((process, index) => (
                    <motion.div
                      key={`${process.pid}-${process.name}`}
                      className="glass rounded-xl p-4 cursor-pointer hover:bg-white/5 transition-colors"
                      onClick={() => {
                        const conn = connections.find(c => c.pid === process.pid)
                        if (conn) handleViewDetails(conn)
                      }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-shield-blue-500 to-shield-blue-700 flex items-center justify-center text-white font-bold">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-white truncate">{process.name}</div>
                          <div className="text-xs text-gray-400 truncate">{process.path}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-shield-blue-400">{t('network.processes.connectionCount', { count: process.connections })}</div>
                          <div className="text-xs text-gray-400">↑ {formatBytes(process.bandwidthUp)} ↓ {formatBytes(process.bandwidthDown)}</div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {activeTab === 'ports' && (
          <motion.div key="ports" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <PortScanner connections={connections} />
            <Card variant="glass" className="mt-6">
              <h3 className="text-lg font-semibold text-white mb-4">{t('network.ports.detailTitle')}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-dark">
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.ports.headers.port')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.ports.headers.service')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.ports.headers.connections')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.ports.headers.status')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.ports.headers.processes')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portAnalysis.map((item, index) => (
                      <motion.tr
                        key={item.port}
                        className={clsx('border-b border-border-dark/50 hover:bg-white/5', item.suspicious && 'bg-shield-red-500/5')}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                      >
                        <td className="px-4 py-3 font-mono text-shield-blue-400">{item.port}</td>
                        <td className="px-4 py-3">
                          <span className={clsx('px-2 py-1 rounded text-xs font-medium', item.suspicious ? 'bg-shield-red-500/20 text-shield-red-400' : 'bg-shield-blue-500/20 text-shield-blue-400')}>
                            {getPortService(item.port, language, t)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-white">{item.count}</td>
                        <td className="px-4 py-3">
                          {item.suspicious ? (
                            <Badge variant="danger" size="sm" dot>{t('network.ports.suspicious')}</Badge>
                          ) : (
                            <Badge variant="success" size="sm" dot>{t('network.ports.known')}</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-300">
                          {(portToProcessNames[item.port] ?? []).slice(0, 3).join(', ')}
                          {(portToProcessNames[item.port] ?? []).length > 3 && '...'}
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>
        )}

        {activeTab === 'geo' && (
          <motion.div key="geo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card variant="glass" className="lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">{t('network.geography.interactiveMap')}</h3>
                  <Badge variant="info" size="sm">{t('network.geography.countryCount', { count: topCountries.length })}</Badge>
                </div>
                <div className="relative h-[420px] w-full bg-background-card rounded-xl border border-border-dark overflow-hidden">
                  {topCountries.length > 0 ? (
                    <WorldMap topCountries={topCountries} threatByCountry={threatByCountry} />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-500">
                      <GlobeIcon className="w-16 h-16 mb-4 opacity-20" />
                      <p className="text-sm">{t('network.emptyState.geo.title')}</p>
                      <p className="text-xs mt-1">{t('network.emptyState.geo.description')}</p>
                    </div>
                  )}
                </div>
              </Card>
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">{t('network.geography.topCountries')}</h3>
                <div className="space-y-3">
                  {topCountries.map(([country, count], index) => (
                    <motion.div
                      key={country}
                      className="flex items-center justify-between p-3 glass rounded-xl"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-shield-blue-500 to-shield-blue-700 flex items-center justify-center text-white font-bold text-sm">
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium text-white">{countryLabel(country, i18n.language)}</div>
                          <div className="text-xs text-gray-400">{t('network.processes.connectionCount', { count })}</div>
                        </div>
                      </div>
                      <Badge variant="info" size="sm">{count}</Badge>
                    </motion.div>
                  ))}
                  {topCountries.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <GlobeIcon className="w-10 h-10 mx-auto mb-3 opacity-20" />
                      <p>{t('network.emptyState.geo.title')}</p>
                    </div>
                  )}
                </div>
              </Card>
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">{t('network.geography.threatIntel')}</h3>
                <div className="space-y-3">
                  {[
                    { label: t('network.geography.maliciousBlocked'), value: threatCounts.malicious, color: 'text-shield-red-400' },
                    { label: t('network.geography.suspiciousConnections'), value: threatCounts.suspicious, color: 'text-shield-amber-400' },
                    { label: t('network.geography.unknownThreat'), value: threatCounts.unknown, color: 'text-shield-blue-400' },
                    { label: t('network.geography.safeConnections'), value: threatCounts.safe, color: 'text-shield-green-400' },
                    { label: t('network.geography.uniqueCountries'), value: topCountries.length, color: 'text-shield-purple-400' },
                    { label: t('network.geography.highRiskPorts'), value: portAnalysis.filter(p => p.suspicious).length, color: 'text-shield-red-400' },
                  ].map((item, index) => (
                    <motion.div
                      key={item.label}
                      className="flex items-center justify-between p-3 glass rounded-xl"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <span className="text-gray-300">{item.label}</span>
                      <span className={clsx('font-mono text-xl font-bold', item.color)}>{item.value}</span>
                    </motion.div>
                  ))}
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {activeTab === 'dns' && (
          <motion.div key="dns" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card variant="glass" className="lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">{t('network.dns.resolver')}</h3>
                  <span className="text-xs text-gray-500">{t('network.dns.simulatedHint')}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">{t('network.dns.hostname')}</label>
                    <Input value={dnsHostname} onChange={(e) => setDnsHostname(e.target.value)} placeholder="example.com" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-400">{t('network.dns.ipAddress')}</label>
                    <Input value={dnsIp} onChange={(e) => setDnsIp(e.target.value)} placeholder="1.2.3.4" />
                  </div>
                  <div className="flex items-end col-span-2 md:col-span-1">
                    <Button variant="primary" onClick={resolveHostname} disabled={!dnsHostname} className="w-full md:w-auto">
                      {t('network.dns.resolveHostname')}
                    </Button>
                  </div>
                  <div className="flex items-end col-span-2 md:col-span-1">
                    <Button variant="outline" onClick={lookupIp} disabled={!dnsIp} className="w-full md:w-auto">
                      {t('network.dns.lookupIp')}
                    </Button>
                  </div>
                </div>
                {dnsResult && (
                  <div className="mt-4 p-4 glass rounded-xl border border-white/10">
                    <div className="flex items-center gap-2 text-xs mb-2">
                      <span className="text-shield-blue-400 font-mono">{dnsResult.source === 'Live connection data' ? t('network.dns.liveSource') : t('network.dns.simulatedSource')}</span>
                      <span className="text-gray-500">{dnsResult.resolvedAt.toLocaleTimeString()}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-gray-400">{t('network.dns.hostnameIp')}</div>
                      <div className="font-mono text-sm text-white truncate">{dnsResult.hostname}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">{t('network.dns.hostnameIp')}</div>
                      <div className="font-mono text-sm text-shield-green-400">{dnsResult.ip}</div>
                    </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(dnsResult.ip)} aria-label={t('network.dns.copyIp')}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
            <Card variant="glass" className="mt-6 lg:col-span-2">
              <h3 className="text-lg font-semibold text-white mb-4">{t('network.dns.analysis')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <StatRow label={t('network.dns.totalQueries')} value={dnsStats.total} />
                <StatRow label={t('network.dns.uniqueHostnames')} value={dnsStats.uniqueDomains} />
                <StatRow label={t('network.dns.uniqueProcesses')} value={dnsStats.uniqueProcesses} />
                <StatRow label={t('network.dns.topDomain')} value={dnsQueryCounts[0]?.[0] || '—'} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-dark">
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.dns.hostnameIp')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.dns.queries')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('common.process')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dnsQueryCounts.length > 0 ? (
                      dnsQueryCounts.slice(0, 50).map(([address, count], index) => {
                        const procs = [...new Set(dnsConnections.filter(c => c.remoteAddress === address).map(c => c.processName))]
                        return (
                          <motion.tr
                            key={address}
                            className="border-b border-border-dark/50 hover:bg-white/5"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.02 }}
                          >
                            <td className="px-4 py-3 font-mono text-sm text-white truncate max-w-[260px]">{address}</td>
                            <td className="px-4 py-3 font-mono text-sm text-shield-blue-400">{count}</td>
                            <td className="px-4 py-3 text-sm text-gray-300 truncate max-w-[200px]">{procs.slice(0, 3).join(', ')}{procs.length > 3 ? '...' : ''}</td>
                            <td className="px-4 py-3">
                              <Button variant="ghost" size="icon" onClick={() => copyToClipboard(address)} aria-label={t('common.copy')}>
                                <Copy className="w-4 h-4" />
                              </Button>
                            </td>
                          </motion.tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                          <GlobeIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                          <p>{t('network.charts.dns.empty')}</p>
                          <p className="text-xs mt-1">{t('network.dns.emptyHint')}</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailConnection && detailMode === 'modal' && (
          <ProcessDetailModal
            connection={detailConnection}
            onClose={() => { setDetailConnection(null); setSelectedConnection(null) }}
            onBlock={handleBlockConnection}
            onAllow={handleAllowConnection}
            onQuarantine={handleQuarantineProcess}
            firewallRules={getProcessFirewallRules(detailConnection.processPath)}
            dnsResolutions={getDNSResolutions(connections)}
            connections={connections.filter(c => c.pid === detailConnection.pid)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailConnection && detailMode === 'drawer' && (
          <ProcessDetailDrawer
            connection={detailConnection}
            onClose={() => { setDetailConnection(null); setSelectedConnection(null) }}
            onBlock={handleBlockConnection}
            onAllow={handleAllowConnection}
            onQuarantine={handleQuarantineProcess}
            firewallRules={getProcessFirewallRules(detailConnection.processPath)}
            dnsResolutions={getDNSResolutions(connections)}
            connections={connections.filter(c => c.pid === detailConnection.pid)}
          />
        )}
      </AnimatePresence>

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={exportData}
        format={exportFormat}
        setFormat={setExportFormat}
        recordCount={filteredConnections.length}
      />

      <ShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  )
}

interface ProcessDetailModalProps {
  connection: NetworkConnection
  onClose: () => void
  onBlock: (conn: NetworkConnection) => void
  onAllow: (conn: NetworkConnection) => void
  onQuarantine: (conn: NetworkConnection) => void
  firewallRules: FirewallRule[]
  dnsResolutions: Record<string, number>
  connections: NetworkConnection[]
}

const ProcessDetailModal = ({ connection, onClose, onBlock, onAllow, onQuarantine, firewallRules, dnsResolutions, connections }: ProcessDetailModalProps) => {
  const { t, i18n } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'activity' | 'dns' | 'firewall'>('info')
  const language = i18n.language
  const dateLocale = dateLocaleFor(language)

  const duration = connection.lastActivity.getTime() - connection.startTime.getTime()
  const upRate = duration > 0 ? connection.bytesSent / (duration / 1000) : 0
  const downRate = duration > 0 ? connection.bytesReceived / (duration / 1000) : 0

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${connection.processName} (PID: ${connection.pid})`}
      description={`${connection.processPath}`}
      size="xl"
      closeOnEscape
    >
      <div className="space-y-6">
        <Tabs
          tabs={[
            { label: t('network.processModal.tabs.info'), value: 'info', icon: <Info className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.activity'), value: 'activity', icon: <Activity className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.dns'), value: 'dns', icon: <GlobeIcon className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.firewall'), value: 'firewall', icon: <Shield className="w-4 h-4" /> },
          ]}
          activeTab={activeTab}
          onChange={(value: string) => setActiveTab(value as any)}
        />

        {activeTab === 'info' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.basicInfo.title')}</h4>
              <div className="space-y-4">
                <DetailRow label={t('network.processModal.basicInfo.processName')} value={connection.processName} copyable />
                <DetailRow label={t('network.processModal.basicInfo.processPath')} value={connection.processPath} copyable />
                <DetailRow label={t('network.processModal.basicInfo.pid')} value={connection.pid} copyable />
                <DetailRow label={t('network.processModal.basicInfo.protocol')} value={connection.protocol} />
                <DetailRow label={t('network.processModal.basicInfo.state')} value={<StatusBadge status={connection.state === 'ESTABLISHED' ? 'online' : connection.state === 'CLOSED' ? 'offline' : 'connecting'} label={t('network.states.' + connection.state, { defaultValue: connection.state })} />} />
                <DetailRow label={t('network.processModal.basicInfo.direction')} value={<Badge variant={connection.direction === 'inbound' ? 'success' : 'info'} size="sm">{t('network.connectionTable.direction.' + connection.direction)}</Badge>} />
                <DetailRow label={t('network.processModal.basicInfo.threatLevel')} value={<Badge variant={connection.threatLevel === 'safe' ? 'success' : connection.threatLevel === 'suspicious' ? 'warning' : connection.threatLevel === 'malicious' ? 'danger' : 'neutral'} size="sm">{t('network.connectionTable.threatLevel.' + connection.threatLevel)}</Badge>} />
                <DetailRow label={t('network.processModal.basicInfo.country')} value={connection.country ? countryLabel(connection.country, i18n.language) : t('common.unknown')} />
                <DetailRow label={t('network.processModal.basicInfo.city')} value={connection.city || t('common.unknown')} />
                <DetailRow label={t('network.processModal.basicInfo.isp')} value={connection.isp || t('common.unknown')} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.endpoints.title')}</h4>
              <div className="space-y-4">
                <DetailRow label={t('network.processModal.endpoints.localAddress')} value={`${connection.localAddress}:${connection.localPort}`} copyable />
                <DetailRow label={t('network.processModal.endpoints.remoteAddress')} value={`${connection.remoteAddress}:${connection.remotePort}`} copyable />
                <DetailRow label={t('network.processModal.endpoints.service')} value={getPortService(connection.remotePort, language, t)} />
                <DetailRow label={t('network.processModal.endpoints.remotePortStatus')} value={isSuspiciousPort(connection.remotePort) ? <Badge variant="danger" size="sm">{t('network.processModal.endpoints.suspiciousPort')}</Badge> : <Badge variant="success" size="sm">{t('network.processModal.endpoints.knownService')}</Badge>} />
                <DetailRow label={t('network.processModal.endpoints.bytesSent')} value={formatBytes(connection.bytesSent)} />
                <DetailRow label={t('network.processModal.endpoints.bytesReceived')} value={formatBytes(connection.bytesReceived)} />
                <DetailRow label={t('network.processModal.endpoints.packetsSent')} value={connection.packetsSent.toLocaleString()} />
                <DetailRow label={t('network.processModal.endpoints.packetsReceived')} value={connection.packetsReceived.toLocaleString()} />
                <DetailRow label={t('network.processModal.endpoints.uploadRate')} value={formatSpeed(upRate)} />
                <DetailRow label={t('network.processModal.endpoints.downloadRate')} value={formatSpeed(downRate)} />
              </div>
            </Card>
            <Card variant="glass" className="md:col-span-2">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.timestamps.title')}</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailRow label={t('network.processModal.timestamps.connectionStarted')} value={format(connection.startTime, 'PPpp', { locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.lastActivity')} value={formatDistanceToNow(connection.lastActivity, { addSuffix: true, locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.duration')} value={formatDistanceToNow(connection.startTime, { addSuffix: true, locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.tags')} value={(connection.tags ?? []).length > 0 ? (connection.tags ?? []).map(tag => <Badge key={tag} variant="info" size="sm">{tag}</Badge>) : t('network.processModal.timestamps.none')} />
              </div>
            </Card>
            <Card variant="glass" className="md:col-span-2">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.actions.title')}</h4>
              <div className="flex flex-wrap gap-3">
                <Button variant="danger" leftIcon={<Ban className="w-4 h-4" />} onClick={() => onBlock(connection)}>{t('network.processModal.actions.block')}</Button>
                <Button variant="primary" leftIcon={<Unlock className="w-4 h-4" />} onClick={() => onAllow(connection)}>{t('network.processModal.actions.allow')}</Button>
                <Button variant="secondary" leftIcon={<AlertTriangle className="w-4 h-4" />} onClick={() => onQuarantine(connection)}>{t('network.processModal.actions.quarantine')}</Button>
                <Button variant="outline" leftIcon={<ExternalLink className="w-4 h-4" />} onClick={() => copyToClipboard(connection.processPath)}>{t('network.processModal.actions.copyPath')}</Button>
                <Button variant="outline" leftIcon={<Folder className="w-4 h-4" />} onClick={() => window.electronAPI?.openPath?.(connection.processPath)}>{t('network.processModal.actions.openLocation')}</Button>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-6">
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.activityTable.title')}</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-dark">
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.protocol')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.local')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.remote')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.state')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.direction')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.traffic')}</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">{t('network.processModal.activityTable.duration')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {connections.map((conn, index) => (
                      <motion.tr
                        key={conn.id}
                        className="border-b border-border-dark/50 hover:bg-white/5"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                      >
                        <td className="px-4 py-3"><Badge variant="neutral" size="sm">{conn.protocol}</Badge></td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-300">{conn.localAddress}:{conn.localPort}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-300">{conn.remoteAddress}:{conn.remotePort}</td>
                        <td className="px-4 py-3"><StatusBadge status={conn.state === 'ESTABLISHED' ? 'online' : conn.state === 'CLOSED' ? 'offline' : 'connecting'} label={t('network.states.' + conn.state, { defaultValue: conn.state })} /></td>
                        <td className="px-4 py-3"><Badge variant={conn.direction === 'inbound' ? 'success' : 'info'} size="sm">{t('network.connectionTable.direction.' + conn.direction)}</Badge></td>
                        <td className="px-4 py-3 text-xs">
                          <div className="text-shield-green-400">↑ {formatBytes(conn.bytesSent)}</div>
                          <div className="text-shield-blue-400">↓ {formatBytes(conn.bytesReceived)}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{formatDistanceToNow(conn.startTime, { addSuffix: true, locale: dateLocale })}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <BandwidthChart connections={connections} timeRange="5m" />
              <ProtocolDistribution connections={connections} />
            </div>
          </div>
        )}

        {activeTab === 'dns' && (
          <Card variant="glass">
            <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.dnsResolutions.title')}</h4>
            {Object.keys(dnsResolutions).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(dnsResolutions).map(([domain, count], index) => (
                  <motion.div
                    key={domain}
                    className="flex items-center justify-between p-3 glass rounded-xl"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-shield-blue-500/20 flex items-center justify-center">
                        <GlobeIcon className="w-4 h-4 text-shield-blue-400" />
                      </div>
                      <div>
                        <div className="font-mono text-sm text-white truncate max-w-[300px]">{domain}</div>
                        <div className="text-xs text-gray-400">{t('network.charts.dns.queryCount', { count })}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="info" size="sm">{count}</Badge>
                      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(domain)} aria-label={t('network.processModal.dnsResolutions.copyDomain')}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <GlobeIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>{t('network.processModal.dnsResolutions.empty')}</p>
              </div>
            )}
          </Card>
        )}

        {activeTab === 'firewall' && (
          <Card variant="glass">
            <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.firewallRules.title', { processName: connection.processName })}</h4>
            {firewallRules.length > 0 ? (
              <div className="space-y-3">
                {firewallRules.map((rule, index) => (
                  <motion.div
                    key={rule.id}
                    className="flex items-center justify-between p-4 glass rounded-xl"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <div className="flex items-center gap-4">
                      <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', rule.action === 'block' ? 'bg-shield-red-500/20' : rule.action === 'allow' ? 'bg-shield-green-500/20' : 'bg-shield-amber-500/20')}>
                        {rule.action === 'block' ? <Ban className="w-5 h-5 text-shield-red-400" /> : rule.action === 'allow' ? <Unlock className="w-5 h-5 text-shield-green-400" /> : <AlertTriangle className="w-5 h-5 text-shield-amber-400" />}
                      </div>
                      <div>
                        <div className="font-medium text-white">{rule.name}</div>
                        <div className="text-xs text-gray-400 flex items-center gap-2">
                          <Badge variant="neutral" size="sm">{rule.protocol}</Badge>
                          <Badge variant={rule.direction === 'inbound' ? 'success' : rule.direction === 'outbound' ? 'info' : 'warning'} size="sm">{t('network.connectionTable.direction.' + rule.direction)}</Badge>
                          <Badge variant={rule.action === 'block' ? 'danger' : rule.action === 'allow' ? 'success' : 'warning'} size="sm">{t('firewall.filters.actionOptions.' + rule.action)}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-400">{t('network.processModal.firewallRules.hits', { count: rule.hitCount })}</div>
                      <div className="text-xs text-gray-500">{formatDistanceToNow(rule.createdAt, { addSuffix: true, locale: dateLocale })}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Shield className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>{t('network.processModal.firewallRules.empty')}</p>
                <Button variant="primary" className="mt-4" leftIcon={<Plus className="w-4 h-4" />} onClick={() => onBlock(connection)}>{t('network.processModal.firewallRules.createBlockRule')}</Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </Modal>
  )
}

interface ProcessDetailDrawerProps {
  connection: NetworkConnection
  onClose: () => void
  onBlock: (conn: NetworkConnection) => void
  onAllow: (conn: NetworkConnection) => void
  onQuarantine: (conn: NetworkConnection) => void
  firewallRules: FirewallRule[]
  dnsResolutions: Record<string, number>
  connections: NetworkConnection[]
}

function ProcessDetailDrawer({ connection, onClose, onBlock, onAllow, onQuarantine, firewallRules, dnsResolutions, connections }: ProcessDetailDrawerProps) {
  const { t, i18n } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'activity' | 'dns' | 'firewall'>('info')
  const language = i18n.language
  const dateLocale = dateLocaleFor(language)

  const duration = connection.lastActivity.getTime() - connection.startTime.getTime()
  const upRate = duration > 0 ? connection.bytesSent / (duration / 1000) : 0
  const downRate = duration > 0 ? connection.bytesReceived / (duration / 1000) : 0

  return (
    <Drawer
      isOpen={true}
      onClose={onClose}
      title={`${connection.processName} (PID: ${connection.pid})`}
      size="lg"
      position="right"
    >
      <div className="flex-1 overflow-y-auto space-y-6">
        <Tabs
          tabs={[
            { label: t('network.processModal.tabs.info'), value: 'info', icon: <Info className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.activity'), value: 'activity', icon: <Activity className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.dns'), value: 'dns', icon: <GlobeIcon className="w-4 h-4" /> },
            { label: t('network.processModal.tabs.firewall'), value: 'firewall', icon: <Shield className="w-4 h-4" /> },
          ]}
          activeTab={activeTab}
          onChange={(value: string) => setActiveTab(value as any)}
        />

        {activeTab === 'info' && (
          <div className="space-y-6">
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.basicInfo.title')}</h4>
              <div className="space-y-3">
                <DetailRow label={t('network.processModal.basicInfo.processName')} value={connection.processName} copyable />
                <DetailRow label={t('network.processModal.basicInfo.processPath')} value={connection.processPath} copyable />
                <DetailRow label={t('network.processModal.basicInfo.pid')} value={connection.pid} copyable />
                <DetailRow label={t('network.processModal.basicInfo.protocol')} value={connection.protocol} />
                <DetailRow label={t('network.processModal.basicInfo.state')} value={<StatusBadge status={connection.state === 'ESTABLISHED' ? 'online' : connection.state === 'CLOSED' ? 'offline' : 'connecting'} label={t('network.states.' + connection.state, { defaultValue: connection.state })} />} />
                <DetailRow label={t('network.processModal.basicInfo.direction')} value={<Badge variant={connection.direction === 'inbound' ? 'success' : 'info'} size="sm">{t('network.connectionTable.direction.' + connection.direction)}</Badge>} />
                <DetailRow label={t('network.processModal.basicInfo.threatLevel')} value={<Badge variant={connection.threatLevel === 'safe' ? 'success' : connection.threatLevel === 'suspicious' ? 'warning' : connection.threatLevel === 'malicious' ? 'danger' : 'neutral'} size="sm">{t('network.connectionTable.threatLevel.' + connection.threatLevel)}</Badge>} />
                <DetailRow label={t('network.processModal.basicInfo.country')} value={connection.country ? countryLabel(connection.country, i18n.language) : t('common.unknown')} />
                <DetailRow label={t('network.processModal.basicInfo.city')} value={connection.city || t('common.unknown')} />
                <DetailRow label={t('network.processModal.basicInfo.isp')} value={connection.isp || t('common.unknown')} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.endpoints.title')}</h4>
              <div className="space-y-3">
                <DetailRow label={t('network.processModal.endpoints.localAddress')} value={`${connection.localAddress}:${connection.localPort}`} copyable />
                <DetailRow label={t('network.processModal.endpoints.remoteAddress')} value={`${connection.remoteAddress}:${connection.remotePort}`} copyable />
                <DetailRow label={t('network.processModal.endpoints.service')} value={getPortService(connection.remotePort, language, t)} />
                <DetailRow label={t('network.processModal.endpoints.remotePortStatus')} value={isSuspiciousPort(connection.remotePort) ? <Badge variant="danger" size="sm">{t('network.processModal.endpoints.suspiciousPort')}</Badge> : <Badge variant="success" size="sm">{t('network.processModal.endpoints.knownService')}</Badge>} />
                <DetailRow label={t('network.processModal.endpoints.bytesSent')} value={formatBytes(connection.bytesSent)} />
                <DetailRow label={t('network.processModal.endpoints.bytesReceived')} value={formatBytes(connection.bytesReceived)} />
                <DetailRow label={t('network.processModal.endpoints.packetsSent')} value={connection.packetsSent.toLocaleString()} />
                <DetailRow label={t('network.processModal.endpoints.packetsReceived')} value={connection.packetsReceived.toLocaleString()} />
                <DetailRow label={t('network.processModal.endpoints.uploadRate')} value={formatSpeed(upRate)} />
                <DetailRow label={t('network.processModal.endpoints.downloadRate')} value={formatSpeed(downRate)} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.timestamps.titleTags')}</h4>
              <div className="space-y-3">
                <DetailRow label={t('network.processModal.timestamps.connectionStarted')} value={format(connection.startTime, 'PPpp', { locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.lastActivity')} value={formatDistanceToNow(connection.lastActivity, { addSuffix: true, locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.duration')} value={formatDistanceToNow(connection.startTime, { addSuffix: true, locale: dateLocale })} />
                <DetailRow label={t('network.processModal.timestamps.tags')} value={(connection.tags ?? []).length > 0 ? (connection.tags ?? []).map(tag => <Badge key={tag} variant="info" size="sm">{tag}</Badge>) : t('network.processModal.timestamps.none')} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.actions.title')}</h4>
              <div className="flex flex-col gap-2">
                <Button variant="danger" fullWidth leftIcon={<Ban className="w-4 h-4" />} onClick={() => onBlock(connection)}>{t('network.processModal.actions.block')}</Button>
                <Button variant="primary" fullWidth leftIcon={<Unlock className="w-4 h-4" />} onClick={() => onAllow(connection)}>{t('network.processModal.actions.allow')}</Button>
                <Button variant="secondary" fullWidth leftIcon={<AlertTriangle className="w-4 h-4" />} onClick={() => onQuarantine(connection)}>{t('network.processModal.actions.quarantine')}</Button>
                <Button variant="outline" fullWidth leftIcon={<ExternalLink className="w-4 h-4" />} onClick={() => copyToClipboard(connection.processPath)}>{t('network.processModal.actions.copyPath')}</Button>
                <Button variant="outline" fullWidth leftIcon={<Folder className="w-4 h-4" />} onClick={() => window.electronAPI?.openPath?.(connection.processPath)}>{t('network.processModal.actions.openLocation')}</Button>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-6">
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.activityTable.allForProcess', { count: connections.length })}</h4>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {connections.map((conn, index) => (
                  <ConnectionCard
                    key={conn.id}
                    connection={conn}
                    compact
                    onClick={() => {}}
                  />
                ))}
              </div>
            </Card>
            <BandwidthChart connections={connections} timeRange="5m" />
          </div>
        )}

        {activeTab === 'dns' && (
          <Card variant="glass">
            <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.dnsResolutions.title')}</h4>
            {Object.keys(dnsResolutions).length > 0 ? (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {Object.entries(dnsResolutions).map(([domain, count], index) => (
                  <motion.div
                    key={domain}
                    className="flex items-center justify-between p-3 glass rounded-xl"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-shield-blue-500/20 flex items-center justify-center">
                        <GlobeIcon className="w-4 h-4 text-shield-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-sm text-white truncate">{domain}</div>
                        <div className="text-xs text-gray-400">{t('network.charts.dns.queryCount', { count })}</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(domain)} aria-label={t('network.processModal.dnsResolutions.copyDomain')}>
                      <Copy className="w-4 h-4" />
                    </Button>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <GlobeIcon className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p>{t('network.processModal.dnsResolutions.empty')}</p>
              </div>
            )}
          </Card>
        )}

        {activeTab === 'firewall' && (
          <Card variant="glass">
            <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.firewallRules.titleWithCount', { count: firewallRules.length })}</h4>
            {firewallRules.length > 0 ? (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {firewallRules.map((rule, index) => (
                  <motion.div
                    key={rule.id}
                    className="p-3 glass rounded-xl"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', rule.action === 'block' ? 'bg-shield-red-500/20' : rule.action === 'allow' ? 'bg-shield-green-500/20' : 'bg-shield-amber-500/20')}>
                          {rule.action === 'block' ? <Ban className="w-4 h-4 text-shield-red-400" /> : rule.action === 'allow' ? <Unlock className="w-4 h-4 text-shield-green-400" /> : <AlertTriangle className="w-4 h-4 text-shield-amber-400" />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">{rule.name}</div>
                          <div className="text-xs text-gray-400 flex items-center gap-1">
                            <Badge variant="neutral" size="sm">{rule.protocol}</Badge>
                            <Badge variant={rule.direction === 'inbound' ? 'success' : rule.direction === 'outbound' ? 'info' : 'warning'} size="sm">{t('network.connectionTable.direction.' + rule.direction)}</Badge>
                            <Badge variant={rule.action === 'block' ? 'danger' : rule.action === 'allow' ? 'success' : 'warning'} size="sm">{t('firewall.filters.actionOptions.' + rule.action)}</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        <div>{t('network.processModal.firewallRules.hits', { count: rule.hitCount })}</div>
                        <div>{formatDistanceToNow(rule.createdAt, { addSuffix: true, locale: dateLocale })}</div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p>{t('network.processModal.firewallRules.empty')}</p>
                <Button variant="primary" className="mt-3" leftIcon={<Plus className="w-4 h-4" />} onClick={() => onBlock(connection)}>{t('network.processModal.firewallRules.createBlockRule')}</Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </Drawer>
  )
}

function DetailRow({ label, value, copyable = false }: { label: string; value: React.ReactNode; copyable?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between py-2 border-b border-border-dark/50 last:border-0">
      <span className="text-sm text-gray-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-white truncate max-w-[300px]">{value}</span>
        {copyable && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(String(value))} aria-label={t('common.copy')}>
            <Copy className="w-3 h-3" />
          </Button>
        )}
      </div>
    </div>
  )
}

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  onExport: () => void
  format: 'csv' | 'json'
  setFormat: (format: 'csv' | 'json') => void
  recordCount: number
}

function ExportModal({ isOpen, onClose, onExport, format, setFormat, recordCount }: ExportModalProps) {
  const { t } = useTranslation()
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('network.exportModal.title')}
      description={t('network.exportModal.description', { count: recordCount })}
      size="sm"
    >
      <div className="space-y-4">
        <div>
          <label className="label">{t('network.exportModal.formatLabel')}</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setFormat('csv')}
              className={clsx('p-4 rounded-xl border-2 text-center transition-all', format === 'csv' ? 'border-shield-blue-500 bg-shield-blue-500/10' : 'border-border-dark hover:border-border-light')}
            >
              <FileText className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <div className="font-medium text-white">CSV</div>
              <div className="text-xs text-gray-500">{t('network.exportModal.csvDescription')}</div>
            </button>
            <button
              onClick={() => setFormat('json')}
              className={clsx('p-4 rounded-xl border-2 text-center transition-all', format === 'json' ? 'border-shield-blue-500 bg-shield-blue-500/10' : 'border-border-dark hover:border-border-light')}
            >
              <Save className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <div className="font-medium text-white">JSON</div>
              <div className="text-xs text-gray-500">{t('network.exportModal.jsonDescription')}</div>
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border-dark/50">
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" onClick={onExport} leftIcon={<Save className="w-4 h-4" />}>{t('network.exportModal.export')}</Button>
        </div>
      </div>
    </Modal>
  )
}

interface ShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  const { t } = useTranslation()
  const shortcuts = [
    { keys: ['Ctrl', 'F'], description: t('network.shortcutsModal.focusSearch') },
    { keys: ['Ctrl', 'E'], description: t('network.shortcutsModal.exportData') },
    { keys: ['Ctrl', 'K'], description: t('network.shortcutsModal.showShortcuts') },
    { keys: ['Escape'], description: t('network.shortcutsModal.closeModalDrawer') },
    { keys: ['↑', '↓'], description: t('network.shortcutsModal.navigateRows') },
    { keys: ['Enter'], description: t('network.shortcutsModal.viewDetails') },
    { keys: ['R'], description: t('network.shortcutsModal.refreshConnections') },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('network.shortcutsModal.title')}
      size="md"
    >
      <div className="space-y-3">
        {shortcuts.map((shortcut, index) => (
          <motion.div
            key={index}
            className="flex items-center justify-between p-3 glass rounded-xl"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
          >
            <span className="text-gray-300">{shortcut.description}</span>
            <div className="flex items-center gap-1">
              {shortcut.keys.map((key, i) => (
                <span key={i} className={clsx(
                  'px-2 py-1 rounded bg-background-darker border border-border-dark font-mono text-xs text-white',
                  key.length > 1 && 'min-w-[60px] text-center'
                )}>
                  {key}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </Modal>
  )
}