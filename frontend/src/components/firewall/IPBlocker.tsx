import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Shield, ShieldOff, X, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { Modal, Button, Input } from '@/components/ui'
import { Tooltip } from '@/components/ui/Tooltip'
import { useApp } from '@/context/AppContext'
import { useToast } from '@/hooks/useToast'

interface IPBlockerProps {
  isOpen: boolean
  onClose: () => void
}

export function IPBlocker({ isOpen, onClose }: IPBlockerProps) {
  const { t } = useTranslation()
  const { blockIP, unblockIP, fetchBlockedIPs, state } = useApp()
  const { success: toastSuccess, error: toastError } = useToast()

  const [ip, setIp] = useState('')
  const [direction, setDirection] = useState<'inbound' | 'outbound'>('inbound')
  const [isBlocking, setIsBlocking] = useState(false)
  const [isUnblocking, setIsUnblocking] = useState<string | null>(null)
  const [validationError, setValidationError] = useState('')

  const blockedIPs = state.blockedIPs

  const validateIP = (value: string): boolean => {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/
    if (ipv4Regex.test(value)) {
      const parts = value.split('.').map(Number)
      return parts.every(part => part >= 0 && part <= 255)
    }
    return ipv6Regex.test(value)
  }

  const handleIpChange = (value: string) => {
    setIp(value)
    if (value && !validateIP(value)) {
      setValidationError(t('ipBlocker.validation.invalidIp'))
    } else {
      setValidationError('')
    }
  }

  const handleBlock = async () => {
    if (!ip.trim() || !validateIP(ip.trim())) {
      setValidationError(t('ipBlocker.validation.invalidIp'))
      return
    }

    setIsBlocking(true)
    setValidationError('')
    try {
      await blockIP(ip.trim(), direction)
      toastSuccess(t('ipBlocker.toast.blocked', { ip: ip.trim() }))
      setIp('')
      onClose()
    } catch (error) {
      const message = error instanceof Error ? error.message : t('ipBlocker.toast.blockFailed')
      toastError(message)
    } finally {
      setIsBlocking(false)
    }
  }

  const handleUnblock = async (ipToUnblock: string) => {
    setIsUnblocking(ipToUnblock)
    try {
      await unblockIP(ipToUnblock)
      toastSuccess(t('ipBlocker.toast.unblocked', { ip: ipToUnblock }))
    } catch (error) {
      const message = error instanceof Error ? error.message : t('ipBlocker.toast.unblockFailed')
      toastError(message)
    } finally {
      setIsUnblocking(null)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('ipBlocker.title')}
      description={t('ipBlocker.description')}
      size="md"
      showCloseButton={true}
      closeOnOverlayClick={true}
      closeOnEscape={true}
    >
      <div className="space-y-6">
        <div className="glass rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-shield-blue-400" />
            {t('ipBlocker.blockSection.title')}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">{t('ipBlocker.blockSection.ipLabel')}</label>
              <Tooltip title="Adresse IP" description="Entrez l'adresse IP à bloquer (IPv4 ou IPv6). Ex: 192.168.1.100 ou 2001:db8::1" position="top">
                <Input
                  value={ip}
                  onChange={(e) => handleIpChange(e.target.value)}
                  placeholder="192.168.1.100"
                  error={validationError}
                  disabled={isBlocking}
                />
              </Tooltip>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">{t('ipBlocker.blockSection.directionLabel')}</label>
              <Tooltip title="Direction" description="inbound : bloque le trafic entrant vers cette IP. outbound : bloque le trafic sortant vers cette IP." position="top">
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="direction"
                      value="inbound"
                      checked={direction === 'inbound'}
                      onChange={() => setDirection('inbound')}
                      className="w-4 h-4 text-shield-blue-500 border-gray-600 focus:ring-shield-blue-500"
                    />
                    <span className="text-sm text-white">{t('ipBlocker.blockSection.inbound')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="direction"
                      value="outbound"
                      checked={direction === 'outbound'}
                      onChange={() => setDirection('outbound')}
                      className="w-4 h-4 text-shield-blue-500 border-gray-600 focus:ring-shield-blue-500"
                    />
                    <span className="text-sm text-white">{t('ipBlocker.blockSection.outbound')}</span>
                  </label>
                </div>
              </Tooltip>
            </div>
            <div className="flex justify-end">
              <Tooltip title="Bloquer l'IP" description="Crée une règle de pare-feu pour bloquer le trafic vers/depuis cette adresse IP." position="top">
                <Button
                  variant="danger"
                  onClick={handleBlock}
                  disabled={isBlocking || !ip.trim() || !validateIP(ip.trim())}
                  leftIcon={isBlocking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                >
                  {isBlocking ? t('ipBlocker.blockSection.blocking') : t('ipBlocker.blockSection.block')}
                </Button>
              </Tooltip>
            </div>
          </div>
        </div>

        <div className="glass rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <ShieldOff className="w-4 h-4 text-shield-amber-400" />
            {t('ipBlocker.blockedList.title')} <Badge variant="info" size="sm">{blockedIPs.length}</Badge>
          </h3>
          {blockedIPs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShieldOff className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>{t('ipBlocker.blockedList.empty')}</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {blockedIPs.map((blocked) => (
                <motion.div
                  key={blocked.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-3 rounded-lg border border-border-dark/50 bg-background-card/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-shield-red-500/20 border border-shield-red-500/30 flex items-center justify-center">
                      <ShieldOff className="w-4 h-4 text-shield-red-400" />
                    </div>
                    <div>
                      <div className="font-mono text-white">{blocked.ip}</div>
                      <div className="text-xs text-gray-400 capitalize">{blocked.direction}</div>
                    </div>
                  </div>
                  <Tooltip title="Débloquer" description="Supprime la règle de blocage pour cette adresse IP." position="top">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleUnblock(blocked.ip)}
                      disabled={isUnblocking === blocked.ip}
                      aria-label={t('ipBlocker.blockedList.unblock', { ip: blocked.ip })}
                    >
                      {isUnblocking === blocked.ip ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                    </Button>
                  </Tooltip>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default IPBlocker