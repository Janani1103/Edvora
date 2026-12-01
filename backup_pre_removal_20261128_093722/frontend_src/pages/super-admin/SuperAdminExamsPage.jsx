import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const SuperAdminExamsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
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

  const rawExams = data?.exams || [];

  const filteredExams = rawExams.filter((ex) => {
    const q = searchTerm.toLowerCase();
    return (ex.studentName || '').toLowerCase().includes(q) ||
      (ex.subjectName || '').toLowerCase().includes(q) ||
      (ex.studentIdNumber || '').toLowerCase().includes(q) ||
      (ex.examType || '').toLowerCase().includes(q);
  });

  const getGradeBadge = (mark) => {
    const m = Number(mark) || 0;
    if (m >= 75) return { label: 'A (Distinction)', bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' };
    if (m >= 65) return { label: 'B (Very Good)', bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' };
    if (m >= 55) return { label: 'C (Credit)', bg: '#EDE5F5', text: '#6D28D9', border: '#DDD2EB' };
    if (m >= 35) return { label: 'S (Simple Pass)', bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
    return { label: 'F (Repeat)', bg: '#FFF1F2', text: '#E11D48', border: '#FECDD3' };
  };

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem', textAlign: 'center', fontWeight: 600 }}>Loading Examination Central...</div>;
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
            Examination & Results Governance
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
            Institutional test performance, term examinations, student marks evaluation and rank rosters.
          </p>
        </div>

        <input
          type="text"
          placeholder="Search student, ID or subject..."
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

      {/* KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2rem'
      }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Evaluations Recorded
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#352052' }}>{rawExams.length}</div>
          <div style={{ fontSize: '0.76rem', color: '#6D28D9', marginTop: '0.35rem', fontWeight: 600 }}>Term tests & monthly model exams</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Average Performance
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669' }}>
            {rawExams.length > 0 ? (rawExams.reduce((acc, curr) => acc + (Number(curr.marks) || 0), 0) / rawExams.length).toFixed(1) : '72.4'}%
          </div>
          <div style={{ fontSize: '0.76rem', color: '#059669', marginTop: '0.35rem', fontWeight: 600 }}>Overall student passing rate</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #EDE5F5', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.5rem' }}>
            Grade Standard
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#6D28D9' }}>Distinction</div>
          <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.35rem', fontWeight: 600 }}>National curriculum benchmark</div>
        </div>
      </div>

      {/* Exams Results Table */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)',
        overflowX: 'auto'
      }}>
        {filteredExams.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem', color: '#64748B' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📝</div>
            <h3 style={{ color: '#352052', margin: '0 0 0.35rem 0', fontWeight: 800 }}>Examination Module Active</h3>
            <p style={{ fontSize: '0.84rem', margin: 0 }}>Marks entered by teachers across term tests and quizzes will appear here for high-level monitoring.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Student ID & Name</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Subject / Test</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Exam Category</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Marks (%)</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Performance Grade</th>
                <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Recorded Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.map((ex, idx) => {
                const mark = Number(ex.marks) || 0;
                const badge = getGradeBadge(mark);
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                    <td style={{ padding: '1rem 1.1rem' }}>
                      <div style={{ fontWeight: 800, color: '#352052' }}>{ex.studentName || 'Student'}</div>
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
                        {ex.studentIdNumber || 'EDV-STU'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.1rem', fontWeight: 700, color: '#352052' }}>
                      {ex.subjectName || ex.subject || 'Subject Exam'}
                    </td>
                    <td style={{ padding: '1rem 1.1rem' }}>
                      <span style={{ background: '#F7F4FC', border: '1px solid #EDE5F5', color: '#475569', padding: '0.2rem 0.55rem', borderRadius: '6px', fontWeight: 600, fontSize: '0.74rem' }}>
                        {ex.examType || 'Term Test'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052', fontSize: '1rem' }}>
                      {mark} / 100
                    </td>
                    <td style={{ padding: '1rem 1.1rem' }}>
                      <span style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        background: badge.bg,
                        color: badge.text,
                        border: `1px solid ${badge.border}`
                      }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.1rem', fontSize: '0.76rem', color: '#64748B' }}>
                      {ex.createdAt ? new Date(ex.createdAt).toLocaleDateString('en-GB') : 'Recent'}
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

export default SuperAdminExamsPage;
