import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  LayoutDashboard,
  Activity,
  Shield,
  Archive,
  Bell,
  Settings,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Network,
  Lock,
  Box,
  AlertTriangle,
  BarChart3,
} from 'lucide-react'
import { useTheme } from '@/hooks'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from './Button'
import { Badge } from './Badge'
import { HelpTooltip } from './HelpTooltip'
import { Tooltip } from './Tooltip'
import { LanguageSwitcher } from './LanguageSwitcher'

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
  badge?: number | string
  badgeVariant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  children?: NavItem[]
}

const navItems: NavItem[] = [
  { label: 'navigation.dashboard', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: 'navigation.network', path: '/network', icon: <Activity className="w-5 h-5" /> },
  { label: 'navigation.firewall', path: '/firewall', icon: <Shield className="w-5 h-5" /> },
  { label: 'navigation.quarantine', path: '/quarantine', icon: <Archive className="w-5 h-5" />, badge: 3, badgeVariant: 'warning' },
  { label: 'navigation.alerts', path: '/alerts', icon: <Bell className="w-5 h-5" />, badge: 12, badgeVariant: 'danger' },
  { label: 'navigation.reports', path: '/reports', icon: <FileText className="w-5 h-5" /> },
  { label: 'navigation.settings', path: '/settings', icon: <Settings className="w-5 h-5" /> },
]

export function Sidebar({ isCollapsed, onToggle }: { isCollapsed: boolean; onToggle: () => void }) {
  const location = useLocation()
  const { t } = useTranslation()

  return (
    <motion.aside
      className={clsx(
        'fixed left-0 top-0 z-40 h-screen bg-background-card/90 backdrop-blur-xl border-r border-border-light/50 flex flex-col transition-all duration-300',
        isCollapsed ? 'w-20' : 'w-72'
      )}
      animate={{ width: isCollapsed ? 80 : 288 }}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-border-light/50">
        <motion.div
          className={clsx('flex items-center gap-3 overflow-hidden', isCollapsed && 'justify-center')}
          animate={{ opacity: isCollapsed ? 0 : 1, width: isCollapsed ? 0 : 'auto' }}
        >
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-shield-blue-500 to-shield-blue-700">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <span className="font-bold text-xl text-white whitespace-nowrap">{t('navigation.brand')}</span>
        </motion.div>
        <Tooltip title={isCollapsed ? "Agrandir la barre latérale" : "Réduire la barre latérale"} description="Affiche ou masque les libellés et sections pour gagner de l'espace.">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            aria-label={isCollapsed ? t('navigation.expandSidebar') : t('navigation.collapseSidebar')}
            className={clsx(isCollapsed && 'ml-auto')}
          >
            {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </Button>
        </Tooltip>
      </div>

      <nav className="flex-1 overflow-visible p-4 space-y-1" role="navigation" aria-label="Main navigation">
        <div className="overflow-y-auto h-full">
          <AnimatePresence mode="popLayout">
            {!isCollapsed && (
              <motion.div
                key="nav-items"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {navItems.map((item) => (
                  <NavLink key={item.path} item={item} isActive={location.pathname === item.path} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {isCollapsed && (
            <div className="space-y-1">
              {navItems.map((item) => (
                <CollapsedNavLink key={item.path} item={item} isActive={location.pathname === item.path} />
              ))}
            </div>
          )}
        </div>
      </nav>

      <div className="p-4 border-t border-border-light/50">
        <AnimatePresence mode="popLayout">
          {!isCollapsed && (
            <motion.div
              key="theme-toggle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <ThemeToggle />
            </motion.div>
          )}
          {!isCollapsed && (
            <motion.div
              key="language-switcher"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              <LanguageSwitcher />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  )
}

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const { t } = useTranslation()
  const helpId = item.path === '/' ? 'dashboard' : item.path.slice(1)
  return (
    <HelpTooltip title={item.label} description={`help.sidebar.${helpId}`} position="right">
      <Link
        to={item.path}
        className={clsx(
          'sidebar-link',
          isActive && 'sidebar-link-active'
        )}
        aria-current={isActive ? 'page' : undefined}
      >
        <span className="flex-shrink-0">{item.icon}</span>
        <span className="flex-1 truncate">{t(item.label)}</span>
        {item.badge && (
          <Badge variant={item.badgeVariant || 'default'} size="sm">
            {item.badge}
          </Badge>
        )}
      </Link>
    </HelpTooltip>
  )
}

function CollapsedNavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const { t } = useTranslation()
  const helpId = item.path === '/' ? 'dashboard' : item.path.slice(1)
  return (
    <HelpTooltip title={item.label} description={`help.sidebar.${helpId}`} position="right">
      <Link
        to={item.path}
        className={clsx(
          'flex items-center justify-center p-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-200',
          isActive && 'bg-shield-blue-500/10 text-shield-blue-400'
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-label={t(item.label)}
      >
        <span className="relative">{item.icon}</span>
        {item.badge && (
          <Badge variant={item.badgeVariant || 'default'} size="sm" className="absolute -top-1 -right-1">
            {item.badge}
          </Badge>
        )}
      </Link>
    </HelpTooltip>
  )
}

function ThemeToggle() {
  const { theme, setTheme, isDark } = useTheme()
  const { t } = useTranslation()

  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-300">{t('common.appearance')}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['light', 'dark', 'system'].map((mode) => (
          <Tooltip title={mode === 'light' ? 'Mode clair' : mode === 'dark' ? 'Mode sombre' : 'Mode système'} description={mode === 'light' ? 'Interface lumineuse, idéale en journée.' : mode === 'dark' ? 'Interface sombre pour réduire la fatigue visuelle.' : 'Suit automatiquement les réglages de votre appareil.'}>
            <button
              key={mode}
              onClick={() => setTheme(mode as 'light' | 'dark' | 'system')}
              className={clsx(
                'flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-lg transition-all',
                theme === mode
                  ? 'bg-shield-blue-500/20 text-shield-blue-400 border border-shield-blue-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
              aria-pressed={theme === mode}
            >
              {mode === 'light' && <span className="text-[10px]">☀️</span>}
              {mode === 'dark' && <span className="text-[10px]">🌙</span>}
              {mode === 'system' && <span className="text-[10px]">💻</span>}
              <span className="text-xs capitalize">{t(`common.${mode}`)}</span>
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  )
}

interface NavbarProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  breadcrumbs?: { label: string; path?: string }[]
}

export function Navbar({ title, subtitle, actions, breadcrumbs }: NavbarProps) {
  const { theme, toggleTheme, isDark } = useTheme()
  const { t } = useTranslation()

  return (
    <header className="sticky top-0 z-30 glass-strong border-b border-border-light/50">
      <div className="flex items-center justify-between h-16 px-6">
        <div className="flex items-center gap-4">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-2 text-sm" aria-label={t('navigation.breadcrumb')}>
              {breadcrumbs.map((crumb, index) => (
                <Fragment key={crumb.label}>
                  {index > 0 && <span className="text-gray-500">/</span>}
                  {crumb.path ? (
                    <Link to={crumb.path} className="text-gray-400 hover:text-white transition-colors">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-white font-medium">{crumb.label}</span>
                  )}
                </Fragment>
              ))}
            </nav>
          )}
          <div>
            <h1 className="text-xl font-semibold text-white">{title}</h1>
            {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {actions}
            <Tooltip title="Changer le thème" description="Bascule entre le mode clair et sombre de l'interface.">
              <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={isDark ? t('common.light') : t('common.dark')}>
              {theme === 'dark' || (theme === 'system' && isDark) ? (
                <span className="text-[1.2rem]">🌙</span>
              ) : (
                <span className="text-[1.2rem]">☀️</span>
              )}
            </Button>
            </Tooltip>
        </div>
      </div>
    </header>
  )
}

interface TabsProps {
  tabs: { label: string; value: string; icon?: React.ReactNode; disabled?: boolean }[]
  activeTab: string
  onChange: (value: string) => void
  className?: string
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  return (
    <div className={clsx('flex gap-1 bg-background-card rounded-xl p-1', className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          aria-selected={activeTab === tab.value}
          aria-controls={`panel-${tab.value}`}
          id={`tab-${tab.value}`}
          onClick={() => !tab.disabled && onChange(tab.value)}
          disabled={tab.disabled}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
            activeTab === tab.value
              ? 'bg-white/10 text-white shadow-lg'
              : 'text-gray-400 hover:text-white hover:bg-white/5',
            tab.disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {tab.icon && <span>{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  )
}