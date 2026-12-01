// Curseur personnalisé désactivé : on utilise le curseur natif du système.
// Le code complet d'un curseur cyberpunk / science-fiction (canvas + halo +
// réticule rotatif + traînée de particules) est conservé ci-dessous en
// commentaire pour une réactivation future éventuelle.
//
// import { useEffect, useRef } from 'react'
//
// type Mode = 'default' | 'hover' | 'click' | 'text'
// const COLOR: Record<Mode, string> = {
//   default: '#00f3ff', hover: '#ff006e', click: '#39ff14', text: '#bc13fe',
// }
// function hexA(hex: string, a: number): string {
//   const n = parseInt(hex.slice(1), 16)
//   return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
// }
// export function CustomCursor() {
//   const ref = useRef<HTMLDivElement | null>(null)
//   useEffect(() => {
//     if (typeof window === 'undefined') return
//     const fine = window.matchMedia('(pointer: fine)').matches
//     const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
//     const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
//     if (!fine || touch || reduced) return
//     const el = ref.current
//     if (!el) return
//     document.documentElement.classList.add('custom-cursor-active')
//     const style = document.createElement('style')
//     style.textContent = `
//       .custom-cursor-active, .custom-cursor-active * { cursor: none !important; }
//       #cc { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 10000; pointer-events: none; will-change: transform; transform: translate3d(-200px,-200px,0); }
//       #cc span { position: absolute; left: 0; top: 0; display: block; border-radius: 50%; }
//       #cc .r { width: 20px; height: 20px; border: 1.5px solid #00f3ff; box-shadow: 0 0 6px #00f3ff; transform: translate(-50%,-50%) scale(1); }
//       #cc .d { width: 5px; height: 5px; background: #00f3ff; box-shadow: 0 0 6px #00f3ff; transform: translate(-50%,-50%); }
//       #cc[data-mode="hover"] .r { border-color: #ff006e; box-shadow: 0 0 8px #ff006e; transform: translate(-50%,-50%) scale(1.35); }
//       #cc[data-mode="hover"] .d { background: #ff006e; box-shadow: 0 0 8px #ff006e; }
//       #cc[data-mode="click"] .r { border-color: #39ff14; box-shadow: 0 0 8px #39ff14; transform: translate(-50%,-50%) scale(.7); }
//       #cc[data-mode="click"] .d { background: #39ff14; box-shadow: 0 0 8px #39ff14; }
//       #cc[data-mode="text"] .r { display: none; }
//       #cc[data-mode="text"] .d { width: 2px; height: 16px; border-radius: 1px; background: #bc13fe; box-shadow: 0 0 6px #bc13fe; }
//     `
//     document.head.appendChild(style)
//     const move = (e: MouseEvent) => { el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)` }
//     const resolve = (t: EventTarget | null): string => {
//       if (!(t instanceof HTMLElement)) return 'default'
//       const tag = t.tagName
//       if (t.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return 'text'
//       return t.closest('a,button,[role="button"],[role="link"],[role="tab"],[role="menuitem"],summary,label,[data-cursor="hover"],.btn,.card,.sidebar-link,input[type="checkbox"],input[type="radio"],select,.dropdown-trigger') ? 'hover' : 'default'
//     }
//     const over = (e: MouseEvent) => { el.dataset.mode = resolve(e.target) }
//     const down = () => { el.dataset.mode = 'click' }
//     const up = (e: MouseEvent) => { el.dataset.mode = resolve(e.target) }
//     window.addEventListener('mousemove', move, { passive: true })
//     window.addEventListener('mouseover', over, { passive: true })
//     window.addEventListener('mousedown', down, { passive: true })
//     window.addEventListener('mouseup', up, { passive: true })
//     return () => {
//       window.removeEventListener('mousemove', move)
//       window.removeEventListener('mouseover', over)
//       window.removeEventListener('mousedown', down)
//       window.removeEventListener('mouseup', up)
//       document.documentElement.classList.remove('custom-cursor-active')
//       style.remove()
//     }
//   }, [])
//   return <div ref={ref} id="cc" data-mode="default" aria-hidden="true"><span className="r" /><span className="d" /></div>
// }

export function CustomCursor() {
  // Curseur natif du système (aucun rendu personnalisé).
  return null
}