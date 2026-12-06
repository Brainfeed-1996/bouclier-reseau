import { useState, useCallback, useEffect } from 'react'
import { useAlerts as useAlertsContext } from '@/context/AppContext'
import { useConfig } from '@/context/AppContext'
import type { Alert } from '@/types'

export function useAlerts() {
  const { alerts, addAlert, acknowledgeAlert, dismissAlert, clearAlerts } = useAlertsContext()
  const { config } = useConfig()
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [desktopNotifications, setDesktopNotifications] = useState(false)

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        setDesktopNotifications(permission === 'granted')
      })
    } else if ('Notification' in window) {
      setDesktopNotifications(Notification.permission === 'granted')
    }
  }, [])

  const handleAcknowledge = useCallback((id: string) => {
    acknowledgeAlert(id)
  }, [acknowledgeAlert])

  const handleDismiss = useCallback((id: string) => {
    dismissAlert(id)
  }, [dismissAlert])

  const handleClearAll = useCallback(() => {
    clearAlerts()
  }, [clearAlerts])

  const handleAcknowledgeAll = useCallback(() => {
    alerts.filter(a => !a.acknowledged && !a.dismissed).forEach(a => acknowledgeAlert(a.id))
  }, [alerts, acknowledgeAlert])

  const handleDismissAll = useCallback(() => {
    alerts.filter(a => !a.dismissed).forEach(a => dismissAlert(a.id))
  }, [alerts, dismissAlert])

  const getAlertsBySeverity = useCallback((severity: Alert['severity']) => {
    return alerts.filter(a => a.severity === severity)
  }, [alerts])

  const getAlertsByType = useCallback((type: Alert['type']) => {
    return alerts.filter(a => a.type === type)
  }, [alerts])

  const getUnacknowledged = useCallback(() => {
    return alerts.filter(a => !a.acknowledged && !a.dismissed)
  }, [alerts])

  const getCriticalAlerts = useCallback(() => {
    return alerts.filter(a => a.severity === 'critical' && !a.dismissed)
  }, [alerts])

  const stats = {
    total: alerts.length,
    unacknowledged: alerts.filter(a => !a.acknowledged && !a.dismissed).length,
    critical: alerts.filter(a => a.severity === 'critical').length,
    warning: alerts.filter(a => a.severity === 'warning').length,
    info: alerts.filter(a => a.severity === 'info').length,
    acknowledged: alerts.filter(a => a.acknowledged).length,
    dismissed: alerts.filter(a => a.dismissed).length,
    byType: alerts.reduce((acc, alert) => {
      acc[alert.type] = (acc[alert.type] || 0) + 1
      return acc
    }, {} as Record<string, number>),
  }

  return {
    alerts,
    stats,
    soundEnabled,
    setSoundEnabled,
    desktopNotifications,
    setDesktopNotifications,
    handleAcknowledge,
    handleDismiss,
    handleClearAll,
    handleAcknowledgeAll,
    handleDismissAll,
    getAlertsBySeverity,
    getAlertsByType,
    getUnacknowledged,
    getCriticalAlerts,
  }
}