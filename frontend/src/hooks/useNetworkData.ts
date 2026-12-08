import { useState, useEffect, useCallback, useRef } from 'react'
import { useWebSocket } from '@/context/WebSocketContext'
import { useApp, convertBackendConnection } from '@/context/AppContext'
import type { NetworkConnection, NetworkStats, BackendNetworkConnection, BackendBandwidthSample } from '@/types'

interface UseNetworkDataOptions {
  autoRefresh?: boolean
  refreshInterval?: number
  maxConnections?: number
  bandwidthCacheDuration?: number
}

interface BandwidthPoint {
  time: number
  up: number
  down: number
}

interface BandwidthCache {
  data: BandwidthPoint[]
  fetchedAt: number
  duration: number
}

export function useNetworkData(options: UseNetworkDataOptions = {}) {
  const { autoRefresh = true, refreshInterval = 5000, maxConnections = 1000, bandwidthCacheDuration = 30000 } = options
  const { isConnected } = useWebSocket()
  const { state, dispatch } = useApp()
  const [isPolling, setIsPolling] = useState(false)
  const [bandwidthHistory, setBandwidthHistory] = useState<BandwidthPoint[]>([])
  const [isFetchingBandwidth, setIsFetchingBandwidth] = useState(false)
  const [pollError, setPollError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const bandwidthCacheRef = useRef<BandwidthCache | null>(null)
  const isMountedRef = useRef(true)

  const connections = state.connections.slice(0, maxConnections)
  const stats = state.stats
  const bandwidth = stats ? { up: stats.bandwidthUp, down: stats.bandwidthDown } : { up: 0, down: 0 }

  const isCacheValid = useCallback((duration: number): boolean => {
    const cache = bandwidthCacheRef.current
    if (!cache) return false
    if (cache.duration !== duration) return false
    return Date.now() - cache.fetchedAt < duration
  }, [])

  const fetchConnections = useCallback(async () => {
    if (!isMountedRef.current) return
    setIsPolling(true)
    setPollError(null)
    try {
      const response = await fetch('/api/connections')
      if (response.ok) {
        const data = await response.json()
        dispatch({ type: 'SET_CONNECTIONS', payload: (data as BackendNetworkConnection[]).slice(0, maxConnections).map(convertBackendConnection) })
      } else {
        throw new Error(`HTTP ${response.status}`)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch connections'
      console.error('Failed to fetch connections:', error)
      setPollError(message)
    } finally {
      if (isMountedRef.current) {
        setIsPolling(false)
      }
    }
  }, [dispatch, maxConnections])

  const fetchStats = useCallback(async () => {
    if (!isMountedRef.current) return
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        dispatch({ type: 'SET_STATS', payload: data })
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }, [dispatch])

  const fetchBandwidthHistory = useCallback(async (duration = 3600000) => {
    if (!isMountedRef.current) return bandwidthHistory
    if (isFetchingBandwidth) return bandwidthHistory
    if (isCacheValid(duration)) return bandwidthHistory

    setIsFetchingBandwidth(true)
    try {
      const response = await fetch(`/api/stats/bandwidth?duration=${duration}`)
      if (response.ok) {
        const responseData = await response.json() as { samples: BackendBandwidthSample[] }
        const data = responseData.samples
        const history: BandwidthPoint[] = data
          .map((sample) => ({
            time: typeof sample.timestamp === 'number' ? sample.timestamp * 1000 : new Date(sample.timestamp).getTime(),
            up: sample.sent_bps,
            down: sample.recv_bps,
          }))
          .filter((point) => Number.isFinite(point.time))
        if (isMountedRef.current) {
          setBandwidthHistory(history)
          bandwidthCacheRef.current = { data: history, fetchedAt: Date.now(), duration }
        }
        return history
      }
    } catch (error) {
      console.error('Failed to fetch bandwidth history:', error)
    } finally {
      if (isMountedRef.current) {
        setIsFetchingBandwidth(false)
      }
    }
    return bandwidthHistory
  }, [isFetchingBandwidth, bandwidthHistory, isCacheValid])

  useEffect(() => {
    isMountedRef.current = true
    if (autoRefresh && !isConnected) {
      fetchConnections()
      fetchStats()
      fetchBandwidthHistory()
      intervalRef.current = setInterval(() => {
        if (isMountedRef.current && !isConnected) {
          fetchConnections()
          fetchStats()
          fetchBandwidthHistory()
        }
      }, refreshInterval)
    }
    return () => {
      isMountedRef.current = false
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [autoRefresh, refreshInterval, isConnected, fetchConnections, fetchStats, fetchBandwidthHistory])

  useEffect(() => {
    if (isConnected && intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [isConnected])

  const getBandwidthHistory = useCallback((duration = 3600000) => {
    const cutoff = Date.now() - duration
    return bandwidthHistory.filter(point => point.time >= cutoff)
  }, [bandwidthHistory])

  const getConnectionsByState = useCallback((stateFilter: NetworkConnection['state']) => {
    return connections.filter(c => c.state === stateFilter)
  }, [connections])

  const getConnectionsByProtocol = useCallback((protocol: NetworkConnection['protocol']) => {
    return connections.filter(c => c.protocol === protocol)
  }, [connections])

  const getConnectionsByThreatLevel = useCallback((level: NetworkConnection['threatLevel']) => {
    return connections.filter(c => c.threatLevel === level)
  }, [connections])

  const getTopProcesses = useCallback((limit = 10) => {
    const processMap = new Map<string, { name: string; path: string; connections: number; bandwidthUp: number; bandwidthDown: number }>()

    connections.forEach(conn => {
      const key = `${conn.pid}-${conn.processName}`
      const existing = processMap.get(key) || { name: conn.processName, path: conn.processPath, connections: 0, bandwidthUp: 0, bandwidthDown: 0 }
      existing.connections++
      existing.bandwidthUp += conn.bytesSent
      existing.bandwidthDown += conn.bytesReceived
      processMap.set(key, existing)
    })

    return Array.from(processMap.entries())
      .map(([key, value]) => ({ pid: parseInt(key.split('-')[0]), ...value }))
      .sort((a, b) => b.connections - a.connections)
      .slice(0, limit)
  }, [connections])

  const refresh = useCallback(() => {
    if (isMountedRef.current) {
      fetchConnections()
      fetchStats()
      fetchBandwidthHistory()
    }
  }, [fetchConnections, fetchStats, fetchBandwidthHistory])

  return {
    connections,
    stats,
    bandwidth,
    isConnected,
    isPolling,
    isFetchingBandwidth,
    pollError,
    fetchConnections,
    fetchStats,
    fetchBandwidthHistory,
    getConnectionsByState,
    getConnectionsByProtocol,
    getConnectionsByThreatLevel,
    getTopProcesses,
    getBandwidthHistory,
    refresh,
  }
}

export function useConnectionFilters() {
  const [filters, setFilters] = useState<{
    search: string
    protocol: string[]
    state: string[]
    direction: string[]
    threatLevel: string[]
    country: string[]
  }>({
    search: '',
    protocol: [],
    state: [],
    direction: [],
    threatLevel: [],
    country: [],
  })

  const applyFilters = useCallback((connections: NetworkConnection[]) => {
    return connections.filter(conn => {
      if (filters.search && !conn.processName.toLowerCase().includes(filters.search.toLowerCase()) &&
          !conn.remoteAddress.includes(filters.search) &&
          !conn.localAddress.includes(filters.search)) {
        return false
      }
      if (filters.protocol.length && !filters.protocol.includes(conn.protocol)) return false
      if (filters.state.length && !filters.state.includes(conn.state)) return false
      if (filters.direction.length && !filters.direction.includes(conn.direction)) return false
      if (filters.threatLevel.length && !filters.threatLevel.includes(conn.threatLevel)) return false
      if (filters.country.length && conn.country && !filters.country.includes(conn.country)) return false
      return true
    })
  }, [filters])

  return { filters, setFilters, applyFilters }
}