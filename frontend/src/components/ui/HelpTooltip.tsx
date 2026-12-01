import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { useHelp } from '@/context/HelpContext'
import { Tooltip, type TooltipPosition } from './Tooltip'

export interface HelpTooltipProps {
  /** i18n key for the help title. */
  title: string
  /** i18n key for the help description. */
  description?: string
  /** Optional keyboard shortcut label (already localized or a literal). */
  shortcut?: string
  /** Optional i18n key for a "read more" docs link label. */
  docsLabel?: string
  /** Destination URL for the docs link. When set, a link is rendered. */
  docsUrl?: string
  position?: TooltipPosition
  delay?: number
  children: ReactNode
  className?: string
}

/**
 * Wraps any element and shows contextual, accessible help on hover/focus.
 * All visible strings are resolved through the i18n system.
 */
export function HelpTooltip({
  title,
  description,
  shortcut,
  docsLabel = 'help.readMore',
  docsUrl,
  position = 'top',
  delay = 250,
  children,
  className,
}: HelpTooltipProps) {
  const { t } = useTranslation()
  const { enabled } = useHelp()
  const tooltipId = useId()

  const resolvedTitle = t(title)
  const resolvedDescription = description ? t(description) : undefined
  const resolvedDocsLabel = docsUrl ? t(docsLabel) : undefined

  const content = (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white">{resolvedTitle}</span>
        {shortcut && (
          <kbd className="shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-gray-200">
            {shortcut}
          </kbd>
        )}
      </div>
      {resolvedDescription && (
        <p className="text-xs leading-relaxed text-gray-300">{resolvedDescription}</p>
      )}
      {docsUrl && (
        <a
          href={docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-flex items-center gap-1 text-xs font-medium text-shield-blue-400 hover:text-shield-blue-300"
        >
          {resolvedDocsLabel}
        </a>
      )}
    </div>
  )

  if (!enabled) {
    return <>{children}</>
  }

  // Wire aria-describedby onto a single element child when possible.
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        'aria-describedby': tooltipId,
      })
    : children

  return (
    <Tooltip
      content={content}
      position={position}
      delay={delay}
      className={className}
      tooltipId={tooltipId}
    >
      {child}
    </Tooltip>
  )
}