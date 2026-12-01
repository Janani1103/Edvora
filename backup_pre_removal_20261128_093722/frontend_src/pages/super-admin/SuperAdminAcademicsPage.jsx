import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Layers,
  BookOpen,
  Calendar,
  Languages,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  FileText,
  Clock,
  TrendingUp,
  Download,
  Search,
  Filter
} from 'lucide-react';

const SuperAdminAcademicsPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'dashboard';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 3.2 Grades State
  const [grades, setGrades] = useState([
    { id: 'GR-10', name: 'Grade 10 (Ordinary Level Foundation)', code: 'G10', subjectsCount: 8, studentsCount: 224, status: 'Active' },
    { id: 'GR-11', name: 'Grade 11 (O/L Examination Batch)', code: 'G11', subjectsCount: 9, studentsCount: 286, status: 'Active' },
    { id: 'GR-12', name: 'Grade 12 (A/L Advanced Level Year 1)', code: 'G12', subjectsCount: 14, studentsCount: 312, status: 'Active' },
    { id: 'GR-13', name: 'Grade 13 (A/L Advanced Level Final Year)', code: 'G13', subjectsCount: 14, studentsCount: 257, status: 'Active' }
  ]);

  // Sub-tab 3.3 Subjects State
  const [subjects, setSubjects] = useState([
    { id: 'SUB-01', name: 'Combined Mathematics', code: 'CMATH-101', category: 'A/L Physical Science', grade: 'Grade 12 & 13', medium: 'Sinhala & English', teacher: 'Prof. K. Senanayake', fee: 'LKR 4,500', status: 'Active' },
    { id: 'SUB-02', name: 'Physics Theory & Revision', code: 'PHY-102', category: 'A/L Science', grade: 'Grade 12 & 13', medium: 'Sinhala & English', teacher: 'Dr. Nihal Perera', fee: 'LKR 4,500', status: 'Active' },
    { id: 'SUB-03', name: 'Chemistry Theory & Practicals', code: 'CHEM-103', category: 'A/L Science', grade: 'Grade 12 & 13', medium: 'Sinhala', teacher: 'Mr. Dilshan Silva', fee: 'LKR 4,200', status: 'Active' },
    { id: 'SUB-04', name: 'Information & Communication Tech (ICT)', code: 'ICT-104', category: 'General & Technology', grade: 'Grade 10 - 13', medium: 'English & Sinhala', teacher: 'Ms. Anusha Fernando', fee: 'LKR 3,800', status: 'Active' },
    { id: 'SUB-05', name: 'Business Studies & Accounting', code: 'ACC-105', category: 'A/L Commerce', grade: 'Grade 12 & 13', medium: 'Sinhala', teacher: 'Mr. Kasun Rajapaksha', fee: 'LKR 4,000', status: 'Active' }
  ]);

  // Sub-tab 3.5 Syllabus Management State
  const [syllabusList, setSyllabusList] = useState([
    { id: 'SYL-01', subject: 'Combined Mathematics', grade: 'Grade 12', units: 14, topics: 42, completion: 78, teacher: 'Prof. K. Senanayake', status: 'In Progress' },
    { id: 'SYL-02', subject: 'Physics', grade: 'Grade 12', units: 10, topics: 35, completion: 82, teacher: 'Dr. Nihal Perera', status: 'In Progress' },
    { id: 'SYL-03', subject: 'Chemistry', grade: 'Grade 12', units: 12, topics: 38, completion: 74, teacher: 'Mr. Dilshan Silva', status: 'In Progress' },
    { id: 'SYL-04', subject: 'ICT', grade: 'Grade 11', units: 8, topics: 24, completion: 92, teacher: 'Ms. Anusha Fernando', status: 'Near Completion' }
  ]);

  // Sub-tab 3.6 Academic Calendar Events
  const [calendarEvents, setCalendarEvents] = useState([
    { id: 'EV-01', title: '1st Term Summative Examination', date: '2026-03-20', type: 'Examination', branch: 'All Branches', deadline: 'Mandatory' },
    { id: 'EV-02', title: 'National New Year Academic Holiday', date: '2026-04-10 to 2026-04-18', type: 'Institute Holiday', branch: 'All Branches', deadline: 'Closed' },
    { id: 'EV-03', title: 'A/L 2026 Science Practical Workshop', date: '2026-05-04', type: 'Special Workshop', branch: 'Colombo Main Campus', deadline: 'Registration Open' },
    { id: 'EV-04', title: 'Mid-Year Mock Paper Assessment', date: '2026-06-15', type: 'Examination', branch: 'All Branches', deadline: 'Upcoming' }
  ]);

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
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
            Parent Tab 03
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            3. Academic Management (Master Curriculum Governance)
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Manage educational levels, subject catalogs, programs, syllabus progression, and instructional mediums.
          </p>
        </div>

        <button
          onClick={() => showNotification('Quick Academic Entity wizard opened')}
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
          <Plus size={15} /> Add Academic Subject / Course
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
          { id: 'dashboard', label: '3.1 Academic Dashboard', icon: GraduationCap },
          { id: 'grades', label: '3.2 Grades & Levels', icon: Layers },
          { id: 'subjects', label: '3.3 Subjects', icon: BookOpen },
          { id: 'courses', label: '3.4 Courses & Programs', icon: BookOpen },
          { id: 'syllabus', label: '3.5 Syllabus Management', icon: FileText },
          { id: 'calendar', label: '3.6 Academic Calendar', icon: Calendar },
          { id: 'mediums', label: '3.7 Medium Management', icon: Languages }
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

      {/* 3.1 Academic Dashboard */}
      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.15rem' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>TOTAL GRADES</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.2rem 0' }}>4 Levels</div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>Grade 10 to Grade 13 (A/L)</div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>ACTIVE SUBJECTS</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#7C3AED', margin: '0.2rem 0' }}>{subjects.length} Subjects</div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>Curriculum active</div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>ACTIVE ACADEMIC YEAR</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', margin: '0.2rem 0' }}>2026 AY</div>
              <div style={{ fontSize: '0.74rem', color: '#059669' }}>Term 1 In Progress</div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>SYLLABUS PROGRESSION</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0284C7', margin: '0.2rem 0' }}>81.5%</div>
              <div style={{ fontSize: '0.74rem', color: '#0284C7' }}>On track against target dates</div>
            </div>
          </div>

          {/* Details Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Students by Grade Level</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {grades.map((g) => (
                  <div key={g.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600 }}>{g.name}</span>
                      <strong style={{ color: '#3730A3' }}>{g.studentsCount} Students</strong>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#EEF2FF', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${(g.studentsCount / 350) * 100}%`, height: '100%', background: '#3730A3', borderRadius: '999px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Curriculum Completion Overview</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {syllabusList.map((s) => (
                  <div key={s.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600 }}>{s.subject} ({s.grade})</span>
                      <strong style={{ color: '#059669' }}>{s.completion}%</strong>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#ECFDF5', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${s.completion}%`, height: '100%', background: '#10B981', borderRadius: '999px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3.2 Grades & Levels */}
      {activeTab === 'grades' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Grades & Educational Levels</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Configure grade tiers, codes, and subject capacities.</p>
            </div>
            <button
              onClick={() => showNotification('Grade creation modal opened')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Grade Level
            </button>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Grade ID</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Grade Name</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Grade Code</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Number of Subjects</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Enrolled Students</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {grades.map((g) => (
                  <tr key={g.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{g.id}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>{g.name}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{g.code}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{g.subjectsCount} Subjects</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{g.studentsCount}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#ECFDF5', color: '#059669', padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {g.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <button style={{ background: '#EEF2FF', border: 'none', color: '#3730A3', padding: '0.35rem 0.65rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}>
                        Edit Grade
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.3 Subjects */}
      {activeTab === 'subjects' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Active Subjects Catalog</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Subjects, categories, teachers in charge and fee structures.</p>
            </div>
            <button
              onClick={() => showNotification('Subject creation wizard opened')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Subject
            </button>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Code</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Subject Name</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Category</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Target Grade</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Medium</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Teacher in Charge</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Monthly Fee</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{s.code}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0F172A' }}>{s.name}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{s.category}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{s.grade}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{s.medium}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#334155', fontWeight: 600 }}>{s.teacher}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#059669' }}>{s.fee}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#ECFDF5', color: '#059669', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.4 Courses & Programs */}
      {activeTab === 'courses' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Courses, Special Programs & Masterclasses</h3>
          <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.82rem', color: '#64748B' }}>Comprehensive programs with modules, lessons, online access, and certificates.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {subjects.map((c) => (
              <div key={c.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>{c.category}</span>
                <h4 style={{ margin: '0.5rem 0 0.25rem 0', color: '#0F172A', fontSize: '1.05rem' }}>{c.name}</h4>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '0.5rem' }}>By {c.teacher}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontWeight: 700, color: '#059669' }}>{c.fee} / month</span>
                  <span style={{ fontWeight: 600, color: '#3730A3' }}>Enrolled: 180+</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3.5 Syllabus Management */}
      {activeTab === 'syllabus' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Syllabus Coverage & Unit Milestones</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Track lesson progress, completed topics, and learning objectives.</p>
            </div>
            <button
              onClick={() => showNotification('Syllabus update recorded')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Syllabus Unit
            </button>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Subject</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Grade</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Curriculum Units</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Total Topics</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Teacher Assigned</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Completion %</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {syllabusList.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0F172A' }}>{s.subject}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{s.grade}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{s.units} Units</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{s.topics} Topics</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{s.teacher}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '80px', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${s.completion}%`, height: '100%', background: '#3730A3', borderRadius: '999px' }} />
                        </div>
                        <span style={{ fontWeight: 700, color: '#3730A3', fontSize: '0.78rem' }}>{s.completion}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.6 Academic Calendar */}
      {activeTab === 'calendar' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Academic Master Calendar (Year 2026)</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Exams, deadlines, holidays, and workshops.</p>
            </div>
            <button
              onClick={() => showNotification('Calendar event creator opened')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Event
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {calendarEvents.map((ev) => (
              <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.25rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.5rem', borderRadius: '8px' }}>
                    <Calendar size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{ev.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Date: {ev.date} · Type: {ev.type} · Scope: {ev.branch}
                    </div>
                  </div>
                </div>
                <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700 }}>
                  {ev.deadline}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3.7 Medium Management */}
      {activeTab === 'mediums' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Instructional Medium Management</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#3730A3' }}>Sinhala Medium</h4>
              <p style={{ fontSize: '0.82rem', color: '#64748B' }}>Primary national curriculum stream.</p>
              <div style={{ fontSize: '0.82rem', marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div>Students: <strong>720 Enrolled</strong></div>
                <div>Subjects: <strong>14 Active</strong></div>
                <div>Pass Rate: <strong>90.2%</strong></div>
              </div>
            </div>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#7C3AED' }}>English Medium</h4>
              <p style={{ fontSize: '0.82rem', color: '#64748B' }}>Bilingual and International stream.</p>
              <div style={{ fontSize: '0.82rem', marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div>Students: <strong>265 Enrolled</strong></div>
                <div>Subjects: <strong>10 Active</strong></div>
                <div>Pass Rate: <strong>92.8%</strong></div>
              </div>
            </div>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#059669' }}>Tamil Medium</h4>
              <p style={{ fontSize: '0.82rem', color: '#64748B' }}>Regional and national Tamil curriculum.</p>
              <div style={{ fontSize: '0.82rem', marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div>Students: <strong>94 Enrolled</strong></div>
                <div>Subjects: <strong>6 Active</strong></div>
                <div>Pass Rate: <strong>88.4%</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminAcademicsPage;
