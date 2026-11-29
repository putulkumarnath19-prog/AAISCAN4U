import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        readable = `Cloud sync (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Aai-Scan ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#faf6ee] text-[#172a28]">
          <div className="max-w-lg w-full bg-[#fffdf9] border border-[#e5dccd] rounded-2xl p-8 shadow-sm">
            <div className="flex items-center gap-3 text-[#a82436] mb-3">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h2 className="m-0 text-xl font-bold">Aai-Scan paused for safety</h2>
            </div>
            <p className="text-sm text-[#445956] leading-relaxed mb-5">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 bg-[#0f6b63] hover:bg-[#0c564f] text-white font-semibold px-5 py-2.5 rounded-xl cursor-pointer transition"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Aai-Scan
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
