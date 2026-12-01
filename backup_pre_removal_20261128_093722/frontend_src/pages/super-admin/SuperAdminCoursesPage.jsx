import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const fmtLKR = (n) => `LKR ${(Number(n) || 0).toLocaleString()}`;

const SuperAdminCoursesPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState('All');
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

  const subjects = data?.subjects || [];
  const topSubjects = data?.topSubjects || [];

  // Filter subjects
  const filteredSubjects = subjects.filter((s) => {
    const matchesSearch = (s.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.conductedBy?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = selectedGrade === 'All' || (s.grade || '').toString() === selectedGrade;
    return matchesSearch && matchesGrade;
  });

  const grades = ['All', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11 (O/L)', 'Grade 12 (A/L)', 'Grade 13 (A/L)'];

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Course Management...</div>;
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
            Course & Subject Management
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Master curriculum tree, subject pricing, grades/streams and conducting instructors.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search courses or teachers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              padding: '0.65rem 1rem',
              background: '#FFFFFF',
              border: '1px solid #DDD2EB',
              borderRadius: '10px',
              color: '#352052',
              fontSize: '0.85rem',
              boxShadow: '0 2px 6px rgba(36, 16, 68, 0.04)'
            }}
          />
        </div>
      </div>

      {/* Grade Filter Pills */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.35rem' }}>
        {grades.map((g) => (
          <button
            key={g}
            onClick={() => setSelectedGrade(g)}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              border: selectedGrade === g ? '1px solid #8B5CF6' : '1px solid #EDE5F5',
              background: selectedGrade === g ? '#EDE5F5' : '#FFFFFF',
              color: selectedGrade === g ? '#6D28D9' : '#64748B',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease'
            }}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Top Performing Subjects Row */}
      {topSubjects.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem'
        }}>
          {topSubjects.slice(0, 4).map((ts, idx) => (
            <div key={idx} style={{
              background: '#FFFFFF',
              border: '1px solid #EDE5F5',
              borderRadius: '14px',
              padding: '1.25rem',
              boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                  Rank #{idx + 1}
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#6D28D9', background: '#EDE5F5', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                  {ts.studentCount} Students
                </span>
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#352052', marginBottom: '0.2rem' }}>
                {ts.name}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                Conducted by: <strong>{ts.teacherName || 'Faculty'}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Subjects Table (Pure White Card with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Course / Subject Name</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Category / Stream</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Conducted By</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Monthly Fee</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Duration / Day</th>
              <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredSubjects.map((s) => (
              <tr key={s._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                <td style={{ padding: '1rem 1.1rem' }}>
                  <div style={{ fontWeight: 800, color: '#352052', fontSize: '0.92rem' }}>{s.name}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.description ? s.description.slice(0, 50) + '...' : 'Standard Course'}</div>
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
                    {s.category || 'General'}
                  </span>
                </td>
                <td style={{ padding: '1rem 1.1rem', fontWeight: 600, color: '#352052' }}>
                  {s.conductedBy?.name || s.teacherName || 'Faculty Assigned'}
                </td>
                <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#6D28D9' }}>
                  {fmtLKR(s.price || 0)}
                </td>
                <td style={{ padding: '1rem 1.1rem' }}>{s.duration || s.day || 'Weekly'}</td>
                <td style={{ padding: '1rem 1.1rem' }}>
                  <span style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    background: s.status !== 'inactive' ? '#ECFDF5' : '#FFF1F2',
                    color: s.status !== 'inactive' ? '#059669' : '#E11D48',
                    border: s.status !== 'inactive' ? '1px solid #A7F3D0' : '1px solid #FECDD3'
                  }}>
                    {s.status || 'Active'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SuperAdminCoursesPage;
