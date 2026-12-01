import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Calendar,
  Layers,
  Award,
  Users,
  Plus,
  Edit,
  Trash2,
  Download,
  Filter,
  CheckCircle2,
  Save,
  Eye,
  ShieldCheck,
  TrendingUp,
  Briefcase
} from 'lucide-react';
import API_CONFIG from '../../config/api';

const SuperAdminInstitutePage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'profile';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 2.1 Profile Form State
  const [profileForm, setProfileForm] = useState({
    instituteName: 'EDVORA Higher Educational Institute',
    regNumber: 'EDV-LK-2024-9842',
    instituteType: 'Higher Education & Coaching Institute',
    establishedDate: '2016-03-15',
    contactNumber: '+94 11 234 5678',
    email: 'info@edvora.lk',
    website: 'https://edvora.lk',
    address: 'No 45, Reid Avenue, Colombo 07',
    district: 'Colombo',
    province: 'Western Province',
    description: 'Pioneering premier academic tuition and advanced coaching for G.C.E. Advanced Level, Ordinary Level, and Professional Diplomas across Sri Lanka.',
    facebookUrl: 'https://facebook.com/edvora.lk',
    youtubeUrl: 'https://youtube.com/@edvora',
    linkedinUrl: 'https://linkedin.com/company/edvora'
  });

  // Sub-tab 2.2 Branches List
  const [branches, setBranches] = useState([
    {
      id: 'BR-01',
      name: 'Colombo Main Campus',
      code: 'CMB-01',
      manager: 'Dr. Nihal Perera',
      contact: '+94 11 234 5678',
      email: 'colombo@edvora.lk',
      location: 'No 45, Reid Avenue, Colombo 07',
      students: 482,
      teachers: 18,
      classes: 24,
      status: 'Active'
    },
    {
      id: 'BR-02',
      name: 'Kandy City Branch',
      code: 'KDY-02',
      manager: 'Prof. K. Senanayake',
      contact: '+94 81 223 4455',
      email: 'kandy@edvora.lk',
      location: 'No 12, Peradeniya Road, Kandy',
      students: 265,
      teachers: 10,
      classes: 14,
      status: 'Active'
    },
    {
      id: 'BR-03',
      name: 'Galle Regional Branch',
      code: 'GLE-03',
      manager: 'Mr. Dilshan Silva',
      contact: '+94 91 224 8899',
      email: 'galle@edvora.lk',
      location: 'No 78, Main Street, Galle',
      students: 194,
      teachers: 8,
      classes: 10,
      status: 'Active'
    },
    {
      id: 'BR-04',
      name: 'Gampaha Branch',
      code: 'GMP-04',
      manager: 'Ms. Anusha Fernando',
      contact: '+94 33 222 1100',
      email: 'gampaha@edvora.lk',
      location: 'No 15, Yakkala Road, Gampaha',
      students: 138,
      teachers: 6,
      classes: 8,
      status: 'Active'
    }
  ]);

  // Sub-tab 2.3 Academic Years
  const [academicYears, setAcademicYears] = useState([
    { id: 'AY-2026', year: '2026 Academic Year', startDate: '2026-01-01', endDate: '2026-12-31', regPeriod: '2025-11-01 to 2026-02-28', status: 'Active (Current)' },
    { id: 'AY-2025', year: '2025 Academic Year', startDate: '2025-01-01', endDate: '2025-12-31', regPeriod: '2024-11-01 to 2025-02-28', status: 'Completed (Archived)' },
    { id: 'AY-2027', year: '2027 Academic Year', startDate: '2027-01-01', endDate: '2027-12-31', regPeriod: '2026-10-15 to 2027-01-31', status: 'Upcoming' }
  ]);

  // Branch Modal State
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [newBranch, setNewBranch] = useState({
    name: '',
    code: '',
    manager: '',
    contact: '',
    email: '',
    location: '',
    openingDate: '2026-01-01',
    status: 'Active'
  });

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    showNotification('Institute Profile & Institutional branding updated successfully.');
  };

  const handleAddBranch = (e) => {
    e.preventDefault();
    if (!newBranch.name || !newBranch.code) return;
    const bId = `BR-0${branches.length + 1}`;
    setBranches([
      ...branches,
      {
        ...newBranch,
        id: bId,
        students: 0,
        teachers: 0,
        classes: 0
      }
    ]);
    setShowBranchModal(false);
    showNotification(`New branch '${newBranch.name}' registered successfully.`);
    setNewBranch({ name: '', code: '', manager: '', contact: '', email: '', location: '', openingDate: '', status: 'Active' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'Inter, sans-serif' }}>
      {/* Top Header */}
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
            Parent Tab 02
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            2. Institute Overview & Branch Governance
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Master profile, branch operations, academic years, institutional hierarchy and comparative strength.
          </p>
        </div>

        <button
          onClick={() => setShowBranchModal(true)}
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
          <Plus size={15} /> Add New Branch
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
          { id: 'profile', label: '2.1 Institute Profile', icon: Building2 },
          { id: 'branches', label: '2.2 Branch Management', icon: MapPin },
          { id: 'academic-years', label: '2.3 Academic Years', icon: Calendar },
          { id: 'statistics', label: '2.4 Institute Statistics', icon: Layers },
          { id: 'strength', label: '2.5 Overall Strength Report', icon: Award },
          { id: 'organization', label: '2.6 Organizational Structure', icon: Users }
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

      {/* 2.1 Institute Profile */}
      {activeTab === 'profile' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <div style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 0.25rem 0' }}>
                Institute Master Profile & Public Legal Identity
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>
                Official registration details, contact numbers, and branding visible on receipts and student portals.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveProfile}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.55rem 1.15rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              <Save size={15} /> Save Changes
            </button>
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Institute Legal Name</label>
              <input
                type="text"
                value={profileForm.instituteName}
                onChange={(e) => setProfileForm({ ...profileForm, instituteName: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Registration Number</label>
              <input
                type="text"
                value={profileForm.regNumber}
                onChange={(e) => setProfileForm({ ...profileForm, regNumber: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Institute Type</label>
              <input
                type="text"
                value={profileForm.instituteType}
                onChange={(e) => setProfileForm({ ...profileForm, instituteType: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Established Date</label>
              <input
                type="date"
                value={profileForm.establishedDate}
                onChange={(e) => setProfileForm({ ...profileForm, establishedDate: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Official Contact Number</label>
              <input
                type="text"
                value={profileForm.contactNumber}
                onChange={(e) => setProfileForm({ ...profileForm, contactNumber: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Official Email Address</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Official Website</label>
              <input
                type="text"
                value={profileForm.website}
                onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Main Campus Address</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>Institute Institutional Description</label>
              <textarea
                rows={3}
                value={profileForm.description}
                onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.85rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' }}
              />
            </div>
          </form>
        </div>
      )}

      {/* 2.2 Branch Management */}
      {activeTab === 'branches' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 0.25rem 0' }}>
                  Branch Directory & Campus Operations
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>
                  Multi-branch infrastructure with individual student registers, faculty, and academic capacities.
                </p>
              </div>
              <button
                onClick={() => setShowBranchModal(true)}
                style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Plus size={14} /> Add Branch
              </button>
            </div>

            <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Branch ID</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Branch Name & Code</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Branch Manager</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Location</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Students</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Teachers</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Classes</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                    <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((b) => (
                    <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#3730A3' }}>{b.id}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{b.name}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Code: {b.code}</div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>{b.manager}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#64748B', fontSize: '0.8rem' }}>{b.location}</td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>{b.students}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>{b.teachers}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>{b.classes}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{ background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                          {b.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button style={{ background: '#EEF2FF', border: 'none', color: '#3730A3', padding: '0.35rem 0.6rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>View</button>
                          <button style={{ background: '#F1F5F9', border: 'none', color: '#475569', padding: '0.35rem 0.6rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>Edit</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2.3 Academic Years */}
      {activeTab === 'academic-years' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 0.25rem 0' }}>
                Academic Years & Cycle Configuration
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>
                Academic cycles, registration periods, and active session switches.
              </p>
            </div>
            <button
              onClick={() => showNotification('Academic Year configuration dialog opened')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Academic Year
            </button>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Year Name</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Start Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>End Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Admission Period</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {academicYears.map((ay) => (
                  <tr key={ay.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0F172A' }}>{ay.year}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{ay.startDate}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>{ay.endDate}</td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748B' }}>{ay.regPeriod}</td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{
                        background: ay.status.includes('Active') ? '#ECFDF5' : '#F1F5F9',
                        color: ay.status.includes('Active') ? '#059669' : '#64748B',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700
                      }}>
                        {ay.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      {!ay.status.includes('Active') && (
                        <button
                          onClick={() => showNotification(`Academic Year set to ${ay.year}`)}
                          style={{ background: '#EEF2FF', border: 'none', color: '#3730A3', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Set as Current
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2.4 Institute Statistics */}
      {activeTab === 'statistics' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '0.85rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>
              2.4 Institute Operational Statistics & Metrics
            </h3>
            <button
              onClick={() => showNotification('Statistics exported to Excel.')}
              style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#3730A3', padding: '0.45rem 0.95rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Download size={14} /> Export Stats
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>STUDENT BODY</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.25rem 0' }}>1,079</div>
              <div style={{ fontSize: '0.74rem', color: '#059669' }}>96.4% Retention Rate</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>TEACHING FACULTY</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#7C3AED', margin: '0.25rem 0' }}>42</div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>Ratio: 1 : 25 Students</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>OPERATING BRANCHES</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#D97706', margin: '0.25rem 0' }}>4</div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>100% Active Campus Status</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>WEEKLY CLASSES</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0284C7', margin: '0.25rem 0' }}>56</div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>Physical & Interactive Hybrid</div>
            </div>
          </div>
        </div>
      )}

      {/* 2.5 Overall Strength Report */}
      {activeTab === 'strength' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '0.85rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 0.2rem 0' }}>
                2.5 Complete Institutional Summary & Growth Report
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B' }}>Historical multi-year comparisons and executive institutional health index.</p>
            </div>
            <button
              onClick={() => showNotification('Full Institutional PDF Report generated.')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Download size={14} /> Export Full Institute Report (PDF)
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
            <div style={{ padding: '1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#3730A3' }}>Academic Vitality</h4>
              <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                Passing rate recorded at <strong>89.4%</strong> across all branches. Colombo Main Campus leading in A/L Science benchmarks.
              </p>
            </div>
            <div style={{ padding: '1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#059669' }}>Financial Viability</h4>
              <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                Net operating margin stands healthy at <strong>58.4%</strong>. Fee recovery rate over 96.5% with digital card verification.
              </p>
            </div>
            <div style={{ padding: '1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#7C3AED' }}>HR Capacity</h4>
              <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                Faculty attendance rate at <strong>98.2%</strong>. Total non-academic support personnel ensuring seamless operations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2.6 Organizational Structure */}
      {activeTab === 'organization' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: '0 0 0.35rem 0' }}>
            2.6 Organizational Structure & Governance Hierarchy
          </h3>
          <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.82rem', color: '#64748B' }}>
            Multi-tier hierarchy matrix from Governing Board down to Branch Managers, Academic Leads, and Operational Staff.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
            {/* Level 1: Board / Owner */}
            <div style={{ background: '#3730A3', color: '#FFFFFF', padding: '1rem 2rem', borderRadius: '10px', textAlign: 'center', boxShadow: '0 4px 14px rgba(55, 48, 163, 0.3)', width: '280px' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#C7D2FE' }}>Executive Board</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>Super Admin / Institute Owner</div>
            </div>

            <div style={{ width: '2px', height: '24px', background: '#CBD5E1' }} />

            {/* Level 2: Branch Managers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', width: '100%' }}>
              {branches.map((b) => (
                <div key={b.id} style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: '8px', padding: '0.85rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: '#4338CA', fontWeight: 700, textTransform: 'uppercase' }}>{b.name}</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#3730A3', margin: '0.2rem 0' }}>{b.manager}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Branch Manager</div>
                </div>
              ))}
            </div>

            <div style={{ width: '2px', height: '24px', background: '#CBD5E1' }} />

            {/* Level 3: Department Coordinators */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', width: '100%' }}>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Academic Coordinators</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>Curriculum & Syllabus Leads</div>
              </div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Faculty / Teachers</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>42 Certified Lecturers</div>
              </div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.85rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Support Operations</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>Admissions, Finance, Library</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {showBranchModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '1rem'
        }}>
          <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '1.75rem', maxWidth: '520px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#3730A3', margin: '0 0 1rem 0' }}>Add New Institute Branch</h3>
            <form onSubmit={handleAddBranch} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Branch Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kurunegala Branch"
                  value={newBranch.name}
                  onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Branch Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. KGL-05"
                    value={newBranch.code}
                    onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Branch Manager</label>
                  <input
                    type="text"
                    required
                    placeholder="Manager Name"
                    value={newBranch.manager}
                    onChange={(e) => setNewBranch({ ...newBranch, manager: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>Campus Location Address</label>
                <input
                  type="text"
                  required
                  placeholder="Address"
                  value={newBranch.location}
                  onChange={(e) => setNewBranch({ ...newBranch, location: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowBranchModal(false)}
                  style={{ background: '#F1F5F9', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 700 }}
                >
                  Save Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminInstitutePage;
