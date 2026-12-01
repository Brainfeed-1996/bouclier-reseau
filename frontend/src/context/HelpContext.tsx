import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

interface HelpContextType {
  /** Whether help tooltips are shown at all. */
  enabled: boolean
  setEnabled: (enabled: boolean) => void
  toggle: () => void
  /** Whether entrance/exit animations are enabled for help surfaces. */
  animations: boolean
  setAnimations: (animations: boolean) => void
}

const STORAGE_ENABLED = 'helpEnabled'
const STORAGE_ANIMATIONS = 'helpAnimations'

const HelpContext = createContext<HelpContextType | undefined>(undefined)

function readBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback
  const raw = localStorage.getItem(key)
  if (raw === null) return fallback
  return raw === 'true'
}

export function HelpProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabledState] = useState<boolean>(() => readBool(STORAGE_ENABLED, true))
  const [animations, setAnimationsState] = useState<boolean>(() => readBool(STORAGE_ANIMATIONS, true))

  useEffect(() => {
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_ENABLED, String(enabled))
  }, [enabled])

  useEffect(() => {
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_ANIMATIONS, String(animations))
  }, [animations])

  const setEnabled = useCallback((value: boolean) => setEnabledState(value), [])
  const setAnimations = useCallback((value: boolean) => setAnimationsState(value), [])
  const toggle = useCallback(() => setEnabledState((v) => !v), [])

  const value = useMemo<HelpContextType>(
    () => ({ enabled, setEnabled, toggle, animations, setAnimations }),
    [enabled, setEnabled, toggle, animations, setAnimations]
  )

  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>
}

export function useHelp() {
  const context = useContext(HelpContext)
  if (!context) {
    throw new Error('useHelp must be used within a HelpProvider')
  }
  return context
}