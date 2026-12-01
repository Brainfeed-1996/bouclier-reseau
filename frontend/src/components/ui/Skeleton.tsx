import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function Skeleton({ className, variant = 'text', width, height, count = 1, ...props }: {
  className?: string
  variant?: 'text' | 'circular' | 'rectangular' | 'card' | 'stat'
  width?: string | number
  height?: string | number
  count?: number
} & React.HTMLAttributes<HTMLDivElement>) {
  const baseStyles = 'bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 bg-[length:200%_100%] animate-shimmer rounded'

  const variants = {
    text: 'h-4',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
    card: 'rounded-xl',
    stat: 'rounded-xl',
  }

  const sizes = {
    text: { height: '1rem' },
    circular: { width: '3rem', height: '3rem' },
    rectangular: { height: '1.5rem' },
    card: { height: '12rem' },
    stat: { height: '8rem' },
  }

  const skeletons = Array.from({ length: count }, (_, i) => (
    <motion.div
      key={i}
      className={twMerge(baseStyles, variants[variant], className)}
      style={{ width: width ?? (sizes[variant] as { width?: string | number }).width, height: height ?? sizes[variant].height } as any}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: i * 0.1 }}
      {...(props as any)}
    />
  ))

  return <div className="space-y-3">{skeletons}</div>
}

export function StatCardSkeleton() {
  return (
    <div className="glass-card animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="40%" className="mt-2" />
        </div>
        <Skeleton variant="circular" />
      </div>
      <Skeleton variant="text" width="80%" className="mt-6" />
      <div className="flex items-center gap-4 mt-4">
        <Skeleton variant="text" width="50%" height="1.5rem" />
        <Skeleton variant="text" width="50%" height="1.5rem" />
      </div>
    </div>
  )
}

export function ConnectionRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 glass rounded-xl animate-fade-in">
      <Skeleton variant="circular" width="2.5rem" height="2.5rem" />
      <div className="flex-1 space-y-2">
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="60%" />
      </div>
      <Skeleton variant="text" width="5rem" />
      <Skeleton variant="text" width="5rem" />
      <Skeleton variant="text" width="6rem" />
    </div>
  )
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} className="px-4 py-3">
                <Skeleton variant="text" width="80%" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }, (_, colIndex) => (
                <td key={colIndex} className="px-4 py-3">
                  <Skeleton variant="text" width="80%" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <div className="chart-container" style={{ height }}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <Skeleton variant="text" width="40%" />
          <Skeleton variant="text" width="60%" className="mt-1" />
        </div>
        <Skeleton variant="text" width="20%" />
      </div>
      <div className="h-[calc(100%-80px)]">
        <Skeleton variant="rectangular" height="100%" />
      </div>
    </div>
  )
}

export function CardSkeleton({ showHeader = true, showFooter = false }: { showHeader?: boolean; showFooter?: boolean }) {
  return (
    <div className="glass-card animate-fade-in">
      {showHeader && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="60%" className="mt-1" />
          </div>
          <Skeleton variant="text" width="20%" />
        </div>
      )}
      <div className="space-y-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} variant="rectangular" height="1.5rem" width={`${70 + i * 10}%`} />
        ))}
      </div>
      {showFooter && (
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border-dark/50">
          <Skeleton variant="text" width="20%" height="2.5rem" />
          <Skeleton variant="text" width="20%" height="2.5rem" />
        </div>
      )}
    </div>
  )
}

export function ListSkeleton({ items = 5, showAvatar = true, showAction = false }: { items?: number; showAvatar?: boolean; showAction?: boolean }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: items }, (_, i) => (
        <motion.div
          key={i}
          className="flex items-center gap-4 p-4 glass rounded-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          {showAvatar && <Skeleton variant="circular" width="2.5rem" height="2.5rem" />}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width={`${60 + Math.random() * 30}%`} />
            <Skeleton variant="text" width={`${40 + Math.random() * 40}%`} />
          </div>
          {showAction && <Skeleton variant="text" width="20%" height="2.5rem" />}
        </motion.div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, i) => <StatCardSkeleton key={i} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartSkeleton height={350} />
        <ChartSkeleton height={350} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <TableSkeleton rows={5} columns={6} />
    </div>
  )
}