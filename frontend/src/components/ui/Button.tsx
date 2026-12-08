import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  fullWidth?: boolean
  animate?: boolean
}

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
  outline: 'btn-secondary border-border-light bg-transparent',
}

const sizes = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg',
  icon: 'btn-icon',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, leftIcon, rightIcon, fullWidth, animate = true, disabled, children, ...props }, ref) => {
    const { t } = useTranslation('components')
    const reduce = useReducedMotion()
    const isDisabled = disabled || loading
    const motionEnabled = animate && !reduce && !isDisabled

    return (
      <motion.button
        ref={ref}
        className={twMerge(
          clsx(
            variants[variant],
            sizes[size],
            fullWidth && 'w-full',
            className
          )
        )}
        disabled={isDisabled}
        aria-busy={loading}
        aria-disabled={isDisabled}
        whileTap={motionEnabled ? { scale: 0.97 } : undefined}
        whileHover={motionEnabled ? { scale: 1.02 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
        {...(props as any)}
      >
        {loading ? (
          <motion.div
            className="flex items-center justify-center gap-2"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t('button.loading')}</span>
          </motion.div>
        ) : (
          <span className="flex items-center justify-center gap-2">
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </span>
        )}
      </motion.button>
    )
  }
)

Button.displayName = 'Button'