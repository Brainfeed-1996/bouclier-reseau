/**
 * Enhanced typed helpers around `react-hot-toast` for consistent notifications.
 * Supports persistent alerts, sound notifications, and badge counters.
 */
import { useCallback, useRef, useEffect, useState } from 'react'
import toast, { type ToastOptions, type Toast } from 'react-hot-toast'

const baseOptions: ToastOptions = {
  duration: 4000,
  style: {
    background: 'rgba(17, 24, 39, 0.95)',
    border: '1px solid rgba(51, 65, 85, 0.5)',
    color: '#fff',
    backdropFilter: 'blur(20px)',
    borderRadius: '1rem',
    padding: '1rem',
  },
}

const persistentOptions: ToastOptions = {
  ...baseOptions,
  duration: Infinity,
  style: {
    ...baseOptions.style,
    border: '1px solid rgba(239, 68, 68, 0.5)',
    background: 'rgba(127, 29, 29, 0.95)',
  },
  iconTheme: {
    primary: '#ef4444',
    secondary: '#fff',
  },
}

const criticalOptions: ToastOptions = {
  ...baseOptions,
  duration: 10000,
  style: {
    ...baseOptions.style,
    border: '1px solid rgba(239, 68, 68, 0.5)',
    background: 'rgba(127, 29, 29, 0.95)',
  },
}

const warningOptions: ToastOptions = {
  ...baseOptions,
  duration: 6000,
  style: {
    ...baseOptions.style,
    border: '1px solid rgba(245, 158, 11, 0.5)',
    background: 'rgba(146, 64, 14, 0.95)',
  },
  icon: '⚠️',
}

interface NotificationSoundOptions {
  enabled: boolean
  volume: number
}

let audioContext: AudioContext | null = null
let notificationSoundEnabled = true
let notificationVolume = 0.3

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  }
  return audioContext
}

export function playNotificationSound(type: 'success' | 'error' | 'warning' | 'info' | 'critical' = 'info') {  if (!notificationSoundEnabled) return

  try {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended') {
      ctx.resume()
    }

    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    gainNode.gain.setValueAtTime(0, ctx.currentTime)
    gainNode.gain.linearRampToValueAtTime(notificationVolume * 0.3, ctx.currentTime + 0.01)

    switch (type) {
      case 'success':
        oscillator.frequency.setValueAtTime(523.25, ctx.currentTime) // C5
        oscillator.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1) // E5
        oscillator.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2) // G5
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
        oscillator.stop(ctx.currentTime + 0.5)
        break
      case 'error':
      case 'critical':
        oscillator.frequency.setValueAtTime(349.23, ctx.currentTime) // F4
        oscillator.frequency.setValueAtTime(329.63, ctx.currentTime + 0.15) // E4
        oscillator.frequency.setValueAtTime(293.66, ctx.currentTime + 0.3) // D4
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
        oscillator.stop(ctx.currentTime + 0.6)
        break
      case 'warning':
        oscillator.frequency.setValueAtTime(440, ctx.currentTime) // A4
        oscillator.frequency.setValueAtTime(440, ctx.currentTime + 0.1)
        oscillator.frequency.setValueAtTime(440, ctx.currentTime + 0.2)
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
        oscillator.stop(ctx.currentTime + 0.4)
        break
      default:
        oscillator.frequency.setValueAtTime(659.25, ctx.currentTime) // E5
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
        oscillator.stop(ctx.currentTime + 0.3)
    }

    oscillator.type = 'sine'
    oscillator.start(ctx.currentTime)
  } catch {
    // Silently fail if Web Audio API is not available
  }
}

export function setNotificationSoundEnabled(enabled: boolean) {
  notificationSoundEnabled = enabled
}

export function setNotificationVolume(volume: number) {
  notificationVolume = Math.max(0, Math.min(1, volume))
}

export function getNotificationSoundSettings(): NotificationSoundOptions {
  return { enabled: notificationSoundEnabled, volume: notificationVolume }
}

export function useToast() {
  const [persistentToasts, setPersistentToasts] = useState<Map<string, Toast>>(new Map())
  const toastCounterRef = useRef(0)

  const dismiss = useCallback((toastId?: string) => {
    if (toastId) {
      toast.dismiss(toastId)
      setPersistentToasts(prev => {
        const next = new Map(prev)
        next.delete(toastId)
        return next
      })
    } else {
      toast.dismiss()
      setPersistentToasts(new Map())
    }
  }, [])

  const success = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('success')
    return toast.success(message, { ...baseOptions, ...options })
  }, [])

  const error = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('error')
    return toast.error(message, { ...baseOptions, ...options })
  }, [])

  const critical = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('critical')
    const id = toast(message, { ...criticalOptions, ...options, icon: '🚨' })
    setPersistentToasts(prev => {
      const next = new Map(prev)
      next.set(id, { id, message, type: 'error' } as Toast)
      return next
    })
    return id
  }, [])

  const warning = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('warning')
    return toast(message, { ...warningOptions, ...options })
  }, [])

  const info = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('info')
    return toast(message, { ...baseOptions, ...options })
  }, [])

  const loading = useCallback((message: string, options?: ToastOptions) => {
    return toast.loading(message, { ...baseOptions, ...options })
  }, [])

  const persistent = useCallback((message: string, options?: ToastOptions) => {
    playNotificationSound('critical')
    const id = `persistent-${Date.now()}-${toastCounterRef.current++}`
    const toastId = toast(message, { ...persistentOptions, ...options, id, icon: '🔔' })
    setPersistentToasts(prev => {
      const next = new Map(prev)
      next.set(id, { id: toastId, message, type: 'error' } as Toast)
      return next
    })
    return toastId
  }, [])

  const promise = useCallback(
    <T,>(promise: Promise<T>, messages: { loading: string; success: string; error: string }) => {
      return toast.promise(promise, messages, baseOptions)
    },
    [],
  )

  const getPersistentToasts = useCallback(() => {
    return Array.from(persistentToasts.values())
  }, [persistentToasts])

  const clearPersistentToasts = useCallback(() => {
    persistentToasts.forEach((t) => {
      toast.dismiss(t.id)
    })
    setPersistentToasts(new Map())
  }, [persistentToasts])

  return {
    toast,
    success,
    error,
    critical,
    warning,
    info,
    loading,
    persistent,
    promise,
    dismiss,
    getPersistentToasts,
    clearPersistentToasts,
    persistentToasts: Array.from(persistentToasts.values()),
    setNotificationSoundEnabled,
    setNotificationVolume,
    getNotificationSoundSettings,
  }
}

export default useToast