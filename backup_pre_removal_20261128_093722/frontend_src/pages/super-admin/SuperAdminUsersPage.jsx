import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminUsersPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('teachers'); // 'teachers' | 'students' | 'admins'
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState('');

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

  // Handle User Status Toggle
  const handleToggleStatus = async (type, id, currentStatus) => {
    const nextStatus = currentStatus === 'Active' || currentStatus === 'active' ? 'Inactive' : 'Active';
    if (!window.confirm(`Are you sure you want to change user status to ${nextStatus}?`)) return;

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/users/${type}/${id}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status: type === 'teacher' || type === 'admin' ? nextStatus.toLowerCase() : nextStatus })
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message || 'Status updated successfully.');
        fetchData();
      } else {
        alert(json.message || 'Update failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  const teachers = data?.teachers || [];
  const students = data?.students || [];
  const admins = data?.admins || [];

  // Filtered lists
  const filterList = (list, keys) => {
    if (!searchTerm.trim()) return list;
    const q = searchTerm.toLowerCase();
    return list.filter((item) =>
      keys.some((k) => (item[k] || '').toString().toLowerCase().includes(q))
    );
  };

  const filteredTeachers = filterList(teachers, ['name', 'email', 'role', 'phone', 'mobile']);
  const filteredStudents = filterList(students, ['name', 'studentId', 'email', 'mobile', 'grade', 'stream']);
  const filteredAdmins = filterList(admins, ['name', 'email', 'role']);

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading User Directory...</div>;
  }

  return (
    <div style={{ paddingBottom: '3rem' }}>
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
            User Management Directory
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Unified directory for Teachers, Students & Administrators with account lifecycle controls.
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative', minWidth: '280px' }}>
          <input
            type="text"
            placeholder="Search by name, ID, email or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.65rem 1rem',
              background: '#FFFFFF',
              border: '1px solid #DDD2EB',
              borderRadius: '10px',
              color: '#352052',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
              boxShadow: '0 2px 6px rgba(36, 16, 68, 0.04)'
            }}
          />
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '2px solid #EDE5F5',
        marginBottom: '1.5rem',
        paddingBottom: '0.35rem'
      }}>
        {[
          { key: 'teachers', label: '👨‍🏫 Teachers & Staff', count: teachers.length },
          { key: 'students', label: '🎓 Students Directory', count: students.length },
          { key: 'admins', label: '🛡️ Admin Accounts', count: admins.length }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '0.65rem 1.25rem',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === tab.key ? '#EDE5F5' : 'transparent',
              color: activeTab === tab.key ? '#6D28D9' : '#64748B',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderBottom: activeTab === tab.key ? '2px solid #6D28D9' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.label}
            <span style={{
              fontSize: '0.72rem',
              padding: '0.12rem 0.5rem',
              borderRadius: '9999px',
              background: activeTab === tab.key ? '#6D28D9' : '#EDE5F5',
              color: activeTab === tab.key ? '#FFFFFF' : '#475569'
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Table Card (Pure White with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        {/* Teachers Tab */}
        {activeTab === 'teachers' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Teacher Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Role</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Email Address</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Phone</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Account Status</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.map((t) => (
                <tr key={t._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>{t.name}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{ background: '#EDE5F5', color: '#6D28D9', padding: '0.2rem 0.55rem', borderRadius: '6px', fontWeight: 700, fontSize: '0.74rem' }}>
                      {t.role || 'Teacher'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>{t.email || '—'}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>{t.phone || t.mobile || '—'}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: t.status === 'active' ? '#ECFDF5' : '#FFF1F2',
                      color: t.status === 'active' ? '#059669' : '#E11D48',
                      border: t.status === 'active' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                    }}>
                      {t.status || 'active'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <button
                      onClick={() => handleToggleStatus('teacher', t._id, t.status)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        background: t.status === 'active' ? '#FFF1F2' : '#ECFDF5',
                        color: t.status === 'active' ? '#E11D48' : '#059669',
                        border: `1px solid ${t.status === 'active' ? '#FECDD3' : '#A7F3D0'}`,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700
                      }}
                    >
                      {t.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Student ID & Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Grade / Stream</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Mobile</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Guardian</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Card Type</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s) => (
                <tr key={s._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <div style={{ fontWeight: 800, color: '#352052' }}>{s.name}</div>
                    <span style={{
                      display: 'inline-block',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      color: '#6D28D9',
                      background: '#EDE5F5',
                      padding: '0.1rem 0.45rem',
                      borderRadius: '4px',
                      fontSize: '0.76rem',
                      marginTop: '0.2rem'
                    }}>
                      {s.studentId}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <div style={{ fontWeight: 600, color: '#352052' }}>{s.grade || '—'}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.stream || ''}</div>
                  </td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 600 }}>{s.mobile || s.whatsappNumber || '—'}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <div>{s.guardianName || '—'}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.guardianTelephone || ''}</div>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: s.cardType === 'Free Card' ? '#ECFDF5' : '#FEF3C7',
                      color: s.cardType === 'Free Card' ? '#059669' : '#B45309',
                      border: s.cardType === 'Free Card' ? '1px solid #A7F3D0' : '1px solid #FDE68A'
                    }}>
                      {s.cardType || 'Full Card'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: s.registrationStatus === 'Active' ? '#ECFDF5' : '#FFF1F2',
                      color: s.registrationStatus === 'Active' ? '#059669' : '#E11D48',
                      border: s.registrationStatus === 'Active' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                    }}>
                      {s.registrationStatus || 'Active'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <button
                      onClick={() => handleToggleStatus('student', s._id, s.registrationStatus)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        background: s.registrationStatus === 'Active' ? '#FFF1F2' : '#ECFDF5',
                        color: s.registrationStatus === 'Active' ? '#E11D48' : '#059669',
                        border: `1px solid ${s.registrationStatus === 'Active' ? '#FECDD3' : '#A7F3D0'}`,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.76rem',
                        fontWeight: 700
                      }}
                    >
                      {s.registrationStatus === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Admins Tab */}
        {activeTab === 'admins' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Admin Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Email Address</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Role</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmins.map((a) => (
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
                        onClick={() => handleToggleStatus('admin', a._id, a.status)}
                        style={{
                          padding: '0.35rem 0.75rem',
                          background: a.status === 'active' ? '#FFF1F2' : '#ECFDF5',
                          color: a.status === 'active' ? '#E11D48' : '#059669',
                          border: `1px solid ${a.status === 'active' ? '#FECDD3' : '#A7F3D0'}`,
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.76rem',
                          fontWeight: 700
                        }}
                      >
                        {a.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    )}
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

export default SuperAdminUsersPage;
