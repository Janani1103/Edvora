import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import PaymentMonthPicker from '../../components/PaymentMonthPicker';
import { getImageUrl } from '../../utils/imageUtils';
import './PaymentPage.css';
import './InstituteCards.css';

const CARDS_API = `${API_CONFIG.API_URL}/institute-cards`;

const defaultSeedCards = [
  {
    _id: 'seed-1',
    cardLabel: 'Educo Primary Operating Card',
    bankName: 'Commercial Bank of Ceylon',
    cardType: 'Visa',
    cardLast4: '4242',
    cardHolder: 'EDUCO INSTITUTE',
    expiry: '09/28',
    cardColor: 'blue',
    isDefault: true
  },
  {
    _id: 'seed-2',
    cardLabel: 'Facility & Utilities Card',
    bankName: 'Sampath Bank',
    cardType: 'MasterCard',
    cardLast4: '8821',
    cardHolder: 'EDUCO INSTITUTE OF HIGHER EDUCATION',
    expiry: '11/27',
    cardColor: 'navy',
    isDefault: false
  },
  {
    _id: 'seed-3',
    cardLabel: 'Institute Maintenance Card',
    bankName: 'Hatton National Bank (HNB)',
    cardType: 'Visa',
    cardLast4: '6105',
    cardHolder: 'EDUCO OPERATIONS',
    expiry: '05/29',
    cardColor: 'emerald',
    isDefault: false
  }
];

const ALL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const getCurrentMonthList = () => [ALL_MONTHS[new Date().getMonth()]];

const getPaymentFeeType = (payment) => {
  if (!payment) return 'Monthly Fee';
  if (payment.paymentType === 'ID card fee' || payment.purpose === 'ID card fee') return 'ID card fee';
  const admFee = payment.admissionFee !== undefined ? Number(payment.admissionFee) : 0;
  const monFee = payment.monthlyFee !== undefined ? Number(payment.monthlyFee) : (admFee === 0 ? Number(payment.totalAmount || 0) : 0);
  return payment.paymentType || (admFee > 0 && monFee > 0 ? 'Admission & Monthly Fee' : (admFee > 0 ? 'Admission Fee' : 'Monthly Fee'));
};

const getPaymentCardType = (payment) => {
  if (payment?.cardType && ['Full Card', 'Half Card', 'Free Card'].includes(payment.cardType)) {
    return payment.cardType;
  }
  // Check enrolledSubjects of the student if there's a match for the payment subject
  if (payment?.studentId?.enrolledSubjects && payment?.subjects?.length > 0) {
    const paymentSubIds = payment.subjects.map(s => String(typeof s === 'object' ? s._id : s));
    const matching = payment.studentId.enrolledSubjects.find(es => {
      const esSubId = String(es.subjectId?._id || es.subjectId || '');
      return paymentSubIds.includes(esSubId) && es.cardType;
    });
    if (matching?.cardType) {
      return matching.cardType;
    }
  }
  if (payment?.studentId?.cardType) {
    return payment.studentId.cardType;
  }
  return 'Full Card';
};

const PaymentPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchingPayments, setFetchingPayments] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Paid' | 'Unpaid'
  const [feeTypeFilter, setFeeTypeFilter] = useState('All'); // 'All' | 'Monthly Fee' | 'Admission Fee' | 'Admission & Monthly Fee'
  const [cardTypeFilter, setCardTypeFilter] = useState('All'); // 'All' | 'Full Card' | 'Half Card' | 'Free Card'
  const [methodFilter, setMethodFilter] = useState('All'); // 'All' | 'Cash' | 'Bank Transfer' | ...
  const [subjectFilter, setSubjectFilter] = useState('All'); // 'All' | 'Bio' | 'Mathematics' | ...
  const [monthFilter, setMonthFilter] = useState('All'); // 'All' | 'January' | ...
  const [dateFilter, setDateFilter] = useState(''); // 'YYYY-MM-DD'
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Main Tabs State: 'records' | 'due'
  const [activeMainTab, setActiveMainTab] = useState('records');

  // Due Students State
  const currentMonthName = ALL_MONTHS[new Date().getMonth()];
  const [dueMonthFilter, setDueMonthFilter] = useState(currentMonthName);
  const [dueSearchTerm, setDueSearchTerm] = useState('');
  const [dueSubjectFilter, setDueSubjectFilter] = useState('All');
  const [dueCardTypeFilter, setDueCardTypeFilter] = useState('All');
  const [dueStatusFilter, setDueStatusFilter] = useState('All'); // 'All' | 'Not Paid' | 'Pending'
  const [dueCurrentPage, setDueCurrentPage] = useState(1);
  const dueItemsPerPage = 8;

  const [formData, setFormData] = useState({
    studentId: '',
    selectedSubjects: [],
    selectedMonths: getCurrentMonthList(),
    paymentMethod: '',
    paymentDate: '',
    cardType: 'Full Card',
    cardId: '',
    cardName: '',
    cardLast4: '',
    bankName: ''
  });

  // Institute Cards State
  const [instituteCards, setInstituteCards] = useState(defaultSeedCards);
  const [showInstituteCardsSection, setShowInstituteCardsSection] = useState(false);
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

  const fetchInstituteCards = async () => {
    try {
      const res = await fetch(CARDS_API, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setInstituteCards(data.data);
      }
    } catch (_) {
      // Keep seed fallback
    }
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
    if (!last4) {
      last4 = '4242';
    }

    setSavingCard(true);
    try {
      const payload = {
        cardLabel: newCardData.cardLabel.trim(),
        bankName: newCardData.bankName.trim(),
        cardType: newCardData.cardType || 'Visa',
        cardLast4: last4,
        cardHolder: (newCardData.cardHolder || 'EDUCO INSTITUTE').trim(),
        expiry: newCardData.expiry || '12/28',
        cardColor: newCardData.cardColor || 'blue',
        isDefault: !!newCardData.isDefault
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
        setInstituteCards((prev) => [data.data, ...prev]);
        toastSuccess('Card Added', `Card "${payload.cardLabel}" has been saved.`);
      } else {
        const localDoc = { ...payload, _id: `local-${Date.now()}` };
        setInstituteCards((prev) => [localDoc, ...prev]);
        toastSuccess('Card Added', `Card "${payload.cardLabel}" saved locally.`);
      }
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
    } catch (_) {
      const fallbackDoc = {
        cardLabel: newCardData.cardLabel.trim(),
        bankName: newCardData.bankName.trim(),
        cardType: newCardData.cardType || 'Visa',
        cardLast4: last4,
        cardHolder: (newCardData.cardHolder || 'EDUCO INSTITUTE').trim(),
        expiry: newCardData.expiry || '12/28',
        cardColor: newCardData.cardColor || 'blue',
        _id: `offline-${Date.now()}`
      };
      setInstituteCards((prev) => [fallbackDoc, ...prev]);
      toastSuccess('Card Added', `Card saved.`);
      setShowAddCardModal(false);
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteCard = async (e, cardId, cardLabel) => {
    if (e && e.stopPropagation) e.stopPropagation();
    showConfirm({
      title: 'Remove Institute Card',
      message: `Are you sure you want to remove "${cardLabel}" from the institute cards ledger?`,
      confirmText: 'Remove Card',
      cancelText: 'Cancel',
      type: 'danger',
      onConfirm: async () => {
        try {
          await fetch(`${CARDS_API}/${cardId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          setInstituteCards((prev) => prev.filter((c) => c._id !== cardId));
          toastSuccess('Card Removed', `Card removed successfully.`);
        } catch (_) {
          setInstituteCards((prev) => prev.filter((c) => c._id !== cardId));
          toastSuccess('Card Removed', `Card removed.`);
        }
      }
    });
  };

  // Reset pagination when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, feeTypeFilter, cardTypeFilter, methodFilter, subjectFilter, monthFilter, dateFilter]);
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [editFormData, setEditFormData] = useState({
    selectedSubjects: [],
    selectedMonths: [],
    paymentMethod: '',
    paymentDate: '',
    paymentStatus: 'Paid',
    cardType: 'Full Card'
  });
  const [editTotalFee, setEditTotalFee] = useState(0);
  const [totalFee, setTotalFee] = useState(0);
  const [monthlyClassFeeInput, setMonthlyClassFeeInput] = useState('');
  const [editMonthlyClassFeeInput, setEditMonthlyClassFeeInput] = useState('');
  const [showRecordForm, setShowRecordForm] = useState(false);

  const token = localStorage.getItem('adminToken');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = (user.name && user.name !== 'Admin') ? user.name : 'Educo Admin';

  useEffect(() => {
    fetchStudents();
    fetchSubjects();
    fetchPayments();
    fetchInstituteCards();
  }, []);

  useEffect(() => {
    // Calculate total fee when monthly fee input or selected months change
    const feeNum = parseFloat(monthlyClassFeeInput) || 0;
    if (feeNum > 0 && formData.selectedMonths.length > 0) {
      setTotalFee(Math.round(feeNum * formData.selectedMonths.length * 100) / 100);
    } else {
      setTotalFee(0);
    }
  }, [monthlyClassFeeInput, formData.selectedMonths]);

  useEffect(() => {
    // Calculate total fee for edit form when edit monthly fee or selected months change
    const feeNum = parseFloat(editMonthlyClassFeeInput) || 0;
    if (feeNum > 0 && editFormData.selectedMonths && editFormData.selectedMonths.length > 0) {
      setEditTotalFee(Math.round(feeNum * editFormData.selectedMonths.length * 100) / 100);
    } else {
      setEditTotalFee(0);
    }
  }, [editMonthlyClassFeeInput, editFormData.selectedMonths]);

  const fetchStudents = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setStudents(data.data);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      if (data.success) {
        setSubjects(data.data);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
    }
  };

  const fetchPayments = async () => {
    setFetchingPayments(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/payments`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setPayments(data.data);
      }
    } catch (err) {
      console.error('Error fetching payments:', err);
    } finally {
      setFetchingPayments(false);
    }
  };

  // Get student suggestions based on search input
  const getStudentSuggestions = (searchTerm) => {
    if (!searchTerm || searchTerm.length < 1) {
      return [];
    }

    const searchLower = searchTerm.toLowerCase().trim();
    const suggestions = [];

    students.forEach(student => {
      const studentName = (student.name || '').trim().toLowerCase();
      const studentId = (student.studentId || '').toLowerCase();
      
      // Check if search matches student ID
      if (studentId.includes(searchLower)) {
        suggestions.push({
          ...student,
          matchType: 'ID',
          displayText: `${student.name} (ID: ${student.studentId})`
        });
        return;
      }

      // Split student's full name into parts
      const nameParts = studentName.split(/\s+/).filter(part => part.length > 0);
      const firstName = nameParts.length > 0 ? nameParts[0] : '';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
      const fullName = studentName;

      // Check if search matches first name, last name, or full name (partial match)
      const matchesFirstName = firstName && firstName.startsWith(searchLower);
      const matchesLastName = lastName && lastName.startsWith(searchLower);
      const matchesFullName = fullName.includes(searchLower);
      
      // Check if search matches any part of the name
      const matchesAnyPart = nameParts.some(part => part.startsWith(searchLower));

      if (matchesFirstName || matchesLastName || matchesFullName || matchesAnyPart) {
        suggestions.push({
          ...student,
          matchType: 'Name',
          displayText: `${student.name} (ID: ${student.studentId})`
        });
      }
    });

    // Sort: exact ID matches first, then name matches
    return suggestions.sort((a, b) => {
      if (a.matchType === 'ID' && b.matchType !== 'ID') return -1;
      if (a.matchType !== 'ID' && b.matchType === 'ID') return 1;
      return a.name.localeCompare(b.name);
    }).slice(0, 10); // Limit to 10 suggestions
  };

  const handleStudentSearchChange = (e) => {
    const searchTerm = e.target.value;
    setStudentSearchInput(searchTerm);
    
    if (searchTerm.trim()) {
      const suggestions = getStudentSuggestions(searchTerm);
      setStudentSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } else {
      setStudentSuggestions([]);
      setShowSuggestions(false);
    }

    setSelectedStudent(null);
    setMonthlyClassFeeInput('');
    setFormData({
      ...formData,
      studentId: '',
      selectedSubjects: [],
      selectedMonths: getCurrentMonthList()
    });
    setError('');
    setSuccess('');
  };

  // Comprehensive helper to resolve all subjects and effective prices for a student
  const resolveStudentSubjectList = (student, allSubjects = subjects) => {
    if (!student) return [];
    
    const subjectIds = [];
    if (student.subjects && Array.isArray(student.subjects)) {
      student.subjects.forEach(s => {
        const id = typeof s === 'object' ? s._id : s;
        if (id && !subjectIds.includes(String(id))) subjectIds.push(String(id));
      });
    }

    if (student.enrolledSubjects && Array.isArray(student.enrolledSubjects)) {
      student.enrolledSubjects.forEach(es => {
        const id = es.subjectId?._id ? es.subjectId._id : es.subjectId;
        if (id && !subjectIds.includes(String(id))) {
          subjectIds.push(String(id));
        } else if (!id && es.subjectName) {
          const match = allSubjects.find(s => s.name.toLowerCase() === es.subjectName.toLowerCase());
          if (match && !subjectIds.includes(String(match._id))) subjectIds.push(String(match._id));
        }
      });
    }

    if (student.subject) {
      const parts = student.subject.split(',').map(p => p.trim());
      parts.forEach(part => {
        const match = allSubjects.find(s => 
          s.name.toLowerCase() === part.toLowerCase() ||
          String(s._id) === String(part)
        );
        if (match && !subjectIds.includes(String(match._id))) {
          subjectIds.push(String(match._id));
        }
      });
    }

    return subjectIds.map(subjectIdValue => {
      const subject = allSubjects.find(s => String(s._id) === String(subjectIdValue));
      if (!subject) return null;
      
      let studentPrice = null;

      // 1. From enrolledSubjects
      if (student.enrolledSubjects && Array.isArray(student.enrolledSubjects)) {
        const es = student.enrolledSubjects.find(e => {
          const esId = e.subjectId?._id ? e.subjectId._id.toString() : e.subjectId?.toString();
          return (esId && esId === String(subjectIdValue)) || (e.subjectName && e.subjectName.toLowerCase() === subject.name.toLowerCase());
        });
        if (es) {
          if (es.cardType === 'Free Card' || es.monthlyClassFee === 0 || student.cardType === 'Free Card') {
            studentPrice = 0;
          } else if (es.monthlyClassFee !== undefined && es.monthlyClassFee !== null && !isNaN(Number(es.monthlyClassFee))) {
            studentPrice = Number(es.monthlyClassFee);
          }
        }
      }

      // 2. From subjectPrices
      if (studentPrice === null && student.subjectPrices && Array.isArray(student.subjectPrices)) {
        const subjectPrice = student.subjectPrices.find(sp => {
          const spId = typeof sp.subjectId === 'object' ? sp.subjectId._id : sp.subjectId;
          return String(spId) === String(subjectIdValue);
        });
        if (subjectPrice && subjectPrice.price !== undefined && subjectPrice.price !== null) {
          studentPrice = Number(subjectPrice.price);
        }
      }

      // 3. Fallback to student's cardType or monthlyClassFee
      if (studentPrice === null) {
        if (student.cardType === 'Free Card') {
          studentPrice = 0;
        } else if (subjectIds.length === 1 && student.monthlyClassFee !== undefined && student.monthlyClassFee !== null && !isNaN(Number(student.monthlyClassFee))) {
          studentPrice = Number(student.monthlyClassFee);
        } else if (student.cardType === 'Half Card' && subject.price) {
          studentPrice = Math.round((Number(subject.price) / 2) * 100) / 100;
        }
      }
      
      return {
        ...subject,
        studentPrice: studentPrice !== null ? studentPrice : (subject.price || 0)
      };
    }).filter(Boolean);
  };

  const handleStudentSuggestionSelect = (student) => {
    setStudentSearchInput(`${student.name} (ID: ${student.studentId})`);

    const studentSubjectList = resolveStudentSubjectList(student, subjects);
    const subjectIds = studentSubjectList.map(s => String(s._id));

    // Calculate sum of all resolved subjects for initial selection
    const initialMonthlyFeeSum = studentSubjectList.reduce((sum, s) => {
      return sum + (parseFloat(s.studentPrice) || parseFloat(s.price) || 0);
    }, 0);

    const initialMonthlyFee = initialMonthlyFeeSum > 0 ? String(Math.round(initialMonthlyFeeSum * 100) / 100) : '';

    setFormData({
      ...formData,
      studentId: student.studentId,
      selectedSubjects: subjectIds,
      selectedMonths: getCurrentMonthList(),
      cardType: student.cardType || 'Full Card'
    });
    setMonthlyClassFeeInput(initialMonthlyFee);
    setSelectedStudent(student);
    setStudentSuggestions([]);
    setShowSuggestions(false);
    setError('');
  };

  const handleStudentIdChange = (e) => {
    handleStudentSearchChange(e);
  };

  const handleSubjectToggle = (subjectId) => {
    setFormData(prev => {
      const isSelected = prev.selectedSubjects.includes(subjectId);
      const newSelected = isSelected
        ? prev.selectedSubjects.filter(id => id !== subjectId)
        : [...prev.selectedSubjects, subjectId];

      // Dynamic calculation: sum of monthly fee for all currently ticked/selected subjects
      const availableSubjects = getStudentSubjects();
      const newTotal = newSelected.reduce((sum, sId) => {
        const sub = availableSubjects.find(s => String(s._id) === String(sId));
        return sum + (sub ? (parseFloat(sub.studentPrice) || parseFloat(sub.price) || 0) : 0);
      }, 0);

      setMonthlyClassFeeInput(newTotal > 0 ? String(Math.round(newTotal * 100) / 100) : '0');

      return {
        ...prev,
        selectedSubjects: newSelected
      };
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    setError('');
    setSuccess('');
  };

  const handleMonthToggle = (month) => {
    setFormData(prev => {
      const isSelected = prev.selectedMonths.includes(month);
      return {
        ...prev,
        selectedMonths: isSelected
          ? prev.selectedMonths.filter(m => m !== month)
          : [...prev.selectedMonths, month]
      };
    });
  };

  const getStudentSubjects = () => {
    return resolveStudentSubjectList(selectedStudent, subjects);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // Validation
    if (!formData.studentId || !selectedStudent) {
      setError('Please select a student from the suggestions or enter a valid Student ID, first name, last name, or full name');
      setLoading(false);
      return;
    }

    if (formData.selectedSubjects.length === 0) {
      setError('Please select at least one subject');
      setLoading(false);
      return;
    }

    const monthlyFee = parseFloat(monthlyClassFeeInput);
    if (!monthlyFee || monthlyFee <= 0) {
      setError('Please enter a valid monthly class fee');
      showError('Fee Required', 'Please enter a valid monthly class fee greater than 0');
      setLoading(false);
      return;
    }

    if (formData.selectedMonths.length === 0) {
      setError('Please select at least one month');
      setLoading(false);
      return;
    }

    if (!formData.paymentMethod) {
      setError('Please select a payment method');
      setLoading(false);
      return;
    }

    if (!formData.paymentDate) {
      setError('Please select a payment date');
      setLoading(false);
      return;
    }

    try {
      // Create a single payment record with all selected months combined
      const monthsCombined = formData.selectedMonths.join(', ');
      const totalAmount = Math.round(monthlyFee * formData.selectedMonths.length * 100) / 100;
      
      const paymentData = {
        studentId: selectedStudent._id,
        studentIdNumber: formData.studentId,
        subjects: formData.selectedSubjects,
        totalAmount: totalAmount,
        month: monthsCombined,
        paymentMethod: formData.paymentMethod,
        paymentDate: formData.paymentDate,
        cardType: formData.cardType || selectedStudent.cardType || 'Full Card'
      };

      const response = await fetch(`${API_CONFIG.API_URL}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(paymentData)
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        showSuccess('Payment Recorded', `Payment recorded successfully for ${formData.selectedMonths.length} month(s)!`);
        setSuccess(`Payment recorded successfully for ${formData.selectedMonths.length} month(s)!`);
        setFormData({
          studentId: '',
          selectedSubjects: [],
          selectedMonths: getCurrentMonthList(),
          paymentMethod: '',
          paymentDate: '',
          cardType: 'Full Card'
        });
        setSelectedStudent(null);
        setMonthlyClassFeeInput('');
        setTotalFee(0);
        fetchPayments(); // Refresh payments list
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.message || 'Failed to record payment');
        showError('Payment Error', data.message || 'Failed to record payment');
      }
    } catch (err) {
      console.error('Error recording payment:', err);
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (payment) => {
    setEditingPayment(payment);
    const paymentDate = payment.paymentDate 
      ? new Date(payment.paymentDate).toISOString().split('T')[0]
      : '';
    
    const subjectIds = payment.subjects?.map(subject => {
      return typeof subject === 'object' ? subject._id : subject;
    }) || [];

    // Parse month string (e.g., "January, February") into array
    const selectedMonths = payment.month 
      ? payment.month.split(',').map(m => m.trim()).filter(m => m)
      : [];

    setEditFormData({
      selectedSubjects: subjectIds,
      selectedMonths: selectedMonths,
      paymentMethod: payment.paymentMethod || '',
      paymentDate: paymentDate,
      paymentStatus: payment.paymentStatus || 'Paid',
      cardType: getPaymentCardType(payment)
    });

    // Calculate initial edit total fee and monthly rate
    const monthsCount = selectedMonths.length || 1;
    const monthlyRate = payment.totalAmount ? Math.round((payment.totalAmount / monthsCount) * 100) / 100 : 0;
    setEditMonthlyClassFeeInput(monthlyRate ? String(monthlyRate) : '');

    if (payment.totalAmount) {
      setEditTotalFee(payment.totalAmount);
    }

    setShowEditModal(true);
    setError('');
    setSuccess('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (editFormData.selectedSubjects.length === 0) {
      showWarning('Selection Required', 'Please select at least one subject');
      setError('Please select at least one subject');
      setLoading(false);
      return;
    }

    const editMonthlyFee = parseFloat(editMonthlyClassFeeInput);
    if (!editMonthlyFee || editMonthlyFee <= 0) {
      showWarning('Fee Required', 'Please enter a valid monthly class fee');
      setError('Please enter a valid monthly class fee');
      setLoading(false);
      return;
    }

    if (!editFormData.selectedMonths || editFormData.selectedMonths.length === 0) {
      showWarning('Selection Required', 'Please select at least one month');
      setError('Please select at least one month');
      setLoading(false);
      return;
    }

    if (!editFormData.paymentMethod) {
      showWarning('Selection Required', 'Please select a payment method');
      setError('Please select a payment method');
      setLoading(false);
      return;
    }

    if (!editFormData.paymentDate) {
      showWarning('Selection Required', 'Please select a payment date');
      setError('Please select a payment date');
      setLoading(false);
      return;
    }

    try {
      // Join months with comma for multiple months (same as create)
      const monthsCombined = (editFormData.selectedMonths || []).join(', ');
      const totalAmount = Math.round(editMonthlyFee * editFormData.selectedMonths.length * 100) / 100;

      const paymentData = {
        subjects: editFormData.selectedSubjects,
        totalAmount: totalAmount,
        month: monthsCombined,
        paymentMethod: editFormData.paymentMethod,
        paymentDate: editFormData.paymentDate,
        paymentStatus: editFormData.paymentStatus || 'Paid',
        cardType: editFormData.cardType || 'Full Card'
      };

      const response = await fetch(`${API_CONFIG.API_URL}/payments/${editingPayment._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(paymentData)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccess('Payment Updated', 'Payment details updated successfully!');
        setSuccess('Payment updated successfully!');
        setShowEditModal(false);
        setEditingPayment(null);
        setEditFormData({
          selectedSubjects: [],
          selectedMonths: [],
          paymentMethod: '',
          paymentDate: '',
          paymentStatus: 'Paid',
          cardType: 'Full Card'
        });
        setEditTotalFee(0);
        fetchPayments();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.message || 'Failed to update payment');
        showError('Update Failed', data.message || 'Failed to update payment');
      }
    } catch (err) {
      console.error('Error updating payment:', err);
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (paymentId) => {
    const confirmed = await showConfirm({
      title: 'Delete Payment Record?',
      message: 'Are you sure you want to delete this payment record? This action cannot be undone.',
      confirmText: 'Delete Payment',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/payments/${paymentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showSuccess('Payment Deleted', 'Payment record deleted successfully.');
        setSuccess('Payment deleted successfully!');
        fetchPayments();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.message || 'Failed to delete payment');
        showError('Delete Failed', data.message || 'Failed to delete payment');
      }
    } catch (err) {
      console.error('Error deleting payment:', err);
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubjectToggle = (subjectId) => {
    setEditFormData(prev => {
      const isSelected = prev.selectedSubjects.includes(subjectId);
      const newSelected = isSelected
        ? prev.selectedSubjects.filter(id => id !== subjectId)
        : [...prev.selectedSubjects, subjectId];

      // Dynamic calculation: sum of monthly fee for all currently ticked/selected subjects in Edit modal
      const availableSubjects = getEditStudentSubjects();
      const newTotal = newSelected.reduce((sum, sId) => {
        const sub = availableSubjects.find(s => String(s._id) === String(sId));
        return sum + (sub ? (parseFloat(sub.studentPrice) || parseFloat(sub.price) || 0) : 0);
      }, 0);

      setEditMonthlyClassFeeInput(newTotal > 0 ? String(Math.round(newTotal * 100) / 100) : '0');

      return {
        ...prev,
        selectedSubjects: newSelected
      };
    });
  };

  const handleEditMonthToggle = (month) => {
    setEditFormData(prev => {
      const currentMonths = prev.selectedMonths || [];
      const isSelected = currentMonths.includes(month);
      return {
        ...prev,
        selectedMonths: isSelected
          ? currentMonths.filter(m => m !== month)
          : [...currentMonths, month]
      };
    });
  };

  const getEditStudentSubjects = () => {
    if (!editingPayment || !editingPayment.studentId) return [];
    
    const student = students.find(s => {
      if (typeof editingPayment.studentId === 'object') {
        return s._id === editingPayment.studentId._id;
      }
      return s._id === editingPayment.studentId;
    });

    return resolveStudentSubjectList(student, subjects);
  };

  const statusCounts = useMemo(() => {
    let paid = 0;
    let unpaid = 0;
    payments.forEach((p) => {
      const s = (p.paymentStatus || 'Paid').toLowerCase();
      if (s === 'paid') {
        paid++;
      } else {
        unpaid++;
      }
    });
    return {
      all: payments.length,
      paid,
      unpaid
    };
  }, [payments]);

  const feeTypeCounts = useMemo(() => {
    let monthly = 0;
    let admission = 0;
    let admissionAndMonthly = 0;
    let idCard = 0;
    payments.forEach((p) => {
      const type = getPaymentFeeType(p);
      if (type === 'ID card fee') {
        idCard++;
      } else if (type === 'Admission & Monthly Fee') {
        admissionAndMonthly++;
      } else if (type === 'Admission Fee') {
        admission++;
      } else {
        monthly++;
      }
    });
    return {
      all: payments.length,
      monthly,
      admission,
      admissionAndMonthly,
      idCard
    };
  }, [payments]);

  const cardTypeCounts = useMemo(() => {
    let fullCard = 0;
    let halfCard = 0;
    let freeCard = 0;
    payments.forEach((p) => {
      const cType = getPaymentCardType(p);
      if (cType === 'Half Card') {
        halfCard++;
      } else if (cType === 'Free Card') {
        freeCard++;
      } else {
        fullCard++;
      }
    });
    return {
      all: payments.length,
      fullCard,
      halfCard,
      freeCard
    };
  }, [payments]);

  // Dynamic options for dropdown filters
  const subjectFilterOptions = useMemo(() => {
    const set = new Set();
    subjects.forEach(s => {
      if (s.name && s.name.trim()) set.add(s.name.trim());
    });
    payments.forEach(p => {
      if (p.subjects && Array.isArray(p.subjects)) {
        p.subjects.forEach(s => {
          const sName = typeof s === 'object' ? s.name : (typeof s === 'string' ? s : '');
          if (sName && sName.trim()) set.add(sName.trim());
        });
      }
      if (p.studentId?.subject) {
        p.studentId.subject.split(',').forEach(s => {
          if (s.trim()) set.add(s.trim());
        });
      }
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [subjects, payments]);

  const paymentMethodOptions = useMemo(() => {
    const set = new Set(['Cash', 'Bank Transfer', 'Online']);
    payments.forEach(p => {
      if (p.paymentMethod && p.paymentMethod.trim()) set.add(p.paymentMethod.trim());
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [payments]);

  // Safe helper to extract YYYY-MM-DD from paymentDate
  const getPaymentDateKey = (dateVal) => {
    if (!dateVal) return '';
    if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateVal)) {
      return dateVal.slice(0, 10);
    }
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return '';
    }
  };

  const filteredPayments = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return payments.filter((payment) => {
      // 1. Payment Status Filter
      const statusVal = (payment.paymentStatus || 'Paid').toLowerCase();
      if (statusFilter === 'Paid' && statusVal !== 'paid') {
        return false;
      }
      if (statusFilter === 'Unpaid' && statusVal !== 'pending' && statusVal !== 'unpaid') {
        return false;
      }

      // 2. Fee Type Filter
      if (feeTypeFilter !== 'All') {
        const feeType = getPaymentFeeType(payment);
        if (feeType !== feeTypeFilter) {
          return false;
        }
      }

      // 3. Card Type Filter
      if (cardTypeFilter !== 'All') {
        const cardType = getPaymentCardType(payment);
        if (cardType !== cardTypeFilter) {
          return false;
        }
      }

      // 4. Payment Method Filter
      if (methodFilter !== 'All') {
        const method = (payment.paymentMethod || 'Cash').trim().toLowerCase();
        if (method !== methodFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 5. Subject Filter
      if (subjectFilter !== 'All') {
        const subFilterLower = subjectFilter.trim().toLowerCase();
        const hasMatchingSubject = (
          (payment.subjects && Array.isArray(payment.subjects) && payment.subjects.some(s => {
            const sName = typeof s === 'object' ? s.name : (typeof s === 'string' ? s : '');
            return sName && sName.trim().toLowerCase() === subFilterLower;
          })) ||
          (payment.studentId?.subject && payment.studentId.subject.toLowerCase().includes(subFilterLower))
        );
        if (!hasMatchingSubject) {
          return false;
        }
      }

      // 6. Month Filter
      if (monthFilter !== 'All') {
        const monthVal = (payment.month || '').toLowerCase();
        if (!monthVal.includes(monthFilter.toLowerCase())) {
          return false;
        }
      }

      // 7. Payment Date Filter
      if (dateFilter) {
        const pDate = getPaymentDateKey(payment.paymentDate);
        if (pDate !== dateFilter) {
          return false;
        }
      }

      // 8. Search Filter
      if (term) {
        const studentId = payment.studentIdNumber || (payment.studentId?.studentId || '');
        const studentName = payment.studentId?.name || '';
        const feeType = getPaymentFeeType(payment);
        const cardType = getPaymentCardType(payment);
        const month = payment.month || '';
        const method = payment.paymentMethod || '';
        const matches = (
          studentId.toLowerCase().includes(term) ||
          studentName.toLowerCase().includes(term) ||
          cardType.toLowerCase().includes(term) ||
          feeType.toLowerCase().includes(term) ||
          month.toLowerCase().includes(term) ||
          method.toLowerCase().includes(term)
        );
        if (!matches) return false;
      }

      return true;
    });
  }, [payments, statusFilter, feeTypeFilter, cardTypeFilter, methodFilter, subjectFilter, monthFilter, dateFilter, searchTerm]);

  const hasActiveFilters = Boolean(
    statusFilter !== 'All' ||
    feeTypeFilter !== 'All' ||
    cardTypeFilter !== 'All' ||
    methodFilter !== 'All' ||
    subjectFilter !== 'All' ||
    monthFilter !== 'All' ||
    dateFilter ||
    searchTerm.trim()
  );

  const handleResetFilters = () => {
    setStatusFilter('All');
    setFeeTypeFilter('All');
    setCardTypeFilter('All');
    setMethodFilter('All');
    setSubjectFilter('All');
    setMonthFilter('All');
    setDateFilter('');
    setSearchTerm('');
  };

  // Summary Metrics calculations (computed across all payments)
  const totalCollectedAmount = useMemo(() => {
    return payments
      .filter((p) => (p.paymentStatus || 'Paid').toLowerCase() === 'paid')
      .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
  }, [payments]);

  const totalPendingAmount = useMemo(() => {
    return payments
      .filter((p) => {
        const s = (p.paymentStatus || '').toLowerCase();
        return s === 'pending' || s === 'unpaid';
      })
      .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
  }, [payments]);

  const totalPaidCount = useMemo(() => {
    return payments.filter((p) => (p.paymentStatus || 'Paid').toLowerCase() === 'paid').length;
  }, [payments]);

  const totalRecordsCount = payments.length;

  // Pagination for data table
  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage) || 1;
  const paginatedPayments = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPayments.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPayments, currentPage, itemsPerPage]);

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredPayments.length) {
      showWarning('No Payments', 'No payments available to generate a report.');
      return;
    }

    const headers = [
      'Student ID',
      'Student Name',
      'Card Type',
      'Subjects',
      'Fee Type',
      'Admission Fee (LKR)',
      'Monthly Fee (LKR)',
      'Total Amount (LKR)',
      'Month',
      'Payment Method',
      'Payment Date',
      'Status'
    ];

    const rows = filteredPayments.map((payment) => {
      const subjectNames = payment.subjects?.map(subject => {
        return typeof subject === 'object' ? subject.name : 'Unknown';
      }).join(', ') || payment.studentId?.subject || 'None';

      const admFee = payment.admissionFee !== undefined ? Number(payment.admissionFee) : 0;
      const monFee = payment.monthlyFee !== undefined ? Number(payment.monthlyFee) : (admFee === 0 ? Number(payment.totalAmount || 0) : 0);
      const pType = getPaymentFeeType(payment);
      const cType = getPaymentCardType(payment);

      return [
        payment.studentIdNumber || (payment.studentId?.studentId || ''),
        payment.studentId?.name || '',
        cType,
        subjectNames,
        pType,
        admFee.toFixed(2),
        monFee.toFixed(2),
        payment.totalAmount?.toFixed(2) || '0.00',
        payment.month || '',
        payment.paymentMethod || '',
        payment.paymentDate
          ? new Date(payment.paymentDate).toISOString().slice(0, 10)
          : '',
        payment.paymentStatus || 'Paid'
      ];
    });

    const totalCollected = filteredPayments
      .filter(p => (p.paymentStatus || 'Paid') === 'Paid')
      .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
    const totalPending = filteredPayments
      .filter(p => p.paymentStatus === 'Pending')
      .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);

    const reportConfig = {
      title: 'Fee Payment & Transaction Records Report',
      subtitle: 'Educo Institute of Higher Education • Official Financial Transaction Log',
      filename: `payments-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      orientation: 'landscape',
      filterInfo: [
        ...(statusFilter !== 'All' ? [{ label: 'Status Filter', value: statusFilter }] : []),
        ...(feeTypeFilter !== 'All' ? [{ label: 'Fee Type Filter', value: feeTypeFilter }] : []),
        ...(cardTypeFilter !== 'All' ? [{ label: 'Card Filter', value: cardTypeFilter }] : []),
        ...(subjectFilter !== 'All' ? [{ label: 'Subject Filter', value: subjectFilter }] : []),
        ...(monthFilter !== 'All' ? [{ label: 'Month Filter', value: monthFilter }] : []),
        ...(methodFilter !== 'All' ? [{ label: 'Payment Method', value: methodFilter }] : []),
        ...(dateFilter ? [{ label: 'Payment Date', value: dateFilter }] : []),
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Total Records', value: filteredPayments.length },
        { label: 'Settled Payments (LKR)', value: `LKR ${totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' },
        { label: 'Pending Dues (LKR)', value: `LKR ${totalPending.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Payment records Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Payment records PDF report downloaded successfully');
    }
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const paymentMethods = ['Cash', 'Card', 'Bank Transfer', 'Online'];

  const studentSubjects = getStudentSubjects();

  // Reset filters for Due Students tab
  const handleResetDueFilters = () => {
    setDueMonthFilter(currentMonthName);
    setDueSearchTerm('');
    setDueSubjectFilter('All');
    setDueCardTypeFilter('All');
    setDueStatusFilter('All');
    setDueCurrentPage(1);
  };

  // Calculate all students who have monthly class fee dues for the target month
  const allDueStudents = useMemo(() => {
    if (!students || !students.length) return [];

    const targetMonth = dueMonthFilter;

    return students.map(student => {
      // Ignore inactive students
      if (student.registrationStatus === 'Inactive') return null;

      // Resolve enrolled subjects & effective fee
      const enrolledList = resolveStudentSubjectList(student, subjects);
      const subjectsFee = enrolledList.reduce((sum, s) => sum + (Number(s.studentPrice) || 0), 0);
      const monthlyFee = subjectsFee > 0 
        ? subjectsFee 
        : (student.cardType === 'Free Card' ? 0 : (Number(student.monthlyClassFee) || 0));

      // Free card students don't owe monthly fee
      if (student.cardType === 'Free Card' || monthlyFee <= 0) {
        return null;
      }

      // Check payments made by this student
      const studentPayments = payments.filter(p => {
        const matchId = (p.studentId?._id && String(p.studentId._id) === String(student._id)) ||
                        (p.studentId && String(p.studentId) === String(student._id)) ||
                        (p.studentIdNumber && student.studentId && p.studentIdNumber.trim().toLowerCase() === student.studentId.trim().toLowerCase());
        return matchId;
      });

      // Find paid payment for targetMonth
      const paidForMonth = studentPayments.find(p => {
        const m = (p.month || '').toLowerCase();
        const isMonthMatch = m.includes(targetMonth.toLowerCase());
        const isPaid = (p.paymentStatus || 'Paid').toLowerCase() === 'paid';
        const isClassFee = (p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee');
        return isMonthMatch && isPaid && isClassFee;
      });

      if (paidForMonth) {
        return null; // Paid, so not due
      }

      // Find pending/unpaid record for targetMonth if any
      const pendingPaymentForMonth = studentPayments.find(p => {
        const m = (p.month || '').toLowerCase();
        const isMonthMatch = m.includes(targetMonth.toLowerCase());
        const isPending = (p.paymentStatus || '').toLowerCase() === 'pending' || (p.paymentStatus || '').toLowerCase() === 'unpaid';
        const isClassFee = (p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee');
        return isMonthMatch && isPending && isClassFee;
      });

      return {
        student,
        studentId: student.studentId || '',
        studentName: student.name || '',
        profileImage: student.profileImage || '',
        mobile: student.mobile || '',
        guardianName: student.guardianName || (student.guardianFirstName ? `${student.guardianFirstName} ${student.guardianLastName || ''}`.trim() : ''),
        guardianTelephone: student.guardianTelephone || '',
        grade: student.grade || '',
        cardType: student.cardType || 'Full Card',
        enrolledSubjects: enrolledList,
        monthlyFee,
        targetMonth,
        dueStatus: pendingPaymentForMonth ? 'Pending' : 'Not Paid',
        pendingPayment: pendingPaymentForMonth || null
      };
    }).filter(Boolean);
  }, [students, subjects, payments, dueMonthFilter]);

  // Filtered due students list based on search and filters
  const filteredDueStudents = useMemo(() => {
    return allDueStudents.filter(item => {
      // 1. Search filter
      if (dueSearchTerm.trim()) {
        const term = dueSearchTerm.toLowerCase().trim();
        const matchId = (item.studentId || '').toLowerCase().includes(term);
        const matchName = (item.studentName || '').toLowerCase().includes(term);
        const matchMobile = (item.mobile || '').toLowerCase().includes(term);
        const matchGuardian = (item.guardianTelephone || '').toLowerCase().includes(term);
        if (!matchId && !matchName && !matchMobile && !matchGuardian) return false;
      }

      // 2. Subject filter
      if (dueSubjectFilter !== 'All') {
        const subLower = dueSubjectFilter.toLowerCase();
        const matchSub = item.enrolledSubjects.some(s => (s.name || '').toLowerCase() === subLower);
        if (!matchSub) return false;
      }

      // 3. Card type filter
      if (dueCardTypeFilter !== 'All') {
        if (item.cardType !== dueCardTypeFilter) return false;
      }

      // 4. Due status filter
      if (dueStatusFilter !== 'All') {
        if (item.dueStatus !== dueStatusFilter) return false;
      }

      return true;
    });
  }, [allDueStudents, dueSearchTerm, dueSubjectFilter, dueCardTypeFilter, dueStatusFilter]);

  const totalDueAmount = useMemo(() => {
    return filteredDueStudents.reduce((sum, item) => sum + (Number(item.monthlyFee) || 0), 0);
  }, [filteredDueStudents]);

  const paidCountForMonth = useMemo(() => {
    if (!students || !students.length) return 0;
    const targetMonth = dueMonthFilter;
    return students.filter(student => {
      if (student.registrationStatus === 'Inactive') return false;
      return payments.some(p => {
        const matchId = (p.studentId?._id && String(p.studentId._id) === String(student._id)) ||
                        (p.studentId && String(p.studentId) === String(student._id)) ||
                        (p.studentIdNumber && student.studentId && p.studentIdNumber.trim().toLowerCase() === student.studentId.trim().toLowerCase());
        const m = (p.month || '').toLowerCase();
        const isPaid = (p.paymentStatus || 'Paid').toLowerCase() === 'paid';
        const isClassFee = (p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee');
        return matchId && m.includes(targetMonth.toLowerCase()) && isPaid && isClassFee;
      });
    }).length;
  }, [students, payments, dueMonthFilter]);

  const totalDuePages = Math.ceil(filteredDueStudents.length / dueItemsPerPage) || 1;
  const paginatedDueStudents = useMemo(() => {
    const start = (dueCurrentPage - 1) * dueItemsPerPage;
    return filteredDueStudents.slice(start, start + dueItemsPerPage);
  }, [filteredDueStudents, dueCurrentPage, dueItemsPerPage]);

  const hasActiveDueFilters = Boolean(
    dueMonthFilter !== currentMonthName ||
    dueSubjectFilter !== 'All' ||
    dueCardTypeFilter !== 'All' ||
    dueStatusFilter !== 'All' ||
    dueSearchTerm.trim()
  );

  const handleCollectDueFee = (dueItem) => {
    handleStudentSuggestionSelect(dueItem.student);
    setFormData(prev => ({
      ...prev,
      selectedMonths: [dueItem.targetMonth]
    }));
    setShowRecordForm(true);
    window.scrollTo({ top: 380, behavior: 'smooth' });
    toastSuccess(`Form ready for ${dueItem.studentName} (${dueItem.targetMonth})`);
  };

  const handleGenerateDueReport = (format = 'pdf') => {
    if (!filteredDueStudents.length) {
      showWarning('No Due Students', 'No students found matching current filters to generate report.');
      return;
    }

    const headers = [
      'Student ID',
      'Student Name',
      'Mobile',
      'Guardian Phone',
      'Card Type',
      'Subjects',
      'Monthly Fee (LKR)',
      'Due Month',
      'Status'
    ];

    const rows = filteredDueStudents.map(item => [
      item.studentId,
      item.studentName,
      item.mobile || '-',
      item.guardianTelephone || '-',
      item.cardType,
      item.enrolledSubjects.map(s => s.name).join(', ') || '-',
      `LKR ${Number(item.monthlyFee).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      item.targetMonth,
      item.dueStatus
    ]);

    const reportConfig = {
      title: `Monthly Class Fee Due Students Report - ${dueMonthFilter}`,
      subtitle: `Educo Institute • Outstanding Monthly Class Fees for ${dueMonthFilter}`,
      filename: `due-students-${dueMonthFilter.toLowerCase()}-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      orientation: 'landscape',
      filterInfo: [
        { label: 'Target Month', value: dueMonthFilter },
        ...(dueSubjectFilter !== 'All' ? [{ label: 'Subject Filter', value: dueSubjectFilter }] : []),
        ...(dueCardTypeFilter !== 'All' ? [{ label: 'Card Filter', value: dueCardTypeFilter }] : []),
        ...(dueStatusFilter !== 'All' ? [{ label: 'Due Status', value: dueStatusFilter }] : []),
        ...(dueSearchTerm ? [{ label: 'Search Query', value: dueSearchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Due Students', value: filteredDueStudents.length },
        { label: 'Total Due (LKR)', value: `LKR ${totalDueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' },
        { label: 'Settled Students', value: paidCountForMonth, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Due students Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Due students PDF report downloaded successfully');
    }
  };

  return (
    <div className="payment-page">
      <Sidebar />
      <div className="payment-main-content">
        <Topbar userName={userName} />
        <div className="payment-container">
          {/* ==========================================================================
              1. PAGE HEADER (Breadcrumb + Title + Subtitle)
              ========================================================================== */}
          <div className="payment-page-header">
            <div className="payment-header-left">
              <h1 className="payment-page-title">Fee Payments</h1>
              <p className="payment-page-subtitle">
                Record student fees, track collections, view status breakdown, and generate financial reports.
              </p>
            </div>

            <div className="payment-header-right">
              <ReportDropdown
                label="Generate Report"
                className="report-btn-outlined"
                onDownloadPdf={activeMainTab === 'due' ? () => handleGenerateDueReport('pdf') : () => handleGenerateReport('pdf')}
                onDownloadExcel={activeMainTab === 'due' ? () => handleGenerateDueReport('excel') : () => handleGenerateReport('excel')}
                disabled={activeMainTab === 'due' ? filteredDueStudents.length === 0 : filteredPayments.length === 0}
              />
              <button 
                type="button"
                className={`btn-cards-header-action ${showInstituteCardsSection ? 'is-active' : ''}`} 
                onClick={() => setShowInstituteCardsSection(prev => !prev)}
                title="Manage official institute corporate bank cards"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="btn-cards-svg-icon">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
                <span>{showInstituteCardsSection ? 'Hide Institute Cards' : '+ Add / View Institute Cards'}</span>
              </button>
              <button
                type="button"
                className="add-payment-btn-gradient"
                onClick={() => setShowRecordForm(prev => !prev)}
                title="Toggle Record Payment Form"
              >
                <span className="btn-icon">{showRecordForm ? '−' : '+'}</span>
                <span>{showRecordForm ? 'Hide Payment Form' : 'Add Monthly Class Fee'}</span>
              </button>
            </div>
          </div>

          {/* Institute Bank Cards Showcase Section (Toggled by Header Button) */}
          {showInstituteCardsSection && (
            <div className="payment-institute-cards-section">
              <div className="cards-section-header-row">
                <div className="cards-header-title-box">
                  <div className="cards-header-icon-wrap">💳</div>
                  <div>
                    <div className="cards-title-with-pill">
                      <h3 className="cards-section-main-title">Institute Bank Cards</h3>
                      <span className="cards-count-pill">{instituteCards.length} Cards</span>
                    </div>
                    <p className="cards-section-desc">
                      Official corporate bank cards registered for Educo Institute student payment handling and fee collection terminals
                    </p>
                  </div>
                </div>
                <div className="cards-header-actions-right">
                  <button
                    type="button"
                    className="btn-add-card-primary"
                    onClick={() => setShowAddCardModal(true)}
                  >
                    <span className="btn-add-plus">+</span>
                    <span>Add Institute Card</span>
                  </button>
                  <button
                    type="button"
                    className="btn-close-cards-bar"
                    onClick={() => setShowInstituteCardsSection(false)}
                    title="Close Cards Section"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="institute-cards-carousel page-showcase-carousel">
                {instituteCards.map((card) => (
                  <div
                    key={card._id}
                    className={`institute-card-widget color-${card.cardColor || 'blue'}`}
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        paymentMethod: 'Card',
                        cardId: card._id,
                        cardName: card.cardLabel,
                        cardLast4: card.cardLast4,
                        bankName: card.bankName
                      }));
                      setShowRecordForm(true);
                    }}
                    title={`Click to record a fee with ${card.cardLabel}`}
                  >
                    <div className="card-widget-glass-overlay" />
                    <div className="card-widget-top">
                      <div className="card-bank-info">
                        <span className="card-bank-ico">🏦</span>
                        <span className="card-bank-title">{card.bankName}</span>
                      </div>
                      <div className={`card-network-badge net-${(card.cardType || 'visa').toLowerCase().replace(/\s+/g, '')}`}>
                        {card.cardType}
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
                        <span className="last4-highlight">{card.cardLast4}</span>
                      </div>
                    </div>

                    <div className="card-widget-bottom">
                      <div className="card-holder-info">
                        <span className="card-info-lbl">CARDHOLDER / LABEL</span>
                        <span className="card-holder-name" title={card.cardLabel}>
                          {card.cardLabel || card.cardHolder || 'EDUCO INSTITUTE'}
                        </span>
                      </div>
                      <div className="card-expiry-info">
                        <span className="card-info-lbl">EXPIRES</span>
                        <span className="card-expiry-val">{card.expiry || '12/28'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn-delete-card-mini"
                      title="Remove this card"
                      onClick={(e) => handleDeleteCard(e, card._id, card.cardLabel)}
                    >
                      🗑
                    </button>
                  </div>
                ))}

                <div
                  className="institute-card-add-slot"
                  onClick={() => setShowAddCardModal(true)}
                  title="Add new institute bank card"
                >
                  <div className="add-slot-circle">+</div>
                  <span className="add-slot-text">Add Another Card</span>
                  <span className="add-slot-hint">Visa, MasterCard, BOC, Sampath...</span>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================================================
              2. SUMMARY CARDS ROW (4 Cards: Total Collected, Pending Amount, Paid Records, Total Records)
              ========================================================================== */}
          <div className="payment-summary-cards">
            {/* Card 1: Total Collected */}
            <div 
              className={`summary-metric-card ${activeMainTab === 'records' ? 'active-metric-card' : ''}`}
              onClick={() => setActiveMainTab('records')}
              style={{ cursor: 'pointer' }}
              title="Click to view payment records"
            >
              <div className="summary-icon-badge green">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Total Collected</span>
                <span className="summary-metric-value">
                  LKR {totalCollectedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Card 2: Pending Amount */}
            <div 
              className={`summary-metric-card ${activeMainTab === 'due' ? 'active-metric-card' : ''}`}
              onClick={() => setActiveMainTab('due')}
              style={{ cursor: 'pointer' }}
              title="Click to view monthly fee due students"
            >
              <div className="summary-icon-badge amber">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Pending Dues</span>
                <span className="summary-metric-value">
                  LKR {totalPendingAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Card 3: Paid Records */}
            <div 
              className="summary-metric-card"
              onClick={() => {
                setActiveMainTab('records');
                setStatusFilter('Paid');
              }}
              style={{ cursor: 'pointer' }}
              title="Click to filter paid records"
            >
              <div className="summary-icon-badge sky">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0369a1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Paid Records</span>
                <span className="summary-metric-value">{totalPaidCount}</span>
              </div>
            </div>

            {/* Card 4: Total Records */}
            <div 
              className={`summary-metric-card ${activeMainTab === 'records' ? 'active-metric-card' : ''}`}
              onClick={() => {
                setActiveMainTab('records');
                setStatusFilter('All');
              }}
              style={{ cursor: 'pointer' }}
              title="Click to view all payment records"
            >
              <div className="summary-icon-badge purple">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7e22ce" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Total Records</span>
                <span className="summary-metric-value">{totalRecordsCount}</span>
              </div>
            </div>
          </div>

          {/* ==========================================================================
              3. RECORD PAYMENT CARD (Search Student, Enrolled Subjects, Months, Amount, Submit)
              ========================================================================== */}
          {showRecordForm && (
            <div className="payment-record-card">
              <div className="payment-record-header">
                <div className="record-header-title">
                  <div className="record-header-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0369a1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  </div>
                  <div>
                    <h2>Record Student Monthly Class Fee</h2>
                    <p>Search a student to view enrolled subjects, auto-calculate monthly fee, select months, and record payment.</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="payment-form">
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                {/* Row 1: Student Search Autocomplete & Card Type */}
                <div className="form-grid-two">
                  <div className="form-group">
                    <label htmlFor="studentSearch">
                      Search Student (Name or ID) <span className="required-star">*</span>
                    </label>
                    <div className="student-search-container">
                      <div className="student-search-input-wrapper">
                        <span className="search-input-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                          </svg>
                        </span>
                        <input
                          type="text"
                          id="studentSearch"
                          placeholder="Search by student ID (e.g. ID0001) or name..."
                          value={studentSearchInput}
                          onChange={handleStudentSearchChange}
                          autoComplete="off"
                          required
                        />
                        {studentSearchInput && (
                          <button
                            type="button"
                            className="search-clear-inline-btn"
                            onClick={() => {
                              setStudentSearchInput('');
                              setSelectedStudent(null);
                              setStudentSuggestions([]);
                              setShowSuggestions(false);
                              setFormData(prev => ({ ...prev, studentId: '', selectedSubjects: [] }));
                              setMonthlyClassFeeInput('');
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Autocomplete Suggestions */}
                      {showSuggestions && studentSuggestions.length > 0 && (
                        <div className="student-suggestions-dropdown">
                          <div className="suggestions-header">Matching Students ({studentSuggestions.length})</div>
                          {studentSuggestions.map((stu) => (
                            <div
                              key={stu._id}
                              className="suggestion-item"
                              onClick={() => handleStudentSuggestionSelect(stu)}
                            >
                              <span className="suggestion-badge">{stu.studentId}</span>
                              <div className="suggestion-details">
                                <span className="suggestion-name">{stu.name}</span>
                                <span className="suggestion-email">{stu.email || stu.phone || stu.grade || 'Student'}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="paymentCardType">Card Type</label>
                    <select
                      id="paymentCardType"
                      name="cardType"
                      value={formData.cardType}
                      onChange={handleInputChange}
                    >
                      <option value="Full Card">Full Card (100% Fee)</option>
                      <option value="Half Card">Half Card (50% Fee)</option>
                      <option value="Free Card">Free Card (100% Free)</option>
                    </select>
                  </div>
                </div>

                {/* Selected Student Preview Card */}
                {selectedStudent && (
                  <div className="student-info-card">
                    <div className="student-info-top">
                      <div className="student-avatar-badge" style={{ overflow: 'hidden', position: 'relative' }}>
                        {selectedStudent.profileImage ? (
                          <img
                            src={getImageUrl(selectedStudent.profileImage)}
                            alt={selectedStudent.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextElementSibling) {
                                e.currentTarget.nextElementSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <span style={{ display: selectedStudent.profileImage ? 'none' : 'flex' }}>
                          {selectedStudent.name?.slice(0, 2).toUpperCase() || 'ST'}
                        </span>
                      </div>
                      <div className="student-primary-meta">
                        <span className="student-card-name">{selectedStudent.name}</span>
                        <span className="student-card-id">{selectedStudent.studentId}</span>
                      </div>
                      <span className="student-grade-pill">{selectedStudent.grade || 'Active'}</span>
                    </div>
                    <div className="student-info-grid">
                      <div className="meta-item">
                        <span className="meta-label">Email:</span>
                        <span className="meta-value">{selectedStudent.email || 'N/A'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Phone:</span>
                        <span className="meta-value">{selectedStudent.phone || 'N/A'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Registered Card:</span>
                        <span className="meta-value fee-highlight">{selectedStudent.cardType || 'Full Card'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Total Monthly Rate:</span>
                        <span className="meta-value fee-highlight-bold">
                          LKR {Number(monthlyClassFeeInput || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Row 2: Enrolled Subjects Selection */}
                {selectedStudent && (
                  <div className="form-group subjects-selection">
                    <label>
                      Select Class Subject(s) <span className="required-star">*</span>
                    </label>
                    {studentSubjects.length > 0 ? (
                      <div className="subjects-checkbox-list">
                        {studentSubjects.map((sub) => {
                          const isChecked = formData.selectedSubjects.includes(String(sub._id));
                          const effectivePrice = sub.studentPrice !== undefined ? sub.studentPrice : (sub.price || 0);
                          return (
                            <label key={sub._id} className="subject-checkbox-item">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleSubjectToggle(String(sub._id))}
                              />
                              <div className="subject-item-label">
                                <span className="subject-item-title">{sub.name}</span>
                                <span className="subject-item-price">LKR {Number(effectivePrice).toLocaleString()}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="input-helper-text" style={{ color: '#d97706' }}>
                        No enrolled subjects found for this student. You can enter the fee manually below.
                      </p>
                    )}
                  </div>
                )}

                {/* Row 3: Month Multi-Select Picker */}
                <div className="form-group">
                  <PaymentMonthPicker
                    selectedMonths={formData.selectedMonths}
                    onChange={(months) => setFormData(prev => ({ ...prev, selectedMonths: months }))}
                    monthlyFee={monthlyClassFeeInput}
                  />
                </div>

                {/* Row 4: Monthly Fee Input & Live Total Box */}
                <div className="form-grid-two">
                  <div className="form-group">
                    <label htmlFor="monthlyClassFee">
                      Monthly Class Fee (LKR) <span className="required-star">*</span>
                    </label>
                    <div className="fee-input-wrapper">
                      <span className="fee-currency-prefix">LKR</span>
                      <input
                        type="number"
                        id="monthlyClassFee"
                        name="monthlyClassFee"
                        placeholder="0.00"
                        value={monthlyClassFeeInput}
                        onChange={(e) => setMonthlyClassFeeInput(e.target.value)}
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Total Payment Amount</label>
                    <div className="total-amount-summary-box">
                      <span className="total-summary-label">
                        Calculated Total ({formData.selectedMonths.length} Month{formData.selectedMonths.length === 1 ? '' : 's'}):
                      </span>
                      <span className="total-summary-value">
                        LKR {Number(totalFee || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 5: Payment Method & Date */}
                <div className="form-grid-two">
                  <div className="form-group">
                    <label htmlFor="paymentMethodSelect">
                      Payment Method <span className="required-star">*</span>
                    </label>
                    <select
                      id="paymentMethodSelect"
                      name="paymentMethod"
                      value={formData.paymentMethod}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">-- Select Payment Method --</option>
                      {paymentMethods.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="paymentDateInput">
                      Payment Date <span className="required-star">*</span>
                    </label>
                    <input
                      type="date"
                      id="paymentDateInput"
                      name="paymentDate"
                      value={formData.paymentDate}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                {/* Optional Institute Card Picker for Card Payments */}
                {formData.paymentMethod === 'Card' && (
                  <div className="payment-card-selection-box" style={{ marginTop: '0.5rem', marginBottom: '1rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '12px', border: '1.5px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>
                        💳 Select Processing Terminal / Institute Card:
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAddCardModal(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary, #0369a1)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        + Add New Card
                      </button>
                    </div>
                    <div className="institute-cards-carousel" style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.35rem' }}>
                      {instituteCards.map(card => (
                        <div
                          key={card._id}
                          className={`institute-card-widget compact color-${card.cardColor || 'blue'} ${formData.cardId === card._id ? 'is-selected' : ''}`}
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              cardId: card._id,
                              cardName: card.cardLabel,
                              cardLast4: card.cardLast4,
                              bankName: card.bankName
                            }));
                          }}
                          style={{ cursor: 'pointer', flexShrink: 0 }}
                          title={`Select ${card.cardLabel}`}
                        >
                          {formData.cardId === card._id && <span className="card-active-indicator">SELECTED ✓</span>}
                          <div className="card-widget-top">
                            <span className="card-bank-title">{card.bankName}</span>
                            <span className="card-network-badge">{card.cardType || 'Visa'}</span>
                          </div>
                          <div className="card-widget-middle">
                            <span className="last4-highlight">•••• {card.cardLast4}</span>
                          </div>
                          <div className="card-widget-bottom">
                            <span className="card-holder-name">{card.cardLabel}</span>
                            <span className="card-expiry-val">{card.expiry}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {formData.cardName && (
                      <div className="selected-card-banner compact" style={{ marginTop: '0.6rem' }}>
                        <div className="banner-left">
                          <span className="banner-check">✓</span>
                          <span>Card selected: <strong>{formData.cardName}</strong> (•••• {formData.cardLast4} - {formData.bankName})</span>
                        </div>
                        <button
                          type="button"
                          className="btn-clear-selected-card"
                          onClick={() => setFormData(prev => ({ ...prev, cardId: '', cardName: '', cardLast4: '', bankName: '' }))}
                        >
                          Change
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Form Actions */}
                <div className="form-actions">
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={loading || !selectedStudent || !formData.paymentMethod || !formData.paymentDate}
                  >
                    {loading ? 'Recording Payment...' : `Record Fee Payment (LKR ${Number(totalFee || 0).toLocaleString()})`}
                  </button>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setFormData({
                        studentId: '',
                        selectedSubjects: [],
                        selectedMonths: getCurrentMonthList(),
                        paymentMethod: '',
                        paymentDate: '',
                        cardType: 'Full Card'
                      });
                      setSelectedStudent(null);
                      setStudentSearchInput('');
                      setMonthlyClassFeeInput('');
                      setTotalFee(0);
                      setError('');
                      setSuccess('');
                    }}
                  >
                    Clear Form
                  </button>
                </div>
              </form>
            </div>
          )}
          {/* Main Navigation Tabs */}
          <div className="payment-tabs-container">
            <div className="payment-page-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeMainTab === 'records'}
                className={`payment-tab-btn ${activeMainTab === 'records' ? 'active' : ''}`}
                onClick={() => setActiveMainTab('records')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>Payment Records</span>
                <span className="payment-tab-badge">{payments.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMainTab === 'due'}
                className={`payment-tab-btn ${activeMainTab === 'due' ? 'active' : ''}`}
                onClick={() => setActiveMainTab('due')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>Monthly Fee Due Students</span>
                <span className={`payment-tab-badge payment-tab-badge-warning ${allDueStudents.length > 0 ? 'has-dues' : ''}`}>
                  {allDueStudents.length}
                </span>
              </button>
            </div>
          </div>

          {activeMainTab === 'records' ? (
            <div className="payments-list-section">
            <div className="payments-list-header-modern">
              <div className="records-title-group">
                <div className="records-title-top">
                  <h2>Payment Records</h2>
                  <span className="records-total-badge">{filteredPayments.length} records</span>
                </div>
                <p className="records-title-desc">
                  Browse, filter, and manage historical transactions across all students.
                </p>
              </div>
            </div>

            {/* Toolbar: Dropdown Filters + Date Filter + Search Box + Generate Report Button */}
            <div className="payments-toolbar">
              <div className="toolbar-filters-left">
                {/* 1. Status Dropdown */}
                <div className="filter-item status-filter-item">
                  <label htmlFor="paymentStatusFilter">Status:</label>
                  <ThemeSelect
                    id="paymentStatusFilter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className={`status-filter-select ${statusFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Status ({statusCounts.all})</option>
                    <option value="Paid">Paid ({statusCounts.paid})</option>
                    <option value="Unpaid">Unpaid / Pending ({statusCounts.unpaid})</option>
                  </ThemeSelect>
                </div>

                {/* 2. Fee Type Dropdown */}
                <div className="filter-item fee-type-filter-item">
                  <label htmlFor="paymentFeeTypeFilter">Fee Type:</label>
                  <ThemeSelect
                    id="paymentFeeTypeFilter"
                    value={feeTypeFilter}
                    onChange={(e) => setFeeTypeFilter(e.target.value)}
                    className={`status-filter-select fee-type-filter-select ${feeTypeFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Fee Types ({feeTypeCounts.all})</option>
                    <option value="Monthly Fee">Monthly Fee ({feeTypeCounts.monthly})</option>
                    <option value="Admission Fee">Admission Fee ({feeTypeCounts.admission})</option>
                    <option value="Admission & Monthly Fee">Admission & Monthly Fee ({feeTypeCounts.admissionAndMonthly})</option>
                    <option value="ID card fee">ID Card Fee ({feeTypeCounts.idCard})</option>
                  </ThemeSelect>
                </div>

                {/* 3. Card Dropdown */}
                <div className="filter-item card-filter-item">
                  <label htmlFor="paymentCardTypeFilter">Card:</label>
                  <ThemeSelect
                    id="paymentCardTypeFilter"
                    value={cardTypeFilter}
                    onChange={(e) => setCardTypeFilter(e.target.value)}
                    className={`status-filter-select card-filter-select ${cardTypeFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Cards ({cardTypeCounts.all})</option>
                    <option value="Full Card">Full Card ({cardTypeCounts.fullCard})</option>
                    <option value="Half Card">Half Card ({cardTypeCounts.halfCard})</option>
                    <option value="Free Card">Free Card ({cardTypeCounts.freeCard})</option>
                  </ThemeSelect>
                </div>

                {/* 4. Subject Dropdown */}
                <div className="filter-item subject-filter-item">
                  <label htmlFor="paymentSubjectFilter">Subject:</label>
                  <ThemeSelect
                    id="paymentSubjectFilter"
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className={`status-filter-select subject-filter-select ${subjectFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Subjects ({subjectFilterOptions.length > 1 ? subjectFilterOptions.length - 1 : 'Any'})</option>
                    {subjectFilterOptions.filter(s => s !== 'All').map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 5. Month Dropdown */}
                <div className="filter-item month-filter-item">
                  <label htmlFor="paymentMonthFilter">Month:</label>
                  <ThemeSelect
                    id="paymentMonthFilter"
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    className={`status-filter-select month-filter-select ${monthFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Months</option>
                    {ALL_MONTHS.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 6. Payment Method Dropdown */}
                <div className="filter-item method-filter-item">
                  <label htmlFor="paymentMethodFilter">Method:</label>
                  <ThemeSelect
                    id="paymentMethodFilter"
                    value={methodFilter}
                    onChange={(e) => setMethodFilter(e.target.value)}
                    className={`status-filter-select method-filter-select ${methodFilter !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Methods ({paymentMethodOptions.length > 1 ? paymentMethodOptions.length - 1 : 'Any'})</option>
                    {paymentMethodOptions.filter(m => m !== 'All').map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* 7. Payment Date Filter */}
                <div className="filter-item date-filter-item">
                  <label htmlFor="paymentDateFilter">Date:</label>
                  <div className="filter-date-input-wrap">
                    <input
                      type="date"
                      id="paymentDateFilter"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className={`payment-date-filter-input ${dateFilter ? 'active-filter' : ''}`}
                    />
                    {dateFilter && (
                      <button
                        type="button"
                        className="payment-date-clear-btn"
                        onClick={() => setDateFilter('')}
                        title="Clear date filter"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {/* Reset Filters button if any filter is active */}
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="toolbar-reset-filters-btn"
                    onClick={handleResetFilters}
                    title="Reset all filters"
                  >
                    ✕ Reset
                  </button>
                )}
              </div>

              <div className="toolbar-actions-right">
                <div className="payments-search-wrapper">
                  <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by student ID, name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="payments-search-input"
                  />
                  {searchTerm && (
                    <button className="clear-search-btn" onClick={() => setSearchTerm('')} title="Clear search">
                      &times;
                    </button>
                  )}
                </div>

                <ReportDropdown
                  onDownloadPdf={() => handleGenerateReport('pdf')}
                  onDownloadExcel={() => handleGenerateReport('excel')}
                  disabled={filteredPayments.length === 0}
                  className="report-btn-gradient"
                />
              </div>
            </div>

            {/* Active Filter Strip */}
            {hasActiveFilters && (
              <div className="active-filter-strip">
                <div className="active-filter-info">
                  <span>Showing <strong>{filteredPayments.length}</strong> of <strong>{payments.length}</strong> records</span>
                  {statusFilter !== 'All' && (
                    <span className={`filter-active-tag ${statusFilter.toLowerCase()}`}>
                      Status: {statusFilter === 'Unpaid' ? 'Unpaid / Pending' : 'Paid'}
                      <button type="button" onClick={() => setStatusFilter('All')} title="Remove status filter">&times;</button>
                    </span>
                  )}
                  {feeTypeFilter !== 'All' && (
                    <span className={`filter-active-tag fee-type ${feeTypeFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                      Fee Type: {feeTypeFilter}
                      <button type="button" onClick={() => setFeeTypeFilter('All')} title="Remove fee type filter">&times;</button>
                    </span>
                  )}
                  {cardTypeFilter !== 'All' && (
                    <span className={`filter-active-tag card-type ${cardTypeFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                      Card: {cardTypeFilter}
                      <button type="button" onClick={() => setCardTypeFilter('All')} title="Remove card type filter">&times;</button>
                    </span>
                  )}
                  {subjectFilter !== 'All' && (
                    <span className="filter-active-tag subject-tag">
                      Subject: {subjectFilter}
                      <button type="button" onClick={() => setSubjectFilter('All')} title="Remove subject filter">&times;</button>
                    </span>
                  )}
                  {monthFilter !== 'All' && (
                    <span className="filter-active-tag month-tag">
                      Month: {monthFilter}
                      <button type="button" onClick={() => setMonthFilter('All')} title="Remove month filter">&times;</button>
                    </span>
                  )}
                  {methodFilter !== 'All' && (
                    <span className="filter-active-tag method-tag">
                      Method: {methodFilter}
                      <button type="button" onClick={() => setMethodFilter('All')} title="Remove method filter">&times;</button>
                    </span>
                  )}
                  {dateFilter && (
                    <span className="filter-active-tag date-filter">
                      Date: {dateFilter}
                      <button type="button" onClick={() => setDateFilter('')} title="Remove date filter">&times;</button>
                    </span>
                  )}
                  {searchTerm && (
                    <span className="filter-active-tag search">
                      Search: "{searchTerm}"
                      <button type="button" onClick={() => setSearchTerm('')} title="Clear search">&times;</button>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="clear-all-filters-btn"
                  onClick={handleResetFilters}
                  title="Clear all active filters"
                >
                  Clear Filters
                </button>
              </div>
            )}

            {/* Table or Empty States */}
            {fetchingPayments && payments.length === 0 ? (
              <div className="payment-loading-state">
                <div className="loading-spinner-circle"></div>
                <p>Loading financial payment records...</p>
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className="no-payments">
                <div className="empty-state-icon">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                </div>
                <h3>No Payment Records Found</h3>
                <p>
                  {hasActiveFilters
                    ? `No payment records matched your search "${searchTerm || ''}" and active filters.`
                    : 'No payments have been recorded yet in the system.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="reset-filters-btn"
                    onClick={handleResetFilters}
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="payments-table-container">
                  <table className="payments-table">
                    <thead>
                      <tr>
                        <th>Student ID</th>
                        <th>Student Name</th>
                        <th>Subjects</th>
                        <th>Card Type</th>
                        <th>Fee Type</th>
                        <th className="align-right">Adm. Fee</th>
                        <th className="align-right">Monthly Fee</th>
                        <th className="align-right">Total Amount</th>
                        <th>Month</th>
                        <th>Method</th>
                        <th>Payment Date</th>
                        <th>Status</th>
                        <th className="align-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPayments.map((payment) => {
                        const admFee = payment.admissionFee !== undefined ? Number(payment.admissionFee) : 0;
                        const monFee = payment.monthlyFee !== undefined ? Number(payment.monthlyFee) : (admFee === 0 ? Number(payment.totalAmount || 0) : 0);
                        const pType = getPaymentFeeType(payment);
                        const cardTypeVal = getPaymentCardType(payment);
                        const statusVal = payment.paymentStatus || 'Paid';
                        const studentIdStr = payment.studentIdNumber || (payment.studentId?.studentId);
                        const studentName = payment.studentId?.name;

                        return (
                          <tr key={payment._id}>
                            <td>
                              <span className="student-id-badge">
                                {studentIdStr || '—'}
                              </span>
                            </td>
                            <td>
                              <div className="student-name-cell">
                                <span className="student-name-text">
                                  {studentName || <span className="muted-dash">—</span>}
                                </span>
                              </div>
                            </td>
                            <td>
                              {pType === 'ID card fee' ? (
                                <span className="subject-tag id-card-service-tag">💳 Student ID Card</span>
                              ) : payment.subjects && payment.subjects.length > 0 ? (
                                <div className="subjects-list">
                                  {payment.subjects.map((subject, idx) => (
                                    <span key={idx} className="subject-tag">
                                      {typeof subject === 'object' ? subject.name : 'Unknown'}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                payment.studentId?.subject ? (
                                  <div className="subjects-list">
                                    {payment.studentId.subject.split(',').map((s, idx) => (
                                      <span key={idx} className="subject-tag">{s.trim()}</span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="muted-dash">—</span>
                                )
                              )}
                            </td>
                            <td>
                              <span className={`payment-card-badge ${cardTypeVal.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                                <span className="card-badge-dot"></span>
                                {cardTypeVal}
                              </span>
                            </td>
                            <td>
                              <span className={`fee-type-badge ${pType.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                                {pType}
                              </span>
                            </td>
                            <td className="fee-adm-cell align-right">
                              {admFee > 0 ? `LKR ${admFee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : <span className="muted-dash">—</span>}
                            </td>
                            <td className="fee-mon-cell align-right">
                              {monFee > 0 ? `LKR ${monFee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : <span className="muted-dash">—</span>}
                            </td>
                            <td className="amount-cell align-right">
                              <span className="total-amount-val">
                                LKR {Number(payment.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </td>
                            <td>
                              <span className="month-label">{payment.month || <span className="muted-dash">—</span>}</span>
                            </td>
                            <td>
                              <span className="payment-method-chip">{payment.paymentMethod || 'Cash'}</span>
                            </td>
                            <td>
                              <span className="payment-date-text">
                                {payment.paymentDate
                                  ? new Date(payment.paymentDate).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric'
                                    })
                                  : <span className="muted-dash">—</span>}
                              </span>
                            </td>
                            <td>
                              <span className={`payment-status-badge ${statusVal.toLowerCase()}`}>
                                <span className={`status-dot ${statusVal.toLowerCase()}`}></span>
                                {statusVal}
                              </span>
                            </td>
                            <td>
                              <div className="payment-actions">
                                <button
                                  type="button"
                                  className="edit-payment-btn"
                                  onClick={() => handleEdit(payment)}
                                  title="Edit Payment"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="delete-payment-btn"
                                  onClick={() => handleDelete(payment._id)}
                                  title="Delete Payment"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer with Showing X of Y and Pagination */}
                <div className="payment-table-footer">
                  <div className="table-footer-info">
                    Showing <strong>{Math.min((currentPage - 1) * itemsPerPage + 1, filteredPayments.length)}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredPayments.length)}</strong> of <strong>{filteredPayments.length}</strong> records
                  </div>
                  {totalPages > 1 && (
                    <div className="table-footer-pagination">
                      <button
                        type="button"
                        className="pagination-btn"
                        onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                        disabled={currentPage === 1}
                      >
                        ‹ Previous
                      </button>
                      <div className="pagination-pages">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            type="button"
                            className={`pagination-page-number ${currentPage === page ? 'active' : ''}`}
                            onClick={() => setCurrentPage(page)}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="pagination-btn"
                        onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                        disabled={currentPage === totalPages}
                      >
                        Next ›
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          ) : (
            <div className="payments-list-section due-students-section">
              <div className="payments-list-header-modern">
                <div className="records-title-group">
                  <div className="records-title-top">
                    <h2>Monthly Class Fee Due Students</h2>
                    <span className="records-total-badge" style={{ background: '#fee2e2', color: '#dc2626', borderColor: '#fecaca' }}>
                      {filteredDueStudents.length} due
                    </span>
                  </div>
                  <p className="records-title-desc">
                    Students with pending or unpaid monthly class fees for <strong>{dueMonthFilter}</strong>.
                  </p>
                </div>
              </div>

              {/* Due Students Mini Stats Bar */}
              <div className="due-students-stats-bar">
                <div className="due-stat-box">
                  <div className="due-stat-icon red">⚠️</div>
                  <div className="due-stat-info">
                    <span className="due-stat-label">Due Students</span>
                    <span className="due-stat-value">{filteredDueStudents.length}</span>
                  </div>
                </div>
                <div className="due-stat-box">
                  <div className="due-stat-icon amber">💰</div>
                  <div className="due-stat-info">
                    <span className="due-stat-label">Total Outstanding</span>
                    <span className="due-stat-value">LKR {totalDueAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <div className="due-stat-box">
                  <div className="due-stat-icon blue">📅</div>
                  <div className="due-stat-info">
                    <span className="due-stat-label">Target Month</span>
                    <span className="due-stat-value">{dueMonthFilter}</span>
                  </div>
                </div>
                <div className="due-stat-box">
                  <div className="due-stat-icon green">✅</div>
                  <div className="due-stat-info">
                    <span className="due-stat-label">Settled Students</span>
                    <span className="due-stat-value">{paidCountForMonth} Paid</span>
                  </div>
                </div>
              </div>

              {/* Toolbar */}
              <div className="payments-toolbar">
                <div className="toolbar-filters-left">
                  {/* Month Selector */}
                  <div className="filter-item month-filter-item">
                    <label htmlFor="dueMonthFilterSelect">Month:</label>
                    <ThemeSelect
                      id="dueMonthFilterSelect"
                      value={dueMonthFilter}
                      onChange={(e) => {
                        setDueMonthFilter(e.target.value);
                        setDueCurrentPage(1);
                      }}
                      className="status-filter-select active-filter"
                    >
                      {ALL_MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m} {m === currentMonthName ? '(Current)' : ''}
                        </option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* Subject Filter */}
                  <div className="filter-item subject-filter-item">
                    <label htmlFor="dueSubjectFilterSelect">Subject:</label>
                    <ThemeSelect
                      id="dueSubjectFilterSelect"
                      value={dueSubjectFilter}
                      onChange={(e) => {
                        setDueSubjectFilter(e.target.value);
                        setDueCurrentPage(1);
                      }}
                      className={`status-filter-select ${dueSubjectFilter !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Subjects ({subjects.length})</option>
                      {subjects.map((s) => (
                        <option key={s._id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* Card Type Filter */}
                  <div className="filter-item card-filter-item">
                    <label htmlFor="dueCardTypeFilterSelect">Card:</label>
                    <ThemeSelect
                      id="dueCardTypeFilterSelect"
                      value={dueCardTypeFilter}
                      onChange={(e) => {
                        setDueCardTypeFilter(e.target.value);
                        setDueCurrentPage(1);
                      }}
                      className={`status-filter-select ${dueCardTypeFilter !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Cards</option>
                      <option value="Full Card">Full Card</option>
                      <option value="Half Card">Half Card</option>
                    </ThemeSelect>
                  </div>

                  {/* Due Status Filter */}
                  <div className="filter-item status-filter-item">
                    <label htmlFor="dueStatusFilterSelect">Status:</label>
                    <ThemeSelect
                      id="dueStatusFilterSelect"
                      value={dueStatusFilter}
                      onChange={(e) => {
                        setDueStatusFilter(e.target.value);
                        setDueCurrentPage(1);
                      }}
                      className={`status-filter-select ${dueStatusFilter !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Dues</option>
                      <option value="Not Paid">Not Paid</option>
                      <option value="Pending">Payment Pending</option>
                    </ThemeSelect>
                  </div>

                  {/* Reset */}
                  {hasActiveDueFilters && (
                    <button
                      type="button"
                      className="toolbar-reset-filters-btn"
                      onClick={handleResetDueFilters}
                      title="Reset all filters to default"
                    >
                      ✕ Reset
                    </button>
                  )}
                </div>

                <div className="toolbar-actions-right">
                  {/* Search */}
                  <div className="payments-search-wrapper">
                    <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="text"
                      className="payments-search-input"
                      placeholder="Search ID, student, or phone..."
                      value={dueSearchTerm}
                      onChange={(e) => {
                        setDueSearchTerm(e.target.value);
                        setDueCurrentPage(1);
                      }}
                    />
                    {dueSearchTerm && (
                      <button
                        type="button"
                        className="clear-search-btn"
                        onClick={() => setDueSearchTerm('')}
                        title="Clear search"
                      >
                        &times;
                      </button>
                    )}
                  </div>

                  {/* Generate Report */}
                  <ReportDropdown
                    onSelect={handleGenerateDueReport}
                    label="Generate Report"
                    className="report-btn-gradient"
                  />
                </div>
              </div>

              {/* Due Students Table */}
              {filteredDueStudents.length === 0 ? (
                <div className="payments-empty-state">
                  <div className="empty-icon-wrap" style={{ fontSize: '3rem' }}>🎉</div>
                  <h3>No Dues for {dueMonthFilter}</h3>
                  <p>
                    {dueSearchTerm || dueSubjectFilter !== 'All' || dueCardTypeFilter !== 'All'
                      ? 'No due students matched your active search criteria.'
                      : `All enrolled students have settled their monthly class fees for ${dueMonthFilter}!`}
                  </p>
                </div>
              ) : (
                <>
                  <div className="payments-table-container">
                    <table className="payments-table">
                      <thead>
                        <tr>
                          <th className="table-th">STUDENT ID</th>
                          <th className="table-th">STUDENT NAME</th>
                          <th className="table-th">CONTACT</th>
                          <th className="table-th">SUBJECTS</th>
                          <th className="table-th">CARD TYPE</th>
                          <th className="table-th text-right">MONTHLY FEE</th>
                          <th className="table-th">DUE MONTH</th>
                          <th className="table-th">STATUS</th>
                          <th className="table-th text-center">ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedDueStudents.map((item) => (
                          <tr key={item.studentId} className="table-row">
                            <td className="table-td">
                              <span className="payment-id-pill">{item.studentId}</span>
                            </td>
                            <td className="table-td">
                              <div className="due-student-profile-cell">
                                <div className="due-student-avatar-circle" title={item.studentName}>
                                  {item.profileImage ? (
                                    <img
                                      src={getImageUrl(item.profileImage)}
                                      alt={item.studentName}
                                      className="due-student-avatar-img"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        if (e.currentTarget.nextElementSibling) {
                                          e.currentTarget.nextElementSibling.style.display = 'flex';
                                        }
                                      }}
                                    />
                                  ) : null}
                                  <span
                                    className="due-student-avatar-initials"
                                    style={{ display: item.profileImage ? 'none' : 'flex' }}
                                  >
                                    {item.studentName ? item.studentName.charAt(0).toUpperCase() : 'S'}
                                  </span>
                                </div>
                                <div className="due-student-info-col">
                                  <span className="student-name-text">{item.studentName}</span>
                                  {item.grade && <span className="guardian-sub">{item.grade}</span>}
                                </div>
                              </div>
                            </td>
                            <td className="table-td">
                              <div className="student-contact-cell">
                                {item.mobile ? (
                                  <a href={`tel:${item.mobile}`} className="student-phone-link" title="Call student">
                                    📞 {item.mobile}
                                  </a>
                                ) : (
                                  <span className="muted-dash">-</span>
                                )}
                                {item.guardianTelephone && (
                                  <span className="student-guardian-hint" title="Guardian telephone">
                                    G: {item.guardianTelephone} {item.guardianName ? `(${item.guardianName})` : ''}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="table-td">
                              <div className="subjects-list">
                                {item.enrolledSubjects && item.enrolledSubjects.length > 0 ? (
                                  item.enrolledSubjects.map((s, idx) => (
                                    <span key={s._id || idx} className="subject-tag">
                                      {s.name}
                                    </span>
                                  ))
                                ) : (
                                  <span className="muted-dash">-</span>
                                )}
                              </div>
                            </td>
                            <td className="table-td">
                              <span className={`payment-card-badge ${item.cardType === 'Half Card' ? 'half-card' : item.cardType === 'Free Card' ? 'free-card' : 'full-card'}`}>
                                <span className="card-badge-dot" />
                                {item.cardType}
                              </span>
                            </td>
                            <td className="table-td text-right">
                              <span className="fee-mon-cell">
                                LKR {Number(item.monthlyFee).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </td>
                            <td className="table-td">
                              <span className="month-label font-semibold">{item.targetMonth}</span>
                            </td>
                            <td className="table-td">
                              {item.dueStatus === 'Pending' ? (
                                <span className="status-badge status-pending">
                                  ⏳ Payment Pending
                                </span>
                              ) : (
                                <span className="status-badge status-unpaid">
                                  ⚠️ Not Paid
                                </span>
                              )}
                            </td>
                            <td className="table-td text-center">
                              <button
                                type="button"
                                className="btn-collect-due-fee"
                                onClick={() => handleCollectDueFee(item)}
                                title={`Collect fee for ${item.studentName}`}
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <line x1="12" y1="5" x2="12" y2="19" />
                                  <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                <span>Collect Fee</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="payment-table-footer">
                    <div className="pagination-info">
                      Showing <strong>{Math.min((dueCurrentPage - 1) * dueItemsPerPage + 1, filteredDueStudents.length)}</strong> to <strong>{Math.min(dueCurrentPage * dueItemsPerPage, filteredDueStudents.length)}</strong> of <strong>{filteredDueStudents.length}</strong> due students
                    </div>
                    {totalDuePages > 1 && (
                      <div className="pagination-controls">
                        <button
                          type="button"
                          className="pagination-btn"
                          onClick={() => setDueCurrentPage((p) => Math.max(p - 1, 1))}
                          disabled={dueCurrentPage === 1}
                        >
                          ‹ Prev
                        </button>
                        <div className="pagination-pages">
                          {Array.from({ length: totalDuePages }, (_, i) => i + 1).map((page) => (
                            <button
                              key={page}
                              type="button"
                              className={`pagination-page-number ${dueCurrentPage === page ? 'active' : ''}`}
                              onClick={() => setDueCurrentPage(page)}
                            >
                              {page}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="pagination-btn"
                          onClick={() => setDueCurrentPage((p) => Math.min(p + 1, totalDuePages))}
                          disabled={dueCurrentPage === totalDuePages}
                        >
                          Next ›
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Edit Payment Modal */}
          {showEditModal && editingPayment && (
            <div className="modal-overlay" onClick={() => {
              setShowEditModal(false);
              setEditingPayment(null);
              setEditFormData({
                selectedSubjects: [],
                selectedMonths: [],
                paymentMethod: '',
                paymentDate: ''
              });
              setEditTotalFee(0);
            }}>
              <div className="modal-content payment-edit-modal" onClick={(e) => e.stopPropagation()}>
                <h2>Edit Payment</h2>
                <p className="modal-subtitle">
                  Student: {editingPayment.studentId?.name || editingPayment.studentIdNumber || 'Unknown'}
                </p>
                
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                <form onSubmit={handleEditSubmit}>
                  <div className="form-group">
                    <label>Select Subjects *</label>
                    <div className="subjects-selection">
                      {getEditStudentSubjects().length === 0 ? (
                        <p className="no-subjects">No subjects available</p>
                      ) : (
                        <div className="subjects-checkbox-list">
                          {getEditStudentSubjects().map((subject) => (
                            <label key={subject._id} className="subject-checkbox-item">
                              <input
                                type="checkbox"
                                checked={editFormData.selectedSubjects.includes(subject._id)}
                                onChange={() => handleEditSubjectToggle(subject._id)}
                              />
                              <span>{subject.name} - LKR {(subject.studentPrice || subject.price || 0).toFixed(2)}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="editMonthlyClassFeeInput">Monthly Class Fee (LKR) *</label>
                    <div className="fee-input-wrapper">
                      <span className="fee-currency-prefix">LKR</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        id="editMonthlyClassFeeInput"
                        name="editMonthlyClassFeeInput"
                        value={editMonthlyClassFeeInput}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^\d.]/g, '');
                          setEditMonthlyClassFeeInput(val);
                        }}
                        placeholder="Enter monthly class fee"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Payment Month(s) *</label>
                    <PaymentMonthPicker
                      selectedMonths={editFormData.selectedMonths || []}
                      onChange={(newMonths) => {
                        setEditFormData((prev) => ({ ...prev, selectedMonths: newMonths }));
                        setError('');
                      }}
                      monthlyFee={editMonthlyClassFeeInput}
                      currency="LKR"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="editPaymentMethod">Payment Method *</label>
                    <select
                      id="editPaymentMethod"
                      name="paymentMethod"
                      value={editFormData.paymentMethod}
                      onChange={(e) => setEditFormData({ ...editFormData, paymentMethod: e.target.value })}
                      required
                    >
                      <option value="">Select Payment Method</option>
                      {paymentMethods.map((method) => (
                        <option key={method} value={method}>{method}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="editPaymentDate">Payment Date *</label>
                    <input
                      type="date"
                      id="editPaymentDate"
                      name="paymentDate"
                      value={editFormData.paymentDate}
                      onChange={(e) => setEditFormData({ ...editFormData, paymentDate: e.target.value })}
                      max={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="editPaymentCardType">Card Type *</label>
                    <select
                      id="editPaymentCardType"
                      name="cardType"
                      value={editFormData.cardType || 'Full Card'}
                      onChange={(e) => setEditFormData({ ...editFormData, cardType: e.target.value })}
                      required
                    >
                      <option value="Full Card">Full Card</option>
                      <option value="Half Card">Half Card</option>
                      <option value="Free Card">Free Card</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="editPaymentStatus">Payment Status *</label>
                    <select
                      id="editPaymentStatus"
                      name="paymentStatus"
                      value={editFormData.paymentStatus || 'Paid'}
                      onChange={(e) => setEditFormData({ ...editFormData, paymentStatus: e.target.value })}
                      required
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending / Unpaid</option>
                    </select>
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="submit-btn" disabled={loading}>
                      {loading ? 'Updating...' : 'Update Payment'}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditingPayment(null);
                        setEditFormData({
                          selectedSubjects: [],
                          selectedMonths: [],
                          paymentMethod: '',
                          paymentDate: '',
                          paymentStatus: 'Paid'
                        });
                        setEditTotalFee(0);
                        setError('');
                        setSuccess('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Add Institute Bank Card Modal */}
          {showAddCardModal && (
            <div
              className="add-card-modal-backdrop"
              onClick={() => setShowAddCardModal(false)}
            >
              <div
                className="add-card-modal-content"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="add-card-modal-header">
                  <div className="modal-title-group">
                    <div className="modal-card-icon-badge">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    </div>
                    <div>
                      <h3>Add Institute Bank Card</h3>
                      <p>Register a corporate bank debit/credit card for official institutional fee handling</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close-card-modal"
                    onClick={() => setShowAddCardModal(false)}
                    title="Close Modal"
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
                      placeholder="e.g. Educo Fee Collection Card, Terminal 1"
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
                        list="institute-banks-datalist-payment"
                        required
                      />
                      <datalist id="institute-banks-datalist-payment">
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
                          { id: 'slate', label: 'Steel Slate', hex: '#475569' }
                        ].map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className={`color-chip-choice ${newCardData.cardColor === c.id ? 'active' : ''}`}
                            style={{ backgroundColor: c.hex }}
                            title={c.label}
                            onClick={() => setNewCardData(prev => ({ ...prev, cardColor: c.id }))}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="modal-form-actions">
                    <button
                      type="button"
                      className="btn-card-cancel"
                      onClick={() => setShowAddCardModal(false)}
                      disabled={savingCard}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-card-submit"
                      disabled={savingCard}
                    >
                      {savingCard ? 'Saving Card...' : 'Save Institute Card'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;

