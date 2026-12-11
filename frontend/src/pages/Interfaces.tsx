import { useEffect, useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Wifi, WifiOff, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, ExternalLink, Download, Upload, Copy, Search, Filter, ChevronUp, ChevronDown, RefreshCw } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/hooks/useTranslation'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, type Column } from '@/components/ui/Table'
import { Tooltip } from '@/components/ui/Tooltip'
import { useApp, useNetworkInterfaces } from '@/context/AppContext'
import { useToast } from '@/hooks/useToast'
import { formatBytes, formatRate } from '@/utils/formatters'
import type { NetworkInterfaceDetail } from '@/types'

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec >= 1e9) return `${(bytesPerSec / 1e9).toFixed(2)} GB/s`
  if (bytesPerSec >= 1e6) return `${(bytesPerSec / 1e6).toFixed(2)} MB/s`
  if (bytesPerSec >= 1e3) return `${(bytesPerSec / 1e3).toFixed(2)} KB/s`
  return `${bytesPerSec.toFixed(0)} B/s`
}

function getValue(iface: NetworkInterfaceDetail, key: string) {
  switch (key) {
    case 'name': return iface.name
    case 'addresses': return iface.addresses.join(', ')
    case 'bytes_sent': return iface.bytes_sent
    case 'bytes_recv': return iface.bytes_recv
    case 'packets_sent': return iface.packets_sent
    case 'packets_recv': return iface.packets_recv
    default: return ''
  }
}

export default function Interfaces() {
  const { t } = useTranslation()
  const { interfaces, setInterfaces } = useNetworkInterfaces()
  const { state, fetchData, fetchNetworkInterfaces } = useApp()
  const { success: toastSuccess, error: toastError } = useToast()

  const [search, setSearch] = useState('')
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'bytes_sent', direction: 'desc' })
  const [isRefreshing, setIsRefreshing] = useState(false)

  const filteredInterfaces = useMemo(() => {
    let result = [...interfaces]

    if (search) {
      const lowerSearch = search.toLowerCase()
      result = result.filter(i =>
        i.name.toLowerCase().includes(lowerSearch) ||
        i.addresses.some(addr => addr.toLowerCase().includes(lowerSearch))
      )
    }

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
  }, [interfaces, search, sortConfig])

  const handleSort = useCallback((key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await fetchNetworkInterfaces()
      toastSuccess(t('interfaces.toast.refreshed'))
    } catch {
      toastError(t('interfaces.toast.refreshFailed'))
    } finally {
      setIsRefreshing(false)
    }
  }, [fetchNetworkInterfaces, toastSuccess, toastError, t])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toastSuccess(t('interfaces.toast.copied'))
  }

  const columns: Column<NetworkInterfaceDetail>[] = [
    {
      key: 'name',
      header: t('interfaces.table.name'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.name')} description="Nom de l'interface réseau (ex. Ethernet, Wi-Fi, Loopback)." position="top">
          <div className="font-medium text-white flex items-center gap-2">
            <span className={clsx('w-2 h-2 rounded-full', row.name.toLowerCase().includes('loopback') || row.name.toLowerCase().includes('lo') ? 'bg-gray-500' : 'bg-shield-green-400')} />
            {row.name}
          </div>
        </Tooltip>
      ),
      sortable: true,
    },
    {
      key: 'addresses',
      header: t('interfaces.table.addresses'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.addresses')} description="Adresses IP assignées à cette interface (IPv4 et IPv6)." position="top">
          <div className="flex flex-wrap gap-1">
            {row.addresses.map((addr, idx) => (
              <span key={idx} className="font-mono text-xs text-shield-blue-400 bg-shield-blue-500/10 px-2 py-0.5 rounded border border-shield-blue-500/20">
                {addr}
              </span>
            ))}
            {row.addresses.length === 0 && <span className="text-gray-500 text-sm">—</span>}
          </div>
        </Tooltip>
      ),
    },
    {
      key: 'bytes_sent',
      header: t('interfaces.table.bytesSent'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.bytesSent')} description="Total d'octets envoyés depuis le démarrage de l'interface." position="top">
          <div className="font-mono text-white text-right">
            <div>{formatBytes(row.bytes_sent)}</div>
            <div className="text-xs text-gray-400">↑ {formatSpeed(row.bytes_sent / Math.max(1, (state.systemHealth?.uptime_seconds ?? 1)))}</div>
          </div>
        </Tooltip>
      ),
      sortable: true,
    },
    {
      key: 'bytes_recv',
      header: t('interfaces.table.bytesReceived'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.bytesReceived')} description="Total d'octets reçus depuis le démarrage de l'interface." position="top">
          <div className="font-mono text-white text-right">
            <div>{formatBytes(row.bytes_recv)}</div>
            <div className="text-xs text-gray-400">↓ {formatSpeed(row.bytes_recv / Math.max(1, (state.systemHealth?.uptime_seconds ?? 1)))}</div>
          </div>
        </Tooltip>
      ),
      sortable: true,
    },
    {
      key: 'packets_sent',
      header: t('interfaces.table.packetsSent'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.packetsSent')} description="Nombre de paquets envoyés." position="top">
          <span className="font-mono text-white">{row.packets_sent.toLocaleString()}</span>
        </Tooltip>
      ),
      sortable: true,
    },
    {
      key: 'packets_recv',
      header: t('interfaces.table.packetsReceived'),
      accessor: (row) => (
        <Tooltip title={t('interfaces.table.packetsReceived')} description="Nombre de paquets reçus." position="top">
          <span className="font-mono text-white">{row.packets_recv.toLocaleString()}</span>
        </Tooltip>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      header: t('interfaces.table.actions'),
      width: '120px',
      accessor: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip title="Copier le nom" description="Copie le nom de l'interface dans le presse-papiers." position="top">
            <Button variant="ghost" size="icon" onClick={() => copyToClipboard(row.name)} aria-label={t('interfaces.table.copyName')}>
              <Copy className="w-4 h-4" />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ]

  const totalSent = useMemo(() => interfaces.reduce((sum, i) => sum + i.bytes_sent, 0), [interfaces])
  const totalRecv = useMemo(() => interfaces.reduce((sum, i) => sum + i.bytes_recv, 0), [interfaces])
  const activeInterfaces = useMemo(() => interfaces.filter(i => i.addresses.some(a => !a.startsWith('127.') && !a.startsWith('::1'))).length, [interfaces])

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
              <Wifi className="w-6 h-6 text-white" />
            </motion.div>
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                {t('interfaces.title')}
                <Badge variant="info" size="sm" pulse>{t('interfaces.countBadge', { count: interfaces.length })}</Badge>
              </h2>
              <p className="text-gray-400">{t('interfaces.activeDisplayed', { active: activeInterfaces, displayed: filteredInterfaces.length })}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72 flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Tooltip title="Rechercher" description="Filtre les interfaces par nom ou adresse IP." position="top">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('interfaces.search.placeholder')}
                className="pl-9"
              />
            </Tooltip>
          </div>
          <Tooltip title="Actualiser" description="Recharge la liste des interfaces et les compteurs de trafic." position="top">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} aria-label={t('common.refresh')}>
              <RefreshCw className={clsx('w-4 h-4 mr-1', isRefreshing && 'animate-spin')} /> Actualiser
            </Button>
          </Tooltip>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="glass" padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-shield-blue-500/20 border border-shield-blue-500/30 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-shield-blue-400" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase tracking-wider">{t('interfaces.stats.totalSent')}</span>
            <div className="mt-0.5 font-mono font-bold text-white">{formatBytes(totalSent)}</div>
          </div>
        </Card>
        <Card variant="glass" padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-shield-green-500/20 border border-shield-green-500/30 flex items-center justify-center">
            <TrendingDown className="w-5 h-5 text-shield-green-400" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase tracking-wider">{t('interfaces.stats.totalReceived')}</span>
            <div className="mt-0.5 font-mono font-bold text-white">{formatBytes(totalRecv)}</div>
          </div>
        </Card>
        <Card variant="glass" padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-shield-amber-500/20 border border-shield-amber-500/30 flex items-center justify-center">
            <Wifi className="w-5 h-5 text-shield-amber-400" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase tracking-wider">{t('interfaces.stats.active')}</span>
            <div className="mt-0.5 font-mono font-bold text-white">{activeInterfaces}</div>
          </div>
        </Card>
        <Card variant="glass" padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-shield-purple-500/20 border border-shield-purple-500/30 flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5 text-shield-purple-400" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase tracking-wider">{t('interfaces.stats.total')}</span>
            <div className="mt-0.5 font-mono font-bold text-white">{formatBytes(totalSent + totalRecv)}</div>
          </div>
        </Card>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card variant="glass" padding="none" className="overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table
                data={filteredInterfaces}
                columns={columns}
                keyAccessor={(row) => row.name}
                sortable
                onSort={handleSort}
                sortConfig={sortConfig}
                emptyMessage={t('interfaces.table.empty')}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}