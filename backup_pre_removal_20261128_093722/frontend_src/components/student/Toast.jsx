import React from 'react';
import { useStudent } from '../../context/StudentContext';

export default function Toast() {
  const { toast, clearToast } = useStudent() || {};

  if (!toast || !toast.message) return null;

  const type = toast.type || 'info';

  const config = {
    success: {
      accentColor: '#16a34a',
      badgeBg: '#dcfce7',
      badgeColor: '#16a34a',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      )
    },
    warning: {
      accentColor: '#d97706',
      badgeBg: '#fef3c7',
      badgeColor: '#d97706',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      )
    },
    error: {
      accentColor: '#dc2626',
      badgeBg: '#fee2e2',
      badgeColor: '#dc2626',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      )
    },
    info: {
      accentColor: 'var(--primary, #0B4F8A)',
      badgeBg: 'var(--primary-soft, #E0F2FE)',
      badgeColor: 'var(--primary, #0B4F8A)',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
            clipRule="evenodd"
          />
        </svg>
      )
    }
  };

  const current = config[type] || config.info;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: '#ffffff',
        borderLeft: `4px solid ${current.accentColor}`,
        borderTop: '1px solid rgba(0, 0, 0, 0.08)',
        borderRight: '1px solid rgba(0, 0, 0, 0.08)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
        borderRadius: '14px',
        padding: '0.85rem 1.15rem',
        boxShadow: '0 14px 38px -6px rgba(0, 0, 0, 0.18), 0 4px 12px rgba(0, 0, 0, 0.06)',
        maxWidth: '440px',
        minWidth: '280px',
        animation: 'studentToastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        pointerEvents: 'auto',
      }}
      className="student-toast-card dark:!bg-slate-900 dark:!border-slate-800"
    >
      <style>{`
        @keyframes studentToastSlideIn {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      {/* Icon Badge */}
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          backgroundColor: current.badgeBg,
          color: current.badgeColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {current.icon}
      </div>

      {/* Message Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            margin: 0,
            fontSize: '0.88rem',
            fontWeight: 600,
            lineHeight: 1.42,
            color: '#1e293b'
          }}
          className="dark:!text-slate-100"
        >
          {toast.message}
        </p>
      </div>

      {/* Close Button */}
      <button
        type="button"
        onClick={() => clearToast && clearToast()}
        aria-label="Dismiss notification"
        style={{
          background: 'transparent',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          padding: '2px 4px',
          fontSize: '18px',
          lineHeight: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '6px',
          transition: 'color 0.2s ease'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#475569')}
        onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
      >
        ×
      </button>
    </div>
  );
}
