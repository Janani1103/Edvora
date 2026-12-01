import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Award,
  FileCheck2,
  QrCode,
  Trophy,
  Plus,
  Download,
  Eye,
  CheckCircle2,
  Search,
  ExternalLink
} from 'lucide-react';

const SuperAdminCertificatesPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'templates';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 14.1 Templates
  const [templates, setTemplates] = useState([
    { id: 'CERT-TPL-01', title: 'Course Completion Certificate', type: 'Academic Mastery', status: 'Active', issuedCount: 412, layout: 'Landscape / Gold Seal' },
    { id: 'CERT-TPL-02', title: 'Top Achiever Distinction Award', type: 'Academic Excellence', status: 'Active', issuedCount: 58, layout: 'Premium Violet Border' },
    { id: 'CERT-TPL-03', title: 'Practical Science Workshop Participation', type: 'Practical Skill', status: 'Active', issuedCount: 194, layout: 'Modern Navy Blue' }
  ]);

  // Sub-tab 14.3 Issued / Verification
  const [issuedCertificates, setIssuedCertificates] = useState([
    { id: 'EDV-2026-9812', student: 'Kasun Wickramasinghe', course: 'Combined Mathematics Mastery Program', issueDate: '2026-02-15', qrCode: 'VERIFIED-QR-9812', status: 'Verified & Signed' },
    { id: 'EDV-2026-9813', student: 'Sachini Madushani', course: 'Advanced Physics Theory & Lab Practicals', issueDate: '2026-02-18', qrCode: 'VERIFIED-QR-9813', status: 'Verified & Signed' },
    { id: 'EDV-2026-9814', student: 'Dineth Perera', course: 'ICT National Curriculum Grade 11', issueDate: '2026-02-25', qrCode: 'VERIFIED-QR-9814', status: 'Verified & Signed' }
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
            Parent Tab 14
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            14. Certificates & Student Achievements Governance
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Design certificate templates, issue cryptographic QR verified certificates, and record institute student honors.
          </p>
        </div>

        <button
          onClick={() => showNotification('Issue Certificate wizard initiated')}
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
          <Award size={15} /> Issue New Certificate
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
          { id: 'templates', label: '14.1 Certificate Templates', icon: FileCheck2 },
          { id: 'issue', label: '14.2 Issue Certificates', icon: Award },
          { id: 'verification', label: '14.3 QR Verification Registry', icon: QrCode },
          { id: 'achievements', label: '14.4 Student Achievements', icon: Trophy }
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

      {/* 14.1 Certificate Templates */}
      {activeTab === 'templates' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Certificate Templates & Layouts</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Background designs, authorized signatures, and dynamic variable tags.</p>
            </div>
            <button
              onClick={() => showNotification('Template designer triggered')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Create Template
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {templates.map((tpl) => (
              <div key={tpl.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>{tpl.type}</span>
                <h4 style={{ margin: '0.5rem 0 0.25rem 0', color: '#0F172A', fontSize: '1rem' }}>{tpl.title}</h4>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Layout: {tpl.layout}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ color: '#059669', fontWeight: 700 }}>{tpl.issuedCount} issued</span>
                  <button style={{ background: 'none', border: 'none', color: '#3730A3', fontWeight: 700, cursor: 'pointer' }}>Edit Design</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 14.3 QR Verification Registry */}
      {activeTab === 'verification' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Certificate Verification Registry & QR Codes</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Public cryptographic verification ledger accessible by employers and universities.</p>
            </div>
            <button
              onClick={() => showNotification('Public verification portal link copied.')}
              style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#3730A3', padding: '0.45rem 0.95rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <ExternalLink size={14} /> Open Public Portal
            </button>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Certificate ID</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Student Recipient</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Program / Course</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Issue Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>QR Verification Code</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Verification Status</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {issuedCertificates.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3730A3' }}>{c.id}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{c.student}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{c.course}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{c.issueDate}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <code style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.76rem' }}>
                        {c.qrCode}
                      </code>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#ECFDF5', color: '#059669', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <button style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                        Download PDF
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

export default SuperAdminCertificatesPage;
