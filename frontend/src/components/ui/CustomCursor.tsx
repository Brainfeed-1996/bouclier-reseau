import { useEffect, useRef } from 'react'

/**
 * Ultra-light cyberpunk cursor.
 * A single fixed wrapper moved with translate3d on mousemove (GPU-composited,
 * one style write, no rAF loop, no React state, no canvas). Rotation, glow and
 * state styling are pure CSS (compositor-driven). Follows the pointer 1:1 with
 * no smoothing, so it feels instant. Disabled on touch / coarse pointers and
 * under reduced-motion (native cursor kept).
 */
export function CustomCursor() {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const fine = window.matchMedia('(pointer: fine)').matches
    const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || touch || reduced) return

    const el = ref.current
    if (!el) return

    document.documentElement.classList.add('custom-cursor-active')
    const style = document.createElement('style')
    style.textContent = `
      .custom-cursor-active, .custom-cursor-active * { cursor: none !important; }
      #cc { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 10000; pointer-events: none; will-change: transform; transform: translate3d(-200px,-200px,0); }
      #cc .cc-ring { position: absolute; left: 0; top: 0; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; transition: transform .18s ease, opacity .18s ease; }
      #cc .cc-ring::before { content: ''; position: absolute; inset: 0; border-radius: 50%;
        background: conic-gradient(from 0deg, #00f3ff, #bc13fe, #ff006e, #39ff14, #00f3ff);
        -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px));
        mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px));
        animation: cc-spin 3.2s linear infinite; opacity: .85; }
      #cc .cc-ring::after { content: ''; position: absolute; inset: 5px; border-radius: 50%; border: 1.5px solid #00f3ff; box-shadow: 0 0 10px #00f3ff, inset 0 0 6px rgba(0,243,255,.5); transition: border-color .18s ease, box-shadow .18s ease; }
      #cc .cc-dot { position: absolute; left: 0; top: 0; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%; background: #00f3ff; box-shadow: 0 0 8px #00f3ff, 0 0 16px rgba(0,243,255,.8); transition: background .18s ease, box-shadow .18s ease, width .12s ease, height .12s ease, margin .12s ease; }
      #cc[data-mode="hover"] .cc-ring { transform: scale(1.35); }
      #cc[data-mode="hover"] .cc-ring::before { animation-duration: 1.5s; opacity: 1; }
      #cc[data-mode="hover"] .cc-ring::after { border-color: #ff006e; box-shadow: 0 0 16px #ff006e, inset 0 0 8px rgba(255,0,110,.5); }
      #cc[data-mode="hover"] .cc-dot { background: #ff006e; box-shadow: 0 0 10px #ff006e, 0 0 20px rgba(255,0,110,.8); }
      #cc[data-mode="click"] .cc-ring { transform: scale(.7); }
      #cc[data-mode="click"] .cc-ring::after { border-color: #39ff14; box-shadow: 0 0 14px #39ff14, inset 0 0 8px rgba(57,255,20,.5); }
      #cc[data-mode="click"] .cc-dot { background: #39ff14; box-shadow: 0 0 10px #39ff14, 0 0 18px rgba(57,255,20,.8); }
      #cc[data-mode="text"] .cc-ring { opacity: 0; }
      #cc[data-mode="text"] .cc-dot { width: 2px; height: 18px; margin: -9px 0 0 -1px; border-radius: 1px; background: #bc13fe; box-shadow: 0 0 8px #bc13fe; }
      @keyframes cc-spin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { #cc .cc-ring::before { animation: none; } }
    `
    document.head.appendChild(style)

    const move = (e: MouseEvent) => {
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
    }
    const resolve = (t: EventTarget | null): string => {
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
      el.dataset.mode = resolve(e.target)
    }
    const down = () => {
      el.dataset.mode = 'click'
    }
    const up = (e: MouseEvent) => {
      el.dataset.mode = resolve(e.target)
    }

    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('mouseover', over, { passive: true })
    window.addEventListener('mousedown', down, { passive: true })
    window.addEventListener('mouseup', up, { passive: true })

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseover', over)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      document.documentElement.classList.remove('custom-cursor-active')
      style.remove()
    }
  }, [])

  return (
    <div ref={ref} id="cc" data-mode="default" aria-hidden="true">
      <div className="cc-ring" />
      <div className="cc-dot" />
    </div>
  )
}