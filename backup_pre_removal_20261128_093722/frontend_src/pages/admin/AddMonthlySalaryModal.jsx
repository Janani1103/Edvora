import React, { useState, useEffect, useMemo, useRef } from 'react';
import API_CONFIG from '../../config/api';
import { getImageUrl } from '../../utils/imageUtils';
import './AddMonthlySalaryModal.css';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const AddMonthlySalaryModal = ({
  isOpen,
  onClose,
  employees = [],
  leavePolicies = [],
  allLeaveRequests = [],
  advances = [],
  instituteCards = [],
  currentFilterMonth = 'All',
  onSuccess
}) => {
  const modalRef = useRef(null);

  // Month & Year state
  const currentMonthName = useMemo(() => {
    return currentFilterMonth && currentFilterMonth !== 'All'
      ? currentFilterMonth
      : MONTH_NAMES[new Date().getMonth()];
  }, [currentFilterMonth]);

  const [selectedMonth, setSelectedMonth] = useState(currentMonthName);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  // Class income state for teachers
  const [teacherIncomeData, setTeacherIncomeData] = useState(null);
  const [loadingTeacherIncome, setLoadingTeacherIncome] = useState(false);

  // Additional commission state
  const [extraCommission, setExtraCommission] = useState('');

  // Overtime (OT) calculation state
  const [otHours, setOtHours] = useState('');
  const [otRate, setOtRate] = useState('');

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [payForm, setPayForm] = useState({
    paymentDate: new Date().toISOString().split('T')[0],
    transactionReference: '',
    receiptNumber: '',
    bankName: '',
    accountNumber: '',
    chequeNumber: '',
    chequeDate: new Date().toISOString().split('T')[0],
    issuingBankAndBranch: '',
    cardId: '',
    onlinePlatform: 'Online Banking',
    notes: ''
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync selectedMonth when filter month changes
  useEffect(() => {
    if (isOpen) {
      if (currentFilterMonth && currentFilterMonth !== 'All') {
        setSelectedMonth(currentFilterMonth);
      } else {
        setSelectedMonth(MONTH_NAMES[new Date().getMonth()]);
      }
      setSelectedYear(new Date().getFullYear());
      setError('');
    }
  }, [isOpen, currentFilterMonth]);

  // Selected Employee object
  const selectedEmployee = useMemo(() => {
    return employees.find(e => String(e._id) === String(selectedEmployeeId)) || null;
  }, [employees, selectedEmployeeId]);

  const isTeacher = useMemo(() => {
    return selectedEmployee?.role && selectedEmployee.role.toLowerCase().includes('teacher');
  }, [selectedEmployee]);

  // Auto-generate reference and auto-fill bank when employee or method changes
  useEffect(() => {
    if (selectedEmployee) {
      const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
      const randNum = Math.floor(10000 + Math.random() * 90000);
      const autoRef = `FT${dateStr}${randNum}`;
      const autoCheque = `00${Math.floor(1000 + Math.random() * 9000)}`;
      const autoReceipt = `REC-${Date.now().toString().slice(-6)}`;
      const bankBranch = [selectedEmployee?.bankName, selectedEmployee?.branchName].filter(Boolean).join(', ')
        || 'Bank of Ceylon, Colombo';

      setPayForm(prev => ({
        ...prev,
        transactionReference: prev.transactionReference || autoRef,
        receiptNumber: prev.receiptNumber || autoReceipt,
        chequeNumber: prev.chequeNumber || autoCheque,
        bankName: selectedEmployee.bankName || 'Bank of Ceylon (BOC)',
        accountNumber: selectedEmployee.accountNumber || '',
        issuingBankAndBranch: bankBranch
      }));

      // Preload extra commission if employee already has standard commission
      setExtraCommission(selectedEmployee.commission ? String(selectedEmployee.commission) : '0');

      // Auto-suggest standard hourly OT rate based on basic salary (Basic / 200 hrs * 1.5)
      const basic = Number(selectedEmployee.basicSalary || 0);
      const suggestedOtRate = basic > 0 ? Math.round((basic / 200) * 1.5) : 500;
      setOtRate(String(suggestedOtRate));
      setOtHours('');
    }
  }, [selectedEmployee]);

  // Fetch teacher class income whenever selectedEmployee or selectedMonth changes
  useEffect(() => {
    if (!isOpen || !selectedEmployee || !isTeacher) {
      setTeacherIncomeData(null);
      return;
    }

    let isMounted = true;
    const fetchIncome = async () => {
      try {
        setLoadingTeacherIncome(true);
        const token = localStorage.getItem('adminToken');
        const url = `${API_CONFIG.API_URL}/admin/employees/${selectedEmployee._id}/class-income?month=${encodeURIComponent(selectedMonth)}`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (isMounted && data.success && data.data) {
          setTeacherIncomeData(data.data);
        }
      } catch (err) {
        console.error('Error fetching teacher class income:', err);
      } finally {
        if (isMounted) setLoadingTeacherIncome(false);
      }
    };

    fetchIncome();

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedEmployee, isTeacher, selectedMonth]);

  // Handle ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Calculate Advance Deduction
  const advanceDeduction = useMemo(() => {
    if (!selectedEmployee || !advances || advances.length === 0) return 0;
    const empAdvances = advances.filter(a => {
      const aEmpId = a.employeeId?._id || a.employeeId;
      return aEmpId && String(aEmpId) === String(selectedEmployee._id);
    });
    if (empAdvances.length === 0) return 0;

    return empAdvances.reduce((sum, a) => {
      const amt = Number(a.amount || 0);
      if (amt <= 0) return sum;
      if (a.method === 'installments') {
        const numMonths = parseInt(a.months, 10) || 1;
        const startIdx = MONTH_NAMES.indexOf(a.deductMonth);
        const targetIdx = MONTH_NAMES.indexOf(selectedMonth);
        if (startIdx !== -1 && targetIdx !== -1) {
          const diff = (targetIdx - startIdx + 12) % 12;
          if (diff >= 0 && diff < numMonths) {
            return sum + (amt / numMonths);
          }
          return sum;
        }
        if (a.deductMonth === selectedMonth) {
          return sum + (amt / numMonths);
        }
        return sum;
      } else {
        if (a.deductMonth === selectedMonth) {
          return sum + amt;
        }
        return sum;
      }
    }, 0);
  }, [selectedEmployee, advances, selectedMonth]);

  // Calculate Leave Deduction
  const leaveInfo = useMemo(() => {
    if (!selectedEmployee) {
      return { deduction: 0, excessDays: 0, approvedDays: 0, allowedLeaves: 0, dailyRate: 0, policy: null };
    }

    const empRole = (selectedEmployee.role || '').toLowerCase().trim();
    let policy = (leavePolicies || []).find(
      p => (p.role || '').toLowerCase().trim() === empRole
    );

    // Standard fallback policy if no specific policy exists:
    // 1 day allowed leave per month, excess days deducted @ basicSalary / 30
    if (!policy) {
      policy = {
        role: selectedEmployee.role,
        allowedLeaves: 1,
        period: 'monthly',
        deductionType: 'per_day_salary',
        deductionRate: 0
      };
    }

    const monthIdx = MONTH_NAMES.indexOf(selectedMonth);
    const targetYear = selectedYear || new Date().getFullYear();

    const empLeaves = (allLeaveRequests || []).filter(r => {
      const empId = r.userId?._id || r.userId;
      const matchesEmp = (empId && String(empId) === String(selectedEmployee._id)) ||
        (r.userEmail && r.userEmail.toLowerCase() === (selectedEmployee.email || '').toLowerCase());
      const isApproved = (r.status || '').toLowerCase() === 'approved';
      if (!matchesEmp || !isApproved) return false;

      if (monthIdx !== -1) {
        const start = new Date(r.startDate);
        const end = new Date(r.endDate);
        const sMatch = !isNaN(start.getTime()) && start.getFullYear() === targetYear && start.getMonth() === monthIdx;
        const eMatch = !isNaN(end.getTime()) && end.getFullYear() === targetYear && end.getMonth() === monthIdx;
        return sMatch || eMatch;
      }
      return true;
    });

    const approvedDays = empLeaves.reduce((sum, l) => sum + (Number(l.totalDays) || 0), 0);
    const allowedLeaves = Number(policy.allowedLeaves) || 0;
    const excessDays = Math.max(0, approvedDays - allowedLeaves);

    const basicSalary = Number(selectedEmployee.basicSalary) || 0;
    const dailyRate = Math.round((basicSalary / 30) * 100) / 100;

    let deduction = 0;
    if (excessDays > 0) {
      if (policy.deductionType === 'per_day_salary') {
        deduction = Math.round(excessDays * (basicSalary / 30));
      } else {
        deduction = excessDays * (Number(policy.deductionRate) || 0);
      }
    }

    return { deduction, excessDays, approvedDays, allowedLeaves, dailyRate, policy };
  }, [selectedEmployee, leavePolicies, allLeaveRequests, selectedMonth, selectedYear]);

  // Auto-calculated figures
  const basicSalary = Number(selectedEmployee?.basicSalary || 0);
  const teacherShare = isTeacher ? Number(teacherIncomeData?.totalTeacherShare || 0) : 0;
  const teacherTotalClassIncome = isTeacher ? Number(teacherIncomeData?.totalClassIncome || 0) : 0;
  const numExtraCommission = Number(extraCommission || 0);
  const totalCommission = teacherShare + numExtraCommission;

  // Overtime (OT) calculations
  const numOtHours = parseFloat(otHours) || 0;
  const numOtRate = parseFloat(otRate) || 0;
  const otAmount = Math.round(numOtHours * numOtRate * 100) / 100;

  const totalEarnings = basicSalary + totalCommission + otAmount;
  const totalDeductions = advanceDeduction + leaveInfo.deduction;
  const netSalary = Math.max(0, totalEarnings - totalDeductions);

  // Check if selected employee is already paid for this month
  const alreadyPaidRecord = useMemo(() => {
    if (!selectedEmployee?.salaryPayments || selectedEmployee.salaryPayments.length === 0) return null;
    return selectedEmployee.salaryPayments.find(
      sp => sp.month?.toLowerCase() === selectedMonth.toLowerCase() &&
            Number(sp.year) === Number(selectedYear) &&
            sp.status === 'Paid'
    );
  }, [selectedEmployee, selectedMonth, selectedYear]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setPayForm(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedEmployee) {
      setError('Please select an employee to process monthly salary.');
      return;
    }

    if (paymentMethod === 'Bank Transfer' && !payForm.transactionReference.trim()) {
      setError('Please enter a Transaction Reference for Bank Transfer.');
      return;
    }

    if (paymentMethod === 'Cheque' && (!payForm.chequeNumber.trim() || !payForm.chequeDate)) {
      setError('Cheque Number and Cheque Date are required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('adminToken');
      const payload = {
        month: selectedMonth,
        year: selectedYear,
        basicSalary,
        commission: totalCommission,
        classIncome: teacherTotalClassIncome,
        teacherShare,
        overtimeHours: numOtHours,
        overtimeRate: numOtRate,
        overtimeAmount: otAmount,
        advance: advanceDeduction,
        leaveDeduction: leaveInfo.deduction,
        excessLeaveDays: leaveInfo.excessDays,
        totalAmount: netSalary,
        paymentMethod,
        paymentDate: payForm.paymentDate,
        transactionReference: payForm.transactionReference.trim(),
        receiptNumber: payForm.receiptNumber.trim(),
        payeeName: selectedEmployee.name,
        bankName: payForm.bankName.trim() || selectedEmployee.bankName || '',
        accountNumber: payForm.accountNumber.trim() || selectedEmployee.accountNumber || '',
        chequeNumber: payForm.chequeNumber.trim(),
        chequeDate: payForm.chequeDate,
        issuingBankAndBranch: payForm.issuingBankAndBranch.trim(),
        onlinePlatform: payForm.onlinePlatform || '',
        notes: payForm.notes.trim()
      };

      const res = await fetch(`${API_CONFIG.API_URL}/admin/employees/${selectedEmployee._id}/pay-salary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok && data.success) {
        if (onSuccess) {
          onSuccess(selectedEmployee, payload);
        }
        onClose();
      } else {
        setError(data.message || 'Failed to record monthly salary.');
      }
    } catch (err) {
      console.error('Error submitting monthly salary:', err);
      setError('Network error. Failed to connect to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="monthly-salary-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="monthly-salary-modal" role="dialog" aria-modal="true" ref={modalRef}>
        {/* Modal Header */}
        <div className="monthly-salary-modal-header">
          <div className="modal-header-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <div className="modal-header-text">
            <h2 className="modal-title">Add &amp; Process Monthly Salary</h2>
            <p className="modal-subtitle">
              Auto-calculate teacher class revenue share, basic salary, advance &amp; excess leave deductions
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        {error && (
          <div className="monthly-salary-error-alert" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="monthly-salary-form">
          {/* TOP BAR: Month, Year, and Employee Selection */}
          <div className="monthly-salary-top-bar">
            <div className="top-bar-field">
              <label htmlFor="salary-target-month" className="field-label">Payroll Month</label>
              <select
                id="salary-target-month"
                className="field-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {MONTH_NAMES.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="top-bar-field">
              <label htmlFor="salary-target-year" className="field-label">Year</label>
              <select
                id="salary-target-year"
                className="field-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
              >
                {[2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="top-bar-field top-bar-emp-field">
              <label htmlFor="salary-target-employee" className="field-label">Select Employee *</label>
              <select
                id="salary-target-employee"
                className="field-select field-select-highlight"
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                required
              >
                <option value="">-- Choose an Employee --</option>
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.role || 'Staff'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Employee Overview Banner */}
          {selectedEmployee && (
            <div className="emp-overview-card">
              {selectedEmployee.profileImage ? (
                <img
                  src={getImageUrl(selectedEmployee.profileImage)}
                  alt={selectedEmployee.name}
                  className="emp-avatar-initials emp-avatar-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fallback = e.currentTarget.parentElement?.querySelector('.emp-avatar-fallback');
                    if (fallback) fallback.classList.remove('avatar-hidden');
                  }}
                />
              ) : null}
              <div
                className={`emp-avatar-initials emp-avatar-fallback ${selectedEmployee.profileImage ? 'avatar-hidden' : ''}`}
                style={selectedEmployee.profileImage ? { display: 'none' } : {}}
              >
                {selectedEmployee.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="emp-info-col">
                <div className="emp-name-row">
                  <span className="emp-name-text">{selectedEmployee.name}</span>
                  <span className={`emp-role-pill ${isTeacher ? 'role-teacher' : 'role-staff'}`}>
                    {selectedEmployee.role || 'Staff'}
                  </span>
                  {alreadyPaidRecord ? (
                    <span className="emp-paid-badge">
                      ✓ Paid for {selectedMonth} {selectedYear}
                    </span>
                  ) : (
                    <span className="emp-unpaid-badge">
                      Pending Payment for {selectedMonth}
                    </span>
                  )}
                </div>
                <div className="emp-meta-row">
                  <span>Basic: <strong>LKR {basicSalary.toLocaleString()}</strong></span>
                  <span>•</span>
                  <span>Bank: <strong>{selectedEmployee.bankName || 'Not Set'}</strong></span>
                  <span>•</span>
                  <span>Acc: <strong>{selectedEmployee.accountNumber || 'Not Set'}</strong></span>
                </div>
              </div>
            </div>
          )}

          {selectedEmployee ? (
            <div className="monthly-calculation-grid">
              {/* LEFT COLUMN: Auto-Calculated Earnings & Deductions */}
              <div className="calc-col-left">
                {/* 1. Basic Salary Card */}
                <div className="calc-item-card">
                  <div className="calc-item-header">
                    <span className="calc-item-title">1. Base Salary</span>
                    <span className="calc-amount-val">
                      LKR {basicSalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <p className="calc-sub-note">Fixed monthly contractual salary</p>
                </div>

                {/* 2. Teacher Class Income & Share (If Teacher) */}
                {isTeacher && (
                  <div className="calc-item-card teacher-income-card">
                    <div className="calc-item-header">
                      <div className="teacher-share-title-box">
                        <span className="calc-item-title">
                          2. Teaching Revenue Share ({teacherIncomeData?.commissionPercentage ?? selectedEmployee?.commissionPercentage ?? 60}%)
                        </span>
                        <span className="share-pct-pill">Auto Calculated</span>
                      </div>
                      <span className="calc-amount-val calc-val-green">
                        + LKR {teacherShare.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>

                    {loadingTeacherIncome ? (
                      <div className="teacher-income-loading">
                        <span className="mini-spinner" />
                        <span>Calculating class revenue for {selectedMonth}...</span>
                      </div>
                    ) : teacherIncomeData && teacherIncomeData.classes?.length > 0 ? (
                      <div className="teacher-classes-mini-table">
                        <div className="mini-table-head">
                          <span>Subject &amp; Grade</span>
                          <span>Students</span>
                          <span>Revenue</span>
                          <span>Teacher ({teacherIncomeData?.commissionPercentage ?? selectedEmployee?.commissionPercentage ?? 60}%)</span>
                        </div>
                        {teacherIncomeData.classes.map((cls, idx) => (
                          <div key={idx} className="mini-table-row">
                            <span className="cls-name-txt">{cls.subjectName} ({cls.grade})</span>
                            <span className="cls-count-txt">{cls.studentCount || 0}</span>
                            <span className="cls-rev-txt">LKR {Number(cls.income || 0).toLocaleString()}</span>
                            <span className="cls-share-txt">LKR {Number(cls.teacherShare || 0).toLocaleString()}</span>
                          </div>
                        ))}
                        <div className="mini-table-footer">
                          <span>Total Student Fee Collections: <strong>LKR {teacherTotalClassIncome.toLocaleString()}</strong></span>
                        </div>
                      </div>
                    ) : (
                      <p className="calc-sub-note text-amber">
                        No student monthly fee collections found for {selectedMonth}. Teacher share is LKR 0.00.
                      </p>
                    )}
                  </div>
                )}

                {/* 3. Additional Manual Commission */}
                <div className="calc-item-card">
                  <div className="calc-item-header">
                    <span className="calc-item-title">{isTeacher ? '3. Additional Bonus / Commission' : '2. Performance Commission'}</span>
                    <div className="calc-input-wrap">
                      <span className="input-prefix">LKR</span>
                      <input
                        type="number"
                        className="calc-mini-input"
                        value={extraCommission}
                        onChange={(e) => setExtraCommission(e.target.value)}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  <p className="calc-sub-note">Any extra bonus or incentive to include</p>
                </div>

                {/* Overtime (OT) Allowance Card */}
                <div className="calc-item-card ot-calculation-card">
                  <div className="calc-item-header">
                    <div className="teacher-share-title-box">
                      <span className="calc-item-title">
                        {isTeacher ? '4. Overtime (OT) Allowance' : '3. Overtime (OT) Allowance'}
                      </span>
                      {numOtHours > 0 && (
                        <span className="share-pct-pill" style={{ background: '#DCFCE7', color: '#166534' }}>
                          OT Calculated
                        </span>
                      )}
                    </div>
                    <span className="calc-amount-val calc-val-green">
                      + LKR {otAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #E2E8F0' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        OT Hours Worked
                      </label>
                      <div className="calc-input-wrap">
                        <input
                          type="number"
                          className="calc-mini-input"
                          value={otHours}
                          onChange={(e) => setOtHours(e.target.value)}
                          placeholder="0"
                          min="0"
                          step="0.5"
                        />
                        <span className="input-prefix" style={{ borderLeft: '1px solid #E2E8F0', borderRight: 'none', padding: '0 6px' }}>hrs</span>
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        OT Rate / Hour
                      </label>
                      <div className="calc-input-wrap">
                        <span className="input-prefix">LKR</span>
                        <input
                          type="number"
                          className="calc-mini-input"
                          value={otRate}
                          onChange={(e) => setOtRate(e.target.value)}
                          placeholder="500"
                          min="0"
                          step="10"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="calc-sub-note" style={{ marginTop: '6px' }}>
                    {numOtHours > 0
                      ? `✓ ${numOtHours} hrs × LKR ${numOtRate.toLocaleString()} = LKR ${otAmount.toLocaleString()} added to monthly payout`
                      : 'Enter overtime hours to automatically calculate & sum into salary'}
                  </p>
                </div>

                {/* 5. Excess Leave Deduction (නිවාඩු කැපීම්) */}
                <div className={`calc-item-card ${leaveInfo.deduction > 0 ? 'card-deduction-active' : ''}`}>
                  <div className="calc-item-header">
                    <div className="deduction-title-box">
                      <span className="calc-item-title">{isTeacher ? '5. Excess Leave Deduction' : '4. Excess Leave Deduction'}</span>
                      {leaveInfo.excessDays > 0 ? (
                        <span className="deduction-pill-red">{leaveInfo.excessDays} Day(s) Excess</span>
                      ) : (
                        <span className="deduction-pill-ok">Quota OK</span>
                      )}
                    </div>
                    <span className={`calc-amount-val ${leaveInfo.deduction > 0 ? 'calc-val-red' : ''}`}>
                      {leaveInfo.deduction > 0 ? `- LKR ${leaveInfo.deduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'LKR 0.00'}
                    </span>
                  </div>

                  <div className="leave-details-summary">
                    <div className="leave-detail-stat">
                      <span className="lbl">Approved Leaves:</span>
                      <strong>{leaveInfo.approvedDays} Day(s)</strong>
                    </div>
                    <div className="leave-detail-stat">
                      <span className="lbl">Allowed Quota:</span>
                      <strong>{leaveInfo.allowedLeaves} Day(s)</strong>
                    </div>
                    <div className="leave-detail-stat">
                      <span className="lbl">Unpaid Excess:</span>
                      <strong className={leaveInfo.excessDays > 0 ? 'text-red' : ''}>{leaveInfo.excessDays} Day(s)</strong>
                    </div>
                  </div>

                  {leaveInfo.excessDays > 0 ? (
                    <p className="leave-rule-hint">
                      ⚠️ Deducted {leaveInfo.excessDays} extra day(s) exceeding allowed quota (@ LKR {leaveInfo.dailyRate.toLocaleString()}/day).
                    </p>
                  ) : (
                    <p className="calc-sub-note text-green">
                      ✓ Leaves taken ({leaveInfo.approvedDays}d) are within monthly allowed quota ({leaveInfo.allowedLeaves}d). No salary deduction applied.
                    </p>
                  )}
                </div>

                {/* 6. Salary Advance Deduction */}
                <div className={`calc-item-card ${advanceDeduction > 0 ? 'card-deduction-active' : ''}`}>
                  <div className="calc-item-header">
                    <span className="calc-item-title">{isTeacher ? '6. Salary Advance Deduction' : '5. Salary Advance Deduction'}</span>
                    <span className={`calc-amount-val ${advanceDeduction > 0 ? 'calc-val-red' : ''}`}>
                      {advanceDeduction > 0 ? `- LKR ${advanceDeduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'LKR 0.00'}
                    </span>
                  </div>
                  {advanceDeduction > 0 ? (
                    <p className="leave-rule-hint">
                      ⚠️ Active salary advance scheduled for deduction in {selectedMonth}.
                    </p>
                  ) : (
                    <p className="calc-sub-note">No outstanding advances scheduled for {selectedMonth}.</p>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: Total Summary & Payment Settlement Form */}
              <div className="calc-col-right">
                {/* Highlighted Net Salary Card */}
                <div className="net-salary-banner-card">
                  <span className="net-banner-label">NET CALCULATED SALARY ({selectedMonth.toUpperCase()})</span>
                  <div className="net-banner-amount">
                    <span className="currency">LKR</span>
                    <span className="figure">{netSalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="net-banner-formula">
                    <span>Basic ({basicSalary.toLocaleString()})</span>
                    {teacherShare > 0 && <span> + Class Share ({teacherShare.toLocaleString()})</span>}
                    {numExtraCommission > 0 && <span> + Comm ({numExtraCommission.toLocaleString()})</span>}
                    {otAmount > 0 && <span> + OT ({otAmount.toLocaleString()})</span>}
                    {advanceDeduction > 0 && <span> - Adv ({advanceDeduction.toLocaleString()})</span>}
                    {leaveInfo.deduction > 0 && <span> - Leave Ded ({leaveInfo.deduction.toLocaleString()})</span>}
                  </div>
                </div>

                {/* Payment Disbursement Details */}
                <div className="payment-details-card">
                  <h4 className="payment-card-heading">DISBURSEMENT &amp; PAYMENT DETAILS</h4>

                  <div className="payment-method-tabs">
                    {['Bank Transfer', 'Cash', 'Cheque', 'Card', 'Online'].map(method => (
                      <button
                        key={method}
                        type="button"
                        className={`pm-tab-btn ${paymentMethod === method ? 'is-active' : ''}`}
                        onClick={() => setPaymentMethod(method)}
                      >
                        {method}
                      </button>
                    ))}
                  </div>

                  <div className="pay-fields-grid">
                    <div className="pay-field-group">
                      <label className="pay-lbl">Payment Date</label>
                      <input
                        type="date"
                        name="paymentDate"
                        className="pay-input"
                        value={payForm.paymentDate}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    {paymentMethod === 'Bank Transfer' && (
                      <>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Transaction Reference *</label>
                          <input
                            type="text"
                            name="transactionReference"
                            className="pay-input"
                            value={payForm.transactionReference}
                            onChange={handleInputChange}
                            placeholder="e.g. FT26101012345"
                            required
                          />
                        </div>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Bank &amp; Branch</label>
                          <input
                            type="text"
                            name="issuingBankAndBranch"
                            className="pay-input"
                            value={payForm.issuingBankAndBranch}
                            onChange={handleInputChange}
                            placeholder="Bank & Branch"
                          />
                        </div>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Account Number</label>
                          <input
                            type="text"
                            name="accountNumber"
                            className="pay-input"
                            value={payForm.accountNumber}
                            onChange={handleInputChange}
                            placeholder="Account Number"
                          />
                        </div>
                      </>
                    )}

                    {paymentMethod === 'Cheque' && (
                      <>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Cheque Number *</label>
                          <input
                            type="text"
                            name="chequeNumber"
                            className="pay-input"
                            value={payForm.chequeNumber}
                            onChange={handleInputChange}
                            placeholder="e.g. 004521"
                            required
                          />
                        </div>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Cheque Date *</label>
                          <input
                            type="date"
                            name="chequeDate"
                            className="pay-input"
                            value={payForm.chequeDate}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                        <div className="pay-field-group full-width">
                          <label className="pay-lbl">Issuing Bank &amp; Branch</label>
                          <input
                            type="text"
                            name="issuingBankAndBranch"
                            className="pay-input"
                            value={payForm.issuingBankAndBranch}
                            onChange={handleInputChange}
                            placeholder="Commercial Bank, Kandy"
                          />
                        </div>
                      </>
                    )}

                    {paymentMethod === 'Cash' && (
                      <div className="pay-field-group full-width">
                        <label className="pay-lbl">Cash Receipt / Voucher Number</label>
                        <input
                          type="text"
                          name="receiptNumber"
                          className="pay-input"
                          value={payForm.receiptNumber}
                          onChange={handleInputChange}
                          placeholder="e.g. REC-123456"
                        />
                      </div>
                    )}

                    {paymentMethod === 'Online' && (
                      <>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Online Gateway / Platform</label>
                          <input
                            type="text"
                            name="onlinePlatform"
                            className="pay-input"
                            value={payForm.onlinePlatform}
                            onChange={handleInputChange}
                            placeholder="e.g. BOC Online Banking"
                          />
                        </div>
                        <div className="pay-field-group">
                          <label className="pay-lbl">Transaction Reference *</label>
                          <input
                            type="text"
                            name="transactionReference"
                            className="pay-input"
                            value={payForm.transactionReference}
                            onChange={handleInputChange}
                            placeholder="e.g. ONL-987654"
                            required
                          />
                        </div>
                      </>
                    )}

                    <div className="pay-field-group full-width">
                      <label className="pay-lbl">Notes / Comments (Optional)</label>
                      <input
                        type="text"
                        name="notes"
                        className="pay-input"
                        value={payForm.notes}
                        onChange={handleInputChange}
                        placeholder={`Monthly salary payout for ${selectedMonth} ${selectedYear}`}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="modal-actions-bar">
                  <button type="button" className="btn-modal-cancel" onClick={onClose} disabled={isSubmitting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-modal-confirm-pay" disabled={isSubmitting || netSalary <= 0}>
                    {isSubmitting ? (
                      <>
                        <span className="mini-spinner" />
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>Confirm &amp; Pay LKR {netSalary.toLocaleString()}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-emp-selected-state">
              <div className="empty-state-icon">👥</div>
              <h3>Select an employee above</h3>
              <p>Choose any employee to auto-calculate their monthly salary, teaching commission share, and leave deductions.</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AddMonthlySalaryModal;
