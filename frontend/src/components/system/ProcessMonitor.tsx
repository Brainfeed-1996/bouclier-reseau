import { useCallback, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity, Cpu, MemoryStick, Search, Loader2, RotateCcw } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/hooks/useTranslation'
import { Button, Badge, Input } from '@/components/ui'
import { useProcesses } from '@/context/AppContext'
import { useToast } from '@/hooks/useToast'
import { formatBytes, formatPercent } from '@/utils/formatters'
import type { ProcessInfo } from '@/types'

interface ProcessMonitorProps {
  className?: string
}

type ProcessSortKey = 'pid' | 'name' | 'cpu' | 'memory' | 'activeConnections' | 'status'

type BadgePropsVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

interface ThreatConfig {
  variant: BadgePropsVariant
  labelKey: string
  color: string
}

const THREAT_CONFIG: Record<ProcessInfo['threatLevel'], ThreatConfig> = {
  safe: { variant: 'success', labelKey: 'processMonitor.threat.safe', color: '#22c55e' },
  suspicious: { variant: 'warning', labelKey: 'processMonitor.threat.suspicious', color: '#f59e0b' },
  malicious: { variant: 'danger', labelKey: 'processMonitor.threat.malicious', color: '#ef4444' },
  unknown: { variant: 'neutral', labelKey: 'processMonitor.threat.unknown', color: '#64748b' },
}

export function ProcessMonitor({ className }: ProcessMonitorProps = {}) {
  const { t } = useTranslation()
  const { processes, setProcesses } = useProcesses()
  const { success: toastSuccess, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<ProcessSortKey>('cpu')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [refreshing, setRefreshing] = useState(false)

  const getSortValue = useCallback((p: ProcessInfo, key: ProcessSortKey): string | number => {
    switch (key) {
      case 'pid': return p.pid
      case 'name': return p.name
      case 'cpu': return p.cpuUsage
      case 'memory': return p.memoryUsage
      case 'activeConnections': return p.activeConnections
      case 'status': return p.status
    }
  }, [])

  const sorted = useMemo(() => {
    return [...processes].sort((a, b) => {
      let av: string | number = getSortValue(a, sortKey)
      let bv: string | number = getSortValue(b, sortKey)
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [processes, sortKey, sortDir, getSortValue])

  const filtered = useMemo(
    () =>
      sorted.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.path.toLowerCase().includes(search.toLowerCase()) ||
          String(p.pid).includes(search),
      ),
    [sorted, search],
  )

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const response = await fetch('/api/system/processes')
      if (response.ok) {
        const data = await response.json() as { processes: ProcessInfo[] }
        const next: ProcessInfo[] = (data.processes ?? []).map((p) => ({
          ...p,
          threatLevel: (p.threatLevel ?? 'unknown') as ProcessInfo['threatLevel'],
          status: (p.status ?? 'running') as ProcessInfo['status'],
        }))
        setProcesses(next)
        toastSuccess(t('processMonitor.toast.refreshed', { count: next.length }))
      }
    } catch (error) {
      toastError(error instanceof Error ? error.message : t('processMonitor.toast.refreshFailed'))
    } finally {
      setRefreshing(false)
    }
  }

  const totalCPU = useMemo(() => filtered.reduce((s, p) => s + p.cpuUsage, 0), [filtered])
  const totalMem = useMemo(() => filtered.reduce((s, p) => s + p.memoryUsage, 0), [filtered])
  const totalConn = useMemo(() => filtered.reduce((s, p) => s + p.activeConnections, 0), [filtered])
  const threatCount = useMemo(() => filtered.filter((p) => p.threatLevel === 'malicious').length, [filtered])

  const sortLabel = (key: ProcessSortKey) => {
    const labels: Record<ProcessSortKey, string> = {
      pid: 'processMonitor.columns.pid',
      name: 'processMonitor.columns.name',
      cpu: 'processMonitor.columns.cpu',
      memory: 'processMonitor.columns.memory',
      activeConnections: 'processMonitor.columns.activeConnections',
      status: 'processMonitor.columns.status',
    }
    return t(labels[key])
  }

  const headerClass = (key: ProcessSortKey) =>
    clsx(
      'cursor-pointer select-none transition-colors',
      sortKey === key
        ? sortDir === 'asc'
          ? 'text-shield-blue-400'
          : 'text-shield-red-400'
        : 'text-gray-400 hover:text-white',
    )

  return (
    <div className={clsx('space-y-4', className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-shield-blue-500/15 border border-shield-blue-500/30 flex items-center justify-center">
            <Activity className="w-5 h-5 text-shield-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{t('processMonitor.title')}</h3>
            <p className="text-xs text-gray-400">{t('processMonitor.subtitle')}</p>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('processMonitor.searchPlaceholder')}
            leftIcon={<Search className="w-4 h-4 text-gray-500" />}
            className="w-full sm:w-80"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            leftIcon={<RotateCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            {t('common.refresh')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Badge variant="info" size="sm">
          {t('processMonitor.badge.total', { count: filtered.length })}
        </Badge>
        <Badge variant={threatCount > 0 ? 'danger' : 'success'} size="sm">
          {t('processMonitor.badge.threats', { count: threatCount })}
        </Badge>
        <Badge variant="warning" size="sm">
          {t('processMonitor.badge.cpu', { value: totalCPU.toFixed(1) })}%
        </Badge>
        <Badge variant="info" size="sm">
          {t('processMonitor.badge.connections', { count: totalConn })}
        </Badge>
      </div>

      <div className="rounded-xl border border-border-light/50 bg-background-card/50 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 border-b border-border-light/50 bg-white/5">
              <th
                className={clsx('text-left py-3 px-4 font-medium', headerClass('pid'))}
                onClick={() => {
                  setSortDir(sortKey === 'pid' ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc')
                  setSortKey('pid')
                }}
              >
                {sortLabel('pid')} {sortKey === 'pid' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                className={clsx('text-left py-3 px-4 font-medium', headerClass('name'))}
                onClick={() => {
                  setSortDir(sortKey === 'name' ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc')
                  setSortKey('name')
                }}
              >
                {sortLabel('name')} {sortKey === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                className={clsx('text-left py-3 px-4 font-medium', headerClass('cpu'))}
                onClick={() => {
                  setSortDir(sortKey === 'cpu' ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc')
                  setSortKey('cpu')
                }}
              >
                {sortLabel('cpu')} {sortKey === 'cpu' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                className={clsx('text-left py-3 px-4 font-medium', headerClass('memory'))}
                onClick={() => {
                  setSortDir(sortKey === 'memory' ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc')
                  setSortKey('memory')
                }}
              >
                {sortLabel('memory')} {sortKey === 'memory' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                className={clsx('text-left py-3 px-4 font-medium', headerClass('activeConnections'))}
                onClick={() => {
                  setSortDir(sortKey === 'activeConnections' ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc')
                  setSortKey('activeConnections')
                }}
              >
                {sortLabel('activeConnections')} {sortKey === 'activeConnections' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="text-left py-3 px-4 font-medium">{t('processMonitor.columns.threat')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('processMonitor.columns.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-gray-500">
                  <Activity className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p>{t('processMonitor.empty')}</p>
                </td>
              </tr>
            ) : (
              filtered.map((process) => {
                const threat = THREAT_CONFIG[process.threatLevel]
                const statusColor =
                  process.status === 'running' ? '#22c55e' : process.status === 'sleeping' ? '#f59e0b' : '#64748b'
                return (
                  <motion.tr
                    key={String(process.pid)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-b border-border-light/50 bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-gray-400">{process.pid}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                          <Cpu className="w-3 h-3 text-gray-400" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-white truncate">{process.name}</span>
                          <span className="text-[10px] text-gray-500 truncate">{process.path}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-white">{process.cpuUsage.toFixed(1)}%</span>
                        <div className="w-24 h-1.5 bg-gray-700/50 rounded-full overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              background:
                                process.cpuUsage > 80 ? '#ef4444' : process.cpuUsage > 50 ? '#f59e0b' : '#22c55e',
                              width: `${Math.min(100, process.cpuUsage)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-white">{formatBytes(process.memoryUsage)}</span>
                        <span className="text-xs text-gray-500">({formatPercent(process.memoryPercent)})</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-white">{process.activeConnections}</td>
                    <td className="py-3 px-4">
                      <Badge variant={threat.variant as BadgePropsVariant} size="sm">
                        {t(threat.labelKey)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={clsx('w-2 h-2 rounded-full', statusColor === '#22c55e' ? 'bg-shield-green-400' : statusColor === '#f59e0b' ? 'bg-shield-amber-400' : 'bg-gray-500')}
                        />
                        <span className="text-[10px] text-gray-400 capitalize">{process.status}</span>
                      </div>
                    </td>
                  </motion.tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && search.length > 0 && (
        <div className="text-center py-4 text-gray-500 text-sm">{t('processMonitor.noResults')}</div>
      )}
    </div>
  )
}

export default ProcessMonitor
