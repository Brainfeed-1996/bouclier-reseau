import { useEffect, useRef } from 'react'

export function CustomCursor() {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    // Curseur natif du système activé : aucun curseur personnalisé injecté.
  }, [])
  return null
}
