import { motion } from 'framer-motion'
import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, Bell, Download, Save, X } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { useTheme } from '@/hooks'
import { useTranslation } from '@/hooks/useTranslation'
import { useConnections } from '@/hooks'
import { useAlerts } from '@/hooks'
import { Button } from './Button'
import { Badge } from './Badge'
import { HelpTooltip } from './HelpTooltip'
import { Tooltip } from './Tooltip'
import { toast } from 'react-hot-toast'
import type { NetworkConnection } from '@/types'

interface NavbarProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  breadcrumbs?: { label: string; path?: string }[]
  onMenuToggle?: () => void
}

const RECENT_ALERTS_LIMIT = 8

function formatAlertTime(timestamp: Date): string {
  try {
    return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function escapeCsv(value: unknown): string {
  const string = String(value ?? '')
  if (/[",\n\r]/.test(string)) {
    return `"${string.replace(/"/g, '""')}"`
  }
  return string
}

export function Navbar({ title, subtitle, actions, breadcrumbs, onMenuToggle }: NavbarProps) {
  const { theme, toggleTheme, isDark } = useTheme()
  const { t } = useTranslation()
  const { connections } = useConnections()
  const { alerts, stats, handleAcknowledge, handleAcknowledgeAll } = useAlerts()
  const unreadCount = stats.unacknowledged
  const criticalCount = stats.critical
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv')

  const recentAlerts = [...alerts]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, RECENT_ALERTS_LIMIT)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotificationsOpen(false)
        setExportOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleExport = () => {
    if (connections.length === 0) {
      toast.error(t('components.export.noData'))
      setExportOpen(false)
      return
    }
    const headers = [
      'ID', 'Process', 'PID', 'Local Address', 'Local Port', 'Remote Address', 'Remote Port',
      'Protocol', 'State', 'Direction', 'Bytes Sent', 'Bytes Received', 'Start Time', 'Last Activity',
      'Threat Level',
    ] as const
    const row = (c: NetworkConnection) => [
      c.id, c.processName, c.pid, c.localAddress, c.localPort, c.remoteAddress, c.remotePort,
      c.protocol, c.state, c.direction, c.bytesSent, c.bytesReceived,
      c.startTime.toISOString(), c.lastActivity.toISOString(), c.threatLevel,
    ]

    const stamp = new Date().toISOString().slice(0, 13).replace(/:/g, '-')
    const baseName = `bouclier-connections-${stamp}`

    if (exportFormat === 'json') {
      const payload = connections.map((c) => {
        const values = row(c)
        const object: Record<string, unknown> = {}
        headers.forEach((h, i) => { object[h] = values[i] })
        return object
      })
      const content = JSON.stringify(payload, null, 2)
      downloadBlob(content, 'application/json', `${baseName}.json`)
    } else {
      const lines = [headers.join(','), ...connections.map((c) => row(c).map(escapeCsv).join(','))]
      const content = lines.join('\n')
      downloadBlob(content, 'text/csv;charset=utf-8', `${baseName}.csv`)
    }

    setExportOpen(false)
    toast.success(t('components.export.exported', { count: connections.length }))
  }

  const downloadBlob = (content: string, type: string, fileName: string) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  const handleAcknowledgeAllAlerts = () => {
    handleAcknowledgeAll()
    setNotificationsOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 glass-strong border-b border-border-light/50">
      <div className="flex items-center justify-between h-16 px-6">
        <div className="flex items-center gap-4">
          {onMenuToggle && (
            <HelpTooltip
              title="components.sidebar.toggle"
              shortcut="Menu"
              position="bottom"
              description="components.sidebar.toggleDescription"
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={onMenuToggle}
                aria-label={t('components.sidebar.toggle')}
                className="md:hidden"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </HelpTooltip>
          )}
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-2 text-sm hidden sm:flex" aria-label={t('navigation.breadcrumb')}>
              {breadcrumbs.map((crumb, index) => (
                <Fragment key={crumb.label}>
                  {index > 0 && <span className="text-gray-500">/</span>}
                  {crumb.path ? (
                    <Link to={crumb.path} className="text-gray-400 hover:text-white transition-colors">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-white font-medium">{crumb.label}</span>
                  )}
                </Fragment>
              ))}
            </nav>
          )}
          <div>
            <h1 className="text-xl font-semibold text-white">{title}</h1>
            {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {actions}

          <ExportButton
            format={exportFormat}
            onFormatChange={setExportFormat}
            open={exportOpen}
            onOpenChange={setExportOpen}
            onExport={handleExport}
            disabled={connections.length === 0}
          />

          <NotificationBell
            criticalCount={criticalCount}
            unreadCount={unreadCount}
            open={notificationsOpen}
            onOpenChange={setNotificationsOpen}
            alerts={recentAlerts}
            onAcknowledge={handleAcknowledge}
            onAcknowledgeAll={handleAcknowledgeAllAlerts}
          />

          <Tooltip title="Changer le thème" description="Bascule entre le mode clair et sombre de l'interface.">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={isDark ? t('common.light') : t('common.dark')}>
              {theme === 'dark' || (theme === 'system' && isDark) ? (
                <span className="text-[1.2rem]">🌙</span>
              ) : (
                <span className="text-[1.2rem]">☀️</span>
              )}
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  )
}

interface ExportButtonProps {
  format: 'csv' | 'json'
  onFormatChange: (format: 'csv' | 'json') => void
  open: boolean
  onOpenChange: (open: boolean) => void
  onExport: () => void
  disabled?: boolean
}

function ExportButton({ format, onFormatChange, open, onOpenChange, onExport, disabled = false }: ExportButtonProps) {
  const { t } = useTranslation()
  return (
    <div className="relative inline-block">
      <HelpTooltip
        title="components.export.title"
        shortcut="Ctrl+E"
        description="components.export.description"
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(!open)}
          disabled={disabled}
          aria-label={t('components.export.title')}
          aria-expanded={open}
        >
          <Download className="w-5 h-5" />
        </Button>
      </HelpTooltip>
      {open && !disabled && (
        <NotificationPanel
          open
          onClose={() => onOpenChange(false)}
          title={t('components.export.title')}
          subtitle={t('components.export.format')}
        >
          <div className="space-y-2 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">CSV</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onFormatChange('csv')}
                className={clsx(format === 'csv' ? 'bg-shield-blue-500/20 text-shield-blue-400' : 'text-gray-400 hover:text-white')}
              >
                <Save className="w-4 h-4" /> {format === 'csv' ? t('common.selected') : ''}
              </Button>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">JSON</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onFormatChange('json')}
                className={clsx(format === 'json' ? 'bg-shield-blue-500/20 text-shield-blue-400' : 'text-gray-400 hover:text-white')}
              >
                <Save className="w-4 h-4" /> {format === 'json' ? t('common.selected') : ''}
              </Button>
            </div>
            <div className="pt-3 border-t border-border-dark/50">
              <Button variant="primary" size="sm" fullWidth onClick={onExport}>
                {t('components.export.exportAction')}
              </Button>
            </div>
          </div>
        </NotificationPanel>
      )}
    </div>
  )
}

interface NotificationBellProps {
  criticalCount: number
  unreadCount: number
  open: boolean
  onOpenChange: (open: boolean) => void
  alerts: { id: string; title: string; message: string; source: string; severity: string; timestamp: Date; acknowledged: boolean; dismissed: boolean }[]
  onAcknowledge: (id: string) => void
  onAcknowledgeAll: () => void
}

function NotificationBell({ criticalCount, unreadCount, open, onOpenChange, alerts, onAcknowledge, onAcknowledgeAll }: NotificationBellProps) {
  const { t } = useTranslation()
  const hasCritical = criticalCount > 0
  const badgeCount = hasCritical ? criticalCount : unreadCount

  return (
    <div className="relative inline-block">
      <HelpTooltip
        title={hasCritical ? t('components.notifications.criticalAlerts', { count: criticalCount }) : t('components.notifications.bell')}
        shortcut="Ctrl+."
        description={hasCritical ? t('components.notifications.criticalAlertsDescription') : t('components.notifications.notificationsDescription')}
      >
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onOpenChange(!open)}
          aria-label={t('components.notifications.bell')}
          aria-expanded={open}
          className="relative"
        >
          <Bell className={clsx('w-5 h-5', hasCritical && 'animate-pulse-glow-red text-red-400')} />
          {badgeCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-bold border border-white/20">
              <Badge variant={hasCritical ? 'danger' : 'info'} size="sm" className="!px-1.5 !py-0.5 text-[10px]" pulse>
                {badgeCount > 9 ? '9+' : badgeCount}
              </Badge>
            </span>
          )}
        </Button>
      </HelpTooltip>
      {open && (
        <NotificationPanel
          open
          onClose={() => onOpenChange(false)}
          title={t('components.notifications.recentAlerts')}
          subtitle={t('components.notifications.clickToAcknowledge')}
        >
          <div className="p-2">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <span className="text-gray-500 text-sm">{t('components.notifications.noAlerts')}</span>
              </div>
            ) : (
              <div className="divide-y divide-border-dark/50">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    onClick={() => onAcknowledge(alert.id)}
                    className={clsx(
                      'flex items-center justify-between gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors cursor-pointer group',
                      alert.severity === 'critical' && 'border-l-2 border-l-red-500 bg-red-500/5',
                    )}
                    role="button"
                    tabIndex={-1}
                    aria-label={`${alert.title}, ${alert.severity}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span
                          className={clsx(
                            'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-bold border',
                            alert.severity === 'critical' ? 'bg-red-900/30 text-red-400 border-red-500/40' :
                            alert.severity === 'warning' ? 'bg-amber-900/30 text-amber-400 border-amber-500/40' :
                            'bg-cyan-900/30 text-cyan-400 border-cyan-500/40',
                          )}
                        >
                          {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                        </span>
                        {!alert.acknowledged && !alert.dismissed && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-white truncate">{alert.title}</h3>
                      <p className="text-xs text-gray-400 truncate">{alert.source}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-gray-500">{formatAlertTime(alert.timestamp)}</span>
                      {!alert.acknowledged && !alert.dismissed && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onAcknowledge(alert.id) }} aria-label={t('common.acknowledge')}>
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="px-4 py-3 border-t border-border-dark/50">
            <Button variant="secondary" size="sm" fullWidth onClick={onAcknowledgeAll}>
              {t('components.notifications.acknowledgeAll')}
            </Button>
          </div>
        </NotificationPanel>
      )}
    </div>
  )
}

interface NotificationPanelProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
}

function NotificationPanel({ open, onClose, title, subtitle, children }: NotificationPanelProps) {
  if (!open) return null
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 400 }}
      className="fixed top-[70px] right-4 z-50 w-80 glass-strong rounded-xl border border-cyan-900/50 shadow-2xl flex flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-4 border-b border-border-dark/50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X className="w-4 h-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </motion.div>
  )
}
