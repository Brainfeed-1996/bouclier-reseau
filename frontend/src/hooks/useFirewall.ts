import { useState, useCallback } from 'react'
import { useFirewallRules } from '@/context/AppContext'
import type { FirewallRule } from '@/types'

interface RuleFormData {
  name: string
  description: string
  enabled: boolean
  action: 'allow' | 'block' | 'monitor'
  direction: 'inbound' | 'outbound' | 'both'
  protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY'
  localPort: string
  remotePort: string
  localAddress: string
  remoteAddress: string
  processPath: string
  priority: number
  tags: string[]
}

const defaultFormData: RuleFormData = {
  name: '',
  description: '',
  enabled: true,
  action: 'block',
  direction: 'inbound',
  protocol: 'ANY',
  localPort: '',
  remotePort: '',
  localAddress: '',
  remoteAddress: '',
  processPath: '',
  priority: 100,
  tags: [],
}

export function useFirewall() {
  const { rules, selectedRule, setRules, addRule, updateRule, removeRule, setSelectedRule } = useFirewallRules()
  const [formData, setFormData] = useState<RuleFormData>(defaultFormData)
  const [isEditing, setIsEditing] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof RuleFormData, string>>>({})

  const validateForm = useCallback((data: RuleFormData): boolean => {
    const newErrors: Partial<Record<keyof RuleFormData, string>> = {}

    if (!data.name.trim()) {
      newErrors.name = 'Rule name is required'
    }
    if (data.name.length > 64) {
      newErrors.name = 'Rule name must be 64 characters or less'
    }
    if ((data.action === 'allow' || data.action === 'block') && data.protocol !== 'ICMP' && data.protocol !== 'ANY') {
      if (data.localPort && !/^(\d+|\d+-\d+)(,\s*(\d+|\d+-\d+))*$/.test(data.localPort)) {
        newErrors.localPort = 'Invalid port format (e.g., 80, 80-90, 80,443)'
      }
      if (data.remotePort && !/^(\d+|\d+-\d+)(,\s*(\d+|\d+-\d+))*$/.test(data.remotePort)) {
        newErrors.remotePort = 'Invalid port format'
      }
    }
    if (data.localAddress && !/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(data.localAddress) && data.localAddress !== 'any') {
      newErrors.localAddress = 'Invalid IP address format'
    }
    if (data.remoteAddress && !/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(data.remoteAddress) && data.remoteAddress !== 'any') {
      newErrors.remoteAddress = 'Invalid IP address format'
    }
    if (data.priority < 1 || data.priority > 65535) {
      newErrors.priority = 'Priority must be between 1 and 65535'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [])

  const openCreateForm = useCallback(() => {
    setFormData(defaultFormData)
    setErrors({})
    setIsEditing(false)
    setSelectedRule(null)
    setShowForm(true)
  }, [setSelectedRule])

  const openEditForm = useCallback((rule: FirewallRule) => {
    setFormData({
      name: rule.name,
      description: rule.description,
      enabled: rule.enabled,
      action: rule.action,
      direction: rule.direction,
      protocol: rule.protocol,
      localPort: typeof rule.localPort === 'number' ? String(rule.localPort) : rule.localPort || '',
      remotePort: typeof rule.remotePort === 'number' ? String(rule.remotePort) : rule.remotePort || '',
      localAddress: rule.localAddress || '',
      remoteAddress: rule.remoteAddress || '',
      processPath: rule.processPath || '',
      priority: rule.priority,
      tags: [...rule.tags],
    })
    setErrors({})
    setIsEditing(true)
    setSelectedRule(rule)
    setShowForm(true)
  }, [setSelectedRule])

  const closeForm = useCallback(() => {
    setShowForm(false)
    setFormData(defaultFormData)
    setErrors({})
    setIsEditing(false)
    setSelectedRule(null)
  }, [setSelectedRule])

  const handleSubmit = useCallback(async () => {
    if (!validateForm(formData)) return false

    const ruleData: Omit<FirewallRule, 'id' | 'createdAt' | 'updatedAt' | 'hitCount' | 'lastHit' | 'conflicts'> = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      enabled: formData.enabled,
      action: formData.action,
      direction: formData.direction,
      protocol: formData.protocol,
      localPort: formData.localPort ? (formData.protocol === 'ICMP' ? undefined : parsePortString(formData.localPort)) : undefined,
      remotePort: formData.remotePort ? (formData.protocol === 'ICMP' ? undefined : parsePortString(formData.remotePort)) : undefined,
      localAddress: formData.localAddress || undefined,
      remoteAddress: formData.remoteAddress || undefined,
      processPath: formData.processPath || undefined,
      priority: formData.priority,
      tags: formData.tags.filter(t => t.trim()),
    }

    if (isEditing && selectedRule) {
      updateRule({ ...selectedRule, ...ruleData, updatedAt: new Date() })
    } else {
      addRule({
        ...ruleData,
        id: crypto.randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
        hitCount: 0,
        conflicts: [],
      } as FirewallRule)
    }

    closeForm()
    return true
  }, [formData, isEditing, selectedRule, validateForm, addRule, updateRule, closeForm])

  const handleDelete = useCallback((id: string) => {
    if (window.confirm('Are you sure you want to delete this rule?')) {
      removeRule(id)
    }
  }, [removeRule])

  const toggleEnabled = useCallback((rule: FirewallRule) => {
    updateRule({ ...rule, enabled: !rule.enabled, updatedAt: new Date() })
  }, [updateRule])

  const moveRule = useCallback((ruleId: string, direction: 'up' | 'down') => {
    const index = rules.findIndex(r => r.id === ruleId)
    if (index === -1) return

    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= rules.length) return

    const newRules = [...rules]
    const [moved] = newRules.splice(index, 1)
    newRules.splice(newIndex, 0, moved)
    
    newRules.forEach((rule, i) => {
      if (rule.priority !== i * 10 + 10) {
        updateRule({ ...rule, priority: i * 10 + 10 })
      }
    })
  }, [rules, updateRule])

  const checkConflicts = useCallback((rule: FirewallRule): FirewallRule[] => {
    return rules.filter(r => 
      r.id !== rule.id &&
      r.enabled &&
      r.action !== rule.action &&
      ((r.direction === rule.direction || r.direction === 'both' || rule.direction === 'both') &&
       (r.protocol === rule.protocol || r.protocol === 'ANY' || rule.protocol === 'ANY') &&
       portsOverlap(r.localPort, rule.localPort) &&
       portsOverlap(r.remotePort, rule.remotePort) &&
       addressesOverlap(r.localAddress, rule.localAddress) &&
       addressesOverlap(r.remoteAddress, rule.remoteAddress))
    )
  }, [rules])

  return {
    rules,
    selectedRule,
    formData,
    setFormData,
    errors,
    isEditing,
    showForm,
    openCreateForm,
    openEditForm,
    closeForm,
    handleSubmit,
    handleDelete,
    toggleEnabled,
    moveRule,
    checkConflicts,
    setShowForm,
  }
}

function parsePortString(portStr: string): number | string {
  if (/^\d+$/.test(portStr)) return parseInt(portStr, 10)
  return portStr
}

function portsOverlap(port1: number | string | undefined, port2: number | string | undefined): boolean {
  if (!port1 || !port2) return true
  if (port1 === 'any' || port2 === 'any') return true
  if (typeof port1 === 'number' && typeof port2 === 'number') return port1 === port2
  return String(port1) === String(port2)
}

function addressesOverlap(addr1: string | undefined, addr2: string | undefined): boolean {
  if (!addr1 || !addr2) return true
  if (addr1 === 'any' || addr2 === 'any') return true
  return addr1 === addr2
}