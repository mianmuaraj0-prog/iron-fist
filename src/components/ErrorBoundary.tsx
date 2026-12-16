import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    let friendly = 'An unexpected error interrupted the arena. Reload to continue.';
    if (raw.includes('permission-denied') || raw.includes('PERMISSION_DENIED')) {
      friendly = 'Cloud permission check failed. Please sign in again or continue playing locally.';
    } else if (raw.trim().length > 0 && raw.length < 220 && !raw.startsWith('{')) {
      friendly = raw;
    }
    return { hasError: true, errorMessage: friendly };
  }

  componentDidCatch(error: unknown): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-[100dvh] flex items-center justify-center bg-[#07080d] text-stone-100 p-6">
          <div className="max-w-md w-full rounded-xl bg-[#0e121f] border border-rose-500/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-lg bg-rose-500/15 border border-rose-400/40 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <h1 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Iron Fist III Recovery
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-red-600 to-amber-500 text-white font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Arena</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
