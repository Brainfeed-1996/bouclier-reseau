import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ComposedChart,
  Scatter,
  RadarChart,
  Radar,
  PolarAngleAxis,
  PolarRadiusAxis,
  ReferenceLine,
  ReferenceArea,
  ReferenceDot,
  LabelList,
  Brush,
} from 'recharts'
import { Activity, TrendingUp, TrendingDown, Minimize2, Maximize2, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ChartContainerProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  subtitle?: string
  action?: ReactNode
  loading?: boolean
  error?: string
  height?: number
  className?: string
  emptyMessage?: string
  hasData?: boolean
}

export const ChartContainer = forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ className, title, subtitle, action, loading, error, height = 300, children, emptyMessage, hasData = true, ...props }, ref) => {
    const { t } = useTranslation()
    return (
      <motion.div
        ref={ref}
        className={twMerge('chart-container', className)}
        style={{ minHeight: height } as any}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        {...(props as any)}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            {title && (
              <motion.h3
                className="text-lg font-semibold text-white"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {title}
              </motion.h3>
            )}
            {subtitle && (
              <motion.p
                className="text-sm text-gray-400 mt-1"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                {subtitle}
              </motion.p>
            )}
          </div>
          {action && (
            <motion.div
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {action}
            </motion.div>
          )}
        </div>
        {loading && (
          <div className="flex items-center justify-center h-[calc(100%-80px)]">
            <div className="flex flex-col items-center gap-4 text-gray-500">
              <Activity className="w-8 h-8 animate-spin text-shield-blue-400" />
              <span>{t('components.charts.loading')}</span>
            </div>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-center h-[calc(100%-80px)] text-shield-red-400">
            <p>{error}</p>
          </div>
        )}
        {!loading && !error && !hasData && (
          <div className="flex items-center justify-center h-[calc(100%-80px)] text-gray-500">
            <div className="text-center">
              <Activity className="w-10 h-10 mx-auto mb-3 text-gray-600" />
              <p className="text-sm">{emptyMessage || t('components.charts.noData')}</p>
            </div>
          </div>
        )}
        {!loading && !error && hasData && children}
      </motion.div>
    )
  }
)

ChartContainer.displayName = 'ChartContainer'

function formatValue(value: number): string {
  const num = Number(value)
  if (Number.isNaN(num) || !Number.isFinite(num)) return '0'
  if (num >= 1e9) return `${(num / 1e9).toFixed(1)}B`
  if (num >= 1e6) return `${(num / 1e6).toFixed(1)}M`
  if (num >= 1e3) return `${(num / 1e3).toFixed(1)}K`
  return num.toFixed(num < 1 ? 2 : 0)
}

function formatTime(value: string | number): string {
  const date = new Date(value)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }
  )
}

interface EmptyStateProps {
  height: number
  message?: string
}

function EmptyState({ height, message }: EmptyStateProps) {
  const { t } = useTranslation()
  return (
    <div style={{ height }} className="flex items-center justify-center">
      <div className="text-center text-gray-500">
        <Activity className="w-10 h-10 mx-auto mb-3 text-gray-600 animate-pulse" />
        <p className="text-sm">{message || t('components.charts.noData')}</p>
      </div>
    </div>
  )
}

interface LineChartProps {
  data: Record<string, unknown>[]
  xKey: string
  lines: { key: string; label: string; color: string; strokeWidth?: number; dot?: boolean }[]
  height?: number
  showGrid?: boolean
  showDots?: boolean
  animated?: boolean
  onClick?: (payload: unknown) => void
}

export function LineChartComponent({
  data,
  xKey,
  lines,
  height = 300,
  showGrid = true,
  showDots = false,
  animated = true,
  onClick,
}: LineChartProps) {
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce

  if (!data || data.length === 0) {
    return <EmptyState height={height} />
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />}
        <XAxis
          dataKey={xKey}
          stroke="#64748b"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          stroke="#64748b"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={50}
          tickFormatter={formatValue}
        />
        <RechartsTooltip content={<CustomTooltip />} labelFormatter={formatTime} />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" iconType="line" />
        {lines.map((line) => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            name={line.label}
            stroke={line.color}
            strokeWidth={line.strokeWidth || 2}
            dot={showDots || line.dot}
            activeDot={{ r: 6, strokeWidth: 2 }}
            isAnimationActive={shouldAnimate}
            animationEasing="ease-out"
            onClick={onClick}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

interface AreaChartProps {
  data: Record<string, unknown>[]
  xKey: string
  areas: { key: string; label: string; color: string; opacity?: number }[]
  height?: number
  stacked?: boolean
  animated?: boolean
}

export function AreaChartComponent({
  data,
  xKey,
  areas,
  height = 300,
  stacked = false,
  animated = true,
}: AreaChartProps) {
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce

  if (!data || data.length === 0) {
    return <EmptyState height={height} />
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey={xKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={50} tickFormatter={formatValue} />
        <RechartsTooltip content={<CustomTooltip />} labelFormatter={formatTime} />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" />
        {areas.map((area) => (
          <Area
            key={area.key}
            type="monotone"
            dataKey={area.key}
            name={area.label}
            stackId={stacked ? 'stack' : undefined}
            stroke={area.color}
            fill={area.color}
            fillOpacity={area.opacity || 0.3}
            isAnimationActive={shouldAnimate}
            animationEasing="ease-out"
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

interface BarChartProps {
  data: Record<string, unknown>[]
  xKey: string
  bars: { key: string; label: string; color: string }[]
  height?: number
  horizontal?: boolean
  stacked?: boolean
  animated?: boolean
}

export function BarChartComponent({
  data,
  xKey,
  bars,
  height = 300,
  horizontal = false,
  stacked = false,
  animated = true,
}: BarChartProps) {
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce

  if (!data || data.length === 0) {
    return <EmptyState height={height} />
  }

  if (horizontal) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
          <YAxis type="category" dataKey={xKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={100} />
          <XAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={formatValue} />
          <RechartsTooltip content={<CustomTooltip />} />
          <Legend layout="horizontal" align="center" verticalAlign="bottom" />
          {bars.map((bar) => (
            <Bar
              key={bar.key}
              dataKey={bar.key}
              name={bar.label}
              stackId={stacked ? 'stack' : undefined}
              fill={bar.color}
              radius={[4, 4, 0, 0]}
              isAnimationActive={shouldAnimate}
              animationEasing="ease-out"
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey={xKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={50} tickFormatter={formatValue} />
        <RechartsTooltip content={<CustomTooltip />} />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" />
        {bars.map((bar) => (
          <Bar
            key={bar.key}
            dataKey={bar.key}
            name={bar.label}
            stackId={stacked ? 'stack' : undefined}
            fill={bar.color}
            radius={[4, 4, 0, 0]}
            isAnimationActive={shouldAnimate}
            animationEasing="ease-out"
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

const defaultColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

interface PieChartProps {
  data: { name: string; value: number; color?: string }[]
  height?: number
  innerRadius?: number
  outerRadius?: number
  animated?: boolean
  showLabels?: boolean
  showLegend?: boolean
}

export function PieChartComponent({
  data,
  height = 300,
  innerRadius = 60,
  outerRadius = 100,
  animated = true,
  showLabels = true,
  showLegend = true,
}: PieChartProps) {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce

  if (!data || data.length === 0) {
    return <EmptyState height={height} />
  }

  const totalValue = data.reduce((sum, d) => sum + (d.value || 0), 0)
  const hasData = totalValue > 0

  if (!hasData) {
    return <EmptyState height={height} message={t('components.charts.noValue')} />
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={data.length === 1 ? 0 : 2}
          dataKey="value"
          nameKey="name"
          label={showLabels
            ? ({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(1)}%`
            : false}
          labelLine={showLabels && data.length > 1}
          isAnimationActive={shouldAnimate}
          animationEasing="ease-out"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color || defaultColors[index % defaultColors.length]} />
          ))}
        </Pie>
        <RechartsTooltip content={<CustomTooltip />} />
        {showLegend && <Legend layout="vertical" align="right" verticalAlign="middle" />}
      </PieChart>
    </ResponsiveContainer>
  )
}

interface RealTimeChartProps {
  data: Record<string, unknown>[]
  xKey: string
  lines: { key: string; label: string; color: string }[]
  height?: number
  maxPoints?: number
  refreshInterval?: number
}

export function RealTimeChart({ data, xKey, lines, height = 200, maxPoints = 60 }: RealTimeChartProps) {
  const reduce = useReducedMotion()
  const slicedData = data?.slice(-maxPoints) || []

  if (!slicedData.length) {
    return <EmptyState height={height} />
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={slicedData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey={xKey}
          stroke="#64748b"
          fontSize={10}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          tickFormatter={() => ''}
        />
        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} width={40} tickFormatter={formatValue} />
        <RechartsTooltip content={<CustomTooltip />} />
        {lines.map((line) => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            stroke={line.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={!reduce}
            animationEasing="ease-out"
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

interface StatSkeletonProps {
  height?: number
  lines?: number
}

export function StatSkeleton({ height = 120, lines = 3 }: StatSkeletonProps) {
  return (
    <div className="space-y-3" style={{ height }}>
      {[...Array(lines)].map((_, i) => (
        <motion.div
          key={i}
          className="h-4 bg-gray-800/50 rounded animate-pulse"
          style={{ width: `${60 + Math.random() * 30}%` }}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
        />
      ))}
    </div>
  )
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value: number; name: string; color: string; payload: Record<string, unknown> }>
  label?: string
}) {
  if (!active || !payload) return null

  return (
    <motion.div
      className="chart-tooltip"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      {label && <p className="text-xs text-gray-400 mb-2">{formatTime(label)}</p>}
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-sm font-medium text-white capitalize">{entry.name}</span>
            <span className="text-sm text-gray-400 font-mono">{formatValue(entry.value)}</span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

export {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  RechartsTooltip as Tooltip,
  Legend,
  ComposedChart,
  Scatter,
  RadarChart,
  Radar,
  PolarAngleAxis,
  PolarRadiusAxis,
  ReferenceLine,
  ReferenceArea,
  ReferenceDot,
  LabelList,
  Brush,
}