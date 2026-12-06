import { useState, useCallback, useEffect } from 'react'
import { useToast } from './useToast'
import { useTranslation } from './useTranslation'

interface NotificationPrefs {
  desktopEnabled: boolean
  soundEnabled: boolean
  volume: number
  criticalOnly: boolean
  autoAcknowledge: boolean
  autoAcknowledgeDelay: number
}

interface UseNotificationsReturn {
  prefs: NotificationPrefs
  setNotificationPrefs: (prefs: Partial<NotificationPrefs>) => void
  requestDesktopPermission: () => Promise<NotificationPermission>
  showDesktopNotification: (title: string, options?: NotificationOptions) => void
  playNotificationSound: () => void
  permission: NotificationPermission
}

const DEFAULT_PREFS: NotificationPrefs = {
  desktopEnabled: false,
  soundEnabled: true,
  volume: 0.5,
  criticalOnly: true,
  autoAcknowledge: false,
  autoAcknowledgeDelay: 30,
}

const STORAGE_KEY = 'shield:notificationPrefs'

export function useNotifications(): UseNotificationsReturn {
  const { success, error: toastError, info } = useToast()
  const { t } = useTranslation()
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? { ...DEFAULT_PREFS, ...JSON.parse(stored) } : DEFAULT_PREFS
    } catch {
      return DEFAULT_PREFS
    }
  })

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    } catch {
      // Ignore storage errors
    }
  }, [prefs])

  const setNotificationPrefs = useCallback((newPrefs: Partial<NotificationPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...newPrefs }))
  }, [])

  const requestDesktopPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      toastError(t('toast.desktopNotificationDenied'))
      return 'denied'
    }

    const perm = await Notification.requestPermission()
    setPermission(perm)

    if (perm === 'granted') {
      setNotificationPrefs({ desktopEnabled: true })
      success(t('toast.desktopNotificationEnabled'))
    } else {
      setNotificationPrefs({ desktopEnabled: false })
      toastError(t('toast.desktopNotificationDenied'))
    }

    return perm
  }, [toastError, success, t, setNotificationPrefs])

  const showDesktopNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (!prefs.desktopEnabled || permission !== 'granted') {
      return
    }

    if (prefs.criticalOnly && !options?.tag?.includes('critical')) {
      return
    }

    const notification = new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options,
    })

    if (prefs.soundEnabled) {
      playNotificationSound()
    }

    notification.onclick = () => {
      window.focus()
      notification.close()
    }

    setTimeout(() => notification.close(), 10000)
  }, [prefs, permission])

  const playNotificationSound = useCallback(() => {
    if (!prefs.soundEnabled) return

    try {
      const audioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      gainNode.gain.value = prefs.volume * 0.1

      oscillator.start()
      oscillator.stop(audioContext.currentTime + 0.2)
    } catch {
      // Fallback to simple beep
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT')
      audio.volume = prefs.volume
      audio.play().catch(() => {})
    }
  }, [prefs.soundEnabled, prefs.volume])

  return {
    prefs,
    setNotificationPrefs,
    requestDesktopPermission,
    showDesktopNotification,
    playNotificationSound,
    permission,
  }
}