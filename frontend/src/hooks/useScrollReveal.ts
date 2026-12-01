import { useEffect, useRef, useState } from 'react'

export interface ScrollRevealOptions {
  /** Fraction of the element that must be visible to trigger (0-1). */
  threshold?: number
  /** Margin around the root, e.g. "0px 0px -60px 0px". */
  rootMargin?: string
  /** Reveal only once (default) or toggle on every enter/exit. */
  once?: boolean
}

/**
 * IntersectionObserver-based scroll reveal.
 *
 * Returns a ref to attach to the element and an `isVisible` flag. When the
 * user prefers reduced motion (or IntersectionObserver is unavailable) the
 * element is marked visible immediately so content is never hidden.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options: ScrollRevealOptions = {},
) {
  const { threshold = 0.15, rootMargin = '0px 0px -60px 0px', once = true } = options
  const ref = useRef<T | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true)
            if (once) observer.unobserve(entry.target)
          } else if (!once) {
            setIsVisible(false)
          }
        }
      },
      { threshold, rootMargin },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, rootMargin, once])

  return { ref, isVisible }
}