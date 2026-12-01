import { forwardRef, type InputHTMLAttributes } from 'react'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: string
  description?: string
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'w-8 h-5',
  md: 'w-11 h-6',
  lg: 'w-14 h-7',
}

const thumbSizes = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
}

const thumbTranslates = {
  sm: 'translate-x-4',
  md: 'translate-x-5',
  lg: 'translate-x-7',
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, label, description, size = 'md', id, disabled, ...props }, ref) => {
    const switchId = id || `switch-${Math.random().toString(36).substr(2, 9)}`

    return (
      <label className={clsx('flex items-start gap-3 cursor-pointer', className)}>
        <div className="relative flex items-center mt-0.5">
          <motion.input
            ref={ref}
            type="checkbox"
            id={switchId}
            className="peer absolute opacity-0 w-0 h-0"
            disabled={disabled}
            aria-describedby={description ? `${switchId}-desc` : undefined}
            {...(props as any)}
          />
          <motion.span
            className={clsx(
              'relative inline-flex flex-shrink-0 rounded-full border-2 transition-colors duration-200',
              'peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-shield-blue-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background-dark',
              'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
              sizes[size],
              'bg-gray-700 border-gray-600 peer-checked:bg-shield-blue-500 peer-checked:border-shield-blue-500'
            )}
          >
            <motion.span
              className={clsx(
                'pointer-events-none inline-block rounded-full bg-white transform transition-transform duration-200 ease-out',
                thumbSizes[size],
                'peer-checked:translate-x-full'
              )}
            />
          </motion.span>
        </div>
        <div className="min-w-0">
          {label && (
            <span className={clsx('block font-medium text-white', disabled && 'opacity-50')}>
              {label}
            </span>
          )}
          {description && (
            <p id={`${switchId}-desc`} className="mt-0.5 text-sm text-gray-400">
              {description}
            </p>
          )}
        </div>
      </label>
    )
  }
)

Switch.displayName = 'Switch'

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  min?: number
  max?: number
  step?: number
  showValue?: boolean
  valueLabel?: (value: number) => string
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className, label, min = 0, max = 100, step = 1, showValue = true, valueLabel, id, disabled, ...props }, ref) => {
    const sliderId = id || `slider-${Math.random().toString(36).substr(2, 9)}`
    const percentage = ((Number(props.value) - min) / (max - min)) * 100

    return (
      <div className={clsx('w-full', className)}>
        {label && (
          <div className="flex items-center justify-between mb-2">
            <span className="label mb-0">{label}</span>
            {showValue && (
              <span className="text-sm font-mono text-shield-blue-400">
                {valueLabel ? valueLabel(Number(props.value)) : props.value}
              </span>
            )}
          </div>
        )}
        <div className="relative">
          <input
            ref={ref}
            type="range"
            id={sliderId}
            min={min}
            max={max}
            step={step}
            className="appearance-none w-full h-2 bg-gray-700 rounded-lg cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-shield-blue-500 [&::-webkit-slider-thumb]:hover:bg-shield-blue-400 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-shield-blue-500 [&::-moz-range-thumb]:border-none disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={disabled}
            {...(props as any)}
          />
          <div
            className="absolute inset-0 h-2 rounded-lg bg-shield-blue-500 pointer-events-none"
            style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }}
          />
        </div>
      </div>
    )
  }
)

Slider.displayName = 'Slider'