import { motion } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Home, Search, Shield, AlertTriangle, Terminal, Loader2, Wifi, Lock, Zap, Globe } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ParticleNetwork } from '@/components/ui/ParticleNetwork'

const cyberpunkPaths = [
  'M100,100 L200,50 L300,150 L400,100 L500,200',
  'M50,200 L150,250 L250,180 L350,280 L450,220',
  'M150,300 L250,350 L350,280 L450,380 L550,320',
  'M80,400 L180,450 L280,380 L380,480 L480,420',
]

const gridLines = Array.from({ length: 20 }, (_, i) => i * 25)
const verticalLines = Array.from({ length: 20 }, (_, i) => i * 25)

export default function NotFound() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="relative min-h-screen bg-background-dark flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 opacity-10" aria-hidden="true">
        <svg width="100%" height="100%" viewBox="0 0 600 500" preserveAspectRatio="none">
          <defs>
            <linearGradient id="gridGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00ffff" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect width="600" height="500" fill="url(#gridGradient)" />
          <g stroke="#00ffff" strokeWidth="0.5" strokeOpacity="0.15">
            {gridLines.map(y => (
              <line key={`h-${y}`} x1="0" y1={y} x2="600" y2={y} />
            ))}
            {verticalLines.map(x => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="500" />
            ))}
          </g>
          <g stroke="#00ffff" strokeWidth="1.5" strokeOpacity="0.3" fill="none">
            {cyberpunkPaths.map((d, i) => (
              <path
                key={i}
                d={d}
                className="animate-pulse"
                style={{ opacity: 0.6 }}
              />
            ))}
          </g>
        </svg>
      </div>

      <ParticleNetwork connectionDistance={120} color={[0, 255, 255]} opacity={0.15} density={0.5} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-2xl mx-auto px-6 text-center"
      >
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 15, delay: 0.2 }}
          className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 mb-8 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/30 to-blue-500/30 opacity-50" />
          <AlertTriangle className="w-12 h-12 text-cyan-400 relative z-10 drop-shadow-[0_0_20px_rgba(0,255,255,0.6)]" />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 border-2 border-cyan-500/10 rounded-3xl"
            style={{ transformOrigin: 'center' }}
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-5xl sm:text-7xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent mb-4 tracking-tight"
        >
          404
        </motion.h1>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="text-2xl sm:text-3xl font-semibold text-white mb-4"
        >
          {t('notFound.title')}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-gray-400 text-lg mb-10 max-w-md mx-auto leading-relaxed"
        >
          {t('notFound.description', { path: location.pathname })}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
        >
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/')}
            leftIcon={<Home className="w-5 h-5" />}
            className="w-full sm:w-auto"
          >
            {t('notFound.backToDashboard')}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/network')}
            leftIcon={<Search className="w-5 h-5" />}
            className="w-full sm:w-auto"
          >
            {t('notFound.searchNetwork')}
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-xl mx-auto"
        >
          {[
            { icon: Shield, label: t('notFound.features.security'), color: 'text-shield-blue-400' },
            { icon: Wifi, label: t('notFound.features.network'), color: 'text-shield-green-400' },
            { icon: Lock, label: t('notFound.features.firewall'), color: 'text-shield-amber-400' },
            { icon: Zap, label: t('notFound.features.alerts'), color: 'text-shield-red-400' },
          ].map((item, index) => (
            <Card
              key={index}
              variant="glass"
              className="p-4 hover:border-cyan-500/30 transition-all duration-300 group"
            >
              <motion.div
                whileHover={{ scale: 1.1 }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 bg-gradient-to-br from-${item.color.replace('text-', '')}/20 to-${item.color.replace('text-', '')}/10 ${item.color}`}
              >
                <item.icon className="w-5 h-5" />
              </motion.div>
              <p className="text-xs text-gray-300 font-medium">{item.label}</p>
            </Card>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="mt-10 pt-8 border-t border-white/10"
        >
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            <Terminal className="w-3 h-3 text-cyan-400/50" />
            <span className="font-mono text-cyan-400/50">BOUCLIER_RESEAU</span>
            <span className="text-gray-600">//</span>
            <span className="text-gray-400">v1.0.0</span>
            <span className="text-gray-600">//</span>
            <span className="text-gray-500">{t('notFound.routeNotFound')}</span>
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 text-xs text-gray-500/50"
        aria-hidden="true"
      >
        <kbd className="px-2 py-1 bg-white/5 rounded border border-white/10 font-mono">Ctrl</kbd>
        <span className="text-gray-500">+</span>
        <kbd className="px-2 py-1 bg-white/5 rounded border border-white/10 font-mono">K</kbd>
        <span className="px-3 text-gray-600">{t('notFound.shortcuts')}</span>
      </motion.div>
    </div>
  )
}