import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9FC] p-6">
          <div className="max-w-md w-full rounded-xl border border-[#E7E3EC] bg-white p-8 text-center">
            <h1 className="font-display text-xl font-bold text-[#520380]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#5C5366] leading-relaxed">
              We encountered an unexpected error while loading this screen. Please refresh the page
              to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3B025C]"
            >
              Reload SACE LMS
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
