import { useTheme as useThemeContext } from '@/context/ThemeContext'

export function useTheme() {
  const themeContext = useThemeContext()
  const { theme, resolvedTheme, setTheme } = themeContext ?? {
    theme: 'dark' as const,
    resolvedTheme: 'dark' as const,
    setTheme: () => {},
  }

  const isDark = true

  return {
    theme,
    resolvedTheme,
    isDark,
    setTheme,
    toggleTheme: () => {},
  }
}
