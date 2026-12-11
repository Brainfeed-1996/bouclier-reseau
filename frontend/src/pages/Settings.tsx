import { useState, useEffect, useRef, ChangeEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Settings as SettingsIcon, Palette, Volume2, Shield, Bell, Globe, Network, Lock, Trash2, Info, Save, RotateCcw, RefreshCw, Download, Upload, AlertTriangle, HelpCircle, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { Tooltip } from '@/components/ui/Tooltip'
import { Reveal } from '@/components/ui/Reveal'
import { HelpTooltip } from '@/components/ui/HelpTooltip'
import { Button } from '@/components/ui/Button'
import { useConfig, useApp } from '@/context/AppContext'
import { useSettingsAdvanced } from '@/hooks/useAdvanced'
import { useNotifications } from '@/hooks/useNotifications'
import { useToast } from '@/hooks/useToast'
import { useTranslation } from '@/hooks/useTranslation'
import type { AppConfig } from '@/types'
import i18n from '@/i18n'

const TABS = [
  { id: 'general', icon: Bell },
  { id: 'network', icon: Network },
  { id: 'firewall', icon: Shield },
  { id: 'quarantine', icon: Trash2 },
  { id: 'voice', icon: Volume2 },
  { id: 'appearance', icon: Palette },
  { id: 'advanced', icon: SettingsIcon },
  { id: 'about', icon: Info },
] as const

type TabId = typeof TABS[number]['id']

const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt', 'ja', 'zh']
const DELETE_METHODS = ['standard', 'dod', 'gutmann'] as const
const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
const ANIMATIONS = ['none', 'reduced', 'full'] as const
const ACCENTS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4']

const DEFAULT_CONFIG: AppConfig = {
  general: { autoStart: false, minimizeToTray: false, notificationsEnabled: true, language: 'fr', theme: 'dark', updateInterval: 30 },
  network: { monitorInterfaces: [], capturePackets: false, resolveHostnames: false, geoIpEnabled: false, maxConnections: 1000, alertThresholds: { connectionsPerSecond: 100, bandwidthMBps: 50, suspiciousPorts: [] }, dnsCacheTtl: 300 },
  firewall: { enabled: false, defaultInbound: 'block', defaultOutbound: 'allow', logBlocked: true, logAllowed: false, autoBlockThreats: false, blockLists: [] },
  quarantine: { autoQuarantine: false, maxSizeGB: 10, maxAgeDays: 30, scanOnRestore: true, deleteAfterDays: 0, excludedPaths: [] },
  voice: { enabled: false, voice: 'system', rate: 1, pitch: 1, volume: 0.5, announceThreats: true, announceConnections: false, announceBlocked: true, language: 'fr' },
  appearance: { theme: 'dark', accentColor: '#3b82f6', animationsEnabled: true, compactMode: false, showParticles: true, chartAnimationDuration: 300 },
}

export default function Settings() {
  const { config, updateConfig, setConfig } = useConfig()
  const { exportSettings, importSettings, exporting, importing } = useSettingsAdvanced()
  const { prefs, setNotificationPrefs, requestDesktopPermission } = useNotifications()
  const { t } = useTranslation()
  const { fetchData } = useApp()
  const { success: toastSuccess } = useToast()
  const [tab, setTab] = useState<TabId>('general')
  const [dirty, setDirty] = useState(false)
  const [ports, setPorts] = useState<number[]>([80, 443, 53, 22, 3306])
  const [newPort, setNewPort] = useState('')
  const [alertTypes, setAlertTypes] = useState<string[]>(['threat', 'firewall', 'quarantine'])

  const cfg = config ?? DEFAULT_CONFIG

  const [showSystemRules, setShowSystemRules] = useState(false)
  const [quarantinePath, setQuarantinePath] = useState('C:\\Quarantine')
  const [quarantineNotify, setQuarantineNotify] = useState(false)
  const [animations, setAnimations] = useState<'none' | 'reduced' | 'full'>(cfg.appearance?.animationsEnabled ? 'full' : 'none')
  const [highContrast, setHighContrast] = useState(() => { try { return localStorage.getItem('shield:highContrast') === 'true' } catch { return false } })
  const [debugMode, setDebugMode] = useState(() => { try { return localStorage.getItem('shield:debugMode') === 'true' } catch { return false } })
  const [urgentBoost, setUrgentBoost] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const patch = <K extends keyof AppConfig>(section: K, value: Partial<AppConfig[K]>) => {
    updateConfig({ [section]: { ...(cfg[section] as object), ...value } } as Partial<AppConfig>)
    setDirty(true)
  }

  const save = () => { setDirty(false) }

  const resetDefaults = () => {
    setConfig(DEFAULT_CONFIG)
    setDirty(true)
  }

  const handleExportConfig = () => {
    exportSettings()
  }

  const handleImportConfig = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    importSettings(file, true)
    e.target.value = ''
  }

  const clearCaches = () => {
    localStorage.clear()
    sessionStorage.clear()
    setDirty(true)
  }

  useEffect(() => {
    const root = document.documentElement
    const compact = cfg.appearance?.compactMode ?? false
    if (compact) root.classList.add('compact-mode')
    else root.classList.remove('compact-mode')
    if (highContrast) root.classList.add('high-contrast')
    else root.classList.remove('high-contrast')
    if (debugMode) root.classList.add('debug-mode')
    else root.classList.remove('debug-mode')
    if (animations === 'none') {
      root.classList.add('animate-none')
      root.classList.remove('animations-reduced')
    } else if (animations === 'reduced') {
      root.classList.add('animations-reduced')
      root.classList.remove('animate-none')
    } else {
      root.classList.remove('animate-none', 'animations-reduced')
    }
    try {
      localStorage.setItem('shield:highContrast', String(highContrast))
      localStorage.setItem('shield:debugMode', String(debugMode))
    } catch {
      // storage unavailable
    }
  }, [cfg.appearance?.compactMode, highContrast, debugMode, animations])

  return (
    <div className="space-y-6">
      <Reveal y={16}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <SettingsIcon className="w-6 h-6 text-shield-blue-400" />
              {t('settings.header.title')}
            </h2>
            <p className="text-gray-400">{t('settings.header.subtitle')}</p>
          </div>
          {dirty && (
            <div className="flex items-center gap-2 text-amber-400 text-sm">
              <AlertTriangle className="w-4 h-4" /> {t('settings.bottomBar.unsavedChanges')}
            </div>
          )}
          <Tooltip
            title="Actualiser"
            description="Recharge la configuration depuis le serveur."
            position="top"
          >
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={() => {
                fetchData()
                toastSuccess('Configuration actualisée')
              }}
              aria-label="Actualiser"
            >
              Actualiser
            </Button>
          </Tooltip>
        </div>
      </Reveal>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tabItem) => {
          const Icon = tabItem.icon
          return (
            <HelpTooltip
              key={tabItem.id}
              title={`settings.tabs.${tabItem.id}`}
              description={`help.settings.${tabItem.id}`}
              position="bottom"
            >
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Icon className="w-4 h-4" />}
                onClick={() => setTab(tabItem.id)}
                className={`${tab === tabItem.id ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/30' : 'text-gray-400 hover:text-white border-transparent hover:bg-white/5'} border`}
              >
                {t(`settings.tabs.${tabItem.id}`)}
              </Button>
            </HelpTooltip>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          <Card className="backdrop-blur-xl bg-white/5 border border-white/10">
            <CardContent className="space-y-4 p-6">
              <>
                  {tab === 'general' && (
                <>
                  <Tooltip title="Démarrage automatique" description="Lance Bouclier Réseau automatiquement à l'ouverture de session Windows. Désactivez cette option si vous préférez lancer l'application manuellement.">
                    <Switch label={t('settings.general.autoStart')} description={t('settings.general.autoStartDesc')} checked={cfg.general?.autoStart ?? false} onChange={(e) => patch('general', { autoStart: e.target.checked })} />
                  </Tooltip>
                  <Tooltip title="Démarrer minimisé" description="Ouvre l'application réduite dans la zone de notification (barre des tâches) au lieu d'afficher la fenêtre principale. Le pare-feu reste actif en arrière-plan.">
                    <Switch label={t('settings.general.startMinimized')} description={t('settings.general.startMinimizedDesc')} checked={cfg.general?.minimizeToTray ?? false} onChange={(e) => patch('general', { minimizeToTray: e.target.checked })} />
                  </Tooltip>
                  <Tooltip title="Vérifier les mises à jour" description="Recherche automatiquement les nouvelles versions de l'application au démarrage. Les mises à jour ne s'installent jamais sans votre accord.">
                    <Switch label={t('settings.general.checkUpdates')} description={t('settings.general.checkUpdatesDesc')} checked={true} onChange={() => {}} />
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.general.scanInterval')}</label>
                      <Tooltip title="Intervalle d'analyse" description="Fréquence à laquelle le réseau est analysé et les statistiques actualisées. Une valeur basse augmente la réactivité mais consomme plus de ressources.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="range" min={1} max={120} value={cfg.general?.updateInterval ?? 30} onChange={(e) => patch('general', { updateInterval: +e.target.value })} className="w-full" />
                    <span className="text-xs text-gray-400">{cfg.general?.updateInterval ?? 30} {t('settings.general.min')}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.general.trafficThreshold')}</label>
                      <Tooltip title="Seuil d'alerte de trafic" description="Volume de trafic (en Mo/s) au-delà duquel une alerte est déclenchée. Ajustez-le selon la capacité de votre connexion pour éviter les fausses alertes.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" value={cfg.network.alertThresholds.bandwidthMBps ?? 0} onChange={(e) => patch('network', { alertThresholds: { ...cfg.network.alertThresholds, bandwidthMBps: +e.target.value } })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.general.language')}</label>
                      <Tooltip title="Langue de l'interface" description="Sélectionne la langue d'affichage de l'application. Le changement s'applique immédiatement à tous les écrans.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select value={cfg.general.language} onChange={(e) => { const val = e.target.value; patch('general', { language: val }); localStorage.setItem('language', val); i18n.changeLanguage(val) }} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LANGS.map((l) => <option key={l} value={l}>{t(`settings.general.languages.${l}`)}</option>)}
                    </select>
                  </div>

                  <div className="pt-4 border-t border-white/10">
                    <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                      <Bell className="w-4 h-4 text-shield-blue-400" /> {t('settings.general.notificationsTitle')}
                    </h3>
                    <Tooltip title={t('settings.general.desktopNotifications')} description={t('settings.general.desktopNotificationsDesc')}>
                      <Switch
                        label={t('settings.general.desktopNotifications')}
                        description={t('settings.general.desktopNotificationsDesc')}
                        checked={prefs.desktopEnabled}
                        onChange={async (e) => {
                          if (e.target.checked) {
                            const granted = await requestDesktopPermission()
                            if (!granted) return
                          }
                          setNotificationPrefs({ desktopEnabled: e.target.checked })
                        }}
                      />
                    </Tooltip>
                    <Tooltip title={t('settings.general.soundNotifications')} description={t('settings.general.soundNotificationsDesc')}>
                      <Switch
                        label={t('settings.general.soundNotifications')}
                        description={t('settings.general.soundNotificationsDesc')}
                        checked={prefs.soundEnabled}
                        onChange={(e) => setNotificationPrefs({ soundEnabled: e.target.checked })}
                      />
                    </Tooltip>
                    <Tooltip title={t('settings.general.autoAcknowledge')} description={t('settings.general.autoAcknowledgeDesc')}>
                      <Switch
                        label={t('settings.general.autoAcknowledge')}
                        description={t('settings.general.autoAcknowledgeDesc')}
                        checked={prefs.autoAcknowledge}
                        onChange={(e) => setNotificationPrefs({ autoAcknowledge: e.target.checked })}
                      />
                    </Tooltip>
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-300 w-32">{t('settings.general.autoAcknowledgeDelay')}</label>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={prefs.autoAcknowledgeDelay}
                        onChange={(e) => setNotificationPrefs({ autoAcknowledgeDelay: Math.max(5, Math.min(300, +e.target.value || 5)) })}
                        className="w-20 bg-white/5 border border-white/10 rounded p-2 text-white"
                        disabled={!prefs.autoAcknowledge}
                      />
                      <span className="text-xs text-gray-400">{t('settings.general.seconds')}</span>
                    </div>
                  </div>
                </>
              )}
              {tab === 'network' && (
                <>
                  <Tooltip title="Surveiller l'UDP" description="Capture et analyse le trafic UDP (streaming, jeux, DNS). Désactivez pour réduire la charge sur les connexions non critiques.">
                    <Switch label={t('settings.network.monitorUdp')} description={t('settings.network.monitorUdpDesc')} checked={cfg.network.capturePackets ?? false} onChange={(e) => patch('network', { capturePackets: e.target.checked })} />
                  </Tooltip>
                  <Tooltip title="Résolution DNS" description="Convertit les adresses IP en noms d'hôtes lisibles. Désactivez pour accélérer l'affichage au prix de noms moins explicites.">
                    <Switch label={t('settings.network.dnsResolution')} description={t('settings.network.dnsResolutionDesc')} checked={cfg.network.resolveHostnames ?? false} onChange={(e) => patch('network', { resolveHostnames: e.target.checked })} />
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.network.dnsCacheTtl')}</label>
                      <Tooltip title="Durée du cache DNS" description="Temps (en secondes) pendant lequel un nom résolu est conservé en mémoire. Une valeur élevée accélère l'affichage mais retarde les changements d'adresse.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" value={cfg.network.dnsCacheTtl ?? 300} onChange={(e) => patch('network', { dnsCacheTtl: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.network.knownPorts')}</label>
                      <Tooltip title="Ports connus" description="Liste des ports applicatifs reconnus pour identifier les services (80 = HTTP, 443 = HTTPS, etc.). Ajoutez ou retirez des ports pour affiner l'analyse.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <div className="flex gap-2">
                      <input value={newPort} onChange={(e) => setNewPort(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" placeholder={t('settings.network.portPlaceholder')} />
                      <Tooltip title="Ajouter le port" description="Ajoute le port saisi à la liste des ports connus. Saisissez un numéro de port valide (1 à 65535).">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => { if (newPort) { setPorts([...ports, +newPort]); setNewPort('') } }}
                        >
                          {t('common.add')}
                        </Button>
                      </Tooltip>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {ports.map((p, i) => (
                        <span key={i} className="px-2 py-1 bg-white/10 rounded text-xs text-white flex items-center gap-1">
                          {p}
                          <Tooltip title="Retirer le port" description="Supprime ce port de la liste des ports connus.">
                            <Button variant="ghost" size="icon" onClick={() => setPorts(ports.filter((_, j) => j !== i))} className="text-red-400 p-1">
                              <X className="w-3 h-3" />
                            </Button>
                          </Tooltip>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.network.bandwidthRetention')}</label>
                      <Tooltip title="Rétention de la bande passante" description="Nombre de jours d'historique de bande passante conservé. Les données plus anciennes sont purgées automatiquement.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" defaultValue={30} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                </>
              )}
              {tab === 'firewall' && (
                <>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.firewall.defaultAction')}</label>
                      <Tooltip title="Action par défaut" description="Comportement appliqué au trafic non couvert par une règle : autoriser, bloquer ou demander une confirmation à chaque fois.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="allow">{t('settings.firewall.defaultActionOptions.allow')}</option>
                      <option value="block">{t('settings.firewall.defaultActionOptions.block')}</option>
                      <option value="ask">{t('settings.firewall.defaultActionOptions.ask')}</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.firewall.applyTo')}</label>
                      <Tooltip title="Appliquer à" description="Sens du trafic concerné par les règles : entrant, sortant ou les deux. Choisissez « les deux » pour une protection complète.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="inbound">{t('settings.firewall.applyToOptions.inbound')}</option>
                      <option value="outbound">{t('settings.firewall.applyToOptions.outbound')}</option>
                      <option value="both">{t('settings.firewall.applyToOptions.both')}</option>
                    </select>
                  </div>
                  <Tooltip title="Nettoyage automatique" description="Supprime périodiquement les règles obsolètes ou inactives. Activez pour garder une liste de règles lisible dans le temps.">
                    <Switch label={t('settings.firewall.autoClean')} description={t('settings.firewall.autoCleanDesc')} checked={false} onChange={() => {}} />
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.firewall.namingPrefix')}</label>
                      <Tooltip title="Préfixe de nommage" description="Préfixe ajouté aux règles créées par Bouclier Réseau, pour les repérer facilement parmi les règles système.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input defaultValue="Bouclier" className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <Tooltip title="Afficher les règles système" description="Affiche aussi les règles du pare-feu Windows/tiers. Désactivez pour ne voir que les règles gérées par Bouclier Réseau.">
                    <Switch label={t('settings.firewall.showSystem')} description={t('settings.firewall.showSystemDesc')} checked={showSystemRules} onChange={(e) => setShowSystemRules(e.target.checked)} />
                  </Tooltip>
                </>
              )}
              {tab === 'quarantine' && (
                <>
                  <Tooltip title="Quarantaine automatique" description="Met automatiquement en quarantaine les fichiers détectés comme menaçants, sans attendre votre confirmation. Les fichiers restent récupérables.">
                    <Switch label={t('settings.quarantine.autoQuarantine')} description={t('settings.quarantine.autoQuarantineDesc')} checked={cfg.quarantine?.autoQuarantine ?? false} onChange={(e) => patch('quarantine', { autoQuarantine: e.target.checked })} />
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.quarantine.folderLocation')}</label>
                      <Tooltip title="Emplacement de la quarantaine" description="Dossier où sont stockés les fichiers isolés. Choisissez un emplacement sur un disque disposant d'assez d'espace.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <div className="flex gap-2">
                      <input value={quarantinePath} onChange={(e) => setQuarantinePath(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" />
                      <Tooltip title="Parcourir" description="Ouvre l'explorateur de fichiers pour sélectionner le dossier de quarantaine.">
                        <Button variant="outline" size="sm">
                          {t('common.browse')}
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.quarantine.maxSize')}</label>
                      <Tooltip title="Taille maximale" description="Taille maximale (en Go) de la quarantaine. Au-delà, les plus anciens fichiers sont supprimés pour libérer de l'espace.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" value={cfg.quarantine?.maxSizeGB ?? 0} onChange={(e) => patch('quarantine', { maxSizeGB: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.quarantine.maxAge')}</label>
                      <Tooltip title="Ancienneté maximale" description="Nombre de jours après lequel un fichier en quarantaine est automatiquement supprimé, même s'il n'a pas été restauré.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" value={cfg.quarantine?.maxAgeDays ?? 0} onChange={(e) => patch('quarantine', { maxAgeDays: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.quarantine.secureDelete')}</label>
                      <Tooltip title="Suppression sécurisée" description="Méthode d'effacement des fichiers supprimés : standard (rapide), DoD ou Gutmann (plusieurs passes, plus sûr mais plus lent).">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {DELETE_METHODS.map((m) => <option key={m} value={m}>{t(`settings.quarantine.secureDeleteOptions.${m}`)}</option>)}
                    </select>
                  </div>
                  <Tooltip title="Notification de quarantaine" description="Affiche une notification à chaque fichier mis en quarantaine, pour vous tenir informé des menaces interceptées.">
                    <Switch label={t('settings.quarantine.notify')} description={t('settings.quarantine.notifyDesc')} checked={quarantineNotify} onChange={(e) => setQuarantineNotify(e.target.checked)} />
                  </Tooltip>
                </>
              )}
              {tab === 'voice' && (
                <>
                  <Tooltip title="Activer la voix" description="Active les annonces vocales des événements de sécurité importants. Désactivez pour une utilisation totalement silencieuse.">
                    <Switch label={t('settings.voice.enable')} description={t('settings.voice.enableDesc')} checked={cfg.voice?.enabled ?? false} onChange={(e) => patch('voice', { enabled: e.target.checked })} />
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.voice.voice')}</label>
                      <Tooltip title="Type de voix" description="Choisit la voix utilisée pour les annonces : système (selon Windows), féminine ou masculine.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select value={cfg.voice?.voice ?? 'system'} onChange={(e) => patch('voice', { voice: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="system">{t('settings.voice.voiceOptions.system')}</option>
                      <option value="female">{t('settings.voice.voiceOptions.female')}</option>
                      <option value="male">{t('settings.voice.voiceOptions.male')}</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.voice.volume', { percent: Math.round((cfg.voice?.volume ?? 0.5) * 100) })}</label>
                      <Tooltip title="Volume de la voix" description="Règle le volume des annonces vocales, indépendamment du volume général de Windows.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="range" min={0} max={100} value={(cfg.voice?.volume ?? 0.5) * 100} onChange={(e) => patch('voice', { volume: +e.target.value / 100 })} className="w-full" />
                    <span className="text-xs text-gray-400">{Math.round((cfg.voice?.volume ?? 0.5) * 100)}%</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.voice.rate', { rate: (cfg.voice?.rate ?? 1).toFixed(2) })}</label>
                      <Tooltip title="Vitesse de parole" description="Vitesse de débit des annonces : 1 = normal, moins = plus lent, plus = plus rapide. Ajustez selon votre confort d'écoute.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="range" min={0.5} max={2} step={0.05} value={cfg.voice?.rate ?? 1} onChange={(e) => patch('voice', { rate: +e.target.value })} className="w-full" />
                  </div>
                  <Tooltip title="Priorité aux urgences" description="Accélère et met en avant les annonces critiques pour qu'elles soient entendues immédiatement, avant les messages secondaires.">
                    <Switch label={t('settings.voice.urgentBoost')} description={t('settings.voice.urgentBoostDesc')} checked={urgentBoost} onChange={(e) => setUrgentBoost(e.target.checked)} />
                  </Tooltip>
                  <Tooltip title="Tester la voix" description="Joue un échantillon vocal avec les réglages actuels (voix, volume, vitesse) pour vérifier le rendu avant de valider.">
                    <Button variant="primary" size="sm">
                      {t('settings.voice.test')}
                    </Button>
                  </Tooltip>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.voice.announceTypes')}</label>
                      <Tooltip title="Types d'annonces" description="Choisit les catégories d'événements à annoncer vocalement : menaces, connexions, blocages, quarantaine. Cochez uniquement ce qui vous intéresse.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-1">
                      {['Threats', 'Connections', 'Blocked', 'Quarantine'].map((a) => (
                        <Tooltip key={a} title="Annonce vocale" description={`Active ou désactive l'annonce vocale pour : ${t(`settings.voice.announceTypesOptions.${a.toLowerCase()}`)}.`}>
                          <label className="flex items-center gap-2 text-sm text-gray-300">
                            <input type="checkbox" checked={alertTypes.includes(a.toLowerCase())} onChange={(e) => {
                              setAlertTypes(e.target.checked ? [...alertTypes, a.toLowerCase()] : alertTypes.filter((x) => x !== a.toLowerCase()))
                            }} />
                            {t(`settings.voice.announceTypesOptions.${a.toLowerCase()}`)}
                          </label>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {tab === 'appearance' && (
                <>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.appearance.accentColor')}</label>
                      <Tooltip title="Couleur d'accent" description="Couleur principale utilisée pour les boutons, liens et éléments actifs. Cliquez sur une pastille pour l'appliquer.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <div className="flex gap-2 mt-1">
                      {ACCENTS.map((c) => (
                        <Tooltip key={c} title="Couleur d'accent" description="Applique cette couleur d'accent à l'ensemble de l'interface.">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => patch('appearance', { accentColor: c })}
                            className="w-8 h-8 rounded-full border-2"
                            style={{ background: c, borderColor: cfg.appearance?.accentColor === c ? 'white' : 'transparent' }}
                          />
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.appearance.animationIntensity')}</label>
                      <Tooltip title="Intensité des animations" description="Règle les animations de l'interface : aucune, réduite (accessibilité) ou complète. Choisissez « réduite » pour limiter les mouvements.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select value={animations} onChange={(e) => { setAnimations(e.target.value as 'none' | 'reduced' | 'full'); patch('appearance', { animationsEnabled: e.target.value !== 'none' }) }} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {ANIMATIONS.map((a) => <option key={a} value={a}>{t(`settings.appearance.animationOptions.${a}`)}</option>)}
                    </select>
                  </div>
                  <Tooltip title="Effets de particules" description="Affiche des particules animées en arrière-plan. Désactivez pour améliorer les performances sur les machines peu puissantes.">
                    <Switch label={t('settings.appearance.particleEffects')} description={t('settings.appearance.particleEffectsDesc')} checked={cfg.appearance?.showParticles ?? false} onChange={(e) => patch('appearance', { showParticles: e.target.checked })} />
                  </Tooltip>
                  <Tooltip title="Mode compact" description="Réduit les espacements et la taille des éléments pour afficher davantage d'informations à l'écran.">
                    <Switch label={t('settings.appearance.compactMode')} description={t('settings.appearance.compactModeDesc')} checked={cfg.appearance?.compactMode ?? false} onChange={(e) => patch('appearance', { compactMode: e.target.checked })} />
                  </Tooltip>
                  <Tooltip title="Contraste élevé" description="Renforce les contrastes de l'interface pour une meilleure lisibilité, utile en cas de faible vision.">
                    <Switch label={t('settings.appearance.highContrast')} description={t('settings.appearance.highContrastDesc')} checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
                  </Tooltip>
                </>
              )}
              {tab === 'advanced' && (
                <>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.advanced.logLevel')}</label>
                      <Tooltip title="Niveau de journal" description="Verbosité des journaux : debug (très détaillé), info, avertissement ou erreur. Un niveau bas (debug) génère plus de fichiers et peut ralentir l'application.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <select value={cfg ? 'info' : 'info'} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LOG_LEVELS.map((l) => <option key={l} value={l}>{t(`settings.advanced.logLevelOptions.${l}`)}</option>)}
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-sm text-gray-300">{t('settings.advanced.logRetention')}</label>
                      <Tooltip title="Rétention des journaux" description="Nombre de jours pendant lequel les journaux sont conservés avant purge automatique. Évite l'accumulation de fichiers volumineux.">
                        <HelpCircle className="w-4 h-4 text-gray-500 hover:text-shield-blue-400 transition-colors cursor-help" />
                      </Tooltip>
                    </div>
                    <input type="number" defaultValue={14} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <Tooltip title="Mode débogage" description="Active des diagnostics avancés et des informations techniques supplémentaires. À réserver aux utilisateurs expérimentés.">
                    <Switch label={t('settings.advanced.debugMode')} description={t('settings.advanced.debugModeDesc')} checked={debugMode} onChange={(e) => setDebugMode(e.target.checked)} />
                  </Tooltip>
                  <div className="border-t border-white/10 pt-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <SettingsIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-white">{t('settings.advanced.developerTools')}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Tooltip title="Exporter la configuration" description="Enregistre tous vos réglages dans un fichier pour les sauvegarder ou les transférer sur un autre poste.">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Download className="w-4 h-4" />}
                          onClick={handleExportConfig}
                          disabled={exporting}
                        >
                          {exporting ? t('settings.advanced.exporting') : t('settings.advanced.exportConfig')}
                        </Button>
                      </Tooltip>
                      <Tooltip title="Importer la configuration" description="Charge un fichier de configuration précédemment exporté, remplaçant les réglages actuels.">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Upload className="w-4 h-4" />}
                          onClick={() => fileInputRef.current?.click()}
                          disabled={importing}
                        >
                          {importing ? t('settings.advanced.importing') : t('settings.advanced.importConfig')}
                        </Button>
                      </Tooltip>
                      <Tooltip title="Vider les caches" description="Supprime les données en cache et le stockage local de l'application.">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Trash2 className="w-4 h-4" />}
                          onClick={clearCaches}
                        >
                          Clear caches
                        </Button>
                      </Tooltip>
                      <Tooltip title="Réinitialiser les réglages" description="Restaure tous les paramètres par défaut de l'application. Les rapports et la quarantaine existants ne sont pas supprimés.">
                        <Button
                          variant="danger"
                          size="sm"
                          leftIcon={<RotateCcw className="w-4 h-4" />}
                          onClick={resetDefaults}
                        >
                          {t('settings.advanced.resetDefaults')}
                        </Button>
                      </Tooltip>
                    </div>
                    <input type="file" accept=".json" hidden onChange={handleImportConfig} />
                  </div>
                </>
              )}
              {tab === 'about' && (
                <>
                  <div className="text-white">{t('settings.about.version')}</div>
                  <div className="text-white">{t('settings.about.license')}</div>
                  <div className="text-white">{t('settings.about.credits')}</div>
                  <Tooltip title="Informations système" description="Affiche les détails de votre machine (OS, processeur, mémoire) utiles pour le support technique.">
                    <Button variant="outline" size="sm">
                      {t('settings.about.systemInfo')}
                    </Button>
                  </Tooltip>
                  <Tooltip title="Rechercher des mises à jour" description="Vérifie en ligne l'existence d'une version plus récente de Bouclier Réseau.">
                    <Button variant="primary" size="sm">
                      {t('settings.about.checkUpdates')}
                    </Button>
                  </Tooltip>
                 </>
                )}
              </>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-end gap-2">
        <Tooltip title="Enregistrer les modifications" description="Valide et applique l'ensemble des réglages modifiés. Sans cette étape, les changements restent non enregistrés.">
          <Button variant="primary" leftIcon={<Save className="w-4 h-4" />} onClick={save}>
            {t('settings.bottomBar.save')}
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
