import { forwardRef, type HTMLAttributes } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Scatter, RadarChart, Radar, PolarAngleAxis, PolarRadiusAxis,
  ReferenceLine, ReferenceArea, Brush
} from 'recharts'
import { Activity, TrendingUp, TrendingDown, Minimize2, Maximize2, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ChartContainerProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  subtitle?: string
  action?: React.ReactNode
  loading?: boolean
  error?: string
  height?: number
  className?: string
}

export const ChartContainer = forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ className, title, subtitle, action, loading, error, height = 300, children, ...props }, ref) => {
    const { t } = useTranslation('components')
    return (
      <motion.div
        ref={ref}
        className={twMerge('chart-container', className)}
        style={{ height } as any}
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
              <span>{t('charts.loading')}</span>
            </div>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-center h-[calc(100%-80px)] text-shield-red-400">
            <p>{error}</p>
          </div>
        )}
        {!loading && !error && children}
      </motion.div>
    )
  }
)

ChartContainer.displayName = 'ChartContainer'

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
          tickFormatter={(value) => formatValue(value)}
        />
        <Tooltip
          content={<CustomTooltip />}
          labelFormatter={(value) => formatTime(value)}
        />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" iconType="line" />
        {lines.map((line, index) => (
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
            animationBegin={index * 140}
            animationDuration={800}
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
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey={xKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={50} tickFormatter={formatValue} />
        <Tooltip content={<CustomTooltip />} labelFormatter={formatTime} />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" />
        {areas.map((area, index) => (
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
            animationBegin={index * 160}
            animationDuration={1000}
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
  if (horizontal) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
          <YAxis type="category" dataKey={xKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={100} />
          <XAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={formatValue} />
          <Tooltip content={<CustomTooltip />} />
          <Legend layout="horizontal" align="center" verticalAlign="bottom" />
          {bars.map((bar, index) => (
            <Bar
              key={bar.key}
              dataKey={bar.key}
              name={bar.label}
              stackId={stacked ? 'stack' : undefined}
              fill={bar.color}
              radius={[4, 4, 0, 0]}
              isAnimationActive={shouldAnimate}
              animationBegin={index * 140}
              animationDuration={800}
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
        <Tooltip content={<CustomTooltip />} />
        <Legend layout="horizontal" align="center" verticalAlign="bottom" />
        {bars.map((bar, index) => (
          <Bar
            key={bar.key}
            dataKey={bar.key}
            name={bar.label}
            stackId={stacked ? 'stack' : undefined}
            fill={bar.color}
            radius={[4, 4, 0, 0]}
            isAnimationActive={shouldAnimate}
            animationBegin={index * 140}
            animationDuration={800}
            animationEasing="ease-out"
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

interface PieChartProps {
  data: { name: string; value: number; color?: string }[]
  height?: number
  innerRadius?: number
  outerRadius?: number
  animated?: boolean
  showLabels?: boolean
}

const defaultColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export function PieChartComponent({
  data,
  height = 300,
  innerRadius = 60,
  outerRadius = 100,
  animated = true,
  showLabels = true,
}: PieChartProps) {
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={2}
          dataKey="value"
          nameKey="name"
          label={showLabels ? ({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%` : false}
          labelLine={showLabels}
          isAnimationActive={shouldAnimate}
          animationDuration={1000}
          animationEasing="ease-out"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color || defaultColors[index % defaultColors.length]} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend layout="vertical" align="right" verticalAlign="middle" />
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
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data.slice(-maxPoints)} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey={xKey} stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} interval="preserveStartEnd" tickFormatter={() => ''} />
        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} width={40} tickFormatter={formatValue} />
        <Tooltip content={<CustomTooltip />} />
        {lines.map(line => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            stroke={line.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string; payload: Record<string, unknown> }>; label?: string }) {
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
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ComposedChart, Scatter, RadarChart, Radar, PolarAngleAxis, PolarRadiusAxis, ReferenceLine, ReferenceArea, Brush }