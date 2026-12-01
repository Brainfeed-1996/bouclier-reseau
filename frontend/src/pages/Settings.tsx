import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Settings as SettingsIcon, Palette, Volume2, Shield, Bell, Globe, Network, Lock, Trash2, Info, Save, RotateCcw, Download, Upload, AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { useTheme } from '@/context/ThemeContext'
import { useConfig } from '@/context/AppContext'
import type { AppConfig } from '@/types'

const TABS = [
  { id: 'general', label: 'General', icon: Bell },
  { id: 'network', label: 'Network', icon: Network },
  { id: 'firewall', label: 'Firewall', icon: Shield },
  { id: 'quarantine', label: 'Quarantine', icon: Trash2 },
  { id: 'voice', label: 'Voice', icon: Volume2 },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'advanced', label: 'Advanced', icon: SettingsIcon },
  { id: 'about', label: 'About', icon: Info },
] as const

type TabId = typeof TABS[number]['id']

const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt', 'ja', 'zh']
const DELETE_METHODS = ['Standard', 'DoD', 'Gutmann']
const LOG_LEVELS = ['Debug', 'Info', 'Warn', 'Error']
const ANIMATIONS = ['None', 'Reduced', 'Full']
const ACCENTS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4']

export default function Settings() {
  const { theme, setTheme } = useTheme()
  const { config, updateConfig } = useConfig()
  const [tab, setTab] = useState<TabId>('general')
  const [dirty, setDirty] = useState(false)
  const [ports, setPorts] = useState<number[]>([80, 443, 53, 22, 3306])
  const [newPort, setNewPort] = useState('')
  const [alertTypes, setAlertTypes] = useState<string[]>(['threat', 'firewall', 'quarantine'])

  if (!config) {
    return (
      <Card>
        <CardContent className="text-center py-12 text-gray-500">
          Loading configuration...
        </CardContent>
      </Card>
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-shield-blue-400" />
            Settings
          </h2>
          <p className="text-gray-400">Configure the shield to your preferences.</p>
        </div>
        {dirty && (
          <div className="flex items-center gap-2 text-amber-400 text-sm">
            <AlertTriangle className="w-4 h-4" /> Unsaved changes
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border ${tab === t.id ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/30' : 'text-gray-400 hover:text-white border-transparent hover:bg-white/5'}`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          <Card className="backdrop-blur-xl bg-white/5 border border-white/10">
            <CardContent className="space-y-4 p-6">
              {tab === 'general' && (
                <>
                  <Switch label="Auto-start monitoring" description="Start monitoring on login" checked={config.general.autoStart} onChange={(e) => patch('general', { autoStart: e.target.checked })} />
                  <Switch label="Start minimized to tray" description="Minimize to system tray on start" checked={config.general.minimizeToTray} onChange={(e) => patch('general', { minimizeToTray: e.target.checked })} />
                  <Switch label="Check for updates" description="Automatically check for updates" checked={true} onChange={() => {}} />
                  <div>
                    <label className="text-sm text-gray-300">Scan interval (min)</label>
                    <input type="range" min={1} max={120} value={config.general.updateInterval} onChange={(e) => patch('general', { updateInterval: +e.target.value })} className="w-full" />
                    <span className="text-xs text-gray-400">{config.general.updateInterval} min</span>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Traffic alert threshold (MB)</label>
                    <input type="number" value={config.network.alertThresholds.bandwidthMBps} onChange={(e) => patch('network', { alertThresholds: { ...config.network.alertThresholds, bandwidthMBps: +e.target.value } })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Language</label>
                    <select value={config.general.language} onChange={(e) => patch('general', { language: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </>
              )}
              {tab === 'network' && (
                <>
                  <Switch label="Monitor UDP" description="Monitor UDP traffic" checked={config.network.capturePackets} onChange={(e) => patch('network', { capturePackets: e.target.checked })} />
                  <Switch label="DNS resolution" description="Resolve hostnames" checked={config.network.resolveHostnames} onChange={(e) => patch('network', { resolveHostnames: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">DNS cache TTL (s)</label>
                    <input type="number" value={(config.network as any).dnsCacheTtl ?? 300} onChange={(e) => patch('network', { dnsCacheTtl: +e.target.value } as any)} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Known ports</label>
                    <div className="flex gap-2">
                      <input value={newPort} onChange={(e) => setNewPort(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" placeholder="port" />
                      <button onClick={() => { if (newPort) { setPorts([...ports, +newPort]); setNewPort('') } }} className="px-3 py-2 bg-shield-blue-500 rounded text-white">Add</button>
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
                    <label className="text-sm text-gray-300">Bandwidth history retention (days)</label>
                    <input type="number" defaultValue={30} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                </>
              )}
              {tab === 'firewall' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">Default action for unknown</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option>Allow</option><option>Block</option><option>Ask</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Apply rules to</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option>Inbound</option><option>Outbound</option><option>Both</option>
                    </select>
                  </div>
                  <Switch label="Auto-clean conflicting rules" description="Remove conflicting rules automatically" checked={false} onChange={() => {}} />
                  <div>
                    <label className="text-sm text-gray-300">Rule naming prefix</label>
                    <input defaultValue="Bouclier" className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <Switch label="Show system rules" description="Display OS-level rules" checked={true} onChange={() => {}} />
                </>
              )}
              {tab === 'quarantine' && (
                <>
                  <Switch label="Auto-quarantine on block" description="Quarantine blocked files automatically" checked={config.quarantine.autoQuarantine} onChange={(e) => patch('quarantine', { autoQuarantine: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">Quarantine folder location</label>
                    <div className="flex gap-2">
                      <input defaultValue="C:\\Quarantine" className="flex-1 bg-white/5 border border-white/10 rounded p-2 text-white" />
                      <button className="px-3 py-2 bg-white/10 rounded text-white">Browse</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Max quarantine size (GB)</label>
                    <input type="number" value={config.quarantine.maxSizeGB} onChange={(e) => patch('quarantine', { maxSizeGB: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Max item age (days)</label>
                    <input type="number" value={config.quarantine.maxAgeDays} onChange={(e) => patch('quarantine', { maxAgeDays: +e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Secure delete method</label>
                    <select className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {DELETE_METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  <Switch label="Notify on quarantine" description="Notify when item quarantined" checked={true} onChange={() => {}} />
                </>
              )}
              {tab === 'voice' && (
                <>
                  <Switch label="Enable voice alerts" description="Spoken announcements" checked={config.voice.enabled} onChange={(e) => patch('voice', { enabled: e.target.checked })} />
                  <div>
                    <label className="text-sm text-gray-300">Voice</label>
                    <select value={config.voice.voice} onChange={(e) => patch('voice', { voice: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      <option value="system">System default</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Volume ({Math.round(config.voice.volume * 100)}%)</label>
                    <input type="range" min={0} max={100} value={config.voice.volume * 100} onChange={(e) => patch('voice', { volume: +e.target.value / 100 })} className="w-full" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Rate ({config.voice.rate.toFixed(2)})</label>
                    <input type="range" min={0.5} max={2} step={0.05} value={config.voice.rate} onChange={(e) => patch('voice', { rate: +e.target.value })} className="w-full" />
                  </div>
                  <Switch label="Urgent mode volume boost" description="Boost volume for urgent alerts" checked={true} onChange={() => {}} />
                  <button className="px-4 py-2 bg-shield-green-500 rounded text-white">Test voice</button>
                  <div>
                    <label className="text-sm text-gray-300">Alert types to announce</label>
                    <div className="flex flex-wrap gap-3 mt-1">
                      {['Threats', 'Connections', 'Blocked', 'Quarantine'].map((a) => (
                        <label key={a} className="flex items-center gap-2 text-sm text-gray-300">
                          <input type="checkbox" checked={alertTypes.includes(a.toLowerCase())} onChange={(e) => {
                            setAlertTypes(e.target.checked ? [...alertTypes, a.toLowerCase()] : alertTypes.filter((x) => x !== a.toLowerCase()))
                          }} />
                          {a}
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {tab === 'appearance' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">Theme</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['light', 'dark', 'system'] as const).map((t) => (
                        <button key={t} onClick={() => setTheme(t)} className={`px-3 py-2 rounded border text-sm ${theme === t ? 'bg-shield-blue-500/20 text-shield-blue-400 border-shield-blue-500/30' : 'text-gray-400 border-transparent hover:bg-white/5'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Accent color</label>
                    <div className="flex gap-2 mt-1">
                      {ACCENTS.map((c) => (
                        <button key={c} onClick={() => patch('appearance', { accentColor: c })} className="w-8 h-8 rounded-full border-2" style={{ background: c, borderColor: config.appearance.accentColor === c ? 'white' : 'transparent' }} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Animation intensity</label>
                    <select value={config.appearance.animationsEnabled ? 'Full' : 'None'} onChange={(e) => patch('appearance', { animationsEnabled: e.target.value !== 'None' })} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {ANIMATIONS.map((a) => <option key={a}>{a}</option>)}
                    </select>
                  </div>
                  <Switch label="Particle effects" description="Enable particle effects" checked={config.appearance.showParticles} onChange={(e) => patch('appearance', { showParticles: e.target.checked })} />
                  <Switch label="Compact mode" description="Denser layout" checked={config.appearance.compactMode} onChange={(e) => patch('appearance', { compactMode: e.target.checked })} />
                  <Switch label="High contrast" description="High contrast mode" checked={false} onChange={() => {}} />
                </>
              )}
              {tab === 'advanced' && (
                <>
                  <div>
                    <label className="text-sm text-gray-300">Log level</label>
                    <select value={config ? 'Info' : 'Info'} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white">
                      {LOG_LEVELS.map((l) => <option key={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-300">Log retention (days)</label>
                    <input type="number" defaultValue={14} className="w-full bg-white/5 border border-white/10 rounded p-2 text-white" />
                  </div>
                  <div className="flex gap-2">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded text-white"><Download className="w-4 h-4" /> Export config</button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded text-white"><Upload className="w-4 h-4" /> Import config</button>
                  </div>
                  <Switch label="Debug mode" description="Enable debug logging" checked={false} onChange={() => {}} />
                  <Switch label="Developer tools" description="Enable developer tools" checked={false} onChange={() => {}} />
                  <button onClick={reset} className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded"><RotateCcw className="w-4 h-4" /> Reset to defaults</button>
                </>
              )}
              {tab === 'about' && (
                <>
                  <div className="text-white"><span className="text-gray-400">Version:</span> 1.0.0</div>
                  <div className="text-white"><span className="text-gray-400">License:</span> MIT</div>
                  <div className="text-white"><span className="text-gray-400">Credits:</span> Bouclier Réseau team</div>
                  <button className="px-4 py-2 bg-white/10 rounded text-white">System info</button>
                  <button className="px-4 py-2 bg-shield-blue-500 rounded text-white">Check for updates</button>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-end gap-2">
        <button onClick={save} className="flex items-center gap-2 px-4 py-2 bg-shield-blue-500 rounded text-white"><Save className="w-4 h-4" /> Save</button>
      </div>
    </div>
  )
}

