import { useEffect, useRef } from 'react'
import { clsx } from 'clsx'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  /** Phase offset so each particle pulses independently. */
  phase: number
  hue: number
}

export interface ParticleNetworkProps {
  enabled?: boolean
  className?: string
  /** Base particle colour as an [r, g, b] tuple. */
  color?: [number, number, number]
  /** Accent colour used for a fraction of the particles. */
  accentColor?: [number, number, number]
  /** Max distance (px) at which particles connect. */
  connectionDistance?: number
  /** Density multiplier (1 = default). */
  density?: number
  /** Opacity multiplier. */
  opacity?: number
}

const DEFAULT_COLOR: [number, number, number] = [59, 130, 246]
const DEFAULT_ACCENT: [number, number, number] = [168, 85, 247]

/**
 * High-performance canvas particle network.
 *
 * Improvements over a naive implementation:
 * - devicePixelRatio-aware rendering (capped at 2) for crisp output.
 * - requestAnimationFrame is cancelled on unmount and when the tab is hidden.
 * - Particle count scales with viewport area and a density factor.
 * - Spatial "grid" bucketing avoids the full O(n^2) neighbour scan.
 * - Particles are pre-rendered to an offscreen sprite (no per-frame gradients).
 * - Mouse interaction uses a smoothed pointer and only draws within range.
 */
export function ParticleNetwork({
  enabled = false,
  className,
  color = DEFAULT_COLOR,
  accentColor = DEFAULT_ACCENT,
  connectionDistance = 140,
  density = 1,
  opacity = 1,
}: ParticleNetworkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const frameRef = useRef<number | null>(null)
  const colorRef = useRef(color)
  const accentRef = useRef(accentColor)
  colorRef.current = color
  accentRef.current = accentColor

  useEffect(() => {
    if (!enabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let dpr = 1
    let particles: Particle[] = []
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 }
    const maxDistance = connectionDistance
    const maxDistanceSq = maxDistance * maxDistance

    // Pre-rendered glow sprites for the two palette colours.
    const makeSprite = (c: [number, number, number]) => {
      const s = document.createElement('canvas')
      const size = 32
      s.width = size
      s.height = size
      const sctx = s.getContext('2d')
      if (sctx) {
        const g = sctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
        g.addColorStop(0, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 1)`)
        g.addColorStop(0.4, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0.5)`)
        g.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`)
        sctx.fillStyle = g
        sctx.fillRect(0, 0, size, size)
      }
      return s
    }
    const spriteBase = makeSprite(colorRef.current)
    const spriteAccent = makeSprite(accentRef.current)

    const seedParticles = () => {
      const area = width * height
       const base = Math.round((area / 140000) * 55 * density)
       const count = Math.max(24, Math.min(70, base))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        size: Math.random() * 1.6 + 0.8,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random(),
      }))
    }

    const resize = () => {
      const parent = canvas.parentElement
      const rect = parent?.getBoundingClientRect()
      width = rect?.width ?? window.innerWidth
      height = rect?.height ?? window.innerHeight
       dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seedParticles()
    }

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX
      pointer.ty = e.clientY
    }
    const onPointerLeave = () => {
      pointer.tx = -9999
      pointer.ty = -9999
    }

    // Spatial grid for neighbour lookups.
    const cellSize = maxDistance
    const buildGrid = () => {
      const cols = Math.max(1, Math.ceil(width / cellSize))
      const grid: Particle[][] = Array.from({ length: cols * Math.max(1, Math.ceil(height / cellSize)) }, () => [])
      for (const p of particles) {
        const cx = Math.min(cols - 1, Math.max(0, Math.floor(p.x / cellSize)))
        const cy = Math.max(0, Math.floor(p.y / cellSize))
        const rows = Math.max(1, Math.ceil(height / cellSize))
        const idx = cy * cols + cx
        if (grid[idx]) grid[idx].push(p)
      }
      return { grid, cols }
    }

    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(48, now - last) / 16.67 // normalise to ~60fps steps
      last = now

      // Smooth pointer toward target.
      pointer.x += (pointer.tx - pointer.x) * 0.18
      pointer.y += (pointer.ty - pointer.y) * 0.18

      ctx.clearRect(0, 0, width, height)

      // Update + draw particles.
      for (const p of particles) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        const twinkle = 0.55 + Math.sin(now / 900 + p.phase) * 0.35
        const sprite = p.hue > 0.82 ? spriteAccent : spriteBase
        const s = p.size * 6
        ctx.globalAlpha = Math.max(0, twinkle) * opacity
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s)
      }
      ctx.globalAlpha = 1

      // Connections via spatial grid.
      const { grid, cols } = buildGrid()
      const rows = Math.max(1, Math.ceil(height / cellSize))
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const bucket = grid[cy * cols + cx]
          if (!bucket || bucket.length === 0) continue
          for (let i = 0; i < bucket.length; i++) {
            const p = bucket[i]
            // Check neighbouring cells (right, down, down-left, down-right) to avoid duplicates.
            for (let oy = 0; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                if (oy === 0 && ox < 0) continue
                const ncx = cx + ox
                const ncy = cy + oy
                if (ncx < 0 || ncx >= cols || ncy >= rows) continue
                const other = grid[ncy * cols + ncx]
                if (!other) continue
                for (const q of other) {
                  if (q === p) continue
                  const dx = p.x - q.x
                  const dy = p.y - q.y
                  const dSq = dx * dx + dy * dy
                  if (dSq < maxDistanceSq) {
                    const alpha = 0.16 * (1 - dSq / maxDistanceSq) * opacity
                    ctx.strokeStyle = `rgba(${colorRef.current[0]}, ${colorRef.current[1]}, ${colorRef.current[2]}, ${alpha})`
                    ctx.lineWidth = 0.7
                    ctx.beginPath()
                    ctx.moveTo(p.x, p.y)
                    ctx.lineTo(q.x, q.y)
                    ctx.stroke()
                  }
                }
              }
            }
          }
        }
      }

       // Pointer links.
       if (!prefersReduced && pointer.x > -1000) {
        const prSq = 180 * 180
        for (const p of particles) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const dSq = dx * dx + dy * dy
          if (dSq < prSq) {
            const alpha = 0.28 * (1 - dSq / prSq) * opacity
            ctx.strokeStyle = `rgba(${accentRef.current[0]}, ${accentRef.current[1]}, ${accentRef.current[2]}, ${alpha})`
            ctx.lineWidth = 0.9
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(pointer.x, pointer.y)
            ctx.stroke()
          }
        }
      }

      frameRef.current = requestAnimationFrame(draw)
    }

    const start = () => {
      if (frameRef.current == null) {
        last = performance.now()
        frameRef.current = requestAnimationFrame(draw)
      }
    }
    const stop = () => {
      if (frameRef.current != null) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibility)

    if (prefersReduced) {
      // Draw a single static frame instead of animating.
      last = performance.now()
      draw(last)
      stop()
    } else {
      start()
    }

    return () => {
      stop()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [enabled, connectionDistance, density, opacity])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={clsx('pointer-events-none fixed inset-0 -z-10 h-full w-full', className)}
    />
  )
}