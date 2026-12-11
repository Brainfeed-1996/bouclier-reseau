import { useState, useCallback } from 'react'
import { useQuarantine as useQuarantineContext } from '@/context/AppContext'
import type { QuarantineItem } from '@/types'

export function useQuarantine() {
  const { items, selectedItem, setItems, addItem, updateItem, removeItem, setSelectedItem } = useQuarantineContext()
  const [isRestoring, setIsRestoring] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState<string | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  const stats = {
    total: items.length,
    bySeverity: {
      critical: items.filter(i => i.severity === 'critical').length,
      high: items.filter(i => i.severity === 'high').length,
      medium: items.filter(i => i.severity === 'medium').length,
      low: items.filter(i => i.severity === 'low').length,
    },
    byType: items.reduce((acc, item) => {
      acc[item.threatType] = (acc[item.threatType] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    totalSize: items.reduce((sum, item) => sum + item.fileSize, 0),
    falsePositives: items.filter(i => i.isFalsePositive).length,
    restorable: items.filter(i => i.canRestore).length,
  }

  const handleRestore = useCallback(async (id: string) => {
    setIsRestoring(id)
    try {
      const response = await fetch('/api/quarantine/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (response.ok) {
        const item = items.find(i => i.id === id)
        if (item) {
          updateItem({ ...item, canRestore: false })
        }
      } else {
        throw new Error('Failed to restore')
      }
    } catch (error) {
      console.error('Restore failed:', error)
      throw error
    } finally {
      setIsRestoring(null)
    }
  }, [items, updateItem])

  const handleDelete = useCallback(async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this item? This action cannot be undone.')) {
      return
    }
    setIsDeleting(id)
    try {
      const response = await fetch(`/api/quarantine/${id}`, { method: 'DELETE' })
      if (response.ok) {
        removeItem(id)
      } else {
        throw new Error('Failed to delete')
      }
    } catch (error) {
      console.error('Delete failed:', error)
      throw error
    } finally {
      setIsDeleting(null)
    }
  }, [removeItem])

  const handleScan = useCallback(async (id: string) => {
    setIsScanning(id)
    try {
      const item = items.find(i => i.id === id)
      if (!item) return
      const response = await fetch('/api/quarantine/scan-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: item.filePath }),
      })
      if (response.ok) {
        const result = await response.json()
        updateItem({
          ...item,
          scanResults: [{
            engine: 'backend',
            detected: Boolean(result.threat),
            threatName: result.threat ? item.threatName : undefined,
            confidence: result.threat ? 1 : 0,
          }],
        })
      }
    } catch (error) {
      console.error('Scan failed:', error)
    } finally {
      setIsScanning(null)
    }
  }, [items, updateItem])

  const handleMarkFalsePositive = useCallback(async (id: string, isFalsePositive: boolean) => {
    const item = items.find(i => i.id === id)
    if (item) {
      updateItem({ ...item, isFalsePositive })
    }
  }, [items, updateItem])

  const handleBulkRestore = useCallback(async (ids: string[]) => {
    for (const id of ids) {
      await handleRestore(id)
    }
  }, [handleRestore])

  const handleBulkDelete = useCallback(async (ids: string[]) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${ids.length} items? This action cannot be undone.`)) {
      return
    }
    for (const id of ids) {
      setIsDeleting(id)
      try {
        await fetch(`/api/quarantine/${id}`, { method: 'DELETE' })
        removeItem(id)
      } catch (error) {
        console.error('Bulk delete failed:', error)
      } finally {
        setIsDeleting(null)
      }
    }
  }, [removeItem])

  const getItemsBySeverity = useCallback((severity: QuarantineItem['severity']) => {
    return items.filter(i => i.severity === severity)
  }, [items])

  const getItemsByType = useCallback((type: QuarantineItem['threatType']) => {
    return items.filter(i => i.threatType === type)
  }, [items])

  const getRecentItems = useCallback((hours = 24) => {
    const cutoff = Date.now() - hours * 60 * 60 * 1000
    return items.filter(i => i.quarantinedAt.getTime() > cutoff)
  }, [items])

  const searchItems = useCallback((query: string) => {
    const lowerQuery = query.toLowerCase()
    return items.filter(item =>
      item.fileName.toLowerCase().includes(lowerQuery) ||
      item.filePath.toLowerCase().includes(lowerQuery) ||
      item.threatName.toLowerCase().includes(lowerQuery) ||
      item.fileHash.toLowerCase().includes(lowerQuery)
    )
  }, [items])

  return {
    items,
    selectedItem,
    stats,
    isRestoring,
    isDeleting,
    isScanning,
    showDetails,
    setShowDetails,
    setSelectedItem,
    handleRestore,
    handleDelete,
    handleScan,
    handleMarkFalsePositive,
    handleBulkRestore,
    handleBulkDelete,
    getItemsBySeverity,
    getItemsByType,
    getRecentItems,
    searchItems,
  }
}