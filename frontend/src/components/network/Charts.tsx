import { motion } from 'framer-motion'
import { useTranslation } from '@/hooks/useTranslation'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { BarChart3, TrendingUp, TrendingDown, Activity, RotateCcw, HelpCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ChartContainer, RealTimeChart, AreaChartComponent } from '@/components/ui/Charts'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { Tabs } from '@/components/ui/Sidebar'
import { Tooltip } from '@/components/ui/Tooltip'
import { useNetworkData } from '@/hooks'
import i18n from '@/i18n'
import type { NetworkConnection } from '@/types'

interface BandwidthChartProps {
  connections: NetworkConnection[]
  timeRange?: '1m' | '5m' | '15m' | '1h' | '6h' | '24h'
  className?: string
}

export function BandwidthChart({ connections, timeRange = '5m', className }: BandwidthChartProps) {
  const { getBandwidthHistory } = useNetworkData()
  const { t } = useTranslation()
  const { i18n } = useTranslation()
  const history = getBandwidthHistory(getTimeRangeMs(timeRange))

  const chartData = history.map((point, index) => ({
    time: formatTime(point.time),
    timestamp: point.time,
    upload: point.up,
    download: point.down,
    total: point.up + point.down,
  }))

  const currentUpload = chartData[chartData.length - 1]?.upload || 0
  const currentDownload = chartData[chartData.length - 1]?.download || 0
  const peakUpload = Math.max(...chartData.map(d => d.upload))
  const peakDownload = Math.max(...chartData.map(d => d.download))
  const avgUpload = chartData.reduce((sum, d) => sum + d.upload, 0) / chartData.length
  const avgDownload = chartData.reduce((sum, d) => sum + d.download, 0) / chartData.length

  return (
    <ChartContainer
      title={t('network.charts.bandwidth.title')}
      subtitle={t('network.charts.bandwidth.subtitle')}
      height={350}
      className={className}
      action={
        <div className="flex items-center gap-2">
          <Select
            placeholder={t('network.charts.bandwidth.timeRange')}
            options={[
              { value: '1m', label: t('network.charts.bandwidth.range.1m') },
              { value: '5m', label: t('network.charts.bandwidth.range.5m') },
              { value: '15m', label: t('network.charts.bandwidth.range.15m') },
              { value: '1h', label: t('network.charts.bandwidth.range.1h') },
              { value: '6h', label: t('network.charts.bandwidth.range.6h') },
              { value: '24h', label: t('network.charts.bandwidth.range.24h') },
            ]}
            value={timeRange}
            onChange={(e) => window.location.reload()} // In real app, use state
            className="w-36"
          />
          <Tooltip title="Historique bande passante" description="Affiche l'évolution du trafic montant (envoi) et descendant (réception) sur la plage de temps sélectionnée. Utilisez le sélecteur pour changer la plage." position="top">
            <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
          </Tooltip>
        </div>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatItem
          label={t('network.charts.bandwidth.currentUpload')}
          value={formatSpeed(currentUpload)}
          icon={<TrendingUp className="w-5 h-5 text-shield-green-400" />}
        />
        <StatItem
          label={t('network.charts.bandwidth.currentDownload')}
          value={formatSpeed(currentDownload)}
          icon={<TrendingDown className="w-5 h-5 text-shield-blue-400" />}
        />
        <StatItem
          label={t('network.charts.bandwidth.peakUpload')}
          value={formatSpeed(peakUpload)}
          icon={<Activity className="w-5 h-5 text-shield-green-400" />}
        />
        <StatItem
          label={t('network.charts.bandwidth.peakDownload')}
          value={formatSpeed(peakDownload)}
          icon={<Activity className="w-5 h-5 text-shield-blue-400" />}
        />
      </div>

      <AreaChartComponent
        data={chartData}
        xKey="time"
        areas={[
          { key: 'download', label: t('common.download'), color: '#3b82f6', opacity: 0.4 },
          { key: 'upload', label: t('common.upload'), color: '#22c55e', opacity: 0.4 },
        ]}
        height={250}
        stacked={false}
        animated={true}
      />

      <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
        <span>{t('network.charts.bandwidth.average', { sent: formatSpeed(avgUpload), received: formatSpeed(avgDownload) })}</span>
        <span>{t('network.charts.bandwidth.updated', { time: new Date().toLocaleTimeString(i18n.language) })}</span>
      </div>
    </ChartContainer>
  )
}

function StatItem({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <motion.div
      className="glass rounded-xl p-3"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">{label}</span>
        {icon}
      </div>
      <div className="mt-1 font-mono text-lg font-semibold text-white">{value}</div>
    </motion.div>
  )
}

interface ProtocolDistributionProps {
  connections: NetworkConnection[]
  className?: string
}

export function ProtocolDistribution({ connections, className }: ProtocolDistributionProps) {
  const { t } = useTranslation()
  const protocolCounts = connections.reduce((acc, conn) => {
    acc[conn.protocol] = (acc[conn.protocol] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const protocolData = Object.entries(protocolCounts)
    .map(([name, value]) => ({
      name,
      value,
      color: getProtocolColor(name),
    }))
    .sort((a, b) => b.value - a.value)

  const total = connections.length

  return (
    <ChartContainer
      title={t('network.charts.protocol.title')}
      subtitle={t('network.charts.protocol.subtitle', { count: total })}
      height={350}
      className={className}
      action={
        <Tooltip title="Répartition des protocoles" description="Répartition en pourcentage des connexions par protocole (TCP, UDP, TCP6, UDP6). Chaque part représente le volume de connexions pour ce protocole." position="top">
          <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
        </Tooltip>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {protocolData.slice(0, 4).map((proto, index) => (
          <motion.div
            key={proto.name}
            className="glass rounded-xl p-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">{proto.name}</span>
              <span className="font-mono text-lg font-semibold text-white">{proto.value}</span>
            </div>
            <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: proto.color, width: '0%' }}
                initial={{ width: '0%' }}
                animate={{ width: `${(proto.value / total) * 100}%` }}
                transition={{ duration: 800, delay: index * 0.1, ease: 'easeOut' }}
              />
            </div>
            <div className="mt-1 text-xs text-gray-500">{((proto.value / total) * 100).toFixed(1)}%</div>
          </motion.div>
        ))}
      </div>

      <PieChartComponent
        data={protocolData}
        height={250}
        innerRadius={60}
        outerRadius={100}
        animated={true}
        showLabels={false}
        showLegend={false}
      />

      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {protocolData.map((proto) => (
          <span key={proto.name} className="flex items-center gap-1 text-xs text-gray-400">
            <span className="w-3 h-3 rounded" style={{ backgroundColor: proto.color }} />
            {proto.name}
          </span>
        ))}
      </div>
    </ChartContainer>
  )
}

function getProtocolColor(protocol: string): string {
  switch (protocol) {
    case 'TCP': return '#3b82f6'
    case 'UDP': return '#22c55e'
    case 'TCP6': return '#f59e0b'
    case 'UDP6': return '#f59e0b'
    default: return '#8b5cf6'
  }
}

interface TopProcessesProps {
  connections: NetworkConnection[]
  limit?: number
  className?: string
}

export function TopProcesses({ connections, limit = 10, className }: TopProcessesProps) {
  const { getTopProcesses } = useNetworkData()
  const { t } = useTranslation()
  const processes = getTopProcesses(limit)

  return (
    <ChartContainer
      title={t('network.charts.topProcesses.title')}
      subtitle={t('network.charts.topProcesses.subtitle')}
      height={350}
      className={className}
      action={
        <Tooltip title="Processus les plus actifs" description="Liste des processus générant le plus de connexions et de trafic réseau. Cliquez sur une ligne pour afficher les détails de la connexion associée." position="top">
          <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
        </Tooltip>
      }
    >
      <BarChartComponent
        data={processes.map((p, i) => ({ ...p, index: i }))}
        xKey="name"
        bars={[
          { key: 'connections', label: t('common.connections'), color: '#3b82f6' },
          { key: 'bandwidthUp', label: `${t('common.upload')} (MB)`, color: '#22c55e' },
          { key: 'bandwidthDown', label: `${t('common.download')} (MB)`, color: '#f59e0b' },
        ]}
        height={280}
        horizontal={true}
        animated={true}
      />

      <div className="mt-4 space-y-2">
        {processes.slice(0, 5).map((process, index) => (
          <motion.div
            key={`${process.pid}-${process.name}`}
            className="flex items-center gap-3 p-3 glass rounded-xl"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-shield-blue-500 to-shield-blue-700 flex items-center justify-center text-white font-bold text-sm">
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-white truncate">{process.name}</div>
              <div className="text-xs text-gray-400 truncate">{process.path}</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-shield-blue-400">{t('network.charts.topProcesses.connectionCount', { count: process.connections })}</div>
              <div className="text-xs text-gray-400">{t('network.charts.topProcesses.traffic', { sent: formatBytes(process.bandwidthUp), received: formatBytes(process.bandwidthDown) })}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </ChartContainer>
  )
}

interface GeoMapProps {
  connections: NetworkConnection[]
  className?: string
}

export function GeoMap({ connections, className }: GeoMapProps) {
  const { t } = useTranslation()
  const countryCounts = connections.reduce((acc, conn) => {
    if (conn.country) {
      acc[conn.country] = (acc[conn.country] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)

  const topCountries = Object.entries(countryCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)

  return (
    <ChartContainer
      title={t('network.charts.geo.title')}
      subtitle={t('network.charts.geo.subtitle')}
      height={350}
      className={className}
      action={
        <Tooltip title="Carte géographique" description="Localisation des connexions actives par pays. Cliquez sur un pays pour afficher le détail de ses connexions et des menaces détectées." position="top">
          <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
        </Tooltip>
      }
    >
      <div className="relative h-[250px] bg-gradient-to-br from-background-card to-background-darker rounded-xl flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Globe className="w-16 h-16 mx-auto mb-4 opacity-20" />
          <p>{t('network.charts.geo.mapTitle')}</p>
          <p className="text-sm mt-2">{t('network.charts.geo.countries', { count: topCountries.length })}</p>
        </div>
        <div className="absolute bottom-4 left-4 right-4">
          <div className="glass rounded-xl p-3 max-h-40 overflow-y-auto">
            {topCountries.map(([country, count], index) => (
              <motion.div
                key={country}
                className="flex items-center justify-between py-1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <span className="text-sm text-white">{country}</span>
                <span className="font-mono text-shield-blue-400">{count}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </ChartContainer>
  )
}

interface PortScannerProps {
  connections: NetworkConnection[]
  className?: string
}

export function PortScanner({ connections, className }: PortScannerProps) {
  const { t } = useTranslation()
  const { i18n } = useTranslation()
  const portCounts = connections.reduce((acc, conn) => {
    const port = conn.remotePort
    acc[port] = (acc[port] || 0) + 1
    return acc
  }, {} as Record<number, number>)

  const topPorts = Object.entries(portCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 20)
    .map(([port, count]) => ({ port: parseInt(port), count }))

  const commonPorts: Record<number, string> = {
    22: 'SSH', 80: 'HTTP', 443: 'HTTPS', 53: 'DNS', 21: 'FTP',
    25: 'SMTP', 110: 'POP3', 143: 'IMAP', 993: 'IMAPS', 995: 'POP3S',
    3389: 'RDP', 5432: 'PostgreSQL', 3306: 'MySQL', 27017: 'MongoDB',
    6379: 'Redis', 8080: (i18n?.language?.startsWith('fr') ? 'Proxy HTTP' : 'HTTP Proxy'), 8443: (i18n?.language?.startsWith('fr') ? 'HTTPS alternatif' : 'HTTPS Alt'),
  }

  return (
    <ChartContainer
      title={t('network.charts.ports.title')}
      subtitle={t('network.charts.ports.subtitle')}
      height={350}
      className={className}
      action={
        <Tooltip title="Analyse des ports" description="Ports distants les plus sollicités par les connexions actives, avec le service associé (SSH, HTTP, DNS, etc.). Surveillez les ports inhabituels ou non documentés." position="top">
          <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
        </Tooltip>
      }
    >
      <BarChartComponent
        data={topPorts.map(p => ({ port: p.port.toString(), count: p.count }))}
        xKey="port"
        bars={[{ key: 'count', label: t('common.connections'), color: '#3b82f6' }]}
        height={280}
        horizontal={true}
        animated={true}
      />

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
        {topPorts.slice(0, 8).map(({ port, count }) => (
          <motion.div
            key={port}
            className="glass rounded-xl p-3 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <div className="font-mono text-xl font-bold text-shield-blue-400">{port}</div>
            <div className="text-xs text-gray-400">{commonPorts[port] || t('common.unknown')}</div>
            <div className="text-xs text-gray-500">{t('common.connections')}</div>
          </motion.div>
        ))}
      </div>
    </ChartContainer>
  )
}

interface DNSResolverProps {
  connections: NetworkConnection[]
  className?: string
}

export function DNSResolver({ connections, className }: DNSResolverProps) {
  const { t } = useTranslation()
  const dnsCache = connections
    .filter(c => c.remotePort === 53)
    .reduce((acc, conn) => {
      const domain = conn.remoteAddress
      acc[domain] = (acc[domain] || 0) + 1
      return acc
    }, {} as Record<string, number>)

  const topDomains = Object.entries(dnsCache)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 15)

  return (
    <ChartContainer
      title={t('network.charts.dns.title')}
      subtitle={t('network.charts.dns.subtitle')}
      height={350}
      className={className}
      action={
        <Tooltip title="Résolution DNS" description="Domaines les plus fréquemment résolus via le port 53, avec le nombre de requêtes par domaine. Identifie les domaines contactés par les processus du système." position="top">
          <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
        </Tooltip>
      }
    >
      <div className="space-y-2">
        {topDomains.length > 0 ? (
          topDomains.map(([domain, count], index) => (
            <motion.div
              key={domain}
              className="flex items-center justify-between p-3 glass rounded-xl"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03 }}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-shield-blue-500/20 flex items-center justify-center">
                  <Globe className="w-4 h-4 text-shield-blue-400" />
                </div>
                <div>
                  <div className="font-mono text-sm text-white truncate max-w-[300px]">{domain}</div>
                  <div className="text-xs text-gray-400">{t('network.charts.dns.queryCount', { count })}</div>
                </div>
              </div>
              <div className="font-mono text-shield-blue-400">{count}</div>
            </motion.div>
          ))
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Globe className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>{t('network.charts.dns.empty')}</p>
          </div>
        )}
      </div>
    </ChartContainer>
  )
}

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec >= 1e9) return `${(bytesPerSec / 1e9).toFixed(2)} GB/s`
  if (bytesPerSec >= 1e6) return `${(bytesPerSec / 1e6).toFixed(2)} MB/s`
  if (bytesPerSec >= 1e3) return `${(bytesPerSec / 1e3).toFixed(2)} KB/s`
  return `${bytesPerSec.toFixed(0)} B/s`
}

function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(2)} KB`
  return `${bytes} B`
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(i18n?.language || undefined, { hour: '2-digit', minute: '2-digit' })
}

function getTimeRangeMs(range: string): number {
  switch (range) {
    case '1m': return 60 * 1000
    case '5m': return 5 * 60 * 1000
    case '15m': return 15 * 60 * 1000
    case '1h': return 60 * 60 * 1000
    case '6h': return 6 * 60 * 60 * 1000
    case '24h': return 24 * 60 * 60 * 1000
    default: return 5 * 60 * 1000
  }
}

import { Globe } from 'lucide-react'
import { BarChartComponent, PieChartComponent } from '@/components/ui/Charts'