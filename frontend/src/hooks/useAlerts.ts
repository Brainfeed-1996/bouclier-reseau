import { useState, useCallback, useEffect } from 'react'
import { useAlerts as useAlertsContext } from '@/context/AppContext'
import { useConfig } from '@/context/AppContext'
import type { Alert } from '@/types'

export function useAlerts() {
  const { alerts, addAlert, acknowledgeAlert, dismissAlert, clearAlerts } = useAlertsContext()
  const { config } = useConfig()
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [desktopNotifications, setDesktopNotifications] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        setDesktopNotifications(permission === 'granted')
      })
    } else if ('Notification' in window) {
      setDesktopNotifications(Notification.permission === 'granted')
    }

    audioRef.current = new Audio('/alert-sound.mp3')
    audioRef.current.volume = 0.3
    audioRef.current.preload = 'auto'

    return () => {
      audioRef.current?.pause()
    }
  }, [])

  const playAlertSound = useCallback((severity: Alert['severity']) => {
    if (!soundEnabled || !config?.voice?.enabled) return
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {})
    }
  }, [soundEnabled, config?.voice?.enabled])

  const showDesktopNotification = useCallback((alert: Alert) => {
    if (!desktopNotifications || !config?.general?.notificationsEnabled) return
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(alert.title, {
        body: alert.message,
        icon: '/shield-icon.svg',
        tag: alert.id,
        requireInteraction: alert.severity === 'critical',
      })
      notification.onclick = () => {
        window.focus()
        acknowledgeAlert(alert.id)
      }
    }
  }, [desktopNotifications, config?.general?.notificationsEnabled, acknowledgeAlert])

  useEffect(() => {
    const unacknowledged = alerts.filter(a => !a.acknowledged && !a.dismissed)
    if (unacknowledged.length > 0) {
      const latest = unacknowledged[0]
      playAlertSound(latest.severity)
      showDesktopNotification(latest)
    }
  }, [alerts, playAlertSound, showDesktopNotification])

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

import { useRef } from 'react'