import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminNotificationsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [broadcasting, setBroadcasting] = useState(false);
  const [toast, setToast] = useState('');

  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    category: 'Urgent Announcement',
    targetAudience: 'All'
  });

  const [gatewayConfig, setGatewayConfig] = useState({
    smsSenderId: 'EDVORA',
    smsGateway: 'Notify.lk / Dialog Enterprise',
    smsApiKey: '••••••••••••••••••••••••••••',
    smsBalance: '4,850 SMS credits remaining',
    emailSender: 'notifications@edvora.lk',
    smtpHost: 'smtp.mailgun.org'
  });

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, { headers });
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!noticeForm.title || !noticeForm.content) {
      alert('Please enter both title and announcement content.');
      return;
    }

    setBroadcasting(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/notices`, {
        method: 'POST',
        headers,
        body: JSON.stringify(noticeForm)
      });
      const json = await res.json();
      if (json.success) {
        showToast('Institutional notice broadcasted successfully!');
        setNoticeForm({ title: '', content: '', category: 'Urgent Announcement', targetAudience: 'All' });
        fetchData();
      } else {
        alert(json.message || 'Broadcast failed.');
      }
    } catch {
      alert('Network error while broadcasting notice.');
    } finally {
      setBroadcasting(false);
    }
  };

  const notices = data?.notices || [];

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Notifications Hub...</div>;
  }

  return (
    <div style={{ maxWidth: '1000px', paddingBottom: '3rem' }}>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          background: '#059669',
          color: '#ffffff',
          padding: '0.85rem 1.5rem',
          borderRadius: '10px',
          fontWeight: 700,
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          zIndex: 1000
        }}>
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
          Notifications, SMS & Gateway Dispatch
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
          Broadcast instant campus-wide announcements and configure SMS & email delivery gateways.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Broadcast Form (Pure White Card with Soft Lavender border) */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
            📢 Instant Institutional Broadcast
          </h3>
          <form onSubmit={handleBroadcast} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                Announcement Headline *
              </label>
              <input
                type="text"
                placeholder="e.g. Special Holiday Notice / Exam Timetable Release"
                value={noticeForm.title}
                onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                required
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                  Target Audience
                </label>
                <select
                  value={noticeForm.targetAudience}
                  onChange={(e) => setNoticeForm({ ...noticeForm, targetAudience: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
                >
                  <option value="All">All Campus (Everyone)</option>
                  <option value="Students">Students Only</option>
                  <option value="Teachers">Faculty / Teachers Only</option>
                  <option value="Staff">Admins & Staff</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                  Category
                </label>
                <select
                  value={noticeForm.category}
                  onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
                >
                  <option value="Urgent Announcement">🚨 Urgent Announcement</option>
                  <option value="Academic">📚 Academic Update</option>
                  <option value="Examination">📝 Examination Notice</option>
                  <option value="Holiday">🌴 Holiday / Closure</option>
                  <option value="General">ℹ️ General Notice</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                Notice Content *
              </label>
              <textarea
                rows={4}
                placeholder="Type the message to be displayed on student portals and mobile noticeboards..."
                value={noticeForm.content}
                onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                required
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', boxSizing: 'border-box', resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              disabled={broadcasting}
              style={{
                padding: '0.75rem',
                background: '#8B5CF6',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: broadcasting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => { if (!broadcasting) e.currentTarget.style.background = '#6D28D9'; }}
              onMouseLeave={(e) => { if (!broadcasting) e.currentTarget.style.background = '#8B5CF6'; }}
            >
              {broadcasting ? 'Publishing...' : '📡 Broadcast Notice Across Portals'}
            </button>
          </form>
        </div>

        {/* Gateway Settings Card (Pure White with Soft Lavender border) */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
            📱 SMS Gateway & Dispatch Configuration
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                SMS Masking / Sender ID
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#6D28D9', marginTop: '0.2rem' }}>
                {gatewayConfig.smsSenderId}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                Registered with Telecommunications Regulatory Commission (TRCSL)
              </div>
            </div>

            <div style={{ padding: '0.85rem', background: '#F7F4FC', border: '1px solid #EDE5F5', borderRadius: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#352052' }}>SMS Gateway Provider</span>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669', background: '#ECFDF5', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>Connected ✓</span>
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginTop: '0.25rem' }}>
                {gatewayConfig.smsGateway}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700, marginTop: '0.35rem' }}>
                {gatewayConfig.smsBalance}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Email Gateway (SMTP)
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#352052', marginTop: '0.2rem' }}>
                {gatewayConfig.emailSender}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                Relay Host: {gatewayConfig.smtpHost} (SSL/TLS Active)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Broadcasts History */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
          📋 Recent Institutional Broadcasts
        </h3>
        {notices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>
            No recent notices broadcasted.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Headline</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Target Audience</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Category</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Content</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {notices.slice(0, 15).map((n) => (
                <tr key={n._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>{n.title}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{ background: '#EDE5F5', color: '#6D28D9', padding: '0.2rem 0.55rem', borderRadius: '6px', fontWeight: 700, fontSize: '0.74rem' }}>
                      {n.targetAudience || 'All'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>{n.category || 'General'}</td>
                  <td style={{ padding: '1rem 1.1rem', maxWidth: '280px', wordBreak: 'break-word' }}>
                    {n.content ? n.content.slice(0, 80) + '...' : '—'}
                  </td>
                  <td style={{ padding: '1rem 1.1rem', fontSize: '0.76rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                    {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-GB') : 'Recent'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default SuperAdminNotificationsPage;
