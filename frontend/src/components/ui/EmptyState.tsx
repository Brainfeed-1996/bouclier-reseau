import { Shield, Search, Wifi, AlertTriangle, Server, Database, FileText, Globe, Lock, Bell, Inbox, Cloud, Cpu, HardDrive, Monitor, Zap, Box, Eye, RefreshCw } from 'lucide-react'
import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from './Button'
import { twMerge } from 'tailwind-merge'

interface EmptyStateProps {
  variant?: 'default' | 'search' | 'connections' | 'alerts' | 'quarantine' | 'firewall' | 'reports' | 'logs' | 'dns' | 'processes' | 'ports' | 'geo'
  title?: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

type Variant = NonNullable<EmptyStateProps['variant']>

const variantConfigs: Record<Variant, { icon: React.ReactNode; titleKey: string; descriptionKey: string }> = {
  default: {
    icon: <Shield className="w-8 h-8 text-cyan-400/60 drop-shadow-[0_0_12px_rgba(0,255,255,0.25)]" />,
    titleKey: 'emptyState.default.title',
    descriptionKey: 'emptyState.default.description',
  },
  search: {
    icon: <Search className="w-8 h-8 text-gray-500" />,
    titleKey: 'emptyState.search.title',
    descriptionKey: 'emptyState.search.description',
  },
  connections: {
    icon: <Wifi className="w-8 h-8 text-shield-blue-400/60 drop-shadow-[0_0_12px_rgba(59,130,246,0.25)]" />,
    titleKey: 'emptyState.connections.title',
    descriptionKey: 'emptyState.connections.description',
  },
  alerts: {
    icon: <AlertTriangle className="w-8 h-8 text-shield-amber-400/60 drop-shadow-[0_0_12px_rgba(245,158,11,0.25)]" />,
    titleKey: 'emptyState.alerts.title',
    descriptionKey: 'emptyState.alerts.description',
  },
  quarantine: {
    icon: <Box className="w-8 h-8 text-shield-red-400/60 drop-shadow-[0_0_12px_rgba(239,68,68,0.25)]" />,
    titleKey: 'emptyState.quarantine.title',
    descriptionKey: 'emptyState.quarantine.description',
  },
  firewall: {
    icon: <Lock className="w-8 h-8 text-shield-green-400/60 drop-shadow-[0_0_12px_rgba(34,197,94,0.25)]" />,
    titleKey: 'emptyState.firewall.title',
    descriptionKey: 'emptyState.firewall.description',
  },
  reports: {
    icon: <FileText className="w-8 h-8 text-shield-purple-400/60 drop-shadow-[0_0_12px_rgba(168,85,247,0.25)]" />,
    titleKey: 'emptyState.reports.title',
    descriptionKey: 'emptyState.reports.description',
  },
  logs: {
    icon: <Database className="w-8 h-8 text-gray-500" />,
    titleKey: 'emptyState.logs.title',
    descriptionKey: 'emptyState.logs.description',
  },
  dns: {
    icon: <Globe className="w-8 h-8 text-shield-blue-400/60 drop-shadow-[0_0_12px_rgba(59,130,246,0.25)]" />,
    titleKey: 'emptyState.dns.title',
    descriptionKey: 'emptyState.dns.description',
  },
  processes: {
    icon: <Cpu className="w-8 h-8 text-shield-amber-400/60 drop-shadow-[0_0_12px_rgba(245,158,11,0.25)]" />,
    titleKey: 'emptyState.processes.title',
    descriptionKey: 'emptyState.processes.description',
  },
  ports: {
    icon: <Monitor className="w-8 h-8 text-shield-green-400/60 drop-shadow-[0_0_12px_rgba(34,197,94,0.25)]" />,
    titleKey: 'emptyState.ports.title',
    descriptionKey: 'emptyState.ports.description',
  },
  geo: {
    icon: <Globe className="w-8 h-8 text-shield-purple-400/60 drop-shadow-[0_0_12px_rgba(168,85,247,0.25)]" />,
    titleKey: 'emptyState.geo.title',
    descriptionKey: 'emptyState.geo.description',
  },
}

const sizeStyles = {
  sm: 'py-8',
  md: 'py-12',
  lg: 'py-16',
}

const iconSizes = {
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-20 h-20',
}

export function EmptyState({ variant = 'default', title, description, icon, action, className, size = 'md' }: EmptyStateProps) {
  const { t } = useTranslation()
  const config = variantConfigs[variant]

  const displayIcon = icon || config.icon
  const displayTitle = title || t(config.titleKey)
  const displayDescription = description || t(config.descriptionKey)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={twMerge('flex flex-col items-center justify-center text-center', sizeStyles[size], className)}
      role="status"
      aria-live="polite"
    >
      <div className={clsx('rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 flex items-center justify-center mx-auto mb-6 glass', iconSizes[size])}>
        {displayIcon}
      </div>
      {displayTitle && <h3 className="text-lg font-semibold text-white mb-2">{displayTitle}</h3>}
      {displayDescription && <p className="text-sm text-gray-400 max-w-sm mb-6 leading-relaxed">{displayDescription}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  )
}

export function InlineEmptyState({ variant = 'default', title, description, action, className }: Omit<EmptyStateProps, 'size' | 'icon'>) {
  const { t } = useTranslation()
  const config = variantConfigs[variant]

  const displayTitle = title || t(config.titleKey)
  const displayDescription = description || t(config.descriptionKey)

  return (
    <div className={clsx('flex flex-col items-center justify-center py-8 text-center', className)} role="status" aria-live="polite">
      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-3 glass">
        {config.icon}
      </div>
      {displayTitle && <h4 className="text-sm font-medium text-white mb-1">{displayTitle}</h4>}
      {displayDescription && <p className="text-xs text-gray-500 max-w-xs">{displayDescription}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ErrorState({ title, description, action, className, onRetry }: {
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
  onRetry?: () => void
}) {
  const { t } = useTranslation()

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={clsx('flex flex-col items-center justify-center py-12 text-center', className)}
      role="alert"
      aria-live="assertive"
    >
      <div className="w-16 h-16 rounded-2xl bg-shield-red-500/20 border border-shield-red-500/30 flex items-center justify-center mb-6 glass mx-auto">
        <AlertTriangle className="w-8 h-8 text-shield-red-400" />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{title || t('errorState.title')}</h3>
      <p className="text-sm text-gray-400 max-w-sm mb-6 leading-relaxed">{description || t('errorState.description')}</p>
      <div className="flex gap-3">
        {onRetry && (
          <Button variant="primary" size="sm" onClick={onRetry} leftIcon={<RefreshCw className="w-4 h-4" />}>
            {t('errorState.retry')}
          </Button>
        )}
        {action && <div>{action}</div>}
      </div>
    </motion.div>
  )
}

export function LoadingState({ label, size = 'md', className }: { label?: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const spinnerSizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-8 w-8 border-3',
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={clsx('flex flex-col items-center justify-center gap-3 py-8 text-gray-500', className)}
      role="status"
      aria-live="polite"
    >
      <span className={clsx('animate-spin rounded-full border-shield-blue-500/30 border-t-shield-blue-400', spinnerSizes[size])} />
      {label && <span className="text-sm">{label}</span>}
    </motion.div>
  )
}