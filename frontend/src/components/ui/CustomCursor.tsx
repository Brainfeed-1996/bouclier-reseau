import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

type CursorState = 'default' | 'hover' | 'click' | 'text'

const RING_SIZE: Record<CursorState, number> = {
  default: 34,
  hover: 52,
  click: 24,
  text: 8,
}

const RING_OPACITY: Record<CursorState, number> = {
  default: 0.6,
  hover: 0.9,
  click: 0.5,
  text: 0,
}

const DOT_OPACITY: Record<CursorState, number> = {
  default: 1,
  hover: 0,
  click: 1,
  text: 0,
}

/**
 * Stylized desktop cursor that follows the pointer with spring smoothing.
 * Renders nothing on touch / coarse-pointer devices.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false)
  const [state, setState] = useState<CursorState>('default')
  const [visible, setVisible] = useState(false)

  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const ringX = useSpring(x, { stiffness: 450, damping: 38, mass: 0.5 })
  const ringY = useSpring(y, { stiffness: 450, damping: 38, mass: 0.5 })
  const dotX = useSpring(x, { stiffness: 1200, damping: 60, mass: 0.2 })
  const dotY = useSpring(y, { stiffness: 1200, damping: 60, mass: 0.2 })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
    if (!finePointer || hasTouch) return

    setEnabled(true)
    document.documentElement.classList.add('custom-cursor-active')
    return () => document.documentElement.classList.remove('custom-cursor-active')
  }, [])

  useEffect(() => {
    if (!enabled) return

    const move = (e: MouseEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
    }

    const resolveState = (target: EventTarget | null): CursorState => {
      if (!(target instanceof HTMLElement)) return 'default'
      const tag = target.tagName
      const isText =
        target.isContentEditable ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      if (isText) return 'text'
      const interactive = target.closest(
        'a, button, [role="button"], [role="link"], [role="tab"], summary, label, [data-cursor="hover"]'
      )
      return interactive ? 'hover' : 'default'
    }

    const over = (e: MouseEvent) => setState(resolveState(e.target))
    const down = () => setState('click')
    const up = (e: MouseEvent) => setState(resolveState(e.target))
    const leave = () => setVisible(false)
    const enter = () => setVisible(true)

    window.addEventListener('mousemove', move)
    window.addEventListener('mouseover', over)
    window.addEventListener('mousedown', down)
    window.addEventListener('mouseup', up)
    document.addEventListener('mouseleave', leave)
    document.addEventListener('mouseenter', enter)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseover', over)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      document.removeEventListener('mouseleave', leave)
      document.removeEventListener('mouseenter', enter)
    }
  }, [enabled, x, y])

  if (!enabled) return null

  return (
    <>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full border border-shield-blue-400"
        style={{ left: ringX, top: ringY }}
        animate={{
          width: RING_SIZE[state],
          height: RING_SIZE[state],
          opacity: visible ? RING_OPACITY[state] : 0,
          borderRadius: state === 'text' ? 2 : 999,
          backgroundColor:
            state === 'hover' ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0)',
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      />
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full bg-shield-blue-400"
        style={{ left: dotX, top: dotY }}
        animate={{
          width: state === 'text' ? 2 : 6,
          height: state === 'text' ? 18 : 6,
          opacity: visible ? DOT_OPACITY[state] : 0,
          borderRadius: state === 'text' ? 1 : 999,
        }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </>
  )
}