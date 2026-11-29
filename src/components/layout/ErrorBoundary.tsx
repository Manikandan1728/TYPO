import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('TYPO Frontend ErrorBoundary caught an unhandled error:', error, errorInfo)
  }

  handleReload = (): void => {
    window.location.reload()
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: undefined })
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-12 text-center" role="alert" aria-live="assertive">
          <div className="w-full max-w-md rounded-xl border border-subtle bg-surface p-8 shadow-2xl">
            <span className="font-mono text-xs uppercase tracking-widest text-lime">Application Error</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Something went wrong</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              An unexpected error occurred while rendering this view. Your drafts and progress have been preserved in local storage.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-lg bg-surface-elevated px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="rounded-lg bg-lime px-4 py-2 text-sm font-semibold text-midnight transition hover:bg-lime/90"
              >
                Reload TYPO
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
