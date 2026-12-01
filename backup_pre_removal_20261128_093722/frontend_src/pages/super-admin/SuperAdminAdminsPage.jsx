import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminAdminsPage = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin', phone: '' });
  const [toast, setToast] = useState('');

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchAdmins = useCallback(async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, { headers });
      const json = await res.json();
      if (json.success) setAdmins(json.data.admins || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      alert('Please fill all required fields');
      return;
    }

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/admins`, {
        method: 'POST',
        headers,
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) {
        showToast('Admin account created successfully.');
        setShowModal(false);
        setForm({ name: '', email: '', password: '', role: 'admin', phone: '' });
        fetchAdmins();
      } else {
        alert(json.message || 'Creation failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  const toggleStatus = async (admin) => {
    const newStatus = admin.status === 'active' ? 'inactive' : 'active';
    if (!window.confirm(`Are you sure you want to ${newStatus === 'inactive' ? 'deactivate' : 'activate'} ${admin.name}?`)) return;

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/admins/${admin._id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status: newStatus })
      });
      const json = await res.json();
      if (json.success) {
        showToast(`Admin account ${newStatus}.`);
        fetchAdmins();
      }
    } catch {
      alert('Network error.');
    }
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Admin Accounts...</div>;
  }

  return (
    <div>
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
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.75rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
            Admin & Staff Access Governance
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Manage who has administrative privileges, suspend accounts, and control system access.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: '0.65rem 1.25rem',
            background: '#8B5CF6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = '#8B5CF6'; }}
        >
          + Create Admin Account
        </button>
      </div>

      {/* Table (Pure White Card with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        overflowX: 'auto',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Name</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Email</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Role</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>{a.name}</td>
                <td style={{ padding: '1rem 1.1rem' }}>{a.email}</td>
                <td style={{ padding: '1rem 1.1rem' }}>
                  <span style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    background: a.role === 'super_admin' ? '#EDE5F5' : '#EFF6FF',
                    color: a.role === 'super_admin' ? '#6D28D9' : '#2563EB',
                    border: a.role === 'super_admin' ? '1px solid #DDD2EB' : '1px solid #BFDBFE'
                  }}>
                    {a.role === 'super_admin' ? '👑 Super Admin' : 'Admin'}
                  </span>
                </td>
                <td style={{ padding: '1rem 1.1rem' }}>
                  <span style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    background: a.status === 'active' ? '#ECFDF5' : '#FFF1F2',
                    color: a.status === 'active' ? '#059669' : '#E11D48',
                    border: a.status === 'active' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                  }}>
                    {a.status}
                  </span>
                </td>
                <td style={{ padding: '1rem 1.1rem' }}>
                  {a.role !== 'super_admin' && (
                    <button
                      onClick={() => toggleStatus(a)}
                      style={{
                        padding: '0.4rem 0.85rem',
                        background: a.status === 'active' ? '#FFF1F2' : '#ECFDF5',
                        color: a.status === 'active' ? '#E11D48' : '#059669',
                        border: `1px solid ${a.status === 'active' ? '#FECDD3' : '#A7F3D0'}`,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {a.status === 'active' ? 'Suspend Account' : 'Reactivate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(36, 16, 68, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #EDE5F5',
            borderRadius: '16px',
            padding: '2rem',
            width: '100%',
            maxWidth: '460px',
            boxShadow: '0 20px 50px rgba(36, 16, 68, 0.25)'
          }}>
            <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.25rem', color: '#352052', fontWeight: 800 }}>Create Admin Account</h3>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>Password (min 6 chars)</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', background: '#FFFFFF', border: '1px solid #DDD2EB', borderRadius: '8px', color: '#352052', fontWeight: 600, boxSizing: 'border-box' }}
                >
                  <option value="admin">Regular Admin (Teacher/Staff)</option>
                  <option value="super_admin">Super Admin (Owner)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '0.6rem 1.15rem', background: '#FFFFFF', border: '1px solid #DDD2EB', color: '#475569', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.6rem 1.35rem', background: '#8B5CF6', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)' }}
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminAdminsPage;
