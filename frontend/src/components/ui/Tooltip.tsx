import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'

export interface TooltipProps {
  content?: ReactNode
  title?: string
  description?: string
  shortcut?: string
  children: ReactNode
  position?: TooltipPosition
  delay?: number
  disabled?: boolean
  className?: string
  tooltipId?: string
}

const positions: Record<TooltipPosition, string> = {
  top: '-translate-x-1/2 mb-2',
  bottom: '-translate-x-1/2 mt-2',
  left: '-translate-y-1/2 mr-2',
  right: '-translate-y-1/2 ml-2',
}

const initialByPosition: Record<TooltipPosition, { opacity: number; x: number; y: number }> = {
  top: { opacity: 0, x: 0, y: 6 },
  bottom: { opacity: 0, x: 0, y: -6 },
  left: { opacity: 0, x: 6, y: 0 },
  right: { opacity: 0, x: -6, y: 0 },
}

export function Tooltip({
  content,
  title,
  description,
  shortcut,
  children,
  position = 'top',
  delay = 200,
  disabled = false,
  className,
  tooltipId,
}: TooltipProps) {
  const generatedId = useId()
  const id = tooltipId ?? generatedId
  const [isVisible, setIsVisible] = useState(false)
  const [style, setStyle] = useState<React.CSSProperties>({ top: 0, left: 0 })
  const [measured, setMeasured] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const triggerRef = useRef<HTMLDivElement>(null)

  const hasRichContent = Boolean(title || description || shortcut)

  const place = useCallback(() => {
    if (disabled || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const tip = document.getElementById(id)
    if (!tip) return
    const { width: tw, height: th } = tip.getBoundingClientRect()
    const gap = 8
    let top = 0
    let left = 0

    if (position === 'top') {
      top = rect.top - th - gap
      left = rect.left + rect.width / 2
    } else if (position === 'bottom') {
      top = rect.bottom + gap
      left = rect.left + rect.width / 2
    } else if (position === 'left') {
      top = rect.top + rect.height / 2
      left = rect.left - tw - gap
    } else {
      top = rect.top + rect.height / 2
      left = rect.right + gap
    }

    setStyle({ top: `${top}px`, left: `${left}px` })
    setMeasured(true)
  }, [disabled, id, position])

  useEffect(() => {
    if (isVisible && !disabled && !measured) {
      place()
    }
  }, [isVisible, disabled, measured, place])

  const show = () => {
    if (disabled) return
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setMeasured(false)
    timeoutRef.current = setTimeout(() => setIsVisible(true), delay)
  }

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsVisible(false)
    setStyle({ top: 0, left: 0 })
    setMeasured(false)
  }

  const tooltip = (
    <AnimatePresence>
      {isVisible && !disabled && (
        <motion.div
          id={id}
          role="tooltip"
          style={style as any}
          className={twMerge(
            clsx(
              'fixed z-[100] pointer-events-none select-none',
              'rounded-lg border border-border-light/60 bg-gray-900/95 backdrop-blur-md',
              'shadow-xl shadow-black/40',
              hasRichContent ? 'px-3.5 py-2.5 max-w-xs' : 'px-3 py-2 text-xs font-medium text-white',
              positions[position],
              className
            )
          )}
          initial={initialByPosition[position]}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={initialByPosition[position]}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          {hasRichContent ? (
            <div className="space-y-1">
              {title && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-white">{title}</span>
                  {shortcut && (
                    <kbd className="shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-gray-200">
                      {shortcut}
                    </kbd>
                  )}
                </div>
              )}
              {description && (
                <p className="text-xs leading-relaxed text-gray-300">{description}</p>
              )}
              {!title && shortcut && (
                <kbd className="inline-block rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-gray-200">
                  {shortcut}
                </kbd>
              )}
            </div>
          ) : (
            content
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )

  return (
    <div
      ref={triggerRef}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {typeof document !== 'undefined' ? createPortal(tooltip, document.body) : null}
    </div>
  )
}
