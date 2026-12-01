import React, { useState, useEffect, useMemo, useRef } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { getImageUrl } from '../../utils/imageUtils';
import ManagePermissionsModal from '../../components/admin/ManagePermissionsModal';
import './EmployeePage.css';

const SRI_LANKAN_BANKS = [
  'Bank of Ceylon',
  "People's Bank",
  'Commercial Bank',
  'Sampath Bank',
  'HNB',
  'NDB',
  'DFCC'
];

const EmployeePage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'form'
  const [editingEmployee, setEditingEmployee] = useState(null);
  
  // Centered Edit Employee Modal States
  const [editModalEmployee, setEditModalEmployee] = useState(null);
  const [editModalData, setEditModalData] = useState({
    name: '',
    email: '',
    role: '',
    basicSalary: '',
    bankName: '',
    branchName: '',
    accountNumber: '',
    accountHolderName: '',
    password: ''
  });
  const [isAccountRevealed, setIsAccountRevealed] = useState(false);
  const [revealingAccount, setRevealingAccount] = useState(false);
  const [revealedAccountNumber, setRevealedAccountNumber] = useState('');
  const [editValidationErrors, setEditValidationErrors] = useState({});
  const [editModalError, setEditModalError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editModalPhoto, setEditModalPhoto] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef(null);
  const editModalRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    basicSalary: '',
    commissionPercentage: '60',
    bankName: '',
    branchName: '',
    accountNumber: '',
    accountHolderName: ''
  });
  const [newRole, setNewRole] = useState('');
  const [showNewRoleInput, setShowNewRoleInput] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [selectedEmployeeForPermission, setSelectedEmployeeForPermission] = useState(null);
  const [permissions, setPermissions] = useState({
    Dashboard: false,
    Employee: false,
    Students: false,
    Subjects: false,
    Payment: false,
    Class: false,
    Expenses: false,
    Salary: false,
    'Extra Income': false,
    Finance: false,
    Marks: false,
    Exam: false,
    Attendance: false
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const token = localStorage.getItem('adminToken');

  // Fetch employees and roles
  useEffect(() => {
    fetchEmployees();
    fetchRoles();
  }, []);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.custom-select-wrapper')) {
        setShowRoleDropdown(false);
      }
    };

    if (showRoleDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showRoleDropdown]);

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
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/roles`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log('Fetched roles data:', data);
      if (data.success) {
        console.log('Setting roles to:', data.data);
        setRoles(data.data);
        return data.data; // Return the roles array
      }
      return [];
    } catch (err) {
      console.error('Error fetching roles:', err);
      return [];
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleAddNewRole = async () => {
    if (!newRole.trim()) return;

    const roleToAdd = newRole.trim();

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/roles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: roleToAdd })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        console.log('Role created successfully:', data);
        
        // Set the role immediately with the name we just created
        setFormData(prev => ({ ...prev, role: roleToAdd }));
        
        // Refresh the roles list to get the updated list with the new role
        await fetchRoles();
        
        setNewRole('');
        setShowNewRoleInput(false);
        setShowRoleDropdown(false);
        setError('');
      } else {
        setError(data.message || 'Failed to create role');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
  };

  const handleDeleteRole = async (roleId, roleName) => {
    const confirmed = await showConfirm({
      title: 'Delete Role?',
      message: `Are you sure you want to delete the role "${roleName}"?`,
      confirmText: 'Delete Role',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/roles/${roleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchRoles();
        if (formData.role === roleName) {
          setFormData({ ...formData, role: '' });
        }
        setShowRoleDropdown(false);
        showSuccess('Role Deleted', `The role "${roleName}" has been removed.`);
      } else {
        showError('Delete Failed', data.message || 'Failed to delete role');
      }
    } catch (err) {
      console.error('Error deleting role:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const isTeacher = formData.role?.trim().toLowerCase() === 'teacher';
    if (!isTeacher && (formData.basicSalary === '' || formData.basicSalary === null || formData.basicSalary === undefined)) {
      const roleName = formData.role ? `for role "${formData.role}"` : 'for this role';
      setError(`Basic salary is required ${roleName}.`);
      showError('Validation Error', `Basic salary is required ${roleName}.`);
      return;
    }

    setLoading(true);

    try {
      const isEditing = !!editingEmployee;
      const url = isEditing
        ? `${API_CONFIG.API_URL}/admin/employees/${editingEmployee._id}`
        : `${API_CONFIG.API_URL}/admin/employees`;
      const method = isEditing ? 'PUT' : 'POST';

      const payload = { ...formData };
      // When editing, if password is left blank, omit it from the payload
      if (isEditing && !payload.password) {
        delete payload.password;
      }
      payload.basicSalary = payload.basicSalary !== '' && payload.basicSalary !== null && payload.basicSalary !== undefined
        ? Number(payload.basicSalary)
        : 0;
      payload.commissionPercentage = payload.commissionPercentage !== '' && payload.commissionPercentage !== null && payload.commissionPercentage !== undefined
        ? Number(payload.commissionPercentage)
        : 60;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchEmployees();
        showSuccess(
          isEditing ? 'Employee Updated' : 'Employee Registered',
          isEditing ? 'Employee details updated successfully.' : 'New employee registered successfully.'
        );
        handleCancelEdit();
      } else {
        const errorMsg = data.message || (isEditing ? 'Failed to update employee' : 'Failed to add employee');
        setError(errorMsg);
        showError(isEditing ? 'Update Failed' : 'Registration Failed', errorMsg);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormData({
      name: employee.name || '',
      email: employee.email || '',
      password: '',
      role: employee.role || '',
      basicSalary: employee.basicSalary || '',
      commissionPercentage: employee.commissionPercentage !== undefined ? String(employee.commissionPercentage) : '60',
      bankName: employee.bankName || '',
      branchName: employee.branchName || '',
      accountNumber: employee.accountNumber || '',
      accountHolderName: employee.accountHolderName || ''
    });
    setError('');
    setActiveTab('form');
  };

  const handleCancelEdit = () => {
    setEditingEmployee(null);
    setFormData({ 
      name: '', 
      email: '', 
      password: '', 
      role: '', 
      basicSalary: '',
      commissionPercentage: '60',
      bankName: '',
      branchName: '',
      accountNumber: '',
      accountHolderName: ''
    });
    setShowRoleDropdown(false);
    setShowNewRoleInput(false);
    setError('');
    setActiveTab('directory');
  };

  // Bank fields presence check for validation
  const hasAnyBankField = useMemo(() => {
    const currentAcc = isAccountRevealed ? revealedAccountNumber : editModalData.accountNumber;
    return Boolean(
      (editModalData.bankName && editModalData.bankName.trim() !== '') ||
      (editModalData.branchName && editModalData.branchName.trim() !== '') ||
      (currentAcc && currentAcc.trim() !== '') ||
      (editModalData.accountHolderName && editModalData.accountHolderName.trim() !== '')
    );
  }, [editModalData, isAccountRevealed, revealedAccountNumber]);

  // Open Centered Edit Modal
  const handleOpenEditModal = (employee) => {
    setEditModalEmployee(employee);
    setEditModalPhoto(employee.profileImage || '');
    setEditModalData({
      name: employee.name || '',
      email: employee.email || '',
      role: employee.role || 'Staff',
      basicSalary: employee.basicSalary !== undefined ? employee.basicSalary : '',
      commissionPercentage: employee.commissionPercentage !== undefined ? employee.commissionPercentage : '60',
      bankName: employee.bankName || '',
      branchName: employee.branchName || '',
      accountNumber: employee.accountNumber || '',
      accountHolderName: employee.accountHolderName || '',
      password: ''
    });
    setIsAccountRevealed(false);
    setRevealedAccountNumber('');
    setRevealingAccount(false);
    setShowEditPassword(false);
    setEditValidationErrors({});
    setEditModalError('');
  };

  // Close Centered Edit Modal
  const handleCloseEditModal = () => {
    setEditModalEmployee(null);
    setIsAccountRevealed(false);
    setRevealedAccountNumber('');
    setRevealingAccount(false);
    setEditValidationErrors({});
    setEditModalError('');
  };

  // Handle Input Changes in Modal
  const handleEditModalChange = (e) => {
    const { name, value } = e.target;
    setEditModalData((prev) => ({
      ...prev,
      [name]: value
    }));
    if (editValidationErrors[name]) {
      setEditValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Handle Account Number change
  const handleAccountNumberChange = (e) => {
    const val = e.target.value;
    if (isAccountRevealed) {
      setRevealedAccountNumber(val);
    } else {
      setEditModalData((prev) => ({
        ...prev,
        accountNumber: val
      }));
    }
    if (editValidationErrors.accountNumber) {
      setEditValidationErrors((prev) => {
        const next = { ...prev };
        delete next.accountNumber;
        return next;
      });
    }
  };

  // Handle Employee Photo Upload in Edit Modal
  const handleEditModalPhotoChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !editModalEmployee?._id) return;

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('profileImage', file);

      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${editModalEmployee._id}/image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (response.ok && data.success) {
        const newPhoto = data.data.profileImage;
        setEditModalPhoto(newPhoto);
        
        // Update local employees list so directory row reflects immediately
        setEmployees((prev) => prev.map((emp) => (emp._id === editModalEmployee._id ? { ...emp, profileImage: newPhoto } : emp)));
        
        // If the edited employee has the same email as the logged-in user, broadcast live to Topbar and Sidebar
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (storedUser.email && (storedUser.email.toLowerCase() === editModalEmployee.email?.toLowerCase())) {
          const merged = { ...storedUser, profileImage: newPhoto };
          localStorage.setItem('user', JSON.stringify(merged));
          window.dispatchEvent(new Event('profile-updated'));
        }
        
        toastSuccess('Profile picture updated successfully');
      } else {
        showError('Upload Failed', data.message || 'Could not update profile photo');
      }
    } catch (err) {
      console.error('Photo upload error:', err);
      showError('Upload Error', 'Could not upload profile picture');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Toggle reveal account with fresh server authorization check
  const handleToggleRevealAccount = async () => {
    if (isAccountRevealed) {
      setIsAccountRevealed(false);
      return;
    }

    if (!editModalEmployee?._id) return;

    setRevealingAccount(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${editModalEmployee._id}/reveal-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setRevealedAccountNumber(data.accountNumber || '');
        setIsAccountRevealed(true);
        toastSuccess('Account number authorized and revealed');
      } else {
        showError('Authorization Failed', data.message || 'Failed to authenticate request to reveal bank account');
      }
    } catch (err) {
      console.error('Error revealing account number:', err);
      showError('Network Error', 'Could not verify authorization with the server');
    } finally {
      setRevealingAccount(false);
    }
  };

  // Save changes from Edit Modal
  const handleSaveEditModal = async (e) => {
    e.preventDefault();
    if (!editModalEmployee?._id) return;

    const errors = {};
    if (!editModalData.name.trim()) {
      errors.name = 'Full name is required';
    }
    if (!editModalData.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^\S+@\S+\.\S+$/.test(editModalData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    const isEditTeacher = editModalData.role?.trim().toLowerCase() === 'teacher';
    if (!isEditTeacher && (editModalData.basicSalary === '' || editModalData.basicSalary === null || editModalData.basicSalary === undefined)) {
      errors.basicSalary = 'Basic salary is required for this role';
    }

    if (hasAnyBankField) {
      if (!editModalData.bankName?.trim()) {
        errors.bankName = 'Bank name is required';
      }
      const accVal = isAccountRevealed ? revealedAccountNumber : editModalData.accountNumber;
      if (!accVal?.trim()) {
        errors.accountNumber = 'Account number is required';
      }
    }

    if (Object.keys(errors).length > 0) {
      setEditValidationErrors(errors);
      return;
    }

    setSavingEdit(true);
    setEditValidationErrors({});
    setEditModalError('');

    try {
      const finalAccountNumber = isAccountRevealed 
        ? revealedAccountNumber.trim() 
        : editModalData.accountNumber.trim();

      const payload = {
        name: editModalData.name.trim(),
        email: editModalData.email.trim(),
        role: editModalData.role,
        basicSalary: Number(editModalData.basicSalary) || 0,
        commissionPercentage: Number(editModalData.commissionPercentage) || 60,
        bankName: editModalData.bankName.trim(),
        branchName: editModalData.branchName.trim(),
        accountNumber: finalAccountNumber,
        accountHolderName: editModalData.accountHolderName.trim()
      };
      // Only include password if admin typed a new one
      if (editModalData.password && editModalData.password.trim()) {
        payload.password = editModalData.password.trim();
      }

      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${editModalEmployee._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccess('Employee Updated', 'Employee details and bank account updated successfully.');
        // If edited employee matches the logged-in user, broadcast updates
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (storedUser.email && (storedUser.email.toLowerCase() === editModalEmployee.email?.toLowerCase() || storedUser.email.toLowerCase() === payload.email.toLowerCase())) {
          const merged = { ...storedUser, name: payload.name, email: payload.email, role: payload.role };
          if (data.data?.profileImage) merged.profileImage = data.data.profileImage;
          localStorage.setItem('user', JSON.stringify(merged));
          window.dispatchEvent(new Event('profile-updated'));
        }
        await fetchEmployees();
        handleCloseEditModal();
      } else {
        const msg = data.message || 'Failed to update employee';
        setEditModalError(msg);
        showError('Update Failed', msg);
      }
    } catch (err) {
      console.error('Update error:', err);
      setEditModalError('Network error. Please try again.');
      showError('Network Error', 'Failed to communicate with server');
    } finally {
      setSavingEdit(false);
    }
  };

  // Accessibility: Focus trap & Escape key listener for modal
  useEffect(() => {
    if (!editModalEmployee) return;

    const handleGlobalKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseEditModal();
        return;
      }

      if (e.key === 'Tab' && editModalRef.current) {
        const focusables = editModalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);

    const timer = setTimeout(() => {
      const firstInput = editModalRef.current?.querySelector('input, select');
      firstInput?.focus();
    }, 60);

    return () => {
      document.removeEventListener('keydown', handleGlobalKeyDown);
      clearTimeout(timer);
    };
  }, [editModalEmployee]);

  const handleEditModalOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      handleCloseEditModal();
    }
  };

  const handlePermission = (employee) => {
    setSelectedEmployeeForPermission(employee);
    setShowPermissionModal(true);
    // Reset permissions or load existing permissions for this employee
    setPermissions({
      Dashboard: employee.permissions?.Dashboard || false,
      Employee: employee.permissions?.Employee || false,
      Students: employee.permissions?.Students || false,
      Subjects: employee.permissions?.Subjects || false,
      Payment: employee.permissions?.Payment || false,
      Class: employee.permissions?.Class || false,
      Expenses: employee.permissions?.Expenses || false,
      Salary: employee.permissions?.Salary || false,
      'Extra Income': employee.permissions?.['Extra Income'] || false,
      Finance: employee.permissions?.Finance || employee.permissions?.Income || false, // Support both for backward compatibility
      Marks: employee.permissions?.Marks || false,
      Exam: employee.permissions?.Exam || false,
      Attendance: employee.permissions?.Attendance || false
    });
  };

  const handlePermissionChange = (section) => {
    setPermissions(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleSavePermissions = async (updatedPermissions) => {
    if (!selectedEmployeeForPermission) return;
    
    const permsToSave = updatedPermissions || permissions;
    setLoading(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${selectedEmployeeForPermission._id}/permissions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ permissions: permsToSave })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccess('Permissions Saved', 'Employee permissions have been saved successfully.');
        await fetchEmployees(); // Refresh employee list
        setShowPermissionModal(false);
      } else {
        showError('Save Failed', data.message || 'Failed to save permissions');
      }
    } catch (err) {
      console.error('Error saving permissions:', err);
      showError('Network Error', 'Failed to save permissions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPermission = () => {
    setShowPermissionModal(false);
    setSelectedEmployeeForPermission(null);
    setPermissions({
      Dashboard: false,
      Employee: false,
      Students: false,
      Subjects: false,
      Payment: false,
      Class: false,
      Expenses: false,
      Salary: false,
      'Extra Income': false,
      Finance: false,
      Marks: false,
      Exam: false,
      Attendance: false
    });
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Employee?',
      message: 'Are you sure you want to delete this employee? This action cannot be undone.',
      confirmText: 'Delete Employee',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchEmployees();
        showSuccess('Employee Deleted', 'Employee record removed successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete employee');
      }
    } catch (err) {
      console.error('Error deleting employee:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const filteredEmployees = useMemo(() => {
    let result = employees;

    // Filter by role
    if (roleFilter !== 'All') {
      result = result.filter(
        (emp) => emp.role && emp.role.toLowerCase() === roleFilter.toLowerCase()
      );
    }

    // Filter by search term
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      result = result.filter((employee) =>
        [employee.name, employee.email, employee.role]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term))
      );
    }

    return result;
  }, [employees, searchTerm, roleFilter]);

  // Summary Metrics calculations
  const totalEmployeesCount = employees.length;
  const teachersCount = useMemo(() => {
    return employees.filter(
      (emp) => emp.role && emp.role.toLowerCase() === 'teacher'
    ).length;
  }, [employees]);

  const monthlyPayroll = useMemo(() => {
    return employees.reduce((sum, emp) => sum + (Number(emp.basicSalary) || 0), 0);
  }, [employees]);

  // Distinct roles for filter dropdown
  const availableRoleNames = useMemo(() => {
    const roleSet = new Set(roles.map((r) => r.name).filter(Boolean));
    employees.forEach((emp) => {
      if (emp.role) roleSet.add(emp.role);
    });
    return Array.from(roleSet);
  }, [roles, employees]);

  // Pagination
  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage) || 1;
  const paginatedEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredEmployees.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredEmployees, currentPage, itemsPerPage]);

  const getInitials = (name) => {
    if (!name) return 'EM';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const isTeacherRole = Boolean(formData.role && formData.role.trim().toLowerCase().includes('teacher'));
  const isEditModalTeacher = Boolean(editModalData.role && editModalData.role.trim().toLowerCase().includes('teacher'));

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredEmployees.length) {
      showWarning('No Employees', 'No employees available to generate a report.');
      return;
    }

    const headers = ['Name', 'Email', 'Role', 'Basic Salary (LKR)', 'Status'];
    const rows = filteredEmployees.map((employee) => [
      employee.name || '',
      employee.email || '',
      employee.role || '',
      (employee.basicSalary !== undefined && employee.basicSalary !== null
        ? Number(employee.basicSalary)
        : 0
      ).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      (employee.status || 'active').toUpperCase()
    ]);

    const activeCount = filteredEmployees.filter(e => (e.status || 'active').toLowerCase() === 'active').length;
    const totalPayroll = filteredEmployees.reduce((sum, e) => sum + Number(e.basicSalary || 0), 0);

    const reportConfig = {
      title: 'Staff & Employee Directory Report',
      subtitle: 'Educo Institute of Higher Education • Human Resources & Payroll Registry',
      filename: `employees-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Total Employees', value: filteredEmployees.length },
        { label: 'Active Staff', value: activeCount, color: 'green' },
        { label: 'Total Base Payroll', value: `LKR ${totalPayroll.toLocaleString('en-US', { minimumFractionDigits: 2 })}` }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Employees Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Employees PDF report downloaded successfully');
    }
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  return (
    <div className="employee-page">
      <Sidebar />
      <div className="employee-main-content">
        <Topbar userName="Educo Admin" />
        
        <div className="employee-content">
          {/* ==========================================================================
              1. PAGE HEADER: Breadcrumb, Title, Subtitle & Action Buttons
              ========================================================================== */}
          <div className="employee-page-header">
            <div className="employee-header-left">
              <h1 className="employee-page-title">
                {activeTab === 'directory' 
                  ? 'Employees Directory' 
                  : (editingEmployee ? `Edit Employee — ${editingEmployee.name}` : 'Employee Registration')
                }
              </h1>
              <p className="employee-page-subtitle">
                {activeTab === 'directory'
                  ? 'Manage academic staff, teachers, administrators, and payroll allocations.'
                  : 'Enter employee credentials, role assignment, basic salary, and bank settlement details.'
                }
              </p>
            </div>
            
            <div className="employee-header-right">
              {activeTab === 'directory' ? (
                <>
                  <ReportDropdown
                    onDownloadPdf={() => handleGenerateReport('pdf')}
                    onDownloadExcel={() => handleGenerateReport('excel')}
                    disabled={filteredEmployees.length === 0}
                    className="report-btn-outlined"
                  />
                  <button 
                    type="button"
                    className="add-employee-btn-gradient" 
                    onClick={() => {
                      setEditingEmployee(null);
                      setFormData({
                        name: '',
                        email: '',
                        password: '',
                        role: '',
                        basicSalary: '',
                        commissionPercentage: '60',
                        bankName: '',
                        branchName: '',
                        accountNumber: '',
                        accountHolderName: ''
                      });
                      setActiveTab('form');
                    }}
                  >
                    <span className="btn-icon">+</span>
                    <span>Register Employee</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="report-btn-outlined back-to-dir-btn"
                  onClick={handleCancelEdit}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                  <span>Back to Directory</span>
                </button>
              )}
            </div>
          </div>

          {/* ==========================================================================
              TAB NAVIGATION BAR (ERP / Workflows Multi-Tab Style)
              ========================================================================== */}
          <div className="employee-tab-navigation">
            <div className="employee-tab-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'directory'}
                className={`employee-tab-btn ${activeTab === 'directory' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('directory');
                  setEditingEmployee(null);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Employees Directory</span>
                <span className="tab-pill-badge">{totalEmployeesCount}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'form'}
                className={`employee-tab-btn ${activeTab === 'form' ? 'active' : ''}`}
                onClick={() => {
                  if (activeTab !== 'form') {
                    setEditingEmployee(null);
                    setFormData({
                      name: '',
                      email: '',
                      password: '',
                      role: '',
                      basicSalary: '',
                      commissionPercentage: '60',
                      bankName: '',
                      branchName: '',
                      accountNumber: '',
                      accountHolderName: ''
                    });
                    setActiveTab('form');
                  }
                }}
              >
                {editingEmployee ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                )}
                <span>
                  {editingEmployee ? `Edit Employee: ${editingEmployee.name}` : 'Register Employee Form'}
                </span>
                {editingEmployee && (
                  <span
                    className="tab-close-chip"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCancelEdit();
                    }}
                    title="Close edit tab"
                  >
                    ✕
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* ==========================================================================
              2. SUMMARY CARDS ROW: Total Employees, Teachers count, Monthly Payroll
              ========================================================================== */}
          {activeTab === 'directory' && (
            <div className="employee-summary-cards">
              {/* Card 1: Total Employees */}
              <div className="summary-metric-card">
                <div className="summary-icon-badge sky">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div className="summary-metric-info">
                  <span className="summary-metric-label">Total Employees</span>
                  <span className="summary-metric-value">{totalEmployeesCount}</span>
                </div>
              </div>

              {/* Card 2: Teachers Count */}
              <div className="summary-metric-card">
                <div className="summary-icon-badge green">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                </div>
                <div className="summary-metric-info">
                  <span className="summary-metric-label">Teachers Count</span>
                  <span className="summary-metric-value">{teachersCount}</span>
                </div>
              </div>

              {/* Card 3: Monthly Payroll */}
              <div className="summary-metric-card">
                <div className="summary-icon-badge lavender">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                    <line x1="6" y1="15" x2="10" y2="15" />
                  </svg>
                </div>
                <div className="summary-metric-info">
                  <span className="summary-metric-label">Monthly Payroll</span>
                  <span className="summary-metric-value">
                    <span className="currency-prefix">LKR </span>
                    {monthlyPayroll.toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================================================
              EMPLOYEE REGISTRATION / EDIT FORM (Separate Tab View)
              ========================================================================== */}
          {activeTab === 'form' && (
            <div className="employee-form-container">
              <div className="form-workspace-header">
                <h2>{editingEmployee ? `Edit Employee: ${editingEmployee.name}` : 'Register New Employee'}</h2>
                <p className="employee-form-subheading">
                  {editingEmployee
                    ? 'Update employee profile credentials, role assignment, base salary, and bank settlement details.'
                    : 'Fill in employee credentials, assign a role, set base salary, and bank settlement details for automated payroll.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="employee-form">
                {error && <div className="error-message">{error}</div>}
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter employee full name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter email address"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="password">
                      {editingEmployee ? 'Password (leave blank to keep current)' : 'Password'}
                    </label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={editingEmployee ? 'Leave blank to keep existing password' : 'Enter password (min 6 characters)'}
                      required={!editingEmployee}
                      minLength="6"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="basicSalary">
                      Basic Salary (LKR)
                      {isTeacherRole && (
                        <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>
                          (Optional for Teachers)
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      id="basicSalary"
                      name="basicSalary"
                      value={formData.basicSalary}
                      onChange={handleInputChange}
                      placeholder={isTeacherRole ? "Enter basic salary (optional)" : "Enter basic salary"}
                      required={!isTeacherRole}
                      min="0"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="role">Role</label>
                    <div className="role-input-group">
                      <div className="custom-select-wrapper">
                        <input
                          type="text"
                          id="role"
                          name="role"
                          value={formData.role}
                          placeholder="Select a role"
                          readOnly
                          onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                          className="role-selector-input"
                          required
                        />
                        {showRoleDropdown && (
                          <div className="custom-dropdown">
                            {roles.length === 0 ? (
                              <div className="dropdown-item no-options">No roles available</div>
                            ) : (
                              roles.map((role) => (
                                <div
                                  key={role.id}
                                  className="dropdown-item"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFormData({ ...formData, role: role.name });
                                    setShowRoleDropdown(false);
                                  }}
                                >
                                  <span>{role.name}</span>
                                  <button
                                    type="button"
                                    className="role-delete-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteRole(role.id, role.name);
                                      if (formData.role === role.name) {
                                        setFormData({ ...formData, role: '' });
                                      }
                                    }}
                                    title="Delete role"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="add-role-btn"
                        onClick={() => setShowNewRoleInput(!showNewRoleInput)}
                      >
                        + New Role
                      </button>
                    </div>

                    {showNewRoleInput && (
                      <div className="new-role-input">
                        <input
                          type="text"
                          placeholder="Enter new role"
                          value={newRole}
                          onChange={(e) => setNewRole(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={handleAddNewRole}
                          className="save-role-btn"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  {isTeacherRole && (
                    <div className="form-group">
                      <label htmlFor="commissionPercentage">
                        Teacher Share from Student Payments (%)
                        <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>
                          (Applied to student fee collections)
                        </span>
                      </label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          type="number"
                          id="commissionPercentage"
                          name="commissionPercentage"
                          value={formData.commissionPercentage}
                          onChange={handleInputChange}
                          placeholder="60"
                          min="0"
                          max="100"
                          step="0.5"
                          style={{ paddingRight: '36px' }}
                        />
                        <span style={{ position: 'absolute', right: '14px', color: '#64748b', fontWeight: 600, pointerEvents: 'none' }}>%</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
                        Percentage of student class fee income credited to this teacher's monthly salary / commission.
                      </span>
                    </div>
                  )}
                </div>

                {/* Bank & Settlement Details Section */}
                <div className="form-section-header">
                  <div className="form-section-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                    <span>Bank & Settlement Details</span>
                  </div>
                  <span className="form-section-badge">Optional • Payroll</span>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="bankName">Bank Name</label>
                    <input
                      type="text"
                      id="bankName"
                      name="bankName"
                      list="sl-bank-list"
                      value={formData.bankName}
                      onChange={handleInputChange}
                      placeholder="Select or enter bank name"
                      autoComplete="off"
                    />
                    <datalist id="sl-bank-list">
                      {SRI_LANKAN_BANKS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>

                  <div className="form-group">
                    <label htmlFor="branchName">Branch Name / City</label>
                    <input
                      type="text"
                      id="branchName"
                      name="branchName"
                      value={formData.branchName}
                      onChange={handleInputChange}
                      placeholder="Enter branch (e.g. Colombo Fort, Kandy)"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="accountNumber">Account Number</label>
                    <input
                      type="text"
                      id="accountNumber"
                      name="accountNumber"
                      value={formData.accountNumber}
                      onChange={handleInputChange}
                      placeholder="Enter employee bank account number"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="accountHolderName">Account Holder Name</label>
                    <input
                      type="text"
                      id="accountHolderName"
                      name="accountHolderName"
                      value={formData.accountHolderName}
                      onChange={handleInputChange}
                      placeholder="Name as registered with the bank"
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="cancel-btn" onClick={handleCancelEdit}>
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? (editingEmployee ? 'Updating...' : 'Adding...') : (editingEmployee ? 'Update Employee' : 'Add Employee')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Centered Edit Employee Modal */}
          {editModalEmployee && (
            <div
              className="edit-modal-overlay"
              onClick={handleEditModalOverlayClick}
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-modal-title"
            >
              <div className="edit-employee-modal" ref={editModalRef}>
                {/* Modal Header */}
                <div className="edit-modal-header">
                  <div>
                    <h2 id="edit-modal-title" className="edit-modal-title">Edit Employee</h2>
                    <p className="edit-modal-subtitle">
                      Update profile, salary details, and bank settlement account.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="edit-modal-close-btn"
                    onClick={handleCloseEditModal}
                    aria-label="Close modal"
                  >
                    &times;
                  </button>
                </div>

                {/* Modal Error Banner */}
                {editModalError && (
                  <div className="edit-modal-error-alert" role="alert">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{editModalError}</span>
                  </div>
                )}

                {/* Modal Form */}
                <form onSubmit={handleSaveEditModal} noValidate className="edit-modal-form">
                  {/* Employee Avatar Preview & Upload Header */}
                  <div className="modal-avatar-upload-section">
                    <div className="modal-avatar-preview-wrap">
                      {editModalPhoto ? (
                        <img
                          src={getImageUrl(editModalPhoto)}
                          alt={editModalData.name || 'Employee'}
                          className="modal-avatar-preview-img"
                        />
                      ) : (
                        <div className="modal-avatar-preview-initials">
                          {getInitials(editModalData.name || 'Employee')}
                        </div>
                      )}
                    </div>
                    <div className="modal-avatar-action-info">
                      <span className="modal-avatar-title">Profile Photo</span>
                      <span className="modal-avatar-subtitle">Update employee avatar shown across directory, salary, and classes</span>
                      <input
                        type="file"
                        ref={photoInputRef}
                        onChange={handleEditModalPhotoChange}
                        accept="image/*"
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        className="modal-change-photo-btn"
                        onClick={() => photoInputRef.current && photoInputRef.current.click()}
                        disabled={uploadingPhoto}
                      >
                        {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                      </button>
                    </div>
                  </div>

                  {/* Basic Details Section */}
                  <div className="modal-form-grid">
                    <div className="modal-field-group">
                      <label htmlFor="modal-emp-name" className="modal-field-label">
                        Full Name <span className="field-required-asterisk">*</span>
                      </label>
                      <input
                        id="modal-emp-name"
                        name="name"
                        type="text"
                        className={`modal-text-input ${editValidationErrors.name ? 'has-error' : ''}`}
                        value={editModalData.name}
                        onChange={handleEditModalChange}
                        placeholder="e.g. Priyantha Jayawardena"
                        required
                      />
                      {editValidationErrors.name && (
                        <span className="field-error-message">{editValidationErrors.name}</span>
                      )}
                    </div>

                    <div className="modal-field-group">
                      <label htmlFor="modal-emp-email" className="modal-field-label">
                        Email Address <span className="field-required-asterisk">*</span>
                      </label>
                      <input
                        id="modal-emp-email"
                        name="email"
                        type="email"
                        className={`modal-text-input ${editValidationErrors.email ? 'has-error' : ''}`}
                        value={editModalData.email}
                        onChange={handleEditModalChange}
                        placeholder="e.g. employee@educo.lk"
                        required
                      />
                      {editValidationErrors.email && (
                        <span className="field-error-message">{editValidationErrors.email}</span>
                      )}
                    </div>

                    <div className="modal-field-group">
                      <label htmlFor="modal-emp-role" className="modal-field-label">
                        Role <span className="field-required-asterisk">*</span>
                      </label>
                      <select
                        id="modal-emp-role"
                        name="role"
                        className="modal-select-input"
                        value={editModalData.role}
                        onChange={handleEditModalChange}
                        required
                      >
                        {roles.length === 0 ? (
                          <option value="Staff">Staff</option>
                        ) : (
                          roles.map((r) => (
                            <option key={r.id || r._id || r.name} value={r.name}>
                              {r.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="modal-field-group">
                      <label htmlFor="modal-emp-salary" className="modal-field-label">
                        Basic Salary (LKR) {!isEditModalTeacher && <span className="field-required-asterisk">*</span>}
                        {isEditModalTeacher && (
                          <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>
                            (Optional)
                          </span>
                        )}
                      </label>
                      <input
                        id="modal-emp-salary"
                        name="basicSalary"
                        type="number"
                        min="0"
                        step="any"
                        className={`modal-text-input ${editValidationErrors.basicSalary ? 'has-error' : ''}`}
                        value={editModalData.basicSalary}
                        onChange={handleEditModalChange}
                        placeholder={isEditModalTeacher ? "e.g. 75000 (optional)" : "e.g. 75000"}
                        required={!isEditModalTeacher}
                      />
                      {editValidationErrors.basicSalary && (
                        <span className="field-error-message">{editValidationErrors.basicSalary}</span>
                      )}
                    </div>

                    {isEditModalTeacher && (
                      <div className="modal-field-group">
                        <label htmlFor="modal-emp-commission" className="modal-field-label">
                          Student Payment Share (%)
                          <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>
                            (Teacher fee share)
                          </span>
                        </label>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                          <input
                            id="modal-emp-commission"
                            name="commissionPercentage"
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            className="modal-text-input"
                            value={editModalData.commissionPercentage !== undefined ? editModalData.commissionPercentage : '60'}
                            onChange={handleEditModalChange}
                            placeholder="60"
                            style={{ paddingRight: '36px' }}
                          />
                          <span style={{ position: 'absolute', right: '14px', color: '#64748b', fontWeight: 600, pointerEvents: 'none' }}>%</span>
                        </div>
                        <span style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '3px', display: 'block' }}>
                          Percentage of student monthly fee collections credited towards teacher salary.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Separated Bank Details Section */}
                  <div className="modal-bank-section">
                    <div className="modal-bank-section-header">
                      <span className="modal-bank-section-title">BANK DETAILS</span>
                      <span className="modal-bank-section-hint">Optional • Used for automated payroll disbursements</span>
                    </div>

                    <div className="modal-form-grid">
                      {/* Bank Name Dropdown */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-bank-name" className="modal-field-label">
                          Bank Name {hasAnyBankField && <span className="field-required-asterisk">*</span>}
                        </label>
                        <select
                          id="modal-bank-name"
                          name="bankName"
                          className={`modal-select-input ${editValidationErrors.bankName ? 'has-error' : ''}`}
                          value={editModalData.bankName}
                          onChange={handleEditModalChange}
                        >
                          <option value="">Select a Sri Lankan Bank...</option>
                          {SRI_LANKAN_BANKS.map((bank) => (
                            <option key={bank} value={bank}>
                              {bank}
                            </option>
                          ))}
                        </select>
                        {editValidationErrors.bankName && (
                          <span className="field-error-message">{editValidationErrors.bankName}</span>
                        )}
                      </div>

                      {/* Branch Name Input */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-branch-name" className="modal-field-label">
                          Branch
                        </label>
                        <input
                          id="modal-branch-name"
                          name="branchName"
                          type="text"
                          className="modal-text-input"
                          value={editModalData.branchName}
                          onChange={handleEditModalChange}
                          placeholder="e.g. Colombo Fort Branch"
                        />
                      </div>

                      {/* Account Number with Show/Hide server authorization toggle */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-account-number" className="modal-field-label">
                          Account Number {hasAnyBankField && <span className="field-required-asterisk">*</span>}
                        </label>
                        <div className="account-number-input-group">
                          <input
                            id="modal-account-number"
                            name="accountNumber"
                            type="text"
                            className={`modal-text-input account-input-field ${editValidationErrors.accountNumber ? 'has-error' : ''}`}
                            value={isAccountRevealed ? revealedAccountNumber : editModalData.accountNumber}
                            onChange={handleAccountNumberChange}
                            placeholder="e.g. 00891002345"
                            autoComplete="off"
                            spellCheck="false"
                          />
                          {Boolean(editModalData.accountNumber || revealedAccountNumber) && (
                            <button
                              type="button"
                              className="btn-reveal-toggle"
                              onClick={handleToggleRevealAccount}
                              disabled={revealingAccount}
                              title={isAccountRevealed ? 'Mask account number' : 'Authorize & reveal full account number'}
                              aria-label={isAccountRevealed ? 'Hide account number' : 'Show account number'}
                            >
                              {revealingAccount ? (
                                <span className="reveal-spinner" aria-hidden="true" />
                              ) : isAccountRevealed ? (
                                <>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                    <line x1="1" y1="1" x2="23" y2="23" />
                                  </svg>
                                  <span>Hide</span>
                                </>
                              ) : (
                                <>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                  <span>Show</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        {editValidationErrors.accountNumber && (
                          <span className="field-error-message">{editValidationErrors.accountNumber}</span>
                        )}
                      </div>

                      {/* Account Holder Name */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-holder-name" className="modal-field-label">
                          Account Holder Name
                        </label>
                        <input
                          id="modal-holder-name"
                          name="accountHolderName"
                          type="text"
                          className="modal-text-input"
                          value={editModalData.accountHolderName}
                          onChange={handleEditModalChange}
                          placeholder="e.g. P. Jayawardena"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Login Credentials Section */}
                  <div className="modal-bank-section">
                    <div className="modal-bank-section-header">
                      <span className="modal-bank-section-title">LOGIN CREDENTIALS</span>
                      <span className="modal-bank-section-hint">Used by the employee to sign in to the portal</span>
                    </div>

                    <div className="modal-form-grid">
                      {/* Username (email – readonly) */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-emp-username" className="modal-field-label">
                          Username
                          <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>(Email address)</span>
                        </label>
                        <input
                          id="modal-emp-username"
                          type="text"
                          className="modal-text-input"
                          value={editModalData.email}
                          readOnly
                          style={{ background: '#f8fafc', color: '#475569', cursor: 'default' }}
                        />
                        <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px', display: 'block' }}>
                          To change email, update the Email Address field above.
                        </span>
                      </div>

                      {/* New Password */}
                      <div className="modal-field-group">
                        <label htmlFor="modal-emp-newpassword" className="modal-field-label">
                          New Password
                          <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 'normal', marginLeft: '6px' }}>(leave blank to keep current)</span>
                        </label>
                        <div className="account-number-input-group">
                          <input
                            id="modal-emp-newpassword"
                            name="password"
                            type={showEditPassword ? 'text' : 'password'}
                            className="modal-text-input account-input-field"
                            value={editModalData.password}
                            onChange={handleEditModalChange}
                            placeholder="Enter new password (min 6 chars)"
                            autoComplete="new-password"
                            minLength={6}
                          />
                          <button
                            type="button"
                            className="btn-reveal-toggle"
                            onClick={() => setShowEditPassword(v => !v)}
                            title={showEditPassword ? 'Hide password' : 'Show password'}
                            aria-label={showEditPassword ? 'Hide password' : 'Show password'}
                          >
                            {showEditPassword ? (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                                <span>Hide</span>
                              </>
                            ) : (
                              <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                                <span>Show</span>
                              </>
                            )}
                          </button>
                        </div>
                        {editValidationErrors.password && (
                          <span className="field-error-message">{editValidationErrors.password}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Modal Footer Actions */}
                  <div className="edit-modal-footer">
                    <button
                      type="button"
                      className="modal-btn-cancel"
                      onClick={handleCloseEditModal}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="modal-btn-save"
                      disabled={savingEdit}
                    >
                      {savingEdit ? (
                        <>
                          <span className="save-spinner" aria-hidden="true" />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <span>Save Changes</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Manage Permissions Modal */}
          {showPermissionModal && selectedEmployeeForPermission && (
            <ManagePermissionsModal
              isOpen={showPermissionModal}
              employee={selectedEmployeeForPermission}
              initialPermissions={permissions}
              onClose={handleCancelPermission}
              onSave={handleSavePermissions}
              loading={loading}
            />
          )}

          {/* ==========================================================================
              3. EMPLOYEES TABLE CARD: Toolbar, Modern Table & Pagination Footer
              ========================================================================== */}
          {activeTab === 'directory' && (
            <div className="employee-table-card">
            {/* Toolbar */}
            <div className="employee-table-toolbar">
              <div className="toolbar-search-wrapper">
                <svg className="toolbar-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="toolbar-search-input"
                  placeholder="Search by name, email, or role..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="toolbar-clear-btn"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="toolbar-filter-group">
                <label htmlFor="role-filter" className="toolbar-filter-label">Filter Role:</label>
                <ThemeSelect
                  id="role-filter"
                  className="toolbar-role-select"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="All">All Roles</option>
                  {availableRoleNames.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </ThemeSelect>
              </div>
            </div>

            {/* Table or Empty State */}
            {employees.length === 0 ? (
              <div className="employee-empty-state">
                <div className="empty-state-icon">👥</div>
                <h3>No employees added yet</h3>
                <p>Click "+ Add New Employee" above to get started.</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="employee-empty-state">
                <div className="empty-state-icon">🔍</div>
                <h3>No employees match your search</h3>
                <p>Try adjusting your search query or reset the role filter.</p>
                {(searchTerm || roleFilter !== 'All') && (
                  <button
                    type="button"
                    className="empty-state-reset-btn"
                    onClick={() => {
                      setSearchTerm('');
                      setRoleFilter('All');
                    }}
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="employee-table-responsive">
                <table className="employee-modern-table">
                  <thead>
                    <tr>
                      <th className="th-employee">EMPLOYEE</th>
                      <th className="th-email">EMAIL</th>
                      <th className="th-role">ROLE</th>
                      <th className="th-salary text-right">BASIC SALARY</th>
                      <th className="th-actions text-center">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedEmployees.map((employee) => (
                      <tr key={employee._id} className="employee-table-row">
                        {/* Employee Column: Initials Avatar + Bold Name + Staff Label */}
                        <td className="td-employee">
                          <div className="employee-user-cell">
                            {employee.profileImage ? (
                              <img
                                src={getImageUrl(employee.profileImage)}
                                alt={employee.name}
                                className="employee-avatar"
                                style={{ objectFit: 'cover', borderRadius: '50%', width: '40px', height: '40px', flexShrink: 0 }}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fallback = e.currentTarget.parentElement?.querySelector('.employee-avatar-fallback');
                                  if (fallback) fallback.classList.remove('avatar-hidden');
                                }}
                              />
                            ) : null}
                            <div
                              className={`employee-avatar employee-avatar-fallback ${employee.profileImage ? 'avatar-hidden' : ''}`}
                              style={employee.profileImage ? { display: 'none' } : {}}
                            >
                              {getInitials(employee.name)}
                            </div>
                            <div className="employee-info-cell">
                              <span className="employee-full-name">{employee.name}</span>
                              <span className="employee-staff-tag">Staff</span>
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="td-email">
                          <span className="employee-email-text">{employee.email}</span>
                        </td>

                        {/* Role Pill with small dot */}
                        <td className="td-role">
                          <span className="role-pill-modern">
                            <span className="role-pill-dot" />
                            <span>{employee.role || 'Staff'}</span>
                          </span>
                        </td>

                        {/* Basic Salary right aligned with muted LKR prefix and tabular numbers */}
                        <td className="td-salary text-right">
                          <span className="salary-tabular-value">
                            <span className="salary-currency-muted">LKR </span>
                            {(Number(employee.basicSalary) || 0).toLocaleString('en-US')}
                          </span>
                          {employee.role?.toLowerCase().includes('teacher') && (
                            <div style={{ fontSize: '0.74rem', color: '#0284c7', fontWeight: 600, marginTop: '2px' }}>
                              {employee.commissionPercentage !== undefined ? employee.commissionPercentage : 60}% fee share
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="td-actions text-center">
                          <div className="employee-actions-row">
                            <button 
                              type="button"
                              className="action-btn-permission"
                              onClick={() => handlePermission(employee)}
                              title="Manage Employee Access Permissions"
                            >
                              Permission
                            </button>
                            <button 
                              type="button"
                              className="action-btn-edit"
                              onClick={() => handleOpenEditModal(employee)}
                              title="Edit Employee Information"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              className="action-btn-delete"
                              onClick={() => handleDelete(employee._id)}
                              title="Delete Employee Record"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {filteredEmployees.length > 0 && (
              <div className="employee-table-footer">
                <div className="footer-pagination-info">
                  Showing <strong>{Math.min((currentPage - 1) * itemsPerPage + 1, filteredEmployees.length)}</strong> to{' '}
                  <strong>{Math.min(currentPage * itemsPerPage, filteredEmployees.length)}</strong> of{' '}
                  <strong>{filteredEmployees.length}</strong> employees
                </div>

                <div className="footer-pagination-controls">
                  <button
                    type="button"
                    className="pagination-nav-btn"
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous Page"
                  >
                    ‹ Previous
                  </button>

                  <div className="pagination-pages-list">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`pagination-page-btn ${pageNum === currentPage ? 'active' : ''}`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="pagination-nav-btn"
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    aria-label="Next Page"
                  >
                    Next ›
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default EmployeePage;
