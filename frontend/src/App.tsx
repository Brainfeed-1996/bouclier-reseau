import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar, Navbar } from '@/components/ui'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import {
  Dashboard,
  Network,
  Firewall,
  Quarantine,
  Alerts,
  Reports,
  Settings,
} from '@/pages'

interface RouteMeta {
  title: string
  subtitle: string
}

const ROUTE_META: Record<string, RouteMeta> = {
  '/': { title: 'Dashboard', subtitle: 'Security overview' },
  '/network': { title: 'Network Monitor', subtitle: 'Live connections' },
  '/firewall': { title: 'Firewall', subtitle: 'Rule management' },
  '/quarantine': { title: 'Quarantine', subtitle: 'Isolated threats' },
  '/alerts': { title: 'Alerts', subtitle: 'Security events' },
  '/reports': { title: 'Reports', subtitle: 'Aggregated activity' },
  '/settings': { title: 'Settings', subtitle: 'Preferences' },
}

function Layout() {
  const location = useLocation()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const meta = ROUTE_META[location.pathname] ?? ROUTE_META['/']

  return (
    <div className="min-h-screen bg-background-dark">
      <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed((v) => !v)} />

      <div
        className={
          'flex flex-col min-h-screen transition-all duration-300 ' +
          (isCollapsed ? 'lg:pl-20' : 'lg:pl-72')
        }
      >
        <Navbar title={meta.title} subtitle={meta.subtitle} />

        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex-1 p-4 sm:p-6"
          >
            <ErrorBoundary resetKey={location.pathname}>
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/network" element={<Network />} />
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
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  )
}