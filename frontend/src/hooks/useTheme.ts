import { useTheme as useThemeContext } from '@/context/ThemeContext'
import { useConfig } from '@/context/AppContext'
import { useEffect } from 'react'

export function useTheme() {
  const themeContext = useThemeContext()
  const { theme, resolvedTheme, setTheme, toggleTheme } = themeContext ?? {
    theme: 'system' as const,
    resolvedTheme: 'dark' as const,
    setTheme: () => {},
    toggleTheme: () => {},
  }

  let config: ReturnType<typeof useConfig>['config'] = null
  let updateConfig: ReturnType<typeof useConfig>['updateConfig'] = () => {}
  try {
    const configContext = useConfig()
    config = configContext.config
    updateConfig = configContext.updateConfig
  } catch {
    // AppContext not available yet, skip config sync
  }

  useEffect(() => {
    if (config && config.appearance?.theme !== theme) {
      updateConfig({ appearance: { ...config.appearance, theme } })
    }
  }, [theme, config?.appearance?.theme, updateConfig])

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