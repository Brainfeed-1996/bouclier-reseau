import { useState, useCallback, useEffect, useRef } from 'react'
import { useConfig } from '@/context/AppContext'
import { useTranslation } from '@/hooks/useTranslation'

interface VoiceOptions {
  text: string
  priority?: 'low' | 'normal' | 'high'
  interrupt?: boolean
}

export function useVoice() {
  const { config } = useConfig()
  const { t } = useTranslation()
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null)
  const queueRef = useRef<VoiceOptions[]>([])
  const isProcessingRef = useRef(false)

  useEffect(() => {
    if ('speechSynthesis' in window) {
      setIsSupported(true)
      const loadVoices = () => {
        const availableVoices = speechSynthesis.getVoices()
        setVoices(availableVoices)
        const preferred = availableVoices.find(v => v.name === config?.voice.voice) ||
                         availableVoices.find(v => v.lang.startsWith(config?.voice.language || 'en')) ||
                         availableVoices[0]
        if (preferred) setSelectedVoice(preferred)
      }
      loadVoices()
      speechSynthesis.addEventListener('voiceschanged', loadVoices)
      return () => speechSynthesis.removeEventListener('voiceschanged', loadVoices)
    }
  }, [config?.voice.voice, config?.voice.language])

  const processQueue = useCallback(() => {
    if (isProcessingRef.current || queueRef.current.length === 0) return
    isProcessingRef.current = true

    const next = queueRef.current.shift()
    if (!next) {
      isProcessingRef.current = false
      return
    }

    speak(next.text, next.priority, next.interrupt).then(() => {
      isProcessingRef.current = false
      processQueue()
    })
  }, [])

  const speak = useCallback((text: string, priority: 'low' | 'normal' | 'high' = 'normal', interrupt = false): Promise<void> => {
    return new Promise((resolve) => {
      if (!isSupported || !config?.voice.enabled) {
        resolve()
        return
      }

      if (interrupt) {
        speechSynthesis.cancel()
        queueRef.current = []
      }

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = config.voice.rate
      utterance.pitch = config.voice.pitch
      utterance.volume = config.voice.volume
      utterance.lang = config.voice.language
      
      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => {
        setIsSpeaking(false)
        resolve()
      }
      utterance.onerror = () => {
        setIsSpeaking(false)
        resolve()
      }

      if (priority === 'high' || interrupt) {
        speechSynthesis.speak(utterance)
      } else {
        queueRef.current.push({ text, priority, interrupt })
        processQueue()
      }
    })
  }, [isSupported, config?.voice.enabled, config?.voice.rate, config?.voice.pitch, config?.voice.volume, config?.voice.language, selectedVoice, processQueue])

  const speakAlert = useCallback((title: string, message: string, severity: 'info' | 'warning' | 'critical') => {
    if (!config?.voice.enabled) return
    
    const prefixKey = `hooks.voice.prefix.${severity}`
    const prefix = t(prefixKey)
    speak(`${prefix}${title}. ${message}`, 'high', true)
  }, [speak, config?.voice.enabled, t])

  const speakConnection = useCallback((processName: string, remoteAddress: string, direction: 'inbound' | 'outbound') => {
    if (!config?.voice.enabled || !config?.voice.announceConnections) return
    const connectionKey = direction === 'inbound' ? 'hooks.voice.connection.inbound' : 'hooks.voice.connection.outbound'
    const connectionText = t(connectionKey)
    speak(`${processName}${connectionText}${remoteAddress}`, 'low')
  }, [speak, config?.voice.enabled, config?.voice.announceConnections, t])

  const speakBlocked = useCallback((processName: string, remoteAddress: string, ruleName: string) => {
    if (!config?.voice.enabled || !config?.voice.announceBlocked) return
    const blockedText = t('hooks.voice.blocked')
    const connectingText = t('hooks.voice.blockedConnecting')
    speak(`${processName}${blockedText}${ruleName}${connectingText}${remoteAddress}`, 'normal')
  }, [speak, config?.voice.enabled, config?.voice.announceBlocked, t])

  const speakThreat = useCallback((threatName: string, fileName: string, severity: 'low' | 'medium' | 'high' | 'critical') => {
    if (!config?.voice.enabled || !config?.voice.announceThreats) return
    const threatKey = severity === 'critical' ? 'hooks.voice.threat.critical' : severity === 'high' ? 'hooks.voice.threat.high' : 'hooks.voice.threat.default'
    const threatText = t(threatKey)
    speak(`${threatText}${threatName}${t('hooks.voice.threatLocation')}${fileName}`, 'high', true)
  }, [speak, config?.voice.enabled, config?.voice.announceThreats, t])

  const stop = useCallback(() => {
    speechSynthesis.cancel()
    queueRef.current = []
    isProcessingRef.current = false
    setIsSpeaking(false)
  }, [])

  const pause = useCallback(() => {
    speechSynthesis.pause()
  }, [])

  const resume = useCallback(() => {
    speechSynthesis.resume()
  }, [])

  const testVoice = useCallback(() => {
    speak(t('hooks.voice.test'), 'normal', true)
  }, [speak, t])

  return {
    isSpeaking,
    isSupported,
    voices,
    selectedVoice,
    setSelectedVoice,
    speak,
    speakAlert,
    speakConnection,
    speakBlocked,
    speakThreat,
    stop,
    pause,
    resume,
    testVoice,
  }
}