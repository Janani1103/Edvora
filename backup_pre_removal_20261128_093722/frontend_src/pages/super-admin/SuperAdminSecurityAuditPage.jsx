import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Activity,
  UserCheck,
  AlertTriangle,
  Lock,
  Clock,
  Search,
  Filter,
  Download,
  Terminal,
  ShieldAlert
} from 'lucide-react';
import API_CONFIG from '../../config/api';

const SuperAdminSecurityAuditPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'activities';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 17.1 Activity Logs
  const [logs, setLogs] = useState([
    { id: 'LOG-101', user: 'Owner / Super Admin', action: 'Created new institute branch [Gampaha Branch]', module: 'INSTITUTE', time: '10 minutes ago', ip: '112.134.192.45', status: 'Success' },
    { id: 'LOG-102', user: 'Finance Officer (K. Senanayake)', action: 'Verified bank payment slip for Student STU-1082 (LKR 4,500)', module: 'FINANCE', time: '24 minutes ago', ip: '192.248.45.12', status: 'Success' },
    { id: 'LOG-103', user: 'Academic Coordinator', action: 'Published Grade 12 Physics Theory Exam Paper', module: 'EXAM', time: '1 hour ago', ip: '175.157.88.23', status: 'Success' },
    { id: 'LOG-104', user: 'System Automated Daemon', action: 'Automated database cloud backup created & verified', module: 'BACKUP', time: '6 hours ago', ip: '127.0.0.1 (Internal)', status: 'Success' },
    { id: 'LOG-105', user: 'Unknown IP', action: 'Failed Admin Password Login Attempt (4 consecutive attempts)', module: 'SECURITY', time: '14 hours ago', ip: '45.132.89.120', status: 'Blocked' }
  ]);

  // Sub-tab 17.5 Active Sessions
  const [sessions, setSessions] = useState([
    { id: 'SESS-01', user: 'Super Admin (Owner)', device: 'MacBook Pro · Chrome 122', ip: '112.134.192.45', loginTime: 'Today at 08:30 AM', lastActive: 'Just now', status: 'Current Session' },
    { id: 'SESS-02', user: 'Academic Lead (Dr. Nihal)', device: 'Windows 11 · Edge', ip: '192.248.45.12', loginTime: 'Today at 09:15 AM', lastActive: '12m ago', status: 'Active' },
    { id: 'SESS-03', user: 'Colombo Branch Cashier', device: 'Ubuntu Linux · Firefox', ip: '175.157.88.23', loginTime: 'Today at 07:45 AM', lastActive: '5m ago', status: 'Active' }
  ]);

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleTerminate = (id) => {
    setSessions(sessions.filter((s) => s.id !== id));
    showNotification(`Session ${id} revoked and terminated immediately.`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '1.5rem 1.75rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#3730A3',
            background: '#EEF2FF',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            border: '1px solid #C7D2FE'
          }}>
            Parent Tab 17
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            17. Security & Comprehensive Audit Governance
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Complete immutable audit trail: Financial modifications, mark updates, active user sessions & threat mitigation.
          </p>
        </div>

        <button
          onClick={() => showNotification('Audit trail downloaded in CSV format.')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#3730A3',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(55, 48, 163, 0.25)'
          }}
        >
          <Download size={15} /> Export Audit Log
        </button>
      </div>

      {toast && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '0.85rem 1.25rem', borderRadius: '8px', fontSize: '0.86rem', fontWeight: 600 }}>
          {toast}
        </div>
      )}

      {/* Sub-tabs Navigation */}
      <div style={{
        display: 'flex',
        gap: '0.4rem',
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '0.4rem',
        overflowX: 'auto'
      }}>
        {[
          { id: 'activities', label: '17.1 Activity Logs', icon: Activity },
          { id: 'login-history', label: '17.2 Login History', icon: UserCheck },
          { id: 'audit-trail', label: '17.3 Immutable Audit Trail', icon: Terminal },
          { id: 'failed-logins', label: '17.4 Failed Login Attempts', icon: ShieldAlert },
          { id: 'sessions', label: '17.5 Session Management', icon: Lock },
          { id: 'monitoring', label: '17.6 Threat Monitoring', icon: ShieldCheck }
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: isActive ? '#3730A3' : 'transparent',
                color: isActive ? '#FFFFFF' : '#64748B',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 17.1 Activity Logs */}
      {activeTab === 'activities' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>User Actor</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Action Description</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Module</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Timestamp</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>IP Address</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0F172A' }}>{l.user}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>{l.action}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>
                        {l.module}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B', whiteSpace: 'nowrap' }}>{l.time}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B', fontFamily: 'monospace' }}>{l.ip}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: l.status === 'Success' ? '#ECFDF5' : '#FEF2F2',
                        color: l.status === 'Success' ? '#059669' : '#DC2626'
                      }}>
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 17.5 Session Management */}
      {activeTab === 'sessions' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Active Administrative & Staff Sessions</h3>
          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>User</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Device & Client</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>IP Address</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Login Time</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Last Activity</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0F172A' }}>{s.user}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{s.device}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B', fontFamily: 'monospace' }}>{s.ip}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{s.loginTime}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#059669', fontWeight: 600 }}>{s.lastActive}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {s.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      {s.status !== 'Current Session' && (
                        <button
                          onClick={() => handleTerminate(s.id)}
                          style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '0.35rem 0.65rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Revoke Session
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminSecurityAuditPage;
