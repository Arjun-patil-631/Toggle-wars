import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Dashboard:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090e] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#12121c] border border-red-500/30 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-red-400">
              <AlertOctagon className="h-6 w-6 shrink-0" />
              <h2 className="text-base font-semibold text-white">Dashboard Runtime Error</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              An unexpected error occurred while rendering the dashboard. The error details are shown below:
            </p>
            <div className="p-3 rounded bg-[#09090e] border border-[#232338] font-mono text-xs text-red-300 break-all">
              {this.state.error?.message || 'Unknown error'}
            </div>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="w-full py-2 px-4 bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium rounded-lg flex items-center justify-center space-x-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload Dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
