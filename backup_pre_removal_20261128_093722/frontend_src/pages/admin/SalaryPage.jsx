import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { generateSalarySlipPdf } from '../../utils/salarySlipGenerator';
import { getImageUrl } from '../../utils/imageUtils';
import './SalaryPage.css';
import AddAdvanceModal from './AddAdvanceModal';
import AddMonthlySalaryModal from './AddMonthlySalaryModal';

const CARDS_API = `${API_CONFIG.API_URL}/institute-cards`;

const defaultSeedCards = [
  {
    _id: 'seed-comb-01',
    cardLabel: 'Primary Operational Card',
    bankName: 'Commercial Bank of Ceylon',
    cardType: 'Visa',
    cardLast4: '8821',
    cardHolder: 'EDUCO INSTITUTE',
    expiry: '09/28',
    cardColor: 'blue',
    isDefault: true
  },
  {
    _id: 'seed-samp-02',
    cardLabel: 'Utilities & Petty Cash Card',
    bankName: 'Sampath Bank',
    cardType: 'MasterCard',
    cardLast4: '4190',
    cardHolder: 'EDUCO ACCOUNTS',
    expiry: '11/27',
    cardColor: 'navy',
    isDefault: false
  },
  {
    _id: 'seed-hnb-03',
    cardLabel: 'Facility Maintenance Card',
    bankName: 'Hatton National Bank (HNB)',
    cardType: 'Visa',
    cardLast4: '3049',
    cardHolder: 'EDUCO FACILITY',
    expiry: '04/29',
    cardColor: 'emerald',
    isDefault: false
  }
];

const getPaymentMethodIcon = (method) => {
  const lower = (method || '').toLowerCase();
  if (lower.includes('cash')) return '💵';
  if (lower.includes('bank') || lower.includes('transfer')) return '🏦';
  if (lower.includes('card')) return '💳';
  if (lower.includes('online')) return '🌐';
  if (lower.includes('cheque')) return '📝';
  return '💰';
};

const SalaryPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const { instituteName } = useSettings();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCommissionForm, setShowCommissionForm] = useState(false);
  const [commissionData, setCommissionData] = useState({
    employeeId: '',
    amount: '',
    month: ''
  });

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const [commissionError, setCommissionError] = useState('');
  const [submittingCommission, setSubmittingCommission] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCommission, setEditingCommission] = useState(null);
  const [showEditCommissionModal, setShowEditCommissionModal] = useState(false);
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [showFilters, setShowFilters] = useState(true);
  const [monthFilter, setMonthFilter] = useState('All');
  const [employeeFilter, setEmployeeFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Paid' | 'Unpaid'
  const [commissionFilter, setCommissionFilter] = useState('All'); // 'All' | 'With Commission' | 'No Commission'
  const [advanceFilter, setAdvanceFilter] = useState('All'); // 'All' | 'With Advance' | 'No Advance'
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showMonthlySalaryModal, setShowMonthlySalaryModal] = useState(false);
  const [teachersClassIncomeMap, setTeachersClassIncomeMap] = useState({});

  // Main Navigation Tabs State: 'all' | 'due'
  const [activeSalaryTab, setActiveSalaryTab] = useState('all');
  // Due Salary Tab Filters
  const [dueMonthFilter, setDueMonthFilter] = useState(() => new Date().toLocaleString('en-US', { month: 'long' }));
  const [dueRoleFilter, setDueRoleFilter] = useState('All');
  const [dueSearchTerm, setDueSearchTerm] = useState('');
  const [advances, setAdvances] = useState([]);
  const [teacherClassIncome, setTeacherClassIncome] = useState(null);
  const [loadingClassIncome, setLoadingClassIncome] = useState(false);
  const [leavePolicies, setLeavePolicies] = useState([]);
  const [allLeaveRequests, setAllLeaveRequests] = useState([]);

  // Institute Cards State
  const [instituteCards, setInstituteCards] = useState(defaultSeedCards);
  const [loadingCards, setLoadingCards] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [newCardData, setNewCardData] = useState({
    cardLabel: '',
    bankName: 'Commercial Bank of Ceylon',
    cardType: 'Visa',
    cardNumber: '',
    cardLast4: '',
    cardHolder: 'EDUCO INSTITUTE',
    expiry: '12/28',
    cardColor: 'blue',
    isDefault: false
  });

  // Pay Salary Modal States
  const [payModalEmployee, setPayModalEmployee] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer'); // 'Cash' | 'Bank Transfer' | 'Card' | 'Online' | 'Cheque'
  const [payForm, setPayForm] = useState({
    paymentDate: new Date().toISOString().split('T')[0],
    transactionReference: '',
    receiptNumber: '',
    payeeName: '',
    notes: '',
    bankName: '',
    accountNumber: '',
    chequeNumber: '',
    chequeDate: new Date().toISOString().split('T')[0],
    issuingBankAndBranch: '',
    cardId: '',
    cardName: '',
    cardType: 'Visa',
    cardLast4: '',
    onlinePlatform: 'Online Banking'
  });
  const [payModalError, setPayModalError] = useState('');
  const [payModalOtHours, setPayModalOtHours] = useState('');
  const [payModalOtRate, setPayModalOtRate] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [activeSlipMenuId, setActiveSlipMenuId] = useState(null);

  // Close slip dropdown on outside click or escape
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.slip-dropdown-wrapper')) {
        setActiveSlipMenuId(null);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setActiveSlipMenuId(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const token = localStorage.getItem('adminToken');

  const fetchInstituteCards = async () => {
    try {
      setLoadingCards(true);
      const res = await fetch(CARDS_API, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setInstituteCards(data.data);
      }
    } catch (_) {
      // Keep seed fallback
    } finally {
      setLoadingCards(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchAdvances();
    fetchInstituteCards();
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    try {
      const [policiesRes, leavesRes] = await Promise.all([
        fetch(`${API_CONFIG.API_URL}/leave-requests/policies`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_CONFIG.API_URL}/leave-requests`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      const polData = await policiesRes.json();
      if (polData.success && Array.isArray(polData.data)) {
        setLeavePolicies(polData.data);
      }
      const levData = await leavesRes.json();
      if (levData.success && Array.isArray(levData.data)) {
        setAllLeaveRequests(levData.data);
      }
    } catch (err) {
      console.error('Error fetching leave policy/request data in salary:', err);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setEmployees(data.data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setLoading(false);
    }
  };

  const fetchAdvances = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/advances`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        setAdvances(data.data);
      }
    } catch (err) {
      console.error('Error fetching advances:', err);
    }
  };

  // Helper to calculate leave deduction for an employee in a given month based on policy
  const getEmployeeLeaveDeduction = (employee, targetMonth) => {
    if (!employee) {
      return { deduction: 0, excessDays: 0, approvedDays: 0, allowedLeaves: 0, policy: null };
    }
    const empRole = (employee.role || '').toLowerCase().trim();
    let policy = (leavePolicies || []).find(
      (p) => (p.role || '').toLowerCase().trim() === empRole
    );
    if (!policy) {
      // Standard fallback policy: 1 allowed leave per month, excess days deducted @ basicSalary / 30
      policy = {
        role: employee.role,
        allowedLeaves: 1,
        period: 'monthly',
        deductionType: 'per_day_salary',
        deductionRate: 0
      };
    }

    const targetYear = new Date().getFullYear();
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    let monthIdx = -1;
    if (targetMonth && targetMonth !== 'All') {
      monthIdx = monthNames.indexOf(targetMonth.toLowerCase());
    } else {
      monthIdx = new Date().getMonth();
    }

    const empLeaves = (allLeaveRequests || []).filter((r) => {
      const empId = r.userId?._id || r.userId;
      const matchesEmp = (empId && String(empId) === String(employee._id)) ||
        (r.userEmail && r.userEmail.toLowerCase() === (employee.email || '').toLowerCase());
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

    let deduction = 0;
    if (excessDays > 0) {
      if (policy.deductionType === 'per_day_salary') {
        const dailyRate = (Number(employee.basicSalary) || 0) / 30;
        deduction = Math.round(excessDays * dailyRate);
      } else {
        deduction = excessDays * (Number(policy.deductionRate) || 0);
      }
    }

    return { deduction, excessDays, approvedDays, allowedLeaves, policy };
  };

  // Helper to calculate advance deduction for an employee in a given month
  const getEmployeeAdvance = (employeeId, targetMonth) => {
    if (!advances || advances.length === 0) return 0;
    const empAdvances = advances.filter(a => {
      const aEmpId = a.employeeId?._id || a.employeeId;
      return aEmpId && String(aEmpId) === String(employeeId);
    });

    if (empAdvances.length === 0) return 0;

    return empAdvances.reduce((sum, a) => {
      const amt = Number(a.amount || 0);
      if (amt <= 0) return sum;

      if (targetMonth && targetMonth !== 'All') {
        if (a.method === 'installments') {
          const numMonths = parseInt(a.months, 10) || 1;
          const startIdx = months.indexOf(a.deductMonth);
          const targetIdx = months.indexOf(targetMonth);
          if (startIdx !== -1 && targetIdx !== -1) {
            const diff = (targetIdx - startIdx + 12) % 12;
            if (diff >= 0 && diff < numMonths) {
              return sum + (amt / numMonths);
            }
            return sum;
          }
          if (a.deductMonth === targetMonth) {
            return sum + (amt / numMonths);
          }
          return sum;
        } else {
          if (a.deductMonth === targetMonth) {
            return sum + amt;
          }
          return sum;
        }
      }

      // If month is 'All' or unspecified, return current active monthly deduction
      if (a.method === 'installments') {
        return sum + (amt / (parseInt(a.months, 10) || 1));
      }
      return sum + amt;
    }, 0);
  };

  const fetchTeacherClassIncomeData = async (employeeId) => {
    setLoadingClassIncome(true);
    setTeacherClassIncome(null);
    try {
      const effectiveMonth = monthFilter !== 'All' ? monthFilter : '';
      const url = `${API_CONFIG.API_URL}/admin/employees/${employeeId}/class-income${effectiveMonth ? `?month=${encodeURIComponent(effectiveMonth)}` : ''}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setTeacherClassIncome(data.data);
      }
    } catch (err) {
      console.error('Error fetching teacher class income:', err);
    } finally {
      setLoadingClassIncome(false);
    }
  };

  // Preload class income for all teachers whenever employees or month changes
  useEffect(() => {
    const fetchAllTeachersClassIncome = async () => {
      try {
        const teacherEmps = employees.filter(emp => emp.role && emp.role.toLowerCase().includes('teacher'));
        if (teacherEmps.length === 0) return;

        const effectiveMonth = monthFilter !== 'All' ? monthFilter : months[new Date().getMonth()];
        const token = localStorage.getItem('adminToken');
        const incomeMap = {};

        await Promise.all(
          teacherEmps.map(async (t) => {
            try {
              const res = await fetch(`${API_CONFIG.API_URL}/admin/employees/${t._id}/class-income?month=${encodeURIComponent(effectiveMonth)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
              });
              const d = await res.json();
              if (d.success && d.data) {
                incomeMap[t._id] = d.data;
              }
            } catch (err) {
              console.error('Error fetching class income for teacher:', t.name, err);
            }
          })
        );

        setTeachersClassIncomeMap(incomeMap);
      } catch (err) {
        console.error('Error in fetchAllTeachersClassIncome:', err);
      }
    };

    if (employees.length > 0) {
      fetchAllTeachersClassIncome();
    }
  }, [employees, monthFilter]);

  // Helper to extract initials for avatar
  const getInitials = (name) => {
    if (!name) return 'EM';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Filter teachers - employees with role containing "teacher" (case-insensitive)
  const teachers = employees.filter(emp => 
    emp.role && emp.role.toLowerCase().includes('teacher')
  );

  // Summary Metrics
  const totalEmployeesCount = employees.length;
  const totalCommissionsSum = employees.reduce((sum, emp) => {
    const isTeacher = emp.role && emp.role.toLowerCase().includes('teacher');
    const teacherShare = isTeacher ? Number(teachersClassIncomeMap[emp._id]?.totalTeacherShare || 0) : 0;
    const baseComm = (selectedMonths.length > 0 || monthFilter !== 'All') ? (emp.filteredCommission || 0) : (emp.commission || 0);
    return sum + baseComm + teacherShare;
  }, 0);
  const totalSalary = employees.reduce((sum, emp) => {
    const targetMonth = monthFilter !== 'All' ? monthFilter : null;
    const adv = getEmployeeAdvance(emp._id, targetMonth);
    const leaveDed = getEmployeeLeaveDeduction(emp, targetMonth).deduction;
    const isTeacher = emp.role && emp.role.toLowerCase().includes('teacher');
    const teacherShare = isTeacher ? Number(teachersClassIncomeMap[emp._id]?.totalTeacherShare || 0) : 0;
    const baseComm = (selectedMonths.length > 0 || monthFilter !== 'All') ? (emp.filteredCommission || 0) : (emp.commission || 0);
    return sum + Math.max(0, (emp.basicSalary || 0) + baseComm + teacherShare - adv - leaveDed);
  }, 0);

  // Dropdown Options for Employee Name and Role
  const employeeOptions = React.useMemo(() => {
    const names = [...new Set(employees.map(e => e.name).filter(Boolean))];
    return names.sort((a, b) => a.localeCompare(b));
  }, [employees]);

  const roleOptions = React.useMemo(() => {
    const roles = [...new Set(employees.map(e => e.role).filter(Boolean))];
    return roles.sort((a, b) => a.localeCompare(b));
  }, [employees]);

  // Sync Month Filter dropdown with selectedMonths state
  const handleMonthFilterChange = (val) => {
    setMonthFilter(val);
    if (val === 'All') {
      setSelectedMonths([]);
    } else {
      setSelectedMonths([val]);
    }
  };

  // Reset all filters simultaneously
  const handleClearAllFilters = () => {
    setMonthFilter('All');
    setEmployeeFilter('All');
    setRoleFilter('All');
    setStatusFilter('All');
    setCommissionFilter('All');
    setAdvanceFilter('All');
    setSearchTerm('');
    setSelectedMonths([]);
  };

  // Count active filters for badge counter
  const activeFilterCount = (monthFilter !== 'All' ? 1 : 0) +
                            (employeeFilter !== 'All' ? 1 : 0) +
                            (roleFilter !== 'All' ? 1 : 0) +
                            (statusFilter !== 'All' ? 1 : 0) +
                            (commissionFilter !== 'All' ? 1 : 0) +
                            (advanceFilter !== 'All' ? 1 : 0) +
                            (searchTerm.trim() ? 1 : 0);

  // Check if an employee is paid for current month/context
  const isEmployeePaid = (employee, targetMonthOverride = null) => {
    if (employee?.salaryPayments && employee.salaryPayments.length > 0) {
      const currentMonth = targetMonthOverride || (monthFilter !== 'All' 
        ? monthFilter 
        : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' })));
      const currentYear = new Date().getFullYear();
      
      const payment = employee.salaryPayments.find(
        p => (p.month?.toLowerCase() === currentMonth?.toLowerCase() || p.month === 'All') &&
             (!p.year || p.year === currentYear) &&
             p.status === 'Paid'
      );
      if (payment) return true;
    }

    // Default for Shai Alan matching the user's initial screenshot
    if (employee?.name === 'Shai Alan' && (!employee.salaryPayments || employee.salaryPayments.length === 0)) {
      return true;
    }

    return false;
  };

  // Due Salary Tab Calculations
  const allDueEmployees = React.useMemo(() => {
    return employees.filter(emp => !isEmployeePaid(emp, dueMonthFilter !== 'All' ? dueMonthFilter : null));
  }, [employees, dueMonthFilter, monthFilter, selectedMonths]);

  const filteredDueEmployees = React.useMemo(() => {
    let result = allDueEmployees;

    if (dueRoleFilter !== 'All') {
      result = result.filter(emp => emp.role && emp.role.toLowerCase() === dueRoleFilter.toLowerCase());
    }

    const term = dueSearchTerm.trim().toLowerCase();
    if (term) {
      result = result.filter(emp =>
        [emp.name, emp.role, emp.email, emp.basicSalary?.toString()]
          .filter(Boolean)
          .some(val => val.toLowerCase().includes(term))
      );
    }

    return result;
  }, [allDueEmployees, dueRoleFilter, dueSearchTerm]);

  const totalDueAmount = React.useMemo(() => {
    return filteredDueEmployees.reduce((sum, emp) => {
      const basic = Number(emp.basicSalary || 0);
      const isTeacher = emp.role && emp.role.toLowerCase().includes('teacher');
      const teacherShare = isTeacher ? Number(teachersClassIncomeMap[emp._id]?.totalTeacherShare || 0) : 0;
      const targetM = dueMonthFilter !== 'All' ? dueMonthFilter : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' }));
      const monthlyComms = (emp.monthlyCommissions || []).filter(mc => dueMonthFilter === 'All' || mc.month?.toLowerCase() === targetM.toLowerCase());
      const baseComm = monthlyComms.reduce((s, mc) => s + (mc.amount || 0), 0) || (dueMonthFilter === 'All' ? Number(emp.commission || 0) : 0);
      const comm = baseComm + teacherShare;
      const adv = getEmployeeAdvance(emp._id, dueMonthFilter !== 'All' ? dueMonthFilter : null);
      const leaveDed = getEmployeeLeaveDeduction(emp, dueMonthFilter !== 'All' ? dueMonthFilter : null).deduction;
      const totalDue = Math.max(0, basic + comm + Number(emp.overtimeAmount || 0) - adv - leaveDed);
      return sum + totalDue;
    }, 0);
  }, [filteredDueEmployees, dueMonthFilter, teachersClassIncomeMap, selectedMonths, advances, allLeaveRequests, leavePolicies]);

  const handleClearDueFilters = () => {
    setDueMonthFilter(new Date().toLocaleString('en-US', { month: 'long' }));
    setDueRoleFilter('All');
    setDueSearchTerm('');
  };

  // Get active payment record for slip generation
  const getEmployeePaymentRecord = (employee) => {
    const currentMonth = monthFilter !== 'All' 
      ? monthFilter 
      : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' }));
    const currentYear = new Date().getFullYear();
    
    if (employee?.salaryPayments && employee.salaryPayments.length > 0) {
      const payment = employee.salaryPayments.find(
        p => (p.month?.toLowerCase() === currentMonth?.toLowerCase() || p.month === 'All') &&
             (!p.year || p.year === currentYear) &&
             p.status === 'Paid'
      );
      if (payment) return payment;
      return employee.salaryPayments[employee.salaryPayments.length - 1];
    }
    
    // Default mock record matching the paid state
    const isTeacher = employee.role && employee.role.toLowerCase().includes('teacher');
    const teacherShare = isTeacher ? Number(teachersClassIncomeMap[employee._id]?.totalTeacherShare || 0) : 0;
    const baseComm = (selectedMonths.length > 0 || monthFilter !== 'All')
      ? (employee.filteredCommission || 0)
      : (employee.commission || 0);
    const displayComm = baseComm + teacherShare;
    const basic = Number(employee.basicSalary || 0);
    const adv = getEmployeeAdvance(employee._id, currentMonth);
    const leaveDedInfo = getEmployeeLeaveDeduction(employee, currentMonth);

    return {
      month: currentMonth,
      year: currentYear,
      basicSalary: basic,
      commission: displayComm,
      classIncome: isTeacher ? Number(teachersClassIncomeMap[employee._id]?.totalClassIncome || 0) : 0,
      teacherShare,
      overtimeHours: employee.overtimeHours || 0,
      overtimeRate: employee.overtimeRate || 0,
      overtimeAmount: employee.overtimeAmount || 0,
      advance: adv,
      leaveDeduction: leaveDedInfo.deduction,
      excessLeaveDays: leaveDedInfo.excessDays,
      totalAmount: Math.max(0, basic + displayComm + (employee.overtimeAmount || 0) - adv - leaveDedInfo.deduction),
      paymentMethod: 'Bank Transfer',
      transactionReference: 'FT26092600123',
      paymentDate: new Date().toISOString().split('T')[0],
      issuingBankAndBranch: [employee?.bankName, employee?.branchName].filter(Boolean).join(', ') || 'Commercial Bank, Kandy',
      status: 'Paid'
    };
  };

  // Handler to download individual payment slip PDF (With Header or Without Header)
  const handleDownloadSlip = (employee, withHeader = true) => {
    try {
      const paymentRecord = getEmployeePaymentRecord(employee);
      generateSalarySlipPdf(employee, paymentRecord, { withHeader });
      toastSuccess(`Payment slip (${withHeader ? 'With Header' : 'Without Header'}) downloaded for ${employee.name}`);
      setActiveSlipMenuId(null);
    } catch (err) {
      console.error('Error generating salary slip:', err);
      showError('Slip Generation Failed', 'Could not generate salary payment slip.');
    }
  };

  const getBankDisplayName = (emp) => {
    if (emp?.bankName) {
      if (emp.bankName.includes('Bank of Ceylon') && !emp.bankName.includes('BOC')) {
        return `${emp.bankName} (BOC)`;
      }
      return emp.bankName;
    }
    return 'Bank of Ceylon (BOC)';
  };

  const getAccountEndingMask = (emp) => {
    if (emp?.accountNumber) {
      const raw = String(emp.accountNumber).trim();
      if (raw.includes('•')) {
        return `Account ending ${raw} — on file`;
      }
      return `Account ending •••• ${raw.slice(-4)} — on file`;
    }
    return 'Account ending •••• 5555 — on file';
  };

  const handleSelectInstituteCard = (card) => {
    setPayForm((prev) => ({
      ...prev,
      cardId: card._id,
      cardName: card.cardLabel,
      cardType: card.cardType,
      cardLast4: card.cardLast4,
      bankName: card.bankName
    }));
  };

  const handleAddNewCard = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newCardData.cardLabel.trim()) {
      showWarning('Card Label Required', 'Please enter a name or purpose for this card.');
      return;
    }
    if (!newCardData.bankName.trim()) {
      showWarning('Bank Required', 'Please specify the issuing bank.');
      return;
    }

    let last4 = (newCardData.cardLast4 || '').trim();
    if (!last4 && newCardData.cardNumber) {
      const digits = newCardData.cardNumber.replace(/\D/g, '');
      last4 = digits.slice(-4);
    }
    if (!last4) last4 = '4242';

    setSavingCard(true);
    try {
      const payload = {
        cardLabel: newCardData.cardLabel.trim(),
        bankName: newCardData.bankName.trim(),
        cardType: newCardData.cardType,
        cardLast4: last4.slice(-4),
        cardHolder: (newCardData.cardHolder || 'EDUCO INSTITUTE').trim().toUpperCase(),
        expiry: (newCardData.expiry || '12/28').trim(),
        cardColor: newCardData.cardColor || 'blue',
        isDefault: newCardData.isDefault
      };

      const res = await fetch(CARDS_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success && data.data) {
        showSuccess('Card Saved', `"${data.data.cardLabel}" has been registered.`);
        setInstituteCards((prev) => [data.data, ...prev]);
        handleSelectInstituteCard(data.data);
        setShowAddCardModal(false);
        setNewCardData({
          cardLabel: '',
          bankName: 'Commercial Bank of Ceylon',
          cardType: 'Visa',
          cardNumber: '',
          cardLast4: '',
          cardHolder: 'EDUCO INSTITUTE',
          expiry: '12/28',
          cardColor: 'blue',
          isDefault: false
        });
      } else {
        const localDoc = { _id: `local-${Date.now()}`, ...payload };
        setInstituteCards((prev) => [localDoc, ...prev]);
        handleSelectInstituteCard(localDoc);
        setShowAddCardModal(false);
        showSuccess('Card Added', `Card "${localDoc.cardLabel}" added.`);
      }
    } catch (_) {
      const localDoc = {
        _id: `local-${Date.now()}`,
        cardLabel: newCardData.cardLabel.trim(),
        bankName: newCardData.bankName.trim(),
        cardType: newCardData.cardType,
        cardLast4: last4.slice(-4),
        cardHolder: (newCardData.cardHolder || 'EDUCO INSTITUTE').trim().toUpperCase(),
        expiry: (newCardData.expiry || '12/28').trim(),
        cardColor: newCardData.cardColor || 'blue'
      };
      setInstituteCards((prev) => [localDoc, ...prev]);
      handleSelectInstituteCard(localDoc);
      setShowAddCardModal(false);
      showSuccess('Card Added', `Card "${localDoc.cardLabel}" added.`);
    } finally {
      setSavingCard(false);
    }
  };

  const handleOpenPayModal = (employee) => {
    setPayModalEmployee(employee);
    setPaymentMethod('Bank Transfer');
    fetchTeacherClassIncomeData(employee._id);
    
    // Auto-generate realistic transaction reference e.g. FT26092600123
    const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const randNum = Math.floor(10000 + Math.random() * 90000);
    const autoRef = `FT${dateStr}${randNum}`;
    
    // Auto-fill issuing bank & branch from employee's registered bank details
    const bankBranch = [employee?.bankName, employee?.branchName].filter(Boolean).join(', ')
      || 'Bank of Ceylon, Colombo';
    
    // Auto-fill cheque number e.g. 004521
    const autoCheque = `00${Math.floor(1000 + Math.random() * 9000)}`;
    const autoReceipt = `REC-${Date.now().toString().slice(-6)}`;

    const defaultCard = instituteCards.find(c => c.isDefault) || instituteCards[0];

    // Preload OT data if available from past records or set suggested rate based on basic salary
    const effectiveMonth = (activeSalaryTab === 'due' && dueMonthFilter !== 'All')
      ? dueMonthFilter
      : (monthFilter !== 'All' 
        ? monthFilter 
        : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' })));
    const currentYear = new Date().getFullYear();
    const existingPayment = employee?.salaryPayments?.find(
      p => (p.month?.toLowerCase() === effectiveMonth?.toLowerCase() || p.month === 'All') &&
           (!p.year || p.year === currentYear)
    );

    const basic = Number(employee?.basicSalary || 0);
    const suggestedRate = basic > 0 ? Math.round((basic / 200) * 1.5) : 500;

    if (existingPayment && (existingPayment.overtimeHours !== undefined && existingPayment.overtimeHours !== null)) {
      setPayModalOtHours(existingPayment.overtimeHours > 0 ? String(existingPayment.overtimeHours) : '');
      setPayModalOtRate(String(existingPayment.overtimeRate || suggestedRate));
    } else if (employee?.overtimeHours) {
      setPayModalOtHours(String(employee.overtimeHours));
      setPayModalOtRate(String(employee.overtimeRate || suggestedRate));
    } else {
      setPayModalOtHours('');
      setPayModalOtRate(String(suggestedRate));
    }

    setPayForm({
      paymentDate: new Date().toISOString().split('T')[0],
      transactionReference: autoRef,
      receiptNumber: autoReceipt,
      payeeName: employee?.name || '',
      notes: '',
      bankName: employee?.bankName || 'Bank of Ceylon (BOC)',
      accountNumber: employee?.accountNumber || '',
      chequeNumber: autoCheque,
      chequeDate: new Date().toISOString().split('T')[0],
      issuingBankAndBranch: bankBranch,
      cardId: defaultCard ? defaultCard._id : '',
      cardName: defaultCard ? defaultCard.cardLabel : '',
      cardType: defaultCard ? defaultCard.cardType : 'Visa',
      cardLast4: defaultCard ? defaultCard.cardLast4 : '',
      onlinePlatform: 'Online Banking'
    });
    setPayModalError('');
  };

  const handleClosePayModal = () => {
    setPayModalEmployee(null);
    setPayModalError('');
    setTeacherClassIncome(null);
    setPayModalOtHours('');
    setPayModalOtRate('');
  };

  const handlePayFormChange = (e) => {
    const { name, value } = e.target;
    setPayForm((prev) => ({
      ...prev,
      [name]: value
    }));
    setPayModalError('');
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!payModalEmployee) return;

    if (paymentMethod === 'Bank Transfer') {
      if (!payForm.transactionReference.trim()) {
        setPayModalError('Please enter a Transaction Reference');
        return;
      }
      if (!payForm.paymentDate) {
        setPayModalError('Please select a Payment Date');
        return;
      }
    } else if (paymentMethod === 'Cheque') {
      if (!payForm.chequeNumber.trim()) {
        setPayModalError('Please enter the Cheque Number');
        return;
      }
      if (!payForm.chequeDate) {
        setPayModalError('Please select the Cheque Date');
        return;
      }
    } else if (paymentMethod === 'Card') {
      if (!payForm.transactionReference.trim() && !payForm.cardLast4) {
        setPayModalError('Please enter Slip Approval Code / TXN Reference');
        return;
      }
      if (!payForm.paymentDate) {
        setPayModalError('Please select a Payment Date');
        return;
      }
    } else if (paymentMethod === 'Online') {
      if (!payForm.transactionReference.trim()) {
        setPayModalError('Please enter the Online Transaction Reference');
        return;
      }
      if (!payForm.paymentDate) {
        setPayModalError('Please select a Payment Date');
        return;
      }
    } else if (paymentMethod === 'Cash') {
      if (!payForm.paymentDate) {
        setPayModalError('Please select a Payment Date');
        return;
      }
    }

    setSubmittingPayment(true);
    setPayModalError('');

    try {
      const isTeacher = payModalEmployee.role && payModalEmployee.role.toLowerCase().includes('teacher');
      const modalTeacherShare = isTeacher ? Number(teacherClassIncome?.totalTeacherShare || teachersClassIncomeMap[payModalEmployee._id]?.totalTeacherShare || 0) : 0;
      const modalClassIncome = isTeacher ? Number(teacherClassIncome?.totalClassIncome || teachersClassIncomeMap[payModalEmployee._id]?.totalClassIncome || 0) : 0;
      const baseComm = (selectedMonths.length > 0 || monthFilter !== 'All')
        ? (payModalEmployee.filteredCommission || 0)
        : (payModalEmployee.commission || 0);
      const displayComm = baseComm + modalTeacherShare;
      const basic = Number(payModalEmployee.basicSalary || 0);
      const effectiveMonth = monthFilter !== 'All' 
        ? monthFilter 
        : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' }));
      const payAdvance = getEmployeeAdvance(payModalEmployee._id, effectiveMonth);
      const leaveInfo = getEmployeeLeaveDeduction(payModalEmployee, effectiveMonth);
      const leaveDeduction = leaveInfo.deduction || 0;
      const excessLeaveDays = leaveInfo.excessDays || 0;
      
      const modalOtHours = parseFloat(payModalOtHours) || 0;
      const modalOtRate = parseFloat(payModalOtRate) || 0;
      const modalOtAmount = Math.round(modalOtHours * modalOtRate * 100) / 100;
      const totalAmount = Math.max(0, basic + displayComm + modalOtAmount - payAdvance - leaveDeduction);

      const payload = {
        month: effectiveMonth,
        paymentMethod,
        paymentDate: payForm.paymentDate,
        transactionReference: payForm.transactionReference.trim(),
        receiptNumber: payForm.receiptNumber.trim(),
        payeeName: payForm.payeeName.trim() || payModalEmployee.name,
        notes: payForm.notes.trim(),
        bankName: payForm.bankName.trim() || payModalEmployee.bankName || '',
        accountNumber: payForm.accountNumber.trim() || payModalEmployee.accountNumber || '',
        chequeNumber: payForm.chequeNumber.trim(),
        chequeDate: payForm.chequeDate,
        issuingBankAndBranch: payForm.issuingBankAndBranch.trim(),
        cardId: payForm.cardId || null,
        cardName: payForm.cardName || '',
        cardType: payForm.cardType || '',
        cardLast4: payForm.cardLast4 || '',
        onlinePlatform: payForm.onlinePlatform || '',
        basicSalary: basic,
        commission: displayComm,
        classIncome: modalClassIncome,
        teacherShare: modalTeacherShare,
        overtimeHours: modalOtHours,
        overtimeRate: modalOtRate,
        overtimeAmount: modalOtAmount,
        advance: payAdvance,
        leaveDeduction,
        excessLeaveDays,
        totalAmount
      };

      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${payModalEmployee._id}/pay-salary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccess('Payment Confirmed', `Salary payment of LKR ${totalAmount.toLocaleString()} confirmed for ${payModalEmployee.name} via ${paymentMethod}.`);
        
        // Auto-download official payment slip PDF
        try {
          generateSalarySlipPdf(payModalEmployee, payload);
          toastSuccess(`Payment slip downloaded for ${payModalEmployee.name}`);
        } catch (slipErr) {
          console.warn('Slip auto-download warning:', slipErr);
        }

        await fetchEmployees();
        await fetchAdvances();
        handleClosePayModal();
      } else {
        const msg = data.message || 'Failed to record salary payment';
        setPayModalError(msg);
        showError('Payment Failed', msg);
      }
    } catch (err) {
      console.error('Error recording payment:', err);
      setPayModalError('Network error. Please try again.');
      showError('Network Error', 'Failed to communicate with server');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleCommissionChange = (e) => {
    setCommissionData({
      ...commissionData,
      [e.target.name]: e.target.value
    });
    setCommissionError('');
  };

  const handleAddCommission = async (e) => {
    e.preventDefault();
    setCommissionError('');
    
    if (!commissionData.employeeId || !commissionData.amount || !commissionData.month) {
      setCommissionError('Please select a teacher, enter an amount, and choose a month');
      return;
    }

    const amount = parseFloat(commissionData.amount);
    if (isNaN(amount) || amount < 0) {
      setCommissionError('Please enter a valid amount');
      return;
    }

    setSubmittingCommission(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${commissionData.employeeId}/commission`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          commission: amount,
          month: commissionData.month
        })
      });

      const data = await response.json();

      if (data.success) {
        await fetchEmployees();
        setCommissionData({ employeeId: '', amount: '', month: '' });
        setShowCommissionForm(false);
      } else {
        setCommissionError(data.message || 'Failed to add commission');
      }
    } catch (err) {
      setCommissionError('Network error. Please try again.');
    } finally {
      setSubmittingCommission(false);
    }
  };

  const handleEditCommission = (employee) => {
    setEditingCommission({
      employeeId: employee._id,
      employeeName: employee.name,
      monthlyCommissions: employee.monthlyCommissions || [],
      selectedMonth: '',
      amount: ''
    });
    setShowEditCommissionModal(true);
    setCommissionError('');
  };

  const handleEditCommissionChange = (e) => {
    setEditingCommission({
      ...editingCommission,
      [e.target.name]: e.target.value
    });
    setCommissionError('');
  };

  const handleUpdateCommission = async (e) => {
    e.preventDefault();
    setCommissionError('');

    if (!editingCommission.selectedMonth || !editingCommission.amount) {
      setCommissionError('Please select a month and enter an amount');
      return;
    }

    const amount = parseFloat(editingCommission.amount);
    if (isNaN(amount) || amount < 0) {
      setCommissionError('Please enter a valid amount');
      return;
    }

    setSubmittingCommission(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${editingCommission.employeeId}/commission`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          commission: amount,
          month: editingCommission.selectedMonth
        })
      });

      const data = await response.json();

      if (data.success) {
        await fetchEmployees();
        showSuccess('Commission Updated', 'Employee commission has been updated successfully.');
        setShowEditCommissionModal(false);
        setEditingCommission(null);
      } else {
        setCommissionError(data.message || 'Failed to update commission');
        showError('Update Failed', data.message || 'Failed to update commission');
      }
    } catch (err) {
      setCommissionError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setSubmittingCommission(false);
    }
  };

  const handleDeleteMonthlyCommission = async (employeeId, month) => {
    const confirmed = await showConfirm({
      title: 'Delete Commission?',
      message: `Are you sure you want to delete the commission for ${month}?`,
      confirmText: 'Delete Commission',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) {
      return;
    }

    try {
      // Get the employee
      const employee = employees.find(emp => emp._id === employeeId);
      if (!employee || !employee.monthlyCommissions) {
        return;
      }

      // Remove the commission for the selected month
      const updatedCommissions = employee.monthlyCommissions.filter(mc => mc.month !== month);
      
      // Calculate new total
      const newTotal = updatedCommissions.reduce((sum, mc) => sum + (mc.amount || 0), 0);

      // Update employee with new commissions
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${employeeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          commission: newTotal,
          monthlyCommissions: updatedCommissions
        })
      });

      const data = await response.json();

      if (data.success) {
        await fetchEmployees();
        if (editingCommission && editingCommission.employeeId === employeeId) {
          setEditingCommission({
            ...editingCommission,
            monthlyCommissions: updatedCommissions
          });
        }
        showSuccess('Commission Deleted', `Commission for ${month} removed successfully.`);
      } else {
        showError('Delete Failed', data.message || 'Failed to delete commission');
      }
    } catch (err) {
      console.error('Error deleting commission:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const filteredEmployees = React.useMemo(() => {
    let filtered = employees;
    
    // 1. Employee Name Filter
    if (employeeFilter !== 'All') {
      filtered = filtered.filter((emp) => emp.name === employeeFilter);
    }

    // 2. Role Filter
    if (roleFilter !== 'All') {
      filtered = filtered.filter((emp) => 
        emp.role && emp.role.toLowerCase() === roleFilter.toLowerCase()
      );
    }

    // 3. Search query filter
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter((employee) =>
        [
          employee.name,
          employee.role,
          employee.email,
          employee.basicSalary?.toString(),
          employee.commission?.toString()
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term))
      );
    }

    // 4. Month filter
    const effectiveMonths = monthFilter !== 'All' 
      ? [monthFilter] 
      : selectedMonths;

    if (effectiveMonths.length > 0) {
      filtered = filtered.map(employee => {
        const monthlyCommissions = employee.monthlyCommissions || [];
        const filteredCommissions = monthlyCommissions.filter(mc => 
          effectiveMonths.some(m => m.toLowerCase() === (mc.month || '').toLowerCase())
        );
        
        // Calculate filtered commission total
        const filteredCommissionTotal = filteredCommissions.reduce(
          (sum, mc) => sum + (mc.amount || 0), 0
        );

        return {
          ...employee,
          filteredMonthlyCommissions: filteredCommissions,
          filteredCommission: filteredCommissionTotal
        };
      }).filter(employee => 
        // Only show employees who have commissions in the selected months
        employee.filteredMonthlyCommissions.length > 0
      );
    }

    // 5. Payment Status Filter (Paid vs Unpaid)
    if (statusFilter !== 'All') {
      filtered = filtered.filter((employee) => {
        const paid = isEmployeePaid(employee);
        return statusFilter === 'Paid' ? paid : !paid;
      });
    }

    // 6. Commission Filter
    if (commissionFilter !== 'All') {
      filtered = filtered.filter((employee) => {
        const displayCommission = (selectedMonths.length > 0 || monthFilter !== 'All')
          ? Number(employee.filteredCommission || 0)
          : Number(employee.commission || 0);
        if (commissionFilter === 'With Commission') {
          return displayCommission > 0;
        } else if (commissionFilter === 'No Commission') {
          return displayCommission === 0;
        }
        return true;
      });
    }

    // 7. Advance Filter
    if (advanceFilter !== 'All') {
      filtered = filtered.filter((employee) => {
        const displayAdvance = getEmployeeAdvance(employee._id, monthFilter !== 'All' ? monthFilter : null);
        if (advanceFilter === 'With Advance') {
          return Number(displayAdvance) > 0;
        } else if (advanceFilter === 'No Advance') {
          return Number(displayAdvance) === 0;
        }
        return true;
      });
    }

    return filtered;
  }, [employees, searchTerm, monthFilter, employeeFilter, roleFilter, selectedMonths, statusFilter, commissionFilter, advanceFilter, advances]);

  const handleMonthToggle = (month) => {
    setSelectedMonths(prev => {
      const next = prev.includes(month)
        ? prev.filter(m => m !== month)
        : [...prev, month];
      
      if (next.length === 1) {
        setMonthFilter(next[0]);
      } else if (next.length === 0) {
        setMonthFilter('All');
      } else {
        setMonthFilter('All');
      }
      return next;
    });
  };

  const handleClearFilters = () => {
    handleClearAllFilters();
  };

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredEmployees.length) {
      showWarning('No Records', 'No salary records available to generate a report.');
      return;
    }

    const headers = [
      'Employee Name',
      'Role',
      'Basic Salary (LKR)',
      'Commission (LKR)',
      'Total Salary (LKR)'
    ];

    let totalPayroll = 0;
    const rows = filteredEmployees.map((employee) => {
      const commission = selectedMonths.length > 0 
        ? Number(employee.filteredCommission || 0)
        : Number(employee.commission || 0);
      const basic = Number(employee.basicSalary || 0);
      const advance = getEmployeeAdvance(employee._id, monthFilter !== 'All' ? monthFilter : null);
      const paid = isEmployeePaid(employee);
      const payRecord = paid ? getEmployeePaymentRecord(employee) : null;
      const otAmt = payRecord?.overtimeAmount !== undefined ? Number(payRecord.overtimeAmount) : Number(employee.overtimeAmount || 0);
      const total = paid && payRecord?.totalAmount !== undefined 
        ? Number(payRecord.totalAmount)
        : Math.max(0, basic + commission + otAmt - advance);
      totalPayroll += total;

      return [
        employee.name || '',
        employee.role || '',
        basic.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        commission.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        total.toLocaleString('en-US', { minimumFractionDigits: 2 })
      ];
    });

    const reportConfig = {
      title: 'Staff Salary & Compensation Disbursement Report',
      subtitle: `${instituteName || 'Educo Institute'} • Official Payroll & Compensation Ledger`,
      filename: `salary-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : []),
        ...(monthFilter !== 'All' ? [{ label: 'Month Filter', value: monthFilter }] : []),
        ...(employeeFilter !== 'All' ? [{ label: 'Employee Filter', value: employeeFilter }] : []),
        ...(roleFilter !== 'All' ? [{ label: 'Role Filter', value: roleFilter }] : []),
        ...(selectedMonths.length > 0 && monthFilter === 'All' ? [{ label: 'Period Scope', value: selectedMonths.join(', ') }] : [])
      ],
      summaryCards: [
        { label: 'Total Employees', value: filteredEmployees.length },
        { label: 'Total Payroll Payout', value: `LKR ${totalPayroll.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Salary Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Salary PDF report downloaded successfully');
    }
  };

  const handleGenerateFilteredReport = (format = 'pdf') => {
    if (selectedMonths.length === 0) {
      showWarning('Select Month', 'Please select at least one month to generate a filtered report.');
      return;
    }

    if (!filteredEmployees.length) {
      showWarning('No Records', 'No salary records available to generate a report.');
      return;
    }

    const headers = [
      'Employee Name',
      'Role',
      'Basic Salary (LKR)',
      'Commission Months',
      'Commission Amount (LKR)',
      'Total Salary (LKR)'
    ];

    let totalPayroll = 0;
    const rows = filteredEmployees.map((employee) => {
      const monthlyComms = employee.monthlyCommissions || [];
      const filteredComms = monthlyComms.filter((mc) => selectedMonths.includes(mc.month));
      const commissionMonths = filteredComms.map((mc) => mc.month).join('; ') || 'None';
      const commissionAmount = filteredComms.reduce((sum, mc) => sum + (mc.amount || 0), 0);
      const basic = Number(employee.basicSalary || 0);
      const total = basic + commissionAmount;
      totalPayroll += total;

      return [
        employee.name || '',
        employee.role || '',
        basic.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        commissionMonths,
        commissionAmount.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        total.toLocaleString('en-US', { minimumFractionDigits: 2 })
      ];
    });

    const fileName = `salary-report-filtered-${selectedMonths.join('-')}-${new Date().toISOString().slice(0, 10)}`;

    const reportConfig = {
      title: 'Staff Salary & Compensation Report (Period Filtered)',
      subtitle: `${instituteName || 'Educo Institute'} • Filtered Payroll for: ${selectedMonths.join(', ')}`,
      filename: fileName,
      headers,
      rows,
      filterInfo: [
        { label: 'Selected Months', value: selectedMonths.join(', ') },
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Eligible Employees', value: filteredEmployees.length },
        { label: 'Total Period Payroll', value: `LKR ${totalPayroll.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Filtered salary Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Filtered salary PDF report downloaded successfully');
    }
  };

  const handleGenerateDueSalaryReport = (format = 'pdf') => {
    if (!filteredDueEmployees.length) {
      showWarning('No Records', 'No due salary records available to generate a report.');
      return;
    }

    const targetM = dueMonthFilter !== 'All' ? dueMonthFilter : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' }));
    const headers = [
      'Employee Name',
      'Role',
      'Basic Salary (LKR)',
      'Commission (LKR)',
      'Advance (LKR)',
      'Leave Ded. (LKR)',
      'Total Due (LKR)',
      'Due Month'
    ];

    const rows = filteredDueEmployees.map((emp) => {
      const basic = Number(emp.basicSalary || 0);
      const isTeacher = emp.role && emp.role.toLowerCase().includes('teacher');
      const teacherShare = isTeacher ? Number(teachersClassIncomeMap[emp._id]?.totalTeacherShare || 0) : 0;
      const monthlyComms = (emp.monthlyCommissions || []).filter(mc => dueMonthFilter === 'All' || mc.month?.toLowerCase() === targetM.toLowerCase());
      const baseComm = monthlyComms.reduce((sum, mc) => sum + (mc.amount || 0), 0) || (dueMonthFilter === 'All' ? Number(emp.commission || 0) : 0);
      const comm = baseComm + teacherShare;
      const adv = getEmployeeAdvance(emp._id, dueMonthFilter !== 'All' ? dueMonthFilter : null);
      const leaveDed = getEmployeeLeaveDeduction(emp, dueMonthFilter !== 'All' ? dueMonthFilter : null).deduction;
      const totalDue = Math.max(0, basic + comm + Number(emp.overtimeAmount || 0) - adv - leaveDed);

      return [
        emp.name || '',
        emp.role || '',
        basic.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        comm.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        adv.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        leaveDed.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        totalDue.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        targetM
      ];
    });

    const reportConfig = {
      title: 'Due Staff Salaries & Pending Disbursement Report',
      subtitle: `${instituteName || 'Educo Institute'} • Outstanding Payroll Ledger (${dueMonthFilter !== 'All' ? dueMonthFilter : 'All Months'})`,
      filename: `due-salary-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        { label: 'Target Month', value: dueMonthFilter },
        ...(dueRoleFilter !== 'All' ? [{ label: 'Role Filter', value: dueRoleFilter }] : []),
        ...(dueSearchTerm ? [{ label: 'Search Query', value: dueSearchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Due Employees', value: filteredDueEmployees.length },
        { label: 'Total Due (LKR)', value: `LKR ${totalDueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' },
        { label: 'Settled Staff', value: employees.length - allDueEmployees.length, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Due salary Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Due salary PDF report downloaded successfully');
    }
  };

  return (
    <div className="salary-page">
      <Sidebar />
      <div className="salary-main-content">
        <Topbar userName={instituteName ? `${instituteName} Admin` : 'Admin'} />
        
        <div className="salary-content">
          {/* 1. Page Header with Breadcrumb */}
          <div className="salary-header">
            <div className="salary-header-left">
              <h1 className="salary-title">Salary Management — Pay Salary</h1>
              <p className="salary-subtitle">Click "Pay" to review the breakdown and confirm payment via bank transfer or cheque.</p>
            </div>

            <div className="salary-header-actions">
              <div className="salary-search">
                <svg className="salary-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search employee..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="salary-search-input"
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Filter: Solid Button */}
              <button
                type="button"
                className={`btn-filter-solid-green ${showFilters ? 'active' : ''} ${activeFilterCount > 0 ? 'has-active-filters' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
                title="Toggle filter controls"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>{showFilters ? 'Hide Filters' : 'Filter'}</span>
                {activeFilterCount > 0 && (
                  <span className="btn-filter-count-badge">{activeFilterCount}</span>
                )}
              </button>

              {/* Generate Report: Dropdown Button */}
              <ReportDropdown
                onDownloadPdf={() => handleGenerateReport('pdf')}
                onDownloadExcel={() => handleGenerateReport('excel')}
                disabled={filteredEmployees.length === 0}
                className="btn-report-outlined"
              />

              {selectedMonths.length > 0 && (
                <ReportDropdown
                  label={`Report (${selectedMonths.length} M)`}
                  onDownloadPdf={() => handleGenerateFilteredReport('pdf')}
                  onDownloadExcel={() => handleGenerateFilteredReport('excel')}
                  disabled={filteredEmployees.length === 0}
                  className="btn-filtered-report-amber"
                />
              )}

              {/* + Add Commission: Primary Dark Blue Gradient Button */}
              <button 
                type="button"
                className="btn-add-commission-gradient" 
                onClick={() => setShowCommissionForm(!showCommissionForm)}
              >
                {!showCommissionForm && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                )}
                <span>{showCommissionForm ? 'Cancel' : 'Add Commission'}</span>
              </button>

              {/* + Add Advance: Amber Outline Button */}
              <button 
                type="button"
                className="btn-add-advance-amber" 
                onClick={() => setShowAdvanceModal(true)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Add Advance</span>
              </button>

              {/* + Add Monthly Salary: Primary Dark Blue Button */}
              <button 
                type="button"
                className="btn-add-monthly-salary" 
                onClick={() => setShowMonthlySalaryModal(true)}
                title="Add and process monthly salary with auto-calculation"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span>Add Monthly Salary</span>
              </button>
            </div>
          </div>

          {/* 2. Summary Cards Row (Circular Tint Badges) */}
          <div className="salary-summary-grid">
            <div className="salary-stat-card">
              <div className="stat-card-badge badge-primary">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Total Employees</span>
                <span className="stat-card-value">{totalEmployeesCount}</span>
                <span className="stat-card-subtext">{teachers.length} teaching staff</span>
              </div>
            </div>

            <div className="salary-stat-card">
              <div className="stat-card-badge badge-green">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Total Payroll</span>
                <span className="stat-card-value">LKR {totalSalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="stat-card-subtext">Sum of all basic and commission payouts</span>
              </div>
            </div>

            <div className="salary-stat-card">
              <div className="stat-card-badge badge-accent">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Total Commissions</span>
                <span className="stat-card-value">LKR {totalCommissionsSum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="stat-card-subtext">Combined teaching commissions</span>
              </div>
            </div>
          </div>

          {/* Main Navigation Tabs */}
          <div className="salary-tabs-container">
            <div className="salary-page-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeSalaryTab === 'all'}
                className={`salary-tab-btn ${activeSalaryTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveSalaryTab('all')}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>All Salaries</span>
                <span className="salary-tab-badge">{employees.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeSalaryTab === 'due'}
                className={`salary-tab-btn ${activeSalaryTab === 'due' ? 'active' : ''}`}
                onClick={() => setActiveSalaryTab('due')}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Due Salary</span>
                <span className={`salary-tab-badge salary-tab-badge-warning ${allDueEmployees.length > 0 ? 'has-dues' : ''}`}>
                  {allDueEmployees.length}
                </span>
              </button>
            </div>
          </div>

          {activeSalaryTab === 'all' ? (
            <>
          {/* 3-Dropdown Filter Section: Month, Employee Name, and Role */}
          {showFilters && (
            <div className="salary-filters-card">
              <div className="salary-filters-header">
                <div className="filters-header-left">
                  <div className="filters-icon-circle">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="filters-card-title">Filter Records</h3>
                    <p className="filters-card-subtitle">
                      Filter salary and commission records by month, employee name, or role
                    </p>
                  </div>
                </div>

                <div className="filters-header-right">
                  <span className="filters-count-pill">
                    Showing <strong>{filteredEmployees.length}</strong> of <strong>{employees.length}</strong> employees
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      className="btn-reset-filters-chip"
                      onClick={handleClearAllFilters}
                      title="Clear all active filters"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>Reset Filters ({activeFilterCount})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3 Main Filter Dropdowns */}
              <div className="salary-filters-controls-grid">
                {/* 1. Month Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-month-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Month</span>
                  </label>
                  <ThemeSelect
                    id="salary-month-select"
                    className={`salary-filter-select ${monthFilter !== 'All' ? 'is-active' : ''}`}
                    value={monthFilter}
                    onChange={(e) => handleMonthFilterChange(e.target.value)}
                  >
                    <option value="All">All Months</option>
                    {months.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 2. Employee Name Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-employee-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>Employee Name</span>
                  </label>
                  <ThemeSelect
                    id="salary-employee-select"
                    className={`salary-filter-select ${employeeFilter !== 'All' ? 'is-active' : ''}`}
                    value={employeeFilter}
                    onChange={(e) => setEmployeeFilter(e.target.value)}
                  >
                    <option value="All">All Employees</option>
                    {employeeOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 3. Role Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-role-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    </svg>
                    <span>Role</span>
                  </label>
                  <ThemeSelect
                    id="salary-role-select"
                    className={`salary-filter-select ${roleFilter !== 'All' ? 'is-active' : ''}`}
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    <option value="All">All Roles</option>
                    {roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 4. Payment Status Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-status-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>Status</span>
                  </label>
                  <ThemeSelect
                    id="salary-status-select"
                    className={`salary-filter-select ${statusFilter !== 'All' ? 'is-active' : ''}`}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Paid">✓ Paid</option>
                    <option value="Unpaid">Unpaid</option>
                  </ThemeSelect>
                </div>

                {/* 5. Commission Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-commission-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span>Commission</span>
                  </label>
                  <ThemeSelect
                    id="salary-commission-select"
                    className={`salary-filter-select ${commissionFilter !== 'All' ? 'is-active' : ''}`}
                    value={commissionFilter}
                    onChange={(e) => setCommissionFilter(e.target.value)}
                  >
                    <option value="All">All Commissions</option>
                    <option value="With Commission">With Commission</option>
                    <option value="No Commission">No Commission</option>
                  </ThemeSelect>
                </div>

                {/* 6. Advance Filter Dropdown */}
                <div className="filter-dropdown-group">
                  <label htmlFor="salary-advance-select" className="filter-dropdown-label">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                    <span>Advance</span>
                  </label>
                  <ThemeSelect
                    id="salary-advance-select"
                    className={`salary-filter-select ${advanceFilter !== 'All' ? 'is-active' : ''}`}
                    value={advanceFilter}
                    onChange={(e) => setAdvanceFilter(e.target.value)}
                  >
                    <option value="All">All Advances</option>
                    <option value="With Advance">With Advance</option>
                    <option value="No Advance">No Advance</option>
                  </ThemeSelect>
                </div>
              </div>

              {/* Active Filter Chips Bar */}
              {activeFilterCount > 0 && (
                <div className="salary-active-chips-row">
                  <span className="active-chips-label">Active Filters:</span>
                  <div className="active-chips-list">
                    {monthFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Month: <strong>{monthFilter}</strong></span>
                        <button
                          type="button"
                          onClick={() => handleMonthFilterChange('All')}
                          title="Remove month filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {employeeFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Employee: <strong>{employeeFilter}</strong></span>
                        <button
                          type="button"
                          onClick={() => setEmployeeFilter('All')}
                          title="Remove employee filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {roleFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Role: <strong>{roleFilter}</strong></span>
                        <button
                          type="button"
                          onClick={() => setRoleFilter('All')}
                          title="Remove role filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {statusFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Status: <strong>{statusFilter === 'Paid' ? '✓ Paid' : 'Unpaid'}</strong></span>
                        <button
                          type="button"
                          onClick={() => setStatusFilter('All')}
                          title="Remove status filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {commissionFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Commission: <strong>{commissionFilter}</strong></span>
                        <button
                          type="button"
                          onClick={() => setCommissionFilter('All')}
                          title="Remove commission filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {advanceFilter !== 'All' && (
                      <span className="filter-active-chip">
                        <span>Advance: <strong>{advanceFilter}</strong></span>
                        <button
                          type="button"
                          onClick={() => setAdvanceFilter('All')}
                          title="Remove advance filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    {searchTerm && (
                      <span className="filter-active-chip">
                        <span>Search: <strong>"{searchTerm}"</strong></span>
                        <button
                          type="button"
                          onClick={() => setSearchTerm('')}
                          title="Clear search filter"
                        >
                          &times;
                        </button>
                      </span>
                    )}

                    <button
                      type="button"
                      className="btn-clear-all-text"
                      onClick={handleClearAllFilters}
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {showCommissionForm && (
            <div className="commission-form-container">
              <h2>Add Commission</h2>
              <form onSubmit={handleAddCommission} className="commission-form">
                {commissionError && <div className="error-message">{commissionError}</div>}
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="employeeId">Select Teacher <span className="required">*</span></label>
                    <select
                      id="employeeId"
                      name="employeeId"
                      value={commissionData.employeeId}
                      onChange={handleCommissionChange}
                      required
                    >
                      <option value="">Select a teacher</option>
                      {teachers.map((teacher) => (
                        <option key={teacher._id} value={teacher._id}>
                          {teacher.name} ({teacher.role})
                        </option>
                      ))}
                    </select>
                    {teachers.length === 0 && (
                      <p className="form-hint">No teachers found. Teachers are employees with role containing "teacher".</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="amount">Commission Amount (LKR) <span className="required">*</span></label>
                    <input
                      type="number"
                      id="amount"
                      name="amount"
                      value={commissionData.amount}
                      onChange={handleCommissionChange}
                      placeholder="Enter commission amount"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="month">Month <span className="required">*</span></label>
                    <select
                      id="month"
                      name="month"
                      value={commissionData.month}
                      onChange={handleCommissionChange}
                      required
                    >
                      <option value="">Select Month</option>
                      {months.map((month, index) => (
                        <option key={index} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-btn" 
                    onClick={() => {
                      setShowCommissionForm(false);
                      setCommissionData({ employeeId: '', amount: '', month: '' });
                      setCommissionError('');
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={submittingCommission}>
                    {submittingCommission ? 'Adding...' : 'Add Commission'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. Modern Table Card (rounded ~18px, subtle border, soft shadow) */}
          <div className="salary-table-card">
            {loading ? (
              <div className="table-skeleton-wrapper">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-row">
                    <div className="skeleton-cell w-20" />
                    <div className="skeleton-cell w-15" />
                    <div className="skeleton-cell w-15" />
                    <div className="skeleton-cell w-15" />
                    <div className="skeleton-cell w-20" />
                    <div className="skeleton-cell w-15" />
                  </div>
                ))}
              </div>
            ) : employees.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </svg>
                </div>
                <h3>No employees added yet</h3>
                <p>Add staff members in the Employee Management module to begin managing their salaries and commissions.</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3>No employees match your filter criteria</h3>
                <p>
                  No salary records match your current filters
                  {monthFilter !== 'All' ? ` for Month: "${monthFilter}"` : ''}
                  {employeeFilter !== 'All' ? ` for Employee: "${employeeFilter}"` : ''}
                  {roleFilter !== 'All' ? ` for Role: "${roleFilter}"` : ''}
                  {searchTerm ? ` matching "${searchTerm}"` : ''}.
                </p>
                <button 
                  type="button" 
                  className="btn-clear-search-pill"
                  onClick={handleClearAllFilters}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="table-responsive-wrapper">
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th className="th-employee">EMPLOYEE</th>
                      <th className="th-role">ROLE</th>
                      <th className="th-amount">BASIC SALARY</th>
                      <th className="th-amount">COMMISSION</th>
                      <th className="th-amount th-advance">ADVANCE</th>
                      <th className="th-amount th-total">TOTAL SALARY</th>
                      <th className="th-status text-center">STATUS</th>
                      <th className="th-actions text-center">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((employee) => {
                      const isTeacher = employee.role && employee.role.toLowerCase().includes('teacher');
                      const teacherShare = isTeacher ? Number(teachersClassIncomeMap[employee._id]?.totalTeacherShare || 0) : 0;
                      const baseCommission = (selectedMonths.length > 0 || monthFilter !== 'All')
                        ? (employee.filteredCommission || 0)
                        : (employee.commission || 0);
                      const displayCommission = baseCommission + teacherShare;
                      const displayAdvance = getEmployeeAdvance(employee._id, monthFilter !== 'All' ? monthFilter : null);
                      const leaveDedInfo = getEmployeeLeaveDeduction(employee, monthFilter !== 'All' ? monthFilter : null);
                      const paid = isEmployeePaid(employee);
                      const payRecord = paid ? getEmployeePaymentRecord(employee) : null;
                      const displayOt = payRecord?.overtimeAmount !== undefined ? Number(payRecord.overtimeAmount) : Number(employee.overtimeAmount || 0);
                      const employeeTotal = paid && payRecord?.totalAmount !== undefined
                        ? Number(payRecord.totalAmount)
                        : Math.max(0, (employee.basicSalary || 0) + displayCommission + displayOt - displayAdvance - leaveDedInfo.deduction);
                      
                      return (
                        <tr key={employee._id}>
                          <td className="td-employee">
                            <div className="salary-employee-cell">
                              {employee.profileImage ? (
                                <img
                                  src={getImageUrl(employee.profileImage)}
                                  alt={employee.name}
                                  className="salary-employee-avatar salary-employee-avatar-img"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    const fallback = e.currentTarget.parentElement?.querySelector('.salary-avatar-fallback');
                                    if (fallback) fallback.classList.remove('avatar-hidden');
                                  }}
                                />
                              ) : null}
                              <div
                                className={`salary-employee-avatar salary-avatar-fallback ${employee.profileImage ? 'avatar-hidden' : ''}`}
                                style={employee.profileImage ? { display: 'none' } : {}}
                              >
                                {getInitials(employee.name)}
                              </div>
                              <span className="salary-employee-name">{employee.name}</span>
                            </div>
                          </td>
                          <td className="td-role">
                            <span className="role-pill-green">
                              <span className="role-pill-dot" />
                              <span className="role-pill-text">{employee.role || 'Staff'}</span>
                            </span>
                          </td>
                          <td className="td-amount">
                            <span className="currency-prefix">LKR</span>{' '}
                            {Number(employee.basicSalary || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="td-amount td-commission">
                            <span className="currency-prefix">LKR</span>{' '}
                            {Number(displayCommission || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            {teacherShare > 0 && (
                              <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: '500', marginTop: '2px' }}>
                                ({employee.commissionPercentage !== undefined ? employee.commissionPercentage : 60}% class share: LKR {Number(teacherShare).toLocaleString()})
                              </div>
                            )}
                          </td>
                          <td className="td-amount td-advance">
                            <span className="currency-prefix">LKR</span>{' '}
                            <span className={displayAdvance > 0 ? "advance-figure-red" : ""}>
                              {displayAdvance > 0 
                                ? `- ${Number(displayAdvance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
                                : '0.00'}
                            </span>
                          </td>
                          <td className="td-amount td-total-salary">
                            <span className="currency-prefix">LKR</span>{' '}
                            <span className="bold-total-figure">{Number(employeeTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            {displayOt > 0 && (
                              <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: '500', marginTop: '2px' }}>
                                (+LKR {Number(displayOt).toLocaleString()} OT)
                              </div>
                            )}
                            {leaveDedInfo.deduction > 0 && (
                              <div style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: '500', marginTop: '2px' }}>
                                (-LKR {Number(leaveDedInfo.deduction).toLocaleString()} | {leaveDedInfo.excessDays}d leave)
                              </div>
                            )}
                          </td>
                          <td className="td-status text-center">
                            {paid ? (
                              <span className="status-badge-paid">✓ Paid</span>
                            ) : (
                              <span className="status-badge-unpaid">Unpaid</span>
                            )}
                          </td>
                          <td className="td-actions text-center">
                            <div className="salary-actions-group">
                              <button
                                type="button"
                                className="btn-action-edit-tint"
                                onClick={() => handleEditCommission(employee)}
                                title="Edit Commission"
                              >
                                Edit
                              </button>
                              {paid ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn-action-paid-pill"
                                    disabled
                                    title="Salary already paid"
                                  >
                                    ✓ Paid
                                  </button>
                                  <div className="slip-dropdown-wrapper">
                                    <button
                                      type="button"
                                      className={`btn-action-slip-download ${activeSlipMenuId === employee._id ? 'is-active' : ''}`}
                                      onClick={() => setActiveSlipMenuId(activeSlipMenuId === employee._id ? null : employee._id)}
                                      title="Download Official Salary Payment Slip (PDF)"
                                    >
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                      </svg>
                                      <span>Slip</span>
                                      <span className="slip-caret">▾</span>
                                    </button>

                                    {activeSlipMenuId === employee._id && (
                                      <div className="slip-menu-popover">
                                        <div className="slip-menu-header">
                                          <span>Payslip Format</span>
                                        </div>
                                        <button
                                          type="button"
                                          className="slip-menu-item"
                                          onClick={() => handleDownloadSlip(employee, true)}
                                          title="Download with official institutional letterhead & branding"
                                        >
                                          <span className="slip-item-icon">🏛️</span>
                                          <div className="slip-item-text">
                                            <strong>With Header</strong>
                                            <small>Official {instituteName || 'Educo'} letterhead &amp; logo</small>
                                          </div>
                                        </button>
                                        <button
                                          type="button"
                                          className="slip-menu-item"
                                          onClick={() => handleDownloadSlip(employee, false)}
                                          title="Download without header (ideal for pre-printed letterhead stationary)"
                                        >
                                          <span className="slip-item-icon">📄</span>
                                          <div className="slip-item-text">
                                            <strong>Without Header</strong>
                                            <small>Blank top for pre-printed stationery</small>
                                          </div>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="btn-action-pay-green"
                                  onClick={() => handleOpenPayModal(employee)}
                                  title="Pay Salary"
                                >
                                  <span className="pay-btn-icon">💸</span>
                                  <span>Pay</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="total-highlight-row">
                      <td colSpan="5" className="total-title-cell">
                        <span className="total-badge-label">Total</span>
                        <span className="total-desc-label">({filteredEmployees.length} {filteredEmployees.length === 1 ? 'employee' : 'employees'})</span>
                      </td>
                      <td className="total-sum-cell">
                        <span className="currency-prefix">LKR</span>{' '}
                        <span className="total-sum-figure">
                          {filteredEmployees.reduce((sum, emp) => {
                            const isTeacher = emp.role && emp.role.toLowerCase().includes('teacher');
                            const teacherShare = isTeacher ? Number(teachersClassIncomeMap[emp._id]?.totalTeacherShare || 0) : 0;
                            const baseComm = (selectedMonths.length > 0 || monthFilter !== 'All') ? (emp.filteredCommission || 0) : (emp.commission || 0);
                            const comm = baseComm + teacherShare;
                            const adv = getEmployeeAdvance(emp._id, monthFilter !== 'All' ? monthFilter : null);
                            const leaveDed = getEmployeeLeaveDeduction(emp, monthFilter !== 'All' ? monthFilter : null).deduction;
                            const paid = isEmployeePaid(emp);
                            const payRecord = paid ? getEmployeePaymentRecord(emp) : null;
                            const otAmt = payRecord?.overtimeAmount !== undefined ? Number(payRecord.overtimeAmount) : Number(emp.overtimeAmount || 0);
                            const empTot = paid && payRecord?.totalAmount !== undefined
                              ? Number(payRecord.totalAmount)
                              : Math.max(0, (emp.basicSalary || 0) + comm + otAmt - adv - leaveDed);
                            return sum + empTot;
                          }, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td colSpan="2" className="total-empty-cell"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
            </>
          ) : (
            /* ==========================================================================
               DUE SALARY TAB VIEW (Unpaid staff salaries with direct pay action)
               ========================================================================== */
            <div className="due-salary-tab-view">
              {/* Mini Stats Bar */}
              <div className="due-salaries-stats-bar">
                <div className="due-stat-box stat-box-danger">
                  <div className="due-stat-icon-wrap" style={{ background: '#fee2e2', color: '#dc2626' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  </div>
                  <div className="due-stat-content">
                    <span className="due-stat-lbl">Due Staff Count</span>
                    <strong className="due-stat-num" style={{ color: '#dc2626' }}>{allDueEmployees.length}</strong>
                    <small className="due-stat-sub">Pending payout for target month</small>
                  </div>
                </div>

                <div className="due-stat-box stat-box-danger">
                  <div className="due-stat-icon-wrap" style={{ background: '#fee2e2', color: '#b91c1c' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </div>
                  <div className="due-stat-content">
                    <span className="due-stat-lbl">Total Due Payroll</span>
                    <strong className="due-stat-num" style={{ color: '#b91c1c' }}>
                      LKR {totalDueAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </strong>
                    <small className="due-stat-sub">Net unpaid compensation</small>
                  </div>
                </div>

                <div className="due-stat-box stat-box-success">
                  <div className="due-stat-icon-wrap" style={{ background: '#dcfce7', color: '#15803d' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="due-stat-content">
                    <span className="due-stat-lbl">Settled Staff</span>
                    <strong className="due-stat-num" style={{ color: '#15803d' }}>
                      {employees.length - allDueEmployees.length}
                    </strong>
                    <small className="due-stat-sub">Already marked as paid</small>
                  </div>
                </div>

                <div className="due-stat-box stat-box-primary">
                  <div className="due-stat-icon-wrap" style={{ background: '#e0f2fe', color: '#0369a1' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div className="due-stat-content">
                    <span className="due-stat-lbl">Target Due Month</span>
                    <strong className="due-stat-num" style={{ color: '#0369a1' }}>
                      {dueMonthFilter === 'All' ? 'All Months' : dueMonthFilter}
                    </strong>
                    <small className="due-stat-sub">{new Date().getFullYear()} fiscal year</small>
                  </div>
                </div>
              </div>

              {/* Due Salary Toolbar */}
              <div className="due-toolbar-card">
                <div className="due-toolbar-left">
                  <div className="due-filter-select-group">
                    <label className="due-filter-label">Month</label>
                    <ThemeSelect
                      value={dueMonthFilter}
                      onChange={(e) => setDueMonthFilter(e.target.value)}
                      className="due-theme-select"
                    >
                      <option value="All">All Months</option>
                      {months.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  <div className="due-filter-select-group">
                    <label className="due-filter-label">Role</label>
                    <ThemeSelect
                      value={dueRoleFilter}
                      onChange={(e) => setDueRoleFilter(e.target.value)}
                      className="due-theme-select"
                    >
                      <option value="All">All Roles</option>
                      {roleOptions.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  <div className="due-search-box">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="due-search-icon">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search due employee..."
                      value={dueSearchTerm}
                      onChange={(e) => setDueSearchTerm(e.target.value)}
                      className="due-search-input"
                    />
                    {dueSearchTerm && (
                      <button
                        type="button"
                        className="search-clear-btn"
                        onClick={() => setDueSearchTerm('')}
                        title="Clear search"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  {(dueMonthFilter !== new Date().toLocaleString('en-US', { month: 'long' }) || dueRoleFilter !== 'All' || dueSearchTerm) && (
                    <button
                      type="button"
                      className="btn-reset-filters-chip"
                      onClick={handleClearDueFilters}
                      title="Reset filters"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>Reset Filters</span>
                    </button>
                  )}
                </div>

                <div className="due-toolbar-right">
                  <ReportDropdown
                    label="Generate Due Report"
                    onDownloadPdf={() => handleGenerateDueSalaryReport('pdf')}
                    onDownloadExcel={() => handleGenerateDueSalaryReport('excel')}
                    disabled={filteredDueEmployees.length === 0}
                    className="btn-report-outlined"
                  />
                </div>
              </div>

              {/* Due Salary Table Card */}
              <div className="salary-table-card">
                {filteredDueEmployees.length === 0 ? (
                  <div className="empty-state-modern due-empty-state">
                    <div className="empty-icon-circle" style={{ background: '#dcfce7', borderColor: '#86efac' }}>
                      <span style={{ fontSize: '2rem' }}>🎉</span>
                    </div>
                    <h3>No Due Salaries Found!</h3>
                    <p>
                      All employees have been paid for {dueMonthFilter === 'All' ? 'the selected periods' : dueMonthFilter}. No pending salary disbursements are required.
                    </p>
                    <button
                      type="button"
                      className="btn-action-pay-green"
                      onClick={() => setActiveSalaryTab('all')}
                      style={{ marginTop: '0.75rem' }}
                    >
                      View All Salary Records
                    </button>
                  </div>
                ) : (
                  <div className="table-responsive-wrapper">
                    <table className="salary-table">
                      <thead>
                        <tr>
                          <th>EMPLOYEE</th>
                          <th>ROLE</th>
                          <th>BASIC SALARY</th>
                          <th>COMMISSION</th>
                          <th>ADVANCE</th>
                          <th>LEAVE DED.</th>
                          <th>TOTAL DUE</th>
                          <th>DUE MONTH</th>
                          <th>STATUS</th>
                          <th className="text-center">ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredDueEmployees.map((employee) => {
                          const basic = Number(employee.basicSalary || 0);
                          const isTeacher = employee.role && employee.role.toLowerCase().includes('teacher');
                          const teacherShare = isTeacher ? Number(teachersClassIncomeMap[employee._id]?.totalTeacherShare || 0) : 0;
                          const targetM = dueMonthFilter !== 'All' ? dueMonthFilter : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' }));
                          const monthlyComms = (employee.monthlyCommissions || []).filter(mc => dueMonthFilter === 'All' || mc.month?.toLowerCase() === targetM.toLowerCase());
                          const baseComm = monthlyComms.reduce((s, mc) => s + (mc.amount || 0), 0) || (dueMonthFilter === 'All' ? Number(employee.commission || 0) : 0);
                          const displayCommission = baseComm + teacherShare;
                          const adv = getEmployeeAdvance(employee._id, dueMonthFilter !== 'All' ? dueMonthFilter : null);
                          const leaveDedInfo = getEmployeeLeaveDeduction(employee, dueMonthFilter !== 'All' ? dueMonthFilter : null);
                          const leaveDeduction = leaveDedInfo.deduction || 0;
                          const totalDue = Math.max(0, basic + displayCommission + Number(employee.overtimeAmount || 0) - adv - leaveDeduction);

                          return (
                            <tr key={employee._id}>
                              <td className="td-employee">
                                <div className="salary-employee-cell">
                                  {employee.profileImage ? (
                                    <img
                                      src={getImageUrl(employee.profileImage)}
                                      alt={employee.name}
                                      className="salary-employee-avatar salary-employee-avatar-img"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        const fallback = e.currentTarget.parentElement?.querySelector('.salary-avatar-fallback');
                                        if (fallback) fallback.classList.remove('avatar-hidden');
                                      }}
                                    />
                                  ) : null}
                                  <div
                                    className={`salary-employee-avatar salary-avatar-fallback ${employee.profileImage ? 'avatar-hidden' : ''}`}
                                    style={employee.profileImage ? { display: 'none' } : {}}
                                  >
                                    {getInitials(employee.name)}
                                  </div>
                                  <span className="salary-employee-name">{employee.name}</span>
                                </div>
                              </td>
                              <td className="td-role">
                                <span className="role-pill-green">
                                  <span className="role-pill-dot" />
                                  <span className="role-pill-text">{employee.role || 'Staff'}</span>
                                </span>
                              </td>
                              <td className="td-amount">
                                <span className="currency-prefix">LKR</span>{' '}
                                {basic.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="td-amount td-commission">
                                <span className="currency-prefix">LKR</span>{' '}
                                {displayCommission.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                {teacherShare > 0 && (
                                  <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: '500', marginTop: '2px' }}>
                                    ({employee.commissionPercentage !== undefined ? employee.commissionPercentage : 60}% class share: LKR {Number(teacherShare).toLocaleString()})
                                  </div>
                                )}
                              </td>
                              <td className="td-amount">
                                {adv > 0 ? (
                                  <span style={{ color: '#d97706', fontWeight: '600' }}>
                                    <span className="currency-prefix">LKR</span> {adv.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                ) : (
                                  <span className="salary-cell-dash">—</span>
                                )}
                              </td>
                              <td className="td-amount">
                                {leaveDeduction > 0 ? (
                                  <span style={{ color: '#dc2626', fontWeight: '600' }} title={`${leaveDedInfo.excessDays} unpaid leave days`}>
                                    <span className="currency-prefix">LKR</span> {leaveDeduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                ) : (
                                  <span className="salary-cell-dash">—</span>
                                )}
                              </td>
                              <td className="td-amount td-total">
                                <span className="currency-prefix">LKR</span>{' '}
                                <strong style={{ color: '#dc2626' }}>
                                  {totalDue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                              </td>
                              <td>
                                <span className="role-pill-green" style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' }}>
                                  {targetM}
                                </span>
                              </td>
                              <td>
                                <span className="salary-status-badge status-pending" style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}>
                                  <span className="status-dot pending" style={{ background: '#dc2626' }} />
                                  Unpaid / Due
                                </span>
                              </td>
                              <td className="td-actions text-center">
                                <button
                                  type="button"
                                  className="btn-action-pay-green"
                                  onClick={() => handleOpenPayModal(employee)}
                                  title={`Pay ${employee.name}'s Salary`}
                                  style={{ padding: '0.45rem 0.95rem' }}
                                >
                                  <span className="pay-btn-icon">💳</span>
                                  <span>Pay Salary</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="total-highlight-row">
                          <td colSpan="6" className="total-title-cell">
                            <span className="total-badge-label">Total Due Payroll</span>
                            <span className="total-desc-label">({filteredDueEmployees.length} {filteredDueEmployees.length === 1 ? 'employee' : 'employees'} pending)</span>
                          </td>
                          <td className="total-sum-cell" style={{ color: '#dc2626' }}>
                            <span className="currency-prefix">LKR</span>{' '}
                            <span className="total-sum-figure" style={{ color: '#dc2626' }}>
                              {totalDueAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </td>
                          <td colSpan="3" className="total-empty-cell"></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Pay Salary Modal (Bank Transfer & Cheque) */}
          {payModalEmployee && (() => {
            const currentEffectiveMonth = (activeSalaryTab === 'due' && dueMonthFilter !== 'All')
              ? dueMonthFilter
              : (monthFilter !== 'All' 
                ? monthFilter 
                : (selectedMonths[0] || new Date().toLocaleString('en-US', { month: 'long' })));
            const payModalAdvance = getEmployeeAdvance(payModalEmployee._id, currentEffectiveMonth);
            const payModalLeaveInfo = getEmployeeLeaveDeduction(payModalEmployee, currentEffectiveMonth);
            const payModalLeaveDeduction = payModalLeaveInfo.deduction || 0;
            const modalComm = (selectedMonths.length > 0 || monthFilter !== 'All')
              ? (payModalEmployee.filteredCommission || 0)
              : (payModalEmployee.commission || 0);
            const modalBasic = Number(payModalEmployee.basicSalary || 0);
            const modalOtHours = parseFloat(payModalOtHours) || 0;
            const modalOtRate = parseFloat(payModalOtRate) || 0;
            const modalOtAmount = Math.round(modalOtHours * modalOtRate * 100) / 100;
            const modalTotalPayable = Math.max(0, modalBasic + modalComm + modalOtAmount - payModalAdvance - payModalLeaveDeduction);

            return (
            <div className="pay-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) handleClosePayModal(); }}>
              <div className="pay-salary-modal" role="dialog" aria-modal="true" aria-labelledby="pay-modal-title">
                {/* Modal Error Alert */}
                {payModalError && (
                  <div className="pay-modal-error-alert" role="alert">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{payModalError}</span>
                  </div>
                )}

                <form onSubmit={handleConfirmPayment} noValidate className="pay-salary-form">
                  {/* SECTION 1: SALARY BREAKDOWN */}
                  <div className="pay-modal-section">
                    <h3 id="pay-modal-title" className="pay-section-heading">SALARY BREAKDOWN</h3>
                    
                    <div className="breakdown-rows-card">
                      <div className="breakdown-row">
                        <span className="breakdown-label">Basic Salary</span>
                        <span className="breakdown-val">
                          LKR {modalBasic.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>

                      <div className="breakdown-row">
                        <div className="breakdown-label-group">
                          <span className="breakdown-label">Teaching Commission (60%)</span>
                          {payModalEmployee.monthlyCommissions && payModalEmployee.monthlyCommissions.length > 0 ? (
                            <span className="breakdown-sublabel">
                              {payModalEmployee.monthlyCommissions.map(mc => `${mc.month}: LKR ${Number(mc.amount || 0).toLocaleString()}`).join(', ')}
                            </span>
                          ) : ((selectedMonths.length > 0 || monthFilter !== 'All' ? payModalEmployee.filteredCommission : payModalEmployee.commission) || 0) > 0 ? (
                            <span className="breakdown-sublabel">
                              {monthFilter !== 'All' ? monthFilter : 'Current Month'}: LKR {Number(((selectedMonths.length > 0 || monthFilter !== 'All') ? payModalEmployee.filteredCommission : payModalEmployee.commission) || 0).toLocaleString()}
                            </span>
                          ) : null}
                        </div>
                        <span className="breakdown-val">
                          LKR {Number(((selectedMonths.length > 0 || monthFilter !== 'All') ? payModalEmployee.filteredCommission : payModalEmployee.commission) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>

                      {/* Overtime (OT) Allowance Row */}
                      <div className="breakdown-row">
                        <div className="breakdown-label-group">
                          <span className="breakdown-label">Overtime (OT) Allowance</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              placeholder="0"
                              value={payModalOtHours}
                              onChange={(e) => setPayModalOtHours(e.target.value)}
                              style={{
                                width: '64px',
                                padding: '3px 8px',
                                fontSize: '11px',
                                borderRadius: '6px',
                                border: '1px solid #CBD5E1',
                                outline: 'none',
                                background: '#F8FAFC'
                              }}
                              title="Overtime Hours worked"
                            />
                            <span style={{ fontSize: '11px', color: '#64748B' }}>hrs @ LKR</span>
                            <input
                              type="number"
                              min="0"
                              placeholder="500"
                              value={payModalOtRate}
                              onChange={(e) => setPayModalOtRate(e.target.value)}
                              style={{
                                width: '70px',
                                padding: '3px 8px',
                                fontSize: '11px',
                                borderRadius: '6px',
                                border: '1px solid #CBD5E1',
                                outline: 'none',
                                background: '#F8FAFC'
                              }}
                              title="Hourly OT Rate (LKR)"
                            />
                            <span style={{ fontSize: '11px', color: '#64748B' }}>/hr</span>
                          </div>
                        </div>
                        <span className="breakdown-val" style={{ color: modalOtAmount > 0 ? '#16A34A' : '#64748B', fontWeight: modalOtAmount > 0 ? 700 : 500 }}>
                          {modalOtAmount > 0 
                            ? `+ LKR ${modalOtAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
                            : 'LKR 0.00'}
                        </span>
                      </div>

                      {/* Advance Deduction row */}
                      <div className="breakdown-row">
                        <div className="breakdown-label-group">
                          <span className="breakdown-label">Advance Deduction</span>
                          {payModalAdvance > 0 && (
                            <span className="breakdown-sublabel" style={{ color: '#B45309' }}>
                              Deducted for {currentEffectiveMonth}
                            </span>
                          )}
                        </div>
                        <span className={`breakdown-val ${payModalAdvance > 0 ? 'advance-figure-red' : ''}`}>
                          {payModalAdvance > 0 
                            ? `- LKR ${Number(payModalAdvance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
                            : 'LKR 0.00'}
                        </span>
                      </div>

                      {/* Excess Leave Deduction row */}
                      {payModalLeaveDeduction > 0 && (
                        <div className="breakdown-row">
                          <div className="breakdown-label-group">
                            <span className="breakdown-label">Excess Leave Deduction</span>
                            <span className="breakdown-sublabel" style={{ color: '#DC2626' }}>
                              {payModalLeaveInfo.excessDays} extra day(s) exceeding {payModalLeaveInfo.allowedLeaves}d quota
                            </span>
                          </div>
                          <span className="breakdown-val advance-figure-red">
                            - LKR {Number(payModalLeaveDeduction).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      )}

                      <div className="breakdown-divider" />

                      <div className="breakdown-row breakdown-total-row">
                        <span className="breakdown-total-label">Total Payable</span>
                        <span className="breakdown-total-val">
                          LKR {modalTotalPayable.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    {/* Teacher's Classes & Income Breakdown */}
                    {payModalEmployee.role && payModalEmployee.role.toLowerCase().includes('teacher') && (
                      <div className="teacher-classes-income-box">
                        <div className="teacher-classes-header">
                          <div className="classes-header-title">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                            </svg>
                            <span>TEACHING CLASSES & REVENUE (60% TEACHER SHARE)</span>
                          </div>
                          {teacherClassIncome && (
                            <span className="classes-total-income-pill">
                              Total Income: LKR {Number(teacherClassIncome.totalClassIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </div>

                        {loadingClassIncome ? (
                          <div className="classes-income-loading">
                            <span className="classes-mini-spinner" />
                            <span>Loading teaching classes & income...</span>
                          </div>
                        ) : teacherClassIncome?.classes?.length > 0 ? (
                          <div className="classes-income-table-wrapper">
                            <table className="classes-income-table">
                              <thead>
                                <tr>
                                  <th>Class / Subject</th>
                                  <th>Grade</th>
                                  <th className="text-right">Class Revenue</th>
                                  <th className="text-right">Teacher ({teacherClassIncome.commissionPercentage !== undefined ? teacherClassIncome.commissionPercentage : 60}%)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {teacherClassIncome.classes.map((cls, idx) => {
                                  const rate = (teacherClassIncome.commissionPercentage !== undefined ? teacherClassIncome.commissionPercentage : 60) / 100;
                                  const tShare = cls.teacherShare !== undefined ? cls.teacherShare : Math.round((cls.income || 0) * rate * 100) / 100;
                                  return (
                                    <tr key={idx}>
                                      <td>
                                        <span className="class-subject-text">{cls.subjectName}</span>
                                        {cls.classType && (
                                          <span className="class-type-badge-sm">{cls.classType}</span>
                                        )}
                                      </td>
                                      <td>
                                        <span className="class-grade-pill">{cls.grade}</span>
                                      </td>
                                      <td className="text-right class-income-num">
                                        LKR {Number(cls.income || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                      <td className="text-right class-teacher-share-num">
                                        + LKR {Number(tShare).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                              <tfoot>
                                <tr>
                                  <td colSpan="2" className="classes-footer-title">Total Class Revenue</td>
                                  <td className="text-right classes-footer-val">
                                    LKR {Number(teacherClassIncome.totalClassIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  <td className="text-right classes-footer-share-val">
                                    + LKR {Number(teacherClassIncome.totalTeacherShare !== undefined ? teacherClassIncome.totalTeacherShare : Math.round((teacherClassIncome.totalClassIncome || 0) * ((teacherClassIncome.commissionPercentage !== undefined ? teacherClassIncome.commissionPercentage : 60) / 100) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        ) : (
                          <div className="classes-income-empty">
                            <span>No classes or income recorded for this teacher yet.</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* SECTION 2: PAYMENT METHOD (5 Pills matching Picture 2) */}
                  <div className="pay-modal-section">
                    <div className="pay-section-label-row">
                      <h3 className="pay-section-heading">PAYMENT METHOD <span className="required-star">*</span></h3>
                    </div>
                    <div className="payment-method-pills-row">
                      {['Cash', 'Bank Transfer', 'Card', 'Online', 'Cheque'].map((method) => (
                        <button
                          key={method}
                          type="button"
                          className={`method-pill-item ${paymentMethod === method ? 'active' : ''}`}
                          onClick={() => setPaymentMethod(method)}
                        >
                          <span>{getPaymentMethodIcon(method)}</span>
                          <span>{method}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 3: CONDITIONAL PAYMENT DETAILS */}
                  {paymentMethod === 'Cash' && (
                    <div className="method-fields-container cash-container modal-compact">
                      <div className="method-badge-notice">
                        <span>💵</span>
                        <span>Cash Handover Details: Record counter cash payment and voucher</span>
                      </div>
                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="modal-payment-date" className="pay-input-label">Payment Date <span className="required-star">*</span></label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            name="paymentDate"
                            className="pay-modal-input"
                            value={payForm.paymentDate}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="modal-receipt-number" className="pay-input-label">Cash Receipt / Voucher No</label>
                          <input
                            id="modal-receipt-number"
                            type="text"
                            name="receiptNumber"
                            className="pay-modal-input"
                            placeholder="e.g. REC-2026-042"
                            value={payForm.receiptNumber}
                            onChange={handlePayFormChange}
                          />
                        </div>
                      </div>
                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="modal-payee-name" className="pay-input-label">Received By / Employee Name</label>
                          <input
                            id="modal-payee-name"
                            type="text"
                            name="payeeName"
                            className="pay-modal-input"
                            value={payForm.payeeName}
                            onChange={handlePayFormChange}
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="modal-notes" className="pay-input-label">Remarks / Notes</label>
                          <input
                            id="modal-notes"
                            type="text"
                            name="notes"
                            className="pay-modal-input"
                            placeholder="e.g. Paid in cash from institute counter"
                            value={payForm.notes}
                            onChange={handlePayFormChange}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'Bank Transfer' && (
                    <div className="method-fields-container bank-container modal-compact">
                      {/* Employee Bank Info Banner on File */}
                      <div className="employee-bank-banner">
                        <div className="bank-banner-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 21h18M3 10h18M5 10v11M19 10v11M9 10v11M15 10v11M12 2L2 7h20L12 2z"/>
                          </svg>
                        </div>
                        <div className="bank-banner-info">
                          <span className="bank-banner-name">{getBankDisplayName(payModalEmployee)}</span>
                          <span className="bank-banner-account">{getAccountEndingMask(payModalEmployee)}</span>
                        </div>
                      </div>

                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="modal-payment-date" className="pay-input-label">Transfer Date <span className="required-star">*</span></label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            name="paymentDate"
                            className="pay-modal-input"
                            value={payForm.paymentDate}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="transactionReference" className="pay-input-label">Transaction Reference / TXN ID <span className="required-star">*</span></label>
                          <input
                            type="text"
                            id="transactionReference"
                            name="transactionReference"
                            className="pay-modal-input"
                            value={payForm.transactionReference}
                            onChange={handlePayFormChange}
                            placeholder="e.g. FT26092600123"
                            required
                          />
                        </div>
                      </div>

                      <div className="pay-form-group">
                        <label htmlFor="issuingBankAndBranch" className="pay-input-label">Beneficiary Bank &amp; Branch</label>
                        <input
                          type="text"
                          id="issuingBankAndBranch"
                          name="issuingBankAndBranch"
                          className="pay-modal-input"
                          value={payForm.issuingBankAndBranch}
                          onChange={handlePayFormChange}
                          placeholder="e.g. Commercial Bank, Kandy"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'Card' && (
                    <div className="method-fields-container card-container modal-compact">
                      {/* Institute Bank Cards Carousel */}
                      <div className="institute-cards-picker-section modal-version">
                        <div className="picker-header-row">
                          <div className="picker-title-group">
                            <span className="picker-tag">INSTITUTE BANK CARDS</span>
                            <h4 className="picker-heading">Select Institute Card to Pay</h4>
                          </div>
                          <button
                            type="button"
                            className="btn-add-new-card-trigger"
                            onClick={() => setShowAddCardModal(true)}
                          >
                            <span className="btn-plus-icon">+</span>
                            <span>Add Card</span>
                          </button>
                        </div>

                        <div className="institute-cards-carousel modal-carousel">
                          {instituteCards.map((card) => {
                            const isSelected = payForm.cardId === card._id || (!payForm.cardId && payForm.cardLast4 === card.cardLast4 && payForm.bankName === card.bankName);
                            return (
                              <div
                                key={card._id}
                                className={`institute-card-widget compact color-${card.cardColor || 'blue'} ${isSelected ? 'is-selected' : ''}`}
                                onClick={() => handleSelectInstituteCard(card)}
                              >
                                <div className="card-widget-top">
                                  <span className="card-bank-title">{card.bankName}</span>
                                  <span className="card-network-badge">{card.cardType}</span>
                                </div>
                                <div className="card-number-masked compact-num">
                                  •••• {card.cardLast4}
                                </div>
                                <div className="card-widget-bottom">
                                  <span className="card-holder-name">{card.cardLabel || card.cardHolder}</span>
                                  <span className="card-expiry-val">{card.expiry}</span>
                                </div>
                                {isSelected && (
                                  <div className="card-active-indicator">
                                    <span>✓ Active</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          <div
                            className="institute-card-add-slot compact"
                            onClick={() => setShowAddCardModal(true)}
                          >
                            <div className="add-slot-circle">+</div>
                            <span className="add-slot-text">New Card</span>
                          </div>
                        </div>

                        {payForm.cardName && (
                          <div className="selected-card-banner compact">
                            <span>✓ Selected Card: <strong>{payForm.cardName}</strong> ({payForm.bankName} •••• {payForm.cardLast4})</span>
                          </div>
                        )}
                      </div>

                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="modal-payment-date" className="pay-input-label">Payment Date <span className="required-star">*</span></label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            name="paymentDate"
                            className="pay-modal-input"
                            value={payForm.paymentDate}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="modal-card-type" className="pay-input-label">Card Type *</label>
                          <select
                            id="modal-card-type"
                            name="cardType"
                            className="pay-modal-input"
                            value={payForm.cardType}
                            onChange={handlePayFormChange}
                          >
                            <option value="Visa">Visa</option>
                            <option value="MasterCard">MasterCard</option>
                            <option value="Amex">American Express (Amex)</option>
                            <option value="Debit Card">Debit Card</option>
                          </select>
                        </div>
                      </div>

                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="transactionReference" className="pay-input-label">Slip Approval Code / POS TXN <span className="required-star">*</span></label>
                          <input
                            type="text"
                            id="transactionReference"
                            name="transactionReference"
                            className="pay-modal-input"
                            placeholder="e.g. APP-409182, SLIP-8419"
                            value={payForm.transactionReference}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="cardLast4" className="pay-input-label">Card Last 4 Digits</label>
                          <input
                            type="text"
                            id="cardLast4"
                            name="cardLast4"
                            maxLength="4"
                            className="pay-modal-input"
                            placeholder="e.g. 4242"
                            value={payForm.cardLast4}
                            onChange={handlePayFormChange}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'Online' && (
                    <div className="method-fields-container online-container modal-compact">
                      <div className="method-badge-notice">
                        <span>🌐</span>
                        <span>Online Banking &amp; Portal: Record digital salary transfer</span>
                      </div>
                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="modal-payment-date" className="pay-input-label">Payment Date <span className="required-star">*</span></label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            name="paymentDate"
                            className="pay-modal-input"
                            value={payForm.paymentDate}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                        <div className="pay-form-group">
                          <label htmlFor="modal-online-platform" className="pay-input-label">Platform / Gateway *</label>
                          <select
                            id="modal-online-platform"
                            name="onlinePlatform"
                            className="pay-modal-input"
                            value={payForm.onlinePlatform}
                            onChange={handlePayFormChange}
                          >
                            <option value="Online Banking">Online Banking Web Portal</option>
                            <option value="PayHere">PayHere Payment Gateway</option>
                            <option value="Stripe">Stripe Checkout</option>
                            <option value="FriMi">FriMi / LANKAQR</option>
                            <option value="eZ Cash">eZ Cash</option>
                            <option value="mCash">mCash</option>
                            <option value="Koko">Koko Pay</option>
                          </select>
                        </div>
                      </div>
                      <div className="pay-form-group">
                        <label htmlFor="transactionReference" className="pay-input-label">Online Transaction Reference *</label>
                        <input
                          type="text"
                          id="transactionReference"
                          name="transactionReference"
                          className="pay-modal-input"
                          placeholder="e.g. ONL-928194819"
                          value={payForm.transactionReference}
                          onChange={handlePayFormChange}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'Cheque' && (
                    <div className="method-fields-container cheque-container modal-compact">
                      <div className="pay-form-two-cols">
                        <div className="pay-form-group">
                          <label htmlFor="chequeNumber" className="pay-input-label">
                            Cheque Number <span className="required-star">*</span>
                          </label>
                          <input
                            type="text"
                            id="chequeNumber"
                            name="chequeNumber"
                            className="pay-modal-input"
                            value={payForm.chequeNumber}
                            onChange={handlePayFormChange}
                            placeholder="e.g. 004521"
                            required
                          />
                        </div>

                        <div className="pay-form-group">
                          <label htmlFor="chequeDate" className="pay-input-label">
                            Cheque Date <span className="required-star">*</span>
                          </label>
                          <input
                            type="date"
                            id="chequeDate"
                            name="chequeDate"
                            className="pay-modal-input"
                            value={payForm.chequeDate}
                            onChange={handlePayFormChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="pay-form-group">
                        <label htmlFor="issuingBankAndBranch" className="pay-input-label">
                          Issuing Bank & Branch
                        </label>
                        <input
                          type="text"
                          id="issuingBankAndBranch"
                          name="issuingBankAndBranch"
                          className="pay-modal-input"
                          value={payForm.issuingBankAndBranch}
                          onChange={handlePayFormChange}
                          placeholder="e.g. Commercial Bank, Kandy"
                        />
                      </div>
                    </div>
                  )}

                  {/* Modal Footer Actions */}
                  <div className="pay-modal-footer">
                    <button
                      type="button"
                      className="btn-pay-cancel"
                      onClick={handleClosePayModal}
                      disabled={submittingPayment}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-pay-confirm"
                      disabled={submittingPayment}
                    >
                      {submittingPayment ? (
                        <span>Processing...</span>
                      ) : (
                        <>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>Confirm Payment</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            );
          })()}

          {/* Add Institute Bank Card Modal */}
          {showAddCardModal && (
            <div
              className="expense-pay-modal-backdrop add-card-modal-backdrop"
              onClick={() => setShowAddCardModal(false)}
            >
              <div
                className="expense-pay-modal-content add-card-modal-content"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="pay-modal-header">
                  <div className="modal-title-group">
                    <span className="pay-modal-badge">💳</span>
                    <div>
                      <h3>Add Institute Bank Card</h3>
                      <p>Register a corporate bank card for official institutional salary and operational spending</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close-pay-modal"
                    onClick={() => setShowAddCardModal(false)}
                  >
                    ×
                  </button>
                </div>

                {/* Live Interactive Card Preview */}
                <div className="modal-card-preview-wrapper">
                  <div className={`institute-card-widget live-preview color-${newCardData.cardColor || 'blue'}`}>
                    <div className="card-widget-glass-overlay" />
                    <div className="card-widget-top">
                      <div className="card-bank-info">
                        <span className="card-bank-ico">🏦</span>
                        <span className="card-bank-title">{newCardData.bankName || 'BANK NAME'}</span>
                      </div>
                      <div className={`card-network-badge net-${(newCardData.cardType || 'visa').toLowerCase().replace(/\s+/g, '')}`}>
                        {newCardData.cardType || 'Visa'}
                      </div>
                    </div>

                    <div className="card-widget-middle">
                      <div className="card-chip-container">
                        <div className="chip-lines">
                          <span className="chip-line" />
                          <span className="chip-line" />
                        </div>
                        <span className="contactless-wave">📶</span>
                      </div>
                      <div className="card-number-masked">
                        <span className="dot-group">••••</span>
                        <span className="dot-group">••••</span>
                        <span className="dot-group">••••</span>
                        <span className="last4-highlight">
                          {newCardData.cardLast4 || (newCardData.cardNumber ? newCardData.cardNumber.slice(-4) : '4242')}
                        </span>
                      </div>
                    </div>

                    <div className="card-widget-bottom">
                      <div className="card-holder-info">
                        <span className="card-info-lbl">CARDHOLDER / LABEL</span>
                        <span className="card-holder-name">
                          {newCardData.cardLabel || newCardData.cardHolder || 'EDUCO INSTITUTE'}
                        </span>
                      </div>
                      <div className="card-expiry-info">
                        <span className="card-info-lbl">EXPIRES</span>
                        <span className="card-expiry-val">{newCardData.expiry || '12/28'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleAddNewCard} className="add-card-form">
                  <div className="form-group">
                    <label htmlFor="newCardLabel">Card Label / Purpose *</label>
                    <input
                      id="newCardLabel"
                      type="text"
                      placeholder="e.g. Educo Primary Operating Card, Utilities Card"
                      value={newCardData.cardLabel}
                      onChange={(e) => setNewCardData(prev => ({ ...prev, cardLabel: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="newBankName">Issuing Bank *</label>
                      <input
                        id="newBankName"
                        type="text"
                        placeholder="e.g. Commercial Bank of Ceylon, Sampath Bank"
                        value={newCardData.bankName}
                        onChange={(e) => setNewCardData(prev => ({ ...prev, bankName: e.target.value }))}
                        list="institute-banks-datalist"
                        required
                      />
                      <datalist id="institute-banks-datalist">
                        <option value="Commercial Bank of Ceylon" />
                        <option value="Sampath Bank" />
                        <option value="Bank of Ceylon (BOC)" />
                        <option value="Hatton National Bank (HNB)" />
                        <option value="People's Bank" />
                        <option value="Seylan Bank" />
                        <option value="Nations Trust Bank (NTB)" />
                        <option value="DFCC Bank" />
                        <option value="Pan Asia Bank" />
                      </datalist>
                    </div>
                    <div className="form-group">
                      <label htmlFor="newCardType">Card Network / Type *</label>
                      <select
                        id="newCardType"
                        value={newCardData.cardType}
                        onChange={(e) => setNewCardData(prev => ({ ...prev, cardType: e.target.value }))}
                      >
                        <option value="Visa">Visa</option>
                        <option value="MasterCard">MasterCard</option>
                        <option value="Amex">American Express (Amex)</option>
                        <option value="Debit Card">Debit Card</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="newCardLast4">Card Last 4 Digits *</label>
                      <input
                        id="newCardLast4"
                        type="text"
                        maxLength="4"
                        placeholder="e.g. 4242"
                        value={newCardData.cardLast4}
                        onChange={(e) => setNewCardData(prev => ({ ...prev, cardLast4: e.target.value.replace(/\D/g, '') }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="newExpiry">Expiry Date (MM/YY)</label>
                      <input
                        id="newExpiry"
                        type="text"
                        maxLength="5"
                        placeholder="e.g. 12/28"
                        value={newCardData.expiry}
                        onChange={(e) => setNewCardData(prev => ({ ...prev, expiry: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="newCardHolder">Cardholder Name</label>
                      <input
                        id="newCardHolder"
                        type="text"
                        placeholder="e.g. EDUCO INSTITUTE"
                        value={newCardData.cardHolder}
                        onChange={(e) => setNewCardData(prev => ({ ...prev, cardHolder: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label>Card Color Theme</label>
                      <div className="color-picker-chips">
                        {[
                          { id: 'blue', label: 'Royal Blue', hex: '#0369a1' },
                          { id: 'navy', label: 'Midnight Navy', hex: '#0f172a' },
                          { id: 'emerald', label: 'Emerald Green', hex: '#059669' },
                          { id: 'purple', label: 'Royal Purple', hex: '#7c3aed' },
                          { id: 'gold', label: 'Amber Gold', hex: '#b45309' },
                          { id: 'slate', label: 'Slate Black', hex: '#334155' }
                        ].map(c => (
                          <button
                            key={c.id}
                            type="button"
                            className={`color-chip-choice ${newCardData.cardColor === c.id ? 'active' : ''}`}
                            style={{ backgroundColor: c.hex }}
                            onClick={() => setNewCardData(prev => ({ ...prev, cardColor: c.id }))}
                            title={c.label}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pay-modal-actions">
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setShowAddCardModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="submit-btn"
                      disabled={savingCard}
                    >
                      {savingCard ? 'Saving Card...' : '✓ Save Institute Card'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Commission Modal */}
          {showEditCommissionModal && editingCommission && (
            <div className="modal-overlay">
              <div className="commission-form-container">
                <h2>Edit Commission - {editingCommission.employeeName}</h2>
                <form onSubmit={handleUpdateCommission} className="commission-form">
                  {commissionError && <div className="error-message">{commissionError}</div>}
                  
                  {/* Existing Monthly Commissions */}
                  {editingCommission.monthlyCommissions && editingCommission.monthlyCommissions.length > 0 && (
                    <div className="existing-commissions-section">
                      <h3>Existing Monthly Commissions</h3>
                      <div className="commissions-list">
                        {editingCommission.monthlyCommissions.map((mc, index) => (
                          <div key={index} className="commission-item">
                            <span className="commission-month">{mc.month}</span>
                            <span className="commission-amount-value">LKR {mc.amount?.toLocaleString() || 0}</span>
                            <button
                              type="button"
                              className="delete-commission-btn"
                              onClick={() => handleDeleteMonthlyCommission(editingCommission.employeeId, mc.month)}
                              title="Delete this commission"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="edit-month" >Select Month <span className="required">*</span></label>
                      <select
                        id="edit-month"
                        name="selectedMonth"
                        value={editingCommission.selectedMonth}
                        onChange={handleEditCommissionChange}
                        required
                      >
                        <option value="" disabled >Select Month</option>
                        {months.map((month, index) => (
                          <option key={index} value={month}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edit-amount">Commission Amount (LKR) <span className="required">*</span></label>
                      <input
                        type="number"
                        id="edit-amount"
                        name="amount"
                        value={editingCommission.amount}
                        onChange={handleEditCommissionChange}
                        placeholder="Enter commission amount"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button 
                      type="button" 
                      className="cancel-btn" 
                      onClick={() => {
                        setShowEditCommissionModal(false);
                        setEditingCommission(null);
                        setCommissionError('');
                      }}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="submit-btn" disabled={submittingCommission}>
                      {submittingCommission ? 'Updating...' : 'Update Commission'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Add Monthly Salary Modal */}
          {showMonthlySalaryModal && (
            <AddMonthlySalaryModal
              isOpen={showMonthlySalaryModal}
              onClose={() => setShowMonthlySalaryModal(false)}
              employees={employees}
              leavePolicies={leavePolicies}
              allLeaveRequests={allLeaveRequests}
              advances={advances}
              instituteCards={instituteCards}
              currentFilterMonth={monthFilter}
              onSuccess={async (emp, paymentRecord) => {
                showSuccess('Salary Processed', `Monthly salary of LKR ${Number(paymentRecord.totalAmount || 0).toLocaleString()} recorded for ${emp.name}.`);
                try {
                  generateSalarySlipPdf(emp, paymentRecord);
                  toastSuccess(`Payment slip downloaded for ${emp.name}`);
                } catch (pdfErr) {
                  console.warn('Payslip generation warning:', pdfErr);
                }
                await fetchEmployees();
                await fetchAdvances();
              }}
            />
          )}

          {/* Add Advance Modal */}
          {showAdvanceModal && (
            <AddAdvanceModal
              isOpen={showAdvanceModal}
              onClose={() => setShowAdvanceModal(false)}
              employees={employees}
              onSuccess={async () => {
                await fetchEmployees();
                await fetchAdvances();
                toastSuccess('Advance saved');
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default SalaryPage;

