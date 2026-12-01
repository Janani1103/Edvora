import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  MessageSquare,
  Bell,
  Mail,
  Send,
  Smartphone,
  FileCode,
  History,
  Plus,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  ExternalLink
} from 'lucide-react';

const SuperAdminCommunicationPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'announcements';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 11.1 Announcements
  const [announcements, setAnnouncements] = useState([
    { id: 'ANN-01', title: 'A/L Combined Mathematics Seminar by Prof. Senanayake', audience: 'All A/L Students & Parents', branch: 'All Branches', publishDate: '2026-03-01', expiryDate: '2026-03-15', priority: 'High', status: 'Published' },
    { id: 'ANN-02', title: 'Institute Scheduled Maintenance & Payment Gateway Update', audience: 'All Portal Users', branch: 'System-wide', publishDate: '2026-03-02', expiryDate: '2026-03-05', priority: 'Medium', status: 'Published' },
    { id: 'ANN-03', title: 'Term 1 Exam Timetable Released for Grade 10 & 11', audience: 'O/L Students', branch: 'All Branches', publishDate: '2026-03-03', expiryDate: '2026-03-25', priority: 'High', status: 'Published' }
  ]);

  // Sub-tab 11.6 Message Templates
  const [templates, setTemplates] = useState([
    { id: 'TPL-01', name: 'Monthly Fee Due Reminder', category: 'Finance', channel: 'SMS & WhatsApp', body: 'Dear {ParentName}, monthly tuition fee for {StudentName} for {CourseName} is due by {DueDate}. Thank you, EDVORA.', status: 'Active' },
    { id: 'TPL-02', name: 'Student Absence Notification', category: 'Attendance', channel: 'SMS', body: 'Dear Parent, {StudentName} was marked absent today for {ClassName}. Please verify with admin.', status: 'Active' },
    { id: 'TPL-03', name: 'Exam Marks Publication Notice', category: 'Academics', channel: 'SMS & Portal', body: 'Results for {ExamName} have been published. {StudentName} achieved Grade {Grade}. Login to student portal to view report.', status: 'Active' },
    { id: 'TPL-04', name: 'Admission Confirmed Welcome', category: 'Admissions', channel: 'Email & WhatsApp', body: 'Welcome to EDVORA Higher Educational Institute! Registration for {StudentName} is approved. Student ID: {StudentID}.', status: 'Active' }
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
            Parent Tab 11
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            11. Communication Center (SMS, WhatsApp & Broadcasts)
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Multi-channel institutional messaging: Broadcast notices, automated SMS gateways, WhatsApp Business alerts & email campaigns.
          </p>
        </div>

        <button
          onClick={() => showNotification('Compose Campaign wizard opened')}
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
          <Send size={15} /> Send Instant Broadcast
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
          { id: 'announcements', label: '11.1 Announcements', icon: Bell },
          { id: 'notifications', label: '11.2 Portal Alerts', icon: MessageSquare },
          { id: 'sms', label: '11.3 SMS Gateway & Campaigns', icon: Smartphone },
          { id: 'email', label: '11.4 Email Management', icon: Mail },
          { id: 'whatsapp', label: '11.5 WhatsApp Integration', icon: Smartphone },
          { id: 'templates', label: '11.6 Message Templates', icon: FileCode },
          { id: 'history', label: '11.7 Communication History', icon: History }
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

      {/* 11.1 Announcements */}
      {activeTab === 'announcements' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Official Institute Announcements</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Public and audience-targeted notices shown on mobile and web dashboards.</p>
            </div>
            <button
              onClick={() => showNotification('New announcement modal triggered')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Create Announcement
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {announcements.map((a) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.94rem' }}>{a.title}</span>
                    <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {a.priority} Priority
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    Target: <strong>{a.audience}</strong> · Scope: {a.branch} · Valid: {a.publishDate} to {a.expiryDate}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button style={{ background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                    {a.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11.3 SMS Management */}
      {activeTab === 'sms' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#EEF2FF', padding: '1rem', borderRadius: '8px', border: '1px solid #C7D2FE' }}>
              <div style={{ fontSize: '0.74rem', color: '#4338CA', fontWeight: 700 }}>GATEWAY BALANCE</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#3730A3' }}>14,850 SMS</div>
              <div style={{ fontSize: '0.72rem', color: '#4338CA' }}>Mobitel / Dialog Enterprise</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>DISPATCHED TODAY</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>412 SMS</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Attendance & Fee alerts</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>DELIVERY SUCCESS RATE</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0284C7' }}>99.2%</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Carrier confirmed</div>
            </div>
            <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>FAILED DELIVERIES</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#EF4444' }}>3 Numbers</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Invalid mobile formats</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              onClick={() => showNotification('SMS balance top-up requested.')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              Recharge SMS Credits
            </button>
          </div>
        </div>
      )}

      {/* 11.5 WhatsApp Integration */}
      {activeTab === 'whatsapp' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ background: '#ECFDF5', color: '#059669', padding: '0.6rem', borderRadius: '10px' }}>
              <Smartphone size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>WhatsApp Business Cloud API Connection</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#059669', fontWeight: 600 }}>Active & Verified (Meta Business ID: EDVORA-SL-9082)</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginTop: '1.25rem' }}>
            <div style={{ padding: '1rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>Fee Slips & Invoices</div>
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>Instant PDF receipt dispatched directly to student WhatsApp when payment verified.</p>
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>● Automated Active</span>
            </div>
            <div style={{ padding: '1rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>Class Link Reminders</div>
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>15 minutes before online masterclass, secure meeting link sent to enrolled batch.</p>
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>● Automated Active</span>
            </div>
            <div style={{ padding: '1rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>Absence Alert to Guardian</div>
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>Instant push message delivered if student does not scan barcode before 08:30 AM.</p>
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>● Automated Active</span>
            </div>
          </div>
        </div>
      )}

      {/* 11.6 Message Templates */}
      {activeTab === 'templates' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3730A3', margin: 0 }}>Standard Message & Notification Templates</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>Dynamic variable tags: {`{StudentName}`}, {`{ParentName}`}, {`{CourseName}`}, {`{DueDate}`}, {`{StudentID}`}</p>
            </div>
            <button
              onClick={() => showNotification('Template designer opened')}
              style={{ background: '#3730A3', color: '#FFFFFF', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Template
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {templates.map((tpl) => (
              <div key={tpl.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{tpl.name}</span>
                  <span style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>
                    {tpl.channel}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569', background: '#FFFFFF', padding: '0.75rem', borderRadius: '6px', border: '1px solid #E2E8F0', lineHeight: 1.4, marginBottom: '0.75rem' }}>
                  {tpl.body}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                  <span style={{ color: '#64748B' }}>Category: <strong>{tpl.category}</strong></span>
                  <button style={{ background: 'none', border: 'none', color: '#3730A3', fontWeight: 700, cursor: 'pointer' }}>Edit Template</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminCommunicationPage;
