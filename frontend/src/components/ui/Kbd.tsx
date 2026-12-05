import { HTMLAttributes } from 'react'
import { clsx } from 'clsx'

interface KbdProps extends HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode
}

export function Kbd({ className, children, ...props }: KbdProps) {
  return (
    <span
      {...props}
      className={clsx(
        'inline-flex items-center justify-center rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-gray-200 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]',
        className,
      )}
    >
      {children}
    </span>
  )
}
