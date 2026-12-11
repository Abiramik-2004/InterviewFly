
import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
}

type State = {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = {
    error: null,
  }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) {
      return this.props.children
    }

    return (
      <div className="app-bg text-white flex items-center justify-center p-6">
        <div className="max-w-md space-y-4 text-center glass-strong p-8">
          <h1 className="text-2xl font-bold">
            Something went wrong
          </h1>

          <p className="text-slate-300/80 text-sm">
            The screen hit an unexpected error. Your saved interviews,
            resume and keys are not affected.
          </p>

          <p className="text-xs text-slate-500 break-words">
            {this.state.error.message}
          </p>

          <div className="flex justify-center gap-3">
            <button
              onClick={() => this.setState({ error: null })}
              className="btn-glass px-4 py-2 rounded-lg"
            >
              Try again
            </button>

            <button
              onClick={() => window.location.reload()}
              className="btn-primary px-4 py-2 rounded-lg"
            >
              Reload app
            </button>
          </div>
        </div>
      </div>
    )
  }
}