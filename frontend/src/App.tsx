import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Sidebar, Navbar, CustomCursor, ShortcutsHelp } from '@/components/ui'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useTranslation } from '@/hooks/useTranslation'
import { useNotifications } from '@/hooks/useNotifications'
import {
  Dashboard,
  Network,
  Firewall,
  Quarantine,
  Alerts,
  Reports,
  Settings,
  Interfaces,
} from '@/pages'

interface RouteMeta {
  title: string
  subtitle: string
}

function Layout() {
  const location = useLocation()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false)
  const reduce = useReducedMotion()
  const { t } = useTranslation()
  const { requestDesktopPermission } = useNotifications()

  useEffect(() => {
    if (Notification.permission === 'default') {
      requestDesktopPermission()
    }
  }, [requestDesktopPermission])

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShortcutsHelpOpen(false)
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
      e.preventDefault()
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault()
    }
    if (e.key === '?') {
      setShortcutsHelpOpen(true)
    }
  }, [])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const routeMeta: Record<string, RouteMeta> = {
    '/': { title: t('navigation.dashboard'), subtitle: t('navigation.route.dashboard') },
    '/network': { title: t('navigation.network'), subtitle: t('navigation.route.network') },
    '/interfaces': { title: t('navigation.interfaces'), subtitle: t('navigation.route.interfaces') },
    '/firewall': { title: t('navigation.firewall'), subtitle: t('navigation.route.firewall') },
    '/quarantine': { title: t('navigation.quarantine'), subtitle: t('navigation.route.quarantine') },
    '/alerts': { title: t('navigation.alerts'), subtitle: t('navigation.route.alerts') },
    '/reports': { title: t('navigation.reports'), subtitle: t('navigation.route.reports') },
    '/settings': { title: t('navigation.settings'), subtitle: t('navigation.route.settings') },
  }
  const meta = routeMeta[location.pathname] ?? routeMeta['/']

  const pageTransition = reduce
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }

  return (
    <div className="min-h-screen bg-background-dark">
      <CustomCursor />
      <Sidebar
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed((v) => !v)}
        isMobile={isMobile}
        isMobileOpen={mobileSidebarOpen}
        onMobileToggle={() => setMobileSidebarOpen((v) => !v)}
      />

      <div
        className={
          'flex flex-col min-h-screen transition-all duration-300 ' +
          (isCollapsed ? 'lg:pl-20' : 'lg:pl-72')
        }
      >
        <Navbar
          title={meta.title}
          subtitle={meta.subtitle}
          onMenuToggle={() => setMobileSidebarOpen((v) => !v)}
        />

        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={pageTransition}
            className="flex-1 p-4 sm:p-6"
          >
            <ErrorBoundary resetKey={location.pathname}>
<Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/network" element={<Network />} />
                <Route path="/interfaces" element={<Interfaces />} />
                <Route path="/firewall" element={<Firewall />} />
                <Route path="/quarantine" element={<Quarantine />} />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ErrorBoundary>
          </motion.main>
        </AnimatePresence>

        {shortcutsHelpOpen && (
          <ShortcutsHelp isOpen={shortcutsHelpOpen} onClose={() => setShortcutsHelpOpen(false)} />
        )}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Layout />
    </BrowserRouter>
  )
}