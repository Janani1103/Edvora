import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  UserCheck,
  FileText,
  UserPlus,
  RefreshCw,
  History,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  Filter,
  Search,
  Plus
} from 'lucide-react';
import API_CONFIG from '../../config/api';

const SuperAdminAdmissionsPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'applications';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 7.1 Applications
  const [applications, setApplications] = useState([
    { id: 'APP-1082', student: 'Kasun Wickramasinghe', parent: 'S. Wickramasinghe', phone: '+94 77 123 4567', grade: 'Grade 12 (A/L)', course: 'Combined Maths, Physics, Chemistry', branch: 'Colombo Main Campus', date: '2026-03-01', status: 'Pending Review' },
    { id: 'APP-1083', student: 'Sachini Madushani', parent: 'M. Madushani', phone: '+94 71 987 6543', grade: 'Grade 12 (A/L)', course: 'Biology, Chemistry, Physics', branch: 'Kandy City Branch', date: '2026-03-02', status: 'Under Review' },
    { id: 'APP-1084', student: 'Dineth Perera', parent: 'L. Perera', phone: '+94 76 555 4321', grade: 'Grade 11 (O/L)', course: 'Mathematics, Science, ICT', branch: 'Galle Regional Branch', date: '2026-03-02', status: 'Approved' },
    { id: 'APP-1085', student: 'Ayesha Banu', parent: 'F. Banu', phone: '+94 70 222 3344', grade: 'Grade 10', course: 'General O/L Foundation', branch: 'Gampaha Branch', date: '2026-03-03', status: 'Pending Review' }
  ]);

  // Sub-tab 7.5 Transfers
  const [transfers, setTransfers] = useState([
    { id: 'TR-01', student: 'Nuwan Senaratne', fromBranch: 'Kandy City Branch', toBranch: 'Colombo Main Campus', currentClass: 'A/L Science Group A', newClass: 'A/L Science Group C', reason: 'Family relocation to Western Province', date: '2026-02-28', status: 'Approved' },
    { id: 'TR-02', student: 'Hashan Fernando', fromBranch: 'Galle Regional Branch', toBranch: 'Colombo Main Campus', currentClass: 'Grade 11 English Medium', newClass: 'Grade 11 English Medium', reason: 'School transfer to Royal College', date: '2026-03-02', status: 'Under Review' }
  ]);

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleAction = (id, newStatus) => {
    setApplications(applications.map((a) => a.id === id ? { ...a, status: newStatus } : a));
    showNotification(`Application ${id} status updated to: ${newStatus}`);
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
            Parent Tab 07
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            7. Admissions & Enrollment Central
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Manage online applications, verify entrance criteria, provision student accounts, and process campus transfers.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('registration')}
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
          <UserPlus size={15} /> Direct Student Registration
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
          { id: 'applications', label: '7.1 New Applications', icon: UserCheck },
          { id: 'requests', label: '7.2 Admission Requests', icon: FileText },
          { id: 'registration', label: '7.3 Student Registration Form', icon: UserPlus },
          { id: 'enrollment', label: '7.4 Enrollment Management', icon: CheckCircle2 },
          { id: 'transfers', label: '7.5 Class / Branch Transfers', icon: RefreshCw },
          { id: 'history', label: '7.6 Enrollment History', icon: History }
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

      {/* 7.1 Applications Table */}
      {activeTab === 'applications' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>TOTAL APPLICATIONS</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#3730A3' }}>48</div>
            </div>
            <div style={{ background: '#FFFBEB', padding: '1rem', borderRadius: '8px', border: '1px solid #FDE68A' }}>
              <div style={{ fontSize: '0.74rem', color: '#92400E', fontWeight: 700 }}>UNDER REVIEW</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#B45309' }}>12</div>
            </div>
            <div style={{ background: '#ECFDF5', padding: '1rem', borderRadius: '8px', border: '1px solid #A7F3D0' }}>
              <div style={{ fontSize: '0.74rem', color: '#065F46', fontWeight: 700 }}>APPROVED THIS MONTH</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>34</div>
            </div>
            <div style={{ background: '#FEF2F2', padding: '1rem', borderRadius: '8px', border: '1px solid #FECACA' }}>
              <div style={{ fontSize: '0.74rem', color: '#991B1B', fontWeight: 700 }}>REJECTED / INCOMPLETE</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#DC2626' }}>2</div>
            </div>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>App ID</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Applicant Student</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Parent Contact</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Applied Grade & Course</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Campus</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{app.id}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{app.student}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div>{app.parent}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{app.phone}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 600 }}>{app.grade}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{app.course}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{app.branch}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{app.date}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: app.status.includes('Approved') ? '#ECFDF5' : app.status.includes('Under') ? '#FFFBEB' : '#EEF2FF',
                        color: app.status.includes('Approved') ? '#059669' : app.status.includes('Under') ? '#B45309' : '#3730A3'
                      }}>
                        {app.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          onClick={() => handleAction(app.id, 'Approved')}
                          style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', padding: '0.3rem 0.55rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleAction(app.id, 'Rejected')}
                          style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '0.3rem 0.55rem', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7.3 Direct Student Registration Form */}
      {activeTab === 'registration' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1.25rem 0' }}>
            7.3 Complete Student Registration & Onboarding Form
          </h3>

          <form onSubmit={(e) => { e.preventDefault(); showNotification('Student registered and credentials generated.'); }} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Full Student Name</label>
              <input type="text" required placeholder="Full Name" style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Date of Birth</label>
              <input type="date" required style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Gender</label>
              <select style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Parent / Guardian Name</label>
              <input type="text" required placeholder="Parent Name" style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Guardian Mobile / WhatsApp</label>
              <input type="text" required placeholder="+94 7X XXX XXXX" style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Assigned Campus Branch</label>
              <select style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }}>
                <option>Colombo Main Campus</option>
                <option>Kandy City Branch</option>
                <option>Galle Regional Branch</option>
                <option>Gampaha Branch</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Grade Level</label>
              <select style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }}>
                <option>Grade 12 (A/L 2027)</option>
                <option>Grade 13 (A/L 2026)</option>
                <option>Grade 11 (O/L)</option>
                <option>Grade 10</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Instruction Medium</label>
              <select style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }}>
                <option>Sinhala Medium</option>
                <option>English Medium</option>
                <option>Tamil Medium</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Initial Admission Fee</label>
              <input type="text" defaultValue="LKR 1,500" style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
              <button type="submit" style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.65rem 1.5rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
                Save & Issue Student ID Card
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7.5 Class Transfers */}
      {activeTab === 'transfers' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1rem 0' }}>Class & Campus Branch Transfers</h3>
          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Transfer ID</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Student Name</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Source Campus & Class</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Target Campus & Class</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Reason</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{t.id}</td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700 }}>{t.student}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div>{t.fromBranch}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.currentClass}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ color: '#059669', fontWeight: 600 }}>{t.toBranch}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.newClass}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{t.reason}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ background: '#ECFDF5', color: '#059669', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {t.status}
                      </span>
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

export default SuperAdminAdmissionsPage;
