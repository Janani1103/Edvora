import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminSettingsPage = () => {
  const [form, setForm] = useState({
    instituteName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    admissionFee: 0,
    idCardFee: 500,
    deliveryFee: 150,
    latePaymentNote: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, { headers });
      const json = await res.json();
      if (json.success && json.data.settings) {
        const s = json.data.settings;
        const cfg = s.themeConfig || {};
        const pg = s.landingPageConfig || {};
        setForm({
          instituteName: s.instituteName || '',
          contactEmail: pg.contactEmail || '',
          contactPhone: pg.contactPhone || '',
          address: pg.address || '',
          admissionFee: cfg.admissionFee || 0,
          idCardFee: cfg.idCardFee || 500,
          deliveryFee: cfg.deliveryFee || 150,
          latePaymentNote: cfg.latePaymentNote || ''
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) {
        showToast('Institute policies and settings updated successfully.');
      } else {
        alert(json.message || 'Update failed.');
      }
    } catch {
      alert('Network error.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Settings...</div>;
  }

  return (
    <div style={{ maxWidth: '840px' }}>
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

      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
          Institute Profile & Central Policies
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
          System-wide branding, registration rules, card fees, and student payment policy defaults.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Branding & Profile (Pure White card with Soft Lavender border) */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
            🏛️ Institute Information
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Institute Name</label>
              <input
                type="text"
                value={form.instituteName}
                onChange={(e) => setForm({ ...form, instituteName: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Contact Email</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Contact Phone</label>
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
              />
            </div>
          </div>
        </div>

        {/* Central Fee Policies (Pure White card with Soft Lavender border) */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid #EDE5F5',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
        }}>
          <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.05rem', color: '#352052', fontWeight: 800 }}>
            💳 Fee Policies & Charging Defaults
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Default Admission Fee (LKR)</label>
              <input
                type="number"
                value={form.admissionFee}
                onChange={(e) => setForm({ ...form, admissionFee: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Student ID Card Fee (LKR)</label>
              <input
                type="number"
                value={form.idCardFee}
                onChange={(e) => setForm({ ...form, idCardFee: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Delivery Fee (LKR)</label>
              <input
                type="number"
                value={form.deliveryFee}
                onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
                style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 700, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ marginTop: '1.25rem' }}>
            <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>Late Payment Notice / Receipt Footer Note</label>
            <textarea
              rows={3}
              value={form.latePaymentNote}
              onChange={(e) => setForm({ ...form, latePaymentNote: e.target.value })}
              placeholder="e.g. Please ensure tuition fees are settled prior to the 10th of every month."
              style={{ width: '100%', padding: '0.65rem 0.8rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', boxSizing: 'border-box', resize: 'vertical' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '0.75rem 1.75rem',
              background: '#8B5CF6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.9rem',
              cursor: saving ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { if (!saving) e.currentTarget.style.background = '#6D28D9'; }}
            onMouseLeave={(e) => { if (!saving) e.currentTarget.style.background = '#8B5CF6'; }}
          >
            {saving ? 'Saving...' : 'Save Institute Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SuperAdminSettingsPage;
