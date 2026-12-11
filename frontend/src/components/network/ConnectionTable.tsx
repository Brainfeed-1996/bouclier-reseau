import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from '@/hooks/useTranslation'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Search, Filter, ChevronUp, ChevronDown, ChevronsUpDown,
  Download, Upload, ExternalLink, Wifi, Shield, AlertTriangle,
  MapPin, Server, Cpu, MoreHorizontal, Globe, Info, HelpCircle
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { fr as frLocale, enUS as enLocale } from 'date-fns/locale'
import { Table, Column } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Input'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tooltip } from '@/components/ui/Tooltip'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './DropdownMenu'
import type { NetworkConnection } from '@/types'

interface ConnectionTableProps {
  connections: NetworkConnection[]
  onRowClick?: (connection: NetworkConnection) => void
  selectedConnections?: Set<string>
  onSelectionChange?: (selected: Set<string>) => void
  onBlockConnection?: (connection: NetworkConnection) => void
  onQuarantineProcess?: (connection: NetworkConnection) => void
  onViewDetails?: (connection: NetworkConnection) => void
  loading?: boolean
}

export function ConnectionTable({
  connections,
  onRowClick,
  selectedConnections = new Set(),
  onSelectionChange,
  onBlockConnection,
  onQuarantineProcess,
  onViewDetails,
  loading = false,
}: ConnectionTableProps) {
  const { t: tNetwork, i18n } = useTranslation('network')
  const [search, setSearch] = useState('')
  const [protocolFilter, setProtocolFilter] = useState<string[]>([])
  const [stateFilter, setStateFilter] = useState<string[]>([])
  const [directionFilter, setDirectionFilter] = useState<string[]>([])
  const [threatFilter, setThreatFilter] = useState<string[]>([])
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'lastActivity', direction: 'desc' })

  const protocols = useMemo(() => [...new Set(connections.map(c => c.protocol))].sort(), [connections])
  const states = useMemo(() => [...new Set(connections.map(c => c.state))].sort(), [connections])
  const countries = useMemo(() => [...new Set(connections.map(c => c.country).filter(Boolean))].sort(), [connections])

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

    if (sortConfig) {
      const getVal = (c: NetworkConnection, key: string) => {
        switch (key) {
          case 'processName': return c.processName
          case 'protocol': return c.protocol
          case 'state': return c.state
          case 'direction': return c.direction
          case 'threatLevel': return c.threatLevel
          case 'localAddress': return c.localAddress
          case 'remoteAddress': return c.remoteAddress
          case 'bytesSent': return c.bytesSent
          case 'bytesReceived': return c.bytesReceived
          case 'lastActivity': return c.lastActivity.getTime()
          case 'startTime': return c.startTime.getTime()
          default: return ''
        }
      }
      result.sort((a, b) => {
        const aVal = getVal(a, sortConfig.key)
        const bVal = getVal(b, sortConfig.key)
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    return result
  }, [connections, search, protocolFilter, stateFilter, directionFilter, threatFilter, sortConfig])

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const formatBytes = (bytes: number) => {
    if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
    if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2)} MB`
    if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(2)} KB`
    return `${bytes} B`
  }

  const columns: Column<NetworkConnection>[] = [
    {
      key: 'process',
      header: tNetwork('connectionTable.headers.process'),
      accessor: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-shield-blue-500 to-shield-blue-700 flex items-center justify-center">
            {row.direction === 'inbound' ? <Wifi className="w-4 h-4 text-white" /> : <ExternalLink className="w-4 h-4 text-white" />}
          </div>
          <div>
            <div className="font-medium text-white truncate max-w-[200px]">{row.processName}</div>
            <div className="text-xs text-gray-400 truncate max-w-[200px]">{row.processPath}</div>
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'protocol',
      header: tNetwork('connectionTable.headers.protocol'),
      accessor: (row) => (
        <Badge variant="neutral" className={
          row.protocol === 'TCP' ? 'text-shield-blue-400 bg-shield-blue-500/10 border-shield-blue-500/20' :
          row.protocol === 'UDP' ? 'text-shield-green-400 bg-shield-green-500/10 border-shield-green-500/20' :
          'text-shield-amber-400 bg-shield-amber-500/10 border-shield-amber-500/20'
        }>
          {row.protocol}
        </Badge>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'state',
      header: tNetwork('connectionTable.headers.state'),
      accessor: (row) => (
        <StatusBadge
          status={
            row.state === 'ESTABLISHED' ? 'online' :
            row.state === 'CLOSED' ? 'offline' :
            row.state === 'LISTENING' ? 'online' : 'connecting'
          }
           label={tNetwork(`states.${row.state}`, { defaultValue: row.state })}
        />
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'direction',
      header: tNetwork('connectionTable.headers.direction'),
      accessor: (row) => (
        <Badge variant={row.direction === 'inbound' ? 'success' : 'info'} size="sm">
          {row.direction === 'inbound' ? (
            <span className="flex items-center gap-1"><Wifi className="w-3 h-3" /> {tNetwork('connectionTable.direction.inbound')}</span>
          ) : (
            <span className="flex items-center gap-1"><ExternalLink className="w-3 h-3" /> {tNetwork('connectionTable.direction.outbound')}</span>
          )}
        </Badge>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'endpoints',
      header: tNetwork('connectionTable.headers.connection'),
      accessor: (row) => (
        <div className="font-mono text-sm">
          <div className="flex items-center gap-1 text-gray-300 flex-wrap">
            <span>{row.localAddress}:{row.localPort}</span>
            <span className="text-shield-blue-400">{row.direction === 'inbound' ? '←' : '→'}</span>
            <span className="truncate max-w-[200px]">{row.remoteAddress}:{row.remotePort}</span>
            {row.hostname && row.hostname !== row.remoteAddress && (
              <span className="flex items-center gap-1 text-xs text-cyan-400 ml-2">
                <Globe className="w-3 h-3" />
                <span className="truncate max-w-[150px]">{row.hostname}</span>
              </span>
            )}
          </div>
          {row.country && (
            <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
              <MapPin className="w-3 h-3" />
              <span>{row.country}</span>
            </div>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'traffic',
      header: tNetwork('connectionTable.headers.traffic'),
      accessor: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-shield-green-400">
            <Upload className="w-3 h-3" />
            <span>↑ {formatBytes(row.bytesSent)}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-shield-blue-400">
            <Download className="w-3 h-3" />
            <span>↓ {formatBytes(row.bytesReceived)}</span>
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'threatLevel',
      header: tNetwork('connectionTable.headers.threat'),
      accessor: (row) => (
        <Badge
          variant={
            row.threatLevel === 'safe' ? 'success' :
            row.threatLevel === 'suspicious' ? 'warning' :
            row.threatLevel === 'malicious' ? 'danger' : 'neutral'
          }
          size="sm"
        >
           {tNetwork(`connectionTable.threatLevel.${row.threatLevel}`, { defaultValue: row.threatLevel.charAt(0).toUpperCase() + row.threatLevel.slice(1) })}
        </Badge>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'duration',
      header: tNetwork('connectionTable.headers.duration'),
      accessor: (row) => (
        <span className="font-mono text-sm text-gray-300">
           {formatDistanceToNow(row.startTime, { addSuffix: true, locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })}
        </span>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      header: tNetwork('connectionTable.headers.actions'),
      accessor: (row) => (
        <Tooltip title="Actions sur la connexion" description="Menu rapide : afficher les détails, bloquer le processus, mettre en quarantaine ou copier l'adresse distante." position="top">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewDetails?.(row)}>
                <Info className="w-4 h-4 mr-2" />
                {tNetwork('connectionTable.menu.viewDetails')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onBlockConnection?.(row)} className="text-shield-red-400">
                <Shield className="w-4 h-4 mr-2" />
                {tNetwork('connectionTable.menu.block')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onQuarantineProcess?.(row)} className="text-shield-amber-400">
                <AlertTriangle className="w-4 h-4 mr-2" />
                {tNetwork('connectionTable.menu.quarantine')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(`${row.remoteAddress}:${row.remotePort}`)}>
                <ExternalLink className="w-4 h-4 mr-2" />
                {tNetwork('connectionTable.menu.copyRemote')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Tooltip>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Tooltip title="Rechercher dans les connexions" description="Filtre les connexions affichées par nom de processus, chemin d'exécution ou adresse IP locale/distante." shortcut="Ctrl+F" position="top">
              <Input
                placeholder={tNetwork('connectionTable.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </Tooltip>
          </div>
          <Tooltip title="Filtrer par protocole" description="Affiche uniquement les connexions utilisant le protocole sélectionné (TCP, UDP, etc.)." position="top">
            <Select
              placeholder={tNetwork('connectionTable.filterPlaceholder.protocol')}
              options={protocols.map(p => ({ value: p, label: p }))}
              value={protocolFilter[0] ?? ''}
              onChange={(e) => setProtocolFilter(e.target.value ? [e.target.value] : [])}
              className="w-40"
            />
          </Tooltip>
          <Tooltip title="Filtrer par état" description="Affiche uniquement les connexions dans l'état sélectionné (Établi, Fermé, En écoute, etc.)." position="top">
            <Select
              placeholder={tNetwork('connectionTable.filterPlaceholder.state')}
               options={states.map(s => ({ value: s, label: tNetwork(`states.${s}`, { defaultValue: s }) }))}
              value={stateFilter[0] ?? ''}
              onChange={(e) => setStateFilter(e.target.value ? [e.target.value] : [])}
              className="w-40"
            />
          </Tooltip>
          <Tooltip title="Filtrer par direction" description="Affiche uniquement les connexions entrantes ou sortantes." position="top">
            <Select
              placeholder={tNetwork('connectionTable.filterPlaceholder.direction')}
              options={[{ value: 'inbound', label: tNetwork('connectionTable.direction.inbound') }, { value: 'outbound', label: tNetwork('connectionTable.direction.outbound') }]}
              value={directionFilter[0] ?? ''}
              onChange={(e) => setDirectionFilter(e.target.value ? [e.target.value] : [])}
              className="w-40"
            />
          </Tooltip>
          <Tooltip title="Filtrer par niveau de menace" description="Affiche uniquement les connexions selon leur niveau de risque (Sûr, Suspect, Malveillant, Inconnu)." position="top">
            <Select
              placeholder={tNetwork('connectionTable.filterPlaceholder.threat')}
              options={['safe', 'suspicious', 'malicious', 'unknown'].map(t => ({ value: t, label: tNetwork(`connectionTable.threatLevel.${t}`) }))}
              value={threatFilter[0] ?? ''}
              onChange={(e) => setThreatFilter(e.target.value ? [e.target.value] : [])}
              className="w-40"
            />
          </Tooltip>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span>{tNetwork('connectionTable.stats', { filtered: filteredConnections.length, total: connections.length })}</span>
          <Tooltip title="Statistiques" description="Nombre de connexions affichées après application des filtres, sur le total de connexions capturées." position="top">
            <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help ml-1" />
          </Tooltip>
        </div>
      </div>

      <Table
        data={filteredConnections}
        columns={columns}
        keyAccessor={(row) => row.id}
        onRowClick={onRowClick}
        selectedRows={selectedConnections}
        onSelectionChange={onSelectionChange}
        sortable
        sortConfig={sortConfig}
        onSort={handleSort}
        loading={loading}
        emptyMessage={tNetwork('connectionTable.empty')}
        rowClassName={(row) => row.threatLevel === 'malicious' ? 'bg-shield-red-500/5' : row.threatLevel === 'suspicious' ? 'bg-shield-amber-500/5' : ''}
      />
    </div>
  )
}