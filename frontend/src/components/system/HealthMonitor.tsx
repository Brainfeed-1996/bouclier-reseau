import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Cpu, HardDrive, MemoryStick, AlertTriangle, CheckCircle, TrendingUp, TrendingDown } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/hooks/useTranslation'
import { Tooltip } from '@/components/ui/Tooltip'
import { useApp } from '@/context/AppContext'
import { formatBytes } from '@/utils/formatters'

interface HealthMetric {
  label: string
  value: number
  max: number
  unit: string
  icon: React.ReactNode
  color: string
  bgColor: string
  borderColor: string
  warningThreshold: number
  criticalThreshold: number
  helpKey: string
  description: string
}

export function HealthMonitor({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const { state, fetchSystemHealth } = useApp()
  const health = state.systemHealth
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchSystemHealth()
    setIsLoading(false)
    const interval = setInterval(() => {
      fetchSystemHealth()
    }, 10000)
    return () => clearInterval(interval)
  }, [fetchSystemHealth])

  const metrics: HealthMetric[] = [
    {
      label: t('systemHealth.cpu'),
      value: health?.cpu_percent ?? 0,
      max: 100,
      unit: '%',
      icon: <Cpu className="w-5 h-5" />,
      color: 'text-shield-blue-400',
      bgColor: 'bg-shield-blue-500/10',
      borderColor: 'border-shield-blue-500/20',
      warningThreshold: 80,
      criticalThreshold: 90,
      helpKey: 'systemHealth.cpuHelp',
      description: t('systemHealth.cpuDesc'),
    },
    {
      label: t('systemHealth.memory'),
      value: health?.memory.percent ?? 0,
      max: 100,
      unit: '%',
      icon: <MemoryStick className="w-5 h-5" />,
      color: 'text-shield-green-400',
      bgColor: 'bg-shield-green-500/10',
      borderColor: 'border-shield-green-500/20',
      warningThreshold: 80,
      criticalThreshold: 90,
      helpKey: 'systemHealth.memoryHelp',
      description: t('systemHealth.memoryDesc'),
    },
    {
      label: t('systemHealth.disk'),
      value: health?.disk.percent ?? 0,
      max: 100,
      unit: '%',
      icon: <HardDrive className="w-5 h-5" />,
      color: 'text-shield-amber-400',
      bgColor: 'bg-shield-amber-500/10',
      borderColor: 'border-shield-amber-500/20',
      warningThreshold: 80,
      criticalThreshold: 90,
      helpKey: 'systemHealth.diskHelp',
      description: t('systemHealth.diskDesc'),
    },
  ]

  const getStatus = (value: number, warning: number, critical: number) => {
    if (value >= critical) return 'critical'
    if (value >= warning) return 'warning'
    return 'normal'
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-shield-red-400 animate-pulse" />
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-shield-amber-400" />
      default:
        return <CheckCircle className="w-4 h-4 text-shield-green-400" />
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'critical':
        return t('systemHealth.status.critical')
      case 'warning':
        return t('systemHealth.status.warning')
      default:
        return t('systemHealth.status.normal')
    }
  }

  const uptime = health?.uptime_seconds ?? 0
  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  if (isLoading && !health) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading system health">
        {metrics.map((_, i) => (
          <div key={i} className="glass rounded-xl p-4 animate-pulse">
            <div className="h-4 w-1/4 bg-gray-700 rounded mb-2" />
            <div className="h-2 w-full bg-gray-700 rounded-full">
              <div className="h-full w-1/2 bg-gray-600 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={clsx('space-y-3', compact && 'space-y-2')}>
      {metrics.map((metric, index) => {
        const status = getStatus(metric.value, metric.warningThreshold, metric.criticalThreshold)
        const isAlert = status !== 'normal'
        const progressColor = status === 'critical' ? 'bg-shield-red-500' : status === 'warning' ? 'bg-shield-amber-500' : metric.color.replace('text-', 'bg-')

        return (
          <Tooltip
            key={metric.label}
            title={metric.helpKey ? t(metric.helpKey) : metric.label}
            description={metric.description}
            position="top"
            delay={300}
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={clsx(
                'relative glass rounded-xl p-4 transition-all duration-300',
                isAlert && 'border-l-4 animate-pulse-subtle',
                status === 'critical' && 'border-l-shield-red-500',
                status === 'warning' && 'border-l-shield-amber-500',
                status === 'normal' && 'border-l-shield-green-500',
                compact && 'p-3'
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', metric.bgColor, metric.borderColor)}>
                    {metric.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={clsx('font-medium text-white truncate', compact && 'text-sm')}>{metric.label}</span>
                      {isAlert && (
                        <motion.span
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          className={clsx(
                            'px-1.5 py-0.5 rounded text-[10px] font-medium uppercase',
                            status === 'critical' && 'bg-shield-red-500/20 text-shield-red-400 border border-shield-red-500/30',
                            status === 'warning' && 'bg-shield-amber-500/20 text-shield-amber-400 border border-shield-amber-500/30'
                          )}
                        >
                          {getStatusLabel(status)}
                        </motion.span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={clsx('font-mono text-lg font-bold', compact && 'text-base')}>
                        {metric.value.toFixed(1)}<span className="text-xs font-normal text-gray-400">{metric.unit}</span>
                      </span>
                      {health && metric.label === t('systemHealth.memory') && (
                        <span className="text-xs text-gray-500">
                          {formatBytes(health.memory.used)} / {formatBytes(health.memory.total)}
                        </span>
                      )}
                      {health && metric.label === t('systemHealth.disk') && (
                        <span className="text-xs text-gray-500">
                          {formatBytes(health.disk.used)} / {formatBytes(health.disk.total)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className={clsx('w-16 h-2 bg-gray-700 rounded-full overflow-hidden', compact && 'w-12')}>
                    <motion.div
                      className={clsx('h-full rounded-full transition-all duration-1000 ease-out', progressColor)}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((metric.value / metric.max) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg" style={{ background: `${metric.color}15`, border: `1px solid ${metric.borderColor.replace('border-', '')}` }}>
                    {getStatusIcon(status)}
                  </div>
                </div>
              </div>
            </motion.div>
          </Tooltip>
        )
      })}

      {health && (
        <Tooltip
          title={t('systemHealth.uptimeHelp')}
          description={t('systemHealth.uptimeDesc')}
          position="top"
          delay={300}
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: metrics.length * 0.1 }}
            className="glass rounded-xl p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-shield-purple-500/10 border border-shield-purple-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-shield-purple-400" />
              </div>
              <div>
                <span className="font-medium text-white">{t('systemHealth.uptime')}</span>
                <div className="text-xs text-gray-400">{t('systemHealth.uptimeDesc')}</div>
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-bold text-shield-purple-400">{formatUptime(uptime)}</span>
              <div className="text-xs text-gray-500">{t('systemHealth.runningSince')}</div>
            </div>
          </motion.div>
        </Tooltip>
      )}
    </div>
  )
}

export default HealthMonitor