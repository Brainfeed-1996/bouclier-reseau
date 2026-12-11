import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'

import { WORLD_COUNTRY_PATHS, COUNTRY_CENTROIDS } from '@/components/network/worldMapData'

const THREAT_COLORS: Record<string, string> = {
  safe: '#22c55e',
  suspicious: '#f59e0b',
  malicious: '#ef4444',
  unknown: '#6366f1',
}

export function countryLabel(code: string, lng: string): string {
  if (!code) return code
  try {
    return new Intl.DisplayNames([lng], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

interface WorldMapProps {
  topCountries: [string, number][]
  threatByCountry: Record<string, { count: number; worst: 'safe' | 'suspicious' | 'malicious' | 'unknown' }>
  selectedCountry?: string | null
  onSelectCountry?: (code: string | null) => void
}

export function WorldMap({ topCountries, threatByCountry, selectedCountry, onSelectCountry }: WorldMapProps) {
  const { t, i18n } = useTranslation()
  const [hoverCode, setHoverCode] = useState<string | null>(null)

  return (
    <>
      <svg
        viewBox="0 0 1000 500"
        className="w-full h-auto select-none"
        aria-label={t('network.geography.mapAriaLabel')}
        role="img"
      >
        <defs>
          <linearGradient id="wm-ocean" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="1000" height="500" fill="url(#wm-ocean)" />

        <g stroke="rgba(255,255,255,0.05)" strokeWidth="0.5">
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={500} />
          ))}
          {Array.from({ length: 10 }, (_, i) => {
            const y = Math.round((i * 500) / 9)
            return <line key={`h${i}`} x1={0} y1={y} x2={1000} y2={y} />
          })}
        </g>

        {Object.entries(WORLD_COUNTRY_PATHS).map(([code, d]) => {
          const stats = threatByCountry[code]
          const active = !!stats
          const color = active ? (THREAT_COLORS[stats.worst] ?? THREAT_COLORS.unknown) : '#1e293b'
          const isHover = hoverCode === code
          const isSelected = selectedCountry === code
          let fillOpacity = active ? 0.45 : 1
          if (active && isHover) fillOpacity = 0.7
          if (active && isSelected) fillOpacity = 0.75
          const finalStroke = isSelected && active ? '#ffffff' : (active ? color : '#334155')
          const finalStrokeWidth = isSelected && active ? 1.6 : (active ? 0.8 : 0.4)
          const strokeOpacity = active ? 0.9 : 1

          return (
            <path
              key={code}
              d={d}
              fill={color}
              fillOpacity={fillOpacity}
              fillRule="evenodd"
              stroke={finalStroke}
              strokeOpacity={strokeOpacity}
              strokeWidth={finalStrokeWidth}
              style={{ cursor: active ? 'pointer' : 'default' }}
              onMouseEnter={active ? () => setHoverCode(code) : undefined}
              onMouseLeave={active ? () => setHoverCode(null) : undefined}
              onClick={active ? () => onSelectCountry?.(code === selectedCountry ? null : code) : undefined}
            >
              {active && (
                <title>{`${countryLabel(code, i18n.language)} : ${t('network.processes.connectionCount', { count: stats.count })} (${t(`common.${stats.worst}`)})`}</title>
              )}
            </path>
          )
        })}

        {topCountries.map(([code, count]) => {
          const stats = threatByCountry[code]
          const centroid = COUNTRY_CENTROIDS[code]
          if (!centroid || !stats) return null
          const color = THREAT_COLORS[stats.worst] ?? THREAT_COLORS.unknown
          const r = 4 + Math.min(Math.sqrt(count) * 1.4, 11)
          const [x, y] = centroid
          return (
            <circle
              key={`m-${code}`}
              cx={x}
              cy={y}
              r={r}
              fill={color}
              stroke="#ffffff"
              strokeWidth={1.2}
              style={{ cursor: 'pointer' }}
              className={stats.worst === 'malicious' ? 'animate-pulse' : ''}
              onMouseEnter={() => setHoverCode(code)}
              onMouseLeave={() => setHoverCode(null)}
              onClick={() => onSelectCountry?.(code === selectedCountry ? null : code)}
            >
              <title>{`${countryLabel(code, i18n.language)} : ${t('network.processes.connectionCount', { count })} (${t(`common.${stats.worst}`)})`}</title>
            </circle>
          )
        })}
      </svg>

      <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-300">
        {(['safe', 'suspicious', 'malicious', 'unknown'] as const).map((w) => (
          <span key={w} className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: THREAT_COLORS[w] }} />
            {t(`common.${w}`)}
          </span>
        ))}
      </div>
    </>
  )
}