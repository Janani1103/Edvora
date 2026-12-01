import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { RotateCcw, X, Sliders, Trash2, Edit3, AlertTriangle, CheckCircle2, Info, Calendar, DollarSign, Plus, Check, ShieldCheck } from 'lucide-react';
import ThemeSelect from '../../components/common/ThemeSelect';
import { getImageUrl } from '../../utils/imageUtils';
import './LeaveRequestsPage.css';

// Helper: Calculate inclusive days difference
const calculateDays = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays;
};

// Helper: Format Date String to Readable Format (e.g., "12 Oct 2026")
const formatDateReadable = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

// Helper: Get Initials from Name
const getInitials = (name) => {
  if (!name) return 'LR';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const LeaveRequestsPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();

  // Authentication Context
  const token = localStorage.getItem('adminToken');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userType = localStorage.getItem('userType') || 'admin';
  const isAdmin = userType === 'admin' || user.role === 'admin' || user.role === 'super_admin';
  const userName = user.name || 'Educo User';

  // State Management
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // 4 Column Filter States: Name, Role, Date, Leave Status
  const [selectedNameFilter, setSelectedNameFilter] = useState('All');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('All');
  const [selectedDateFilter, setSelectedDateFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All');

  // Employees State for Assigning Leave Requests
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeRoleFilter, setSelectedEmployeeRoleFilter] = useState('All');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewImgError, setPreviewImgError] = useState(false);
  const [formData, setFormData] = useState({
    employeeId: '',
    leaveType: 'Annual',
    startDate: '',
    endDate: '',
    reason: ''
  });

  // Role Leave Policy State
  const [policies, setPolicies] = useState([]);
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [editingPolicyId, setEditingPolicyId] = useState(null);
  const [policyForm, setPolicyForm] = useState({
    role: '',
    allowedLeaves: 2,
    period: 'monthly',
    deductionType: 'fixed',
    deductionRate: 1500,
    description: ''
  });
  const [customRoleInput, setCustomRoleInput] = useState('');

  // Calculate distinct employee roles for filter dropdown
  const employeeRoles = useMemo(() => {
    const roles = new Set(employees.map((e) => e.role).filter(Boolean));
    return ['All', ...Array.from(roles)];
  }, [employees]);

  // Unique employee names for filter
  const uniqueEmployeeNames = useMemo(() => {
    const map = new Map();
    (employees || []).forEach((e) => {
      if (e?.name) map.set(e.name.toLowerCase(), e.name);
    });
    (requests || []).forEach((r) => {
      if (r?.userName) map.set(r.userName.toLowerCase(), r.userName);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [employees, requests]);

  // Unique employee roles for filter
  const uniqueEmployeeRoles = useMemo(() => {
    const map = new Map();
    (employees || []).forEach((e) => {
      if (e?.role) map.set(e.role.toLowerCase(), e.role);
    });
    (requests || []).forEach((r) => {
      if (r?.userRole) map.set(r.userRole.toLowerCase(), r.userRole);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [employees, requests]);

  // Check if any filter is active
  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
    (selectedNameFilter && selectedNameFilter !== 'All') ||
    (selectedRoleFilter && selectedRoleFilter !== 'All') ||
    selectedDateFilter ||
    (selectedStatusFilter && selectedStatusFilter !== 'All')
  );

  // 1-Click reset all filters
  const handleResetAllFilters = () => {
    setSearchTerm('');
    setSelectedNameFilter('All');
    setSelectedRoleFilter('All');
    setSelectedDateFilter('');
    setSelectedStatusFilter('All');
  };

  // Filter available employees based on selected role
  const availableEmployees = useMemo(() => {
    if (selectedEmployeeRoleFilter === 'All') return employees;
    return employees.filter(
      (e) => (e.role || '').toLowerCase() === selectedEmployeeRoleFilter.toLowerCase()
    );
  }, [employees, selectedEmployeeRoleFilter]);

  // Get currently selected employee object for preview badge
  const selectedEmployeeObj = useMemo(() => {
    return employees.find((e) => e._id === formData.employeeId) || null;
  }, [employees, formData.employeeId]);

  // Calculate live days count for modal
  const dayCount = useMemo(() => {
    return calculateDays(formData.startDate, formData.endDate);
  }, [formData.startDate, formData.endDate]);

  const isDatesInvalid = useMemo(() => {
    if (!formData.startDate || !formData.endDate) return false;
    return dayCount <= 0;
  }, [formData.startDate, formData.endDate, dayCount]);

  // Fetch Leave Requests from Server
  const fetchLeaveRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/leave-requests`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRequests(data.data || []);
      } else {
        showError('Error', data.message || 'Failed to fetch leave requests.');
      }
    } catch (err) {
      console.error('Error fetching leave requests:', err);
      showError('Network Error', 'Could not load leave requests. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Employees for Leave Selection
  const fetchEmployees = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/admin/employees`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEmployees(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  // Fetch Role Leave Policies from Server
  const fetchLeavePolicies = async () => {
    try {
      setLoadingPolicies(true);
      const res = await fetch(`${API_CONFIG.API_URL}/leave-requests/policies`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPolicies(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching leave policies:', err);
    } finally {
      setLoadingPolicies(false);
    }
  };

  useEffect(() => {
    fetchLeaveRequests();
    fetchEmployees();
    fetchLeavePolicies();
  }, []);

  // Quick select role in policy modal
  const handleSelectRolePreset = (roleName) => {
    const existing = policies.find(
      (p) => (p.role || '').toLowerCase() === roleName.toLowerCase()
    );
    if (existing) {
      setEditingPolicyId(existing._id);
      setPolicyForm({
        role: existing.role,
        allowedLeaves: existing.allowedLeaves,
        period: existing.period || 'monthly',
        deductionType: existing.deductionType || 'fixed',
        deductionRate: existing.deductionRate || 0,
        description: existing.description || ''
      });
    } else {
      setEditingPolicyId(null);
      setPolicyForm((prev) => ({
        ...prev,
        role: roleName,
        allowedLeaves: 2,
        period: 'monthly',
        deductionType: 'fixed',
        deductionRate: 1500,
        description: ''
      }));
    }
    setCustomRoleInput('');
  };

  // Edit an existing policy from table
  const handleEditPolicy = (policy) => {
    setEditingPolicyId(policy._id);
    setPolicyForm({
      role: policy.role,
      allowedLeaves: policy.allowedLeaves,
      period: policy.period || 'monthly',
      deductionType: policy.deductionType || 'fixed',
      deductionRate: policy.deductionRate || 0,
      description: policy.description || ''
    });
    setCustomRoleInput('');
  };

  const handleCancelEditPolicy = () => {
    setEditingPolicyId(null);
    setPolicyForm({
      role: '',
      allowedLeaves: 2,
      period: 'monthly',
      deductionType: 'fixed',
      deductionRate: 1500,
      description: ''
    });
    setCustomRoleInput('');
  };

  // Save / Update Policy
  const handleSavePolicy = async (e) => {
    e.preventDefault();
    const targetRole = (policyForm.role === '__custom__' ? customRoleInput : policyForm.role).trim();
    if (!targetRole) {
      showWarning('Role Required', 'Please select or enter an employee role.');
      return;
    }

    const numAllowed = Number(policyForm.allowedLeaves);
    if (isNaN(numAllowed) || numAllowed < 0) {
      showWarning('Invalid Quota', 'Allowed leaves must be 0 or a positive number.');
      return;
    }

    const numDeduction = Number(policyForm.deductionRate);
    if (policyForm.deductionType === 'fixed' && (isNaN(numDeduction) || numDeduction < 0)) {
      showWarning('Invalid Rate', 'Salary deduction amount must be 0 or a positive number.');
      return;
    }

    setSavingPolicy(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/leave-requests/policies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          role: targetRole,
          allowedLeaves: numAllowed,
          period: policyForm.period,
          deductionType: policyForm.deductionType,
          deductionRate: numDeduction,
          description: policyForm.description
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess(`Leave policy for role "${targetRole}" saved successfully.`);
        fetchLeavePolicies();
        handleCancelEditPolicy();
      } else {
        showError('Save Failed', data.message || 'Could not save policy.');
      }
    } catch (err) {
      console.error('Error saving leave policy:', err);
      showError('Network Error', 'Failed to communicate with server.');
    } finally {
      setSavingPolicy(false);
    }
  };

  // Delete Policy
  const handleDeletePolicy = (policy) => {
    showConfirm(
      'Delete Policy',
      `Are you sure you want to delete the leave policy for role "${policy.role}"?`,
      async () => {
        try {
          const res = await fetch(`${API_CONFIG.API_URL}/leave-requests/policies/${policy._id}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          const data = await res.json();
          if (res.ok && data.success) {
            toastSuccess(`Policy for "${policy.role}" deleted.`);
            fetchLeavePolicies();
            if (editingPolicyId === policy._id) {
              handleCancelEditPolicy();
            }
          } else {
            showError('Delete Failed', data.message || 'Could not delete policy.');
          }
        } catch (err) {
          showError('Network Error', 'Failed to delete policy.');
        }
      }
    );
  };

  // Live quota & projection calculation for Request Leave Modal
  const currentMonthLeaveStats = useMemo(() => {
    if (!selectedEmployeeObj) return null;
    const now = new Date();
    const currYear = now.getFullYear();
    const currMonth = now.getMonth();

    const empApproved = requests.filter((r) => {
      const isThisEmp = r.userId === selectedEmployeeObj._id || (r.userEmail && r.userEmail === selectedEmployeeObj.email);
      const isApproved = (r.status || '').toLowerCase() === 'approved';
      if (!isThisEmp || !isApproved) return false;
      const d = new Date(r.startDate);
      return !isNaN(d.getTime()) && d.getFullYear() === currYear && d.getMonth() === currMonth;
    });

    const usedDays = empApproved.reduce((sum, r) => sum + (Number(r.totalDays) || 0), 0);
    const empRole = (selectedEmployeeObj.role || 'Staff').trim().toLowerCase();
    const matchedPolicy = policies.find(
      (p) => (p.role || '').trim().toLowerCase() === empRole
    );

    const isCustomPolicy = Boolean(matchedPolicy);
    const allowed = matchedPolicy ? Number(matchedPolicy.allowedLeaves) : 2; // Default 2 days per month if no custom policy
    const period = matchedPolicy?.period || 'monthly';

    const basicSalary = Number(selectedEmployeeObj.basicSalary) || 0;
    const perDaySalary = Math.round(basicSalary / 30);

    const deductionRate = matchedPolicy
      ? matchedPolicy.deductionType === 'per_day_salary'
        ? perDaySalary
        : Number(matchedPolicy.deductionRate) || 0
      : perDaySalary > 0 ? perDaySalary : 1500;
    const deductionType = matchedPolicy ? matchedPolicy.deductionType : 'per_day_salary';

    // Due Leaves (Remaining Leaves Balance before this new request)
    const dueLeaves = Math.max(0, allowed - usedDays);

    // Current excess already approved this month
    const currentExcess = Math.max(0, usedDays - allowed);
    const currentLeaveDeduction = currentExcess * deductionRate;

    // Due Salary: Basic salary minus current leave deduction
    const dueSalary = Math.max(0, basicSalary - currentLeaveDeduction);

    const requestedDays = dayCount > 0 ? dayCount : 0;
    const totalProjected = usedDays + requestedDays;
    const excessProjected = Math.max(0, totalProjected - allowed);
    const projectedDeduction = excessProjected * deductionRate;
    const dueLeavesAfterRequest = Math.max(0, allowed - totalProjected);
    const projectedDueSalary = Math.max(0, basicSalary - projectedDeduction);

    return {
      matchedPolicy,
      isCustomPolicy,
      period,
      usedDays,
      allowed,
      dueLeaves,
      dueLeavesAfterRequest,
      basicSalary,
      perDaySalary,
      dueSalary,
      projectedDueSalary,
      deductionRate,
      deductionType,
      requestedDays,
      totalProjected,
      excessProjected,
      projectedDeduction
    };
  }, [selectedEmployeeObj, requests, policies, dayCount]);

  // Compute 4 Summary Cards Live from requests
  const summaryStats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    requests.forEach((r) => {
      const statusLower = (r.status || '').toLowerCase();
      if (statusLower === 'pending') pending += 1;
      else if (statusLower === 'approved') approved += 1;
      else if (statusLower === 'rejected') rejected += 1;
    });

    return {
      total: requests.length,
      pending,
      approved,
      rejected
    };
  }, [requests]);

  // Filter requests based on Name, Role, Date, Leave Status, and Keyword Search
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      // 1. Keyword search (employee name, leave type, role, reason)
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        const empName = (r.userName || '').toLowerCase();
        const leaveType = (r.leaveType || '').toLowerCase();
        const role = (r.userRole || '').toLowerCase();
        const reason = (r.reason || '').toLowerCase();
        const matchesSearch =
          empName.includes(term) ||
          leaveType.includes(term) ||
          role.includes(term) ||
          reason.includes(term);
        if (!matchesSearch) return false;
      }

      // 2. Name Filter
      if (selectedNameFilter && selectedNameFilter !== 'All') {
        const empName = (r.userName || '').toLowerCase();
        if (empName !== selectedNameFilter.toLowerCase()) {
          return false;
        }
      }

      // 3. Role Filter
      if (selectedRoleFilter && selectedRoleFilter !== 'All') {
        const role = (r.userRole || '').toLowerCase();
        if (role !== selectedRoleFilter.toLowerCase()) {
          return false;
        }
      }

      // 4. Date Filter (Leave period covers this date)
      if (selectedDateFilter) {
        const start = r.startDate || '';
        const end = r.endDate || '';
        const created = (r.createdAt || '').slice(0, 10);
        const inRange = Boolean(start && end && selectedDateFilter >= start && selectedDateFilter <= end);
        const matchesExact = (start === selectedDateFilter || end === selectedDateFilter || created === selectedDateFilter);
        if (!inRange && !matchesExact) {
          return false;
        }
      }

      // 5. Leave Status Filter
      if (selectedStatusFilter && selectedStatusFilter !== 'All') {
        const status = (r.status || '').toLowerCase();
        if (status !== selectedStatusFilter.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [
    requests,
    searchTerm,
    selectedNameFilter,
    selectedRoleFilter,
    selectedDateFilter,
    selectedStatusFilter
  ]);

  // Form input change handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Submit Leave Request
  const handleSubmitLeave = async (e) => {
    e.preventDefault();

    if (isAdmin && !formData.employeeId) {
      showWarning('Employee Required', 'Please select an employee to submit leave for.');
      return;
    }

    if (!formData.startDate || !formData.endDate || !formData.reason.trim()) {
      showWarning('Incomplete Form', 'Please fill in all required fields.');
      return;
    }

    if (dayCount <= 0) {
      showError('Invalid Dates', 'End date cannot be earlier than start date.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/leave-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        toastSuccess(
          isAdmin
            ? `Leave for ${selectedEmployeeObj?.name || 'employee'} granted and approved successfully!`
            : 'Leave application submitted successfully!'
        );
        setShowModal(false);
        setFormData({
          employeeId: '',
          leaveType: 'Annual',
          startDate: '',
          endDate: '',
          reason: ''
        });
        setSelectedEmployeeRoleFilter('All');
        await fetchLeaveRequests();
      } else {
        showError('Submission Failed', data.message || 'Could not submit leave request.');
      }
    } catch (err) {
      showError('Network Error', 'Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Approve Handler with Confirmation Dialog
  const handleApprove = (reqItem) => {
    showConfirm({
      title: 'Approve Leave Request?',
      message: `Are you sure you want to approve the ${reqItem.totalDays}-day ${reqItem.leaveType} leave for ${reqItem.userName}?`,
      confirmText: 'Approve Leave',
      confirmBtnColor: '#16a34a',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_CONFIG.API_URL}/leave-requests/${reqItem._id}/approve`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            }
          });
          const data = await res.json();
          if (res.ok && data.success) {
            toastSuccess(`Leave request for ${reqItem.userName} approved.`);
            await fetchLeaveRequests();
          } else {
            showError('Action Failed', data.message || 'Failed to approve request.');
          }
        } catch (err) {
          showError('Network Error', 'Unable to complete approval. Please try again.');
        }
      }
    });
  };

  // Reject Handler with Confirmation Dialog
  const handleReject = (reqItem) => {
    showConfirm({
      title: 'Reject Leave Request?',
      message: `Are you sure you want to reject the leave request for ${reqItem.userName}?`,
      confirmText: 'Reject Leave',
      confirmBtnColor: '#dc2626',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_CONFIG.API_URL}/leave-requests/${reqItem._id}/reject`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            }
          });
          const data = await res.json();
          if (res.ok && data.success) {
            toastSuccess(`Leave request for ${reqItem.userName} rejected.`);
            await fetchLeaveRequests();
          } else {
            showError('Action Failed', data.message || 'Failed to reject request.');
          }
        } catch (err) {
          showError('Network Error', 'Unable to complete rejection. Please try again.');
        }
      }
    });
  };

  return (
    <div className="leave-page">
      <Sidebar />
      <div className="leave-main-content">
        <Topbar userName={userName} />

        <div className="leave-content">
          {/* ================================================================= */}
          {/* 1. PAGE HEADER                                                    */}
          {/* ================================================================= */}
          <div className="leave-header">
            <div className="leave-header-left">
              <div className="leave-title-group">
                <h1>Leave Requests</h1>
                <p>Submit and review employee leave applications, absence schedules, and approval decisions.</p>
              </div>
            </div>

            <div className="leave-header-action-group">
              {isAdmin && (
                <button
                  type="button"
                  className="btn-leave-policy-settings"
                  onClick={() => setShowPolicyModal(true)}
                  title="Configure role leave quotas and excess salary deductions"
                >
                  <Sliders size={16} />
                  <span>Leave Policy &amp; Deduction</span>
                  {policies.length > 0 && (
                    <span className="policy-count-pill">{policies.length}</span>
                  )}
                </button>
              )}

              <button
                type="button"
                className="btn-request-leave-primary"
                onClick={() => setShowModal(true)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Request Leave</span>
              </button>
            </div>
          </div>

          {/* ================================================================= */}
          {/* 2. 4 SUMMARY CARDS                                                */}
          {/* ================================================================= */}
          <div className="leave-summary-grid">
            {/* Total Requests */}
            <div className="leave-summary-card">
              <div className="leave-stat-icon-badge badge-total">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <div className="leave-stat-info">
                <span className="leave-stat-label">Total Requests</span>
                <span className="leave-stat-value">{summaryStats.total}</span>
              </div>
            </div>

            {/* Pending */}
            <div className="leave-summary-card">
              <div className="leave-stat-icon-badge badge-pending">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div className="leave-stat-info">
                <span className="leave-stat-label">Pending</span>
                <span className="leave-stat-value">{summaryStats.pending}</span>
              </div>
            </div>

            {/* Approved */}
            <div className="leave-summary-card">
              <div className="leave-stat-icon-badge badge-approved">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="leave-stat-info">
                <span className="leave-stat-label">Approved</span>
                <span className="leave-stat-value">{summaryStats.approved}</span>
              </div>
            </div>

            {/* Rejected */}
            <div className="leave-summary-card">
              <div className="leave-stat-icon-badge badge-rejected">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </div>
              <div className="leave-stat-info">
                <span className="leave-stat-label">Rejected</span>
                <span className="leave-stat-value">{summaryStats.rejected}</span>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* 3. MODERN FILTER TOOLBAR & 4-COLUMN FILTERS                      */}
          {/* ================================================================= */}
          <div className="leave-toolbar-container">
            <div className="leave-toolbar-top">
              {/* Search Box */}
              <div className="leave-search-wrapper">
                <svg className="leave-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by employee name, role, leave type, reason..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="leave-search-input"
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="leave-clear-btn"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="leave-toolbar-actions">
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn-reset-filters-chip"
                    onClick={handleResetAllFilters}
                    title="Reset all active filters"
                  >
                    <RotateCcw size={12} />
                    <span>Reset Filters</span>
                  </button>
                )}
                <div className="leave-showing-counter">
                  Showing <span className="leave-counter-highlight">{filteredRequests.length}</span> of <span className="leave-counter-highlight">{requests.length}</span> requests
                </div>
              </div>
            </div>

            {/* 4 Column Filters Grid: Name, Role, Date, Leave Status */}
            <div className="leave-filters-grid">
              {/* 1. Name Filter */}
              <div className="leave-filter-item">
                <label className="leave-filter-label">Employee Name</label>
                <ThemeSelect
                  value={selectedNameFilter}
                  onChange={(e) => setSelectedNameFilter(e.target.value)}
                  className={`leave-filter-select ${selectedNameFilter !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Employees</option>
                  {uniqueEmployeeNames.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 2. Role Filter */}
              <div className="leave-filter-item">
                <label className="leave-filter-label">Role</label>
                <ThemeSelect
                  value={selectedRoleFilter}
                  onChange={(e) => setSelectedRoleFilter(e.target.value)}
                  className={`leave-filter-select ${selectedRoleFilter !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Roles</option>
                  {uniqueEmployeeRoles.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 3. Date Filter */}
              <div className="leave-filter-item">
                <label className="leave-filter-label">Date</label>
                <div className="leave-filter-date-wrapper">
                  <input
                    type="date"
                    value={selectedDateFilter}
                    onChange={(e) => setSelectedDateFilter(e.target.value)}
                    className={`leave-filter-date ${selectedDateFilter ? 'active-filter' : ''}`}
                  />
                  {selectedDateFilter && (
                    <button
                      type="button"
                      className="leave-filter-clear-date"
                      onClick={() => setSelectedDateFilter('')}
                      title="Clear date filter"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* 4. Leave Status Filter */}
              <div className="leave-filter-item">
                <label className="leave-filter-label">Leave Status</label>
                <ThemeSelect
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className={`leave-filter-select ${selectedStatusFilter !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </ThemeSelect>
              </div>
            </div>
          </div>

          {/* ================================================================= */}
          {/* 4. REQUEST LIST & CARDS                                           */}
          {/* ================================================================= */}
          {loading ? (
            <div className="leave-cards-container">
              {[1, 2, 3, 4].map((sk) => (
                <div key={sk} className="leave-skeleton-card">
                  <div className="leave-skeleton-box" style={{ width: 44, height: 44, borderRadius: '50%' }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="leave-skeleton-box" style={{ width: '30%', height: 18 }} />
                    <div className="leave-skeleton-box" style={{ width: '45%', height: 16 }} />
                    <div className="leave-skeleton-box" style={{ width: '90%', height: 36 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="leave-empty-state">
              <div className="leave-empty-icon-circle">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <h3 className="leave-empty-title">No leave requests match your filters</h3>
              <p className="leave-empty-desc">
                We couldn't find any leave requests matching your current filter criteria.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={handleResetAllFilters}
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="leave-cards-container">
              {filteredRequests.map((reqItem) => {
                const initials = getInitials(reqItem.userName);
                const isPending = (reqItem.status || '').toLowerCase() === 'pending';
                const isApproved = (reqItem.status || '').toLowerCase() === 'approved';
                const isRejected = (reqItem.status || '').toLowerCase() === 'rejected';

                return (
                  <div key={reqItem._id} className="leave-request-card">
                    <div className="leave-card-main">
                      {/* Avatar */}
                      {reqItem.profileImage ? (
                        <img
                          src={getImageUrl(reqItem.profileImage)}
                          alt={reqItem.userName}
                          className="leave-avatar-circle leave-avatar-img"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const fallback = e.currentTarget.parentElement?.querySelector('.leave-avatar-fallback');
                            if (fallback) fallback.classList.remove('avatar-hidden');
                          }}
                        />
                      ) : null}
                      <div
                        className={`leave-avatar-circle leave-avatar-fallback ${reqItem.profileImage ? 'avatar-hidden' : ''}`}
                        title={reqItem.userName}
                        style={reqItem.profileImage ? { display: 'none' } : {}}
                      >
                        <span>{initials}</span>
                      </div>

                      <div className="leave-card-details">
                        {/* Header Line: Name + Role Badge + Leave Type Chip + Policy Quota */}
                        <div className="leave-card-header-line">
                          <span className="leave-employee-name">{reqItem.userName}</span>
                          {reqItem.userRole && (
                            <span className="leave-role-badge">{reqItem.userRole}</span>
                          )}
                          <span className="leave-type-chip">{reqItem.leaveType} Leave</span>
                          {(() => {
                            const matched = policies.find(
                              (p) => (p.role || '').toLowerCase() === (reqItem.userRole || '').toLowerCase()
                            );
                            if (!matched) return null;
                            return (
                              <span
                                className="leave-card-policy-pill"
                                title={`Role Leave Policy: ${matched.allowedLeaves} allowed days/${matched.period === 'yearly' ? 'year' : 'month'}. Excess deduction: ${matched.deductionType === 'per_day_salary' ? 'Basic ÷ 30 / day' : `LKR ${Number(matched.deductionRate || 0).toLocaleString()} / day`}`}
                              >
                                🎯 Quota: {matched.allowedLeaves}d/{matched.period === 'yearly' ? 'yr' : 'mo'}
                                {matched.deductionRate > 0 && ` • Extra: -Rs. ${Number(matched.deductionRate).toLocaleString()}/d`}
                              </span>
                            );
                          })()}
                        </div>

                        {/* Date Range Badge + Total Days */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <span className="leave-date-range-badge">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                              <line x1="16" y1="2" x2="16" y2="6" />
                              <line x1="8" y1="2" x2="8" y2="6" />
                              <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            <span>
                              {formatDateReadable(reqItem.startDate)} — {formatDateReadable(reqItem.endDate)}
                            </span>
                          </span>
                          <span className="leave-total-days-pill">
                            {reqItem.totalDays} {reqItem.totalDays === 1 ? 'Day' : 'Days'}
                          </span>
                        </div>

                        {/* Reason Text */}
                        <p className="leave-reason-text">"{reqItem.reason}"</p>

                        {/* Footer Line: Applied on Date */}
                        <div className="leave-card-footer-line">
                          <span>
                            Applied on {formatDateReadable(reqItem.createdAt)}
                          </span>
                          {reqItem.actionedBy?.name && (
                            <span>
                              • {reqItem.status} by {reqItem.actionedBy.name} on {formatDateReadable(reqItem.actionedBy.date)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions Column: Status Pill + Approve/Reject (if pending and admin) */}
                    <div className="leave-card-actions-col">
                      {isPending && (
                        <span className="status-pill-pending">
                          <span>Pending</span>
                        </span>
                      )}
                      {isApproved && (
                        <span className="status-pill-approved">
                          <span>Approved</span>
                        </span>
                      )}
                      {isRejected && (
                        <span className="status-pill-rejected">
                          <span>Rejected</span>
                        </span>
                      )}

                      {/* Admin Approve & Reject Buttons (Only visible for Pending) */}
                      {isPending && isAdmin && (
                        <div className="leave-actions-group">
                          <button
                            type="button"
                            className="btn-leave-approve"
                            onClick={() => handleApprove(reqItem)}
                            title="Approve this leave application"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn-leave-reject"
                            onClick={() => handleReject(reqItem)}
                            title="Reject this leave application"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================================================================= */}
          {/* 5. REQUEST-LEAVE MODAL                                            */}
          {/* ================================================================= */}
          {showModal && (
            <div
              className="leave-modal-overlay"
              onClick={() => setShowModal(false)}
            >
              <div
                className="leave-modal-content"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
              >
                <div className="leave-modal-header">
                  <div className="leave-modal-title-wrapper">
                    <h2 id="modal-title">
                      {isAdmin ? 'Grant Employee Leave' : 'Request Leave Application'}
                    </h2>
                    {isAdmin && (
                      <span className="leave-modal-header-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Direct Approval
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="leave-modal-close-btn"
                    onClick={() => setShowModal(false)}
                    title="Close Modal"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmitLeave} className="leave-form">
                  {/* Employee Selection: Type / Role & Employee Name */}
                  <div className="leave-form-row">
                    <div className="leave-form-group">
                      <label htmlFor="employeeRoleFilter">
                        Employee Type / Role
                      </label>
                      <select
                        id="employeeRoleFilter"
                        className="leave-input-control"
                        value={selectedEmployeeRoleFilter}
                        onChange={(e) => {
                          const newFilter = e.target.value;
                          setSelectedEmployeeRoleFilter(newFilter);
                          if (
                            newFilter !== 'All' &&
                            selectedEmployeeObj &&
                            (selectedEmployeeObj.role || '').toLowerCase() !== newFilter.toLowerCase()
                          ) {
                            setFormData((prev) => ({ ...prev, employeeId: '' }));
                          }
                        }}
                      >
                        <option value="All">All Roles / Types</option>
                        {employeeRoles
                          .filter((r) => r !== 'All')
                          .map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="leave-form-group">
                      <label htmlFor="employeeId">
                        Employee Name <span className="required-star">*</span>
                      </label>
                      <select
                        id="employeeId"
                        name="employeeId"
                        className="leave-input-control"
                        value={formData.employeeId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev) => ({ ...prev, employeeId: val }));
                          setPreviewImgError(false);
                          const chosen = employees.find((emp) => emp._id === val);
                          if (
                            chosen &&
                            chosen.role &&
                            selectedEmployeeRoleFilter !== 'All' &&
                            (chosen.role || '').toLowerCase() !== selectedEmployeeRoleFilter.toLowerCase()
                          ) {
                            setSelectedEmployeeRoleFilter('All');
                          }
                        }}
                        required={isAdmin}
                      >
                        <option value="">-- Choose Employee --</option>
                        {availableEmployees.map((emp) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.name} ({emp.role || 'Staff'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Selected Employee Preview Info with Due Leaves & Due Salary */}
                  {selectedEmployeeObj && (
                    <div className="selected-employee-preview">
                      <div className="employee-preview-left">
                        <div className="employee-preview-avatar-wrap">
                          {selectedEmployeeObj.profileImage && !previewImgError ? (
                            <img
                              src={getImageUrl(selectedEmployeeObj.profileImage)}
                              alt={selectedEmployeeObj.name}
                              className="employee-preview-avatar-img"
                              onError={() => setPreviewImgError(true)}
                            />
                          ) : (
                            <span className="employee-preview-fallback">
                              {getInitials(selectedEmployeeObj.name)}
                            </span>
                          )}
                        </div>
                        <div className="employee-preview-info">
                          <span className="employee-preview-name">{selectedEmployeeObj.name}</span>
                          <span className="employee-preview-role">
                            Role: <strong>{selectedEmployeeObj.role || 'Staff'}</strong>
                            {selectedEmployeeObj.email ? ` • ${selectedEmployeeObj.email}` : ''}
                          </span>
                        </div>
                      </div>

                      {currentMonthLeaveStats && (
                        <div className="employee-preview-quick-stats">
                          <div className="preview-stat-pill due-leaves-pill" title="Remaining Leave Balance for Current Month">
                            <span className="stat-pill-label">Due Leaves</span>
                            <span className="stat-pill-val">{currentMonthLeaveStats.dueLeaves} {currentMonthLeaveStats.dueLeaves === 1 ? 'Day' : 'Days'}</span>
                          </div>
                          <div className="preview-stat-pill due-salary-pill" title="Estimated Due Salary for Current Month">
                            <span className="stat-pill-label">Due Salary</span>
                            <span className="stat-pill-val">LKR {currentMonthLeaveStats.dueSalary.toLocaleString()}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Selected Employee Role Policy Callout & Live Quota Check */}
                  {selectedEmployeeObj && currentMonthLeaveStats && (
                    <div className={`leave-policy-preview-box ${currentMonthLeaveStats.excessProjected > 0 ? 'exceeds-quota' : ''}`}>
                      <div className="policy-preview-header">
                        <div className="policy-preview-title">
                          <Info size={15} />
                          <span>
                            Role Leave Policy: <strong>{selectedEmployeeObj.role || 'Staff'}</strong>
                          </span>
                        </div>
                        {currentMonthLeaveStats.isCustomPolicy ? (
                          <span className="policy-rule-pill">
                            Quota: {currentMonthLeaveStats.allowed} Days / {currentMonthLeaveStats.period === 'yearly' ? 'Year' : 'Month'}
                            {currentMonthLeaveStats.deductionRate > 0 && (
                              <> • Extra Day: LKR {currentMonthLeaveStats.deductionRate.toLocaleString()}</>
                            )}
                          </span>
                        ) : (
                          <span className="policy-rule-pill policy-default-pill">
                            Default Quota: {currentMonthLeaveStats.allowed} Days / Month
                            {currentMonthLeaveStats.deductionRate > 0 && (
                              <> • Extra Day: LKR {currentMonthLeaveStats.deductionRate.toLocaleString()}</>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="policy-preview-body">
                        <div className="quota-metrics-row quota-metrics-4cols">
                          <div className="quota-metric">
                            <span className="quota-lbl">Allowed Quota:</span>
                            <span className="quota-val">{currentMonthLeaveStats.allowed} Days</span>
                          </div>
                          <div className="quota-metric">
                            <span className="quota-lbl">Approved Leaves:</span>
                            <span className="quota-val">{currentMonthLeaveStats.usedDays} {currentMonthLeaveStats.usedDays === 1 ? 'day' : 'days'}</span>
                          </div>
                          <div className="quota-metric">
                            <span className="quota-lbl">Due Leaves:</span>
                            <span className={`quota-val ${currentMonthLeaveStats.dueLeaves > 0 ? 'text-success' : 'text-danger'}`}>
                              {currentMonthLeaveStats.dueLeaves} {currentMonthLeaveStats.dueLeaves === 1 ? 'day' : 'days'}
                            </span>
                          </div>
                          <div className="quota-metric">
                            <span className="quota-lbl">Due Salary:</span>
                            <span className="quota-val text-primary">
                              LKR {currentMonthLeaveStats.dueSalary.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {currentMonthLeaveStats.requestedDays > 0 && (
                          <div className="request-impact-row">
                            <span>
                              This Request: <strong>{currentMonthLeaveStats.requestedDays} {currentMonthLeaveStats.requestedDays === 1 ? 'day' : 'days'}</strong>
                            </span>
                            <span>•</span>
                            <span>
                              Projected Total: <strong>{currentMonthLeaveStats.totalProjected} / {currentMonthLeaveStats.allowed} days</strong>
                            </span>
                            <span>•</span>
                            <span>
                              Due Leaves After: <strong className={currentMonthLeaveStats.dueLeavesAfterRequest > 0 ? 'text-success' : 'text-danger'}>
                                {currentMonthLeaveStats.dueLeavesAfterRequest} {currentMonthLeaveStats.dueLeavesAfterRequest === 1 ? 'day' : 'days'}
                              </strong>
                            </span>
                          </div>
                        )}

                        {currentMonthLeaveStats.excessProjected > 0 && (
                          <div className="quota-warning-banner">
                            <AlertTriangle size={15} />
                            <span>
                              <strong>Exceeds Monthly Quota:</strong> This request will exceed the allowed limit by{' '}
                              <strong>{currentMonthLeaveStats.excessProjected} {currentMonthLeaveStats.excessProjected === 1 ? 'day' : 'days'}</strong>.{' '}
                              {currentMonthLeaveStats.projectedDeduction > 0 && (
                                <>
                                  An estimated <strong>LKR {currentMonthLeaveStats.projectedDeduction.toLocaleString()}</strong> will be deducted from {selectedEmployeeObj.name}'s monthly salary (Projected Due Salary: <strong>LKR {currentMonthLeaveStats.projectedDueSalary.toLocaleString()}</strong>).
                                </>
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Leave Type */}
                  <div className="leave-form-group">
                    <label htmlFor="leaveType">
                      Leave Type <span className="required-star">*</span>
                    </label>
                    <select
                      id="leaveType"
                      name="leaveType"
                      className="leave-input-control"
                      value={formData.leaveType}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="Annual">Annual Leave</option>
                      <option value="Sick">Sick Leave</option>
                      <option value="Casual">Casual Leave</option>
                      <option value="Unpaid">Unpaid Leave</option>
                    </select>
                  </div>

                  {/* Start Date & End Date Row */}
                  <div className="leave-form-row">
                    <div className="leave-form-group">
                      <label htmlFor="startDate">
                        Start Date <span className="required-star">*</span>
                      </label>
                      <input
                        type="date"
                        id="startDate"
                        name="startDate"
                        className="leave-input-control"
                        value={formData.startDate}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div className="leave-form-group">
                      <label htmlFor="endDate">
                        End Date <span className="required-star">*</span>
                      </label>
                      <input
                        type="date"
                        id="endDate"
                        name="endDate"
                        className="leave-input-control"
                        value={formData.endDate}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  {/* Day Count Callout */}
                  {formData.startDate && formData.endDate ? (
                    isDatesInvalid ? (
                      <div className="day-count-callout error">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>Error: End date cannot be earlier than start date.</span>
                      </div>
                    ) : (
                      <div className="day-count-callout valid">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 14 14" />
                        </svg>
                        <span>Total Requested Duration: {dayCount} {dayCount === 1 ? 'day' : 'days'}</span>
                      </div>
                    )
                  ) : (
                    <div className="day-count-callout prompt">
                      <span>Please select start and end dates to calculate leave days.</span>
                    </div>
                  )}

                  {/* Reason Textarea */}
                  <div className="leave-form-group">
                    <label htmlFor="reason">
                      Reason for Leave <span className="required-star">*</span>
                    </label>
                    <textarea
                      id="reason"
                      name="reason"
                      className="leave-textarea-control"
                      placeholder={
                        isAdmin
                          ? 'Specify the reason or administrative notes for granting this leave...'
                          : 'Please specify the reason for your leave request...'
                      }
                      value={formData.reason}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  {/* Modal Actions */}
                  <div className="leave-modal-actions">
                    <button
                      type="button"
                      className="btn-modal-cancel"
                      onClick={() => setShowModal(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-modal-submit"
                      disabled={submitting || isDatesInvalid || !formData.startDate || !formData.endDate || (isAdmin && !formData.employeeId)}
                    >
                      {submitting
                        ? (isAdmin ? 'Granting Leave...' : 'Submitting...')
                        : (isAdmin ? 'Grant Leave' : 'Submit Request')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 5. ROLE LEAVE POLICY & SALARY DEDUCTIONS MODAL                   */}
          {/* ================================================================= */}
          {showPolicyModal && (
            <div
              className="leave-modal-overlay policy-modal-overlay"
              onClick={() => {
                if (!savingPolicy) {
                  setShowPolicyModal(false);
                }
              }}
            >
              <div
                className="leave-policy-modal-card"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="policy-modal-title"
              >
                {/* Modal Header */}
                <div className="leave-modal-header policy-modal-header">
                  <div className="modal-title-group">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="policy-modal-header-icon">
                        <Sliders size={20} />
                      </span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <h2 id="policy-modal-title">Role Leave Policy &amp; Salary Deductions</h2>
                          <span className="policy-header-badge">
                            <ShieldCheck size={13} />
                            <span>Payroll Integrated</span>
                          </span>
                        </div>
                        <p className="modal-subtitle-text">
                          Configure allowed leave quotas per role and set automatic salary deductions when employees exceed their quota.
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="leave-modal-close-btn"
                    onClick={() => setShowPolicyModal(false)}
                    disabled={savingPolicy}
                    title="Close Modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Modal Body: Two-Column Dashboard Layout */}
                <div className="policy-modal-two-col-layout">
                  {/* Left Column: Form to Add / Edit Role Policy */}
                  <div className="policy-modal-form-col">
                    <form onSubmit={handleSavePolicy} className="policy-config-form">
                      <div className="policy-form-card">
                        <div className="policy-form-card-header">
                          <div className="policy-badge-icon">
                            <Sliders size={16} />
                          </div>
                          <div>
                            <h3 className="policy-card-title">
                              {editingPolicyId ? `Edit Policy: ${policyForm.role}` : 'Configure Policy by Role'}
                            </h3>
                            <span className="policy-card-sub">
                              {editingPolicyId ? 'Update allowed quota or deduction rate' : 'Select role and set leave allowance and deduction rate'}
                            </span>
                          </div>
                        </div>

                        {/* Quick Role Selection Chips */}
                        <div className="policy-roles-quick-select">
                          <label className="policy-input-label">
                            Select Employee Role <span className="required-star">*</span>
                          </label>
                          <div className="role-chips-wrap">
                            {employeeRoles
                              .filter((r) => r !== 'All')
                              .map((r) => {
                                const isSelected = (policyForm.role || '').toLowerCase() === r.toLowerCase();
                                const hasConfigured = policies.some(
                                  (p) => (p.role || '').toLowerCase() === r.toLowerCase()
                                );
                                return (
                                  <button
                                    key={r}
                                    type="button"
                                    className={`role-chip-btn ${isSelected ? 'selected' : ''} ${hasConfigured ? 'has-policy' : ''}`}
                                    onClick={() => handleSelectRolePreset(r)}
                                  >
                                    <span>{r}</span>
                                    {hasConfigured && (
                                      <span className="role-chip-dot" title="Policy already configured" />
                                    )}
                                  </button>
                                );
                              })}
                            <button
                              type="button"
                              className={`role-chip-btn ${policyForm.role === '__custom__' ? 'selected' : ''}`}
                              onClick={() => {
                                setPolicyForm((prev) => ({ ...prev, role: '__custom__' }));
                                setEditingPolicyId(null);
                              }}
                            >
                              <Plus size={13} />
                              <span>Custom Role</span>
                            </button>
                          </div>

                          {policyForm.role === '__custom__' && (
                            <div style={{ marginTop: '0.65rem' }}>
                              <input
                                type="text"
                                className="leave-input-control"
                                placeholder="Type role name (e.g. Lab Assistant, Coordinator, Librarian)..."
                                value={customRoleInput}
                                onChange={(e) => setCustomRoleInput(e.target.value)}
                                required
                              />
                            </div>
                          )}
                        </div>

                        {/* Allowed Leaves & Period Row */}
                        <div className="leave-form-row" style={{ marginTop: '0.85rem' }}>
                          <div className="leave-form-group">
                            <label htmlFor="policyAllowedLeaves" className="policy-input-label">
                              Allowed Leaves (Quota) <span className="required-star">*</span>
                            </label>
                            <div className="input-with-suffix">
                              <input
                                type="number"
                                id="policyAllowedLeaves"
                                min="0"
                                max="365"
                                step="0.5"
                                className="leave-input-control"
                                value={policyForm.allowedLeaves}
                                onChange={(e) => setPolicyForm((prev) => ({ ...prev, allowedLeaves: e.target.value }))}
                                placeholder="e.g. 2"
                                required
                              />
                              <span className="input-suffix">Days</span>
                            </div>
                            <span className="policy-help-hint">Free leave allowance before deductions apply.</span>
                          </div>

                          <div className="leave-form-group">
                            <label htmlFor="policyPeriod" className="policy-input-label">
                              Quota Cycle / Period <span className="required-star">*</span>
                            </label>
                            <select
                              id="policyPeriod"
                              className="leave-input-control"
                              value={policyForm.period}
                              onChange={(e) => setPolicyForm((prev) => ({ ...prev, period: e.target.value }))}
                            >
                              <option value="monthly">Monthly (Per Month - Default)</option>
                              <option value="yearly">Annual (Per Year)</option>
                            </select>
                            <span className="policy-help-hint">Leave counter resets on this period.</span>
                          </div>
                        </div>

                        {/* Salary Deduction Section */}
                        <div className="policy-deduction-box">
                          <div className="deduction-box-title-row">
                            <div className="deduction-box-title-wrap">
                              <span className="deduction-box-title">Excess Leave Salary Deduction</span>
                              <span className="deduction-box-tag">Salary Payroll Deduction</span>
                            </div>
                          </div>

                          <div className="leave-form-row">
                            <div className="leave-form-group">
                              <label className="policy-input-label">Deduction Method</label>
                              <select
                                className="leave-input-control"
                                value={policyForm.deductionType}
                                onChange={(e) => setPolicyForm((prev) => ({ ...prev, deductionType: e.target.value }))}
                              >
                                <option value="fixed">Fixed Amount per Extra Day (LKR)</option>
                                <option value="per_day_salary">Daily Salary Rate (Basic ÷ 30)</option>
                              </select>
                            </div>

                            <div className="leave-form-group">
                              <label htmlFor="policyDeductionRate" className="policy-input-label">
                                {policyForm.deductionType === 'fixed'
                                  ? 'Deduction Amount (Rs.)'
                                  : 'Calculated Rate'}
                                <span className="required-star">*</span>
                              </label>
                              {policyForm.deductionType === 'fixed' ? (
                                <div className="input-with-prefix">
                                  <span className="input-prefix">LKR</span>
                                  <input
                                    type="number"
                                    id="policyDeductionRate"
                                    min="0"
                                    step="50"
                                    className="leave-input-control"
                                    value={policyForm.deductionRate}
                                    onChange={(e) => setPolicyForm((prev) => ({ ...prev, deductionRate: e.target.value }))}
                                    placeholder="e.g. 1500"
                                    required
                                  />
                                </div>
                              ) : (
                                <div className="daily-rate-info-pill">
                                  <span>Basic Monthly Salary ÷ 30</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="deduction-box-hint-banner">
                            <span className="deduction-hint-dot">⚡</span>
                            <span>
                              {policyForm.deductionType === 'fixed'
                                ? `If employee exceeds quota, LKR ${Number(policyForm.deductionRate || 0).toLocaleString()} will be deducted per extra day.`
                                : 'Calculates 1/30th of basic employee salary for each excess day.'}
                            </span>
                          </div>
                        </div>

                        {/* Optional Notes */}
                        <div className="leave-form-group" style={{ marginTop: '0.85rem' }}>
                          <label htmlFor="policyDesc" className="policy-input-label">Policy Guidelines / Notes (Optional)</label>
                          <input
                            type="text"
                            id="policyDesc"
                            className="leave-input-control"
                            placeholder="e.g. Applicable to all permanent staff. Excess leaves deducted at monthly payroll."
                            value={policyForm.description}
                            onChange={(e) => setPolicyForm((prev) => ({ ...prev, description: e.target.value }))}
                          />
                        </div>

                        {/* Policy Action Buttons */}
                        <div className="policy-form-actions-row">
                          {editingPolicyId && (
                            <button
                              type="button"
                              className="btn-policy-reset"
                              onClick={handleCancelEditPolicy}
                            >
                              Cancel Edit
                            </button>
                          )}
                          <button
                            type="submit"
                            className="btn-policy-save"
                            disabled={savingPolicy || (!policyForm.role || (policyForm.role === '__custom__' && !customRoleInput.trim()))}
                          >
                            {savingPolicy
                              ? 'Saving Policy...'
                              : (editingPolicyId ? 'Update Role Policy' : 'Save Role Policy')}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>

                  {/* Right Column: Configured Policies List */}
                  <div className="policy-modal-list-col">
                    <div className="configured-policies-panel">
                      <div className="configured-policies-header">
                        <div className="configured-title-wrap">
                          <h4 className="configured-title">Active Role Policies</h4>
                          <span className="configured-counter-badge">{policies.length} Configured</span>
                        </div>
                        <p className="configured-subtitle">Defined leave quotas and automatic salary deductions.</p>
                      </div>

                      <div className="payroll-sync-info-box">
                        <Info size={14} />
                        <span>Quotas and deduction rules defined here automatically apply to monthly payroll &amp; print on payslips.</span>
                      </div>

                      {loadingPolicies ? (
                        <div className="policies-loading-box">
                          <span className="policies-spinner" />
                          <span>Loading role policies...</span>
                        </div>
                      ) : policies.length === 0 ? (
                        <div className="policies-empty-box">
                          <div className="policies-empty-icon">
                            <Sliders size={24} />
                          </div>
                          <h5>No Role Policies Configured Yet</h5>
                          <p>Select an employee role on the left, configure allowed leave quota and salary deduction, then click Save.</p>
                        </div>
                      ) : (
                        <div className="policies-scroll-list">
                          {policies.map((p) => {
                            const isCurrentlyEditing = editingPolicyId === p._id;
                            return (
                              <div key={p._id} className={`policy-item-card ${isCurrentlyEditing ? 'editing' : ''}`}>
                                <div className="policy-item-header">
                                  <div className="policy-item-role-badge">
                                    <span className="policy-role-name">{p.role}</span>
                                    {isCurrentlyEditing && (
                                      <span className="editing-tag">Editing</span>
                                    )}
                                  </div>
                                  <div className="policy-item-actions">
                                    <button
                                      type="button"
                                      className="btn-policy-action-edit"
                                      onClick={() => handleEditPolicy(p)}
                                      title={`Edit policy for ${p.role}`}
                                    >
                                      <Edit3 size={13} />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-policy-action-delete"
                                      onClick={() => handleDeletePolicy(p)}
                                      title={`Delete policy for ${p.role}`}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>

                                <div className="policy-item-stats-grid">
                                  <div className="policy-stat-chip">
                                    <div className="stat-chip-label">
                                      <Calendar size={12} />
                                      <span>Allowed Quota</span>
                                    </div>
                                    <span className="stat-chip-value">
                                      {p.allowedLeaves} {p.allowedLeaves === 1 ? 'Day' : 'Days'} / {p.period === 'yearly' ? 'Year' : 'Month'}
                                    </span>
                                  </div>
                                  <div className="policy-stat-chip deduction-chip">
                                    <div className="stat-chip-label">
                                      <DollarSign size={12} />
                                      <span>Salary Deduction</span>
                                    </div>
                                    <span className="stat-chip-value stat-deduction">
                                      {p.deductionType === 'per_day_salary'
                                        ? 'Basic ÷ 30 / day'
                                        : `LKR ${Number(p.deductionRate || 0).toLocaleString()} / day`}
                                    </span>
                                  </div>
                                </div>

                                {p.description && (
                                  <p className="policy-item-desc">"{p.description}"</p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveRequestsPage;
