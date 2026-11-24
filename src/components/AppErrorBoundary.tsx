import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends React.Component<Props, State> {
  declare props: Readonly<Props>;

  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('DARZZY application error:', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="premium-loading min-h-screen bg-[#F8F7F2] flex items-center justify-center p-5 text-slate-900">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center font-bold">!</div>
          <h1 className="mt-4 text-lg font-bold">DARZZY could not open this screen</h1>
          <p className="mt-2 text-sm text-slate-500">The dashboard hit an error after login. Your session is preserved. Use Refresh to try again.</p>
          <div className="mt-4 p-3 rounded-xl bg-slate-50 text-left text-xs text-slate-600 break-words">{this.state.message}</div>
          <button onClick={() => window.location.reload()} className="mt-5 px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-semibold">Refresh DARZZY</button>
        </div>
      </div>
    );
  }
}
