/**
 * Formatting helpers shared across the UI.
 */
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { fr as frLocale, enUS as enLocale } from 'date-fns/locale'
import i18n from '@/i18n'

const BYTE_UNITS = ['bytes', 'kb', 'mb', 'gb', 'tb', 'pb'] as const

const t = (key: string) => i18n.t(key)

/**
 * Format a byte count into a human readable string (base 1024).
 * @example formatBytes(1536) -> "1.5 KB"
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 ${t('formatters.units.bytes')}`
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  )
  const value = bytes / Math.pow(1024, exponent)
  const precision = exponent === 0 ? 0 : decimals
  const unit = t(`formatters.units.${BYTE_UNITS[exponent]}`)
  return `${value.toFixed(precision)} ${unit}`
}

/** Format a bits-per-second value into a human readable rate. */
export function formatRate(bitsPerSecond: number, decimals = 1): string {
  return `${formatBytes(bitsPerSecond, decimals)}${t('formatters.rateSuffix')}`
}

/**
 * Format a Date (or ISO string) using an optional date-fns format pattern.
 * Defaults to a compact "MMM d, yyyy HH:mm" representation.
 */
export function formatDate(
  value: Date | string | number,
  pattern = 'MMM d, yyyy HH:mm',
): string {
  const date = toDate(value)
  if (!date || Number.isNaN(date.getTime())) return t('formatters.invalidDate')
   return format(date, pattern, { locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })
}

/** Format a Date as a relative "time ago" string. */
export function formatRelativeTime(value: Date | string | number): string {
  const date = toDate(value)
  if (!date || Number.isNaN(date.getTime())) return t('formatters.invalidDate')
   return formatDistanceToNow(date, { addSuffix: true, locale: i18n.language?.startsWith('fr') ? frLocale : enLocale })
}

/**
 * Format a duration (in seconds) as "Hh Mm Ss" / "Mm Ss" / "Ss".
 * @example formatDuration(3671) -> "1h 1m 11s"
 */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return t('formatters.durationFallback')
  const seconds = Math.floor(totalSeconds % 60)
  const minutes = Math.floor((totalSeconds / 60) % 60)
  const hours = Math.floor(totalSeconds / 3600)

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}${t('formatters.duration.hours')}`)
  if (minutes > 0) parts.push(`${minutes}${t('formatters.duration.minutes')}`)
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}${t('formatters.duration.seconds')}`)
  return parts.join(' ')
}

/**
 * Format a number with thousands separators and optional fixed decimals.
 * @example formatNumber(1234567.891, 2) -> "1,234,567.89"
 */
export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0'
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Compact number notation (e.g. 1.2K, 3.4M). */
export function formatCompact(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0'
  return value.toLocaleString('en-US', {
    notation: 'compact',
    maximumFractionDigits: decimals,
  })
}

/** Format a 0..1 ratio (or 0..100 percentage) as a percent string. */
export function formatPercent(value: number, decimals = 0, isRatio = false): string {
  if (!Number.isFinite(value)) return `0${t('formatters.percent')}`
  const percent = isRatio ? value * 100 : value
  return `${percent.toFixed(decimals)}${t('formatters.percent')}`
}

/** Truncate a string with an ellipsis when longer than `max`. */
export function truncate(value: string, max = 40): string {
  if (!value) return ''
  return value.length > max ? `${value.slice(0, max - 1)}${t('formatters.ellipsis')}` : value
}

/** Coerce a Date | string | number into a Date (null when invalid input). */
export function toDate(value: Date | string | number): Date | null {
  if (value instanceof Date) return value
  if (typeof value === 'string') return parseISO(value)
  if (typeof value === 'number') return new Date(value)
  return null
}

/** Copy text to clipboard with fallback for older browsers. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    } else {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.left = '-9999px'
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      return true
    }
  } catch {
    return false
  }
}