import { forwardRef, type HTMLAttributes, type ReactNode, useState, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, Filter, MoreHorizontal } from 'lucide-react'
import { Button } from './Button'
import { Tooltip } from './Tooltip'
import { useTranslation } from 'react-i18next'

export interface Column<T> {
  key: string
  header: string
  accessor: (row: T) => ReactNode
  sortable?: boolean
  filterable?: boolean
  width?: string
  align?: 'left' | 'center' | 'right'
  className?: string
}

interface TableProps<T> {
  data: T[]
  columns: Column<T>[]
  keyAccessor: (row: T) => string
  onRowClick?: (row: T) => void
  selectedRows?: Set<string>
  onSelectionChange?: (selected: Set<string>) => void
  sortable?: boolean
  filterable?: boolean
  pagination?: boolean
  pageSize?: number
  loading?: boolean
  emptyMessage?: string
  className?: string
  rowClassName?: (row: T) => string
  stickyHeader?: boolean
  sortConfig?: { key: string; direction: 'asc' | 'desc' } | null
  onSort?: (key: string) => void
}

export function Table<T extends object>({
  data,
  columns,
  keyAccessor,
  onRowClick,
  selectedRows = new Set(),
  onSelectionChange,
  sortable = true,
  filterable = true,
  pagination = false,
  pageSize = 25,
  loading = false,
  emptyMessage,
  className,
  rowClassName,
  stickyHeader = true,
  sortConfig: externalSortConfig,
  onSort: externalOnSort,
}: TableProps<T>) {
  const { t } = useTranslation()
  const [internalSortConfig, setInternalSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [currentPage, setCurrentPage] = useState(1)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const sortConfig = externalSortConfig ?? internalSortConfig
  const setSortConfig = externalOnSort ?? setInternalSortConfig

  const sortedAndFilteredData = useMemo(() => {
    let result = [...data]

    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        const column = columns.find(c => c.key === key)
        if (column?.filterable) {
          result = result.filter(row => 
            String(column.accessor(row)).toLowerCase().includes(value.toLowerCase())
          )
        }
      }
    })

    if (sortConfig) {
      result.sort((a, b) => {
        const column = columns.find(c => c.key === sortConfig.key)
        if (!column) return 0
        const aVal = column.accessor(a)
        const bVal = column.accessor(b)
        const aStr = String(aVal).toLowerCase()
        const bStr = String(bVal).toLowerCase()
        if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1
        if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    return result
  }, [data, columns, sortConfig, filters])

  const paginatedData = useMemo(() => {
    if (!pagination) return sortedAndFilteredData
    const start = (currentPage - 1) * pageSize
    return sortedAndFilteredData.slice(start, start + pageSize)
  }, [sortedAndFilteredData, pagination, pageSize, currentPage])

  const totalPages = Math.ceil(sortedAndFilteredData.length / pageSize)

  const handleSort = (key: string) => {
    const column = columns.find(c => c.key === key)
    if (!column?.sortable) return
    if (externalOnSort) {
      externalOnSort(key)
    } else {
      setInternalSortConfig(prev => ({
        key,
        direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
      }))
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setCurrentPage(1)
  }

  const handleSelectAll = () => {
    if (selectedRows.size === paginatedData.length) {
      onSelectionChange?.(new Set())
    } else {
      onSelectionChange?.(new Set(paginatedData.map(keyAccessor)))
    }
  }

  const handleSelectRow = (row: T) => {
    const key = keyAccessor(row)
    const newSelected = new Set(selectedRows)
    if (newSelected.has(key)) {
      newSelected.delete(key)
    } else {
      newSelected.add(key)
    }
    onSelectionChange?.(newSelected)
  }

  if (loading) {
    return (
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col.key} className={clsx(col.align && `text-${col.align}`, col.className)} style={{ width: col.width }}>
                  <div className="loading-skeleton h-4 w-3/4" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                {columns.map(col => (
                  <td key={col.key} className={clsx(col.align && `text-${col.align}`, col.className)}>
                    <div className="loading-skeleton h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className={clsx('table-container', className)}>
      <div className="overflow-x-auto">
        <table className="table" role="grid">
          <thead className={clsx(stickyHeader && 'sticky top-0 z-10 bg-background-card')}>
            <tr>
              {onSelectionChange && (
                <th className="w-12 px-4">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500 focus:ring-shield-blue-500"
                    checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                    onChange={handleSelectAll}
                    aria-label={t('components.table.selectAllRows')}
                  />
                </th>
              )}
              {columns.map(column => (
                <motion.th
                  key={column.key}
                  className={clsx(
                    'relative',
                    column.align && `text-${column.align}`,
                    column.className,
                    column.sortable && 'cursor-pointer select-none hover:bg-white/5',
                    column.filterable && 'pr-10'
                  )}
                  style={{ width: column.width }}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.02 * columns.indexOf(column) }}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="flex items-center gap-2">
                    <span>{column.header}</span>
                    {column.sortable && sortConfig?.key === column.key && (
                      <Tooltip title="Cliquer pour trier" description={sortConfig.direction === 'asc' ? 'Tri croissant actif. Cliquez pour inverser.' : 'Tri décroissant actif. Cliquez pour inverser.'}>
                        <motion.span
                          initial={{ rotate: sortConfig.direction === 'asc' ? -90 : 90 }}
                          animate={{ rotate: 0 }}
                        >
                          {sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4 text-shield-blue-400" /> : <ChevronDown className="w-4 h-4 text-shield-blue-400" />}
                        </motion.span>
                      </Tooltip>
                    )}
                    {column.sortable && !sortConfig?.key && (
                      <Tooltip title="Cliquer pour trier" description="Trie les lignes par cette colonne.">
                        <ChevronsUpDown className="w-4 h-4 text-gray-500" />
                      </Tooltip>
                    )}
                  </div>
                  {column.filterable && (
                    <input
                      type="text"
                      placeholder={t('components.table.filterPlaceholder')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-20 px-2 py-1 text-xs bg-background-card border border-border-light rounded focus:border-shield-blue-500 focus:outline-none focus:ring-1 focus:ring-shield-blue-500"
                      value={filters[column.key] || ''}
                      onChange={(e) => handleFilterChange(column.key, e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </motion.th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (onSelectionChange ? 1 : 0)} className="px-4 py-12 text-center text-gray-500">
                  {emptyMessage || t('components.table.emptyMessage')}
                </td>
              </tr>
            ) : (
              <AnimatePresence mode="popLayout">
                {paginatedData.map((row, index) => (
                  <motion.tr
                    key={keyAccessor(row)}
                    className={clsx(
                      rowClassName?.(row),
                      selectedRows.has(keyAccessor(row)) && 'bg-shield-blue-500/10'
                    )}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: 0.02 * index }}
                    onClick={() => onRowClick?.(row)}
                    style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                  >
                    {onSelectionChange && (
                      <td className="px-4">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-border-light bg-background-card text-shield-blue-500 focus:ring-shield-blue-500"
                          checked={selectedRows.has(keyAccessor(row))}
                          onChange={() => handleSelectRow(row)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={t('components.table.selectRow')}
                        />
                      </td>
                    )}
                    {columns.map(column => (
                      <td
                        key={column.key}
                        className={clsx(
                          column.align && `text-${column.align}`,
                          column.className
                        )}
                      >
                        {column.accessor(row)}
                      </td>
                    ))}
                  </motion.tr>
                ))}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t border-border-dark/50">
          <div className="text-sm text-gray-400">
            {t('components.table.showingInfo', { start: ((currentPage - 1) * pageSize) + 1, end: Math.min(currentPage * pageSize, sortedAndFilteredData.length), total: sortedAndFilteredData.length })}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              aria-label={t('components.table.previousPage')}
            >
              <ChevronUp className="w-5 h-5 rotate-90" />
            </Button>
            <span className="text-sm text-gray-300 w-20 text-center">
              {t('components.table.pageInfo', { current: currentPage, total: totalPages })}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              aria-label={t('components.table.nextPage')}
            >
              <ChevronUp className="w-5 h-5 -rotate-90" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export interface VirtualizedTableProps<T> extends Omit<TableProps<T>, 'pagination'> {
  itemHeight?: number
  overscan?: number
}

export function VirtualizedTable<T extends object>({
  data,
  columns,
  keyAccessor,
  onRowClick,
  selectedRows = new Set(),
  onSelectionChange,
  sortable = true,
  filterable = true,
  loading = false,
  emptyMessage,
  className,
  rowClassName,
  itemHeight = 48,
  overscan = 5,
}: VirtualizedTableProps<T>) {
  const { t } = useTranslation()
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerHeight, setContainerHeight] = useState(400)

  useEffect(() => {
    const resizeObserver = new ResizeObserver(entries => {
      setContainerHeight(entries[0].contentRect.height)
    })
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }
    return () => resizeObserver.disconnect()
  }, [])

  const sortedAndFilteredData = useMemo(() => {
    let result = [...data]
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        const column = columns.find(c => c.key === key)
        if (column?.filterable) {
          result = result.filter(row => String(column.accessor(row)).toLowerCase().includes(value.toLowerCase()))
        }
      }
    })
    if (sortConfig) {
      result.sort((a, b) => {
        const column = columns.find(c => c.key === sortConfig.key)
        if (!column) return 0
        const aVal = String(column.accessor(a)).toLowerCase()
        const bVal = String(column.accessor(b)).toLowerCase()
        return sortConfig.direction === 'asc' ? (aVal < bVal ? -1 : 1) : (aVal > bVal ? -1 : 1)
      })
    }
    return result
  }, [data, columns, sortConfig, filters])

  const visibleRange = useMemo(() => {
    const scrollTop = containerRef.current?.scrollTop || 0
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
    const end = Math.min(sortedAndFilteredData.length, start + Math.ceil(containerHeight / itemHeight) + overscan * 2)
    return { start, end }
  }, [sortedAndFilteredData.length, itemHeight, overscan, containerHeight])

  const handleScroll = () => {
    // Force re-render to update visible range
  }

  if (loading) {
    return <div className="table-container h-[400px]">{t('components.table.emptyMessage')}</div>
  }

  return (
    <div ref={containerRef} className={clsx('table-container overflow-y-auto', className)} style={{ height: containerHeight }} onScroll={handleScroll}>
      <div style={{ height: sortedAndFilteredData.length * itemHeight, position: 'relative' }}>
        <table className="table" role="grid">
          <thead className="sticky top-0 z-10 bg-background-card">
            <tr>
              {onSelectionChange && <th className="w-12 px-4"><input type="checkbox" className="w-4 h-4" /></th>}
              {columns.map(column => (
                <th
                  key={column.key}
                  className={clsx('relative', column.align && `text-${column.align}`, column.className, column.sortable && 'cursor-pointer', column.filterable && 'pr-10')}
                  style={{ width: column.width }}
                  onClick={() => column.sortable && setSortConfig(prev => ({ key: column.key, direction: prev?.key === column.key && prev.direction === 'asc' ? 'desc' : 'asc' }))}
                >
                  <div className="flex items-center gap-2">
                    <span>{column.header}</span>
                    {column.sortable && sortConfig?.key === column.key && (sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4 text-shield-blue-400" /> : <ChevronDown className="w-4 h-4 text-shield-blue-400" />)}
                    {column.sortable && !sortConfig?.key && <ChevronsUpDown className="w-4 h-4 text-gray-500" />}
                  </div>
                  {column.filterable && (
                    <input type="text" placeholder={t('components.table.filterPlaceholder')} className="absolute right-2 top-1/2 -translate-y-1/2 w-20 px-2 py-1 text-xs bg-background-card border border-border-light rounded" value={filters[column.key] || ''} onChange={e => setFilters(prev => ({ ...prev, [column.key]: e.target.value }))} onClick={e => e.stopPropagation()} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedAndFilteredData.length === 0 ? (
              <tr style={{ height: containerHeight }}>
                <td colSpan={columns.length + (onSelectionChange ? 1 : 0)} className="px-4 py-12 text-center text-gray-500">{emptyMessage || t('components.table.emptyMessage')}</td>
              </tr>
            ) : (
              sortedAndFilteredData.slice(visibleRange.start, visibleRange.end).map((row, index) => (
                <tr
                  key={keyAccessor(row)}
                  className={clsx(rowClassName?.(row), selectedRows.has(keyAccessor(row)) && 'bg-shield-blue-500/10')}
                  style={{ position: 'absolute', top: (visibleRange.start + index) * itemHeight, left: 0, right: 0, height: itemHeight }}
                  onClick={() => onRowClick?.(row)}
                >
                  {onSelectionChange && <td className="px-4"><input type="checkbox" className="w-4 h-4" checked={selectedRows.has(keyAccessor(row))} onChange={() => { const newS = new Set(selectedRows); newS.has(keyAccessor(row)) ? newS.delete(keyAccessor(row)) : newS.add(keyAccessor(row)); onSelectionChange?.(newS) }} onClick={e => e.stopPropagation()} /></td>}
                  {columns.map(column => (
                    <td key={column.key} className={clsx(column.align && `text-${column.align}`, column.className)}>{column.accessor(row)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}