import { motion } from 'framer-motion'
import { Skeleton, StatCardSkeleton, ChartSkeleton, ListSkeleton, TableSkeleton } from './Skeleton'

export interface PageLoaderProps {
  /** Optional title shown above the skeleton (e.g. page name). */
  title?: string
  /** Optional subtitle shown under the title. */
  subtitle?: string
  /** Layout variant to approximate the final page shape. */
  variant?: 'dashboard' | 'table' | 'charts' | 'list' | 'form'
  className?: string
}

/**
 * Full-page skeleton loader used by pages while their data is loading.
 * Composes the shared skeleton primitives into a layout that roughly matches
 * the destination page to minimise layout shift.
 */
export function PageLoader({ title, subtitle, variant = 'dashboard', className = '' }: PageLoaderProps) {
  return (
    <div className={`space-y-6 ${className}`} role="status" aria-live="polite" aria-busy="true">
      {(title || subtitle) && (
        <div className="flex flex-col gap-2">
          {title && <Skeleton variant="text" width="40%" height="1.75rem" className="rounded-lg" />}
          {subtitle && <Skeleton variant="text" width="60%" />}
        </div>
      )}

      {variant === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8"><ChartSkeleton height={320} /></div>
            <div className="lg:col-span-4"><ChartSkeleton height={320} /></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6"><ChartSkeleton height={340} /></div>
            <div className="lg:col-span-6"><ListSkeleton items={5} /></div>
          </div>
        </>
      )}

      {variant === 'table' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
          <TableSkeleton rows={6} columns={7} />
        </>
      )}

      {variant === 'charts' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartSkeleton height={340} />
            <ChartSkeleton height={340} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartSkeleton height={300} />
            <ChartSkeleton height={300} />
          </div>
        </>
      )}

      {variant === 'list' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2"><ListSkeleton items={6} /></div>
          <div><ListSkeleton items={4} showAvatar={false} /></div>
        </div>
      )}

      {variant === 'form' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton variant="rectangular" height="12rem" className="rounded-2xl" />
            <Skeleton variant="rectangular" height="12rem" className="rounded-2xl" />
          </div>
          <div className="space-y-4">
            <Skeleton variant="rectangular" height="8rem" className="rounded-2xl" />
            <Skeleton variant="rectangular" height="8rem" className="rounded-2xl" />
          </div>
        </div>
      )}

      <span className="sr-only">Loading…</span>
    </div>
  )
}

/** Small inline loading indicator for panels/sections. */
export function InlineLoader({ label }: { label?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center justify-center gap-3 py-10 text-gray-500 text-sm"
      role="status"
      aria-live="polite"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-shield-blue-500/30 border-t-shield-blue-400" />
      {label && <span>{label}</span>}
    </motion.div>
  )
}