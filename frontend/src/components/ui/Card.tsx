import { forwardRef, type HTMLAttributes } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'glass-strong' | 'elevated' | 'outlined' | 'gradient' | 'gradient-border'
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  hover?: boolean
  animate?: boolean
  /** Hover glow colour token (e.g. 'blue', 'green', 'red', 'amber', 'purple'). */
  glow?: 'blue' | 'green' | 'red' | 'amber' | 'purple'
  /** Gradient border colour stops (only used with variant="gradient" or "gradient-border"). */
  gradient?: string
}

const variants = {
  default: 'card',
  glass: 'glass-card',
  'glass-strong': 'glass-strong rounded-2xl',
  elevated: 'glass-card shadow-xl',
  outlined: 'bg-background-card border border-border-light rounded-2xl',
  gradient: 'gradient-border rounded-2xl bg-background-card/80 backdrop-blur-xl',
  'gradient-border': 'relative rounded-2xl p-[1px] bg-gradient-to-r',
}

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
  xl: 'p-10',
}

const glowHover = {
  blue: 'hover:shadow-glow-blue hover:border-shield-blue-500/40',
  green: 'hover:shadow-glow-green hover:border-shield-green-500/40',
  red: 'hover:shadow-glow-red hover:border-shield-red-500/40',
  amber: 'hover:shadow-glow-amber hover:border-shield-amber-500/40',
  purple: 'hover:shadow-glow-purple hover:border-shield-purple-500/40',
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    { className, variant = 'default', padding = 'md', hover = false, animate = true, glow, gradient, children, ...props },
    ref,
  ) => {
    const reduce = useReducedMotion()
    const shouldAnimate = animate && !reduce

    const isGradientBorder = variant === 'gradient-border'
    const gradientStyle = gradient ? { background: gradient } : {}

    const card = (
      <motion.div
        ref={ref}
        className={twMerge(
          variants[variant],
          isGradientBorder ? '' : paddings[padding],
          hover && 'card-hover',
          glow && glowHover[glow],
          className,
        )}
        style={isGradientBorder ? gradientStyle : undefined}
        initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        whileHover={hover && shouldAnimate ? { y: -4, scale: 1.01 } : undefined}
        {...(props as any)}
      >
        {isGradientBorder ? (
          <div
            className={twMerge(
              'relative rounded-[calc(1rem-1px)] border border-white/10 bg-background-card/80 backdrop-blur-xl',
              paddings[padding],
            )}
          >
            {children}
          </div>
        ) : (
          children
        )}
      </motion.div>
    )

    return card
  },
)

Card.displayName = 'Card'

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('mb-4', className)} {...props}>
      {children}
    </div>
  ),
)

CardHeader.displayName = 'CardHeader'

export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => (
    <h3 ref={ref} className={clsx('text-lg font-semibold text-white', className)} {...props}>
      {children}
    </h3>
  ),
)

CardTitle.displayName = 'CardTitle'

export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  ({ className, children, ...props }, ref) => (
    <p ref={ref} className={clsx('text-sm text-gray-400 mt-1', className)} {...props}>
      {children}
    </p>
  ),
)

CardDescription.displayName = 'CardDescription'

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('', className)} {...props}>
      {children}
    </div>
  ),
)

CardContent.displayName = 'CardContent'

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('mt-4 pt-4 border-t border-border-dark/50 flex items-center gap-3', className)} {...props}>
      {children}
    </div>
  ),
)

CardFooter.displayName = 'CardFooter'