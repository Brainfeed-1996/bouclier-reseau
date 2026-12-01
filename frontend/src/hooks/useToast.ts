/**
 * Typed helpers around `react-hot-toast` for consistent notifications.
 */
import { useCallback } from 'react'
import toast, { type ToastOptions } from 'react-hot-toast'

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

export function useToast() {
  const success = useCallback((message: string, options?: ToastOptions) => {
    return toast.success(message, { ...baseOptions, ...options })
  }, [])

  const error = useCallback((message: string, options?: ToastOptions) => {
    return toast.error(message, { ...baseOptions, ...options })
  }, [])

  const info = useCallback((message: string, options?: ToastOptions) => {
    return toast(message, { ...baseOptions, ...options })
  }, [])

  const warning = useCallback((message: string, options?: ToastOptions) => {
    return toast(message, {
      ...baseOptions,
      icon: '⚠️',
      ...options,
    })
  }, [])

  const loading = useCallback((message: string, options?: ToastOptions) => {
    return toast.loading(message, { ...baseOptions, ...options })
  }, [])

  const promise = useCallback(
    <T,>(promise: Promise<T>, messages: { loading: string; success: string; error: string }) => {
      return toast.promise(promise, messages, baseOptions)
    },
    [],
  )

  const dismiss = useCallback((toastId?: string) => {
    toast.dismiss(toastId)
  }, [])

  return { toast, success, error, info, warning, loading, promise, dismiss }
}

export default useToast