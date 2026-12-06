import React from 'react'
import { motion } from 'framer-motion'
import { RefreshCw, Home, AlertTriangle, Bug, ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { clsx } from 'clsx'

interface ErrorBoundaryState {
  error: Error | null
  errorInfo: React.ErrorInfo | null
  showDetails: boolean
}

interface ErrorBoundaryProps {
  children: React.ReactNode
  resetKey?: string
  fallback?: React.ReactNode
}

interface ErrorFallbackProps {
  error: Error | null
  errorInfo: React.ErrorInfo | null
  showDetails: boolean
  handleRetry: () => void
  handleReload: () => void
  handleGoHome: () => void
  handleToggleDetails: () => void
  fallback?: React.ReactNode
}

function ErrorFallback({
  error,
  errorInfo,
  showDetails,
  handleRetry,
  handleReload,
  handleGoHome,
  handleToggleDetails,
  fallback,
}: ErrorFallbackProps) {
  const { t } = useTranslation()

  if (fallback) {
    return fallback
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex min-h-[400px] items-center justify-center p-6"
      role="alert"
      aria-live="assertive"
    >
      <Card variant="glass-strong" className="w-full max-w-md mx-auto animate-fade-in">
        <div className="p-6 sm:p-8 text-center">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-shield-red-500/20 border border-shield-red-500/30 mb-6"
          >
            <AlertTriangle className="w-8 h-8 text-shield-red-400" />
          </motion.div>

          <h2 className="text-xl font-bold text-white mb-2">
            {t('errorBoundary.title')}
          </h2>
          <p className="text-gray-400 mb-6 max-w-sm mx-auto leading-relaxed">
            {t('errorBoundary.description')}
          </p>

          <div className="space-y-3 mb-6">
            <Button variant="primary" size="lg" fullWidth onClick={handleRetry} leftIcon={<RefreshCw className="w-4 h-4" />}>
              {t('errorBoundary.retry')}
            </Button>
            <Button variant="secondary" size="lg" fullWidth onClick={handleReload} leftIcon={<Home className="w-4 h-4" />}>
              {t('errorBoundary.reload')}
            </Button>
            <Button variant="ghost" size="lg" fullWidth onClick={handleGoHome} leftIcon={<Home className="w-4 h-4" />}>
              {t('errorBoundary.goHome')}
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleDetails}
            className="w-full"
            leftIcon={showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          >
            {showDetails ? t('errorBoundary.hideDetails') : t('errorBoundary.showDetails')}
          </Button>

          {showDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-6 text-left"
            >
              <div className="glass rounded-xl p-4 max-h-64 overflow-auto">
                <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
                  <Bug className="w-3 h-3" />
                  <span>{t('errorBoundary.errorDetails')}</span>
                </div>
                <pre className="text-xs font-mono text-gray-300 whitespace-pre-wrap break-words">
                  {error?.message || t('errorBoundary.unknownError')}
                  {errorInfo?.componentStack && `\n\n${errorInfo.componentStack}`}
                </pre>
              </div>
              <p className="text-xs text-gray-500 mt-3 text-center">
                {t('errorBoundary.reportHint')}
              </p>
            </motion.div>
          )}
        </div>
      </Card>
    </motion.div>
  )
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    error: null,
    errorInfo: null,
    showDetails: false,
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error, errorInfo: null, showDetails: false }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Render error caught by ErrorBoundary:', error, info)
    this.setState({ error, errorInfo: info })
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null, errorInfo: null, showDetails: false })
    }
  }

  handleRetry = () => {
    this.setState({ error: null, errorInfo: null, showDetails: false })
  }

  handleReload = () => {
    window.location.reload()
  }

  handleToggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }))
  }

  handleGoHome = () => {
    window.location.href = '/'
  }

  render() {
    const { error, errorInfo, showDetails } = this.state
    const { fallback } = this.props

    if (error) {
      return (
        <ErrorFallback
          error={error}
          errorInfo={errorInfo}
          showDetails={showDetails}
          handleRetry={this.handleRetry}
          handleReload={this.handleReload}
          handleGoHome={this.handleGoHome}
          handleToggleDetails={this.handleToggleDetails}
          fallback={fallback}
        />
      )
    }

    return this.props.children
  }
}

export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    )
  }
}