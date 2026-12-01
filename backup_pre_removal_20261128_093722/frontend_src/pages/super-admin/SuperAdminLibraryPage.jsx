import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Library,
  Book,
  FileText,
  FileCheck,
  FolderTree,
  Download,
  Plus,
  Eye,
  Search,
  Filter
} from 'lucide-react';

const SuperAdminLibraryPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'digital-library';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 12.2 E-Books
  const [ebooks, setEbooks] = useState([
    { id: 'EB-01', title: 'Comprehensive Combined Mathematics Vol. I', author: 'Prof. K. Senanayake', publisher: 'Edvora Academic Press', year: '2025', language: 'Sinhala & English', downloads: 1420, access: 'Enrolled Students' },
    { id: 'EB-02', title: 'Advanced Level Physics Practical Guide & Formulas', author: 'Dr. Nihal Perera', publisher: 'Edvora Science Bureau', year: '2025', language: 'Sinhala', downloads: 1180, access: 'Enrolled Students' },
    { id: 'EB-03', title: 'Organic Chemistry Reactions & Mechanisms Masterbook', author: 'Mr. Dilshan Silva', publisher: 'Edvora Publishing', year: '2024', language: 'Sinhala', downloads: 960, access: 'Enrolled Students' }
  ]);

  // Sub-tab 12.4 Past Papers
  const [pastPapers, setPastPapers] = useState([
    { id: 'PP-01', year: '2025', subject: 'Combined Mathematics', grade: 'Grade 13 (A/L)', type: 'National G.C.E. A/L Paper', scheme: 'Complete Marking Scheme Available', downloads: 2150 },
    { id: 'PP-02', year: '2025', subject: 'Physics', grade: 'Grade 13 (A/L)', type: 'Institute Model Term Exam', scheme: 'Detailed Step-by-Step Video Solution', downloads: 1840 },
    { id: 'PP-03', year: '2024', subject: 'Chemistry', grade: 'Grade 13 (A/L)', type: 'National G.C.E. A/L Paper', scheme: 'Standard Marking Scheme PDF', downloads: 1670 }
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
            Parent Tab 12
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            12. Digital Library & Academic Resource Repository
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            E-books, lecture PDF notes, past examination papers, marking schemes, and student download access governance.
          </p>
        </div>

        <button
          onClick={() => showNotification('Upload resource dialog opened')}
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
          <Plus size={15} /> Upload Learning Material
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
          { id: 'digital-library', label: '12.1 Library Dashboard', icon: Library },
          { id: 'ebooks', label: '12.2 E-Books Catalog', icon: Book },
          { id: 'study-materials', label: '12.3 Study Materials', icon: FileText },
          { id: 'past-papers', label: '12.4 Past Papers & Schemes', icon: FileCheck },
          { id: 'categories', label: '12.5 Resource Categories', icon: FolderTree },
          { id: 'logs', label: '12.6 Download Logs', icon: Download }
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

      {/* 12.1 Digital Library Dashboard */}
      {activeTab === 'digital-library' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.15rem' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>TOTAL RESOURCES</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.2rem 0' }}>850 Files</div>
              <div style={{ fontSize: '0.72rem', color: '#475569' }}>PDFs, past papers, e-books</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>STUDENT DOWNLOADS</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', margin: '0.2rem 0' }}>24,580</div>
              <div style={{ fontSize: '0.72rem', color: '#059669' }}>High academic engagement</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>PAST PAPERS ARCHIVE</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#7C3AED', margin: '0.2rem 0' }}>10 Years</div>
              <div style={{ fontSize: '0.72rem', color: '#475569' }}>2015 to 2025 examinations</div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>CLOUD STORAGE USE</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0284C7', margin: '0.2rem 0' }}>42.8 GB</div>
              <div style={{ fontSize: '0.72rem', color: '#475569' }}>Fast CDN distribution</div>
            </div>
          </div>
        </div>
      )}

      {/* 12.2 E-Books */}
      {activeTab === 'ebooks' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Authorized Academic E-Books</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {ebooks.map((eb) => (
              <div key={eb.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>{eb.language}</span>
                <h4 style={{ margin: '0.5rem 0 0.25rem 0', color: '#0F172A', fontSize: '1rem' }}>{eb.title}</h4>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>By {eb.author} · {eb.year}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ color: '#059669', fontWeight: 700 }}>{eb.downloads} downloads</span>
                  <button style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.3rem 0.75rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer' }}>Download PDF</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 12.4 Past Papers */}
      {activeTab === 'past-papers' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Past Papers & Official Marking Schemes</h3>
          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Year</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Subject</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Target Grade</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Paper Type</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Marking Scheme</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Downloads</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pastPapers.map((pp) => (
                  <tr key={pp.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{pp.year}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{pp.subject}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>{pp.grade}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{pp.type}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#059669', fontWeight: 600 }}>{pp.scheme}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>{pp.downloads}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <button style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#3730A3', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
                        Get PDF
                      </button>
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

export default SuperAdminLibraryPage;
