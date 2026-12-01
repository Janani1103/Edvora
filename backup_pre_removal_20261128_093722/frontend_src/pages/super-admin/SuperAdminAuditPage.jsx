import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminAuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, { headers });
      const json = await res.json();
      if (json.success) setLogs(json.data.auditLogs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = filter === 'all' ? logs : logs.filter((l) => l.category === filter);

  const categoryColor = (cat) => {
    switch (cat) {
      case 'security': return { bg: '#FFF1F2', text: '#E11D48', border: '#FECDD3' };
      case 'approval': return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
      case 'finance':  return { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' };
      case 'admin':    return { bg: '#EDE5F5', text: '#6D28D9', border: '#DDD2EB' };
      case 'settings': return { bg: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' };
      default:         return { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' };
    }
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Security Audit Trail...</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
          Audit Trail & Security Monitoring
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
          Tamper-evident logs of every admin action, permission change, payment edit, and critical approval.
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {['all', 'security', 'approval', 'finance', 'admin', 'settings'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: filter === f ? '1px solid #8B5CF6' : '1px solid #EDE5F5',
              background: filter === f ? '#EDE5F5' : '#FFFFFF',
              color: filter === f ? '#6D28D9' : '#64748B',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              textTransform: 'capitalize',
              transition: 'all 0.2s ease',
              boxShadow: filter === f ? '0 2px 8px rgba(109, 40, 217, 0.15)' : 'none'
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Logs Table (Pure White card with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        overflowX: 'auto',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
      }}>
        {filteredLogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
            No audit records found in this category.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Category</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Action</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actor</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Details</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const badge = categoryColor(log.category);
                return (
                  <tr key={log._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                    <td style={{ padding: '1rem 1.1rem' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.55rem',
                        borderRadius: '6px',
                        background: badge.bg,
                        color: badge.text,
                        border: `1px solid ${badge.border}`
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: badge.text }} />
                        {log.category?.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.1rem', fontWeight: 700, color: '#352052' }}>{log.action}</td>
                    <td style={{ padding: '1rem 1.1rem' }}>
                      <span style={{ fontWeight: 700, color: '#352052' }}>{log.actorName}</span>
                      <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block' }}>{log.actorRole}</span>
                    </td>
                    <td style={{ padding: '1rem 1.1rem', maxWidth: '300px', wordBreak: 'break-word', color: '#475569' }}>
                      {log.details || '—'}
                    </td>
                    <td style={{ padding: '1rem 1.1rem', fontSize: '0.76rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                      {new Date(log.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default SuperAdminAuditPage;
