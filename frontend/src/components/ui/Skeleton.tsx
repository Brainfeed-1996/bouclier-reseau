import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function Skeleton({ className, variant = 'text', width, height, count = 1, ...props }: {
  className?: string
  variant?: 'text' | 'circular' | 'rectangular' | 'card' | 'stat' | 'badge' | 'avatar' | 'button'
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
    badge: 'rounded-full px-2 py-0.5',
    avatar: 'rounded-full',
    button: 'rounded-lg h-10',
  }

  const sizes = {
    text: { height: '1rem' },
    circular: { width: '3rem', height: '3rem' },
    rectangular: { height: '1.5rem' },
    card: { height: '12rem' },
    stat: { height: '8rem' },
    badge: { height: '1.25rem', width: '5rem' },
    avatar: { width: '2.5rem', height: '2.5rem' },
    button: { width: '8rem', height: '2.5rem' },
  }

  const skeletons = Array.from({ length: count }, (_, i) => (
    <motion.div
      key={i}
      className={twMerge(baseStyles, variants[variant], className)}
      style={{ width: width ?? (sizes[variant] as { width?: string | number }).width, height: height ?? sizes[variant].height } as any}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: i * 0.08, duration: 0.3 }}
      {...(props as any)}
    />
  ))

  return <div className="space-y-3">{skeletons}</div>
}

export function StatCardSkeleton() {
  return (
    <motion.div
      className="glass-card animate-fade-in"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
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
    </motion.div>
  )
}

export function ConnectionRowSkeleton() {
  return (
    <motion.div
      className="flex items-center gap-4 p-4 glass rounded-xl"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Skeleton variant="avatar" />
      <div className="flex-1 space-y-2">
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="60%" />
      </div>
      <Skeleton variant="badge" />
      <Skeleton variant="badge" />
      <Skeleton variant="text" width="6rem" />
    </motion.div>
  )
}

export function TableSkeleton({ rows = 5, columns = 4, showHeader = true }: { rows?: number; columns?: number; showHeader?: boolean }) {
  return (
    <motion.div
      className="table-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <table className="table">
        {showHeader && (
          <thead>
            <tr>
              {Array.from({ length: columns }, (_, i) => (
                <th key={i} className="px-4 py-3">
                  <Skeleton variant="text" width="80%" />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <motion.tr
              key={rowIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: rowIndex * 0.05 }}
            >
              {Array.from({ length: columns }, (_, colIndex) => (
                <td key={colIndex} className="px-4 py-3">
                  {colIndex === 0 ? (
                    <div className="flex items-center gap-3">
                      <Skeleton variant="avatar" width="2rem" height="2rem" />
                      <div className="space-y-1">
                        <Skeleton variant="text" width="30%" />
                        <Skeleton variant="text" width="50%" />
                      </div>
                    </div>
                  ) : colIndex === columns - 1 ? (
                    <div className="flex items-center gap-2">
                      <Skeleton variant="badge" />
                      <Skeleton variant="button" width="2rem" height="2rem" />
                    </div>
                  ) : (
                    <Skeleton variant="text" width="80%" />
                  )}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </motion.div>
  )
}

export function ChartSkeleton({ height = 300, showGrid = true }: { height?: number; showGrid?: boolean }) {
  return (
    <motion.div
      className="chart-container glass-card p-6"
      style={{ height }}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <Skeleton variant="text" width="40%" />
          <Skeleton variant="text" width="60%" className="mt-1" />
        </div>
        <Skeleton variant="badge" />
      </div>
      <div className="h-[calc(100%-100px)] relative">
        {showGrid && (
          <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        )}
        <motion.div
          className="absolute inset-0 bg-gradient-to-t from-shield-blue-500/20 via-transparent to-transparent rounded-lg"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
          style={{ transformOrigin: 'bottom' }}
        />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-shield-blue-500/10 to-transparent rounded-b-lg" />
      </div>
    </motion.div>
  )
}

export function CardSkeleton({ showHeader = true, showFooter = false, lines = 3 }: { showHeader?: boolean; showFooter?: boolean; lines?: number }) {
  return (
    <motion.div
      className="glass-card animate-fade-in"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {showHeader && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="60%" className="mt-1" />
          </div>
          <Skeleton variant="badge" />
        </div>
      )}
      <div className="space-y-4">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} variant="rectangular" height="1.5rem" width={`${70 + i * 10}%`} />
        ))}
      </div>
      {showFooter && (
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border-dark/50">
          <Skeleton variant="button" width="6rem" />
          <Skeleton variant="button" width="6rem" />
        </div>
      )}
    </motion.div>
  )
}

export function ListSkeleton({ items = 5, showAvatar = true, showAction = false }: { items?: number; showAvatar?: boolean; showAction?: boolean }) {
  return (
    <motion.div
      className="space-y-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {Array.from({ length: items }, (_, i) => (
        <motion.div
          key={i}
          className="flex items-center gap-4 p-4 glass rounded-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.3 }}
        >
          {showAvatar && <Skeleton variant="avatar" />}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width={`${60 + Math.random() * 30}%`} />
            <Skeleton variant="text" width={`${40 + Math.random() * 40}%`} />
          </div>
          {showAction && <Skeleton variant="button" width="6rem" />}
        </motion.div>
      ))}
    </motion.div>
  )
}

export function DashboardSkeleton() {
  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <StatCardSkeleton key={i} />
        ))}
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
      <TableSkeleton rows={5} columns={7} />
    </motion.div>
  )
}

export function NetworkTableSkeleton() {
  return (
    <TableSkeleton rows={8} columns={9} />
  )
}

export function FirewallTableSkeleton() {
  return (
    <TableSkeleton rows={6} columns={10} />
  )
}

export function QuarantineTableSkeleton() {
  return (
    <TableSkeleton rows={5} columns={8} />
  )
}

export function AlertsListSkeleton() {
  return (
    <ListSkeleton items={6} showAvatar={false} showAction={true} />
  )
}

export function ReportsSkeleton() {
  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <CardSkeleton showHeader showFooter lines={4} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartSkeleton height={300} />
        <ChartSkeleton height={300} />
      </div>
      <TableSkeleton rows={4} columns={6} />
    </motion.div>
  )
}

export function SettingsSkeleton() {
  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <CardSkeleton showHeader lines={5} />
        <CardSkeleton showHeader lines={5} />
        <CardSkeleton showHeader lines={5} />
      </div>
      <CardSkeleton showHeader showFooter lines={4} />
    </motion.div>
  )
}