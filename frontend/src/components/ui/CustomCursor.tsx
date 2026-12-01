import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

type CursorState = 'default' | 'hover' | 'click' | 'text'

interface TrailPoint {
  id: number
  x: number
  y: number
  size: number
}

const CYBER_BLUE = '#00f3ff'
const CYBER_PURPLE = '#bc13fe'
const CYBER_PINK = '#ff006e'
const CYBER_GREEN = '#39ff14'

const STATE_COLOR: Record<CursorState, string> = {
  default: CYBER_BLUE,
  hover: CYBER_PINK,
  click: CYBER_GREEN,
  text: CYBER_PURPLE,
}

const RING_SIZE: Record<CursorState, number> = {
  default: 38,
  hover: 58,
  click: 26,
  text: 10,
}

let trailId = 0

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false)
  const [state, setState] = useState<CursorState>('default')
  const [visible, setVisible] = useState(false)
  const [trail, setTrail] = useState<TrailPoint[]>([])
  const styleRef = useRef<HTMLStyleElement | null>(null)
  const frameRef = useRef<number | null>(null)
  const pendingRef = useRef<{ x: number; y: number } | null>(null)

  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const ringX = useSpring(x, { stiffness: 520, damping: 38, mass: 0.45 })
  const ringY = useSpring(y, { stiffness: 520, damping: 38, mass: 0.45 })
  const dotX = useSpring(x, { stiffness: 1500, damping: 60, mass: 0.15 })
  const dotY = useSpring(y, { stiffness: 1500, damping: 60, mass: 0.15 })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || hasTouch || prefersReduced) return

    setEnabled(true)
    document.documentElement.classList.add('custom-cursor-active')

    const style = document.createElement('style')
    style.textContent = `
      .custom-cursor-active,
      .custom-cursor-active * { cursor: none !important; }
    `
    document.head.appendChild(style)
    styleRef.current = style

    return () => {
      document.documentElement.classList.remove('custom-cursor-active')
      if (styleRef.current && styleRef.current.parentNode) {
        styleRef.current.parentNode.removeChild(styleRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    const flush = () => {
      frameRef.current = null
      const p = pendingRef.current
      if (!p) return
      setTrail((prev) => {
        const next: TrailPoint[] = [{ id: trailId++, x: p.x, y: p.y, size: Math.random() * 3 + 2 }]
        return [...next, ...prev].slice(0, 14)
      })
    }

    const move = (e: MouseEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
      pendingRef.current = { x: e.clientX, y: e.clientY }
      if (frameRef.current === null) {
        frameRef.current = window.requestAnimationFrame(flush)
      }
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
        'a, button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], summary, label, [data-cursor="hover"], .btn, .card, .sidebar-link, input[type="checkbox"], input[type="radio"], select, .dropdown-trigger'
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
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }
  }, [enabled, x, y])

  if (!enabled) return null

  const color = STATE_COLOR[state]
  const isHover = state === 'hover'
  const isText = state === 'text'
  const ringSize = RING_SIZE[state]

  return (
    <>
      {/* Soft glow halo */}
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: ringX, top: ringY, mixBlendMode: 'screen' }}
        animate={{
          width: ringSize * 2.2,
          height: ringSize * 2.2,
          opacity: visible ? (isHover ? 0.5 : 0.28) : 0,
          background: `radial-gradient(circle, ${color}55 0%, ${color}22 40%, transparent 70%)`,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      />

      {/* Rotating segmented reticle */}
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2"
        style={{ left: ringX, top: ringY }}
        animate={{ rotate: 360, opacity: visible && !isText ? (isHover ? 1 : 0.7) : 0, scale: isHover ? 1.15 : 1 }}
        transition={{
          rotate: { repeat: Infinity, ease: 'linear', duration: isHover ? 2.2 : 6 },
          opacity: { duration: 0.2 },
          scale: { type: 'spring', stiffness: 400, damping: 22 },
        }}
      >
        <svg width={ringSize + 16} height={ringSize + 16} viewBox="0 0 60 60" fill="none">
          <circle cx="30" cy="30" r="26" stroke={color} strokeWidth="1.4" strokeOpacity="0.35" strokeDasharray="4 10" />
          <circle cx="30" cy="30" r="18" stroke={color} strokeWidth="2" strokeOpacity="0.9" strokeDasharray="20 14" strokeLinecap="round" />
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={deg}
              x="28.5"
              y="1"
              width="3"
              height="7"
              rx="1.5"
              fill={color}
              transform={`rotate(${deg} 30 30)`}
            />
          ))}
        </svg>
      </motion.div>

      {/* Solid inner ring */}
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
        style={{ left: ringX, top: ringY }}
        animate={{
          width: isText ? 4 : ringSize,
          height: isText ? 20 : ringSize,
          opacity: visible ? (isText ? 0 : isHover ? 0.9 : 0.6) : 0,
          borderColor: color,
          boxShadow: `0 0 12px ${color}, inset 0 0 8px ${color}66`,
        }}
        transition={{ type: 'spring', stiffness: 480, damping: 26 }}
      />

      {/* Core dot / text caret */}
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[10000] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: dotX, top: dotY }}
        animate={{
          width: isText ? 2 : isHover ? 6 : 5,
          height: isText ? 18 : isHover ? 6 : 5,
          opacity: visible ? 1 : 0,
          background: isText ? CYBER_PURPLE : color,
          boxShadow: `0 0 8px ${color}, 0 0 16px ${color}`,
        }}
        transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      />

      {/* Particle trail */}
      {trail.map((point, i) => (
        <motion.div
          key={point.id}
          className="pointer-events-none fixed left-0 top-0 z-[9998] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: point.x, top: point.y }}
          initial={{ opacity: 0.5, scale: 1 }}
          animate={{ opacity: 0, scale: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          <div
            className="rounded-full"
            style={{
              width: point.size,
              height: point.size,
              background: color,
              boxShadow: `0 0 ${point.size * 2.5}px ${color}`,
            }}
          />
        </motion.div>
      ))}
    </>
  )
}