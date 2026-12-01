type Mode = 'default' | 'hover' | 'click' | 'text'

const COLOR: Record<Mode, string> = {
  default: '#00f3ff',
  hover: '#ff006e',
  click: '#39ff14',
  text: '#bc13fe',
}

interface Trail {
  x: number
  y: number
  life: number
}

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r},${g},${b},${a})`
}

/**
 * Lightweight cyberpunk cursor drawn on a single full-screen canvas.
 * One requestAnimationFrame loop, no React state updates per frame,
 * no framer-motion — designed to stay smooth and cheap on CPU/GPU.
 * Renders nothing (and keeps the native cursor) on touch / coarse
 * pointers or when reduced-motion is requested.
 */
export function CustomCursor() {
  return <CursorCanvas />
}

import { useEffect, useRef } from 'react'

function CursorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const fine = window.matchMedia('(pointer: fine)').matches
    const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || touch || reduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    document.documentElement.classList.add('custom-cursor-active')
    const style = document.createElement('style')
    style.textContent = '.custom-cursor-active,.custom-cursor-active *{cursor:none!important}'
    document.head.appendChild(style)

    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      canvas.style.width = window.innerWidth + 'px'
      canvas.style.height = window.innerHeight + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const s = {
      mode: 'default' as Mode,
      x: -200,
      y: -200,
      rx: -200,
      ry: -200,
      visible: false,
      angle: 0,
      trail: [] as Trail[],
    }

    const onMove = (e: MouseEvent) => {
      s.x = e.clientX
      s.y = e.clientY
      if (!s.visible) {
        s.rx = s.x
        s.ry = s.y
      }
      s.visible = true
      const last = s.trail[0]
      if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > 7) {
        s.trail.unshift({ x: e.clientX, y: e.clientY, life: 1 })
        if (s.trail.length > 14) s.trail.pop()
      }
    }

    const resolve = (t: EventTarget | null): Mode => {
      if (!(t instanceof HTMLElement)) return 'default'
      const tag = t.tagName
      if (t.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return 'text'
      return t.closest(
        'a,button,[role="button"],[role="link"],[role="tab"],[role="menuitem"],summary,label,[data-cursor="hover"],.btn,.card,.sidebar-link,input[type="checkbox"],input[type="radio"],select,.dropdown-trigger'
      )
        ? 'hover'
        : 'default'
    }

    const over = (e: MouseEvent) => {
      s.mode = resolve(e.target)
    }
    const down = () => {
      s.mode = 'click'
    }
    const up = (e: MouseEvent) => {
      s.mode = resolve(e.target)
    }
    const leave = () => {
      s.visible = false
      s.trail.length = 0
    }
    const enter = () => {
      s.visible = true
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseover', over, { passive: true })
    window.addEventListener('mousedown', down, { passive: true })
    window.addEventListener('mouseup', up, { passive: true })
    document.addEventListener('mouseleave', leave)
    document.addEventListener('mouseenter', enter)
    window.addEventListener('resize', resize)

    let raf = 0
    let running = true

    const draw = () => {
      if (!running) return
      raf = requestAnimationFrame(draw)

      s.rx += (s.x - s.rx) * 0.4
      s.ry += (s.y - s.ry) * 0.4
      s.angle = (s.angle + (s.mode === 'hover' ? 7 : 1.8)) % 360

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      if (!s.visible) return

      const color = COLOR[s.mode]
      const isText = s.mode === 'text'
      const isHover = s.mode === 'hover'

      // fading particle trail
      for (let i = s.trail.length - 1; i >= 0; i--) {
        const p = s.trail[i]
        p.life -= 0.07
        if (p.life <= 0) {
          s.trail.splice(i, 1)
          continue
        }
        ctx.globalAlpha = p.life * 0.4
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2.4 * p.life + 0.6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (isText) {
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.shadowColor = color
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.moveTo(s.x, s.y - 9)
        ctx.lineTo(s.x, s.y + 9)
        ctx.stroke()
        ctx.shadowBlur = 0
        return
      }

      const R = isHover ? 17 : 12
      ctx.save()
      ctx.translate(s.rx, s.ry)

      // soft glow halo
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.4)
      g.addColorStop(0, hexA(color, isHover ? 0.35 : 0.22))
      g.addColorStop(1, hexA(color, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, R * 2.4, 0, Math.PI * 2)
      ctx.fill()

      // rotating segmented reticle
      ctx.rotate((s.angle * Math.PI) / 180)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.globalAlpha = 0.9
      const segs = 6
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2
        const a1 = a0 + ((Math.PI * 2) / segs) * 0.55
        ctx.beginPath()
        ctx.arc(0, 0, R, a0, a1)
        ctx.stroke()
      }
      // crosshair ticks
      ctx.globalAlpha = 0.8
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * (R + 3), Math.sin(a) * (R + 3))
        ctx.lineTo(Math.cos(a) * (R + 7), Math.sin(a) * (R + 7))
        ctx.stroke()
      }
      ctx.restore()

      // glowing core dot
      ctx.globalAlpha = 1
      ctx.shadowColor = color
      ctx.shadowBlur = 10
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(s.x, s.y, isHover ? 3.2 : 2.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    raf = requestAnimationFrame(draw)

    const onVis = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (!running) {
        running = true
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', over)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      document.removeEventListener('mouseleave', leave)
      document.removeEventListener('mouseenter', enter)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
      document.documentElement.classList.remove('custom-cursor-active')
      style.remove()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[10000]"
    />
  )
}