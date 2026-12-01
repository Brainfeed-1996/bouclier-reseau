import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Shield, ShieldCheck, ShieldAlert, ShieldOff, ChevronUp, ChevronDown,
  MoreHorizontal, Edit, Trash2, Eye, Copy, Plus, Filter, Search,
  ArrowUp, ArrowDown, AlertTriangle, CheckCircle, XCircle, HelpCircle
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { Table, Column } from '@/components/ui/Table'
import { Tooltip } from '@/components/ui/Tooltip'
import { Modal } from '@/components/ui/Modal'
import { RuleForm } from './RuleForm'
import { RuleConflictResolver } from './RuleConflictResolver'
import { useFirewall } from '@/hooks/useFirewall'
import { useTranslation } from '@/hooks/useTranslation'
import type { FirewallRule } from '@/types'

interface RuleListProps {
  rules: FirewallRule[]
  onEdit?: (rule: FirewallRule) => void
  onDelete?: (rule: FirewallRule) => void
  onToggle?: (rule: FirewallRule) => void
  onViewConflicts?: (rule: FirewallRule) => void
  loading?: boolean
}

export function RuleList({
  rules,
  onEdit,
  onDelete,
  onToggle,
  onViewConflicts,
  loading = false,
}: RuleListProps) {
  const { checkConflicts } = useFirewall()
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState<string[]>([])
  const [directionFilter, setDirectionFilter] = useState<string[]>([])
  const [protocolFilter, setProtocolFilter] = useState<string[]>([])
  const [enabledFilter, setEnabledFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [showConflicts, setShowConflicts] = useState<Record<string, boolean>>({})
  const [editingRule, setEditingRule] = useState<FirewallRule | null>(null)
  const [deletingRule, setDeletingRule] = useState<FirewallRule | null>(null)

  const filteredRules = rules.filter(rule => {
    if (search) {
      const lowerSearch = search.toLowerCase()
      if (!rule.name.toLowerCase().includes(lowerSearch) &&
          !rule.description.toLowerCase().includes(lowerSearch) &&
          !rule.localAddress?.includes(lowerSearch) &&
          !rule.remoteAddress?.includes(lowerSearch) &&
          !rule.processPath?.toLowerCase().includes(lowerSearch)) {
        return false
      }
    }
    if (actionFilter.length && !actionFilter.includes(rule.action)) return false
    if (directionFilter.length && !directionFilter.includes(rule.direction)) return false
    if (protocolFilter.length && !protocolFilter.includes(rule.protocol)) return false
    if (enabledFilter === 'enabled' && !rule.enabled) return false
    if (enabledFilter === 'disabled' && rule.enabled) return false
    return true
  })

  const sortedRules = [...filteredRules].sort((a, b) => a.priority - b.priority)

  const columns: Column<FirewallRule>[] = [
    {
      key: 'priority',
      header: t('firewall.ruleList.columns.priority'),
      accessor: (row, index) => (
        <span className="font-mono text-sm text-gray-400">{index + 1}</span>
      ),
      width: '50px',
    },
    {
      key: 'enabled',
      header: t('firewall.ruleList.columns.status'),
      accessor: (row) => (
        <Tooltip title="Activer / désactiver" description="Bascule la règle entre actif et inactif sans la supprimer.">
          <Switch
            checked={row.enabled}
            onChange={() => onToggle?.(row)}
            size="sm"
            aria-label={row.enabled ? t('firewall.ruleList.disableRule') : t('firewall.ruleList.enableRule')}
          />
        </Tooltip>
      ),
      width: '60px',
    },
    {
      key: 'name',
      header: t('firewall.ruleList.columns.name'),
      accessor: (row) => (
        <div>
          <div className="font-medium text-white">{row.name}</div>
          {row.description && <div className="text-xs text-gray-400 truncate max-w-[300px]">{row.description}</div>}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'action',
      header: t('firewall.ruleList.columns.action'),
      accessor: (row) => (
        <Tooltip title="Action" description="Autoriser laisse passer le trafic ; Bloquer le refuse.">
          <Badge
            variant={
              row.action === 'allow' ? 'success' :
              row.action === 'block' ? 'danger' : 'warning'
            }
            size="sm"
          >
            {t(`firewall.filters.actionOptions.${row.action}`, { defaultValue: row.action.charAt(0).toUpperCase() + row.action.slice(1) })}
          </Badge>
        </Tooltip>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'direction',
      header: t('firewall.ruleList.columns.direction'),
      accessor: (row) => (
        <Tooltip title="Direction" description="Sens du trafic : entrant, sortant ou les deux.">
          <Badge variant="info" size="sm">
            {t(`firewall.stats.${row.direction}`, { defaultValue: row.direction.charAt(0).toUpperCase() + row.direction.slice(1) })}
          </Badge>
        </Tooltip>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'protocol',
      header: t('firewall.ruleList.columns.protocol'),
      accessor: (row) => (
        <Tooltip title="Protocole" description="Protocole réseau : TCP, UDP, ICMP ou tous (ANY).">
          <Badge variant="neutral" size="sm" className={
            row.protocol === 'TCP' ? 'text-shield-blue-400 bg-shield-blue-500/10 border-shield-blue-500/20' :
            row.protocol === 'UDP' ? 'text-shield-green-400 bg-shield-green-500/10 border-shield-green-500/20' :
            row.protocol === 'ICMP' ? 'text-shield-amber-400 bg-shield-amber-500/10 border-shield-amber-500/20' :
            'text-gray-400 bg-gray-700/50 border-gray-600/50'
          }>
            {row.protocol}
          </Badge>
        </Tooltip>
      ),
      sortable: true,
      filterable: true,
    },
    {
      key: 'endpoints',
      header: t('firewall.ruleList.columns.endpoints'),
      accessor: (row) => (
        <div className="font-mono text-xs space-y-1">
          <div className="flex items-center gap-1 text-gray-300">
            <span>{t('firewall.ruleList.local')}</span>
            <span>{row.localAddress || t('firewall.ruleList.any')}:{row.localPort || t('firewall.ruleList.any')}</span>
          </div>
          <div className="flex items-center gap-1 text-gray-300">
            <span>{t('firewall.ruleList.remote')}</span>
            <span>{row.remoteAddress || t('firewall.ruleList.any')}:{row.remotePort || t('firewall.ruleList.any')}</span>
          </div>
          {row.processPath && (
            <div className="flex items-center gap-1 text-gray-400">
              <span>{t('firewall.ruleList.process')}</span>
              <span className="truncate max-w-[200px]">{row.processPath}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'stats',
      header: t('firewall.ruleList.columns.statistics'),
      accessor: (row) => (
        <div className="text-right space-y-1">
          <div className="font-mono text-sm text-shield-blue-400">{t('firewall.ruleList.hits', { count: row.hitCount.toLocaleString() })}</div>
          {row.lastHit && (
            <div className="text-xs text-gray-400">{t('firewall.ruleList.last', { time: formatDistanceToNow(row.lastHit, { addSuffix: true }) })}</div>
          )}
        </div>
      ),
    },
    {
      key: 'conflicts',
      header: t('firewall.ruleList.columns.conflicts'),
      accessor: (row) => {
        const conflicts = checkConflicts(row)
        if (conflicts.length === 0) {
          return <Tooltip title="Aucun conflit" description="Cette règle n'entre en conflit avec aucune autre règle."><Badge variant="success" size="sm"><CheckCircle className="w-3 h-3 mr-1" /> {t('firewall.ruleList.none')}</Badge></Tooltip>
        }
        return (
          <div className="flex items-center gap-2">
            <Tooltip title="Conflits" description="Cette règle entre en conflit avec d'autres règles.">
              <Badge variant="danger" size="sm">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {conflicts.length}
              </Badge>
            </Tooltip>
            <Tooltip title="Voir les conflits" description="Affiche le détail des règles en conflit avec celle-ci.">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { setShowConflicts(prev => ({ ...prev, [row.id]: !prev[row.id] })) }}
                aria-label={t('firewall.ruleList.viewConflicts')}
              >
                <Eye className="w-4 h-4" />
              </Button>
            </Tooltip>
          </div>
        )
      },
    },
    {
      key: 'actions',
      header: t('firewall.ruleList.columns.actions'),
      accessor: (row) => (
        <div className="flex items-center gap-1">
          <Tooltip title="Modifier la règle" description="Ouvre le formulaire d'édition de cette règle.">
            <Button variant="ghost" size="icon" onClick={() => onEdit?.(row)} aria-label={t('firewall.ruleList.editRule')}>
              <Edit className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Voir les conflits" description="Affiche le détail des règles en conflit avec celle-ci.">
            <Button variant="ghost" size="icon" onClick={() => onViewConflicts?.(row)} aria-label={t('firewall.ruleList.viewConflicts')}>
              <AlertTriangle className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Supprimer la règle" description="Supprime définitivement cette règle de pare-feu.">
            <Button variant="ghost" size="icon" onClick={() => setDeletingRule(row)} aria-label={t('firewall.ruleList.deleteRule')} className="text-shield-red-400 hover:text-shield-red-300">
              <Trash2 className="w-4 h-4" />
            </Button>
          </Tooltip>
        </div>
      ),
      width: '120px',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Tooltip title="Rechercher une règle" description="Recherche par nom, description, adresse locale/distante ou chemin de programme.">
              <Input
                placeholder={t('firewall.ruleList.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </Tooltip>
          </div>
          <Tooltip title="Filtrer par action" description="Affiche uniquement les règles Autoriser, Bloquer ou Surveiller.">
            <Select
              placeholder={t('firewall.filters.action')}
              options={['allow', 'block', 'monitor'].map(a => ({ value: a, label: t(`firewall.filters.actionOptions.${a}`) }))}
              value={actionFilter.join(',')}
              onChange={(e) => setActionFilter(e.target.value ? e.target.value.split(',') : [])}
              className="w-36"
            />
          </Tooltip>
          <Tooltip title="Filtrer par direction" description="Affiche uniquement les règles entrantes, sortantes ou les deux.">
            <Select
              placeholder={t('firewall.filters.direction')}
              options={['inbound', 'outbound', 'both'].map(d => ({ value: d, label: t(`firewall.stats.${d}`) }))}
              value={directionFilter.join(',')}
              onChange={(e) => setDirectionFilter(e.target.value ? e.target.value.split(',') : [])}
              className="w-36"
            />
          </Tooltip>
          <Tooltip title="Filtrer par protocole" description="Affiche uniquement les règles TCP, UDP, ICMP ou tous les protocoles.">
            <Select
              placeholder={t('firewall.ruleList.protocolPlaceholder')}
              options={['TCP', 'UDP', 'ICMP', 'ANY'].map(p => ({ value: p, label: p }))}
              value={protocolFilter.join(',')}
              onChange={(e) => setProtocolFilter(e.target.value ? e.target.value.split(',') : [])}
              className="w-36"
            />
          </Tooltip>
          <Tooltip title="Filtrer par statut" description="Affiche uniquement les règles activées, désactivées ou toutes.">
            <Select
              placeholder={t('firewall.ruleList.statusPlaceholder')}
              options={[{ value: 'all', label: t('firewall.ruleList.statusOptions.all') }, { value: 'enabled', label: t('firewall.ruleList.statusOptions.enabled') }, { value: 'disabled', label: t('firewall.ruleList.statusOptions.disabled') }]}
              value={enabledFilter}
              onChange={(e) => setEnabledFilter(e.target.value as 'all' | 'enabled' | 'disabled')}
              className="w-36"
            />
          </Tooltip>
        </div>
        <Tooltip title="Ajouter une règle" description="Ouvre le formulaire pour créer une nouvelle règle de pare-feu.">
          <Button onClick={() => setEditingRule(null)} leftIcon={<Plus className="w-4 h-4" />}>
            {t('firewall.ruleList.addRule')}
          </Button>
        </Tooltip>
      </div>

      <Table
        data={sortedRules}
        columns={columns}
        keyAccessor={(row) => row.id}
        loading={loading}
        emptyMessage={t('firewall.ruleList.empty')}
        rowClassName={(row) => !row.enabled ? 'opacity-50' : ''}
      />

      <AnimatePresence>
        {editingRule && (
          <Modal
            isOpen={true}
            onClose={() => setEditingRule(null)}
            title={t('firewall.ruleList.editTitle')}
            size="lg"
          >
            <RuleForm
              rule={editingRule}
              onSubmit={(data) => {
                onEdit?.({ ...editingRule, ...data })
                setEditingRule(null)
              }}
              onCancel={() => setEditingRule(null)}
            />
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deletingRule && (
          <Modal
            isOpen={true}
            onClose={() => setDeletingRule(null)}
            title={t('firewall.ruleList.deleteTitle')}
            size="sm"
          >
            <p className="text-gray-300 mb-6">{t('firewall.ruleList.deleteConfirm', { name: deletingRule.name })}</p>
            <div className="flex justify-end gap-3">
              <Tooltip title="Annuler" description="Ferme la boîte de dialogue sans supprimer la règle.">
                <Button variant="secondary" onClick={() => setDeletingRule(null)}>{t('firewall.ruleList.cancel')}</Button>
              </Tooltip>
              <Tooltip title="Supprimer" description="Supprime définitivement cette règle de pare-feu.">
                <Button variant="danger" onClick={() => { onDelete?.(deletingRule); setDeletingRule(null) }}>
                  {t('firewall.ruleList.delete')}
                </Button>
              </Tooltip>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {Object.entries(showConflicts).filter(([, show]) => show).map(([ruleId]) => {
        const rule = rules.find(r => r.id === ruleId)
        if (!rule) return null
        return (
          <RuleConflictResolver
            key={ruleId}
            rule={rule}
            conflicts={checkConflicts(rule)}
            onClose={() => setShowConflicts(prev => ({ ...prev, [ruleId]: false }))}
          />
        )
      })}
    </div>
  )
}

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'