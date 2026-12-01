import { useTheme as useThemeContext } from '@/context/ThemeContext'
import { useConfig } from '@/context/AppContext'
import { useEffect } from 'react'

export function useTheme() {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useThemeContext()
  const { config, updateConfig } = useConfig()

  useEffect(() => {
    if (config && config.appearance.theme !== theme) {
      updateConfig({ appearance: { ...config.appearance, theme } })
    }
  }, [theme, config?.appearance.theme, updateConfig])

  const setThemeMode = (mode: 'light' | 'dark' | 'system') => {
    setTheme(mode)
  }

  const isDark = resolvedTheme === 'dark'

  return {
    theme,
    resolvedTheme,
    isDark,
    setTheme: setThemeMode,
    toggleTheme,
  }
}