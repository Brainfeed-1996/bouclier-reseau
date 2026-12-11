import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Wifi, WifiOff, Server, Cpu, Globe, Shield, AlertTriangle,
  Upload, Download, ExternalLink, MapPin, Clock, Info, ChevronDown, ChevronUp
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { fr as frLocale, enUS as enLocale } from 'date-fns/locale'
import { Card } from '@/components/ui/Card'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import type { NetworkConnection } from '@/types'

interface ConnectionCardProps {
  connection: NetworkConnection
  onClick?: () => void
  showDetails?: boolean
  compact?: boolean
}

const protocolColors = {
  TCP: 'text-shield-blue-400 bg-shield-blue-500/10 border-shield-blue-500/20',
  UDP: 'text-shield-green-400 bg-shield-green-500/10 border-shield-green-500/20',
  TCP6: 'text-shield-amber-400 bg-shield-amber-500/10 border-shield-amber-500/20',
  UDP6: 'text-shield-amber-400 bg-shield-amber-500/10 border-shield-amber-500/20',
}

const stateColors = {
  ESTABLISHED: 'text-shield-green-400',
  LISTENING: 'text-shield-blue-400',
  SYN_SENT: 'text-shield-amber-400',
  SYN_RECV: 'text-shield-amber-400',
  FIN_WAIT: 'text-gray-400',
  TIME_WAIT: 'text-gray-400',
  CLOSE_WAIT: 'text-shield-red-400',
  CLOSED: 'text-gray-500',
  UNKNOWN: 'text-gray-500',
}

const threatColors = {
  safe: 'text-shield-green-400',
  suspicious: 'text-shield-amber-400',
  malicious: 'text-shield-red-400',
  unknown: 'text-gray-400',
}

export function ConnectionCard({
  connection,
  onClick,
  showDetails = true,
  compact = false,
}: ConnectionCardProps) {
  const { t, i18n } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const protocolColor = protocolColors[connection.protocol] || protocolColors.TCP
  const stateColor = stateColors[connection.state] || stateColors.UNKNOWN
  const threatColor = threatColors[connection.threatLevel]

  const formatBytes = (bytes: number) => {
    if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
    if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`
    if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(2)} KB`
    return `${bytes} B`
  }

  const formatRate = (bytes: number, seconds: number) => {
    const rate = seconds > 0 ? bytes / seconds : 0
    return formatBytes(rate) + '/s'
  }

  const duration = connection.lastActivity.getTime() - connection.startTime.getTime()
  const upRate = formatRate(connection.bytesSent, duration / 1000)
  const downRate = formatRate(connection.bytesReceived, duration / 1000)

  if (compact) {
    return (
      <motion.div
        className={clsx('flex items-center gap-3 p-3 glass rounded-xl transition-all', onClick && 'cursor-pointer hover:bg-white/5')}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={onClick}
      >
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', protocolColor.replace('text-', 'bg-').replace('border-', ''))}>
          {connection.direction === 'inbound' ? <Wifi className="w-5 h-5" /> : <ExternalLink className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-white truncate">{connection.processName}</span>
            <Badge variant="neutral" size="sm">{connection.protocol}</Badge>
            <StatusBadge status={connection.state === 'ESTABLISHED' ? 'online' : connection.state === 'CLOSED' ? 'offline' : 'connecting'} />
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="truncate">{connection.localAddress}:{connection.localPort}</span>
            <span className="text-shield-blue-400">{connection.direction === 'inbound' ? '←' : '→'}</span>
            <span className="truncate">{connection.remoteAddress}:{connection.remotePort}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-shield-green-400">↑ {upRate}</div>
          <div className="text-xs text-shield-blue-400">↓ {downRate}</div>
        </div>
      </motion.div>
    )
  }

  return (
    <Card
      className={clsx('relative overflow-hidden', onClick && 'cursor-pointer hover:shadow-glow-blue')}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <motion.div
            className={clsx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', protocolColor.replace('text-', 'bg-').replace('border-', ''))}
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            {connection.direction === 'inbound' ? (
              <Wifi className="w-6 h-6" />
            ) : (
              <ExternalLink className="w-6 h-6" />
            )}
          </motion.div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <motion.span
                className="font-semibold text-white truncate"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                {connection.processName}
              </motion.span>
              <Tooltip title="Protocole" description="Protocole de transport de la connexion (TCP, UDP, etc.)." position="top">
                <Badge variant="neutral" className={protocolColor} size="sm">
                  {connection.protocol}
                </Badge>
              </Tooltip>
              <Tooltip title="État de la connexion" description="État actuel de la connexion (Établi, Fermé, En écoute, Connectant, etc.)." position="top">
                <StatusBadge
                status={
                  connection.state === 'ESTABLISHED' ? 'online' :
                  connection.state === 'CLOSED' ? 'offline' : 'connecting'
                }
                   label={t(`network.states.${connection.state}`, { defaultValue: connection.state })}
                />
              </Tooltip>
              <Tooltip title="Niveau de menace" description="Niveau de risque évalué pour cette connexion : sûr, suspect ou malveillant." position="top">
                <Badge variant={connection.threatLevel === 'safe' ? 'success' : connection.threatLevel === 'suspicious' ? 'warning' : connection.threatLevel === 'malicious' ? 'danger' : 'neutral'} size="sm">
                   {t(`network.connectionTable.threatLevel.${connection.threatLevel}`, { defaultValue: connection.threatLevel.charAt(0).toUpperCase() + connection.threatLevel.slice(1) })}
                </Badge>
              </Tooltip>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-400 mt-1 flex-wrap">
              <span className="font-mono truncate max-w-[300px]">
                {connection.localAddress}:{connection.localPort}
              </span>
              <span className={clsx('text-lg', connection.direction === 'inbound' ? 'text-shield-green-400' : 'text-shield-blue-400')}>
                {connection.direction === 'inbound' ? '←' : '→'}
              </span>
              <span className="font-mono truncate max-w-[300px]">
                {connection.remoteAddress}:{connection.remotePort}
              </span>
              {connection.country && (
                <Tooltip content={`${connection.city || ''}, ${connection.country}`}>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {connection.country}
                  </span>
                </Tooltip>
              )}
              {connection.isp && (
                <Tooltip content={connection.isp}>
                  <span className="flex items-center gap-1">
                    <Server className="w-3 h-3" />
                    {connection.isp.length > 20 ? connection.isp.slice(0, 20) + '...' : connection.isp}
                  </span>
                </Tooltip>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <div className="text-right">
            <div className="text-xs text-gray-400">{t('network.connectionCard.compact.upload')}</div>
            <div className="font-mono text-shield-green-400">{formatBytes(connection.bytesSent)}</div>
            <div className="text-xs text-gray-500">{upRate}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400">{t('network.connectionCard.compact.download')}</div>
            <div className="font-mono text-shield-blue-400">{formatBytes(connection.bytesReceived)}</div>
            <div className="text-xs text-gray-500">{downRate}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400">{t('network.connectionCard.compact.duration')}</div>
             <div className="font-mono text-white">{formatDistanceToNow(connection.startTime, { addSuffix: true, locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })}</div>
          </div>
        </div>
      </div>

      {showDetails && (
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-border-dark/50"
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailItem label={t('network.connectionCard.detail.pid')} value={connection.pid} icon={<Cpu className="w-4 h-4" />} />
                <DetailItem label={t('network.connectionCard.detail.processPath')} value={connection.processPath} icon={<Server className="w-4 h-4" />} />
                 <DetailItem label={t('network.connectionCard.detail.state')} value={t(`network.states.${connection.state}`, { defaultValue: connection.state })} icon={<Info className="w-4 h-4" />} color={stateColor} />
                 <DetailItem label={t('network.connectionCard.detail.threatLevel')} value={t(`network.connectionTable.threatLevel.${connection.threatLevel}`, { defaultValue: connection.threatLevel.charAt(0).toUpperCase() + connection.threatLevel.slice(1) })} icon={<Shield className="w-4 h-4" />} color={threatColor} />
                <DetailItem label={t('network.connectionCard.detail.packetsSent')} value={connection.packetsSent.toLocaleString()} icon={<Upload className="w-4 h-4" />} />
                <DetailItem label={t('network.connectionCard.detail.packetsReceived')} value={connection.packetsReceived.toLocaleString()} icon={<Download className="w-4 h-4" />} />
                 <DetailItem label={t('network.connectionCard.detail.started')} value={format(connection.startTime, 'PPpp', { locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })} icon={<Clock className="w-4 h-4" />} />
                 <DetailItem label={t('network.connectionCard.detail.lastActivity')} value={formatDistanceToNow(connection.lastActivity, { addSuffix: true, locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })} icon={<Clock className="w-4 h-4" />} />
              </div>
              {connection.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {connection.tags.map((tag) => (
                    <Badge key={tag} variant="info" size="sm">{tag}</Badge>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <div className="absolute top-4 right-4 flex items-center gap-1">
        <Tooltip title={isExpanded ? 'Réduire les détails' : 'Développer les détails'} description={isExpanded ? 'Masque les informations détaillées de la connexion.' : 'Affiche les informations détaillées de la connexion : PID, chemin du processus, état, menace, paquets et horodatages.'} position="left">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded) }}
             aria-label={isExpanded ? t('network.connectionCard.collapseDetails') : t('network.connectionCard.expandDetails')}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </Tooltip>
      </div>
    </Card>
  )
}

function DetailItem({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className={clsx('text-gray-400 mt-0.5', color)}>{icon}</span>
      <div>
        <div className="text-xs text-gray-500">{label}</div>
        <div className="text-sm font-mono text-white truncate">{value}</div>
      </div>
    </div>
  )
}