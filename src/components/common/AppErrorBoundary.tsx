import React from 'react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Top-level React Error Boundary for ASTRO MILAAN.
 * Prevents unexpected runtime rendering errors from leaving a blank white screen,
 * logs full error diagnostics to the development console, and never exposes secrets.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: null,
    };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[ASTRO MILAAN] Application render error:', error, errorInfo);
    } else {
      console.error('[ASTRO MILAAN] Application render error occurred.');
    }
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleReturnHome = (): void => {
    window.location.href = '/';
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center bg-neutral-50 px-6 py-12 text-neutral-900"
        >
          <div className="max-w-lg w-full rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700 mb-2">
              ASTRO MILAAN
            </p>
            <h1 className="text-2xl font-serif font-semibold text-neutral-900 mb-3">
              We hit a temporary display issue
            </h1>
            <p className="text-sm text-neutral-600 mb-6">
              The page could not finish rendering. Reloading usually resolves the problem right away.
            </p>
            {import.meta.env.DEV && this.state.errorMessage && (
              <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs font-mono text-rose-900 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleReturnHome}
                className="rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                Go to Homepage
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
