import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Archive,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Database,
  File,
  FileAudio,
  FileCode,
  FileCog,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  HardDrive,
  HelpCircle,
  Link,
  MoreHorizontal,
  PieChart,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal, ConfirmModal, Drawer } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { Skeleton, TableSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton'
import { Tooltip } from '@/components/ui/Tooltip'
import { useQuarantine, useApp, useConfig, convertBackendQuarantineItem } from '@/context/AppContext'
import { useTranslation } from '@/hooks/useTranslation'
import { useWebSocket } from '@/context/WebSocketContext'
import { useToast } from '@/hooks/useToast'
import { get, post, del } from '@/utils/api'
import { API_ENDPOINTS } from '@/utils/constants'
import { formatBytes, formatDate, formatRelativeTime, copyToClipboard } from '@/utils/formatters'
import type { QuarantineItem, QuarantineSeverity, NetworkConnection, FirewallRule, BackendQuarantineItem } from '@/types'

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const SEVERITY_CONFIG: Record<QuarantineSeverity, { variant: 'success' | 'warning' | 'danger' | 'info'; color: string }> = {
  critical: { variant: 'danger', color: '#ef4444' },
  high: { variant: 'warning', color: '#f59e0b' },
  medium: { variant: 'warning', color: '#f59e0b' },
  low: { variant: 'success', color: '#22c55e' },
}

const THREAT_TYPE_LABELS: Record<string, string> = {
  virus: 'quarantine.header.types.virus',
  trojan: 'quarantine.header.types.trojan',
  worm: 'quarantine.header.types.worm',
  ransomware: 'quarantine.header.types.ransomware',
  spyware: 'quarantine.header.types.spyware',
  adware: 'quarantine.header.types.adware',
  rootkit: 'quarantine.header.types.rootkit',
  keylogger: 'quarantine.header.types.keylogger',
  exploit: 'quarantine.header.types.exploit',
  suspicious: 'quarantine.header.types.suspicious',
}

const SECURE_DELETE_METHODS = [
  { value: 'single-pass', labelKey: 'quarantine.settings.method.single' },
  { value: 'dod-5220', labelKey: 'quarantine.settings.method.dod' },
  { value: 'gutmann', labelKey: 'quarantine.settings.method.gutmann' },
]

const EMPTY_EXTENSION_LABEL = 'Unknown'

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

function getFileIcon(fileName: string, className: string): ReactNode {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? EMPTY_EXTENSION_LABEL
  const base = `${className} shrink-0`
  switch (ext) {
    case 'exe':
    case 'msi':
    case 'bat':
    case 'cmd':
    case 'com':
      return <File className={clsx(base, 'text-shield-red-400')} />
    case 'dll':
      return <FileCog className={clsx(base, 'text-shield-amber-400')} />
    case 'pdf':
      return <FileText className={clsx(base, 'text-shield-red-400')} />
    case 'doc':
    case 'docx':
      return <FileText className={clsx(base, 'text-blue-400')} />
    case 'xls':
    case 'xlsx':
      return <FileSpreadsheet className={clsx(base, 'text-green-400')} />
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return <File className={clsx(base, 'text-shield-amber-400')} />
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'webp':
    case 'svg':
      return <FileImage className={clsx(base, 'text-shield-green-400')} />
    case 'mp4':
    case 'mov':
    case 'avi':
    case 'mkv':
      return <FileVideo className={clsx(base, 'text-shield-purple-400')} />
    case 'mp3':
    case 'wav':
    case 'ogg':
    case 'flac':
      return <FileAudio className={clsx(base, 'text-purple-400')} />
    case 'js':
    case 'ts':
    case 'tsx':
    case 'jsx':
      return <FileCode className={clsx(base, 'text-yellow-400')} />
    case 'py':
    case 'sh':
    case 'ps1':
    case 'rb':
      return <FileCode className={clsx(base, 'text-blue-400')} />
    default:
      return <File className={clsx(base, 'text-gray-400')} />
  }
}

function severityBadge(severity: QuarantineSeverity, t: ReturnType<typeof useTranslation>['t']) {
  const cfg = SEVERITY_CONFIG[severity]
  const label = t(`quarantine.header.severity.${severity}`)
  const descriptions: Record<QuarantineSeverity, string> = {
    critical: 'Sévérité critique : menace très dangereuse nécessitant une attention immédiate.',
    high: 'Sévérité élevée : menace sérieuse à traiter rapidement.',
    medium: 'Sévérité moyenne : menace modérée à surveiller.',
    low: 'Sévérité faible : menace mineure, risque limité.',
  }
  return (
    <Tooltip title={`${t('alerts.filters.severityLabel')} ${label}`} description={descriptions[severity]}>
      <Badge variant={cfg.variant} size="sm">
        {label}
      </Badge>
    </Tooltip>
  )
}

function getSortValue(item: QuarantineItem, key: string): string | number {
  switch (key) {
    case 'fileName': return item.fileName.toLowerCase()
    case 'originalPath': return item.originalLocation.toLowerCase()
    case 'quarantinedAt': return item.quarantinedAt.getTime()
    case 'processName': return (item.processName || '').toLowerCase()
    case 'reason': return (item.reason || '').toLowerCase()
    case 'fileSize': return item.fileSize
    case 'sha256': return (item.sha256 || item.fileHash || '').toLowerCase()
    default: return ''
  }
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                     */
/* ------------------------------------------------------------------ */

interface StatCardProps {
  title: string
  value: ReactNode
  icon: ReactNode
  accent: string
  hint?: string
  trend?: { label: string; up: boolean }
}

function StatCard({ title, value, icon, accent, hint, trend }: StatCardProps) {
  return (
    <Card variant="glass" padding="md" className="animate-fade-in relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        {icon}
      </div>
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">{title}</span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-white font-mono">{value}</span>
          </div>
          {hint && <span className="text-xs text-gray-500 mt-1 block">{hint}</span>}
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white/20 bg-white/5 border border-white/10">
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {trend.up ? <CheckCircle className="w-3 h-3 text-shield-green-400" /> : <AlertTriangle className="w-3 h-3 text-shield-red-400" />}
          <span className={`text-xs font-medium ${trend.up ? 'text-shield-green-400' : 'text-shield-red-400'}`}>{trend.label}</span>
        </div>
      )}
    </Card>
  )
}

interface FileRowProps {
  item: QuarantineItem
  selected: boolean
  onSelect: (id: string) => void
  onAction: (action: string, item: QuarantineItem, anchor?: { left: number; top: number; width: number }) => void
  busyIds: Set<string>
}

function FileRow({ item, selected, onSelect, onAction, busyIds }: FileRowProps) {
  const { t } = useTranslation()
  const severity = item.severity ?? 'low'
  const cfg = SEVERITY_CONFIG[severity]
  const hash = item.sha256 || item.fileHash
  const isRestoreBusy = busyIds.has(item.id)

  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={clsx(
        'group border-b border-border-dark/50 last:border-b-0',
        selected && 'bg-shield-blue-500/10',
      )}
    >
      <td className="px-4 py-4 w-10">
        <Tooltip title="Sélectionner le fichier" description="Cochez pour sélectionner ce fichier et activer les actions en masse (restaurer, supprimer, effacement sécurisé).">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(item.id)}
            className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500 focus:ring-shield-blue-500"
            aria-label={t('quarantine.table.selectFile', { filename: item.fileName })}
          />
        </Tooltip>
      </td>
      <td className="px-4 py-4 min-w-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{
            background: `${cfg.color}15`,
            border: `1px solid ${cfg.color}40`,
          }}>
            {getFileIcon(item.fileName, 'w-5 h-5')}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white truncate">{item.fileName}</span>
              {severityBadge(severity, t)}
            </div>
            <p className="text-xs text-gray-500 truncate">{THREAT_TYPE_LABELS[item.threatType] ? t(THREAT_TYPE_LABELS[item.threatType]) : item.threatType}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="text-sm text-white truncate" title={item.originalLocation}>{item.originalLocation}</div>
        <div className="text-[10px] text-gray-500 truncate">{item.filePath}</div>
      </td>
      <td className="px-4 py-4">
        <span className="text-sm text-gray-300 block">{formatDate(item.quarantinedAt, 'MMM d, yyyy')}</span>
        <span className="text-[10px] text-gray-500 block">{formatRelativeTime(item.quarantinedAt)}</span>
      </td>
      <td className="px-4 py-4">
        <span className="text-sm text-gray-300 truncate" title={item.processName || '—'}>
          {item.processName || '—'}
        </span>
        {item.processId && (
          <span className="text-[10px] text-gray-500 block mt-0.5">PID {item.processId}</span>
        )}
      </td>
      <td className="px-4 py-4">
        <span className="text-sm text-gray-300 truncate" title={item.reason || t('quarantine.table.threatDetected')}>
          {item.reason || t('quarantine.table.threatDetected')}
        </span>
      </td>
      <td className="px-4 py-4 text-right">
        <span className="text-sm font-mono text-white">{formatBytes(item.fileSize)}</span>
      </td>
      <td className="px-4 py-4">
        <div className="text-xs font-mono text-gray-300 truncate" title={hash}>{hash || '—'}</div>
      </td>
      <td className="px-4 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
          {item.canRestore && !isRestoreBusy ? (
            <Tooltip title="Restaurer le fichier" description="Remet ce fichier en quarantaine à son emplacement d'origine. Nécessite des privilèges administrateur.">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onAction('restore', item)}
                aria-label={t('quarantine.table.restoreFile', { filename: item.fileName })}
                className="text-shield-blue-400 hover:text-shield-blue-300"
                title={t('quarantine.table.actions.restore')}
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </Tooltip>
          ) : null}
          <Tooltip title="Supprimer définitivement" description="Supprime définitivement ce fichier de la quarantaine. Cette action est irréversible.">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onAction('delete', item)}
              aria-label={t('quarantine.table.deleteFile', { filename: item.fileName })}
              disabled={busyIds.has(item.id)}
              className="text-shield-red-400 hover:text-shield-red-300"
              title={t('quarantine.table.actions.delete')}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Voir les détails" description="Ouvre le panneau de détails complet : métadonnées, processus, activité réseau et règles de pare-feu liées.">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onAction('details', item)}
              aria-label={t('quarantine.table.viewDetailsFile', { filename: item.fileName })}
              className="text-gray-400 hover:text-white"
              title={t('quarantine.table.actions.viewDetails')}
            >
              <Eye className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Plus d'actions" description="Menu d'actions supplémentaires : restauration personnalisée, effacement sécurisé, copie du hash ou du chemin, soumission pour analyse.">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                onAction('more', item, { left: rect.left, top: rect.top, width: rect.width })
              }}
              aria-label={t('quarantine.table.actions.more')}
              className="text-gray-500 hover:text-white"
              title={t('quarantine.table.actions.more')}
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </Tooltip>
        </div>
      </td>
    </motion.tr>
  )
}

interface EmptyStateProps {
  onImport: () => void
}

function EmptyState({ onImport }: EmptyStateProps) {
  const { t } = useTranslation()
  return (
    <Card variant="glass" padding="lg" className="animate-fade-in flex flex-col items-center justify-center text-center min-h-[300px]">
      <div className="w-24 h-24 rounded-2xl flex items-center justify-center mb-6 bg-shield-blue-500/10 border border-shield-blue-500/20 animate-breathe">
        <ShieldCheck className="w-10 h-10 text-shield-blue-400" />
      </div>
      <div className="space-y-2 mb-6">
        <h3 className="text-lg font-semibold text-white">{t('quarantine.empty.title')}</h3>
        <p className="text-sm text-gray-400 max-w-xs">
          {t('quarantine.empty.description')}
        </p>
      </div>
      <div className="border-2 border-dashed border-border-dark rounded-2xl p-8 w-full max-w-md bg-white/5 hover:bg-white/10 transition-colors" onClick={onImport}>
        <Upload className="w-8 h-8 text-shield-blue-400 mb-3" />
        <p className="text-sm text-white font-medium">{t('quarantine.empty.import')}</p>
        <p className="text-xs text-gray-500 mt-1">{t('quarantine.empty.dropHint')}</p>
      </div>
    </Card>
  )
}

interface GlobalDropBannerProps {
  visible: boolean
}

function GlobalDropBanner({ visible }: GlobalDropBannerProps) {
  const { t } = useTranslation()
  if (!visible) return null
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed top-0 left-0 right-0 z-[70] flex items-center justify-center p-4 bg-shield-blue-900/90 backdrop-blur-md border-b border-shield-blue-500 text-white"
    >
      <div className="flex items-center gap-3">
        <Upload className="w-5 h-5 text-shield-blue-300 animate-bounce" />
        <span className="font-medium">{t('quarantine.dropBanner.text')}</span>
      </div>
    </motion.div>
  )
}

interface ActionMenuProps {
  open: boolean
  onClose: () => void
  anchor: { x: number; y: number; w: number } | null
  item: QuarantineItem
  onAction: (action: string) => void
  canRestore: boolean
}

function ActionMenu({ open, onClose, anchor, item, onAction, canRestore }: ActionMenuProps) {
  const { t } = useTranslation()
  if (!open || !anchor) return null

  const actions: { label: string; icon: ReactNode; action: string; danger?: boolean; disabled?: boolean }[] = [
    { label: canRestore ? t('quarantine.actionMenu.restore') : t('quarantine.actionMenu.alreadyRestored'), icon: <RotateCcw className="w-4 h-4" />, action: 'restore', disabled: !canRestore },
    { label: t('quarantine.actionMenu.restoreCustom'), icon: <Folder className="w-4 h-4" />, action: 'restore-custom' },
    { label: t('quarantine.actionMenu.delete'), icon: <Trash2 className="w-4 h-4" />, action: 'delete', danger: true },
    { label: t('quarantine.actionMenu.secureDelete'), icon: <HardDrive className="w-4 h-4" />, action: 'secure-delete', danger: true },
    { label: t('quarantine.actionMenu.submitAnalysis'), icon: <Database className="w-4 h-4" />, action: 'submit-analysis' },
    { label: t('quarantine.actionMenu.viewExplorer'), icon: <Link className="w-4 h-4" />, action: 'view-explorer' },
    { label: t('quarantine.actionMenu.copySha'), icon: <Copy className="w-4 h-4" />, action: 'copy-hash' },
    { label: t('quarantine.actionMenu.copyPath'), icon: <Copy className="w-4 h-4" />, action: 'copy-path' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 10 }}
      className="fixed z-[60] glass-strong rounded-xl border border-border-light/50 shadow-2xl w-64"
      style={{ left: anchor.x, top: anchor.y + anchor.w + 6, minWidth: anchor.w }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="p-2">
        {actions.map((a) => (
          <Button
            key={a.action}
            variant="ghost"
            size="sm"
            fullWidth
            disabled={a.disabled}
            onClick={() => { onAction(a.action); onClose() }}
            leftIcon={a.icon}
            className={clsx(
              'justify-start text-left text-sm',
              a.danger && 'text-shield-red-400 hover:bg-shield-red-500/10',
              a.disabled && 'opacity-50 cursor-not-allowed text-gray-500',
            )}
          >
            {a.label}
          </Button>
        ))}
      </div>
    </motion.div>
  )
}

interface DetailPanelProps {
  item: QuarantineItem
  onClose: () => void
  onRestore: (id: string, targetPath?: string) => void
  onDelete: (id: string) => void
  onSecureDelete: (ids: string[], secureWipe: boolean) => void
}

function DetailPanel({ item, onClose, onRestore, onDelete, onSecureDelete }: DetailPanelProps) {
  const { t } = useTranslation()
  const { success, error: toastError } = useToast()
  const [isRestoring, setIsRestoring] = useState(false)
  const [customPath, setCustomPath] = useState('')
  const [useCustom, setUseCustom] = useState(false)
  const hash = item.sha256 || item.fileHash

  const { state } = useApp()
  const connections: NetworkConnection[] = state.connections
  const rules: FirewallRule[] = state.firewallRules

  const relatedConnections = useMemo(() => {
    const name = item.processName
    if (!name) return []
    return connections.filter((c) => c.processName === name)
  }, [connections, item.processName])

  const relatedRules = useMemo(() => {
    const path = item.originalLocation || item.filePath
    const name = item.processName
    return rules.filter((r) =>
      (path && r.processPath && r.processPath.includes(path)) ||
      (name && r.name.toLowerCase().includes(name.toLowerCase()))
    )
  }, [rules, item.originalLocation, item.filePath, item.processName])

  const handleVirusTotal = () => {
    if (!hash) return
    window.open(`https://www.virustotal.com/gui/file/${hash}`, '_blank')
  }

  const handleRestore = async () => {
    setIsRestoring(true)
    try {
      await onRestore(item.id, useCustom ? customPath || undefined : undefined)
      success(t('quarantine.toasts.restored'))
      onClose()
    } catch {
      toastError(t('quarantine.toasts.restoreFailed'))
    } finally {
      setIsRestoring(false)
    }
  }

  const handleDelete = async () => {
    try {
      await onDelete(item.id)
      success(t('quarantine.toasts.deleted'))
      onClose()
    } catch {
      toastError(t('quarantine.toasts.deleteFailed'))
    }
  }

  const handleSecureDelete = async () => {
    try {
      await onSecureDelete([item.id], true)
      success(t('quarantine.toasts.wiped'))
      onClose()
    } catch {
      toastError(t('quarantine.toasts.wipeFailed'))
    }
  }

  return (
    <Card variant="glass-strong" padding="none" className="h-full animate-slide-in-right">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{
              background: '#ef444420',
              border: '1px solid #ef444440',
            }}>
              {getFileIcon(item.fileName, 'w-5 h-5')}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white truncate max-w-[200px]">{item.fileName}</h3>
                {severityBadge(item.severity ?? 'low', t)}
              </div>
              <p className="text-xs text-gray-400 truncate">{THREAT_TYPE_LABELS[item.threatType] ? t(THREAT_TYPE_LABELS[item.threatType]) : item.threatType}</p>
            </div>
          </div>
          <div className="flex gap-2 ml-auto">
            <Tooltip title="Fermer le panneau" description="Ferme ce panneau de détails et revient à la liste de quarantaine.">
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </Tooltip>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 overflow-y-auto">
        <div className="space-y-5">
          {/* Metadata */}
          <section>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Database className="w-4 h-4 text-shield-blue-400" /> {t('quarantine.detail.metadata.title')}
              <Tooltip title="Métadonnées du fichier" description="Informations détaillées sur le fichier isolé : chemin, taille, empreinte SHA256, dates de détection et de quarantaine, moteur et signature.">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.fullPath')}</span>
                <span className="text-gray-300 truncate" title={item.filePath}>{item.filePath}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.originalLocation')}</span>
                <span className="text-gray-300 truncate" title={item.originalLocation}>{item.originalLocation}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.size')}</span>
                <span className="font-mono text-white">{formatBytes(item.fileSize)}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">SHA256</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-gray-300 truncate" title={hash}>{hash || '—'}</span>
                  <Tooltip title="Copier le SHA256" description="Copie l'empreinte SHA256 du fichier dans le presse-papiers pour la vérifier sur VirusTotal ou la conserver.">
                    <Button variant="ghost" size="icon" onClick={() => copyToClipboard(hash || '')}>
                      <Copy className="w-3 h-3" />
                    </Button>
                  </Tooltip>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.detectedAt')}</span>
                <span className="text-gray-300">{formatDate(item.detectedAt, 'MMM d, yyyy HH:mm')}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.quarantinedAt')}</span>
                <span className="text-gray-300">{formatDate(item.quarantinedAt, 'MMM d, yyyy HH:mm')}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.threat')}</span>
                <span className="text-gray-300 truncate">{item.threatName}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.process')}</span>
                <span className="text-gray-300 truncate">{item.processName || '—'}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.engine')}</span>
                <span className="text-gray-300">{item.engineVersion}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.restorable')}</span>
                <span className={`text-xs font-medium ${item.canRestore ? 'text-shield-green-400' : 'text-gray-500'}`}>
                  {item.canRestore ? t('common.yes') : t('common.no')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.falsePositive')}</span>
                <span className={`text-xs font-medium ${item.isFalsePositive ? 'text-shield-amber-400' : 'text-gray-500'}`}>
                  {item.isFalsePositive ? t('common.yes') : t('common.no')}
                </span>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-gray-500 block mb-1">{t('quarantine.detail.metadata.signature')}</span>
                <span className="text-xs font-mono text-gray-300 truncate">{item.signature}</span>
              </div>
            </div>
          </section>

          {/* Process info */}
          <section>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-shield-amber-400" /> {t('quarantine.detail.process.title')}
              <Tooltip title="Informations du processus" description="Processus à l'origine de la détection : nom, identifiant (PID) et sévérité associée.">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h4>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t('quarantine.detail.process.name')}</span>
                <span className="text-white">{item.processName || '—'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t('quarantine.detail.process.id')}</span>
                <span className="font-mono text-gray-300">{item.processId?.toString() ?? '—'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t('quarantine.detail.process.triggered')}</span>
                <span className="text-shield-red-400">{t('common.yes')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t('quarantine.detail.process.severity')}</span>
                {severityBadge(item.severity ?? 'low', t)}
              </div>
            </div>
          </section>

          {/* Network activity */}
          <section>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Link className="w-4 h-4 text-shield-blue-400" /> {t('quarantine.detail.network.title')}
              <Tooltip title="Activité réseau" description="Connexions réseau actives du processus au moment de la mise en quarantaine (adresses locales et distantes, état, octets échangés).">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h4>
            {relatedConnections.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-gray-500 uppercase text-[10px] border-b border-border-dark">
                      <th className="pb-2 pr-4">{t('quarantine.detail.network.local')}</th>
                      <th className="pb-2 pr-4">{t('quarantine.detail.network.remote')}</th>
                      <th className="pb-2">{t('quarantine.detail.network.state')}</th>
                      <th className="pb-2 text-right">{t('quarantine.detail.network.bytes')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {relatedConnections.map((c) => (
                      <tr key={c.id} className="border-b border-border-dark/50 last:border-b-0">
                        <td className="py-2 pr-4 text-gray-300 font-mono text-xs">{c.localAddress}:{c.localPort}</td>
                        <td className="py-2 pr-4 text-gray-300 font-mono text-xs">{c.remoteAddress}:{c.remotePort}</td>
                        <td className="py-2 text-gray-300 text-xs">
                          <Badge variant={c.threatLevel === 'malicious' ? 'danger' : c.threatLevel === 'suspicious' ? 'warning' : 'success'} size="sm">
                            {t(`network.states.${c.state}`, { defaultValue: c.state })}
                          </Badge>
                        </td>
                        <td className="py-2 text-right text-gray-300 font-mono text-xs">
                          {formatBytes(c.bytesSent + c.bytesReceived)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-gray-500 text-sm">
                {t('quarantine.detail.network.empty')}
              </div>
            )}
          </section>

          {/* Firewall rules */}
          <section>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-shield-blue-400" /> {t('quarantine.detail.firewall.title')}
              <Tooltip title="Règles de pare-feu" description="Règles de pare-feu créées automatiquement et liées à cet élément en quarantaine, avec leur statut activé/désactivé.">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h4>
            {relatedRules.length > 0 ? (
              <div className="space-y-2">
                {relatedRules.map((rule) => (
                  <div key={rule.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="text-sm text-white font-medium">{rule.name}</div>
                      <div className="text-[10px] text-gray-500">{t(`firewall.filters.actionOptions.${rule.action}`, { defaultValue: rule.action })} · {t(`network.connectionTable.direction.${rule.direction}`, { defaultValue: rule.direction })} · {rule.protocol}</div>
                    </div>
                    <Badge variant={rule.action === 'block' ? 'danger' : 'success'} size="sm">
                      {rule.enabled ? t('common.enabled') : t('common.disabled')}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-gray-500 text-sm">
                {t('quarantine.detail.firewall.empty')}
              </div>
            )}
          </section>
        </div>
      </CardContent>
      <CardFooter className="pt-4 pb-6">
        <div className="flex items-center justify-between gap-3">
          <Tooltip title="Restaurer" description="Restaure le fichier à son emplacement d'origine. Cette action nécessite des privilèges administrateur.">
            <Button
              variant={item.canRestore ? 'primary' : 'secondary'}
              disabled={!item.canRestore || isRestoring}
              loading={isRestoring}
              onClick={() => { setUseCustom(false); handleRestore() }}
              leftIcon={<RotateCcw className="w-4 h-4" />}
            >
              {t('quarantine.detail.footer.restore')}
            </Button>
          </Tooltip>
          {item.canRestore && (
            <Tooltip title="Emplacement personnalisé" description="Choisissez un dossier de destination différent de l'emplacement d'origine pour la restauration.">
              <Button variant="outline" size="sm" onClick={() => setUseCustom(true)} disabled={isRestoring}>
                {t('quarantine.detail.footer.customLocation')}
              </Button>
            </Tooltip>
          )}
          <Tooltip title="Supprimer définitivement" description="Supprime définitivement ce fichier de la quarantaine. Action irréversible.">
            <Button variant="danger" onClick={handleDelete} disabled={isRestoring}>
              {t('quarantine.detail.footer.delete')}
            </Button>
          </Tooltip>
          <Tooltip title="Effacement sécurisé" description="Écrase physiquement les données du fichier pour empêcher toute récupération, puis le supprime.">
            <Button variant="outline" onClick={handleSecureDelete} disabled={isRestoring} className="text-shield-red-400 hover:text-shield-red-300 hover:border-shield-red-500/50">
              {t('quarantine.detail.footer.secureWipe')}
            </Button>
          </Tooltip>
          <Tooltip title="Vérifier sur VirusTotal" description="Ouvre la page VirusTotal de l'empreinte SHA256 pour consulter les analyses antivirus externes.">
            <Button variant="outline" onClick={handleVirusTotal} disabled={!hash} className="text-shield-blue-400 hover:text-shield-blue-300">
              VirusTotal
            </Button>
          </Tooltip>
        </div>
      </CardFooter>
      {useCustom && (
        <div className="p-4 border-t border-border-dark/50 bg-white/5">
          <Input
            label={t('quarantine.detail.customLocation.title')}
            value={customPath}
            onChange={(e) => setCustomPath(e.target.value)}
            placeholder={t('quarantine.detail.customLocation.placeholder')}
            leftIcon={<Folder className="w-4 h-4" />}
          />
          <div className="flex justify-end gap-3 mt-3">
            <Button variant="secondary" size="sm" onClick={() => setUseCustom(false)}>{t('quarantine.detail.customLocation.cancel')}</Button>
            <Button variant="primary" size="sm" onClick={handleRestore} loading={isRestoring} disabled={isRestoring}>{t('quarantine.detail.customLocation.restore')}</Button>
          </div>
        </div>
      )}
    </Card>
  )
}

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
  inline?: boolean
}

function SettingsPanel({ open, onClose, inline = false }: SettingsPanelProps) {
  const { t } = useTranslation()
  const { config, updateConfig } = useConfig()
  const { success } = useToast()
  const [autoQuarantine, setAutoQuarantine] = useState<boolean>(config?.quarantine.autoQuarantine ?? true)
  const [maxSizeGB, setMaxSizeGB] = useState<string>(config?.quarantine.maxSizeGB?.toString() ?? '10')
  const [maxAgeDays, setMaxAgeDays] = useState<string>(config?.quarantine.maxAgeDays?.toString() ?? '30')
  const [secureMethod, setSecureMethod] = useState<string>('dod-5220')
  const [notifications, setNotifications] = useState<boolean>(config?.general.notificationsEnabled ?? true)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      if (config) {
        updateConfig({
          quarantine: {
            ...config.quarantine,
            autoQuarantine,
            maxSizeGB: Number(maxSizeGB) || 10,
            maxAgeDays: Number(maxAgeDays) || 30,
          },
          general: {
            ...config.general,
            notificationsEnabled: notifications,
          },
        })
      }
      success(t('quarantine.toasts.settingsSaved'))
      onClose()
    } catch {
      onClose()
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const content = (
    <div className="space-y-6">
        {inline && (
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-shield-blue-400" /> {t('quarantine.settings.title')}
            </h3>
            <Tooltip title="Fermer les paramètres" description="Masque le panneau de paramètres de quarantaine.">
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </Tooltip>
          </div>
        )}
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center justify-between mb-2">
            <Tooltip title="Quarantaine automatique" description="Isole automatiquement les menaces détectées sans intervention manuelle. Désactivez pour examiner chaque menace avant de la mettre en quarantaine.">
              <Switch
                checked={autoQuarantine}
                onChange={(e) => setAutoQuarantine(e.target.checked)}
                label={t('quarantine.settings.autoQuarantine')}
                description={t('quarantine.settings.autoQuarantineDesc')}
              />
            </Tooltip>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="label">{t('quarantine.settings.maxSize')}</label>
              <Input
                type="number"
                value={maxSizeGB}
                onChange={(e) => setMaxSizeGB(e.target.value)}
                placeholder="10"
              />
            </div>
            <div>
              <label className="label">{t('quarantine.settings.maxAge')}</label>
              <Input
                type="number"
                value={maxAgeDays}
                onChange={(e) => setMaxAgeDays(e.target.value)}
                placeholder="30"
              />
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="mb-3">
            <label className="label">{t('quarantine.settings.secureDeleteMethod')}</label>
            <div className="flex gap-2 flex-wrap">
              {SECURE_DELETE_METHODS.map((m) => (
                <Tooltip key={m.value} title={t(m.labelKey)} description="Méthode d'écriture utilisée lors de la suppression définitive : plus il y a de passes, plus l'effacement est sûr mais plus il est long.">
                  <button
                    onClick={() => setSecureMethod(m.value)}
                    className={clsx(
                      'px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap',
                      secureMethod === m.value
                        ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/50'
                        : 'bg-white/5 text-gray-400 border-border-dark hover:text-white',
                    )}
                  >
                    {t(m.labelKey)}
                  </button>
                </Tooltip>
              ))}
            </div>
            <p className="text-[10px] text-gray-500 mt-2">{t('quarantine.settings.methodDesc')}</p>
          </div>
          <div className="flex items-center justify-between mb-2">
            <Tooltip title="Notifications de quarantaine" description="Affiche une notification lorsqu'un élément est mis en quarantaine ou restauré.">
              <Switch
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
                label={t('quarantine.settings.notifications')}
                description={t('quarantine.settings.notificationsDesc')}
              />
            </Tooltip>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border-dark/50">
          <Tooltip title="Annuler" description="Ferme les paramètres sans enregistrer les modifications.">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              {t('quarantine.settings.cancel')}
            </Button>
          </Tooltip>
          <Tooltip title="Enregistrer" description="Applique et sauvegarde les paramètres de quarantaine.">
            <Button variant="primary" onClick={handleSave} loading={saving} disabled={saving}>
              {t('quarantine.settings.save')}
            </Button>
          </Tooltip>
        </div>
      </div>
  )

  if (inline) {
    return <div className="animate-fade-in">{content}</div>
  }

  return (
    <Modal isOpen={open} onClose={onClose} title={t('quarantine.settings.title')} size="lg">
      {content}
    </Modal>
  )
}

interface RestoreConfirmProps {
  open: boolean
  item: QuarantineItem | null
  onClose: () => void
  onConfirm: (targetPath?: string) => void
}

function RestoreConfirm({ open, item, onClose, onConfirm }: RestoreConfirmProps) {
  const { t } = useTranslation()
  const [custom, setCustom] = useState(false)
  const [path, setPath] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open || !item) return null

  const handleConfirm = () => {
    setLoading(true)
    onConfirm(custom ? (path || undefined) : undefined)
  }

  return (
    <ConfirmModal
      isOpen={open}
      onClose={onClose}
      title={t('quarantine.restoreModal.title')}
      message={t('quarantine.restoreModal.confirm')}
      confirmText={t('quarantine.restoreModal.restore')}
      cancelText={t('common.cancel')}
      variant="primary"
      isLoading={loading}
      onConfirm={handleConfirm}
    >
      <div className="mt-4 space-y-3">
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <Tooltip title="Emplacement personnalisé" description="Cochez pour restaurer le fichier dans un dossier de votre choix plutôt qu'à son emplacement d'origine.">
            <input
              type="checkbox"
              checked={custom}
              onChange={() => setCustom(!custom)}
              className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500"
            />
          </Tooltip>
          {t('quarantine.restoreModal.customTitle')}
        </label>
        {custom && (
          <Input
            label={t('quarantine.restoreModal.targetPath')}
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder={t('quarantine.detail.customLocation.placeholder')}
            leftIcon={<Folder className="w-4 h-4" />}
          />
        )}
      </div>
    </ConfirmModal>
  )
}

/* ------------------------------------------------------------------ */
/* Main page                                                          */
/* ------------------------------------------------------------------ */

export default function Quarantine() {
  const { t } = useTranslation()
  const { items, setItems, updateItem, removeItem } = useQuarantine()
  const { isConnected } = useWebSocket()
  const { success, error: toastError, info } = useToast()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<{ severity: string; threatType: string }>({ severity: '', threatType: '' })
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const [detailItem, setDetailItem] = useState<QuarantineItem | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [restoreConfirm, setRestoreConfirm] = useState<QuarantineItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ ids: string[]; secureWipe: boolean } | null>(null)
  const [secureDeleteAllOpen, setSecureDeleteAllOpen] = useState(false)
  const [secureMethod, setSecureMethod] = useState<string>('dod-5220')
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuItem, setMenuItem] = useState<QuarantineItem | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<{ x: number; y: number; w: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const prevCount = useRef(items.length)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const raw = await get<BackendQuarantineItem[]>(API_ENDPOINTS.quarantine)
      setItems(raw.map(convertBackendQuarantineItem))
      setError(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : t('quarantine.toasts.loadFailed')
      setError(message)
      toastError(message)
    } finally {
      setLoading(false)
    }
  }, [setItems, toastError, t])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Real-time: toast when new items arrive via WebSocket (context handles ADD/UPDATE/REMOVE)
  useEffect(() => {
    if (items.length > prevCount.current) {
      info(t('quarantine.toasts.quarantined', { count: items.length - prevCount.current }), { icon: '🛡️' })
    }
    prevCount.current = items.length
  }, [items.length, info, t])

  // Global drag & drop banner
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => { e.preventDefault(); setIsDragging(true) }
    const onDragOver = (e: DragEvent) => { e.preventDefault() }
    const onDragLeave = (e: DragEvent) => { e.preventDefault(); setIsDragging(false) }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const files = e.dataTransfer?.files
      if (!files || files.length === 0) return
      info(t('quarantine.toasts.queued', { count: files.length }), { icon: '📥' })
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [info, t])

  // Close the action menu when clicking outside of it
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (!menuOpen) return
      setMenuOpen(false)
      setMenuItem(null)
      setMenuAnchor(null)
    }
    window.addEventListener('mousedown', onMouseDown)
    return () => window.removeEventListener('mousedown', onMouseDown)
  }, [menuOpen])

  const filtered = useMemo(() => {
    let result = items
    const q = searchQuery.toLowerCase()
    if (q) {
      result = result.filter((i) =>
        i.fileName.toLowerCase().includes(q) ||
        i.originalLocation.toLowerCase().includes(q) ||
        (i.processName || '').toLowerCase().includes(q) ||
        (i.reason || '').toLowerCase().includes(q) ||
        (i.sha256 || i.fileHash || '').toLowerCase().includes(q)
      )
    }
    if (filters.severity) result = result.filter((i) => i.severity === filters.severity)
    if (filters.threatType) result = result.filter((i) => i.threatType === filters.threatType)
    if (sort) {
      result = [...result].sort((a, b) => {
        const va = getSortValue(a, sort.key)
        const vb = getSortValue(b, sort.key)
        let cmp = 0
        if (va < vb) cmp = -1
        else if (va > vb) cmp = 1
        return sort.dir === 'asc' ? cmp : -cmp
      })
    }
    return result
  }, [items, searchQuery, filters, sort])

  const stats = useMemo(() => {
    const totalSize = items.reduce((sum, i) => sum + i.fileSize, 0)
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000
    const thisWeek = items.filter((i) => i.quarantinedAt.getTime() > weekAgo).length
    const thisMonth = items.filter((i) => i.quarantinedAt.getTime() > monthAgo).length
    const bySeverity = items.reduce<Record<string, number>>((acc, i) => {
      acc[i.severity] = (acc[i.severity] || 0) + 1
      return acc
    }, {})
    const byType = items.reduce<Record<string, number>>((acc, i) => {
      const ext = i.fileName.split('.').pop()?.toLowerCase() ?? EMPTY_EXTENSION_LABEL
      acc[ext] = (acc[ext] || 0) + 1
      return acc
    }, {})
    return { totalSize, thisWeek, thisMonth, bySeverity, byType }
  }, [items])

  const isAnySelected = selectedIds.size > 0
  const selectedItems = items.filter((i) => selectedIds.has(i.id))

  const handleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSelectAll = () => {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map((i) => i.id)))
    }
  }

  const busyIds = useMemo(
    () => new Set([...(restoreConfirm ? [restoreConfirm.id] : []), ...(deleteConfirm ? deleteConfirm.ids : [])]),
    [restoreConfirm, deleteConfirm],
  )

  const handleAction = useCallback((action: string, item: QuarantineItem, anchor?: { left: number; top: number; width: number }) => {
    switch (action) {
      case 'restore':
      case 'restore-custom':
        setRestoreConfirm(item)
        break
      case 'more':
        if (anchor) setMenuAnchor({ x: anchor.left, y: anchor.top, w: anchor.width })
        setMenuItem(item)
        setMenuOpen(true)
        break
      case 'delete':
        setDeleteConfirm({ ids: [item.id], secureWipe: false })
        break
      case 'secure-delete':
        setDeleteConfirm({ ids: [item.id], secureWipe: true })
        break
      case 'submit-analysis':
        info(t('quarantine.toasts.submitAnalysisPending'), { icon: '🔬' })
        break
      case 'view-explorer': {
        copyToClipboard(item.filePath).then(() => {
          success(t('quarantine.toasts.pathCopiedManual'))
        })
        break
      }
      case 'copy-hash': {
        const hash = item.sha256 || item.fileHash
        if (hash) copyToClipboard(hash).then(() => success(t('quarantine.toasts.shaCopied')))
        break
      }
      case 'copy-path':
        copyToClipboard(item.filePath).then(() => success(t('quarantine.toasts.pathCopied')))
        break
      case 'details':
        setDetailItem(item)
        break
    }
  }, [info, success, t])

  const handleMenuAction = useCallback((action: string) => {
    if (!menuItem) return
    handleAction(action, menuItem)
    setMenuOpen(false)
    setMenuItem(null)
    setMenuAnchor(null)
  }, [menuItem, handleAction])

  const handleRestore = async (id: string, targetPath?: string) => {
    await post(API_ENDPOINTS.quarantineRestore, { id, targetPath })
    const item = items.find((i) => i.id === id)
    if (item) updateItem({ ...item, canRestore: false })
    success(t('quarantine.toasts.restored'))
    setSelectedIds(new Set())
    setRestoreConfirm(null)
  }

  const handleDeleteItem = async (id: string) => {
    await del(API_ENDPOINTS.quarantineItem(id))
    removeItem(id)
    success(t('quarantine.toasts.deleted'))
    setSelectedIds(new Set())
  }

  const handleSecureDelete = async (ids: string[], secureWipe: boolean) => {
    await post(`${API_ENDPOINTS.quarantine}/secure-delete`, { ids, secureWipe })
    ids.forEach((id) => removeItem(id))
    success(t('quarantine.toasts.wipedCount', { count: ids.length }))
    setSelectedIds(new Set())
    setDeleteConfirm(null)
    setSecureDeleteAllOpen(false)
  }

  const handleBulkRestore = async () => {
    if (!window.confirm(t('quarantine.confirm.bulkRestoreMessage', { count: selectedIds.size }))) return
    for (const id of selectedIds) {
      try {
        await post(API_ENDPOINTS.quarantineRestore, { id })
        const item = items.find((i) => i.id === id)
        if (item) updateItem({ ...item, canRestore: false })
      } catch {
        // individual failure, continue
      }
    }
    success(t('quarantine.toasts.restoredCount', { count: selectedIds.size }))
    setSelectedIds(new Set())
  }

  const handleBulkDelete = async () => {
    if (!window.confirm(t('quarantine.confirm.deleteMessage', { count: selectedIds.size }))) return
    for (const id of selectedIds) {
      try {
        await del(API_ENDPOINTS.quarantineItem(id))
        removeItem(id)
      } catch {
        // individual failure, continue
      }
    }
    success(t('quarantine.toasts.deletedCount', { count: selectedIds.size }))
    setSelectedIds(new Set())
  }

  const handleBulkSecureDelete = async () => {
    const ids = [...selectedIds]
    if (!window.confirm(t('quarantine.confirm.secureWipeMessage', { count: ids.length }))) return
    await handleSecureDelete(ids, secureMethod !== 'single-pass')
  }

  const handleImport = useCallback(async (file: File) => {
    try {
      const text = await file.text()
      let parsed: unknown

      if (file.name.endsWith('.json')) {
        parsed = JSON.parse(text)
      } else if (file.name.endsWith('.csv')) {
        const lines = text.trim().split('\n')
        if (lines.length < 2) throw new Error(t('quarantine.toasts.csvInvalid'))
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
        parsed = lines.slice(1).map((line) => {
          const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''))
          const obj: Record<string, string> = {}
          headers.forEach((h, i) => { obj[h] = values[i] ?? '' })
          return obj
        })
      } else {
        throw new Error(t('quarantine.toasts.unsupportedFile'))
      }

      const rawItems = Array.isArray(parsed) ? parsed : (parsed as Record<string, unknown>).items
      if (!Array.isArray(rawItems)) throw new Error(t('quarantine.toasts.invalidFormat'))

      const now = new Date()
      const newItems: QuarantineItem[] = rawItems.map((raw: Record<string, unknown>, idx: number) => ({
        id: `import-${Date.now()}-${idx}`,
        fileName: (raw.fileName as string) || (raw.name as string) || `imported-${idx}`,
        originalLocation: (raw.originalLocation as string) || (raw.path as string) || t('common.unknown'),
        filePath: (raw.filePath as string) || (raw.path as string) || t('common.unknown'),
        quarantinedAt: raw.quarantinedAt ? new Date(raw.quarantinedAt as string) : now,
        detectedAt: raw.detectedAt ? new Date(raw.detectedAt as string) : now,
        fileSize: Number(raw.fileSize ?? raw.size ?? 0),
        severity: (raw.severity as QuarantineSeverity) || 'low',
        threatType: (raw.threatType as QuarantineItem['threatType']) || 'suspicious',
        threatName: (raw.threatName as string) || (raw.name as string) || t('quarantine.toasts.importedThreat'),
        processName: (raw.processName as string) || undefined,
        processId: raw.processId ? Number(raw.processId) : undefined,
        reason: (raw.reason as string) || t('quarantine.toasts.importedReason'),
        sha256: (raw.sha256 as string) || (raw.fileHash as string) || '',
        fileHash: (raw.fileHash as string) || (raw.sha256 as string) || '',
        engineVersion: (raw.engineVersion as string) || 'imported',
        signature: (raw.signature as string) || 'imported',
        canRestore: false,
        isFalsePositive: false,
        scanResults: [],
      }))

      setItems([...items, ...newItems])
      success(t('quarantine.toasts.importedCount', { count: newItems.length, filename: file.name }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('quarantine.toasts.importFailed')
      toastError(msg)
      console.error('[Quarantine] Import failed:', err)
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }, [setItems, items, success, toastError, t])

  const openFilePicker = () => fileInputRef.current?.click()

  const topTypes = useMemo(() => {
    return Object.entries(stats.byType)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
  }, [stats.byType])

  const sortLabels: Record<string, string> = {
    fileName: t('quarantine.table.fileName'),
    originalPath: t('quarantine.table.originalLocation'),
    quarantinedAt: t('quarantine.table.quarantinedAt'),
    processName: t('quarantine.table.processName'),
    reason: t('quarantine.table.reason'),
    fileSize: t('quarantine.table.size'),
    sha256: 'SHA256',
  }
  const sortLabel = sort ? (sortLabels[sort.key] ?? sort.key) : t('quarantine.table.quarantinedAt')

  const loadingView = (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => <StatCardSkeleton key={i} />)}
      </div>
      <TableSkeleton rows={6} columns={8} />
    </div>
  )

  return (
    <div className="min-h-full bg-background-dark">
      <GlobalDropBanner visible={isDragging} />
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.csv"
        onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])}
        className="hidden"
        aria-label={t('quarantine.empty.import')}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 animate-fade-in">
          <div>
            <div className="flex items-center gap-2">
              <Archive className="w-6 h-6 text-shield-amber-400" />
              <h1 className="text-xl font-bold text-white">{t('quarantine.header.title')}</h1>
            </div>
            <p className="text-sm text-gray-400">
              {t('quarantine.header.subtitle', { count: items.length })}
            </p>
          </div>
          <div className="flex items-center gap-2 w-full lg:w-auto justify-end lg:justify-start">
            <div className="flex items-center gap-2">
              <Tooltip title="Rechercher" description="Filtre les fichiers en quarantaine par nom, emplacement, processus, motif ou empreinte SHA256.">
                <Input
                  placeholder={t('quarantine.header.searchPlaceholder')}
                  leftIcon={<Search className="w-4 h-4 text-gray-500" />}
                  className="w-64 lg:w-80"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </Tooltip>
              <Tooltip title="Filtrer par sévérité" description="N'affiche que les fichiers ayant la sévérité sélectionnée (critique, élevée, moyenne, faible).">
                <select
                  value={filters.severity}
                  onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
                  className="input text-sm"
                >
                  <option value="">{t('quarantine.header.allSeverity')}</option>
                  {Object.entries(SEVERITY_CONFIG).map(([key, cfg]) => (
                    <option key={key} value={key}>{t(`quarantine.header.severity.${key}`)}</option>
                  ))}
                </select>
              </Tooltip>
              <Tooltip title="Filtrer par type de menace" description="N'affiche que les fichiers correspondant au type de menace choisi (virus, cheval de Troie, rançongiciel, etc.).">
                <select
                  value={filters.threatType}
                  onChange={(e) => setFilters({ ...filters, threatType: e.target.value })}
                  className="input text-sm"
                >
                  <option value="">{t('quarantine.header.allTypes')}</option>
                  {Object.entries(THREAT_TYPE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{t(label)}</option>
                  ))}
                </select>
              </Tooltip>
            </div>
            <div className="flex items-center gap-3">
              <Tooltip title="Actualiser" description="Recharge la liste des éléments en quarantaine depuis le serveur.">
                <Button variant="outline" size="sm" onClick={refresh} leftIcon={<RefreshCw className="w-4 h-4" />}>
                  {t('quarantine.header.refresh')}
                </Button>
              </Tooltip>
              <Tooltip title="Paramètres de quarantaine" description="Configure la quarantaine automatique, la taille et l'ancienneté maximales, la méthode d'effacement sécurisé et les notifications.">
                <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)} aria-label={t('quarantine.header.settings')}>
                  <ShieldCheck className="w-5 h-5" />
                </Button>
              </Tooltip>
                <Tooltip title={isConnected ? t('alerts.filters.websocketConnected') : t('alerts.filters.websocketDisconnected')} description={isConnected ? 'La connexion temps réel au serveur est active : les nouvelles menaces apparaissent automatiquement.' : 'Connexion au serveur interrompue : les données affichées peuvent ne plus être à jour.'}>
                <span className="w-1.5 h-1.5 rounded-full" style={{
                  background: isConnected ? '#22c55e' : '#ef4444',
                  boxShadow: isConnected ? '0 0 8px #22c55e' : '0 0 8px #ef4444',
                }} />
              </Tooltip>
              <span className="text-xs text-gray-400">{isConnected ? t('common.live') : t('common.offline')}</span>
            </div>
          </div>
        </div>

        {/* Bulk actions bar */}
        {isAnySelected && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-strong rounded-xl border border-border-light/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fade-in"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white">{t('quarantine.bulk.selected', { count: selectedIds.size })}</span>
              <Tooltip title="Tout désélectionner" description="Efface la sélection courante et masque la barre d'actions en masse.">
                <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
                  <X className="w-4 h-4" /> {t('quarantine.bulk.clear')}
                </Button>
              </Tooltip>
            </div>
            <div className="flex gap-2">
              <Tooltip title="Restaurer la sélection" description="Restaure tous les fichiers sélectionnés à leur emplacement d'origine. Nécessite des privilèges administrateur.">
                <Button variant="outline" size="sm" onClick={handleBulkRestore} disabled={!selectedItems.every((i) => i.canRestore)}>
                  {t('quarantine.bulk.restore')}
                </Button>
              </Tooltip>
              <Tooltip title="Supprimer la sélection" description="Supprime définitivement tous les fichiers sélectionnés. Action irréversible.">
                <Button variant="danger" size="sm" onClick={handleBulkDelete}>
                  {t('quarantine.bulk.delete')}
                </Button>
              </Tooltip>
              <Tooltip title="Effacement sécurisé en masse" description="Écrase physiquement les données de tous les fichiers sélectionnés avant suppression. Action irréversible.">
                <Button variant="outline" size="sm" onClick={() => setSecureDeleteAllOpen(true)}>
                  {t('quarantine.bulk.secureWipe')}
                </Button>
              </Tooltip>
            </div>
          </motion.div>
        )}

        {/* Stats cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <StatCard
            title={t('quarantine.stats.totalItems')}
            value={items.length}
            icon={<Archive className="w-5 h-5 text-shield-amber-400" />}
            accent="from-shield-amber-500/20"
            hint={t('quarantine.stats.breakdown', { critical: stats.bySeverity.critical || 0, high: stats.bySeverity.high || 0, medium: stats.bySeverity.medium || 0, low: stats.bySeverity.low || 0 })}
            trend={{ label: stats.bySeverity.critical > 0 ? t('quarantine.stats.threatsIsolated') : t('quarantine.stats.clean'), up: stats.bySeverity.critical === 0 }}
          />
          <StatCard
            title={t('quarantine.stats.totalSize')}
            value={formatBytes(stats.totalSize)}
            icon={<HardDrive className="w-5 h-5 text-shield-blue-400" />}
            accent="from-shield-blue-500/20"
            hint={t('quarantine.stats.totalItems', { count: items.length })}
          />
          <StatCard
            title={t('quarantine.stats.thisWeek')}
            value={stats.thisWeek}
            icon={<Clock className="w-5 h-5 text-shield-green-400" />}
            accent="from-shield-green-500/20"
            hint={t('quarantine.stats.thisWeek') + ' ' + t('quarantine.stats.last7Days')}
            trend={{ label: stats.thisMonth > 0 ? `· ${stats.thisMonth} ${t('quarantine.stats.thisMonth').toLowerCase()}` : t('quarantine.stats.none'), up: true }}
          />
          <StatCard
            title={t('quarantine.stats.thisMonth')}
            value={stats.thisMonth}
            icon={<Database className="w-5 h-5 text-shield-purple-400" />}
            accent="from-shield-purple-500/20"
            hint={t('quarantine.stats.thisMonth') + ' ' + t('quarantine.stats.last30Days')}
          />
        </motion.div>

        {/* Settings panel (inline collapsible) */}
        {settingsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="glass-strong rounded-xl border border-border-light/50 p-5 mb-6 animate-fade-in"
          >
            <SettingsPanel open={true} inline onClose={() => setSettingsOpen(false)} />
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Table column */}
          <div className="lg:col-span-2">
            {loading ? (
              loadingView
            ) : filtered.length === 0 ? (
              <EmptyState onImport={openFilePicker} />
            ) : (
              <Card variant="glass" padding="none" className="overflow-hidden animate-fade-in">
                <div className="overflow-x-auto border-b border-border-dark">
                  <table className="w-full text-sm">
                    <thead className="text-gray-400 uppercase text-[10px] sticky top-0 z-10 bg-background-card/90 backdrop-blur">
                      <tr>
                        <th className="px-4 py-3 w-10">
                          <Tooltip title="Tout sélectionner" description="Coche ou décoche tous les fichiers affichés pour appliquer des actions en masse.">
                            <input
                              type="checkbox"
                              checked={selectedIds.size === filtered.length && filtered.length > 0}
                              onChange={handleSelectAll}
                              className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500 focus:ring-shield-blue-500"
                              aria-label={t('common.selectAll')}
                            />
                          </Tooltip>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'fileName', dir: s?.key === 'fileName' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par nom de fichier" description="Cliquez pour trier les fichiers par nom, en ordre croissant puis décroissant.">
                              <span className="flex items-center gap-2">
                                {t('quarantine.table.fileName')}
                                {sort?.key === 'fileName' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'originalPath', dir: s?.key === 'originalPath' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par emplacement d'origine" description="Cliquez pour trier les fichiers selon leur emplacement d'origine, en ordre croissant puis décroissant.">
                              <span className="flex items-center gap-2">
                                {t('quarantine.table.originalLocation')}
                                {sort?.key === 'originalPath' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'quarantinedAt', dir: s?.key === 'quarantinedAt' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par date de quarantaine" description="Cliquez pour trier les fichiers par date de mise en quarantaine, du plus récent au plus ancien.">
                              <span className="flex items-center gap-2">
                                {t('quarantine.table.quarantinedAt')}
                                {sort?.key === 'quarantinedAt' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'processName', dir: s?.key === 'processName' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par nom de processus" description="Cliquez pour trier les fichiers selon le processus à l'origine de la détection.">
                              <span className="flex items-center gap-2">
                                {t('quarantine.table.processName')}
                                {sort?.key === 'processName' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'reason', dir: s?.key === 'reason' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par motif" description="Cliquez pour trier les fichiers selon le motif de détection (raison de la mise en quarantaine).">
                              <span className="flex items-center gap-2">
                                {t('quarantine.table.reason')}
                                {sort?.key === 'reason' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5 text-right" onClick={() => setSort((s) => ({ key: 'fileSize', dir: s?.key === 'fileSize' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2 justify-end">
                            <Tooltip title="Trier par taille de fichier" description="Cliquez pour trier les fichiers par taille, du plus petit au plus grand.">
                              <span className="flex items-center gap-2 justify-end">
                                {t('quarantine.table.size')}
                                {sort?.key === 'fileSize' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 cursor-pointer select-none hover:bg-white/5" onClick={() => setSort((s) => ({ key: 'sha256', dir: s?.key === 'sha256' && s.dir === 'asc' ? 'desc' : 'asc' }))}>
                          <div className="flex items-center gap-2">
                            <Tooltip title="Trier par empreinte SHA256" description="Cliquez pour trier les fichiers par empreinte SHA256.">
                              <span className="flex items-center gap-2">
                                SHA256
                                {sort?.key === 'sha256' ? (sort.dir === 'asc' ? <ChevronUp className="w-3 h-3 text-shield-blue-400" /> : <ChevronDown className="w-3 h-3 text-shield-blue-400" />) : <ChevronUp className="w-3 h-3 text-gray-600" />}
                              </span>
                            </Tooltip>
                          </div>
                        </th>
                        <th className="px-4 py-3 text-right">{t('quarantine.table.actionsHeader')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => (
                        <FileRow
                          key={item.id}
                          item={item}
                          selected={selectedIds.has(item.id)}
                          onSelect={handleSelect}
                          onAction={handleAction}
                          busyIds={busyIds}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-3 border-t border-border-dark/50 flex items-center justify-between text-xs text-gray-500">
                  <span>{t('quarantine.table.countInfo', { filtered: filtered.length, total: items.length })}</span>
                  <span>{t('quarantine.table.sortedBy', { key: sortLabel })} {sort?.dir === 'asc' ? '↑' : '↓'}</span>
                </div>
              </Card>
            )}
          </div>

          {/* Right column: quick stats / empty */}
          <div className="lg:col-span-1">
            {!detailItem && (
              <Card variant="glass" padding="md" className="animate-fade-in">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-shield-blue-400" /> {t('quarantine.stats.breakdownTitle')}
                  <Tooltip title="Répartition des menaces" description="Répartition des fichiers en quarantaine par niveau de sévérité, avec le nombre et le pourcentage de chaque catégorie.">
                    <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                  </Tooltip>
                </h3>
                <div className="space-y-3">
                  {Object.entries(SEVERITY_CONFIG).map(([key, cfg]) => {
                    const count = stats.bySeverity[key] || 0
                    const pct = items.length ? Math.round((count / items.length) * 100) : 0
                    return (
                      <motion.div
                        key={key}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{
                            background: `${cfg.color}20`,
                            border: `1px solid ${cfg.color}40`,
                          }}>
                            <span className="text-[10px] font-bold" style={{ color: cfg.color }}>{key[0].toUpperCase()}</span>
                          </span>
                          <span className="text-xs font-medium text-gray-300 truncate w-[70px]">{t(`quarantine.header.severity.${key}`)}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-white">{count}</span>
                          <span className="text-[10px] text-gray-500 block">{pct}%</span>
                        </div>
                      </motion.div>
                    )
                  })}
                  {items.length === 0 && (
                    <div className="pt-4 text-center text-xs text-gray-500">{t('quarantine.stats.noItemsToBreakdown')}</div>
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Detail panel (sidebar drawer) */}
      <AnimatePresence>
        {detailItem && (
          <Drawer isOpen={!!detailItem} onClose={() => setDetailItem(null)} title={t('quarantine.detail.panelTitle')} size="lg" position="right">
            <DetailPanel
              item={detailItem}
              onClose={() => setDetailItem(null)}
              onRestore={handleRestore}
              onDelete={handleDeleteItem}
              onSecureDelete={handleSecureDelete}
            />
          </Drawer>
        )}
      </AnimatePresence>

      {/* Action menu (per-row) */}
      {menuOpen && menuItem && menuAnchor && (
        <ActionMenu
          open={menuOpen}
          onClose={() => { setMenuOpen(false); setMenuItem(null); setMenuAnchor(null) }}
          anchor={menuAnchor}
          item={menuItem}
          onAction={handleMenuAction}
          canRestore={menuItem.canRestore}
        />
      )}

      {/* Restore confirm */}
      {restoreConfirm && (
        <RestoreConfirm
          open={true}
          item={restoreConfirm}
          onClose={() => setRestoreConfirm(null)}
          onConfirm={(targetPath) => {
            handleRestore(restoreConfirm.id, targetPath)
            setRestoreConfirm(null)
          }}
        />
      )}

      {/* Delete confirm (single + bulk) */}
      {deleteConfirm && (
        <ConfirmModal
          isOpen={true}
          onClose={() => setDeleteConfirm(null)}
          title={deleteConfirm.secureWipe ? t('quarantine.confirm.secureDeleteTitle') : t('quarantine.confirm.deleteTitle')}
          message={
            deleteConfirm.secureWipe
              ? t('quarantine.confirm.secureWipeMessage', { count: deleteConfirm.ids.length })
              : t('quarantine.confirm.deleteMessage', { count: deleteConfirm.ids.length })
          }
          confirmText={deleteConfirm.secureWipe ? t('quarantine.bulk.secureWipe') : t('quarantine.detail.footer.delete')}
          cancelText={t('common.cancel')}
          variant="danger"
          isLoading={deleteConfirm.ids.some((id) =>
            (restoreConfirm?.id === id) || (deleteConfirm.ids.includes(id))
          )}
          onConfirm={() => {
            if (deleteConfirm.secureWipe) {
              handleSecureDelete(deleteConfirm.ids, true)
            } else {
              deleteConfirm.ids.forEach((id) => handleDeleteItem(id))
            }
            setDeleteConfirm(null)
          }}
        />
      )}

      {/* Bulk secure delete confirm */}
      {secureDeleteAllOpen && (
        <ConfirmModal
          isOpen={secureDeleteAllOpen}
          onClose={() => setSecureDeleteAllOpen(false)}
          title={t('quarantine.confirm.secureWipeSelectedTitle')}
          message={t('quarantine.confirm.secureWipeMessage', { count: selectedIds.size })}
          confirmText={t('quarantine.bulk.secureWipe')}
          cancelText={t('common.cancel')}
          variant="danger"
          onConfirm={() => {
            handleBulkSecureDelete()
            setSecureDeleteAllOpen(false)
          }}
        >
          <div className="mt-4 space-y-2">
            {SECURE_DELETE_METHODS.map((m) => (
              <Tooltip key={m.value} title={t(m.labelKey)} description="Méthode d'écriture utilisée pour l'effacement sécurisé : plus il y a de passes, plus l'effacement est sûr mais plus il est long.">
                <button
                  onClick={() => { setSecureMethod(m.value) }}
                  className={clsx(
                    'px-3 py-2 rounded-lg text-xs font-medium border w-full text-left transition-colors',
                    secureMethod === m.value ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/50' : 'bg-white/5 text-gray-400 border-border-dark',
                  )}
                >
                  {t(m.labelKey)}
                </button>
              </Tooltip>
            ))}
          </div>
        </ConfirmModal>
  )}
    </div>
  )
}
