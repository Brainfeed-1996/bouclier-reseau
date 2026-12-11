import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Shield,
  Activity,
  Wifi,
  Bell,
  Archive,
  ArrowUpRight,
  Play,
  ShieldAlert,
  TrendingUp,
  TrendingDown,
  Clock,
  Settings as SettingsIcon,
  Network,
  PlayCircle,
  BarChart3,
  RefreshCw,
  X,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Skeleton, StatCardSkeleton, ChartSkeleton, ListSkeleton } from '@/components/ui/Skeleton'
import { AreaChartComponent, BarChartComponent, PieChartComponent } from '@/components/ui/Charts'
import { ParticleNetwork } from '@/components/ui/ParticleNetwork'
import { AnimatedCounter } from '@/components/ui/AnimatedCounter'
import { Reveal } from '@/components/ui/Reveal'
import { Tooltip } from '@/components/ui/Tooltip'
import { Modal } from '@/components/ui/Modal'
import { useConnections, useAlerts, useQuarantine, useStats, useConfig, useApp, useBlockedIPs, convertBackendConnection } from '@/context/AppContext'
import { useWebSocket } from '@/context/WebSocketContext'
import { useNetworkData, useFirewallAdvanced } from '@/hooks'
import { useTranslation } from '@/hooks/useTranslation'
import { formatNumber, formatBytes, formatRate } from '@/utils/formatters'
import { toast } from 'react-hot-toast'
import type { Alert } from '@/types'
import type { NetworkConnection } from '@/types'

const COLORS = {
  blue: '#3b82f6',
  green: '#22c55e',
  red: '#ef4444',
  amber: '#f59e0b',
  purple: '#a855f7',
} as const

const cardLabels: Record<string, string> = {
  totalConnections: 'Connexions réseau',
  bandwidth: 'Bande passante',
  alerts: 'Alertes de sécurité',
  quarantine: 'Quarantaine',
  activeBlocks: 'Blocages pare-feu',
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

/* ------------------------------------------------------------------ */
/* Gradient border card                                               */
/* ------------------------------------------------------------------ */

interface GradientBorderCardProps {
  children: React.ReactNode
  className?: string
  gradient?: string
}

function GradientBorderCard({ children, className, gradient = 'from-shield-blue-500/40 via-transparent to-shield-purple-500/40' }: GradientBorderCardProps) {
  return (
    <div className={`relative rounded-2xl p-[1px] bg-gradient-to-r ${gradient}`}>
      <div
        className={`relative rounded-[calc(1rem-1px)] border border-white/10 bg-background-card/80 dark:bg-white/70 dark:border-black/20 backdrop-blur-xl p-6 ${className ?? ''}`}
      >
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Animated shield icon                                               */
/* ------------------------------------------------------------------ */

function AnimatedShield() {
  return (
    <motion.div
      animate={{ scale: [1, 1.06, 1], rotate: [0, 2, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      className="w-16 h-16 flex items-center justify-center"
    >
      <div
        className="w-14 h-14 rounded-2xl bg-gradient-to-br from-shield-blue-500/20 to-shield-blue-900/20 backdrop-blur-md border border-shield-blue-500/30 flex items-center justify-center shadow-glow-blue/20"
      >
        <Shield className="w-8 h-8 text-shield-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Status indicator (pulsing green / red)                             */
/* ------------------------------------------------------------------ */

interface StatusIndicatorProps {
  online: boolean
  label?: string
}

function StatusIndicator({ online, label }: StatusIndicatorProps) {
  const { t } = useTranslation()
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border"
      style={{
        borderColor: online
          ? 'rgba(34, 197, 94, 0.5)'
          : 'rgba(239, 68, 68, 0.5)',
        background: online
          ? 'rgba(34, 197, 94, 0.15)'
          : 'rgba(239, 68, 68, 0.15)',
      }}
    >
      <span
        className={`w-2.5 h-2.5 rounded-full ${online ? 'animate-pulse-glow-green' : 'animate-pulse-glow-red'}`}
        style={{
          background: online ? COLORS.green : COLORS.red,
          boxShadow: online
            ? `0 0 12px ${COLORS.green}`
            : `0 0 12px ${COLORS.red}`,
        }}
      />
      <span className={`text-xs font-medium ${online ? 'text-shield-green-400' : 'text-shield-red-400'}`}>
        {online ? t('dashboard.status.online') : t('dashboard.status.offline')}
      </span>
      <span className="text-xs text-gray-500">{label ?? t('dashboard.status.systemStatus')}</span>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Mini sparkline (SVG)                                               */
/* ------------------------------------------------------------------ */

interface SparklineProps {
  data: number[]
  color?: string
  height?: number
}

function Sparkline({ data, color = COLORS.blue, height = 44 }: SparklineProps) {
  const points = data.filter((v) => Number.isFinite(v))
  if (points.length < 2) return null

  const max = Math.max(...points)
  const min = Math.min(...points)
  const range = max === min ? 1 : max - min

  const path = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * 100
      const y = 100 - ((v - min) / range) * 100
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
    })
    .join(' ')

  return (
    <svg className="w-full" style={{ height }} viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="spark-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M 0 100 ${path} L 100 100 Z`}
        fill="url(#spark-gradient)"
      />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDasharray: '1000',
          strokeDashoffset: '1000',
          animation: 'path-draw 1s ease-out forwards',
        }}
      />
      {points.length > 0 && (
        <circle
          cx="100"
          cy={100 - ((points[points.length - 1] - min) / range) * 100}
          r="3"
          fill={color}
          className="animate-pulse"
        />
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Connection flow animation between nodes                            */
/* ------------------------------------------------------------------ */

interface FlowNode {
  id: string
  x: number
  y: number
  label: string
  color: string
}

function ConnectionFlow() {
  const { t } = useTranslation()

  const nodes: FlowNode[] = [
    { id: 'core', x: 50, y: 30, label: t('dashboard.flow.shieldCore'), color: COLORS.blue },
    { id: 'n1', x: 15, y: 75, label: t('dashboard.flow.ingress'), color: COLORS.green },
    { id: 'n2', x: 85, y: 75, label: t('dashboard.flow.egress'), color: COLORS.green },
    { id: 'n3', x: 30, y: 100, label: t('dashboard.flow.filter'), color: COLORS.amber },
    { id: 'n4', x: 70, y: 100, label: t('dashboard.flow.gateway'), color: COLORS.amber },
  ]

  const links = [
    { from: 'core', to: 'n1' },
    { from: 'core', to: 'n2' },
    { from: 'core', to: 'n3' },
    { from: 'core', to: 'n4' },
    { from: 'n1', to: 'n3' },
    { from: 'n2', to: 'n4' },
  ]

  return (
    <div className="relative w-full h-64 flex items-center justify-center overflow-hidden">
      <svg className="w-full h-full absolute inset-0" viewBox="0 0 100 120" preserveAspectRatio="none">
        {links.map((link, i) => {
          const from = nodes.find((n) => n.id === link.from)!
          const to = nodes.find((n) => n.id === link.to)!
          const midX = (from.x + to.x) / 2 + (i % 2 === 0 ? -12 : 12)
          const midY = (from.y + to.y) / 2
          return (
            <motion.path
              key={i}
              d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
              fill="none"
              stroke="rgba(59, 130, 246, 0.25)"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="animate-connection-flow"
              style={{
                strokeDasharray: '20',
                strokeDashoffset: '20',
                animation: `connectionFlow 2s linear infinite`,
              }}
            />
          )
        })}
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        {nodes.map((node) => {
          const rgb = node.color === COLORS.blue ? '59,130,246' : node.color === COLORS.green ? '34,197,94' : '245,158,11'
          return (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.random() * 0.6, duration: 0.6 }}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                transform: `translate(-50%, -50%)`,
              }}
              className="flex flex-col items-center gap-1"
            >
              <motion.div
                whileHover={{ scale: 1.2 }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold shadow-lg"
                style={{
                  background: `rgba(${rgb}, 0.15)`,
                  border: `1px solid ${node.color}`,
                  color: node.color,
                  boxShadow: `0 0 16px ${node.color}40`,
                }}
              >
                <Network className="w-4 h-4" />
              </motion.div>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">{node.label}</span>
              <motion.div
                animate={{
                  y: [0, 14, 0],
                  opacity: [0.4, 1, 0.4],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: Math.random() * 2,
                }}
                className="w-1.5 h-1.5 rounded-full absolute"
                style={{
                  background: node.color,
                  left: '50%',
                  top: '-6px',
                  boxShadow: `0 0 8px ${node.color}`,
                }}
              />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Stat card                                                          */
/* ------------------------------------------------------------------ */

interface StatCardProps {
  title: string
  value: number
  formatter: (v: number) => string
  icon: React.ReactNode
  accent: string
  hint: string
  trend?: { label: string; up: boolean }
  sparklineData?: number[]
  helpKey?: string
  onClick?: () => void
}

function StatCard({
  title,
  value,
  formatter,
  icon,
  accent,
  hint,
  trend,
  sparklineData,
  helpKey,
  onClick,
}: StatCardProps) {
  const isBlue = accent.includes('blue')
  const { t } = useTranslation()

  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="show"
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : ''}
    >
      <GradientBorderCard gradient="from-shield-blue-500/40 via-transparent to-shield-purple-500/40">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-shield-blue-400 bg-shield-blue-500/10 border border-shield-blue-500/20">
            {icon}
          </div>
          {helpKey && (
            <Tooltip title="En savoir plus" description="Affiche des informations détaillées sur cette carte et sur la manière d'interpréter la valeur affichée." position="top" delay={300}>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-gray-400" />
              </div>
            </Tooltip>
          )}
          {!helpKey && (
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </div>
          )}
        </div>
        <div className="mt-4">
        {helpKey ? (
          <Tooltip title="En savoir plus" description={`Consultez les détails sur ${title} et comment interpréter cette valeur.`} position="top" delay={300}>
            <span className="text-xs text-gray-400 uppercase tracking-wider">{title}</span>
          </Tooltip>
        ) : (
          <span className="text-xs text-gray-400 uppercase tracking-wider">{title}</span>
        )}
          <div className="mt-1 flex items-baseline gap-1">
            <AnimatedCounter value={value} formatter={formatter} className="text-3xl" />
            {trend && <span className="text-xs text-gray-500 mt-0.5">{trend.label}</span>}
          </div>
        </div>
        <Tooltip title="Tendance" description="Évolution récente de l'indicateur. Flèche vers le haut = augmentation, flèche vers le bas = diminution." position="top" delay={300}>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              {trend?.up ? <TrendingUp className="w-3 h-3 text-shield-green-400" /> : <TrendingDown className="w-3 h-3 text-shield-red-400" />}
              {hint}
            </span>
          </div>
        </Tooltip>
        {sparklineData && sparklineData.length > 0 && (
          <Tooltip title="Historique" description="Évolution de l'indicateur au cours des 60 dernières minutes." position="top" delay={300}>
            <div className="mt-4 h-10 w-full">
              <Sparkline data={sparklineData} color={isBlue ? COLORS.blue : COLORS.green} />
            </div>
          </Tooltip>
        )}
      </GradientBorderCard>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Bandwidth AreaChart                                                */
/* ------------------------------------------------------------------ */

function BandwidthChartPanel({ height = 320 }: { height?: number }) {
  const { getBandwidthHistory, fetchBandwidthHistory, isFetchingBandwidth } = useNetworkData()
  const { t } = useTranslation()
  const [history, setHistory] = useState<{ time: number; up: number; down: number }[]>([])
  const [isLoading, setIsLoading] = useState(!isFetchingBandwidth)

  useEffect(() => {
    const loadHistory = async () => {
      const data = await fetchBandwidthHistory(3600000)
      setHistory(data)
      setIsLoading(false)
    }
    loadHistory()
    const interval = setInterval(loadHistory, 30000)
    return () => clearInterval(interval)
  }, [fetchBandwidthHistory])

  // React to network data changes from WebSocket / context updates
  useEffect(() => {
    setIsLoading(false)
  }, [isFetchingBandwidth])

  const chartData = useMemo(
    () =>
      history.map((point) => ({
        time: new Date(point.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        upload: point.up,
        download: point.down,
      })),
    [history],
  )

  const latest = chartData[chartData.length - 1]
  const peakDown = Math.max(0, ...chartData.map((d) => d.download))
  const peakUp = Math.max(0, ...chartData.map((d) => d.upload))

  const hasData = chartData.length > 0

  return (
    <GradientBorderCard gradient="from-shield-blue-500/30 via-transparent to-shield-green-500/30">
      <div className="flex items-center justify-between mb-4">
        <div>
          <Tooltip title="Utilisation de la bande passante" description="Suivi en temps réel du trafic montant et descendant sur les interfaces surveillées. Passez la souris sur le graphique pour afficher les valeurs précises à chaque instant." position="top" delay={300}>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-shield-blue-400" />
              {t('dashboard.charts.bandwidthUsage')}
            </h3>
          </Tooltip>
          <p className="text-sm text-gray-400">{t('dashboard.bandwidth.subtitle')}</p>
        </div>
        <div className="flex gap-3 text-xs">
          <Tooltip title="Débit descendant" description="Vitesse à laquelle les données sont reçues depuis le réseau, en octets par seconde." position="top" delay={300}>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-shield-blue-400" />
              <span className="text-white">{latest ? formatRate(latest.download) : '0 B/s'}</span>
            </div>
          </Tooltip>
          <Tooltip title="Débit montant" description="Vitesse à laquelle les données sont envoyées vers le réseau, en octets par seconde." position="top" delay={300}>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-shield-green-400" />
              <span className="text-white">{latest ? formatRate(latest.upload) : '0 B/s'}</span>
            </div>
          </Tooltip>
        </div>
      </div>
      {isLoading ? (
        <div className="h-[320px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4 text-gray-500">
            <Activity className="w-8 h-8 animate-spin text-shield-blue-400" />
            <span>{t('components.charts.loading')}</span>
          </div>
        </div>
      ) : hasData ? (
        <>
          <AreaChartComponent
            data={chartData}
            xKey="time"
            areas={[
              { key: 'download', label: t('network.connectionCard.compact.download'), color: COLORS.blue, opacity: 0.35 },
              { key: 'upload', label: t('network.connectionCard.compact.upload'), color: COLORS.green, opacity: 0.35 },
            ]}
            height={height}
            stacked={false}
            animated={true}
          />
          <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
            <Tooltip title="Pic descendant" description="Débit descendant maximum atteint durant la période affichée." position="top" delay={300}>
              <div className="p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10">
                <span className="text-gray-400 block text-[10px] uppercase mb-1">{t('dashboard.bandwidth.peakDownload')}</span>
                <span className="font-mono text-white">{peakDown > 0 ? formatRate(peakDown) : '0 B/s'}</span>
              </div>
            </Tooltip>
            <Tooltip title="Pic montant" description="Débit montant maximum atteint durant la période affichée." position="top" delay={300}>
              <div className="p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10">
                <span className="text-gray-400 block text-[10px] uppercase mb-1">{t('dashboard.bandwidth.peakUpload')}</span>
                <span className="font-mono text-white">{peakUp > 0 ? formatRate(peakUp) : '0 B/s'}</span>
              </div>
            </Tooltip>
            <Tooltip title="Dernière mise à jour" description="Heure de la dernière actualisation des données de trafic." position="top" delay={300}>
              <div className="p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10">
                <span className="text-gray-400 block text-[10px] uppercase mb-1">{t('dashboard.bandwidth.updated')}</span>
                <span className="font-mono text-shield-blue-400">{new Date().toLocaleTimeString()}</span>
              </div>
            </Tooltip>
          </div>
        </>
      ) : (
        <div className="h-[320px] flex flex-col items-center justify-center text-gray-500 p-8">
          <Activity className="w-12 h-12 mb-4 opacity-40" />
          <p className="text-lg font-medium text-white mb-1">{t('dashboard.bandwidth.noData')}</p>
          <p className="text-sm text-gray-400 text-center max-w-md">{t('dashboard.bandwidth.noDataDesc')}</p>
        </div>
      )}
    </GradientBorderCard>
  )
}

/* ------------------------------------------------------------------ */
/* Protocol donut chart                                               */
/* ------------------------------------------------------------------ */

function ProtocolPanel() {
  const { stats } = useStats()
  const { connections } = useConnections()
  const { t } = useTranslation()

  const counts = useMemo(() => {
    let tcp = 0
    let udp = 0
    let icmp = 0

    connections.forEach((c) => {
      if (c.protocol === 'TCP' || c.protocol === 'TCP6') tcp++
      else if (c.protocol === 'UDP' || c.protocol === 'UDP6') udp++
      else if (c.protocol === 'ICMP' || c.protocol === 'ICMP6') icmp++
    })

    // Fall back to aggregated stats when no live connections are available.
    if (tcp + udp + icmp === 0 && stats?.connectionsByProtocol) {
      const raw = stats.connectionsByProtocol
      tcp = (raw.TCP || 0) + (raw.TCP6 || 0)
      udp = (raw.UDP || 0) + (raw.UDP6 || 0)
      icmp = raw.ICMP || 0
    }

    return [
      { name: 'TCP', value: tcp, color: COLORS.blue },
      { name: 'UDP', value: udp, color: COLORS.green },
      { name: 'ICMP', value: icmp, color: COLORS.amber },
    ]
  }, [connections, stats])

  const total = useMemo(() => counts.reduce((s, c) => s + c.value, 0), [counts])
  const chartData = useMemo(() => counts.filter((c) => c.value > 0), [counts])
  const hasData = total > 0

  return (
    <GradientBorderCard gradient="from-shield-amber-500/30 via-transparent to-shield-purple-500/30">
      <div className="flex items-center justify-between mb-4">
        <div>
          <Tooltip title="Répartition par protocole" description="Répartition du trafic par protocole (TCP, UDP, ICMP). Chaque segment représente la part de bande passante utilisée par ce protocole." position="top" delay={300}>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-shield-amber-400" />
              {t('dashboard.charts.protocolDistribution')}
            </h3>
          </Tooltip>
          <p className="text-sm text-gray-400">{t('dashboard.protocol.subtitle', { count: total })}</p>
        </div>
        <Tooltip title="Données en direct" description="Le graphique se met à jour automatiquement dès qu'une nouvelle connexion est détectée." position="top" delay={300}>
          <Badge variant={hasData ? 'success' : 'neutral'} size="sm" dot>
            {t('dashboard.protocol.live')}
          </Badge>
        </Tooltip>
      </div>
      <div className="flex flex-col gap-6">
        <div className="w-full min-w-0">
          {hasData ? (
            <PieChartComponent
              data={chartData}
              height={260}
              innerRadius={70}
              outerRadius={110}
              animated={true}
              showLabels={false}
              showLegend={false}
            />
          ) : (
            <div className="h-[260px] w-full flex flex-col items-center justify-center text-gray-500">
              <BarChart3 className="w-12 h-12 mb-4 opacity-40" />
              <p className="text-lg font-medium text-white mb-1">{t('dashboard.protocol.noData')}</p>
              <p className="text-sm text-gray-400 text-center">{t('dashboard.protocol.noDataDesc')}</p>
            </div>
          )}
        </div>
        <div className="w-full min-w-0 space-y-3">
          {counts.map((proto, i) => {
            const pct = total > 0 ? ((proto.value / total) * 100).toFixed(1) : '0.0'
            return (
              <motion.div
                key={proto.name}
                variants={itemVariants}
                initial="hidden"
                animate="show"
                className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ background: `${proto.color}20`, border: `1px solid ${proto.color}40` }}
                  >
                    <span className="text-[10px] font-bold" style={{ color: proto.color }}>
                      {proto.name[0]}
                    </span>
                  </div>
                  <span className="font-medium text-white truncate">{proto.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-white">{proto.value}</span>
                  <span className="text-xs text-gray-400">{pct}%</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </GradientBorderCard>
  )
}

/* ------------------------------------------------------------------ */
/* Top processes by bandwidth (horizontal bar chart)                  */
/* ------------------------------------------------------------------ */

function TopProcessesPanel() {
  const { stats } = useStats()
  const { connections } = useConnections()
  const { t } = useTranslation()

  const processes = useMemo(() => {
    if (stats?.topProcesses?.length) {
      return stats.topProcesses
        .map((p) => ({ ...p, total: p.bandwidthUp + p.bandwidthDown }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6)
    }
    const map = new Map<
      string,
      {
        pid: number
        name: string
        path: string
        threatLevel: NetworkConnection['threatLevel']
        connections: number
        bandwidthUp: number
        bandwidthDown: number
      }
    >()
    connections.forEach((c) => {
      const key = `${c.pid}-${c.processName}`
      const ex = map.get(key) || {
        pid: c.pid,
        name: c.processName,
        path: c.processPath,
        threatLevel: c.threatLevel,
        connections: 0,
        bandwidthUp: 0,
        bandwidthDown: 0,
      }
      ex.connections++
      ex.bandwidthUp += c.bytesSent
      ex.bandwidthDown += c.bytesReceived
      map.set(key, ex)
    })
    return Array.from(map.values())
      .map((p) => ({ ...p, total: p.bandwidthUp + p.bandwidthDown }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
  }, [stats?.topProcesses, connections])

  const maxBW = useMemo(() => Math.max(1, ...processes.map((p) => p.total)), [processes])
  const hasProcesses = processes.length > 0

  return (
    <GradientBorderCard gradient="from-shield-blue-500/30 via-transparent to-shield-red-500/30">
      <div className="flex items-center justify-between mb-4">
        <Tooltip title="Processus les plus gourmands" description="Liste des processus consommant le plus de bande passante, triés par utilisation. Le code couleur indique le niveau de menace : vert = sûr, orange = suspect, rouge = malveillant." position="top" delay={300}>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-shield-blue-400" />
            {t('dashboard.charts.topProcessesByBandwidth')}
          </h3>
        </Tooltip>
        <span className="text-xs text-gray-400">{processes.length} {t('dashboard.stats.active')}</span>
      </div>
      {hasProcesses ? (
        <>
          <div className="h-[300px]">
            <BarChartComponent
              data={processes.map((p, i) => ({ name: p.name, value: p.total, index: i }))}
              xKey="name"
              bars={[{ key: 'value', label: 'Bandwidth', color: COLORS.blue }]}
              height={260}
              horizontal={true}
              animated={true}
            />
          </div>
          <div className="mt-4 space-y-2">
            {processes.map((p, i) => {
              const pct = (p.total / maxBW) * 100
              const threatLevel = p.threatLevel ?? 'safe'
              const threatColor =
                threatLevel === 'malicious'
                  ? COLORS.red
                  : threatLevel === 'suspicious'
                    ? COLORS.amber
                    : COLORS.green
              return (
                <motion.div
                  key={`${p.pid}-${p.name}`}
                  variants={itemVariants}
                  initial="hidden"
                  animate="show"
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-3 p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10"
                >
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-bold" style={{ background: `${COLORS.blue}20`, border: `1px solid ${COLORS.blue}40` }}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white truncate">{p.name ?? 'Unknown'}</span>
                      <Tooltip title="Niveau de menace" description="safe : aucune menace détectée. suspicious : comportement suspect à surveiller. malicious : menace confirmée, connexion bloquée." position="top" delay={300}>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-mono`}
                          style={{
                            background: `${threatColor}20`,
                            borderColor: `${threatColor}40`,
                            color: threatColor,
                          }}
                        >
                          {threatLevel.charAt(0).toUpperCase() + threatLevel.slice(1)}
                        </span>
                      </Tooltip>
                    </div>
                    <div className="text-xs text-gray-400 truncate">{p.path}</div>
                  </div>
                  <div className="w-24">
                    <div className="flex items-end gap-1">
                      <div className="h-2 rounded-full bg-gray-700/50" style={{ width: '100%' }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.green})`,
                            width: `${pct}%`,
                          }}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-xs">
                      <span className="text-gray-400">{p.connections} conn</span>
                      <span className="font-mono text-shield-blue-400">
                        {formatBytes(p.bandwidthUp + p.bandwidthDown)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </>
      ) : (
        <div className="h-[300px] flex flex-col items-center justify-center text-gray-500">
          <Activity className="w-12 h-12 mb-4 opacity-40" />
          <p className="text-lg font-medium text-white mb-1">{t('dashboard.topProcesses.noData')}</p>
          <p className="text-sm text-gray-400 text-center">{t('dashboard.topProcesses.noDataDesc')}</p>
        </div>
      )}
    </GradientBorderCard>
  )
}

/* ------------------------------------------------------------------ */
/* Recent activity feed                                               */
/* ------------------------------------------------------------------ */

interface FeedItem {
  id: string
  ts: number
  time: string
  title: string
  subtitle: string
  type: 'alert' | 'connection' | 'system' | 'quarantine'
  severity?: 'info' | 'warning' | 'critical'
  icon: React.ReactNode
  color: string
  alertId?: string
}

function buildFeedItems(alerts: Alert[], connections: NetworkConnection[], t: (key: string) => string): FeedItem[] {
  const items: FeedItem[] = []

  alerts.slice(0, 6).forEach((a) => {
    const iconMap: Record<Alert['type'], React.ReactNode> = {
      connection: <Wifi className="w-4 h-4" />,
      firewall: <Shield className="w-4 h-4" />,
      quarantine: <Archive className="w-4 h-4" />,
      system: <Activity className="w-4 h-4" />,
      network: <Network className="w-4 h-4" />,
      threat: <ShieldAlert className="w-4 h-4" />,
    }
    const colorMap: Record<Alert['severity'], string> = {
      critical: COLORS.red,
      warning: COLORS.amber,
      info: COLORS.blue,
    }
    const ts = new Date(a.timestamp).getTime()
    items.push({
      id: `alert-${a.id}`,
      ts,
      time: new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      title: a.title,
      subtitle: a.message,
      type: 'alert',
      severity: a.severity,
      icon: iconMap[a.type],
      color: colorMap[a.severity],
      alertId: a.id,
    })
  })

  connections.slice(0, 4).forEach((c) => {
    if (c.threatLevel === 'malicious') {
      const ts = new Date(c.lastActivity).getTime()
      items.push({
        id: `conn-${c.id}`,
        ts,
        time: new Date(c.lastActivity).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        title: t('dashboard.activity.threatConnectionDetected'),
        subtitle: `${c.processName} → ${c.remoteAddress}:${c.remotePort}`,
        type: 'connection',
        severity: 'critical',
        icon: <ShieldAlert className="w-4 h-4" />,
        color: COLORS.red,
      })
    }
  })

  return items.sort((a, b) => b.ts - a.ts).slice(0, 8)
}

function ActivityFeed() {
  const { alerts, dismissAlert } = useAlerts()
  const { connections } = useConnections()
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const { t } = useTranslation()

  const items = useMemo(
    () => buildFeedItems(alerts, connections, t).filter((item) => !dismissed.has(item.id)),
    [alerts, connections, t, dismissed],
  )

  const handleDismiss = (item: FeedItem) => {
    setDismissed((prev) => new Set([...prev, item.id]))
    if (item.alertId) dismissAlert(item.alertId)
  }

  return (
    <GradientBorderCard gradient="from-shield-red-500/30 via-transparent to-shield-blue-500/30">
      <div className="flex items-center justify-between mb-4">
        <Tooltip title="Activité récente" description="Flux chronologique des alertes, connexions et événements du système. Cliquez sur la croix pour masquer une alerte." position="top" delay={300}>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-shield-amber-400" />
            {t('dashboard.charts.recentActivity')}
          </h3>
        </Tooltip>
        <Badge
          variant={alerts.some((a) => a.severity === 'critical' && !a.dismissed) ? 'danger' : 'success'}
          size="sm"
          dot
          pulse
        >
          {t('dashboard.charts.liveFeed')}
        </Badge>
      </div>
      <div className="max-h-[340px] overflow-y-auto pr-2">
        <div className="space-y-2">
          {items.map((item) => (
            <motion.div
              key={item.id}
              variants={itemVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, height: 0, margin: 0, transition: { duration: 0.2 } }}
              className={clsx(
                'flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-background-card/50 dark:bg-white/10',
                dismissed.has(item.id) ? 'max-h-0 opacity-0 margin-0 p-0' : '',
              )}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: `${item.color}15`,
                  border: `1px solid ${item.color}40`,
                  color: item.color,
                  boxShadow: `0 0 10px ${item.color}40`,
                }}
              >
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white truncate">{item.title}</span>
                  <span className="text-xs font-mono text-gray-500">{item.time}</span>
                </div>
                <p className="text-xs text-gray-400 truncate mt-0.5">{item.subtitle}</p>
              </div>
              {!dismissed.has(item.id) && (
                <Tooltip title="Masquer l'alerte" description="Retire cette alerte du flux d'activité. Elle reste consultable dans l'historique des alertes." position="top" delay={300}>
                  <button
                    onClick={() => handleDismiss(item)}
                    className="text-gray-500 hover:text-white transition-colors p-1"
                    aria-label={t('common.dismiss')}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Tooltip>
              )}
            </motion.div>
          ))}
          {items.length === 0 && (
            <div className="h-24 flex flex-col items-center justify-center text-gray-500 text-sm">
              <PlayCircle className="w-8 h-8 mb-2 opacity-40" />
              {t('dashboard.activity.noRecentActivity')}
            </div>
          )}
        </div>
      </div>
    </GradientBorderCard>
  )
}

/* ------------------------------------------------------------------ */
/* Quick actions                                                      */
/* ------------------------------------------------------------------ */

function QuickActions({ onScan, onRefresh }: { onScan: () => void; onRefresh: () => void }) {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const actions = [
    { label: t('dashboard.quickActions.scanNow'), helpKey: 'dashboard.quickActions.scanNow', icon: <PlayCircle className="w-5 h-5" />, variant: 'primary' as const, size: 'md' as const, onClick: onScan },
    { label: t('dashboard.quickActions.refresh'), helpKey: 'dashboard.quickActions.refresh', icon: <RefreshCw className="w-5 h-5" />, variant: 'primary' as const, size: 'md' as const, onClick: onRefresh },
    { label: t('dashboard.quickActions.openFirewall'), helpKey: 'dashboard.quickActions.openFirewall', icon: <Shield className="w-5 h-5" />, variant: 'secondary' as const, size: 'md' as const, onClick: () => navigate('/firewall') },
    { label: t('dashboard.quickActions.viewQuarantine'), helpKey: 'dashboard.quickActions.viewQuarantine', icon: <Archive className="w-5 h-5" />, variant: 'outline' as const, size: 'md' as const, onClick: () => navigate('/quarantine') },
    { label: t('dashboard.quickActions.settings'), helpKey: 'dashboard.quickActions.settings', icon: <SettingsIcon className="w-5 h-5" />, variant: 'ghost' as const, size: 'md' as const, onClick: () => navigate('/settings') },
  ]

  const quickActionTitles: Record<string, string> = {
    'dashboard.quickActions.scanNow': 'Analyser maintenant',
    'dashboard.quickActions.refresh': 'Actualiser',
    'dashboard.quickActions.openFirewall': 'Ouvrir le pare-feu',
    'dashboard.quickActions.viewQuarantine': 'Voir la quarantaine',
    'dashboard.quickActions.settings': 'Paramètres',
  }

  const quickActionDescriptions: Record<string, string> = {
    'dashboard.quickActions.scanNow': 'Lance une analyse complète du réseau pour détecter les menaces, appareils inconnus et connexions suspectes. Résultat disponible dans l\'activité et la quarantaine.',
    'dashboard.quickActions.refresh': 'Recharge immédiatement toutes les données du tableau de bord depuis le serveur.',
    'dashboard.quickActions.openFirewall': 'Accédez aux règles du pare-feu pour autoriser ou bloquer le trafic par application, port ou adresse IP.',
    'dashboard.quickActions.viewQuarantine': 'Consultez les fichiers et processus isolés. Vous pouvez restaurer ou supprimer définitivement un élément mis en quarantaine.',
    'dashboard.quickActions.settings': 'Configurez les interfaces surveillées, l\'intervalle de mise à jour, le thème et les préférences de sécurité du bouclier.',
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {actions.map((action) => (
        <Tooltip
          key={action.label}
          title={quickActionTitles[action.helpKey]}
          description={quickActionDescriptions[action.helpKey]}
          position="top"
          delay={300}
        >
          <Button
            variant={action.variant}
            size={action.size ?? 'md'}
            leftIcon={action.icon}
            onClick={action.onClick}
            className="w-full justify-center"
          >
            {action.label}
          </Button>
        </Tooltip>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Loading state                                                      */
/* ------------------------------------------------------------------ */

function DashboardLoading() {
  const { t } = useTranslation()
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col gap-1"
      >
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-shield-blue-400 animate-pulse" />
          {t('dashboard.loading.title')}
        </h2>
        <p className="text-gray-400">{t('dashboard.loading.subtitle')}</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8"><ChartSkeleton height={320} /></div>
        <div className="lg:col-span-4"><ChartSkeleton height={320} /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6"><ChartSkeleton height={340} /></div>
        <div className="lg:col-span-6"><ListSkeleton items={5} /></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rectangular" height="80px" className="rounded-xl" />
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Auto-refresh indicator                                             */
/* ------------------------------------------------------------------ */

interface AutoRefreshIndicatorProps {
  value: number
  onChange: (ms: number) => void
}

function AutoRefreshIndicator({ value, onChange }: AutoRefreshIndicatorProps) {
  const { t } = useTranslation()
  const intervals = [
    { value: 2000, label: '2s' },
    { value: 5000, label: '5s' },
    { value: 10000, label: '10s' },
    { value: 30000, label: '30s' },
  ] as const

  return (
    <Tooltip title="Auto-actualisation" description={t('dashboard.autoRefresh.desc')} position="top" delay={300}>
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm">
        <RefreshCw className="w-4 h-4 text-shield-blue-400 animate-spin-slow" />
        <span className="text-xs font-mono text-white">{intervals.find((i) => i.value === value)?.label ?? `${value}ms`}</span>
        <select
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="bg-transparent text-xs text-white outline-none cursor-pointer appearance-none pr-6"
          aria-label={t('dashboard.autoRefresh.ariaLabel')}
        >
          {intervals.map((i) => (
            <option key={i.value} value={i.value}>
              {i.label}
            </option>
          ))}
        </select>
      </div>
    </Tooltip>
  )
}

/* ------------------------------------------------------------------ */
/* Main dashboard                                                     */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const { state, fetchData, dispatch } = useApp()
  const { isConnected } = useWebSocket()
  const { config } = useConfig()
  const { connections, stats } = state
  const { alerts } = useAlerts()
  const { items: quarantineItems } = useQuarantine()
  const { getBandwidthHistory } = useNetworkData()
  const { blockList } = useFirewallAdvanced()
  const { blockedIPs } = useBlockedIPs()
  const { t } = useTranslation()

  const [selectedCard, setSelectedCard] = useState<string | null>(null)
  const [refreshMs, setRefreshMs] = useState<number>(5000)

  const showParticles = false // désactivé: le fond de particules est trop gourmand
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const bandwidthHistory = useMemo(() => getBandwidthHistory(3600000), [connections, stats])
  const latestBW = bandwidthHistory[bandwidthHistory.length - 1]

  const totalConnections = stats?.totalConnections ?? connections.length
  const activeConnections = stats?.activeConnections ?? connections.filter((c) => c.state === 'ESTABLISHED').length
  const blockedConnections = stats?.blockedConnections ?? connections.filter((c) => c.threatLevel === 'malicious').length
  const pendingAlerts = alerts.filter((a) => !a.dismissed).length
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical' && !a.dismissed).length
  const quarantined = quarantineItems.length
  const lockedQuarantine = quarantineItems.filter((i) => !i.canRestore).length
  const activeBlocks = blockList.length

  const bandwidthUp = stats?.bandwidthUp ?? 0
  const bandwidthDown = stats?.bandwidthDown ?? 0
  const downRate = formatRate(bandwidthDown)
  const upRate = formatRate(bandwidthUp)
  const totalBandwidth = (stats?.totalBandwidthUp ?? 0) + (stats?.totalBandwidthDown ?? 0)

  const handleScan = useCallback(() => {
    fetchData()
    toast.success(t('dashboard.toast.scanInitiated'), {
      icon: '🛡️',
      style: { background: 'rgba(17, 24, 39, 0.95)', color: '#fff' },
    })
  }, [fetchData])

  const handleRefresh = useCallback(() => {
    fetchData()
    toast.success('Données actualisées', {
      icon: '✅',
      style: { background: 'rgba(17, 24, 39, 0.95)', color: '#fff' },
    })
  }, [fetchData])

  // Polling handled by AppContext / useNetworkData via React Query

  const sparklineData = useMemo(
    () => bandwidthHistory.map((p) => p.up + p.down),
    [bandwidthHistory],
  )

  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    if (connections.length > 0 || stats || !state.isLoading) {
      setHasLoaded(true)
    }
  }, [connections.length, stats, state.isLoading])

  const loading = state.isLoading && !hasLoaded

  if (loading) {
    return <DashboardLoading />
  }

  return (
    <div className="min-h-screen relative bg-background-dark overflow-x-hidden">
      {showParticles && !prefersReduced && <ParticleNetwork enabled={showParticles} />}

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6">
        {/* Hero */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="flex flex-col items-center gap-6 rounded-3xl p-[1px] bg-gradient-to-br from-shield-blue-500/20 via-shield-purple-500/10 to-shield-blue-500/20 border border-white/10 backdrop-blur-xl mb-6"
        >
          <div className="relative flex flex-col items-center justify-center text-center py-8 px-4">
            <AnimatedShield />
            <div className="mt-4 flex items-center justify-center gap-4">
              <Tooltip title="État du système" description="Indique si le bouclier réseau est connecté et surveille activement le trafic réseau en temps réel." position="top" delay={300}>
                <StatusIndicator online={isConnected} label={config?.network?.monitorInterfaces?.length ? t('dashboard.hero.interfacesMonitored') : ''} />
              </Tooltip>
              <span className="text-xs text-gray-500">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
              </span>
              <AutoRefreshIndicator value={refreshMs} onChange={setRefreshMs} />
            </div>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold text-white tracking-tight">
              {t('dashboard.hero.title')}
            </h1>
            <p className="mt-1 text-sm text-gray-400 max-w-md">
              {t('dashboard.hero.subtitle', { count: connections.length })}
            </p>
          </div>
          {!prefersReduced && (
            <div className="absolute -top-10 -right-10 w-64 h-64 pointer-events-none opacity-30 animate-float-slow">
              <ConnectionFlow />
            </div>
          )}
        </motion.div>

        {/* Stats grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6"
        >
          <StatCard
            title={t('dashboard.stats.totalConnections')}
            value={totalConnections}
            formatter={formatNumber}
            icon={<Activity className="w-5 h-5 text-shield-blue-400" />}
            accent="from-shield-blue-500/20"
            hint={`${activeConnections} ${t('dashboard.stats.active')}`}
            trend={{ label: `${blockedConnections} ${t('dashboard.stats.blocked')}`, up: blockedConnections === 0 }}
            sparklineData={sparklineData}
            helpKey="dashboard.stats.totalConnections"
            onClick={() => setSelectedCard('totalConnections')}
          />
          <StatCard
            title={t('dashboard.stats.bandwidthInOut')}
            value={bandwidthUp + bandwidthDown}
            formatter={formatRate}
            icon={<Wifi className="w-5 h-5 text-shield-green-400" />}
            accent="from-shield-green-500/20"
            hint={`↓ ${downRate}`}
            trend={{ label: `↑ ${upRate}`, up: true }}
            sparklineData={sparklineData}
            helpKey="dashboard.stats.bandwidthInOut"
            onClick={() => setSelectedCard('bandwidth')}
          />
          <StatCard
            title={t('dashboard.stats.activeAlerts')}
            value={pendingAlerts}
            formatter={formatNumber}
            icon={<Bell className="w-5 h-5 text-shield-amber-400" />}
            accent="from-shield-amber-500/20"
            hint={`${criticalAlerts} ${t('dashboard.stats.critical')}`}
            trend={{
              label: `${alerts.filter((a) => a.severity === 'warning' && !a.dismissed).length} ${t('dashboard.stats.warnings')}`,
              up: criticalAlerts === 0,
            }}
            helpKey="dashboard.stats.activeAlerts"
            onClick={() => setSelectedCard('alerts')}
          />
          <StatCard
            title={t('dashboard.stats.quarantinedItems')}
            value={quarantined}
            formatter={formatNumber}
            icon={<Archive className="w-5 h-5 text-shield-red-400" />}
            accent="from-shield-red-500/20"
            hint={`${lockedQuarantine} ${t('dashboard.stats.locked')}`}
            trend={{ label: t('dashboard.stats.threatsIsolated'), up: true }}
            helpKey="dashboard.stats.quarantinedItems"
            onClick={() => setSelectedCard('quarantine')}
          />
          <div className="relative">
            <StatCard
              title={t('dashboard.stats.activeBlocks')}
              value={activeBlocks}
              formatter={formatNumber}
              icon={<ShieldAlert className="w-5 h-5 text-shield-purple-400" />}
              accent="from-shield-purple-500/20"
              hint={t('dashboard.stats.blocked')}
              trend={{ label: t('dashboard.stats.activeBlocksDesc'), up: activeBlocks === 0 }}
              helpKey="dashboard.stats.activeBlocks"
              onClick={() => setSelectedCard('activeBlocks')}
            />
            <Badge
              variant="danger"
              size="sm"
              className="absolute -right-2 -top-2 z-10"
              dot
              pulse
            >
              {blockedIPs.length}
            </Badge>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bandwidth chart */}
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="show"
            className="lg:col-span-8"
          >
            <BandwidthChartPanel height={340} />
          </motion.div>

          {/* Protocol donut */}
          <motion.div
            variants={itemVariants}
            initial="hidden"
            animate="show"
            transition={{ delay: 0.1 }}
            className="lg:col-span-4 min-w-0"
          >
            <ProtocolPanel />
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Top processes */}
          <Reveal className="lg:col-span-6" y={28}>
            <TopProcessesPanel />
          </Reveal>

          {/* Activity feed */}
          <Reveal className="lg:col-span-6" y={28} delay={0.1}>
            <ActivityFeed />
          </Reveal>
        </div>

        <Reveal y={20} delay={0.05} className="mt-8">
          <div className="flex-1">
          <QuickActions
            onScan={handleScan}
            onRefresh={handleRefresh}
          />
          </div>
        </Reveal>

        {selectedCard && (
          <Modal isOpen={true} onClose={() => setSelectedCard(null)} title={cardLabels[selectedCard] ?? selectedCard}>
            <div className="text-sm text-gray-300 space-y-4 p-6 min-w-[420px]">
              {selectedCard === 'bandwidth' && (
                <div className="space-y-3">
                  <p>Utilisation de la bande passante sur les 60 dernières minutes :</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-cyan-400">↓ {downRate}</span>
                    <span className="text-lg font-semibold text-green-400">↑ {upRate}</span>
                  </div>
                  <p className="text-xs text-gray-500">Pic descendant : {Math.max(0, ...bandwidthHistory.map(d => d.down)).toFixed(0)} B/s · Pic montant : {Math.max(0, ...bandwidthHistory.map(d => d.up)).toFixed(0)} B/s</p>
                  <div className="h-64 w-full">
                    <AreaChartComponent data={bandwidthHistory.map((d, i) => ({ name: `t-${i}`, value: d.up + d.down }))} xKey="name" areas={[{ key: 'value', label: 'Bande passante', color: '#22d3ee' }]} height={320} />
                  </div>
                </div>
              )}
              {selectedCard === 'totalConnections' && (
                <div className="space-y-3">
                  <p>Connexions réseau actives et détaillées :</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-white">{stats?.totalConnections ?? 0}</span>
                    <span className="text-sm text-gray-500">connexions totales</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-green-400">{stats?.activeConnections ?? 0}</span>
                    <span className="text-sm text-gray-500">actives</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{stats?.blockedConnections ?? 0}</span>
                    <span className="text-sm text-gray-500">bloquées</span>
                  </div>
                  <div className="h-64 w-full">
                    <BarChartComponent data={connections.slice(0, 10).map((c, i) => ({ name: `c${i}`, value: c.bytesSent + c.bytesReceived }))} xKey="name" bars={[{ key: 'value', label: 'Connexion', color: '#22d3ee' }]} height={320} />
                  </div>
                </div>
              )}
              {selectedCard === 'alerts' && (
                <div className="space-y-3">
                  <p>Alertes de sécurité récentes :</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{stats?.threatsDetected ?? 0}</span>
                    <span className="text-sm text-gray-500">menaces détectées</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-yellow-400">{stats?.suspiciousActivity ?? 0}</span>
                    <span className="text-sm text-gray-500">activité suspecte</span>
                  </div>
                  <div className="h-64 w-full">
                    <PieChartComponent data={[{ name: 'Critiques', value: alerts.filter(a => a.severity === 'critical').length, color: '#ef4444' }, { name: 'Avertissements', value: alerts.filter(a => a.severity === 'warning').length, color: '#f59e0b' }, { name: 'Infos', value: alerts.filter(a => a.severity === 'info').length, color: '#22d3ee' }].filter(d => d.value > 0)} height={320} />
                  </div>
                </div>
              )}
              {selectedCard === 'quarantine' && (
                <div className="space-y-3">
                  <p>Éléments en quarantaine :</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-yellow-400">{quarantineItems.length}</span>
                    <span className="text-sm text-gray-500">fichiers isolés</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{quarantineItems.filter(i => i.severity === 'critical').length}</span>
                    <span className="text-sm text-gray-500">critiques</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-yellow-400">{quarantineItems.filter(i => i.severity === 'high').length}</span>
                    <span className="text-sm text-gray-500">élevées</span>
                  </div>
                  <div className="h-64 w-full">
                    <PieChartComponent data={[{ name: 'Critique', value: quarantineItems.filter(i => i.severity === 'critical').length, color: '#ef4444' }, { name: 'Élevé', value: quarantineItems.filter(i => i.severity === 'high').length, color: '#f59e0b' }, { name: 'Moyen', value: quarantineItems.filter(i => i.severity === 'medium').length, color: '#eab308' }, { name: 'Faible', value: quarantineItems.filter(i => i.severity === 'low').length, color: '#22d3ee' }].filter(d => d.value > 0)} height={320} />
                  </div>
                </div>
              )}
              {selectedCard === 'activeBlocks' && (
                <div className="space-y-3">
                  <p>Blocages de pare-feu actifs :</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{blockedIPs.length}</span>
                    <span className="text-sm text-gray-500">IP bloquées</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{blockedIPs.filter(b => b.direction === 'inbound').length}</span>
                    <span className="text-sm text-gray-500">entrantes</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-red-400">{blockedIPs.filter(b => b.direction === 'outbound').length}</span>
                    <span className="text-sm text-gray-500">sortantes</span>
                  </div>
                  <div className="h-64 w-full">
                    <BarChartComponent data={[{ name: 'Entrantes', value: blockedIPs.filter(b => b.direction === 'inbound').length }, { name: 'Sortantes', value: blockedIPs.filter(b => b.direction === 'outbound').length }].filter(d => d.value > 0)} xKey="name" bars={[{ key: 'value', label: 'IP bloquées', color: '#ef4444' }]} height={320} />
                  </div>
                </div>
              )}
            </div>
          </Modal>
        )}
      </div>
    </div>
  )
}

