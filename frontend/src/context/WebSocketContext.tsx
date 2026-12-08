import React, { createContext, useContext, useEffect, useRef, useCallback, useState } from 'react'
import type {
  WebSocketMessage,
  NetworkConnection,
  Alert,
  NetworkStats,
  SystemStats,
  FirewallRule,
  QuarantineItem,
  AppConfig,
  BackendNetworkConnection,
  BackendAlert,
  BackendFirewallRule,
  BackendQuarantineItem,
  BackendSystemStats
} from '@/types'
import { useApp, convertBackendSystemStats } from './AppContext'
import { useConfig } from './AppContext'
import toast from 'react-hot-toast'

interface WebSocketContextType {
  isConnected: boolean
  lastMessage: { type: string; [key: string]: unknown } | null
  sendMessage: (type: string, payload: unknown) => void
  connectionError: string | null
}

const WebSocketContext = createContext<WebSocketContextType | null>(null)

function convertBackendConnection(b: BackendNetworkConnection): NetworkConnection {
  return {
    id: `${b.pid ?? 0}-${b.protocol}-${b.local_port}-${b.remote_port}`,
    pid: b.pid ?? 0,
    processName: b.process_name ?? 'Unknown',
    processPath: '',
    localAddress: b.local_addr,
    localPort: b.local_port,
    remoteAddress: b.remote_addr,
    remotePort: b.remote_port,
    protocol: b.protocol as NetworkConnection['protocol'],
    state: b.state as NetworkConnection['state'],
    direction: b.direction as NetworkConnection['direction'],
    bytesSent: b.bytes_sent ?? 0,
    bytesReceived: b.bytes_received ?? 0,
    packetsSent: 0,
    packetsReceived: 0,
    startTime: new Date(b.timestamp),
    lastActivity: new Date(b.timestamp),
    threatLevel: 'unknown',
    tags: [],
  }
}

function convertBackendAlert(b: BackendAlert): Alert {
  return {
    id: b.id,
    type: b.type as Alert['type'],
    severity: b.severity as Alert['severity'],
    title: b.message,
    message: b.message,
    source: b.process_name ?? 'system',
    timestamp: new Date(b.timestamp),
    acknowledged: b.acknowledged,
    dismissed: false,
    metadata: {},
    actions: [],
  }
}

function convertBackendSystemStatsToSystemStats(b: BackendSystemStats): SystemStats {
  return {
    cpuUsage: 0,
    memoryUsage: 0,
    diskUsage: 0,
    networkInterfaces: [{
      name: 'aggregated',
      ipAddress: '',
      macAddress: '',
      speed: 0,
      bytesSent: b.bytes_sent,
      bytesReceived: b.bytes_recv,
      isUp: true,
    }],
    uptime: 0,
  }
}

function convertBackendFirewallRule(b: BackendFirewallRule): FirewallRule {
  return {
    id: b.id,
    name: b.name,
    description: '',
    enabled: b.enabled,
    action: b.action as FirewallRule['action'],
    direction: b.direction as FirewallRule['direction'],
    protocol: b.protocol as FirewallRule['protocol'] ?? 'ANY',
    priority: 0,
    createdAt: new Date(b.created_at),
    updatedAt: new Date(b.created_at),
    hitCount: 0,
    tags: [],
    conflicts: [],
  }
}

function convertBackendQuarantineItem(b: BackendQuarantineItem): QuarantineItem {
  return {
    id: b.id,
    fileName: b.original_path.split('\\').pop() ?? b.original_path,
    filePath: b.original_path,
    fileSize: b.size_bytes,
    fileHash: '',
    threatName: b.reason ?? 'Unknown',
    threatType: 'suspicious',
    severity: 'medium',
    detectedAt: new Date(b.timestamp),
    quarantinedAt: new Date(b.timestamp),
    originalLocation: b.original_path,
    signature: b.reason ?? '',
    engineVersion: '',
    canRestore: !b.restored,
    isFalsePositive: false,
    scanResults: [],
  }
}

const RECONNECT_BASE_DELAY = 1000
const RECONNECT_MAX_DELAY = 30000
const RECONNECT_MAX_ATTEMPTS = 10
const HEARTBEAT_INTERVAL = 25000
const HEARTBEAT_TIMEOUT = 10000

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<{ type: string; [key: string]: unknown } | null>(null)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const heartbeatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const isMountedRef = useRef(true)
  const { dispatch } = useApp()
  const { config } = useConfig()

  const voiceEnabledRef = useRef(config?.voice?.enabled ?? true)
  const voiceAnnounceRef = useRef(config?.voice?.announceThreats ?? true)
  const voiceRateRef = useRef(config?.voice?.rate ?? 1)
  const voicePitchRef = useRef(config?.voice?.pitch ?? 1)
  const voiceVolumeRef = useRef(config?.voice?.volume ?? 1)
  const voiceLanguageRef = useRef(config?.voice?.language ?? 'en-US')

  useEffect(() => {
    voiceEnabledRef.current = config?.voice?.enabled ?? true
    voiceAnnounceRef.current = config?.voice?.announceThreats ?? true
    voiceRateRef.current = config?.voice?.rate ?? 1
    voicePitchRef.current = config?.voice?.pitch ?? 1
    voiceVolumeRef.current = config?.voice?.volume ?? 1
    voiceLanguageRef.current = config?.voice?.language ?? 'en-US'
  }, [config])

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
  }, [])

  const clearHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current)
      heartbeatIntervalRef.current = null
    }
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current)
      heartbeatTimeoutRef.current = null
    }
  }, [])

  const startHeartbeat = useCallback(() => {
    clearHeartbeat()
    heartbeatIntervalRef.current = setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'ping', payload: {}, timestamp: new Date() }))
        heartbeatTimeoutRef.current = setTimeout(() => {
          console.log('WebSocket: heartbeat timeout, closing connection')
          socketRef.current?.close(4000, 'Heartbeat timeout')
        }, HEARTBEAT_TIMEOUT)
      }
    }, HEARTBEAT_INTERVAL)
  }, [clearHeartbeat])

  const handlePong = useCallback(() => {
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current)
      heartbeatTimeoutRef.current = null
    }
  }, [])

  const scheduleReconnect = useCallback(() => {
    if (!isMountedRef.current) return

    const attempt = reconnectAttemptsRef.current
    if (attempt >= RECONNECT_MAX_ATTEMPTS) {
      console.log('WebSocket: max reconnection attempts reached')
      setConnectionError('Max reconnection attempts reached. Please refresh the page.')
      return
    }

    const delay = Math.min(RECONNECT_BASE_DELAY * Math.pow(2, attempt), RECONNECT_MAX_DELAY)
    const jitter = Math.random() * 1000
    const totalDelay = delay + jitter

    console.log(`WebSocket: scheduling reconnect attempt ${attempt + 1}/${RECONNECT_MAX_ATTEMPTS} in ${Math.round(totalDelay)}ms`)

    clearReconnectTimeout()
    reconnectTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        reconnectAttemptsRef.current += 1
        connect()
      }
    }, totalDelay)
  }, [clearReconnectTimeout])

  const connect = useCallback(() => {
    if (!isMountedRef.current) return
    if (socketRef.current?.readyState === WebSocket.OPEN) return
    if (socketRef.current?.readyState === WebSocket.CONNECTING) return

    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/api/ws'
    console.log('WebSocket: connecting to', wsUrl)

    try {
      socketRef.current = new WebSocket(wsUrl)
    } catch (err) {
      console.error('WebSocket: failed to create connection:', err)
      setConnectionError('Failed to create WebSocket connection')
      scheduleReconnect()
      return
    }

    const socket = socketRef.current

    socket.onopen = () => {
      if (!isMountedRef.current) {
        socket.close()
        return
      }
      console.log('WebSocket: connected successfully')
      setIsConnected(true)
      setConnectionError(null)
      reconnectAttemptsRef.current = 0
      startHeartbeat()
    }

    socket.onclose = (event) => {
      if (!isMountedRef.current) return
      console.log('WebSocket: disconnected:', event.code, event.reason, event.wasClean ? '(clean)' : '(abnormal)')
      setIsConnected(false)
      clearHeartbeat()

      if (!event.wasClean || event.code === 4000) {
        scheduleReconnect()
      } else if (event.code === 1000) {
        console.log('WebSocket: clean closure, not reconnecting')
      }
    }

    socket.onerror = (error) => {
      console.error('WebSocket: error event:', error)
      setConnectionError('WebSocket connection error')
      setIsConnected(false)
    }

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as { type: string; [key: string]: unknown }
        console.log('WebSocket: received message type:', message.type)
        setLastMessage(message)

        if (message.type === 'pong') {
          handlePong()
          return
        }

        handleMessage(message)
      } catch (err) {
        console.error('WebSocket: failed to parse message:', err)
      }
    }
  }, [dispatch, startHeartbeat, handlePong, scheduleReconnect, clearHeartbeat])

  const handleMessage = (message: { type: string; [key: string]: unknown }) => {
    switch (message.type) {
      case 'snapshot':
        if (message.connections) {
          const converted = (message.connections as BackendNetworkConnection[]).map(convertBackendConnection)
          dispatch({ type: 'SET_CONNECTIONS', payload: converted })
        }
        if (message.stats) {
          const backendStats = message.stats as BackendSystemStats
          const networkStats = convertBackendSystemStats(backendStats)
          const systemStats = convertBackendSystemStatsToSystemStats(backendStats)
          dispatch({ type: 'SET_STATS', payload: networkStats })
          dispatch({ type: 'SET_SYSTEM_STATS', payload: systemStats })
        }
        break
      case 'update':
        if (message.connections) {
          const converted = (message.connections as BackendNetworkConnection[]).map(convertBackendConnection)
          dispatch({ type: 'SET_CONNECTIONS', payload: converted })
        }
        if (message.stats) {
          const backendStats = message.stats as BackendSystemStats
          const networkStats = convertBackendSystemStats(backendStats)
          const systemStats = convertBackendSystemStatsToSystemStats(backendStats)
          dispatch({ type: 'SET_STATS', payload: networkStats })
          dispatch({ type: 'SET_SYSTEM_STATS', payload: systemStats })
        }
        break
      case 'alert':
        if (message.alert) {
          const convertedAlert = convertBackendAlert(message.alert as BackendAlert)
          dispatch({ type: 'ADD_ALERT', payload: convertedAlert })
          if (voiceEnabledRef.current && voiceAnnounceRef.current && convertedAlert.severity === 'critical') {
            speakAlert(convertedAlert)
          }
        }
        break
      case 'quarantine':
        if (message.quarantine) {
          const convertedItem = convertBackendQuarantineItem(message.quarantine as BackendQuarantineItem)
          dispatch({ type: 'ADD_QUARANTINE_ITEM', payload: convertedItem })
          toast(`🛡️ ${convertedItem.threatName}`, {
            duration: 6000,
            icon: '🦠',
            style: {
              background: 'rgba(127, 29, 29, 0.95)',
              border: '1px solid rgba(239, 68, 68, 0.5)',
              color: '#fff',
              backdropFilter: 'blur(20px)',
              borderRadius: '1rem',
              padding: '1rem',
            },
          })
        }
        break
      case 'ping':
        sendMessage('pong', { timestamp: new Date() })
        break
      case 'config':
        if (message.payload) {
          dispatch({ type: 'UPDATE_CONFIG', payload: message.payload as Partial<AppConfig> })
        }
        break
      default:
        break
    }
  }

  const sendMessage = useCallback((type: string, payload: unknown) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type, payload, timestamp: new Date() }))
    }
  }, [])

  const speakAlert = (alert: Alert) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`${alert.title}. ${alert.message}`)
      utterance.rate = voiceRateRef.current
      utterance.pitch = voicePitchRef.current
      utterance.volume = voiceVolumeRef.current
      utterance.lang = voiceLanguageRef.current
      speechSynthesis.speak(utterance)
    }
  }

  useEffect(() => {
    isMountedRef.current = true
    connect()

    return () => {
      isMountedRef.current = false
      clearReconnectTimeout()
      clearHeartbeat()
      socketRef.current?.close(1000, 'Component unmounting')
      socketRef.current = null
    }
  }, [connect, clearReconnectTimeout, clearHeartbeat])

  return (
    <WebSocketContext.Provider value={{ isConnected, lastMessage, sendMessage, connectionError }}>
      {children}
    </WebSocketContext.Provider>
  )
}

export function useWebSocket() {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider')
  }
  return context
}