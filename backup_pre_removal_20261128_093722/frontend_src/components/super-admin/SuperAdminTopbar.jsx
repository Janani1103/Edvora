import React, { useEffect, useState } from 'react';

const SuperAdminTopbar = ({ pageTitle = 'Executive Overview', onRefresh }) => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        }) + ' · ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sa-topbar">
      <div className="sa-topbar-left">
        <h1 className="sa-topbar-page-title">{pageTitle}</h1>
      </div>
      <div className="sa-topbar-right">
        <span className="sa-live-tag">
          <span className="sa-pulse-dot" />
          Live Financial Sync
        </span>
        <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 500 }}>{timeStr}</span>
        {onRefresh && (
          <button
            onClick={onRefresh}
            style={{
              background: '#EDE5F5',
              border: '1px solid #ddd2eb',
              color: '#352052',
              borderRadius: '8px',
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              transition: 'all 0.2s ease'
            }}
            title="Refresh Data"
            onMouseEnter={(e) => { e.currentTarget.style.background = '#8B5CF6'; e.currentTarget.style.color = '#ffffff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#EDE5F5'; e.currentTarget.style.color = '#352052'; }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Sync
          </button>
        )}
      </div>
    </header>
  );
};

export default SuperAdminTopbar;
