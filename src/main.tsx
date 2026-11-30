import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'خطای غیرمنتظره هنگام بارگذاری برنامه رخ داد.',
    };
  }

  handleResetAndReload = () => {
    try {
      localStorage.removeItem('telefon_nama_contacts_v1');
      localStorage.removeItem('telefon_nama_organizations_v1');
      localStorage.removeItem('telefon_nama_departments_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-900"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h1 className="text-base font-bold text-slate-900">
              خطا در اجرای برنامه «تلفن‌نما»
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              برنامه هنگام بارگذاری با خطا مواجه شد. می‌توانید صفحه را مجدداً بارگذاری کنید یا در صورت تکرار، حافظه موقت مرورگر را بازنشانی نمایید.
            </p>
            <div className="text-xs font-mono text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 break-words">
              {this.state.message}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                بارگذاری مجدد
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="h-9 px-4 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                بازنشانی حافظه محلی
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
