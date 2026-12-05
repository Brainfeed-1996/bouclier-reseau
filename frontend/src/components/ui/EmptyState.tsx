import { Shield } from 'lucide-react'
import { clsx } from 'clsx'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  const defaultIcon = (
    <Shield className="w-8 h-8 text-cyan-400/60 drop-shadow-[0_0_12px_rgba(0,255,255,0.25)]" />
  )

  return (
    <div className={clsx('flex flex-col items-center justify-center py-16 text-center', className)} role="status" aria-live="polite">
      <div className="w-18 h-18 rounded-2xl bg-cyan-900/20 border border-cyan-900/50 flex items-center justify-center mb-6 glass mx-auto">
        {icon || defaultIcon}
      </div>
      {title && <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>}
      {description && <p className="text-sm text-gray-400 max-w-sm mb-6 leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
