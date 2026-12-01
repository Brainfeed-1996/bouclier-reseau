import {
  cloneElement,
  createContext,
  useContext,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { AnimatePresence, motion } from 'framer-motion'
import { clsx } from 'clsx'

interface MenuContextValue {
  open: boolean
  setOpen: (value: boolean) => void
}

const MenuContext = createContext<MenuContextValue | null>(null)

function useMenu(): MenuContextValue {
  const ctx = useContext(MenuContext)
  if (!ctx) throw new Error('DropdownMenu sub-components must be used within <DropdownMenu>')
  return ctx
}

export function DropdownMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <MenuContext.Provider value={{ open, setOpen }}>
      <div className="relative inline-block">{children}</div>
    </MenuContext.Provider>
  )
}

interface TriggerProps {
  asChild?: boolean
  children: ReactElement<{ onClick?: (event: MouseEvent) => void }>
}

export function DropdownMenuTrigger({ asChild, children }: TriggerProps) {
  const { open, setOpen } = useMenu()
  const handleClick = (event: MouseEvent) => {
    setOpen(!open)
    children.props.onClick?.(event)
  }
  if (asChild) return cloneElement(children, { onClick: handleClick })
  return (
    <button type="button" onClick={handleClick}>
      {children}
    </button>
  )
}

interface ContentProps {
  align?: 'start' | 'end'
  children: ReactNode
}

export function DropdownMenuContent({ align = 'start', children }: ContentProps) {
  const { open } = useMenu()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className={clsx(
            'absolute z-50 mt-2 min-w-[12rem] rounded-xl glass-strong border border-border-light/50 p-1 shadow-2xl',
            align === 'end' ? 'right-0' : 'left-0',
          )}
          role="menu"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface ItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  inset?: boolean
}

export function DropdownMenuItem({ inset, className, children, onClick, ...props }: ItemProps) {
  const { setOpen } = useMenu()
  return (
    <button
      type="button"
      role="menuitem"
      onClick={(event) => {
        onClick?.(event)
        setOpen(false)
      }}
      className={clsx(
        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-white/5 hover:text-white',
        inset && 'pl-8',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function DropdownMenuSeparator() {
  return <div className="my-1 h-px bg-border-dark/70" role="separator" />
}