import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error && parsed.operationType) {
        readable = `Cloud Sync (${parsed.operationType}${parsed.path ? ` · ${parsed.path}` : ''}): ${parsed.error}`;
      }
    } catch {
      // Use raw error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('AstroPI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
          <div className="max-w-md w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-light-error/15 text-light-error dark:text-dark-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">cloud_off</span>
              </span>
              <div>
                <h1 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  AstroPI · सुरक्षित पुनर्प्राप्ति
                </h1>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Local-first recovery mode
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <p className="text-xs text-light-tertiary dark:text-dark-tertiary">
              Your local Kundali profiles, Sadhana streaks, and journals are safely preserved on this device.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold"
              >
                Continue Locally
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                Reload App
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
