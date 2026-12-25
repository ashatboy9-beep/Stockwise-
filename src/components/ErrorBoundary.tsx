import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F5F0] text-[#1A1918] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E2DED6] bg-[#FCFBFA] p-8 space-y-4">
            <p className="text-xs font-medium text-[#9A3B32]">Interface Recovery</p>
            <h1 className="font-display text-2xl font-normal">Something interrupted this view.</h1>
            <p className="text-xs leading-relaxed text-[#5A5854]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-xs font-medium bg-[#161615] text-[#F7F5F0] hover:bg-[#8B6B43] cursor-pointer"
            >
              Reload SOCIALPILOT
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
