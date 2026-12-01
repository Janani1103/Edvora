import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminAttendancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'teachers' | 'students'
  const [searchTerm, setSearchTerm] = useState('');

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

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

  const rawAttendance = data?.attendance || [];

  // Filter attendance records
  const filteredAttendance = rawAttendance.filter((a) => {
    const name = a.userName || a.studentName || a.employeeName || 'Attendee';
    const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'all' ||
      (activeTab === 'teachers' && (a.userModel === 'Employee' || a.role === 'teacher' || a.userRole === 'teacher')) ||
      (activeTab === 'students' && (a.userModel === 'Student' || a.role === 'student' || !a.userModel));
    return matchesSearch && matchesTab;
  });

  const kpis = data?.kpis || {};
  const totalStudents = kpis.totalStudents || 1;
  const totalEmployees = kpis.totalEmployees || 1;

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Attendance Intelligence...</div>;
  }

  return (
    <div style={{ paddingBottom: '3rem' }}>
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
            Attendance Monitoring & Gate Insights
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Real-time biometric, QR scanner and manual attendance records for both students and instructional faculty.
          </p>
        </div>

        <input
          type="text"
          placeholder="Search by name or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: '0.65rem 1rem',
            background: '#FFFFFF',
            border: '1px solid #DDD2EB',
            borderRadius: '10px',
            color: '#352052',
            fontSize: '0.85rem',
            minWidth: '260px',
            boxShadow: '0 2px 6px rgba(36, 16, 68, 0.04)'
          }}
        />
      </div>

      {/* Summary KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2rem'
      }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Active Student Base
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#352052' }}>{totalStudents}</div>
          <div style={{ fontSize: '0.76rem', color: '#059669', marginTop: '0.35rem', fontWeight: 600 }}>Enrolled across active batches</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Faculty & Staff Roster
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#6D28D9' }}>{totalEmployees}</div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.35rem', fontWeight: 600 }}>Teachers, Admins & Support Staff</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Attendance Records Logged
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669' }}>{rawAttendance.length}</div>
          <div style={{ fontSize: '0.76rem', color: '#059669', marginTop: '0.35rem', fontWeight: 600 }}>Total verified check-in entries</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid #EDE5F5', paddingBottom: '0.35rem' }}>
        {[
          { key: 'all', label: 'All Attendance Entries' },
          { key: 'teachers', label: '👨‍🏫 Faculty Attendance' },
          { key: 'students', label: '🎓 Student Gate Check-ins' }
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
              fontSize: '0.85rem',
              cursor: 'pointer',
              borderBottom: activeTab === tab.key ? '2px solid #6D28D9' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Attendance Table */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        {filteredAttendance.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem', color: '#64748B' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>⏱️</div>
            <h3 style={{ color: '#352052', margin: '0 0 0.35rem 0', fontWeight: 800 }}>Attendance System Ready</h3>
            <p style={{ fontSize: '0.84rem', margin: 0 }}>Attendance entries recorded at the gates and by teachers will populate live in this register.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Attendee Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Type / Role</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Date</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>In Time</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Out Time</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttendance.map((a, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>
                    {a.userName || a.studentName || 'Registered Attendee'}
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: '#EDE5F5',
                      color: '#6D28D9'
                    }}>
                      {a.userModel || 'Member'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    {a.date ? new Date(a.date).toLocaleDateString('en-GB') : (a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-GB') : 'Today')}
                  </td>
                  <td style={{ padding: '1rem 1.1rem', fontFamily: 'monospace', fontWeight: 600 }}>{a.inTime || '08:00 AM'}</td>
                  <td style={{ padding: '1rem 1.1rem', fontFamily: 'monospace' }}>{a.outTime || '—'}</td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: '#ECFDF5',
                      color: '#059669',
                      border: '1px solid #A7F3D0'
                    }}>
                      {a.status || 'Present'}
                    </span>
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

export default SuperAdminAttendancePage;
