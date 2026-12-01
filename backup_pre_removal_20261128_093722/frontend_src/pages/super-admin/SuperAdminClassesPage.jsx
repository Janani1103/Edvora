import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminClassesPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState('All');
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

  const classes = data?.classes || [];

  const daysOfWeek = ['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const filteredClasses = classes.filter((c) => {
    const matchesSearch = (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.subjectId?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.teacherId?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.hall || c.location || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDay = selectedDay === 'All' || (c.day || '').toLowerCase() === selectedDay.toLowerCase();
    return matchesSearch && matchesDay;
  });

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Class Management...</div>;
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
            Class & Timetable Master Control
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Master institutional schedules, hall allocations, batches, and live class session links.
          </p>
        </div>

        <input
          type="text"
          placeholder="Search class, teacher or hall..."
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

      {/* Day Filter Bar */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.35rem' }}>
        {daysOfWeek.map((day) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            style={{
              padding: '0.45rem 1rem',
              borderRadius: '8px',
              border: selectedDay === day ? '1px solid #8B5CF6' : '1px solid #EDE5F5',
              background: selectedDay === day ? '#EDE5F5' : '#FFFFFF',
              color: selectedDay === day ? '#6D28D9' : '#64748B',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease'
            }}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Classes Table (Pure White Card with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        {filteredClasses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
            No scheduled classes found matching this filter.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Class / Batch Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Subject</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Assigned Instructor</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Schedule (Day & Time)</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Hall / Location</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Type</th>
              </tr>
            </thead>
            <tbody>
              {filteredClasses.map((c) => (
                <tr key={c._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <div style={{ fontWeight: 800, color: '#352052', fontSize: '0.92rem' }}>
                      {c.name || `${c.subjectId?.name || 'Class'} (${c.day || 'Weekly'})`}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Batch: {c.batch || '2025/2026 Batch'}</div>
                  </td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 700, color: '#6D28D9' }}>
                    {c.subjectId?.name || 'Assigned Subject'}
                  </td>
                  <td style={{ padding: '1rem 1.1rem', fontWeight: 600, color: '#352052' }}>
                    {c.teacherId?.name || 'Assigned Faculty'}
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <div style={{ fontWeight: 700, color: '#352052' }}>{c.day || 'TBD'}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      {c.startTime && c.endTime ? `${c.startTime} - ${c.endTime}` : (c.time || 'Schedule set')}
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: '#F7F4FC',
                      color: '#352052',
                      border: '1px solid #EDE5F5'
                    }}>
                      🏛️ {c.hall || c.location || 'Main Auditorium'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.1rem' }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      background: c.classType === 'Online' ? '#EFF6FF' : '#ECFDF5',
                      color: c.classType === 'Online' ? '#2563EB' : '#059669',
                      border: c.classType === 'Online' ? '1px solid #BFDBFE' : '1px solid #A7F3D0'
                    }}>
                      {c.classType || 'Physical'}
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

export default SuperAdminClassesPage;
