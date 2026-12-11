import { useState, useCallback } from 'react'
import { useToast } from './useToast'
import { useTranslation } from './useTranslation'
import { post, get } from '@/utils/api'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  AutoBlockThreatsRequest,
  AutoBlockThreatsResponse,
  BlockedIPBackend,
  ReportGenerateRequest,
  ReportGenerateResponse,
  GeneratedReport,
  ReportSnapshot,
  SettingsExportResponse,
  SettingsImportRequest,
  SettingsImportResponse,
} from '@/types'

export function useFirewallAdvanced() {
  const { success, error: toastError } = useToast()
  const { t } = useTranslation()
  const [autoBlocking, setAutoBlocking] = useState(false)
  const [blockList, setBlockList] = useState<BlockedIPBackend[]>([])

  const autoBlockThreats = useCallback(async (request?: Partial<AutoBlockThreatsRequest>): Promise<AutoBlockThreatsResponse | null> => {
    setAutoBlocking(true)
    try {
      const response = await post<AutoBlockThreatsResponse>(API_ENDPOINTS.firewallAutoBlockThreats, request)
      success(t('firewall.toasts.autoBlocked', { count: response.blocked_count }))
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      toastError(message || t('firewall.toasts.autoBlockFailed'))
      return null
    } finally {
      setAutoBlocking(false)
    }
  }, [success, toastError, t])

  const fetchBlockList = useCallback(async () => {
    try {
      const response = await get<{ items: BlockedIPBackend[] }>(API_ENDPOINTS.firewallBlockList)
      setBlockList(response.items)
    } catch (err) {
      console.error('Failed to fetch block list:', err)
    }
  }, [])

  return {
    autoBlockThreats,
    fetchBlockList,
    autoBlocking,
    blockList,
  }
}

export function useReports() {
  const { success, error: toastError, info } = useToast()
  const { t } = useTranslation()
  const [generating, setGenerating] = useState(false)
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([])

  const generateReport = useCallback(async (request: ReportGenerateRequest): Promise<ReportGenerateResponse | null> => {
    setGenerating(true)
    try {
      const response = await post<ReportGenerateResponse>(API_ENDPOINTS.reportsGenerate, request)
      setGeneratedReports((prev) => [response.report, ...prev])
      success(t('reports.toasts.generated', { title: request.config.title }))
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      toastError(message || t('reports.toasts.generateFailed'))
      return null
    } finally {
      setGenerating(false)
    }
  }, [success, toastError, t])

  const exportReport = useCallback(async (reportId: string, format: 'pdf' | 'html' | 'json' | 'csv'): Promise<ReportSnapshot | Blob | null> => {
    try {
      const response = await fetch(`/api${API_ENDPOINTS.reportsExport}?report_id=${reportId}&format=${format}`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      if (format === 'json') {
        return await response.json() as ReportSnapshot
      }
      if (format === 'html') {
        const text = await response.text()
        const blob = new Blob([text], { type: 'text/html' })
        return blob
      }
      if (format === 'csv') {
        const blob = await response.blob()
        return blob
      }
      if (format === 'pdf') {
        const text = await response.text()
        const blob = new Blob([text], { type: 'text/html' })
        return blob
      }
      return null
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      toastError(message || t('reports.toasts.exportFailed'))
      return null
    }
  }, [toastError, t])

  const downloadReport = useCallback(async (reportId: string, format: 'pdf' | 'html' | 'json' | 'csv', filename?: string) => {
    const result = await exportReport(reportId, format)
    if (result instanceof Blob) {
      const url = URL.createObjectURL(result)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || `report_${reportId}.${format === 'pdf' ? 'html' : format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      info(t('reports.toasts.downloaded', { format: format.toUpperCase() }))
    } else if (result) {
      // JSON response - download as file
      const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || `report_${reportId}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      info(t('reports.toasts.downloaded', { format: 'JSON' }))
    }
  }, [exportReport, info, t])

  return {
    generateReport,
    exportReport,
    downloadReport,
    generating,
    generatedReports,
    setGeneratedReports,
  }
}

export function useSettingsAdvanced() {
  const { success, error: toastError, info } = useToast()
  const { t } = useTranslation()
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)

  const exportSettings = useCallback(async (): Promise<SettingsExportResponse | null> => {
    setExporting(true)
    try {
      const response = await get<SettingsExportResponse>(API_ENDPOINTS.settingsExport)
      // Auto-download
      const blob = new Blob([JSON.stringify(response.config, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `bouclier-reseau-config-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      success(t('settings.toasts.exported'))
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      toastError(message || t('settings.toasts.exportFailed'))
      return null
    } finally {
      setExporting(false)
    }
  }, [success, toastError, t])

  const importSettings = useCallback(async (file: File, merge = true): Promise<SettingsImportResponse | null> => {
    setImporting(true)
    try {
      const text = await file.text()
      const config = JSON.parse(text)
      const request: SettingsImportRequest = { config, merge }
      const response = await post<SettingsImportResponse>(API_ENDPOINTS.settingsImport, request)
      success(t('settings.toasts.imported', { count: response.applied.length }))
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      toastError(message || t('settings.toasts.importFailed'))
      return null
    } finally {
      setImporting(false)
    }
  }, [success, toastError, t])

  return {
    exportSettings,
    importSettings,
    exporting,
    importing,
  }
}
