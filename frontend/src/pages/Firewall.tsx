import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  Plus,
  Trash2,
  Edit,
  Eye,
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  RefreshCw,
  Filter,
  Search,
  Download,
  Upload,
  FileText,
  ShieldCheck,
  Terminal,
  LayoutList,
  BarChart3,
  Clock,
  Link,
  WifiOff,
  Monitor,
  ShieldAlert,
  ShieldOff,
  HelpCircle,
} from 'lucide-react'
import { Button, Card, CardContent, CardHeader, CardTitle, Badge, Input, Select, Switch, Modal, Drawer, Tooltip } from '@/components/ui'
import { Table, type Column } from '@/components/ui/Table'
import { PageLoader } from '@/components/ui/PageLoader'
import { useFirewallRules, useConnections, useApp } from '@/context/AppContext'
import { useFirewall } from '@/hooks/useFirewall'
import { useFirewallAdvanced } from '@/hooks/useAdvanced'
import { useWebSocket } from '@/context/WebSocketContext'
import { useToast } from '@/hooks/useToast'
import { useTranslation } from '@/hooks/useTranslation'
import { post, put, del } from '@/utils/api'
import { API_ENDPOINTS } from '@/utils/constants'
import { formatDate, formatRelativeTime } from '@/utils/formatters'
import type { FirewallRule, NetworkConnection, RuleCreatePayload, BlockedIPBackend, AutoBlockThreatsResponse } from '@/types'

const PORT_REGEX = /^(\d+|\d+-\d+)(,\s*(\d+|\d+-\d+))*$/

const RUNNING_PROCESSES: Array<{ pid: number; name: string; path: string }> = [
  { pid: 1142, name: 'chrome.exe', path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' },
  { pid: 2187, name: 'firefox.exe', path: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe' },
  { pid: 3051, name: 'msedge.exe', path: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' },
  { pid: 1890, name: 'outlook.exe', path: 'C:\\Program Files\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE' },
  { pid: 4521, name: 'steam.exe', path: 'C:\\Program Files (x86)\\Steam\\steam.exe' },
  { pid: 5032, name: 'discord.exe', path: 'C:\\Users\\Scott_Adams\\AppData\\Local\\Discord\\app-1.0.9003\\Discord.exe' },
  { pid: 3771, name: 'spotify.exe', path: 'C:\\Users\\Scott_Adams\\AppData\\Roaming\\Spotify\\Spotify.exe' },
  { pid: 2984, name: 'code.exe', path: 'C:\\Users\\Scott_Adams\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe' },
  { pid: 612, name: 'python.exe', path: 'C:\\Python312\\python.exe' },
  { pid: 844, name: 'node.exe', path: 'C:\\Program Files\\nodejs\\node.exe' },
  { pid: 1555, name: 'slack.exe', path: 'C:\\Users\\Scott_Adams\\AppData\\Local\\slack\\app-4.36.0\\slack.exe' },
  { pid: 998, name: 'dns.exe', path: 'C:\\Windows\\System32\\dns.exe' },
]

const RULE_TEMPLATES: Array<{
  id: string
  label: string
  description: string
  programs: string[]
  action: 'allow' | 'block'
  direction: 'inbound' | 'outbound' | 'both'
  protocol: 'TCP' | 'UDP' | 'ANY'
  port: string
  profile: 'domain' | 'private' | 'public' | 'all'
}> = [
  {
    id: 'browser',
    label: 'Web Browser',
    description: 'Allow browsers to access HTTP/HTTPS',
    programs: ['chrome.exe', 'firefox.exe', 'msedge.exe'],
    action: 'allow',
    direction: 'outbound',
    protocol: 'TCP',
    port: '80,443',
    profile: 'all',
  },
  {
    id: 'email',
    label: 'Email Client',
    description: 'Allow SMTP/IMAP/POP3 outbound',
    programs: ['outlook.exe', 'thunderbird.exe'],
    action: 'allow',
    direction: 'outbound',
    protocol: 'TCP',
    port: '25,587,993,995',
    profile: 'all',
  },
  {
    id: 'gaming',
    label: 'Online Gaming',
    description: 'Allow game clients and voice chat',
    programs: ['steam.exe', 'discord.exe'],
    action: 'allow',
    direction: 'both',
    protocol: 'ANY',
    port: '',
    profile: 'all',
  },
  {
    id: 'remote',
    label: 'Remote Desktop',
    description: 'Block inbound RDP',
    programs: [],
    action: 'block',
    direction: 'inbound',
    protocol: 'TCP',
    port: '3389',
    profile: 'all',
  },
  {
    id: 'filesharing',
    label: 'File Sharing (SMB)',
    description: 'Block inbound SMB',
    programs: [],
    action: 'block',
    direction: 'inbound',
    protocol: 'TCP',
    port: '445',
    profile: 'all',
  },
  {
    id: 'dns',
    label: 'DNS Client',
    description: 'Allow DNS resolution outbound',
    programs: ['dns.exe'],
    action: 'allow',
    direction: 'outbound',
    protocol: 'ANY',
    port: '53',
    profile: 'all',
  },
]

const TEMPLATE_I18N: Record<string, string> = {
  browser: 'webBrowser',
  email: 'emailClient',
  gaming: 'onlineGaming',
  remote: 'remoteDesktop',
  filesharing: 'fileSharing',
  dns: 'dnsClient',
}

interface WizardData {
  name: string
  description: string
  programPath: string
  programName: string
  action: 'allow' | 'block'
  direction: 'inbound' | 'outbound' | 'both'
  protocol: 'TCP' | 'UDP' | 'ANY'
  port: string
  profile: 'domain' | 'private' | 'public' | 'all'
  enabled: boolean
}

const DEFAULT_WIZARD: WizardData = {
  name: '',
  description: '',
  programPath: '',
  programName: '',
  action: 'allow',
  direction: 'inbound',
  protocol: 'ANY',
  port: '',
  profile: 'all',
  enabled: true,
}

const STEPS: Array<{ id: number; key: string; icon: React.ReactNode }> = [
  { id: 1, key: 'firewall.wizard.step1.title', icon: <Terminal className="w-4 h-4" /> },
  { id: 2, key: 'firewall.wizard.step2.title', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 3, key: 'firewall.wizard.step3.title', icon: <LayoutList className="w-4 h-4" /> },
  { id: 4, key: 'firewall.wizard.step4.title', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 5, key: 'firewall.wizard.step5.title', icon: <Shield className="w-4 h-4" /> },
  { id: 6, key: 'firewall.wizard.step6.title', icon: <Eye className="w-4 h-4" /> },
]

function parsePort(port: string): number | string | undefined {
  if (!port.trim()) return undefined
  if (/^\d+$/.test(port)) return parseInt(port, 10)
  return port
}

function payloadPort(port: string): number | null {
  if (!port.trim()) return null
  if (/^\d+$/.test(port)) return parseInt(port, 10)
  return null
}

function toBackendPayload(data: WizardData): RuleCreatePayload {
  return {
    name: data.name.trim(),
    action: data.action,
    direction: data.direction,
    program_path: data.programPath || null,
    protocol: data.protocol,
    port: payloadPort(data.port),
    enabled: data.enabled,
  }
}

function mapWizardToRule(data: WizardData, rule?: Partial<FirewallRule>): FirewallRule {
  return {
    id: rule?.id ?? crypto.randomUUID(),
    name: data.name.trim(),
    description: data.description.trim(),
    enabled: data.enabled,
    action: data.action,
    direction: data.direction,
    protocol: data.protocol,
    localPort: parsePort(data.port),
    remotePort: undefined,
    localAddress: undefined,
    remoteAddress: undefined,
    processPath: data.programPath || undefined,
    priority: rule?.priority ?? 100,
    createdAt: rule?.createdAt ?? new Date(),
    updatedAt: new Date(),
    hitCount: rule?.hitCount ?? 0,
    lastHit: rule?.lastHit,
    tags: rule?.tags ?? [],
    conflicts: rule?.conflicts ?? [],
    profile: data.profile,
  }
}

function actionVariant(action: FirewallRule['action']) {
  switch (action) {
    case 'allow':
      return 'success'
    case 'block':
      return 'danger'
    default:
      return 'warning'
  }
}

function directionLabel(direction: string) {
  return direction.charAt(0).toUpperCase() + direction.slice(1)
}

function protocolBadgeStyle(protocol: string | undefined) {
  switch (protocol) {
    case 'TCP':
      return 'text-shield-blue-400 bg-shield-blue-500/10 border border-shield-blue-500/20'
    case 'UDP':
      return 'text-shield-green-400 bg-shield-green-500/10 border border-shield-green-500/20'
    case 'ICMP':
      return 'text-shield-amber-400 bg-shield-amber-500/10 border border-shield-amber-500/20'
    default:
      return 'text-gray-400 bg-gray-700/50 border border-gray-600/50'
  }
}

function downloadBlob(content: string, fileName: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function rulesToCSV(rules: FirewallRule[]): string {
  const escape = (v: unknown) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : s
  }
  const headers = ['Name', 'Action', 'Direction', 'Program', 'Protocol', 'Port', 'Profile', 'Enabled', 'Created']
  const rows = rules.map((r) =>
    [
      r.name,
      r.action,
      r.direction,
      r.processPath ?? '',
      r.protocol,
      r.localPort ?? r.remotePort ?? '',
      r.profile ?? 'all',
      r.enabled,
      formatDate(r.createdAt, 'yyyy-MM-dd HH:mm'),
    ].map(escape).join(','),
  )
  return [headers.join(','), ...rows].join('\n')
}

function parseCSV(text: string): Partial<FirewallRule>[] {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim())
  if (lines.length === 0) return []
  const header = lines[0].split(',').map((h) => h.replace(/"/g, '').trim())
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.replace(/"/g, '').trim())
    const obj: Record<string, string> = {}
    header.forEach((h, i) => {
      obj[h] = values[i] ?? ''
    })
    return {
      name: obj.name || 'Imported rule',
      action: (obj.action === 'allow' || obj.action === 'block' || obj.action === 'monitor') ? obj.action : 'block',
      direction: (obj.direction === 'inbound' || obj.direction === 'outbound' || obj.direction === 'both') ? obj.direction : 'inbound',
      program_path: obj.program_path || '',
      protocol: (obj.protocol === 'TCP' || obj.protocol === 'UDP' || obj.protocol === 'ICMP' || obj.protocol === 'ANY') ? obj.protocol : 'ANY',
      port: obj.port || undefined,
      enabled: obj.enabled !== 'false',
    } as Partial<FirewallRule>
  })
}

export default function Firewall() {
  const { rules, addRule, updateRule, removeRule } = useFirewallRules()
  const { connections } = useConnections()
  const { state, fetchData, autoBlockThreats } = useApp()
  const { checkConflicts } = useFirewall()
  const { autoBlockThreats: autoBlockThreatsHook, fetchBlockList, autoBlocking, blockList } = useFirewallAdvanced()
  const { isConnected: wsConnected } = useWebSocket()
  const { success, error: toastError, info } = useToast()
  const { t } = useTranslation()

  const [autoBlockConfirm, setAutoBlockConfirm] = useState(false)
  const [lastAutoBlockResult, setLastAutoBlockResult] = useState<AutoBlockThreatsResponse | null>(null)

  const actionLabel = useCallback(
    (action: string) => t(`firewall.filters.actionOptions.${action}`, { defaultValue: directionLabel(action) }),
    [t],
  )
  const directionText = useCallback(
    (direction: string) => t(`firewall.stats.${direction}`, { defaultValue: directionLabel(direction) }),
    [t],
  )
  const profileText = useCallback(
    (profile: string) => t(`firewall.stats.${profile}`, { defaultValue: directionLabel(profile) }),
    [t],
  )
  const templateName = useCallback(
    (id: string) => t(`firewall.templates.items.${TEMPLATE_I18N[id] ?? id}.name`, { defaultValue: id }),
    [t],
  )
  const templateDescription = useCallback(
    (id: string) => t(`firewall.templates.items.${TEMPLATE_I18N[id] ?? id}.description`, { defaultValue: '' }),
    [t],
  )

  const [filters, setFilters] = useState<{ action: string; direction: string; program: string; port: string }>({
    action: 'all',
    direction: 'all',
    program: '',
    port: '',
  })
  const [showBouclierOnly, setShowBouclierOnly] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardStep, setWizardStep] = useState(1)
  const [wizardData, setWizardData] = useState<WizardData>(DEFAULT_WIZARD)
  const [wizardErrors, setWizardErrors] = useState<Partial<Record<keyof WizardData, string>>>({})
  const [editingRule, setEditingRule] = useState<FirewallRule | null>(null)
  const [detailRuleId, setDetailRuleId] = useState<string | null>(null)
  const [resolverRuleId, setResolverRuleId] = useState<string | null>(null)
  const [autoResolve, setAutoResolve] = useState(false)
  const [importing, setImporting] = useState(false)
  const [saving, setSaving] = useState(false)

  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    if (rules.length > 0 || !state.isLoading) {
      setHasLoaded(true)
    }
  }, [rules.length, state.isLoading])

  const rulesRef = useRef(rules)
  rulesRef.current = rules

  const conflictCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    rules.forEach((r) => {
      const c = checkConflicts(r)
      if (c.length > 0) counts[r.id] = c.length
    })
    return counts
  }, [rules, checkConflicts])

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      if (filters.action !== 'all' && r.action !== filters.action) return false
      if (filters.direction !== 'all' && r.direction !== filters.direction) return false
      if (filters.program && !r.processPath?.toLowerCase().includes(filters.program.toLowerCase())) return false
      if (filters.port) {
        const p = String(r.localPort ?? r.remotePort ?? '')
        if (!p.includes(filters.port)) return false
      }
      if (showBouclierOnly && !r.name.startsWith('Bouclier_')) return false
      return true
    })
  }, [rules, filters, showBouclierOnly])

  const stats = useMemo(() => {
    const enabledRules = rules.filter((r) => r.enabled)
    const byDirection = rules.reduce<Record<string, number>>((acc, r) => {
      acc[r.direction] = (acc[r.direction] || 0) + 1
      return acc
    }, {})
    const byProfile = rules.reduce<Record<string, number>>((acc, r) => {
      const p = r.profile ?? 'all'
      acc[p] = (acc[p] || 0) + 1
      return acc
    }, {})
    const recentlyModified = [...rules]
      .sort((a, b) => {
        const at = new Date(a.updatedAt ?? a.createdAt).getTime()
        const bt = new Date(b.updatedAt ?? b.createdAt).getTime()
        return bt - at
      })
      .slice(0, 5)
    return {
      total: rules.length,
      enabled: enabledRules.length,
      allow: enabledRules.filter((r) => r.action === 'allow').length,
      block: enabledRules.filter((r) => r.action === 'block').length,
      monitor: enabledRules.filter((r) => r.action === 'monitor').length,
      byDirection,
      byProfile,
      recentlyModified,
    }
  }, [rules])

  const detailRule = useMemo(() => rules.find((r) => r.id === detailRuleId), [rules, detailRuleId])
  const resolverRule = useMemo(() => rules.find((r) => r.id === resolverRuleId), [rules, resolverRuleId])
  const resolverConflicts = useMemo(() => (resolverRule ? checkConflicts(resolverRule) : []), [resolverRule, checkConflicts])

  const reviewRows: [string, string][] = useMemo(() => [
    [t('firewall.wizard.step6.program'), wizardData.programPath || t('firewall.common.any')],
    [t('firewall.wizard.step6.name'), wizardData.name],
    [t('firewall.wizard.step6.action'), actionLabel(wizardData.action)],
    [t('firewall.wizard.step6.direction'), directionText(wizardData.direction)],
    [t('firewall.wizard.step6.protocol'), wizardData.protocol],
    [t('firewall.wizard.step6.port'), wizardData.port || t('firewall.common.any')],
    [t('firewall.wizard.step6.profile'), profileText(wizardData.profile)],
    [t('firewall.wizard.step6.enabled'), wizardData.enabled ? t('firewall.common.yes') : t('firewall.common.no')],
  ], [wizardData, t, actionLabel, directionText, profileText])

  const validateStep = useCallback((step: number, data: WizardData) => {
    const errors: Partial<Record<keyof WizardData, string>> = {}
    if (step === 1) {
      if (!data.name.trim()) errors.name = t('firewall.validation.nameRequired')
      if (data.name.length > 64) errors.name = t('firewall.validation.nameTooLong')
      if (!data.programPath.trim()) errors.programPath = t('firewall.validation.programPathRequired')
    }
    if (step === 4) {
      if (data.protocol !== 'ANY' && data.port && !PORT_REGEX.test(data.port)) {
        errors.port = t('firewall.validation.invalidPort')
      }
    }
    setWizardErrors(errors)
    return Object.keys(errors).length === 0
  }, [t])

  const setWizardField = useCallback((key: keyof WizardData, value: string | boolean) => {
    setWizardData((prev) => ({ ...prev, [key]: value }))
  }, [])

  const selectProcess = useCallback((proc: { pid: number; name: string; path: string }) => {
    setWizardData((prev) => ({
      ...prev,
      programPath: proc.path,
      programName: proc.name,
      name: prev.name || `Bouclier_${proc.name.replace('.exe', '')}`,
    }))
  }, [])

  const openWizard = useCallback((rule?: FirewallRule) => {
    if (rule) {
      setWizardData({
        name: rule.name,
        description: rule.description,
        programPath: rule.processPath ?? '',
        programName: rule.processPath ? rule.processPath.split(/[\\/]/).pop() ?? '' : '',
        action: rule.action === 'block' ? 'block' : 'allow',
        direction: rule.direction,
        protocol: rule.protocol === 'ICMP' || rule.protocol === 'ANY' ? 'ANY' : rule.protocol,
        port: typeof rule.localPort === 'number' ? String(rule.localPort) : rule.localPort ?? '',
        profile: rule.profile ?? 'all',
        enabled: rule.enabled,
      })
      setEditingRule(rule)
    } else {
      setWizardData(DEFAULT_WIZARD)
      setEditingRule(null)
    }
    setWizardErrors({})
    setWizardStep(1)
    setWizardOpen(true)
  }, [])

  const closeWizard = useCallback(() => {
    setWizardOpen(false)
    setWizardData(DEFAULT_WIZARD)
    setWizardErrors({})
    setEditingRule(null)
  }, [])

  const goNext = useCallback(() => {
    if (!validateStep(wizardStep, wizardData)) return
    if (wizardStep < 6) setWizardStep((s) => s + 1)
  }, [wizardStep, wizardData, validateStep])

  const goPrev = useCallback(() => {
    if (wizardStep > 1) setWizardStep((s) => s - 1)
  }, [wizardStep])

  const handleSubmitWizard = useCallback(async () => {
    if (!validateStep(wizardStep, wizardData)) return
    const rule = mapWizardToRule(wizardData, editingRule ?? undefined)
    const payload = toBackendPayload(wizardData)
    setSaving(true)
    try {
      if (editingRule) {
        await put(API_ENDPOINTS.firewallRule(editingRule.id), payload)
        updateRule({ ...rule, id: editingRule.id, updatedAt: new Date() } as FirewallRule)
        success(t('firewall.toasts.updated', { name: rule.name }))
      } else {
        const created = await post<FirewallRule>(API_ENDPOINTS.firewallRules, payload)
        addRule({ ...rule, id: created.id ?? rule.id, createdAt: new Date(created.createdAt ?? rule.createdAt), updatedAt: new Date() } as FirewallRule)
        success(t('firewall.toasts.created', { name: rule.name }))
      }
      closeWizard()
    } catch (err) {
      const normalized = err instanceof Error ? err : String(err)
      toastError(normalized ? String(normalized) : t('firewall.toasts.saveFailed'))
      try { await fetchData() } catch {}
    } finally {
      setSaving(false)
    }
  }, [wizardStep, wizardData, validateStep, editingRule, addRule, updateRule, closeWizard, success, toastError, fetchData, t])

  const handleToggle = useCallback(async (id: string) => {
    const rule = rules.find((r) => r.id === id)
    if (!rule) return
    const next = { ...rule, enabled: !rule.enabled, updatedAt: new Date() } as FirewallRule
    updateRule(next)
    setSaving(true)
    try {
      await put(API_ENDPOINTS.firewallRule(id), { enabled: !rule.enabled } as unknown as RuleCreatePayload)
    } catch (err) {
      updateRule(rule)
      toastError(t('firewall.toasts.toggleFailed'))
      try { await fetchData() } catch {}
    } finally {
      setSaving(false)
    }
  }, [rules, updateRule, toastError, fetchData, t])

  const handleDelete = useCallback(async (id: string) => {
    if (!window.confirm(t('firewall.modals.deleteConfirmSimple'))) return
    const rule = rules.find((r) => r.id === id)
    removeRule(id)
    setSaving(true)
    try {
      await del(API_ENDPOINTS.firewallRule(id))
      success(t('firewall.toasts.deleted'))
    } catch (err) {
      if (rule) addRule(rule)
      toastError(t('firewall.toasts.deleteFailed'))
      try { await fetchData() } catch {}
    } finally {
      setSaving(false)
    }
  }, [rules, removeRule, addRule, success, toastError, fetchData, t])

  const handleBulk = useCallback(async (action: 'enable' | 'disable' | 'delete') => {
    const targets = [...selectedIds].map((id) => rules.find((r) => r.id === id)).filter(Boolean) as FirewallRule[]
    setSaving(true)
    const results = await Promise.allSettled(
      targets.map(async (rule) => {
        if (action === 'delete') {
          removeRule(rule.id)
          await del(API_ENDPOINTS.firewallRule(rule.id))
        } else {
          const next = { ...rule, enabled: action === 'enable', updatedAt: new Date() } as FirewallRule
          updateRule(next)
          await put(API_ENDPOINTS.firewallRule(rule.id), { enabled: action === 'enable' } as unknown as RuleCreatePayload)
        }
      }),
    )
    const failed = results.filter((r) => r.status === 'rejected').length
    const actionText =
      action === 'enable'
        ? t('firewall.common.enable')
        : action === 'disable'
          ? t('firewall.common.disable')
          : t('firewall.common.delete')
    if (failed === 0) success(t('firewall.toasts.bulkCompleted', { action: actionText, count: targets.length }))
    else toastError(t('firewall.toasts.bulkFailed', { action: actionText, count: failed }))
    setSelectedIds(new Set())
    try { await fetchData() } catch {}
    setSaving(false)
  }, [selectedIds, rules, removeRule, updateRule, success, toastError, fetchData, t])

  const handleImport = useCallback(async (file: File) => {
    setImporting(true)
    try {
      const text = await file.text()
      const parsed = file.name.toLowerCase().endsWith('.json') ? JSON.parse(text) : parseCSV(text)
      const items = Array.isArray(parsed) ? parsed : [parsed]
      let imported = 0
      let failed = 0
      for (const item of items) {
        try {
          const payload: RuleCreatePayload = {
            name: item.name || t('firewall.common.importedRule'),
            action: item.action,
            direction: item.direction,
            program_path: item.program_path ?? null,
            protocol: item.protocol,
            port: item.port ?? null,
            enabled: item.enabled !== false,
          }
          const created = await post<FirewallRule>(API_ENDPOINTS.firewallRules, payload)
          addRule({
            ...payload,
            id: created.id ?? crypto.randomUUID(),
            createdAt: new Date(created.createdAt ?? new Date()),
            updatedAt: new Date(),
            hitCount: 0,
            lastHit: undefined,
            tags: [],
            conflicts: [],
            profile: 'all',
          } as unknown as FirewallRule)
          imported++
        } catch {
          failed++
        }
      }
      const failedPart = failed ? `, ${t('firewall.toasts.failedCount', { count: failed })}` : ''
      info(t('firewall.toasts.imported', { count: imported, failed: failedPart, filename: file.name }))
    } catch (err) {
      toastError(t('firewall.toasts.importFailed'))
    } finally {
      setImporting(false)
    }
  }, [addRule, info, toastError, t])

  const exportRules = useCallback((format: 'json' | 'csv') => {
    if (format === 'json') {
      downloadBlob(JSON.stringify(rules, null, 2), 'firewall-rules.json', 'application/json')
    } else {
      downloadBlob(rulesToCSV(rules), 'firewall-rules.csv', 'text/csv')
    }
    success(t('firewall.toasts.exported', { count: rules.length, format: format.toUpperCase() }))
  }, [rules, success, t])

  const columns: Column<FirewallRule>[] = [
    {
      key: 'name',
      header: t('firewall.table.columns.name'),
      accessor: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-white truncate">{row.name}</div>
          {row.processPath && (
            <div className="text-xs text-gray-500 truncate max-w-[220px]">{row.processPath}</div>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'action',
      header: t('firewall.table.columns.action'),
      accessor: (row) => (
        <Tooltip title="Action" description="Autoriser laisse passer le trafic ; Bloquer refuse le trafic correspondant à cette règle.">
          <Badge variant={actionVariant(row.action)} size="sm">
            {actionLabel(row.action)}
          </Badge>
        </Tooltip>
      ),
    },
    {
      key: 'direction',
      header: t('firewall.table.columns.direction'),
      accessor: (row) => (
        <Tooltip title="Direction" description="Sens du trafic filtré par la règle : entrant, sortant ou les deux.">
          <Badge variant="info" size="sm">
            {directionText(row.direction)}
          </Badge>
        </Tooltip>
      ),
    },
    {
      key: 'program',
      header: t('firewall.table.columns.program'),
      accessor: (row) => row.processPath ?? t('firewall.common.any'),
      sortable: true,
    },
    {
      key: 'protocol',
      header: t('firewall.table.columns.protocol'),
      accessor: (row) => (
        <Tooltip title="Protocole" description="Protocole réseau concerné par la règle : TCP, UDP, ICMP ou tous (ANY).">
          <Badge variant="neutral" size="sm" className={`border ${protocolBadgeStyle(row.protocol)}`}>
            {row.protocol ?? 'ANY'}
          </Badge>
        </Tooltip>
      ),
    },
    {
      key: 'port',
      header: t('firewall.table.columns.port'),
      accessor: (row) => String(row.localPort ?? row.remotePort ?? t('firewall.common.any')),
      sortable: true,
    },
    {
      key: 'profile',
      header: t('firewall.table.columns.profile'),
      accessor: (row) => (
        <Tooltip title="Profil réseau" description="Profil réseau auquel la règle s'applique : tous, domaine, privé ou public.">
          <Badge variant="neutral" size="sm">
            {profileText(row.profile ?? 'all')}
          </Badge>
        </Tooltip>
      ),
    },
    {
      key: 'enabled',
      header: t('firewall.table.columns.enabled'),
      width: '80px',
      accessor: (row) => (
        <Tooltip title="Activer / désactiver" description="Bascule la règle entre état actif et inactif sans la supprimer.">
          <Switch checked={row.enabled} onChange={(e) => { e.stopPropagation(); handleToggle(row.id) }} size="sm" aria-label={t('firewall.common.toggle', { name: row.name })} />
        </Tooltip>
      ),
    },
    {
      key: 'created',
      header: t('firewall.table.columns.created'),
      accessor: (row) => formatDate(row.createdAt, 'MMM d, yyyy HH:mm'),
      sortable: true,
    },
    {
      key: 'actions',
      header: t('firewall.table.columns.actions'),
      width: '200px',
      accessor: (row) => (
        <div className="flex items-center gap-1">
          {conflictCounts[row.id] && (
          <Tooltip title="Conflits" description="Cette règle entre en conflit avec d'autres règles. Cliquez pour afficher et résoudre les conflits.">
            <Badge
              variant="warning"
              size="sm"
              onClick={(e) => { e.stopPropagation(); setResolverRuleId(row.id) }}
              className="cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3 mr-1" />
              {conflictCounts[row.id]}
            </Badge>
          </Tooltip>
          )}
          <Tooltip title="Voir la règle" description="Ouvre le détail de la règle : statistiques, processus associé et connexions réseau.">
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setDetailRuleId(row.id) }} aria-label={t('firewall.common.viewRule')}>
              <Eye className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Modifier la règle" description="Ouvre l'assistant pour mettre à jour cette règle.">
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openWizard(row) }} aria-label={t('firewall.common.editRule')}>
              <Edit className="w-4 h-4" />
            </Button>
          </Tooltip>
          <Tooltip title="Supprimer la règle" description="Supprime définitivement cette règle de pare-feu.">
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id) }} className="text-shield-red-400 hover:text-shield-red-300" aria-label={t('firewall.common.deleteRule')}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ]

  const statCard = ({ title, value, icon, accent, hint }: { title: string; value: number; icon: React.ReactNode; accent: string; hint?: string }) => (
    <Card variant="glass" padding="sm" className="flex items-center gap-3 min-w-0">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${accent}20`, border: `1px solid ${accent}40` }}>
        {icon}
      </div>
      <div className="min-w-0">
        <span className="text-xs text-gray-400 uppercase tracking-wider">{title}</span>
        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="font-mono font-bold text-white">{value}</span>
          {hint && <span className="text-xs text-gray-500 ml-1">{hint}</span>}
        </div>
      </div>
    </Card>
  )

  const filtersBar = () => (
    <div className="flex flex-wrap items-end gap-3 md:flex-row md:items-center justify-between">
      <div className="flex flex-wrap gap-3">
        <div className="relative w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Tooltip title="Filtrer par programme" description="Recherche une règle par nom de programme ou chemin d'exécutable (ex. chrome.exe, firefox.exe).">
            <Input
              placeholder={t('firewall.filters.programPlaceholder')}
              value={filters.program}
              onChange={(e) => setFilters((prev) => ({ ...prev, program: e.target.value }))}
              className="pl-10"
            />
          </Tooltip>
        </div>
        <div className="relative w-36">
          <Tooltip title="Filtrer par port" description="Affiche uniquement les règles utilisant ce port local ou distant (ex. 80, 443, 3389).">
            <Input placeholder={t('firewall.filters.portPlaceholder')} value={filters.port} onChange={(e) => setFilters((prev) => ({ ...prev, port: e.target.value }))} />
          </Tooltip>
        </div>
        <Tooltip title="Filtrer par action" description="Affiche uniquement les règles Autoriser, Bloquer ou Surveiller.">
          <Select
            placeholder={t('firewall.filters.action')}
            options={[
              { value: 'all', label: t('firewall.filters.actionOptions.all') },
              { value: 'allow', label: t('firewall.filters.actionOptions.allow') },
              { value: 'block', label: t('firewall.filters.actionOptions.block') },
              { value: 'monitor', label: t('firewall.filters.actionOptions.monitor') },
            ]}
            value={filters.action}
            onChange={(e) => setFilters((prev) => ({ ...prev, action: e.target.value }))}
            className="w-36"
          />
        </Tooltip>
        <Tooltip title="Filtrer par direction" description="Affiche uniquement les règles entrantes, sortantes ou les deux.">
          <Select
            placeholder={t('firewall.filters.direction')}
            options={[
              { value: 'all', label: t('firewall.filters.directionOptions.all') },
              { value: 'inbound', label: t('firewall.filters.directionOptions.inbound') },
              { value: 'outbound', label: t('firewall.filters.directionOptions.outbound') },
              { value: 'both', label: t('firewall.filters.directionOptions.both') },
            ]}
            value={filters.direction}
            onChange={(e) => setFilters((prev) => ({ ...prev, direction: e.target.value }))}
            className="w-36"
          />
        </Tooltip>
      </div>
      <div className="flex items-center gap-3">
        <Tooltip title="Règles Bouclier uniquement" description="Affiche seulement les règles dont le nom commence par Bouclier_ (générées par l'application).">
          <Switch label={t('firewall.filters.onlyBouclier')} checked={showBouclierOnly} onChange={() => setShowBouclierOnly((v) => !v)} size="sm" />
        </Tooltip>
        <div className="flex gap-2">
          <Tooltip title="Exporter CSV" description="Télécharge la liste des règles au format CSV (firewall-rules.csv).">
            <Button variant="outline" size="sm" onClick={() => exportRules('csv')} leftIcon={<Download className="w-3 h-3" />}>{t('firewall.filters.exportCsv')}</Button>
          </Tooltip>
          <Tooltip title="Exporter JSON" description="Télécharge la liste des règles au format JSON (firewall-rules.json).">
            <Button variant="outline" size="sm" onClick={() => exportRules('json')} leftIcon={<FileText className="w-3 h-3" />}>{t('firewall.filters.exportJson')}</Button>
          </Tooltip>
          <Tooltip title="Importer des règles" description="Importe des règles depuis un fichier .json ou .csv.">
            <Button variant="ghost" size="icon" onClick={() => document.getElementById('import-input')?.click()} aria-label={t('firewall.filters.import')}>
              <Upload className="w-4 h-4" />
            </Button>
          </Tooltip>
          <input id="import-input" type="file" accept=".json,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport(f) }} />
        </div>
      </div>
    </div>
  )

  const bulkToolbar = () => (
    <Card variant="glass" padding="sm" className="flex flex-wrap items-center justify-between gap-3 animate-slide-up">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-5 h-5 text-shield-amber-400" />
        <span className="font-medium text-white">{t('firewall.bulk.selected', { count: selectedIds.size })}</span>
      </div>
      <div className="flex gap-2">
        <Tooltip title="Activer la sélection" description="Passe les règles sélectionnées en état actif.">
          <Button size="sm" onClick={() => handleBulk('enable')}>{t('firewall.bulk.enable')}</Button>
        </Tooltip>
        <Tooltip title="Désactiver la sélection" description="Passe les règles sélectionnées en état inactif.">
          <Button size="sm" variant="outline" onClick={() => handleBulk('disable')}>{t('firewall.bulk.disable')}</Button>
        </Tooltip>
        <Tooltip title="Supprimer la sélection" description="Supprime définitivement les règles sélectionnées.">
          <Button size="sm" variant="danger" onClick={() => handleBulk('delete')}>{t('firewall.bulk.delete')}</Button>
        </Tooltip>
        <Tooltip title="Effacer la sélection" description="Désélectionne toutes les règles.">
          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>{t('firewall.bulk.clear')}</Button>
        </Tooltip>
      </div>
    </Card>
  )

  const templatesPanel = () => (
    <Card variant="glass" padding="md" className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <FileText className="w-4 h-4" /> {t('firewall.templates.panelTitle')}
          <Tooltip title="Modèles de règles" description="Règles pré-configurées pour les cas courants (navigateur, email, jeux, bureau à distance, partage de fichiers, DNS). Cliquez sur 'Utiliser' pour ouvrir l'assistant avec le modèle pré-rempli.">
            <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help ml-1" />
          </Tooltip>
        </h3>
        <p className="text-xs text-gray-500">{t('firewall.templates.subtitle')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {RULE_TEMPLATES.map((tpl) => {
          const conflict = checkConflicts(mapWizardToRule({
            name: `Bouclier_${templateName(tpl.id)}`,
            description: templateDescription(tpl.id),
            programPath: tpl.programs[0] || '',
            programName: tpl.programs[0] || '',
            action: tpl.action,
            direction: tpl.direction,
            protocol: tpl.protocol,
            port: tpl.port,
            profile: tpl.profile,
            enabled: true,
          } as unknown as WizardData))
          const apply = () => openWizard(mapWizardToRule({
            name: `Bouclier_${templateName(tpl.id)}`,
            description: templateDescription(tpl.id),
            programPath: tpl.programs[0] || '',
            programName: tpl.programs[0] || '',
            action: tpl.action,
            direction: tpl.direction,
            protocol: tpl.protocol,
            port: tpl.port,
            profile: tpl.profile,
            enabled: true,
          } as unknown as WizardData))
          return (
            <motion.div
              key={tpl.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border border-border-dark bg-background-card/50 hover:border-shield-blue-500/50 transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="text-sm font-medium text-white">{templateName(tpl.id)}</h4>
                  <p className="text-xs text-gray-400">{templateDescription(tpl.id)}</p>
                </div>
                {conflict.length > 0 && <Tooltip title="Conflits détectés" description="Ce modèle entre en conflit avec des règles existantes. Utilisez le résolveur de conflits pour les corriger."><Badge variant="warning" size="sm"><AlertTriangle className="w-3 h-3 mr-1"/>{conflict.length}</Badge></Tooltip>}
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {tpl.programs.map((p) => (
                  <span key={p} className="text-[10px] px-1.5 py-0.5 rounded border border-border-light bg-gray-800/50 text-gray-400">{p}</span>
                ))}
                {!tpl.programs.length && <span className="text-[10px] px-1.5 py-0.5 rounded border border-border-light bg-gray-800/50 text-gray-500">{t('firewall.templates.anyProgram')}</span>}
              </div>
              <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                <span>{actionLabel(tpl.action)} · {directionText(tpl.direction)}</span>
                <span>{tpl.protocol} {tpl.port ? `· ${tpl.port}` : t('firewall.templates.anyPort')} · {profileText(tpl.profile)}</span>
              </div>
              <Tooltip title="Utiliser ce modèle" description="Ouvre l'assistant avec ce modèle pré-rempli. Vous pourrez modifier le programme, les ports et le profil avant de créer la règle.">
                <Button size="sm" fullWidth onClick={apply}>
                  {t('firewall.templates.use')} <ArrowRightIcon />
                </Button>
              </Tooltip>
            </motion.div>
          )
        })}
      </div>
    </Card>
  )

  const ArrowRightIcon = () => <ChevronRight className="w-3 h-3 ml-1" />

  const processInfo = detailRule ? (
    <Card variant="glass" padding="sm" className="space-y-2">
      <h4 className="text-xs font-semibold text-white uppercase tracking-wider">{t('firewall.detail.associatedProcess')}</h4>
      <div className="flex items-center gap-3">
        <Monitor className="w-5 h-5 text-shield-blue-400" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-white">{detailRule.processPath ? detailRule.processPath.split(/[\\/]/).pop() ?? detailRule.processPath : t('firewall.common.any')}</div>
          <div className="text-xs text-gray-500 truncate">{detailRule.processPath ?? '—'}</div>
        </div>
      </div>
    </Card>
  ) : null

  const relatedConnections = detailRule ? (
    <Card variant="glass" padding="sm" className="space-y-2">
      <h4 className="text-xs font-semibold text-white uppercase tracking-wider">{t('firewall.detail.relatedConnections')}</h4>
      <div className="overflow-x-auto">
        <table className="table text-xs">
          <thead>
            <tr>
              <th className="text-gray-400 font-semibold text-left">{t('firewall.detail.local')}</th>
              <th className="text-gray-400 font-semibold text-left">{t('firewall.detail.remote')}</th>
              <th className="text-gray-400 font-semibold text-left">{t('firewall.detail.protocol')}</th>
              <th className="text-gray-400 font-semibold text-left">{t('firewall.detail.state')}</th>
            </tr>
          </thead>
          <tbody>
            {relatedConnectionsList().map((c) => (
              <tr key={c.id} className="hover:bg-white/5">
                <td className="text-gray-300 font-mono">{c.localAddress}:{c.localPort}</td>
                <td className="text-gray-300 font-mono">{c.remoteAddress}:{c.remotePort}</td>
                <td className="text-gray-400">{c.protocol}</td>
                <td className="text-gray-400 capitalize">{c.state}</td>
              </tr>
            ))}
            {relatedConnectionsList().length === 0 && (
              <tr><td colSpan={4} className="text-center text-gray-500 py-4">{t('firewall.detail.noRelated')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  ) : null

  function relatedConnectionsList(): NetworkConnection[] {
    if (!detailRule || !detailRule.processPath) return []
    const name = detailRule.processPath.split(/[\\/]/).pop() ?? ''
    return connections.filter((c) => c.processPath === detailRule.processPath || c.processName === name)
  }

  if (state.isLoading && rules.length === 0 && !hasLoaded) {
    return <PageLoader variant="table" title={t('firewall.header.title')} subtitle={t('firewall.header.subtitle')} />
  }

  return (
    <div className="min-h-screen bg-background-dark">
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-shield-blue-400" />
              {t('firewall.header.title')}
              <Tooltip title="Pare-feu" description="Gérez les règles de pare-feu pour filtrer le trafic réseau entrant et sortant de vos machines.">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h1>
            <p className="text-sm text-gray-400">{t('firewall.header.subtitle')}</p>
          </div>
          <div className="flex items-center gap-3">
            <Tooltip content={wsConnected ? t('firewall.header.liveTooltip') : t('firewall.header.offlineTooltip')}>
              <Badge variant={wsConnected ? 'success' : 'danger'} size="sm" pulse={wsConnected}>
                {wsConnected ? t('firewall.header.live') : t('firewall.header.offline')}
              </Badge>
            </Tooltip>
            <Tooltip title="Bloquer automatiquement les menaces" description="Détecte toutes les connexions malveillantes/suspectes et crée des règles de blocage pour leurs adresses IP distantes. Demande une confirmation avant d'appliquer.">
              <Button
                variant="danger"
                size="sm"
                leftIcon={<ShieldOff className="w-4 h-4" />}
                onClick={() => setAutoBlockConfirm(true)}
                disabled={autoBlocking || saving}
              >
                {t('firewall.header.autoBlockThreats')}
              </Button>
            </Tooltip>
            <Tooltip title="Actualiser" description="Recharge la liste des règles et l'état du pare-feu depuis le serveur.">
              <Button size="sm" onClick={() => { try { fetchData() } catch {} }} disabled={saving} leftIcon={<RefreshCw className="w-4 h-4" />}>
                {t('firewall.header.refresh')}
              </Button>
            </Tooltip>
            <Tooltip title="Nouvelle règle" description="Ouvre l'assistant de création de règle (programme, action, direction, ports, profil réseau).">
              <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => openWizard()}>
                {t('firewall.header.newRule')}
              </Button>
            </Tooltip>
          </div>
        </div>

        <Card variant="glass" padding="md" className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> {t('firewall.stats.title')}
              <Tooltip title="Statistiques" description="Nombre total de règles, règles autorisées/bloquées, règles actives et règles récemment modifiées.">
                <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help ml-1" />
              </Tooltip>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {statCard({ title: t('firewall.stats.totalRules'), value: stats.total, icon: <Shield className="w-5 h-5 text-white" />, accent: 'shield-blue' })}
              {statCard({ title: t('firewall.stats.allowEnabled'), value: stats.allow, icon: <CheckCircle className="w-5 h-5 text-white" />, accent: 'shield-green' })}
              {statCard({ title: t('firewall.stats.blockEnabled'), value: stats.block, icon: <AlertTriangle className="w-5 h-5 text-white" />, accent: 'shield-red' })}
              {statCard({ title: t('firewall.stats.enabled'), value: stats.enabled, icon: <Monitor className="w-5 h-5 text-white" />, accent: 'shield-amber' })}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="glass rounded-xl p-3 border border-border-dark/50">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">{t('firewall.stats.byDirection')}
                  <Tooltip title="Répartition par direction" description="Nombre de règles par sens du trafic : entrant, sortant ou les deux.">
                    <HelpCircle className="w-3 h-3 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                  </Tooltip>
                </h4>
                <div className="space-y-1.5">
                  {['inbound', 'outbound', 'both'].map((d) => (
                    <div key={d} className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{directionText(d)}</span>
                      <span className="font-mono text-white">{stats.byDirection[d] ?? 0}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="glass rounded-xl p-3 border border-border-dark/50">
                <h4 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">{t('firewall.stats.byProfile')}
                  <Tooltip title="Répartition par profil réseau" description="Nombre de règles par profil réseau : tous, domaine, privé ou public.">
                    <HelpCircle className="w-3 h-3 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                  </Tooltip>
                </h4>
                <div className="space-y-1.5">
                  {['all', 'domain', 'private', 'public'].map((p) => (
                    <div key={p} className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{profileText(p)}</span>
                      <span className="font-mono text-white">{stats.byProfile[p] ?? 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 glass rounded-xl p-3 border border-border-dark/50">
              <h4 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">{t('firewall.stats.recentlyModified')}
                <Tooltip title="Règles récentes" description="Dernières règles mises à jour, avec leur action, leur nom et la date de modification.">
                  <HelpCircle className="w-3 h-3 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                </Tooltip>
              </h4>
              <div className="space-y-1">
                {stats.recentlyModified.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant={actionVariant(r.action)} size="sm" className="mr-2">{actionLabel(r.action)}</Badge>
                      <span className="text-gray-300 truncate max-w-[160px]">{r.name}</span>
                    </div>
                    <span className="text-xs text-gray-500 font-mono">{formatRelativeTime(r.updatedAt ?? r.createdAt)}</span>
                  </div>
                ))}
                {stats.recentlyModified.length === 0 && <div className="text-xs text-gray-500 text-center py-2">{t('firewall.stats.noRules')}</div>}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-3">{filtersBar()}</div>
        {selectedIds.size > 0 && bulkToolbar()}

        <Card variant="glass" padding="none" className="overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table
                data={filteredRules}
                columns={columns}
                keyAccessor={(row) => row.id}
                onRowClick={(row) => setDetailRuleId(row.id)}
                selectedRows={selectedIds}
                onSelectionChange={setSelectedIds}
                sortable
                filterable={false}
                pagination
                pageSize={25}
                emptyMessage={t('firewall.table.empty')}
                rowClassName={(row) => `group ${!row.enabled ? 'opacity-60' : ''} ${conflictCounts[row.id] ? 'border-l-2 border-l-shield-amber-500' : ''}`}
              />
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center gap-3">
          <Card variant="glass" padding="sm" className="flex-1">
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">{t('firewall.templates.title')}
              <Tooltip title="Modèles rapides" description="Appliquez un modèle de règle courant en un clic pour créer une règle pré-configurée.">
                <HelpCircle className="w-3 h-3 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h3>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {RULE_TEMPLATES.map((tpl, index) => (
                <Tooltip title="Modèle de règle rapide" description="Applique ce modèle pré-configuré pour créer une règle en un clic. Vous pourrez adapter le programme, les ports et le profil avant de l'enregistrer." key={index}>
                  <motion.button
                    key={tpl.id}
                    whileTap={{ scale: 0.95 }}
                  onClick={() => openWizard(mapWizardToRule({
                    name: `Bouclier_${templateName(tpl.id)}`,
                    description: templateDescription(tpl.id),
                    programPath: tpl.programs[0] || '',
                    programName: tpl.programs[0] || '',
                    action: tpl.action,
                    direction: tpl.direction,
                    protocol: tpl.protocol,
                    port: tpl.port,
                    profile: tpl.profile,
                    enabled: true,
                  } as unknown as WizardData))}
                  className="flex flex-col items-center gap-2 px-3 py-2 rounded-xl border border-border-light bg-background-card/50 hover:border-shield-blue-500/50 whitespace-nowrap"
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: tpl.action === 'allow' ? 'shield-green/20' : 'shield-red/20' }}>
                    {tpl.action === 'allow' ? <ShieldCheck className="w-4 h-4 text-shield-green-400" /> : <AlertTriangle className="w-4 h-4 text-shield-red-400" />}
                  </div>
                  <span className="text-xs font-medium text-white">{templateName(tpl.id)}</span>
                  <span className="text-[10px] text-gray-500">{tpl.protocol} {tpl.port}</span>
                  </motion.button>
                </Tooltip>
              ))}
            </div>
          </Card>
          <Card variant="glass" padding="sm" className="w-64">
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">{t('firewall.quickActions.title')}
              <Tooltip title="Actions rapides" description="Créer une règle ou exporter l'ensemble des règles au format JSON ou CSV.">
                <HelpCircle className="w-3 h-3 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
              </Tooltip>
            </h3>
            <div className="space-y-2">
              <Tooltip title="Créer une règle" description="Ouvre l'assistant pour créer une nouvelle règle de pare-feu.">
                <Button size="sm" fullWidth variant="outline" onClick={() => setWizardOpen(true)} leftIcon={<Plus className="w-3 h-3" />}>{t('firewall.quickActions.createRule')}</Button>
              </Tooltip>
              <Tooltip title="Exporter tout (JSON)" description="Télécharge toutes les règles au format JSON (firewall-rules.json).">
                <Button size="sm" fullWidth variant="outline" onClick={() => exportRules('json')} leftIcon={<Download className="w-3 h-3" />}>{t('firewall.quickActions.exportAllJson')}</Button>
              </Tooltip>
              <Tooltip title="Exporter tout (CSV)" description="Télécharge toutes les règles au format CSV (firewall-rules.csv).">
                <Button size="sm" fullWidth variant="outline" onClick={() => exportRules('csv')} leftIcon={<Download className="w-3 h-3" />}>{t('firewall.quickActions.exportAllCsv')}</Button>
              </Tooltip>
            </div>
          </Card>
        </div>
      </div>

      <AnimatePresence>
        {wizardOpen && (
          <Modal isOpen={wizardOpen} onClose={closeWizard} title={editingRule ? t('firewall.modals.editTitle') : t('firewall.modals.createTitle')} size="lg">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{t('firewall.common.step', { current: wizardStep, total: 6 })}</span>
                {STEPS.map((step) => (
                  <span key={step.id} className={clsxStep(step.id, wizardStep)}>
                    {step.icon} {t(step.key)}
                  </span>
                ))}
              </div>
              <div className="h-1 w-full bg-gray-700/50 rounded-full">
                <motion.div
                  className="h-full bg-shield-blue-500 rounded-full shadow-glow-blue"
                  style={{ width: `${(wizardStep / 6) * 100}%` }}
                  animate={{ width: `${(wizardStep / 6) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              {/* Step 1: Program */}
              {wizardStep === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Input label={t('firewall.wizard.step1.ruleName')} value={wizardData.name} onChange={(e) => setWizardField('name', e.target.value)} error={wizardErrors.name} />
                    <Input label={t('firewall.wizard.step1.description')} value={wizardData.description} onChange={(e) => setWizardField('description', e.target.value)} />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Input label={t('firewall.wizard.step1.programPath')} value={wizardData.programPath} onChange={(e) => setWizardField('programPath', e.target.value)} error={wizardErrors.programPath} />
                      <Tooltip title="Parcourir" description="Sélectionnez un fichier exécutable (.exe) pour ce programme.">
                        <Button size="sm" onClick={() => document.getElementById('browse-input')?.click()}>{t('firewall.common.browse')}</Button>
                      </Tooltip>
                      <input id="browse-input" type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setWizardField('programPath', `C:\\Program Files\\${f.name}`) }} />
                    </div>
                    <Input label={t('firewall.wizard.step1.programName')} value={wizardData.programName} onChange={(e) => setWizardField('programName', e.target.value)} disabled />
                    <div className="border border-border-dark/50 rounded-xl p-3 bg-gray-900/30">
                      <p className="text-xs font-medium text-white mb-2">{t('firewall.wizard.step1.runningProcesses')}</p>
                      <Input placeholder={t('firewall.common.searchProcesses')} value="" onChange={() => {}} />
                      <div className="max-h-48 overflow-y-auto space-y-1">
                        {RUNNING_PROCESSES.map((proc, index) => (
                          <Tooltip title="Sélectionner ce programme" description="Renseigne le chemin et le nom du programme dans l'assistant." key={index}>
                            <Button key={proc.pid} variant="ghost" size="sm" fullWidth className="text-left text-sm text-gray-300 hover:text-white hover:bg-white/5" onClick={() => selectProcess(proc)}>
                            <span className="w-20 shrink-0 font-mono text-xs text-gray-500">{proc.name}</span>
                            <span className="flex-1 truncate">{proc.path}</span>
                          </Button>
                        </Tooltip>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Action */}
              {wizardStep === 2 && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    {['allow', 'block'].map((action, index) => (
                      <Tooltip title="Action de la règle" description="Autoriser laisse passer le trafic ; Bloquer refuse le trafic correspondant à cette règle." key={index}>
                        <Button
                          key={action}
                          onClick={() => setWizardField('action', action)}
                        className={clsxButton('flex items-center justify-center gap-2 p-4 rounded-xl text-white border text-sm font-medium', wizardData.action === action)}
                        disabled={saving}
                      >
                        {action === 'allow' ? <ShieldCheck className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                        <span>{actionLabel(action)}</span>
                      </Button>
                      </Tooltip>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{t('firewall.wizard.step2.description')}</p>
                </>
              )}

              {/* Step 3: Direction */}
              {wizardStep === 3 && (
                <>
                  <div className="grid grid-cols-3 gap-4">
                    {['inbound', 'outbound', 'both'].map((direction, index) => (
                      <Tooltip title="Direction du trafic" description="Entrant : trafic vers cet ordinateur ; Sortant : trafic vers le réseau ; Les deux : les deux sens." key={index}>
                        <Button
                          key={direction}
                          onClick={() => setWizardField('direction', direction)}
                        className={clsxButton('flex flex-col items-center justify-center gap-2 p-4 rounded-xl text-white border text-sm font-medium', wizardData.direction === direction)}
                        disabled={saving}
                      >
                        <div className="flex items-center justify-center gap-2">
                          {direction === 'inbound' ? <ArrowIn /> : direction === 'outbound' ? <ArrowOut /> : <ArrowBoth />}
                        </div>
                        <span>{directionText(direction)}</span>
                      </Button>
                      </Tooltip>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{t('firewall.wizard.step3.description')}</p>
                </>
              )}

              {/* Step 4: Protocol & Port */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {['ANY', 'TCP', 'UDP'].map((protocol, index) => (
                      <Tooltip title="Protocole réseau" description="ANY : tous les protocoles ; TCP : orienté connexion (web, email) ; UDP : sans connexion (streaming, jeux, VoIP)." key={index}>
                        <Button
                          key={protocol}
                          onClick={() => setWizardField('protocol', protocol as 'TCP' | 'UDP' | 'ANY')}
                        className={clsxButton('flex items-center justify-center gap-2 p-4 rounded-xl text-white border text-sm font-medium', wizardData.protocol === protocol)}
                        disabled={saving}
                      >
                        {protocol === 'ANY' ? <Link className="w-5 h-5" /> : protocol === 'TCP' ? <Monitor className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                        <span>{protocol === 'ANY' ? t('firewall.wizard.step4.any') : protocol === 'TCP' ? t('firewall.wizard.step4.tcp') : t('firewall.wizard.step4.udp')}</span>
                      </Button>
                      </Tooltip>
                    ))}
                  </div>
                  <Input
                    label={t('firewall.wizard.step4.port')}
                    placeholder={t('firewall.wizard.step4.portPlaceholder')}
                    value={wizardData.port}
                    onChange={(e) => setWizardField('port', e.target.value)}
                    disabled={wizardData.protocol === 'ANY'}
                    error={wizardErrors.port}
                    hint={t('firewall.wizard.step4.portHint')}
                  />
                  <p className="text-xs text-gray-500">{t('firewall.wizard.step4.description')}</p>
                </div>
              )}

              {/* Step 5: Profile */}
              {wizardStep === 5 && (
                <>
                  <div className="grid grid-cols-4 gap-3">
                    {['all', 'domain', 'private', 'public'].map((profile, index) => (
                      <Tooltip title="Profil réseau" description="Tous : domaine, privé et public ; Domaine : réseau d'entreprise ; Privé : maison/bureau ; Public : wifi invité, aéroport." key={index}>
                        <Button
                          key={profile}
                          onClick={() => setWizardField('profile', profile as 'domain' | 'private' | 'public' | 'all')}
                        className={clsxButton('flex flex-col items-center justify-center gap-2 p-4 rounded-xl text-white border text-sm font-medium', wizardData.profile === profile)}
                        disabled={saving}
                      >
                        <Shield className="w-5 h-5" />
                        <span>{profileText(profile)}</span>
                      </Button>
                      </Tooltip>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3">{t('firewall.wizard.step5.description')}</p>
                </>
              )}

              {/* Step 6: Review & Create */}
              {wizardStep === 6 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {reviewRows.map(([label, value]) => (
                      <div key={label} className="border border-border-dark/50 rounded-xl p-3">
                        <span className="text-xs text-gray-500 block mb-0.5">{label}</span>
                        <span className="text-sm text-white truncate">{value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border border-border-dark/50 rounded-xl p-3 bg-amber-500/5">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-shield-amber-400 shrink-0 mt-0.5" />
                      <div className="text-sm text-gray-300">
                        {t('firewall.wizard.step6.warning')}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-border-dark/50">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                {wizardErrors.port && <span className="text-shield-red-400"><AlertTriangle className="w-3 h-3 mr-1" />{wizardErrors.port}</span>}
              </div>
              <div className="flex items-center gap-3">
                <Tooltip title="Précédent" description="Revient à l'étape précédente de l'assistant.">
                  <Button variant="secondary" size="sm" onClick={goPrev} disabled={wizardStep === 1 || saving}>{t('firewall.wizard.step6.back')}</Button>
                </Tooltip>
                {wizardStep === 6 ? (
                <Tooltip title="Enregistrer la règle" description="Crée ou met à jour la règle et l'ajoute à la liste du pare-feu.">
                  <Button onClick={handleSubmitWizard} loading={saving} disabled={saving}>{editingRule ? t('firewall.wizard.step6.update') : t('firewall.wizard.step6.create')}</Button>
                </Tooltip>
                ) : (
                <Tooltip title="Suivant" description="Passe à l'étape suivante de l'assistant.">
                  <Button variant="secondary" size="sm" onClick={goNext} disabled={wizardStep === 6 || saving}>
                    {t('firewall.common.next')} <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </Tooltip>
                )}
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailRule && (
          <Drawer isOpen={!!detailRule} onClose={() => setDetailRuleId(null)} title={t('firewall.detail.title', { name: detailRule.name })} size="lg" position="right">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.action')}</p>
                  <Tooltip title="Action" description="Autoriser laisse passer le trafic ; Bloquer le refuse.">
                    <Badge variant={actionVariant(detailRule.action)} className="mt-1">{actionLabel(detailRule.action)}</Badge>
                  </Tooltip>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.direction')}</p>
                  <Tooltip title="Direction" description="Sens du trafic : entrant, sortant ou les deux.">
                    <Badge variant="info" className="mt-1">{directionText(detailRule.direction)}</Badge>
                  </Tooltip>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.protocol')}</p>
                  <span className="mt-1 font-mono text-white">{detailRule.protocol}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.port')}</p>
                  <span className="mt-1 font-mono text-white">{detailRule.localPort ?? detailRule.remotePort ?? t('firewall.common.any')}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.profile')}</p>
                  <Tooltip title="Profil réseau" description="Profil réseau auquel la règle s'applique.">
                    <Badge variant="neutral" className="mt-1">{profileText(detailRule.profile ?? 'all')}</Badge>
                  </Tooltip>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.program')}</p>
                  <span className="mt-1 text-xs text-gray-300 truncate block">{detailRule.processPath ?? t('firewall.common.any')}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.hitCount')}</p>
                  <span className="mt-1 font-mono text-shield-blue-400 text-lg">{detailRule.hitCount ?? 0}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.lastHit')}</p>
                  <span className="mt-1 text-xs text-gray-400">{detailRule.lastHit ? formatRelativeTime(detailRule.lastHit) : '—'}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.created')}</p>
                  <span className="mt-1 text-xs text-gray-400">{formatDate(detailRule.createdAt, 'MMM d, yyyy HH:mm')}</span>
                </div>
                <div className="glass rounded-xl p-3 border border-border-dark/50">
                  <p className="text-xs text-gray-500">{t('firewall.detail.updated')}</p>
                  <span className="mt-1 text-xs text-gray-400">{formatRelativeTime(detailRule.updatedAt ?? detailRule.createdAt)}</span>
                </div>
              </div>

              {detailRule.description && (
                <Card variant="glass" padding="sm">
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">{t('firewall.detail.description')}</p>
                  <p className="text-sm text-gray-300">{detailRule.description}</p>
                </Card>
              )}

              {processInfo}
              {relatedConnections}

              <div className="pt-4 border-t border-border-dark/50 flex items-center justify-between gap-3">
                <Tooltip title="Modifier la règle" description="Ouvre l'assistant pour mettre à jour cette règle.">
                  <Button variant="ghost" size="sm" onClick={() => { openWizard(detailRule); setDetailRuleId(null) }} leftIcon={<Edit className="w-3 h-3" />}>{t('firewall.common.editRule')}</Button>
                </Tooltip>
                <Tooltip title="Activer / désactiver" description="Bascule la règle entre état actif et inactif.">
                  <Button size="sm" onClick={() => handleToggle(detailRule.id)} disabled={saving}>
                    {detailRule.enabled ? t('firewall.common.disable') : t('firewall.common.enable')}
                  </Button>
                </Tooltip>
                <Tooltip title="Supprimer" description="Supprime définitivement cette règle de pare-feu.">
                  <Button variant="danger" size="sm" onClick={() => { setDetailRuleId(null); handleDelete(detailRule.id) }} disabled={saving}>{t('firewall.common.delete')}</Button>
                </Tooltip>
              </div>
            </div>
          </Drawer>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {autoBlockConfirm && (
          <Modal isOpen={autoBlockConfirm} onClose={() => setAutoBlockConfirm(false)} title={t('firewall.autoBlock.title')} size="md">
            <div className="space-y-4">
              <p className="text-sm text-gray-300">
                {t('firewall.autoBlock.description')}
              </p>
              <Card variant="glass" padding="sm" className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-300">{t('firewall.autoBlock.threatLevels')}</span>
                  <span className="text-sm font-mono text-white">malicious, suspicious</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-300">{t('firewall.autoBlock.direction')}</span>
                  <span className="text-sm font-mono text-white">inbound</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-300">{t('firewall.autoBlock.dryRun')}</span>
                  <span className="text-sm font-mono text-white">{t('firewall.autoBlock.dryRunDesc')}</span>
                </div>
              </Card>
              {lastAutoBlockResult && (
                <Card variant="glass" padding="sm" className="space-y-1 border-shield-green-500/30">
                  <p className="text-xs font-semibold text-shield-green-400">{t('firewall.autoBlock.lastResult')}</p>
                  <p className="text-sm text-gray-300">{t('firewall.autoBlock.blockedCount', { count: lastAutoBlockResult.blocked_count })}</p>
                  {lastAutoBlockResult.errors.length > 0 && (
                    <p className="text-xs text-shield-amber-400">{t('firewall.autoBlock.errors', { count: lastAutoBlockResult.errors.length })}</p>
                  )}
                </Card>
              )}
              <div className="pt-2 flex items-center justify-end gap-3">
                <Tooltip title="Annuler" description="Annule l'opération sans bloquer les menaces.">
                  <Button variant="secondary" onClick={() => setAutoBlockConfirm(false)} disabled={autoBlocking}>
                    {t('firewall.common.cancel')}
                  </Button>
                </Tooltip>
                <Tooltip title="Confirmer et bloquer" description="Bloque toutes les IPs malveillantes/suspectes détectées en créant des règles de pare-feu.">
                  <Button
                    variant="danger"
                    onClick={async () => {
                      try {
                        const result = await autoBlockThreatsHook({ threat_levels: ['malicious', 'suspicious'], direction: 'inbound' })
                        if (result) {
                          setLastAutoBlockResult(result)
                          setAutoBlockConfirm(false)
                        }
                      } catch (err) {
                        toastError(t('firewall.autoBlock.failed'))
                      }
                    }}
                    disabled={autoBlocking}
                    loading={autoBlocking}
                  >
                    {t('firewall.autoBlock.confirm')}
                  </Button>
                </Tooltip>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {resolverRule && (
          <Modal isOpen={resolverRuleId !== null} onClose={() => setResolverRuleId(null)} title={t('firewall.conflict.title')} size="lg">
            <div className="space-y-4">
              <p className="text-sm text-gray-300">
                {t('firewall.conflict.description', { name: resolverRule.name, count: resolverConflicts.length })}
              </p>
              <Card variant="glass" padding="sm">
                <p className="text-xs font-semibold text-gray-400 uppercase mb-2">{t('firewall.conflict.selectedRule')}</p>
                <div className="flex items-center gap-3">
                  <Badge variant={actionVariant(resolverRule.action)} size="sm">{actionLabel(resolverRule.action)}</Badge>
                  <span className="text-sm text-white truncate">{resolverRule.name}</span>
                  <span className="text-xs text-gray-500 ml-auto">{resolverRule.processPath ?? t('firewall.common.any')}</span>
                </div>
              </Card>
              <p className="text-xs font-semibold text-gray-400 uppercase mb-2">{t('firewall.conflict.conflictingRules')}</p>
              <div className="space-y-2">
                {resolverConflicts.map((c) => (
                  <Card key={c.id} variant="glass" padding="sm" className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Badge variant={actionVariant(c.action)} size="sm">{actionLabel(c.action)}</Badge>
                      <div className="min-w-0">
                        <span className="text-sm text-white truncate block">{c.name}</span>
                        <span className="text-xs text-gray-500 truncate">{c.processPath ?? t('firewall.common.any')}</span>
                      </div>
                    </div>
                    <Tooltip title="Désactiver la règle en conflit" description="Désactive cette règle pour résoudre le conflit avec une autre règle.">
                      <Button variant="danger" size="sm" onClick={() => {
                      updateRule({ ...c, enabled: false, updatedAt: new Date() } as FirewallRule)
                      setSaving(true)
                      put(API_ENDPOINTS.firewallRule(c.id), { enabled: false } as RuleCreatePayload).catch(() => {
                        updateRule(c)
                        toastError(t('firewall.conflict.disableFailed'))
                      }).finally(() => setSaving(false))
                    }}>{t('firewall.common.disable')}</Button>
                    </Tooltip>
                  </Card>
                ))}
              </div>
              <div className="flex items-center gap-3 mt-2">
                <Switch label={t('firewall.conflict.autoResolve')} checked={autoResolve} onChange={(e) => setAutoResolve(e.target.checked)} size="sm" />
                <p className="text-xs text-gray-500">{t('firewall.conflict.autoResolveHint')}</p>
              </div>
              <div className="pt-4 border-t border-border-dark/50 flex items-center justify-end gap-3">
                <Tooltip title="Fermer" description="Ferme le gestionnaire de conflits sans appliquer de modification.">
                  <Button variant="secondary" onClick={() => { setResolverRuleId(null); setAutoResolve(false) }}>{t('firewall.common.close')}</Button>
                </Tooltip>
                <Tooltip title="Appliquer les modifications" description="Enregistre les modifications apportées aux règles en conflit.">
                  <Button onClick={() => {
                    if (autoResolve) {
                      resolverConflicts.forEach((c) => {
                        updateRule({ ...c, enabled: false, updatedAt: new Date() } as FirewallRule)
                        put(API_ENDPOINTS.firewallRule(c.id), { enabled: false } as RuleCreatePayload).catch(() => {
                          updateRule(c)
                          toastError(t('firewall.conflict.disableFailed'))
                        })
                      })
                    }
                    setResolverRuleId(null)
                    setAutoResolve(false)
                  }}>{t('firewall.common.applyChanges')}</Button>
                </Tooltip>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

function clsxStep(id: number, current: number) {
  if (id === current) return 'text-shield-blue-400 flex items-center gap-1 font-medium'
  if (id < current) return 'text-shield-green-400 flex items-center gap-1'
  return 'text-gray-500 flex items-center gap-1'
}

function clsxButton(base: string, active: boolean) {
  return active ? `${base} bg-shield-blue-600 border-shield-blue-500/50 shadow-glow-blue` : `${base} bg-background-card border-border-light hover:bg-white/5`
}

function ArrowIn() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 3L8 6l3 3M11 21V3M8 6h3v3" /></svg>
  )
}
function ArrowOut() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 3L16 6l-3 3M13 21V3M16 6h-3v3" /></svg>
  )
}
function ArrowBoth() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v18M3 12h18" /></svg>
  )
}
