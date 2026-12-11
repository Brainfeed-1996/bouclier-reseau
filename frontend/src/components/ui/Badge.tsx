import { forwardRef, type HTMLAttributes } from 'react'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { AlertCircle, CheckCircle, AlertTriangle, Info, Shield, Wifi, WifiOff, Lock, Unlock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'online' | 'offline' | 'secure' | 'insecure'
  size?: 'sm' | 'md' | 'lg'
  dot?: boolean
  pulse?: boolean
  icon?: React.ReactNode
}

const variants = {
  default: 'badge-neutral',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  neutral: 'badge-neutral',
  online: 'badge-success',
  offline: 'badge-neutral',
  secure: 'badge-success',
  insecure: 'badge-danger',
}

const sizes = {
  sm: 'px-2 py-0.5 text-xs gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
  lg: 'px-3 py-1.5 text-sm gap-2',
}

const icons = {
  online: <Wifi className="w-3 h-3" />,
  offline: <WifiOff className="w-3 h-3" />,
  secure: <Lock className="w-3 h-3" />,
  insecure: <Unlock className="w-3 h-3" />,
  success: <CheckCircle className="w-3 h-3" />,
  warning: <AlertTriangle className="w-3 h-3" />,
  danger: <AlertCircle className="w-3 h-3" />,
  info: <Info className="w-3 h-3" />,
  default: <Shield className="w-3 h-3" />,
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', dot = false, pulse = false, icon, children, ...props }, ref) => {
    const showIcon = icon || (icons[variant as keyof typeof icons] as React.ReactNode)
    const showDot = dot && ['online', 'offline', 'secure', 'insecure'].includes(variant)

    return (
      <motion.span
        ref={ref}
        className={twMerge(variants[variant], sizes[size], className)}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        {...(props as any)}
      >
        {showDot && (
          <motion.span
            className={clsx(
              'relative w-2 h-2 rounded-full',
              variant === 'online' || variant === 'secure' ? 'bg-shield-green-400' : 'bg-gray-500'
            )}
            animate={pulse && (variant === 'online' || variant === 'secure') ? { boxShadow: ['0 0 0 0 rgba(34, 197, 94, 0.7)', '0 0 0 8px rgba(34, 197, 94, 0)'] } : undefined}
            transition={{ duration: 2, repeat: Infinity }}
          />
        )}
        {showIcon && !icon && <span className="flex-shrink-0">{icons[variant as keyof typeof icons]}</span>}
        {icon && <span className="flex-shrink-0">{icon}</span>}
        <span className="font-medium">{children}</span>
      </motion.span>
    )
  }
)

Badge.displayName = 'Badge'

export const StatusBadge = ({ status, label }: { status: 'online' | 'offline' | 'connecting' | 'error'; label?: string }) => {
  const { t } = useTranslation()
  const variants = {
    online: { variant: 'online' as const, pulse: true, text: label || t('components.badge.status.online') },
    offline: { variant: 'offline' as const, pulse: false, text: label || t('components.badge.status.offline') },
    connecting: { variant: 'warning' as const, pulse: true, text: label || t('components.badge.status.connecting') },
    error: { variant: 'danger' as const, pulse: false, text: label || t('components.badge.status.error') },
  }

  const config = variants[status]
  return <Badge {...config} dot />
}