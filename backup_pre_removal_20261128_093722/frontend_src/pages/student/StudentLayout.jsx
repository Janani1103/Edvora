import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { StudentProvider } from '../../context/StudentContext';
import Sidebar from '../../components/student/Sidebar';
import StudentTopbar from '../../components/student/StudentTopbar';
import Toast from '../../components/student/Toast';

class StudentErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Student Portal caught render error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[60vh]">
          <div className="max-w-md w-full bg-white dark:bg-[#1e293b] p-6 rounded-[14px] border border-brand-border dark:border-slate-700 shadow-sm space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-brand-text dark:text-white">Something went wrong</h2>
            <p className="text-xs text-brand-muted dark:text-slate-400">
              An error occurred while loading this page. Please try refreshing.
            </p>
            {this.state.error && (
              <div className="text-left p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg text-red-800 dark:text-red-200 text-xs overflow-auto max-h-48 font-mono">
                {this.state.error.message || String(this.state.error)}
              </div>
            )}
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="w-full px-4 py-2 bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold rounded-[10px] transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function StudentLayout() {
  const { pathname } = useLocation();

  return (
    <StudentProvider>
      <div className="min-h-screen bg-[#F7F4FC] dark:bg-[#16082D] text-[#352052] dark:text-[#F7F4FC] antialiased transition-colors flex student-layout">
        <Sidebar />
        <Toast />

        {/* Main Content Area */}
        <main className="split:pl-[252px] min-h-screen flex-1 flex flex-col w-full">
          <StudentTopbar />
          <div className="flex-1 w-full max-w-[1280px] mx-auto p-4 sm:p-6 lg:p-8">
            <StudentErrorBoundary>
              <div key={pathname} className="ui-page-enter">
                <Outlet />
              </div>
            </StudentErrorBoundary>
          </div>
        </main>
      </div>
    </StudentProvider>
  );
}
