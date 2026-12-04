import { Component, type ErrorInfo, type ReactNode } from 'react'
import { translate } from '../lib/i18n'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-night px-4">
          <div className="card max-w-md space-y-4 text-center">
            <h1 className="text-2xl font-bold text-danger">
              {translate('en', 'error.title')}
            </h1>
            <p className="text-sm text-muted">
              {translate('en', 'error.message')}
            </p>
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => window.location.reload()}
            >
              {translate('en', 'error.refresh')}
            </button>
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-left">
                <summary className="cursor-pointer text-xs font-semibold text-danger">
                  {translate('en', 'error.details')}
                </summary>
                <pre className="mt-2 overflow-auto text-[10px] text-danger">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
