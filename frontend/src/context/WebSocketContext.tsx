import React, { createContext, useContext, useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import type { WebSocketMessage, NetworkConnection, Alert, NetworkStats, FirewallRule, QuarantineItem, AppConfig } from '@/types'
import { useApp } from './AppContext'
import { useConfig } from './AppContext'

interface WebSocketContextType {
  isConnected: boolean
  lastMessage: WebSocketMessage | null
  sendMessage: (type: string, payload: unknown) => void
}

const WebSocketContext = createContext<WebSocketContextType | null>(null)

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const socketRef = useRef<Socket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { dispatch } = useApp()
  const { config } = useConfig()

  const connect = useCallback(() => {
    if (socketRef.current?.connected) return

    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'
    socketRef.current = io(wsUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    })

    socketRef.current.on('connect', () => {
      setIsConnected(true)
      console.log('WebSocket connected')
    })

    socketRef.current.on('disconnect', (reason) => {
      setIsConnected(false)
      console.log('WebSocket disconnected:', reason)
    })

    socketRef.current.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
      setIsConnected(false)
    })

    socketRef.current.on('message', (message: WebSocketMessage) => {
      setLastMessage(message)
      handleMessage(message)
    })

    socketRef.current.on('connection:new', (connection: NetworkConnection) => {
      dispatch({ type: 'ADD_CONNECTION', payload: connection })
    })

    socketRef.current.on('connection:update', (connection: NetworkConnection) => {
      dispatch({ type: 'UPDATE_CONNECTION', payload: connection })
    })

    socketRef.current.on('connection:close', (id: string) => {
      dispatch({ type: 'REMOVE_CONNECTION', payload: id })
    })

    socketRef.current.on('stats:update', (stats: NetworkStats) => {
      dispatch({ type: 'SET_STATS', payload: stats })
    })

    socketRef.current.on('alert:new', (alert: Alert) => {
      dispatch({ type: 'ADD_ALERT', payload: alert })
      if (config?.voice.enabled && config.voice.announceThreats && alert.severity === 'critical') {
        speakAlert(alert)
      }
    })

    socketRef.current.on('firewall:update', (rule: FirewallRule) => {
      dispatch({ type: 'UPDATE_FIREWALL_RULE', payload: rule })
    })

    socketRef.current.on('firewall:new', (rule: FirewallRule) => {
      dispatch({ type: 'ADD_FIREWALL_RULE', payload: rule })
    })

    socketRef.current.on('firewall:delete', (id: string) => {
      dispatch({ type: 'REMOVE_FIREWALL_RULE', payload: id })
    })

    socketRef.current.on('quarantine:new', (item: QuarantineItem) => {
      dispatch({ type: 'ADD_QUARANTINE_ITEM', payload: item })
    })

    socketRef.current.on('quarantine:update', (item: QuarantineItem) => {
      dispatch({ type: 'UPDATE_QUARANTINE_ITEM', payload: item })
    })

    socketRef.current.on('quarantine:delete', (id: string) => {
      dispatch({ type: 'REMOVE_QUARANTINE_ITEM', payload: id })
    })
  }, [dispatch, config?.voice.enabled, config?.voice.announceThreats])

  const handleMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case 'ping':
        sendMessage('pong', { timestamp: new Date() })
        break
      case 'config':
        dispatch({ type: 'UPDATE_CONFIG', payload: message.payload as Partial<AppConfig> })
        break
      default:
        break
    }
  }

  const sendMessage = useCallback((type: string, payload: unknown) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('message', { type, payload, timestamp: new Date() })
    }
  }, [])

  const speakAlert = (alert: Alert) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`${alert.title}. ${alert.message}`)
      utterance.rate = config?.voice.rate || 1
      utterance.pitch = config?.voice.pitch || 1
      utterance.volume = config?.voice.volume || 1
      utterance.lang = config?.voice.language || 'en-US'
      speechSynthesis.speak(utterance)
    }
  }

  useEffect(() => {
    connect()

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      socketRef.current?.disconnect()
    }
  }, [connect])

  return (
    <WebSocketContext.Provider value={{ isConnected, lastMessage, sendMessage }}>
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