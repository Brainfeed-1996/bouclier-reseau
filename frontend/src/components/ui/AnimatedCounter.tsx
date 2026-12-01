import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { formatNumber } from '@/utils/formatters'

export interface AnimatedCounterProps {
  value: number
  formatter?: (v: number) => string
  className?: string
  /** Animation duration in milliseconds. */
  duration?: number
}

/**
 * Smoothly counts from the previous value to the next using rAF.
 * Cleans up the animation frame on unmount / value change and jumps
 * straight to the value when the user prefers reduced motion.
 */
export function AnimatedCounter({
  value,
  formatter = (v: number) => formatNumber(v),
  className = '',
  duration = 900,
}: AnimatedCounterProps) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const prev = useRef(value)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (reduce) {
      setDisplay(value)
      prev.current = value
      return
    }
    if (prev.current === value) return

    const start = prev.current
    const end = value
    const startTime = performance.now()

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(start + (end - start) * eased)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        prev.current = end
      }
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [value, reduce, duration])

  return (
    <span className={`font-mono font-bold text-white ${className}`}>{formatter(Math.round(display))}</span>
  )
}