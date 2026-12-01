import React, { useEffect, useState, useCallback } from 'react';
import API_CONFIG from '../../config/api';

const fmtLKR = (n) => `LKR ${(Number(n) || 0).toLocaleString()}`;

const generateRandomPassword = () => {
  const special = ['@', '#', '$', '!'];
  const sym = special[Math.floor(Math.random() * special.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `Edv${sym}${num}`;
};

const SuperAdminApprovalsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('students');
  const [toast, setToast] = useState('');

  // Student Approval Flow States
  const [studentApprovalModal, setStudentApprovalModal] = useState(null);
  const [studentRejectModal, setStudentRejectModal] = useState(null);
  const [approvalForm, setApprovalForm] = useState({
    admissionFee: 1500,
    paymentMethod: 'Cash',
    receiptNumber: '',
    password: '',
    notes: ''
  });
  const [showGeneratedPassword, setShowGeneratedPassword] = useState(true);
  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
  const [approvalSuccessModal, setApprovalSuccessModal] = useState(null);
  const [copied, setCopied] = useState(false);

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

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

  // Open Approval Modal for Student
  const openStudentApproval = (student) => {
    const rec = `REC-ADM-${Date.now().toString().slice(-6)}`;
    const defaultFee = student.admissionFee && Number(student.admissionFee) > 0 ? student.admissionFee : 1500;
    setApprovalForm({
      admissionFee: defaultFee,
      paymentMethod: 'Cash',
      receiptNumber: rec,
      password: generateRandomPassword(),
      notes: ''
    });
    setShowGeneratedPassword(true);
    setStudentApprovalModal(student);
  };

  // Submit Student Approval
  const submitStudentApproval = async () => {
    if (!studentApprovalModal) return;
    setIsSubmittingApproval(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/approvals/students/${studentApprovalModal._id}/registration`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          decision: 'Approve',
          admissionFee: Number(approvalForm.admissionFee) || 0,
          paymentMethod: approvalForm.paymentMethod,
          receiptNumber: approvalForm.receiptNumber,
          password: approvalForm.password,
          notes: approvalForm.notes
        })
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message || 'Student approved & credentials generated!');
        const approvedStudent = studentApprovalModal;
        const creds = json.data?.credentials || {
          studentId: approvedStudent.studentId,
          password: approvalForm.password,
          admissionFee: approvalForm.admissionFee,
          receiptNumber: approvalForm.receiptNumber,
          paymentMethod: approvalForm.paymentMethod
        };
        setStudentApprovalModal(null);
        setApprovalSuccessModal({ student: approvedStudent, credentials: creds });
        fetchData();
      } else {
        alert(json.message || 'Failed to approve student.');
      }
    } catch (err) {
      alert('Network error while processing approval.');
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  // Submit Student Rejection
  const submitStudentRejection = async (student) => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/approvals/students/${student._id}/registration`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ decision: 'Reject' })
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message || 'Student registration rejected.');
        setStudentRejectModal(null);
        fetchData();
      } else {
        alert(json.message || 'Action failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  // Execute generic approvals (Leaves, Expenses, Advances, Cards)
  const executeApproval = async (endpoint, body) => {
    try {
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers,
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message || 'Action executed successfully.');
        fetchData();
      } else {
        alert(json.message || 'Action failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  // WhatsApp Sender
  const openWhatsApp = (student, credentials) => {
    const cleanPhone = (student.mobile || student.whatsappNumber || '').replace(/\D/g, '');
    const waPhone = cleanPhone.startsWith('0') ? '94' + cleanPhone.slice(1) : cleanPhone;
    const portalUrl = `${window.location.origin}/student/login`;
    const text = `🎓 *EDVORA Institute - ශිෂ්‍ය පිවිසුම් තොරතුරු (Student Portal Logins)*\n\n` +
      `ආයුබෝවන් *${student.name}*,\n` +
      `ඔබගේ EDVORA ශිෂ්‍ය ලියාපදිංචිය සාර්ථකව අනුමත කර Active කර ඇත. පහත තොරතුරු භාවිතා කර ඔබගේ LMS Student Portal එකට පිවිසෙන්න.\n\n` +
      `📌 *Login Credentials:*\n` +
      `👤 *Student ID:* ${credentials.studentId}\n` +
      `🔑 *Password:* ${credentials.password}\n` +
      `🌐 *Portal Link:* ${portalUrl}\n\n` +
      `💰 *Admission Fee:* LKR ${Number(credentials.admissionFee || 0).toLocaleString()} (Status: Paid ✓ | ${credentials.paymentMethod} | Rec: ${credentials.receiptNumber})\n\n` +
      `_කරුණාකර පළමු වර ලොග් වූ පසු ඔබගේ මුරපදය (Password) ආරක්ෂිතව වෙනස් කරගන්න._\n\n` +
      `ස්තූතියි!\n*EDVORA Education Management*`;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Copy to Clipboard
  const copyCredentials = (student, credentials) => {
    const portalUrl = `${window.location.origin}/student/login`;
    const text = `EDVORA Institute - Student Portal Credentials\n` +
      `-----------------------------------------\n` +
      `Student Name  : ${student.name}\n` +
      `Student ID    : ${credentials.studentId}\n` +
      `Password      : ${credentials.password}\n` +
      `Portal Link   : ${portalUrl}\n` +
      `Admission Fee : LKR ${Number(credentials.admissionFee || 0).toLocaleString()} (${credentials.paymentMethod}) - Rec: ${credentials.receiptNumber}\n` +
      `Status        : Approved & Active\n` +
      `-----------------------------------------`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const approvals = data?.approvals || {};
  const pendingStudents = approvals.pendingStudents || [];
  const leaves = approvals.leaves || [];
  const expenses = approvals.expenses || [];
  const advances = approvals.advances || [];
  const cards = approvals.specialCards || [];

  if (loading) {
    return <div style={{ color: '#64748B', padding: '3rem 1rem', textAlign: 'center', fontWeight: 600 }}>Loading Approvals Inbox...</div>;
  }

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          background: '#059669',
          color: '#ffffff',
          padding: '0.85rem 1.5rem',
          borderRadius: '10px',
          fontWeight: 700,
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <span>✓</span> {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#352052', margin: '0 0 0.25rem 0' }}>
          Maker-Checker Approval Workflows
        </h2>
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
          All high-level student admissions, admission fee settlements, financial releases, salary advances & staff leaves requiring Institute Owner sign-off.
        </p>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '2px solid #EDE5F5',
        marginBottom: '1.5rem',
        overflowX: 'auto',
        paddingBottom: '0.35rem'
      }}>
        {[
          { key: 'students', label: '🎓 Student Registrations', count: pendingStudents.length },
          { key: 'leaves', label: 'Staff & Teacher Leaves', count: leaves.length },
          { key: 'expenses', label: 'Pending Expenses', count: expenses.length },
          { key: 'advances', label: 'Salary Advances', count: advances.length },
          { key: 'cards', label: 'Free / Half Cards', count: cards.length }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '0.65rem 1.15rem',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === tab.key ? '#EDE5F5' : 'transparent',
              color: activeTab === tab.key ? '#6D28D9' : '#64748B',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderBottom: activeTab === tab.key ? '2px solid #6D28D9' : 'none',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.label}
            {tab.count > 0 && (
              <span style={{
                fontSize: '0.7rem',
                padding: '0.12rem 0.45rem',
                borderRadius: '9999px',
                background: '#FFF1F2',
                color: '#E11D48',
                border: '1px solid #FECDD3'
              }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content Container (Pure White card with Soft Lavender border) */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #EDE5F5',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px -2px rgba(36, 16, 68, 0.05)'
      }}>
        {/* Student Registrations Tab */}
        {activeTab === 'students' && (
          <div>
            {pendingStudents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3.5rem', color: '#64748B' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>✅</div>
                <h3 style={{ color: '#352052', margin: '0 0 0.35rem 0', fontWeight: 800 }}>All Student Registrations Verified</h3>
                <p style={{ fontSize: '0.84rem', margin: 0 }}>There are currently no new student self-registrations waiting for approval.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Student Name & ID</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Grade / Stream</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Student Mobile</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Guardian Details</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Admission Status</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Registered Time</th>
                      <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingStudents.map((s) => {
                      const cleanPhone = (s.mobile || s.whatsappNumber || '').replace(/\D/g, '');
                      const waPhone = cleanPhone.startsWith('0') ? '94' + cleanPhone.slice(1) : cleanPhone;
                      return (
                        <tr key={s._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <div style={{ fontWeight: 800, color: '#352052', fontSize: '0.92rem' }}>{s.name}</div>
                            <span style={{
                              display: 'inline-block',
                              marginTop: '0.2rem',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: '#6D28D9',
                              background: '#EDE5F5',
                              padding: '0.12rem 0.5rem',
                              borderRadius: '6px',
                              fontSize: '0.78rem'
                            }}>
                              {s.studentId || 'EDV-STU-XXXXX'}
                            </span>
                          </td>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <div style={{ fontWeight: 600, color: '#352052' }}>{s.grade || '—'}</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{s.stream || s.school || ''}</div>
                          </td>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <div style={{ fontWeight: 600 }}>{s.mobile || s.whatsappNumber || '—'}</div>
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hello ${s.name}, greetings from EDVORA Institute! Regarding your admission application (${s.studentId})...`)}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  fontSize: '0.74rem',
                                  color: '#059669',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                  marginTop: '0.25rem'
                                }}
                              >
                                💬 WhatsApp Chat
                              </a>
                            )}
                          </td>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <div style={{ fontWeight: 600 }}>{s.guardianName || '—'}</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{s.guardianTelephone || ''}</div>
                          </td>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <span style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.6rem',
                              borderRadius: '9999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: '#FEF3C7',
                              color: '#B45309',
                              border: '1px solid #FDE68A'
                            }}>
                              ⏳ Pending Fee & Approval
                            </span>
                          </td>
                          <td style={{ padding: '1rem 1.1rem', fontSize: '0.76rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                            {s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                          <td style={{ padding: '1rem 1.1rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              <button
                                onClick={() => openStudentApproval(s)}
                                style={{
                                  padding: '0.5rem 0.95rem',
                                  background: '#8B5CF6',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '8px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  fontSize: '0.78rem',
                                  boxShadow: '0 2px 8px rgba(139, 92, 246, 0.35)',
                                  whiteSpace: 'nowrap',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#6D28D9'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = '#8B5CF6'; }}
                              >
                                ✓ Approve & Settle Fee
                              </button>
                              <button
                                onClick={() => setStudentRejectModal(s)}
                                style={{
                                  padding: '0.5rem 0.75rem',
                                  background: '#FFF1F2',
                                  color: '#E11D48',
                                  border: '1px solid #FECDD3',
                                  borderRadius: '8px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  fontSize: '0.78rem',
                                  whiteSpace: 'nowrap',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#FFE4E6'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = '#FFF1F2'; }}
                              >
                                ✗ Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Leaves Tab */}
        {activeTab === 'leaves' && (
          <div>
            {leaves.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                <h3 style={{ color: '#352052', fontWeight: 800 }}>✅ No Pending Leaves</h3>
                <p style={{ fontSize: '0.84rem' }}>All staff and teacher leave requests are up to date.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Staff Member</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Leave Type</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Duration</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Reason</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((l) => (
                    <tr key={l._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>
                        {l.userName}
                        <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 400 }}>{l.userRole || 'Staff'}</div>
                      </td>
                      <td style={{ padding: '1rem 1.1rem' }}>{l.leaveType}</td>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 600 }}>{l.totalDays} day(s)</td>
                      <td style={{ padding: '1rem 1.1rem', maxWidth: '240px' }}>{l.reason || '—'}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/leaves/${l._id}`, { decision: 'Approved' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#10B981', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✓ Approve
                          </button>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/leaves/${l._id}`, { decision: 'Rejected' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✗ Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <div>
            {expenses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                <h3 style={{ color: '#352052', fontWeight: 800 }}>✅ No Pending Expenses</h3>
                <p style={{ fontSize: '0.84rem' }}>No expenditures are awaiting release authorization.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Item / Description</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Amount</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Category</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr key={e._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>{e.type}</td>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#6D28D9' }}>{fmtLKR(e.price)}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>{e.category || 'Expense'}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/expenses/${e._id}`, { decision: 'Approved' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#10B981', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✓ Release Funds
                          </button>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/expenses/${e._id}`, { decision: 'Rejected' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✗ Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Advances Tab */}
        {activeTab === 'advances' && (
          <div>
            {advances.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                <h3 style={{ color: '#352052', fontWeight: 800 }}>✅ No Pending Salary Advances</h3>
                <p style={{ fontSize: '0.84rem' }}>All staff advance requests are cleared.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Employee</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Requested Amount</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Reason</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {advances.map((a) => (
                    <tr key={a._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>
                        {a.employeeId?.name || a.employeeName || 'Staff Member'}
                      </td>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#D97706' }}>{fmtLKR(a.amount)}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>{a.reason || '—'}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/advances/${a._id}`, { decision: 'Approved' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#10B981', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✓ Approve Advance
                          </button>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/advances/${a._id}`, { decision: 'Rejected' })}
                            style={{ padding: '0.45rem 0.85rem', background: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                          >
                            ✗ Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Free/Half Cards Tab */}
        {activeTab === 'cards' && (
          <div>
            {cards.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                <h3 style={{ color: '#352052', fontWeight: 800 }}>No Free / Half Card Concessions</h3>
                <p style={{ fontSize: '0.84rem' }}>No special card concessions on record.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#F7F4FC', color: '#352052', borderBottom: '2px solid #EDE5F5' }}>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Student</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Grade</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Current Concession</th>
                    <th style={{ padding: '0.85rem 1.1rem', fontWeight: 700 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map((s) => (
                    <tr key={s._id} style={{ borderBottom: '1px solid #EDE5F5', color: '#475569' }}>
                      <td style={{ padding: '1rem 1.1rem', fontWeight: 800, color: '#352052' }}>
                        {s.name}
                        <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{s.studentId}</div>
                      </td>
                      <td style={{ padding: '1rem 1.1rem' }}>{s.grade || '—'}</td>
                      <td style={{ padding: '1rem 1.1rem' }}>
                        <span style={{
                          padding: '0.2rem 0.6rem',
                          borderRadius: '6px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background: s.cardType === 'Free Card' ? '#ECFDF5' : '#FEF3C7',
                          color: s.cardType === 'Free Card' ? '#059669' : '#B45309',
                          border: s.cardType === 'Free Card' ? '1px solid #A7F3D0' : '1px solid #FDE68A'
                        }}>
                          {s.cardType}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.1rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/students/${s._id}/card`, { cardType: 'Normal Card' })}
                            style={{ padding: '0.4rem 0.75rem', background: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            Revoke
                          </button>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/students/${s._id}/card`, { cardType: 'Half Card' })}
                            style={{ padding: '0.4rem 0.75rem', background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            Set Half Card
                          </button>
                          <button
                            onClick={() => executeApproval(`${API_CONFIG.API_URL}/super-admin/approvals/students/${s._id}/card`, { cardType: 'Free Card' })}
                            style={{ padding: '0.4rem 0.75rem', background: '#10B981', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Set Free Card
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: Student Approval & Admission Fee Settlement */}
      {studentApprovalModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(36, 16, 68, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '1rem'
        }}>
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #EDE5F5',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '560px',
            boxShadow: '0 20px 50px rgba(36, 16, 68, 0.25)',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #EDE5F5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#F7F4FC'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#352052', fontWeight: 800 }}>
                  🎓 Approve & Activate Student
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                  Verify admission fee payment and generate student login credentials.
                </p>
              </div>
              <button
                onClick={() => setStudentApprovalModal(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', maxHeight: '72vh', overflowY: 'auto' }}>
              {/* Student Summary Banner */}
              <div style={{
                background: '#F7F4FC',
                border: '1px solid #EDE5F5',
                borderRadius: '12px',
                padding: '0.9rem 1.1rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#352052' }}>
                      {studentApprovalModal.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.2rem' }}>
                      Grade: <strong>{studentApprovalModal.grade || 'N/A'}</strong> | Stream: <strong>{studentApprovalModal.stream || 'N/A'}</strong>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.15rem' }}>
                      Phone: {studentApprovalModal.mobile || studentApprovalModal.whatsappNumber || 'N/A'}
                    </div>
                  </div>
                  <span style={{
                    fontFamily: 'monospace',
                    fontWeight: 800,
                    color: '#6D28D9',
                    background: '#EDE5F5',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    fontSize: '0.85rem'
                  }}>
                    {studentApprovalModal.studentId}
                  </span>
                </div>
              </div>

              {/* Step 1: Admission Fee Settlement */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  color: '#352052',
                  marginBottom: '0.65rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}>
                  <span>💰</span> 1. Admission Fee Settlement
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                      Admission Fee (LKR) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={approvalForm.admissionFee}
                      onChange={(e) => setApprovalForm({ ...approvalForm, admissionFee: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        background: '#FFFFFF',
                        border: '1px solid #DDD2EB',
                        borderRadius: '8px',
                        color: '#352052',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                      Payment Method *
                    </label>
                    <select
                      value={approvalForm.paymentMethod}
                      onChange={(e) => setApprovalForm({ ...approvalForm, paymentMethod: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        background: '#FFFFFF',
                        border: '1px solid #DDD2EB',
                        borderRadius: '8px',
                        color: '#352052',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        boxSizing: 'border-box'
                      }}
                    >
                      <option value="Cash">Cash (කවුන්ටරයට මුදල්)</option>
                      <option value="Bank Transfer">Bank Transfer / Deposit Slip</option>
                      <option value="Card">Card / Online</option>
                      <option value="Cash on delivery">Cash on Delivery</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                    Receipt / Transaction Reference No *
                  </label>
                  <input
                    type="text"
                    value={approvalForm.receiptNumber}
                    onChange={(e) => setApprovalForm({ ...approvalForm, receiptNumber: e.target.value })}
                    placeholder="e.g. REC-ADM-00123"
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      background: '#FFFFFF',
                      border: '1px solid #DDD2EB',
                      borderRadius: '8px',
                      color: '#352052',
                      fontSize: '0.82rem',
                      fontFamily: 'monospace',
                      fontWeight: 600,
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Step 2: Student Login Credentials & Password Generator */}
              <div style={{
                background: '#F7F4FC',
                border: '1px solid #EDE5F5',
                borderRadius: '12px',
                padding: '1.1rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  color: '#352052',
                  marginBottom: '0.65rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}>
                  <span>🔑</span> 2. Student LMS Login Credentials
                </div>

                {/* Student ID (Readonly) */}
                <div style={{ marginBottom: '0.85rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                    Student Login ID (Username)
                  </label>
                  <div style={{
                    padding: '0.55rem 0.75rem',
                    background: '#FFFFFF',
                    border: '1px solid #DDD2EB',
                    borderRadius: '8px',
                    color: '#6D28D9',
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    fontSize: '0.9rem'
                  }}>
                    {studentApprovalModal.studentId}
                  </div>
                </div>

                {/* Password Generator */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
                      Student Initial Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => setApprovalForm({ ...approvalForm, password: generateRandomPassword() })}
                      style={{
                        background: '#EDE5F5',
                        border: '1px solid #DDD2EB',
                        color: '#6D28D9',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      🔄 Regenerate Password
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <input
                      type={showGeneratedPassword ? 'text' : 'password'}
                      value={approvalForm.password}
                      onChange={(e) => setApprovalForm({ ...approvalForm, password: e.target.value })}
                      style={{
                        flex: 1,
                        padding: '0.55rem 0.75rem',
                        background: '#FFFFFF',
                        border: '1px solid #DDD2EB',
                        borderRadius: '8px',
                        color: '#059669',
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        fontSize: '0.94rem',
                        letterSpacing: showGeneratedPassword ? '1px' : '0'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeneratedPassword(!showGeneratedPassword)}
                      style={{
                        padding: '0.55rem 0.8rem',
                        background: '#EDE5F5',
                        border: '1px solid #DDD2EB',
                        borderRadius: '8px',
                        color: '#352052',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {showGeneratedPassword ? 'Hide 👁️' : 'Show 👁️'}
                    </button>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '0.35rem' }}>
                    Student will sign in using <strong>{studentApprovalModal.studentId}</strong> and this password.
                  </div>
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                  Internal Approval Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Admission fee paid at office counter"
                  value={approvalForm.notes}
                  onChange={(e) => setApprovalForm({ ...approvalForm, notes: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    background: '#FFFFFF',
                    border: '1px solid #DDD2EB',
                    borderRadius: '8px',
                    color: '#352052',
                    fontSize: '0.82rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid #EDE5F5',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              background: '#F7F4FC'
            }}>
              <button
                type="button"
                onClick={() => setStudentApprovalModal(null)}
                disabled={isSubmittingApproval}
                style={{
                  padding: '0.55rem 1.15rem',
                  background: '#FFFFFF',
                  border: '1px solid #DDD2EB',
                  color: '#475569',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitStudentApproval}
                disabled={isSubmittingApproval || !approvalForm.password}
                style={{
                  padding: '0.55rem 1.4rem',
                  background: isSubmittingApproval ? '#6D28D9' : '#8B5CF6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  cursor: isSubmittingApproval ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => { if (!isSubmittingApproval) e.currentTarget.style.background = '#6D28D9'; }}
                onMouseLeave={(e) => { if (!isSubmittingApproval) e.currentTarget.style.background = '#8B5CF6'; }}
              >
                {isSubmittingApproval ? 'Processing...' : '✓ Confirm & Activate Student'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Success & Credentials Dispatch (WhatsApp / Copy) */}
      {approvalSuccessModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(36, 16, 68, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '1rem'
        }}>
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #A7F3D0',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '520px',
            boxShadow: '0 20px 50px rgba(36, 16, 68, 0.25)',
            overflow: 'hidden',
            textAlign: 'center'
          }}>
            {/* Success Top Icon */}
            <div style={{
              padding: '1.75rem 1.5rem 1rem 1.5rem',
              background: '#ECFDF5'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#D1FAE5',
                border: '2px solid #10B981',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2rem',
                color: '#059669',
                marginBottom: '0.75rem'
              }}>
                ✓
              </div>
              <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.3rem', color: '#065F46', fontWeight: 800 }}>
                Student Approved & Active!
              </h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#047857' }}>
                Admission fee recorded and portal credentials generated for <strong>{approvalSuccessModal.student.name}</strong>.
              </p>
            </div>

            {/* Credentials Card */}
            <div style={{ padding: '1.25rem 1.5rem 1.5rem 1.5rem' }}>
              <div style={{
                background: '#F7F4FC',
                border: '1px solid #EDE5F5',
                borderRadius: '12px',
                padding: '1.25rem',
                textAlign: 'left',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Student Login ID
                  </span>
                  <span style={{
                    fontFamily: 'monospace',
                    fontWeight: 800,
                    color: '#6D28D9',
                    background: '#EDE5F5',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '6px',
                    fontSize: '0.92rem'
                  }}>
                    {approvalSuccessModal.credentials.studentId}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Temporary Password
                  </span>
                  <span style={{
                    fontFamily: 'monospace',
                    fontWeight: 800,
                    color: '#059669',
                    background: '#ECFDF5',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '6px',
                    fontSize: '0.95rem',
                    border: '1px solid #A7F3D0'
                  }}>
                    {approvalSuccessModal.credentials.password}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid #EDE5F5' }}>
                  <span style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>
                    Admission Fee Settled
                  </span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#352052' }}>
                    {fmtLKR(approvalSuccessModal.credentials.admissionFee)} ({approvalSuccessModal.credentials.paymentMethod})
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem' }}>
                  <span style={{ fontSize: '0.73rem', color: '#64748B' }}>
                    Receipt Number
                  </span>
                  <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#64748B' }}>
                    {approvalSuccessModal.credentials.receiptNumber}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => openWhatsApp(approvalSuccessModal.student, approvalSuccessModal.credentials)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: '#10B981',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#059669'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#10B981'; }}
                >
                  <span>💬</span> Send Credentials via WhatsApp
                </button>

                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={() => copyCredentials(approvalSuccessModal.student, approvalSuccessModal.credentials)}
                    style={{
                      flex: 1,
                      padding: '0.65rem 1rem',
                      background: copied ? '#ECFDF5' : '#EDE5F5',
                      border: copied ? '1px solid #A7F3D0' : '1px solid #DDD2EB',
                      color: copied ? '#059669' : '#352052',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span>{copied ? '✓' : '📋'}</span> {copied ? 'Copied to Clipboard!' : 'Copy Credentials'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setApprovalSuccessModal(null)}
                    style={{
                      padding: '0.65rem 1.25rem',
                      background: '#FFFFFF',
                      border: '1px solid #DDD2EB',
                      color: '#475569',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Rejection Confirmation */}
      {studentRejectModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(36, 16, 68, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '1rem'
        }}>
          <div style={{
            background: '#FFFFFF',
            border: '1px solid #FECDD3',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '440px',
            boxShadow: '0 20px 50px rgba(36, 16, 68, 0.25)',
            padding: '1.75rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⚠️</div>
            <h3 style={{ margin: '0 0 0.35rem 0', color: '#991B1B', fontSize: '1.2rem', fontWeight: 800 }}>
              Reject Registration?
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#475569', margin: '0 0 1.5rem 0' }}>
              Are you sure you want to reject the application for <strong>{studentRejectModal.name}</strong> ({studentRejectModal.studentId})?
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setStudentRejectModal(null)}
                style={{
                  padding: '0.55rem 1.25rem',
                  background: '#FFFFFF',
                  border: '1px solid #DDD2EB',
                  color: '#475569',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => submitStudentRejection(studentRejectModal)}
                style={{
                  padding: '0.55rem 1.35rem',
                  background: '#EF4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)'
                }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminApprovalsPage;
