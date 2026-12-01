import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Search, Filter, ChevronUp, ChevronDown, ChevronsUpDown,
  Download, Upload, ExternalLink, Wifi, Shield, AlertTriangle,
  MapPin, Server, Cpu, MoreHorizontal, Globe, BarChart3,
  TrendingUp, TrendingDown, Activity, RotateCcw, Settings,
  X, Minus, Plus, Eye, EyeOff, Copy, FileText, Save,
  Clock, Info, Ban, Unlock, Share2, Keyboard,
  Zap, Target, Crosshair, Layers, Network as NetworkIcon,
  Folder,
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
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
import { BandwidthChart, ProtocolDistribution, TopProcesses, GeoMap, PortScanner, DNSResolver } from '@/components/network/Charts'
import { ConnectionCard } from '@/components/network/ConnectionCard'
import { useNetworkData, useConnectionFilters } from '@/hooks'
import { useConnections, useFirewallRules, useApp } from '@/context/AppContext'
import { useTheme } from '@/hooks'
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

function getPortService(port: number): string {
  return COMMON_PORTS[port] || 'Unknown'
}

function isSuspiciousPort(port: number): boolean {
  return SUSPICIOUS_PORTS.includes(port)
}

export default function Network() {
  const { t } = useTranslation()
  const { connections, setSelectedConnection } = useConnections()
  const { rules: firewallRules } = useFirewallRules()
  const { state, dispatch, fetchData } = useApp()
  const { theme } = useTheme()
  const { getBandwidthHistory, getTopProcesses } = useNetworkData({ autoRefresh: true, refreshInterval: 5000 })
  const { filters, setFilters, applyFilters } = useConnectionFilters()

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

  const [search, setSearch] = useState('')
  const [protocolFilter, setProtocolFilter] = useState<string[]>([])
  const [stateFilter, setStateFilter] = useState<string[]>([])
  const [directionFilter, setDirectionFilter] = useState<string[]>([])
  const [threatFilter, setThreatFilter] = useState<string[]>([])
  const [showOnlySuspicious, setShowOnlySuspicious] = useState(false)
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'lastActivity', direction: 'desc' })
  const [selectedConnections, setSelectedConnections] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'connections' | 'bandwidth' | 'processes' | 'ports' | 'geo' | 'dns'>('connections')
  const [timeRange, setTimeRange] = useState<'1m' | '5m' | '15m' | '1h' | '6h' | '24h'>('5m')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(5000)
  const [detailConnection, setDetailConnection] = useState<NetworkConnection | null>(null)
  const [detailMode, setDetailMode] = useState<'modal' | 'drawer'>('drawer')
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv')
  const [showExportModal, setShowExportModal] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [keyboardNavigation, setKeyboardNavigation] = useState(false)
  const [focusedRowIndex, setFocusedRowIndex] = useState(-1)

  const filteredConnections = useMemo(() => {
    let result = [...connections]

    if (search) {
      const lowerSearch = search.toLowerCase()
      result = result.filter(c =>
        c.processName.toLowerCase().includes(lowerSearch) ||
        c.processPath.toLowerCase().includes(lowerSearch) ||
        c.localAddress.includes(lowerSearch) ||
        c.remoteAddress.includes(lowerSearch) ||
        c.remoteAddress.includes(lowerSearch)
      )
    }

    if (protocolFilter.length) result = result.filter(c => protocolFilter.includes(c.protocol))
    if (stateFilter.length) result = result.filter(c => stateFilter.includes(c.state))
    if (directionFilter.length) result = result.filter(c => directionFilter.includes(c.direction))
    if (threatFilter.length) result = result.filter(c => threatFilter.includes(c.threatLevel))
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

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleBlockConnection = useCallback((connection: NetworkConnection) => {
    const rule: FirewallRule = {
      id: crypto.randomUUID(),
      name: `Block ${connection.processName} -> ${connection.remoteAddress}:${connection.remotePort}`,
      description: `Auto-blocked from Network Monitor`,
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
  }, [dispatch])

  const handleAllowConnection = useCallback((connection: NetworkConnection) => {
    const rule: FirewallRule = {
      id: crypto.randomUUID(),
      name: `Allow ${connection.processName} -> ${connection.remoteAddress}:${connection.remotePort}`,
      description: `Auto-allowed from Network Monitor`,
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
  }, [dispatch])

  const handleQuarantineProcess = useCallback((connection: NetworkConnection) => {
    dispatch({ type: 'ADD_ALERT', payload: {
      id: crypto.randomUUID(),
      type: 'quarantine',
      severity: 'critical',
      title: 'Process Quarantine Requested',
      message: `Quarantine requested for ${connection.processName} (PID: ${connection.pid})`,
      source: 'Network Monitor',
      timestamp: new Date(),
      acknowledged: false,
      dismissed: false,
      metadata: { processName: connection.processName, pid: connection.pid, processPath: connection.processPath },
      actions: [{ label: 'Confirm Quarantine', action: 'quarantine', variant: 'danger' }],
    }})
  }, [dispatch])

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
  const countries = useMemo(() => [...new Set(connections.map(c => c.country).filter(Boolean))].sort(), [connections])

  const totalUpload = useMemo(() => connections.reduce((sum, c) => sum + c.bytesSent, 0), [connections])
  const totalDownload = useMemo(() => connections.reduce((sum, c) => sum + c.bytesReceived, 0), [connections])
  const activeConnections = useMemo(() => connections.filter(c => c.state === 'ESTABLISHED').length, [connections])
  const suspiciousCount = useMemo(() => connections.filter(c => c.threatLevel !== 'safe').length, [connections])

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

  const getProcessFirewallRules = (processPath: string) => {
    return firewallRules.filter(r => r.processPath === processPath)
  }

  const getDNSResolutions = (connections: NetworkConnection[]) => {
    return connections
      .filter(c => c.remotePort === 53)
      .reduce((acc, conn) => {
        const domain = conn.remoteAddress
        acc[domain] = (acc[domain] || 0) + 1
        return acc
      }, {} as Record<string, number>)
  }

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
        port: parseInt(port),
        count,
        service: getPortService(parseInt(port)),
        suspicious: isSuspiciousPort(parseInt(port)),
      }))
  }, [connections])

  const topCountries = useMemo(() => {
    const countryCounts = connections.reduce((acc, conn) => {
      if (conn.country) {
        acc[conn.country] = (acc[conn.country] || 0) + 1
      }
      return acc
    }, {} as Record<string, number>)

    return Object.entries(countryCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
  }, [connections])

  if (state.isLoading && connections.length === 0) {
    return <PageLoader variant="table" title="Network Monitor" subtitle="Loading live connections…" />
  }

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
                Network Monitor
                <Badge variant="info" size="sm" pulse>{connections.length} live</Badge>
              </h2>
              <p className="text-gray-400">{filteredConnections.length} filtered &bull; {activeConnections} established &bull; {suspiciousCount} suspicious</p>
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
            <Tooltip title="Raccourcis clavier" description="Ouvre le panneau des raccourcis clavier disponibles (Recherche Ctrl+F, Export Ctrl+E, navigation aux flèches)." shortcut="Ctrl+K" position="top">
              <Button variant="ghost" size="icon" onClick={() => setShowShortcuts(true)} aria-label="Keyboard shortcuts">
                <Keyboard className="w-5 h-5" />
              </Button>
            </Tooltip>
            <Tooltip title="Exporter les données" description="Télécharge la liste filtrée des connexions au format CSV ou JSON." shortcut="Ctrl+E" position="top">
              <Button variant="ghost" size="icon" onClick={() => setShowExportModal(true)} aria-label="Export data">
                <Save className="w-5 h-5" />
              </Button>
            </Tooltip>
            <Tooltip title="Actualiser" description="Recharge immédiatement la liste des connexions actives et les statistiques réseau en direct." position="top">
              <Button variant="outline" size="sm" onClick={() => fetchData()} aria-label="Refresh">
                <RotateCcw className="w-4 h-4 mr-1" /> Refresh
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
          { label: 'Connections', value: 'connections', icon: <Activity className="w-4 h-4" /> },
          { label: 'Bandwidth', value: 'bandwidth', icon: <TrendingUp className="w-4 h-4" /> },
          { label: 'Processes', value: 'processes', icon: <Cpu className="w-4 h-4" /> },
          { label: 'Ports', value: 'ports', icon: <Target className="w-4 h-4" /> },
          { label: 'Geography', value: 'geo', icon: <Globe className="w-4 h-4" /> },
          { label: 'DNS', value: 'dns', icon: <Crosshair className="w-4 h-4" /> },
        ]}
        activeTab={activeTab}
        onChange={(value: string) => setActiveTab(value as any)}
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
              loading={state.isLoading}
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
                <h3 className="text-lg font-semibold text-white mb-4">Process Connection Details</h3>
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
                          <div className="font-mono text-shield-blue-400">{process.connections} connections</div>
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
              <h3 className="text-lg font-semibold text-white mb-4">Detailed Port Analysis</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-dark">
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Port</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Service</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Connections</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Status</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Processes</th>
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
                            {item.service}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-white">{item.count}</td>
                        <td className="px-4 py-3">
                          {item.suspicious ? (
                            <Badge variant="danger" size="sm" dot>Suspicious</Badge>
                          ) : (
                            <Badge variant="success" size="sm" dot>Known</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-300">
                          {connections.filter(c => c.remotePort === item.port).map(c => c.processName).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', ')}
                          {connections.filter(c => c.remotePort === item.port).map(c => c.processName).filter((v, i, a) => a.indexOf(v) === i).length > 3 && '...'}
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
            <GeoMap connections={connections} />
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">Top Countries</h3>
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
                          <div className="font-medium text-white">{country}</div>
                          <div className="text-xs text-gray-400">{count} connections</div>
                        </div>
                      </div>
                      <Badge variant="info" size="sm">{count}</Badge>
                    </motion.div>
                  ))}
                </div>
              </Card>
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">Connection Map Visualization</h3>
                <div className="relative h-[300px] bg-gradient-to-br from-background-card to-background-darker rounded-xl flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <Globe className="w-20 h-20 mx-auto mb-4 opacity-20" />
                    <p>Interactive World Map</p>
                    <p className="text-sm mt-2">Click countries for connection details</p>
                    <div className="mt-4 flex justify-center gap-2">
                      {topCountries.slice(0, 5).map(([country]) => (
                        <Button key={country} variant="ghost" size="sm" className="text-xs">
                          {country}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
              <Card variant="glass">
                <h3 className="text-lg font-semibold text-white mb-4">Threat Intelligence</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Malicious IPs Blocked', value: connections.filter(c => c.threatLevel === 'malicious').length, color: 'text-shield-red-400' },
                    { label: 'Suspicious Connections', value: connections.filter(c => c.threatLevel === 'suspicious').length, color: 'text-shield-amber-400' },
                    { label: 'Unknown Threat Level', value: connections.filter(c => c.threatLevel === 'unknown').length, color: 'text-shield-blue-400' },
                    { label: 'Safe Connections', value: connections.filter(c => c.threatLevel === 'safe').length, color: 'text-shield-green-400' },
                    { label: 'Unique Countries', value: topCountries.length, color: 'text-shield-purple-400' },
                    { label: 'High-Risk Ports', value: portAnalysis.filter(p => p.suspicious).length, color: 'text-shield-red-400' },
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
            <DNSResolver connections={connections} />
            <Card variant="glass" className="mt-6">
              <h3 className="text-lg font-semibold text-white mb-4">DNS Query Analysis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-3">Recent DNS Queries (Port 53)</h4>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {connections.filter(c => c.remotePort === 53).slice(0, 20).map((conn, index) => (
                      <motion.div
                        key={`${conn.id}-${index}`}
                        className="flex items-center justify-between p-3 glass rounded-xl"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-shield-blue-500/20 flex items-center justify-center">
                            <Globe className="w-4 h-4 text-shield-blue-400" />
                          </div>
                          <div>
                            <div className="font-mono text-sm text-white truncate max-w-[300px]">{conn.remoteAddress}</div>
                            <div className="text-xs text-gray-400">{conn.processName} (PID: {conn.pid})</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="info" size="sm">DNS</Badge>
                          <Button variant="ghost" size="icon" onClick={() => copyToClipboard(conn.remoteAddress)} aria-label="Copy IP">
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-3">DNS Statistics</h4>
                  <div className="space-y-3">
                    <StatRow label="Total DNS Queries" value={connections.filter(c => c.remotePort === 53).length} />
                    <StatRow label="Unique Domains" value={new Set(connections.filter(c => c.remotePort === 53).map(c => c.remoteAddress)).size} />
                    <StatRow label="DNS Servers Used" value={new Set(connections.filter(c => c.remotePort === 53).map(c => c.remoteAddress)).size} />
                    <StatRow label="Processes Making DNS" value={new Set(connections.filter(c => c.remotePort === 53).map(c => c.processName)).size} />
                  </div>
                </div>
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

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between p-3 glass rounded-xl">
      <span className="text-gray-300">{label}</span>
      <span className="font-mono text-xl font-bold text-shield-blue-400">{value}</span>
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
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'activity' | 'dns' | 'firewall'>('info')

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
            { label: t('network.processModal.tabs.dns'), value: 'dns', icon: <Globe className="w-4 h-4" /> },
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
                <DetailRow label="Process Name" value={connection.processName} copyable />
                <DetailRow label="Process Path" value={connection.processPath} copyable />
                <DetailRow label="PID" value={connection.pid} copyable />
                <DetailRow label="Protocol" value={connection.protocol} />
                <DetailRow label="State" value={<StatusBadge status={connection.state === 'ESTABLISHED' ? 'online' : connection.state === 'CLOSED' ? 'offline' : 'connecting'} label={connection.state} />} />
                <DetailRow label="Direction" value={<Badge variant={connection.direction === 'inbound' ? 'success' : 'info'} size="sm">{connection.direction === 'inbound' ? 'Inbound' : 'Outbound'}</Badge>} />
                <DetailRow label="Threat Level" value={<Badge variant={connection.threatLevel === 'safe' ? 'success' : connection.threatLevel === 'suspicious' ? 'warning' : connection.threatLevel === 'malicious' ? 'danger' : 'neutral'} size="sm">{connection.threatLevel}</Badge>} />
                <DetailRow label="Country" value={connection.country || 'Unknown'} />
                <DetailRow label="City" value={connection.city || 'Unknown'} />
                <DetailRow label="ISP" value={connection.isp || 'Unknown'} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.endpoints.title')}</h4>
              <div className="space-y-4">
                <DetailRow label="Local Address" value={`${connection.localAddress}:${connection.localPort}`} copyable />
                <DetailRow label="Remote Address" value={`${connection.remoteAddress}:${connection.remotePort}`} copyable />
                <DetailRow label="Service" value={getPortService(connection.remotePort)} />
                <DetailRow label="Remote Port Status" value={isSuspiciousPort(connection.remotePort) ? <Badge variant="danger" size="sm">Suspicious Port</Badge> : <Badge variant="success" size="sm">Known Service</Badge>} />
                <DetailRow label="Bytes Sent" value={formatBytes(connection.bytesSent)} />
                <DetailRow label="Bytes Received" value={formatBytes(connection.bytesReceived)} />
                <DetailRow label="Packets Sent" value={connection.packetsSent.toLocaleString()} />
                <DetailRow label="Packets Received" value={connection.packetsReceived.toLocaleString()} />
                <DetailRow label="Upload Rate" value={formatSpeed(upRate)} />
                <DetailRow label="Download Rate" value={formatSpeed(downRate)} />
              </div>
            </Card>
            <Card variant="glass" className="md:col-span-2">
              <h4 className="text-sm font-medium text-gray-400 mb-4">Timestamps</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailRow label="Connection Started" value={format(connection.startTime, 'PPpp')} />
                <DetailRow label="Last Activity" value={formatDistanceToNow(connection.lastActivity, { addSuffix: true })} />
                <DetailRow label="Duration" value={formatDistanceToNow(connection.startTime, { addSuffix: true })} />
                <DetailRow label="Tags" value={(connection.tags ?? []).length > 0 ? (connection.tags ?? []).map(t => <Badge key={t} variant="info" size="sm">{t}</Badge>) : 'None'} />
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
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Protocol</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Local</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Remote</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">State</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Direction</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Traffic</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-400">Duration</th>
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
                        <td className="px-4 py-3"><StatusBadge status={conn.state === 'ESTABLISHED' ? 'online' : conn.state === 'CLOSED' ? 'offline' : 'connecting'} label={conn.state} /></td>
                        <td className="px-4 py-3"><Badge variant={conn.direction === 'inbound' ? 'success' : 'info'} size="sm">{conn.direction}</Badge></td>
                        <td className="px-4 py-3 text-xs">
                          <div className="text-shield-green-400">↑ {formatBytes(conn.bytesSent)}</div>
                          <div className="text-shield-blue-400">↓ {formatBytes(conn.bytesReceived)}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400">{formatDistanceToNow(conn.startTime, { addSuffix: true })}</td>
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
                        <Globe className="w-4 h-4 text-shield-blue-400" />
                      </div>
                      <div>
                        <div className="font-mono text-sm text-white truncate max-w-[300px]">{domain}</div>
                        <div className="text-xs text-gray-400">{count} queries</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="info" size="sm">{count}</Badge>
                      <Button variant="ghost" size="icon" onClick={() => copyToClipboard(domain)} aria-label="Copy domain">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Globe className="w-12 h-12 mx-auto mb-4 opacity-20" />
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
                          <Badge variant={rule.direction === 'inbound' ? 'success' : rule.direction === 'outbound' ? 'info' : 'warning'} size="sm">{rule.direction}</Badge>
                          <Badge variant={rule.action === 'block' ? 'danger' : rule.action === 'allow' ? 'success' : 'warning'} size="sm">{rule.action}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-400">Hits: {rule.hitCount}</div>
                      <div className="text-xs text-gray-500">{formatDistanceToNow(rule.createdAt, { addSuffix: true })}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Shield className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No firewall rules for this process</p>
                <Button variant="primary" className="mt-4" leftIcon={<Plus className="w-4 h-4" />} onClick={() => onBlock(connection)}>Create Block Rule</Button>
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
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'activity' | 'dns' | 'firewall'>('info')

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
            { label: t('network.processModal.tabs.dns'), value: 'dns', icon: <Globe className="w-4 h-4" /> },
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
                <DetailRow label="Process Name" value={connection.processName} copyable />
                <DetailRow label="Process Path" value={connection.processPath} copyable />
                <DetailRow label="PID" value={connection.pid} copyable />
                <DetailRow label="Protocol" value={connection.protocol} />
                <DetailRow label="State" value={<StatusBadge status={connection.state === 'ESTABLISHED' ? 'online' : connection.state === 'CLOSED' ? 'offline' : 'connecting'} label={connection.state} />} />
                <DetailRow label="Direction" value={<Badge variant={connection.direction === 'inbound' ? 'success' : 'info'} size="sm">{connection.direction === 'inbound' ? 'Inbound' : 'Outbound'}</Badge>} />
                <DetailRow label="Threat Level" value={<Badge variant={connection.threatLevel === 'safe' ? 'success' : connection.threatLevel === 'suspicious' ? 'warning' : connection.threatLevel === 'malicious' ? 'danger' : 'neutral'} size="sm">{connection.threatLevel}</Badge>} />
                <DetailRow label="Country" value={connection.country || 'Unknown'} />
                <DetailRow label="City" value={connection.city || 'Unknown'} />
                <DetailRow label="ISP" value={connection.isp || 'Unknown'} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">{t('network.processModal.endpoints.title')}</h4>
              <div className="space-y-3">
                <DetailRow label="Local Address" value={`${connection.localAddress}:${connection.localPort}`} copyable />
                <DetailRow label="Remote Address" value={`${connection.remoteAddress}:${connection.remotePort}`} copyable />
                <DetailRow label="Service" value={getPortService(connection.remotePort)} />
                <DetailRow label="Remote Port Status" value={isSuspiciousPort(connection.remotePort) ? <Badge variant="danger" size="sm">Suspicious Port</Badge> : <Badge variant="success" size="sm">Known Service</Badge>} />
                <DetailRow label="Bytes Sent" value={formatBytes(connection.bytesSent)} />
                <DetailRow label="Bytes Received" value={formatBytes(connection.bytesReceived)} />
                <DetailRow label="Packets Sent" value={connection.packetsSent.toLocaleString()} />
                <DetailRow label="Packets Received" value={connection.packetsReceived.toLocaleString()} />
                <DetailRow label="Upload Rate" value={formatSpeed(upRate)} />
                <DetailRow label="Download Rate" value={formatSpeed(downRate)} />
              </div>
            </Card>
            <Card variant="glass">
              <h4 className="text-sm font-medium text-gray-400 mb-4">Timestamps & Tags</h4>
              <div className="space-y-3">
                <DetailRow label="Connection Started" value={format(connection.startTime, 'PPpp')} />
                <DetailRow label="Last Activity" value={formatDistanceToNow(connection.lastActivity, { addSuffix: true })} />
                <DetailRow label="Duration" value={formatDistanceToNow(connection.startTime, { addSuffix: true })} />
                <DetailRow label="Tags" value={(connection.tags ?? []).length > 0 ? (connection.tags ?? []).map(t => <Badge key={t} variant="info" size="sm">{t}</Badge>) : 'None'} />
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
              <h4 className="text-sm font-medium text-gray-400 mb-4">All Connections for This Process ({connections.length})</h4>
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
            <h4 className="text-sm font-medium text-gray-400 mb-4">DNS Resolutions</h4>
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
                        <Globe className="w-4 h-4 text-shield-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-sm text-white truncate">{domain}</div>
                        <div className="text-xs text-gray-400">{count} queries</div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(domain)} aria-label="Copy domain">
                      <Copy className="w-4 h-4" />
                    </Button>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Globe className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p>No DNS queries captured</p>
              </div>
            )}
          </Card>
        )}

        {activeTab === 'firewall' && (
          <Card variant="glass">
            <h4 className="text-sm font-medium text-gray-400 mb-4">Firewall Rules ({firewallRules.length})</h4>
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
                            <Badge variant={rule.direction === 'inbound' ? 'success' : rule.direction === 'outbound' ? 'info' : 'warning'} size="sm">{rule.direction}</Badge>
                            <Badge variant={rule.action === 'block' ? 'danger' : rule.action === 'allow' ? 'success' : 'warning'} size="sm">{rule.action}</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        <div>Hits: {rule.hitCount}</div>
                        <div>{formatDistanceToNow(rule.createdAt, { addSuffix: true })}</div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p>No firewall rules for this process</p>
                <Button variant="primary" className="mt-3" leftIcon={<Plus className="w-4 h-4" />} onClick={() => onBlock(connection)}>Create Block Rule</Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </Drawer>
  )
}

function DetailRow({ label, value, copyable = false }: { label: string; value: React.ReactNode; copyable?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border-dark/50 last:border-0">
      <span className="text-sm text-gray-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-white truncate max-w-[300px]">{value}</span>
        {copyable && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(String(value))} aria-label="Copy">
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
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Connections"
      description={`Export ${recordCount} filtered connections`}
      size="sm"
    >
      <div className="space-y-4">
        <div>
          <label className="label">Format</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setFormat('csv')}
              className={clsx('p-4 rounded-xl border-2 text-center transition-all', format === 'csv' ? 'border-shield-blue-500 bg-shield-blue-500/10' : 'border-border-dark hover:border-border-light')}
            >
              <FileText className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <div className="font-medium text-white">CSV</div>
              <div className="text-xs text-gray-500">Spreadsheet compatible</div>
            </button>
            <button
              onClick={() => setFormat('json')}
              className={clsx('p-4 rounded-xl border-2 text-center transition-all', format === 'json' ? 'border-shield-blue-500 bg-shield-blue-500/10' : 'border-border-dark hover:border-border-light')}
            >
              <Save className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <div className="font-medium text-white">JSON</div>
              <div className="text-xs text-gray-500">Structured data</div>
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border-dark/50">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={onExport} leftIcon={<Save className="w-4 h-4" />}>Export</Button>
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
  const shortcuts = [
    { keys: ['Ctrl', 'F'], description: 'Focus search' },
    { keys: ['Ctrl', 'E'], description: 'Export data' },
    { keys: ['Ctrl', 'K'], description: 'Show shortcuts' },
    { keys: ['Escape'], description: 'Close modal/drawer' },
    { keys: ['↑', '↓'], description: 'Navigate rows (with K)' },
    { keys: ['Enter'], description: 'View details (with K)' },
    { keys: ['R'], description: 'Refresh connections' },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard Shortcuts"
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

