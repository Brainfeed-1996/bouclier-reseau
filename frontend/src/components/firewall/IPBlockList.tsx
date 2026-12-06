import { useCallback, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ShieldOff, Trash2, Clock, AlertTriangle, Loader2, RotateCcw } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/hooks/useTranslation'
import { Button, Badge, Input, ConfirmModal, Tooltip } from '@/components/ui'
import { useBlockedIPs, useBlockedIPsActions } from '@/context/AppContext'
import { useToast } from '@/hooks/useToast'
import { formatDate } from '@/utils/formatters'
import type { BlockedIP } from '@/types'

interface IPBlockListProps {
  className?: string
}

export function IPBlockList({ className }: IPBlockListProps = {}) {
  const { t } = useTranslation()
  const { blockedIPs, setBlockedIPs } = useBlockedIPs()
  const { blockIP, unblockIP, fetchBlockedIPs } = useBlockedIPsActions()
  const { success: toastSuccess, error: toastError } = useToast()

  const [ipInput, setIpInput] = useState('')
  const [direction, setDirection] = useState<'inbound' | 'outbound'>('inbound')
  const [reason, setReason] = useState('')
  const [isBlocking, setIsBlocking] = useState(false)
  const [isUnblocking, setIsUnblocking] = useState<Set<string>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<BlockedIP | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const validateIP = (value: string): boolean => {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/
    if (ipv4Regex.test(value)) {
      const parts = value.split('.').map(Number)
      return parts.every((part) => part >= 0 && part <= 255)
    }
    return false
  }

  const handleBlock = async () => {
    const value = ipInput.trim()
    if (!value || !validateIP(value)) return
    setIsBlocking(true)
    try {
      await blockIP(value, direction)
      toastSuccess(t('ipBlockList.toast.blocked', { ip: value }))
      setIpInput('')
      setReason('')
      await fetchBlockedIPs()
    } catch (error) {
      toastError(error instanceof Error ? error.message : t('ipBlockList.toast.blockFailed'))
    } finally {
      setIsBlocking(false)
    }
  }

  const handleUnblock = async (ip: string) => {
    setIsUnblocking((prev) => new Set([...prev, ip]))
    try {
      await unblockIP(ip)
      toastSuccess(t('ipBlockList.toast.unblocked', { ip }))
      await fetchBlockedIPs()
    } catch (error) {
      toastError(error instanceof Error ? error.message : t('ipBlockList.toast.unblockFailed'))
    } finally {
      setIsUnblocking((prev) => {
        const next = new Set(prev)
        next.delete(ip)
        return next
      })
    }
  }

  const handleUnblockAll = async () => {
    setIsUnblocking(new Set(blockedIPs.map((b) => b.ip)))
    try {
      await Promise.all(blockedIPs.map((b) => unblockIP(b.ip)))
      toastSuccess(t('ipBlockList.toast.unblockedAll', { count: blockedIPs.length }))
      await fetchBlockedIPs()
    } catch (error) {
      toastError(error instanceof Error ? error.message : t('ipBlockList.toast.unblockFailed'))
    } finally {
      setIsUnblocking(new Set())
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBlockedIPs(blockedIPs.filter((b) => b.id !== deleteTarget.id))
    setDeleteTarget(null)
    toastSuccess(t('ipBlockList.toast.deleted', { ip: deleteTarget.ip }))
  }

  const filtered = useMemo(() => blockedIPs, [blockedIPs])

  const expiredCount = filtered.filter((b) => b.expiresAt && new Date(b.expiresAt) < new Date()).length

  return (
    <div className={clsx('space-y-4', className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-shield-red-500/15 border border-shield-red-500/30 flex items-center justify-center">
            <ShieldOff className="w-5 h-5 text-shield-red-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{t('ipBlockList.title')}</h3>
            <p className="text-xs text-gray-400">{t('ipBlockList.subtitle')}</p>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRefreshing(true)}
            disabled={refreshing}
            leftIcon={<RotateCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            {t('common.refresh')}
          </Button>
          {blockedIPs.length > 0 && (
            <Button
              variant="danger"
              size="sm"
              onClick={handleUnblockAll}
              disabled={isUnblocking.size > 0}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              {t('ipBlockList.unblockAll')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Badge variant="info" size="sm">
          {t('ipBlockList.badge.total', { count: blockedIPs.length })}
        </Badge>
        <Badge variant="warning" size="sm">
          {t('ipBlockList.badge.expired', { count: expiredCount })}
        </Badge>
        <Badge variant="danger" size="sm">
          {t('ipBlockList.badge.inbound', { count: filtered.filter((b) => b.direction === 'inbound').length })}
        </Badge>
        <Badge variant="info" size="sm">
          {t('ipBlockList.badge.outbound', { count: filtered.filter((b) => b.direction === 'outbound').length })}
        </Badge>
      </div>

      <div className="rounded-xl border border-border-light/50 bg-background-card/50">
        <div className="p-4 border-b border-border-light/50 flex items-center gap-3">
          <Input
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder={t('ipBlockList.placeholder')}
            className="w-full sm:w-64"
          />
          <SelectLike
            value={direction}
            onChange={(v) => setDirection(v as 'inbound' | 'outbound')}
            options={[
              { value: 'inbound', label: t('ipBlockList.direction.inbound') },
              { value: 'outbound', label: t('ipBlockList.direction.outbound') },
            ]}
          />
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('ipBlockList.reasonPlaceholder')}
            className="w-full sm:w-64"
          />
          <Button
            variant="danger"
            onClick={handleBlock}
            disabled={isBlocking || !ipInput.trim() || !validateIP(ipInput.trim())}
            leftIcon={<Loader2 className="w-4 h-4 animate-spin" />}
          >
            {isBlocking ? t('ipBlockList.blocking') : t('ipBlockList.block')}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-border-light/50">
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.ip')}</th>
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.direction')}</th>
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.reason')}</th>
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.created')}</th>
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.expires')}</th>
                <th className="text-left py-3 px-4 font-medium">{t('ipBlockList.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <ShieldOff className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p>{t('ipBlockList.empty')}</p>
                  </td>
                </tr>
              ) : (
                filtered.map((blocked) => {
                  const expired = blocked.expiresAt ? new Date(blocked.expiresAt) < new Date() : false
                  return (
                    <motion.tr
                      key={blocked.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-b border-border-light/50 bg-white/5"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-shield-red-500/20 border border-shield-red-500/30 flex items-center justify-center">
                            <ShieldOff className="w-3.5 h-3.5 text-shield-red-400" />
                          </div>
                          <span className="font-mono text-white">{blocked.ip}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={blocked.direction === 'inbound' ? 'danger' : 'info'}
                          size="sm"
                        >
                          {blocked.direction === 'inbound' ? t('ipBlockList.direction.inbound') : t('ipBlockList.direction.outbound')}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-gray-400 truncate max-w-xs">
                        {blocked.reason ?? t('ipBlockList.noReason')}
                      </td>
                      <td className="py-3 px-4 text-gray-400 font-mono text-xs">
                        {formatDate(blocked.createdAt, 'MMM d, HH:mm')}
                      </td>
                      <td className="py-3 px-4">
                        {blocked.expiresAt ? (
                          <span
                            className={clsx(
                              'font-mono text-xs',
                              expired ? 'text-shield-red-400' : 'text-gray-400',
                            )}
                          >
                            {formatDate(blocked.expiresAt, 'MMM d, HH:mm')}
                            {expired && <AlertTriangle className="w-3 h-3 ml-1 inline" />}
                          </span>
                        ) : (
                          <span className="text-gray-500 text-xs italic">{t('ipBlockList.never')}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Tooltip title={t('ipBlockList.unblock')} description="Supprimer la règle de blocage pour cette adresse IP.">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleUnblock(blocked.ip)}
                              disabled={isUnblocking.has(blocked.ip)}
                              aria-label={t('ipBlockList.unblock', { ip: blocked.ip })}
                            >
                              {isUnblocking.has(blocked.ip) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <ShieldOff className="w-4 h-4 text-shield-green-400" />
                              )}
                            </Button>
                          </Tooltip>
                          <Tooltip title={t('common.delete')}>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(blocked)}
                              aria-label={t('common.delete', { name: blocked.ip })}
                            >
                              <Trash2 className="w-4 h-4 text-gray-500 hover:text-shield-red-400" />
                            </Button>
                          </Tooltip>
                        </div>
                      </td>
                    </motion.tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('ipBlockList.deleteModal.title')}
        message={t('ipBlockList.deleteModal.confirm', { ip: deleteTarget?.ip ?? '' })}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant="danger"
      />
    </div>
  )
}

function SelectLike({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="input w-full sm:w-32 bg-white/5 border border-border-light/50 text-white text-sm"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export default IPBlockList
