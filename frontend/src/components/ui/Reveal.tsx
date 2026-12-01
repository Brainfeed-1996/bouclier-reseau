import { type CSSProperties, type ReactNode } from 'react'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { clsx } from 'clsx'

export interface RevealProps {
  children: ReactNode
  className?: string
  /** Vertical offset (px) the element animates up from. */
  y?: number
  /** Horizontal offset (px) the element animates in from. */
  x?: number
  /** Scale the element animates from (e.g. 0.96). */
  scale?: number
  /** Delay in seconds before the reveal transition starts. */
  delay?: number
  /** Transition duration in seconds. */
  duration?: number
  /** Reveal only once (default) or every time it enters the viewport. */
  once?: boolean
  /** IntersectionObserver threshold. */
  threshold?: number
  /** IntersectionObserver root margin. */
  rootMargin?: string
  style?: CSSProperties
}

/**
 * Lightweight scroll-reveal wrapper powered by IntersectionObserver.
 * Content is hidden until it scrolls into view, then fades/slides in.
 * Respects `prefers-reduced-motion` (renders immediately, no transform).
 */
export function Reveal({
  children,
  className,
  y = 24,
  x = 0,
  scale = 1,
  delay = 0,
  duration = 0.55,
  once = true,
  threshold,
  rootMargin,
  style,
}: RevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>({ once, threshold, rootMargin })

  const hidden: CSSProperties = {
    opacity: 0,
    transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})`,
  }
  const shown: CSSProperties = {
    opacity: 1,
    transform: 'translate3d(0, 0, 0) scale(1)',
  }

  return (
    <div
      ref={ref}
      className={clsx(className)}
      style={{
        ...(isVisible ? shown : hidden),
        transition: `opacity ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s, transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
        willChange: 'opacity, transform',
        ...style,
      }}
    >
      {children}
    </div>
  )
}