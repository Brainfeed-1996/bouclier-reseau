import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Settings as SettingsIcon, Palette, Volume2, Shield, Bell, Globe, Network, Lock, Trash2, Info, Save, RotateCcw, Download, Upload, AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { PageLoader } from '@/components/ui/PageLoader'
import { Reveal } from '@/components/ui/Reveal'
import { HelpTooltip } from '@/components/ui/HelpTooltip'
import { useTheme } from '@/context/ThemeContext'
import { useConfig } from '@/context/AppContext'
import { useTranslation } from '@/hooks/useTranslation'
import type { AppConfig } from '@/types'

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

export default function Settings() {
  const { theme, setTheme } = useTheme()
  const { config, updateConfig } = useConfig()
  const { t } = useTranslation()
  const [tab, setTab] = useState<TabId>('general')
  const [dirty, setDirty] = useState(false)
  const [ports, setPorts] = useState<number[]>([80, 443, 53, 22, 3306])
  const [newPort, setNewPort] = useState('')
  const [alertTypes, setAlertTypes] = useState<string[]>(['threat', 'firewall', 'quarantine'])

  if (!config) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-shield-blue-400" />
          <h2 className="text-2xl font-bold text-white">{t('settings.header.title')}</h2>
        </div>
        <PageLoader variant="form" />
      </div>
    )
  }

  const patch = <K extends keyof AppConfig>(section: K, value: Partial<AppConfig[K]>) => {
    updateConfig({ [section]: { ...(config[section] as object), ...value } } as Partial<AppConfig>)
    setDirty(true)
  }

  const save = () => { setDirty(false) }
  const reset = () => { setDirty(false) }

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
              <button
                onClick={() => setTab(tabItem.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border ${tab === tabItem.id ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/30' : 'text-gray-400 hover:text-white border-transparent hover:bg-white/5'}`}
              >
                <Icon className="w-4 h-4" /> {t(`settings.tabs.${tabItem.id}`)}
              </button>
            </HelpTooltip>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          <Card className="backdrop-blur-xl bg-white/5 border border-white/10">
            <CardContent className="space-y-4 p-6">
              {tab === 'general' && (
                <>
                  <Switch label={t('settings.general.autoStart')} description={t('settings.general.autoStartDesc')} checked={config.general.autoStart} onChange={(e) => patch('general', { autoStart: e.target.checked })} />
                  <Switch label={t('settings.general.startMinimized')} description={t('settings.general.startMinimizedDesc')} checked={config.general.minimizeToTray} onChange={(e) => patch('general', { minimizeToTray: e.target.checked })} />
                  <Switch label={t('settings.general.checkUpdates')} description={t('settings.general.checkUpdatesDesc')} checked={true} onChange={() => {}} />
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.general.scanInterval')}</label>
                    <input type="range" min={1} max={120} value={config.general.updateInterval} onChange={(e) => patch('general', { updateInterval: +e.target.value })} className="w-full" />
                    <span className="text-xs text-gray-400">{config.general.updateInterval} {t('settings.general.min')}</span>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.general.trafficThreshold')}</label>
                    <input type="number" value={config.network.alertThresholds.bandwidthMBps} onChange={(e) => patch('network', { alertThresholds: { ...config.network.alertThresholds, bandwidthMBps: +e.target.value } })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.general.language')}</label>
                    <select value={config.general.language} onChange={(e) => patch('general', { language: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LANGS.map((l) => <option key={l} value={l}>{t(`settings.general.languages.${l}`)}</option>)}
                    </select>
                  </div>
                </>
              )}
              {tab === 'network' && (
                <>
                  <Switch label={t('settings.network.monitorUdp')} description={t('settings.network.monitorUdpDesc')} checked={config.network.capturePackets} onChange={(e) => patch('network', { capturePackets: e.target.checked })} />
                  <Switch label={t('settings.network.dnsResolution')} description={t('settings.network.dnsResolutionDesc')} checked={config.network.resolveHostnames} onChange={(e) => patch('network', { resolveHostnames: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.network.dnsCacheTtl')}</label>
                    <input type="number" value={(config.network as any).dnsCacheTtl ?? 300} onChange={(e) => patch('network', { dnsCacheTtl: +e.target.value } as any)} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.network.knownPorts')}</label>
                    <div className="flex gap-2">
                      <input value={newPort} onChange={(e) => setNewPort(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" placeholder={t('settings.network.portPlaceholder')} />
                      <button onClick={() => { if (newPort) { setPorts([...ports, +newPort]); setNewPort('') } }} className="px-3 py-2 bg-shield-blue-500 rounded text-white">{t('common.add')}</button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {ports.map((p, i) => (
                        <span key={i} className="px-2 py-1 bg-white/10 rounded text-xs text-white flex items-center gap-1">
                          {p}
                          <button onClick={() => setPorts(ports.filter((_, j) => j !== i))} className="text-red-400">×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.network.bandwidthRetention')}</label>
                    <input type="number" defaultValue={30} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                </>
              )}
              {tab === 'firewall' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.firewall.defaultAction')}</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="allow">{t('settings.firewall.defaultActionOptions.allow')}</option>
                      <option value="block">{t('settings.firewall.defaultActionOptions.block')}</option>
                      <option value="ask">{t('settings.firewall.defaultActionOptions.ask')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.firewall.applyTo')}</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="inbound">{t('settings.firewall.applyToOptions.inbound')}</option>
                      <option value="outbound">{t('settings.firewall.applyToOptions.outbound')}</option>
                      <option value="both">{t('settings.firewall.applyToOptions.both')}</option>
                    </select>
                  </div>
                  <Switch label={t('settings.firewall.autoClean')} description={t('settings.firewall.autoCleanDesc')} checked={false} onChange={() => {}} />
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.firewall.namingPrefix')}</label>
                    <input defaultValue="Bouclier" className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <Switch label={t('settings.firewall.showSystem')} description={t('settings.firewall.showSystemDesc')} checked={true} onChange={() => {}} />
                </>
              )}
              {tab === 'quarantine' && (
                <>
                  <Switch label={t('settings.quarantine.autoQuarantine')} description={t('settings.quarantine.autoQuarantineDesc')} checked={config.quarantine.autoQuarantine} onChange={(e) => patch('quarantine', { autoQuarantine: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.quarantine.folderLocation')}</label>
                    <div className="flex gap-2">
                      <input defaultValue="C:\\Quarantine" className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" />
                      <button className="px-3 py-2 bg-white/10 rounded text-white">{t('common.browse')}</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.quarantine.maxSize')}</label>
                    <input type="number" value={config.quarantine.maxSizeGB} onChange={(e) => patch('quarantine', { maxSizeGB: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.quarantine.maxAge')}</label>
                    <input type="number" value={config.quarantine.maxAgeDays} onChange={(e) => patch('quarantine', { maxAgeDays: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.quarantine.secureDelete')}</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {DELETE_METHODS.map((m) => <option key={m} value={m}>{t(`settings.quarantine.secureDeleteOptions.${m}`)}</option>)}
                    </select>
                  </div>
                  <Switch label={t('settings.quarantine.notify')} description={t('settings.quarantine.notifyDesc')} checked={true} onChange={() => {}} />
                </>
              )}
              {tab === 'voice' && (
                <>
                  <Switch label={t('settings.voice.enable')} description={t('settings.voice.enableDesc')} checked={config.voice.enabled} onChange={(e) => patch('voice', { enabled: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.voice.voice')}</label>
                    <select value={config.voice.voice} onChange={(e) => patch('voice', { voice: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="system">{t('settings.voice.voiceOptions.system')}</option>
                      <option value="female">{t('settings.voice.voiceOptions.female')}</option>
                      <option value="male">{t('settings.voice.voiceOptions.male')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.voice.volume', { percent: Math.round(config.voice.volume * 100) })}</label>
                    <input type="range" min={0} max={100} value={config.voice.volume * 100} onChange={(e) => patch('voice', { volume: +e.target.value / 100 })} className="w-full" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.voice.rate', { rate: config.voice.rate.toFixed(2) })}</label>
                    <input type="range" min={0.5} max={2} step={0.05} value={config.voice.rate} onChange={(e) => patch('voice', { rate: +e.target.value })} className="w-full" />
                  </div>
                  <Switch label={t('settings.voice.urgentBoost')} description={t('settings.voice.urgentBoostDesc')} checked={true} onChange={() => {}} />
                  <button className="px-4 py-2 bg-shield-green-500 rounded text-white">{t('settings.voice.test')}</button>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.voice.announceTypes')}</label>
                    <div className="flex flex-wrap gap-3 mt-1">
                      {['Threats', 'Connections', 'Blocked', 'Quarantine'].map((a) => (
                        <label key={a} className="flex items-center gap-2 text-sm text-gray-300">
                          <input type="checkbox" checked={alertTypes.includes(a.toLowerCase())} onChange={(e) => {
                            setAlertTypes(e.target.checked ? [...alertTypes, a.toLowerCase()] : alertTypes.filter((x) => x !== a.toLowerCase()))
                          }} />
                          {t(`settings.voice.announceTypesOptions.${a.toLowerCase()}`)}
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {tab === 'appearance' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.appearance.theme')}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['light', 'dark', 'system'] as const).map((themeValue) => (
                        <button key={themeValue} onClick={() => setTheme(themeValue)} className={`px-3 py-2 rounded border text-sm ${theme === themeValue ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/30' : 'text-gray-400 border-transparent hover:bg-white/5'}`}>
                          {t(`settings.appearance.themeOptions.${themeValue}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.appearance.accentColor')}</label>
                    <div className="flex gap-2 mt-1">
                      {ACCENTS.map((c) => (
                        <button key={c} onClick={() => patch('appearance', { accentColor: c })} className="w-8 h-8 rounded-full border-2" style={{ background: c, borderColor: config.appearance.accentColor === c ? 'white' : 'transparent' }} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.appearance.animationIntensity')}</label>
                    <select value={config.appearance.animationsEnabled ? 'full' : 'none'} onChange={(e) => patch('appearance', { animationsEnabled: e.target.value !== 'none' })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {ANIMATIONS.map((a) => <option key={a} value={a}>{t(`settings.appearance.animationOptions.${a}`)}</option>)}
                    </select>
                  </div>
                  <Switch label={t('settings.appearance.particleEffects')} description={t('settings.appearance.particleEffectsDesc')} checked={config.appearance.showParticles} onChange={(e) => patch('appearance', { showParticles: e.target.checked })} />
                  <Switch label={t('settings.appearance.compactMode')} description={t('settings.appearance.compactModeDesc')} checked={config.appearance.compactMode} onChange={(e) => patch('appearance', { compactMode: e.target.checked })} />
                  <Switch label={t('settings.appearance.highContrast')} description={t('settings.appearance.highContrastDesc')} checked={false} onChange={() => {}} />
                </>
              )}
              {tab === 'advanced' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.advanced.logLevel')}</label>
                    <select value={config ? 'info' : 'info'} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LOG_LEVELS.map((l) => <option key={l} value={l}>{t(`settings.advanced.logLevelOptions.${l}`)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">{t('settings.advanced.logRetention')}</label>
                    <input type="number" defaultValue={14} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div className="flex gap-2">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded text-white"><Download className="w-4 h-4" /> {t('settings.advanced.exportConfig')}</button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded text-white"><Upload className="w-4 h-4" /> {t('settings.advanced.importConfig')}</button>
                  </div>
                  <Switch label={t('settings.advanced.debugMode')} description={t('settings.advanced.debugModeDesc')} checked={false} onChange={() => {}} />
                  <Switch label={t('settings.advanced.developerTools')} description={t('settings.advanced.developerToolsDesc')} checked={false} onChange={() => {}} />
                  <button onClick={reset} className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded"><RotateCcw className="w-4 h-4" /> {t('settings.advanced.resetDefaults')}</button>
                </>
              )}
              {tab === 'about' && (
                <>
                  <div className="text-white">{t('settings.about.version')}</div>
                  <div className="text-white">{t('settings.about.license')}</div>
                  <div className="text-white">{t('settings.about.credits')}</div>
                  <button className="px-4 py-2 bg-white/10 rounded text-white">{t('settings.about.systemInfo')}</button>
                  <button className="px-4 py-2 bg-shield-blue-500 rounded text-white">{t('settings.about.checkUpdates')}</button>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-end gap-2">
        <button onClick={save} className="flex items-center gap-2 px-4 py-2 bg-shield-blue-500 rounded text-white"><Save className="w-4 h-4" /> {t('settings.bottomBar.save')}</button>
      </div>
    </div>
  )
}
