import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { generateExpenseSlipPdf } from '../../utils/expenseSlipGenerator';
import './ExpensesPage.css';

const API_BASE = `${API_CONFIG.API_URL}/expenses`;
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

const monthOptions = [
  'January','February','March','April','May','June','July','August','September','October','November','December'
];

const defaultForm = {
  year: '',
  month: '',
  type: '',
  price: '',
  paymentStatus: 'Paid', // 'Paid' | 'Pending'
  paymentMethod: 'Cash', // 'Cash' | 'Bank Transfer' | 'Card' | 'Online' | 'Cheque'
  paymentDate: new Date().toISOString().slice(0, 10),
  reference: '',
  notes: '',
  bankName: '',
  accountNumber: '',
  chequeNumber: '',
  chequeDate: new Date().toISOString().slice(0, 10),
  cardType: 'Visa',
  cardLast4: '',
  cardId: '',
  cardName: '',
  onlinePlatform: 'Online Banking',
  receiptNumber: '',
  payeeName: ''
};

const defaultPayModal = {
  paymentMethod: 'Cash',
  paymentDate: new Date().toISOString().slice(0, 10),
  reference: '',
  notes: '',
  bankName: '',
  accountNumber: '',
  chequeNumber: '',
  chequeDate: new Date().toISOString().slice(0, 10),
  cardType: 'Visa',
  cardLast4: '',
  cardId: '',
  cardName: '',
  onlinePlatform: 'Online Banking',
  receiptNumber: '',
  payeeName: ''
};

const ExpensesPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const { instituteName } = useSettings();
  const [bills, setBills] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(defaultForm);
  const [showTypeSuggestions, setShowTypeSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('All');
  const [payModalExpense, setPayModalExpense] = useState(null);
  const [payModalData, setPayModalData] = useState(defaultPayModal);
  const [submittingPayModal, setSubmittingPayModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeSlipMenuId, setActiveSlipMenuId] = useState(null);

  // Close slip dropdown menu on outside click or escape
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

  const handleDownloadSlip = (expense, withHeader = true) => {
    try {
      generateExpenseSlipPdf(expense, { withHeader });
      toastSuccess(`Expense voucher (${withHeader ? 'With Header' : 'Without Header'}) downloaded successfully.`);
      setActiveSlipMenuId(null);
    } catch (err) {
      console.error('Slip generation error:', err);
      showError('Download Failed', 'Could not generate expense slip PDF.');
    }
  };

  // Institute Cards State
  const [instituteCards, setInstituteCards] = useState(defaultSeedCards);
  const [showInstituteCardsSection, setShowInstituteCardsSection] = useState(false);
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

  const fetchInstituteCards = async () => {
    try {
      setLoadingCards(true);
      const token = localStorage.getItem('adminToken');
      const res = await fetch(CARDS_API, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setInstituteCards(data.data);
      }
    } catch (_) {
      // Keep seed cards fallback
    } finally {
      setLoadingCards(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(API_BASE, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) setBills(data.data);
      } catch (_) {
      } finally {
        setLoading(false);
      }
    })();

    fetchInstituteCards();
  }, []);

  // Handle selecting an institute card
  const handleSelectInstituteCard = (card, isModal = false) => {
    if (isModal) {
      setPayModalData((prev) => ({
        ...prev,
        cardId: card._id,
        cardName: card.cardLabel,
        cardType: card.cardType,
        cardLast4: card.cardLast4,
        bankName: card.bankName
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        cardId: card._id,
        cardName: card.cardLabel,
        cardType: card.cardType,
        cardLast4: card.cardLast4,
        bankName: card.bankName
      }));
    }
  };

  // Handle adding a new institute card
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
    const token = localStorage.getItem('adminToken');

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
        showSuccess('Card Saved', `"${data.data.cardLabel}" has been registered as an official institute card.`);
        setInstituteCards((prev) => [data.data, ...prev]);
        handleSelectInstituteCard(data.data, !!payModalExpense);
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
        // Fallback local save if offline
        const localDoc = {
          _id: `local-${Date.now()}`,
          ...payload
        };
        setInstituteCards((prev) => [localDoc, ...prev]);
        handleSelectInstituteCard(localDoc, !!payModalExpense);
        setShowAddCardModal(false);
        showSuccess('Card Saved Locally', `"${localDoc.cardLabel}" has been added.`);
      }
    } catch (_) {
      // Local fallback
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
      handleSelectInstituteCard(localDoc, !!payModalExpense);
      setShowAddCardModal(false);
      showSuccess('Card Added', `Card "${localDoc.cardLabel}" registered.`);
    } finally {
      setSavingCard(false);
    }
  };

  // Handle removing a card
  const handleDeleteCard = async (e, cardId, cardLabel) => {
    e.stopPropagation();
    const confirmed = await showConfirm({
      title: 'Remove Institute Card?',
      message: `Are you sure you want to remove "${cardLabel}" from the institute cards ledger?`,
      confirmText: 'Remove Card',
      confirmBtnColor: '#dc2626'
    });
    if (!confirmed) return;

    const token = localStorage.getItem('adminToken');
    try {
      if (!cardId.startsWith('seed-') && !cardId.startsWith('local-')) {
        await fetch(`${CARDS_API}/${cardId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      setInstituteCards((prev) => prev.filter((c) => c._id !== cardId));
      if (formData.cardId === cardId) {
        setFormData((prev) => ({ ...prev, cardId: '', cardName: '' }));
      }
      if (payModalData.cardId === cardId) {
        setPayModalData((prev) => ({ ...prev, cardId: '', cardName: '' }));
      }
      toastSuccess('Institute card removed.');
    } catch (_) {
      setInstituteCards((prev) => prev.filter((c) => c._id !== cardId));
      toastSuccess('Institute card removed.');
    }
  };

  const total = useMemo(() => bills.reduce((sum, b) => sum + Number(b.price || 0), 0), [bills]);

  // Extract unique years from bills, sorted descending
  const availableYears = useMemo(() => {
    const years = Array.from(new Set(bills.map((b) => b.year).filter(Boolean)));
    return years.sort((a, b) => Number(b) - Number(a));
  }, [bills]);

  // Extract unique types from bills, sorted alphabetically
  const availableTypes = useMemo(() => {
    const types = Array.from(new Set(bills.map((b) => b.type).filter(Boolean)));
    return types.sort((a, b) => String(a).localeCompare(String(b)));
  }, [bills]);

  // Comprehensive list of all previous bill types + standard institution presets
  const allBillTypes = useMemo(() => {
    const standardPresets = [
      'Water',
      'Electricity',
      'Internet',
      'Maintenance',
      'Rent',
      'Salary',
      'Office Supplies',
      'Telephone & Mobile',
      'Cleaning & Sanitation',
      'Security Service',
      'Advertising & Marketing'
    ];
    const previousTypes = bills.map((b) => b.type).filter(Boolean);
    const seen = new Set();
    const result = [];
    [...previousTypes, ...standardPresets].forEach((t) => {
      const trimmed = String(t).trim();
      const lower = trimmed.toLowerCase();
      if (trimmed && !seen.has(lower)) {
        seen.add(lower);
        result.push(trimmed);
      }
    });
    return result;
  }, [bills]);

  // Filtered bill type suggestions based on current input
  const filteredTypeSuggestions = useMemo(() => {
    const query = (formData.type || '').trim().toLowerCase();
    if (!query) {
      return allBillTypes;
    }
    return allBillTypes.filter((t) => t.toLowerCase().includes(query));
  }, [allBillTypes, formData.type]);

  const hasActiveFilters =
    selectedYear !== 'All' ||
    selectedMonth !== 'All' ||
    selectedType !== 'All' ||
    selectedPaymentStatus !== 'All' ||
    searchTerm.trim() !== '';

  const handleClearFilters = () => {
    setSelectedYear('All');
    setSelectedMonth('All');
    setSelectedType('All');
    setSelectedPaymentStatus('All');
    setSearchTerm('');
  };

  const filteredBills = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return bills.filter((bill) => {
      // Year filter
      if (selectedYear !== 'All' && String(bill.year) !== String(selectedYear)) {
        return false;
      }
      // Month filter
      if (selectedMonth !== 'All' && String(bill.month).toLowerCase() !== selectedMonth.toLowerCase()) {
        return false;
      }
      // Type filter
      if (selectedType !== 'All' && String(bill.type) !== String(selectedType)) {
        return false;
      }
      // Payment status filter
      if (selectedPaymentStatus !== 'All') {
        const status = bill.paymentStatus || 'Paid';
        if (status.toLowerCase() !== selectedPaymentStatus.toLowerCase()) {
          return false;
        }
      }
      // Search term filter
      if (term) {
        const matches = [
          bill.year,
          bill.month,
          bill.type,
          bill.price,
          bill.paymentStatus,
          bill.paymentMethod,
          bill.reference
        ]
          .filter(Boolean)
          .some((value) => value.toString().toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [bills, selectedYear, selectedMonth, selectedType, selectedPaymentStatus, searchTerm]);

  // Filtered total
  const filteredTotal = useMemo(() => filteredBills.reduce((sum, b) => sum + Number(b.price || 0), 0), [filteredBills]);

  // Category Color Palette
  const categoryPalette = [
    '#2563eb', // Blue
    '#059669', // Emerald
    '#7c3aed', // Purple
    '#d97706', // Amber
    '#0284c7', // Sky
    '#dc2626', // Red
    '#0891b2', // Cyan
    '#4f46e5', // Indigo
    '#db2777', // Pink
    '#65a30d', // Lime
  ];

  const getCategoryColor = (type, index = 0) => {
    const lower = (type || '').toLowerCase();
    if (lower.includes('salary')) return '#059669';
    if (lower.includes('elect')) return '#eab308';
    if (lower.includes('water')) return '#0284c7';
    if (lower.includes('rent')) return '#7c3aed';
    if (lower.includes('internet')) return '#2563eb';
    return categoryPalette[index % categoryPalette.length];
  };

  // Breakdown by expense category/type
  const typeStats = useMemo(() => {
    const map = {};
    const countMap = {};
    bills.forEach((b) => {
      const t = b.type || 'Other';
      map[t] = (map[t] || 0) + Number(b.price || 0);
      countMap[t] = (countMap[t] || 0) + 1;
    });
    const entries = Object.entries(map)
      .map(([type, amount]) => [type, amount, countMap[type] || 0])
      .sort((a, b) => b[1] - a[1]);
    const topCategory = entries.length > 0 ? entries[0] : null;
    return {
      entries,
      topCategoryName: topCategory ? topCategory[0] : 'None',
      topCategoryAmount: topCategory ? topCategory[1] : 0,
      uniqueTypesCount: entries.length
    };
  }, [bills]);

  // Helper for Category Icons
  const getCategoryIcon = (type) => {
    const lower = (type || '').toLowerCase();
    if (lower.includes('water')) return '💧';
    if (lower.includes('elect')) return '⚡';
    if (lower.includes('internet') || lower.includes('wifi') || lower.includes('net')) return '🌐';
    if (lower.includes('maint') || lower.includes('repair')) return '🛠️';
    if (lower.includes('rent') || lower.includes('building')) return '🏢';
    if (lower.includes('salary') || lower.includes('wage') || lower.includes('staff')) return '💼';
    if (lower.includes('phone') || lower.includes('tele')) return '📞';
    if (lower.includes('suppl') || lower.includes('station')) return '📦';
    if (lower.includes('clean')) return '🧹';
    if (lower.includes('secu')) return '🛡️';
    return '📄';
  };

  // Helper for Payment Method Icons
  const getPaymentMethodIcon = (method) => {
    const lower = (method || '').toLowerCase();
    if (lower.includes('cash')) return '💵';
    if (lower.includes('bank') || lower.includes('transfer')) return '🏦';
    if (lower.includes('card')) return '💳';
    if (lower.includes('online')) return '🌐';
    if (lower.includes('cheque')) return '📝';
    return '💰';
  };

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredBills.length) {
      showWarning('No Expenses', 'No expenses available to generate a report.');
      return;
    }

    const headers = ['Year', 'Month', 'Expense Category / Type', 'Price (LKR)', 'Status', 'Payment Method'];
    const rows = filteredBills.map((bill) => [
      bill.year || '',
      bill.month || '',
      bill.type || '',
      (bill.price !== undefined && bill.price !== null ? Number(bill.price) : 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      bill.paymentStatus || 'Paid',
      (bill.paymentStatus === 'Pending' ? '—' : (bill.paymentMethod || 'Cash'))
    ]);

    const totalExpense = filteredBills.reduce((sum, bill) => sum + Number(bill.price || 0), 0);

    const reportConfig = {
      title: 'Operational Expenses & Utilities Report',
      subtitle: `${instituteName || 'Educo Institute'} • Official Operational Expenditure Ledger`,
      filename: `expenses-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(selectedYear !== 'All' ? [{ label: 'Year', value: selectedYear }] : []),
        ...(selectedMonth !== 'All' ? [{ label: 'Month', value: selectedMonth }] : []),
        ...(selectedType !== 'All' ? [{ label: 'Category / Type', value: selectedType }] : []),
        ...(selectedPaymentStatus !== 'All' ? [{ label: 'Payment Status', value: selectedPaymentStatus }] : []),
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Total Expense Bills', value: filteredBills.length },
        { label: 'Total Expenditure (LKR)', value: `LKR ${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Expenses Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Expenses PDF report downloaded successfully');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleTypeChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, type: value }));
    setShowTypeSuggestions(true);
    setError('');
  };

  const handleSelectTypeSuggestion = (suggestedType) => {
    setFormData((prev) => ({ ...prev, type: suggestedType }));
    setShowTypeSuggestions(false);
    setError('');
  };

  const handleSubmit = async (e, addAnother = false) => {
    if (e && e.preventDefault) e.preventDefault();
    const { year, month, type, price, paymentStatus, paymentMethod, paymentDate, reference, notes } = formData;
    
    // Validate fields
    if (!year || !month || !type || !type.trim() || price === '') {
      setError('Please fill in all required fields.');
      return;
    }
    
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice < 0) {
      setError('Price must be a valid positive number.');
      return;
    }

    const finalType = type.trim();
    const isPaid = paymentStatus === 'Paid';
    const payload = {
      year,
      month,
      type: finalType,
      price: numPrice,
      paymentStatus: isPaid ? 'Paid' : 'Pending',
      paymentMethod: isPaid ? (paymentMethod || 'Cash') : '',
      paymentDate: isPaid ? (paymentDate || new Date().toISOString().slice(0, 10)) : null,
      reference: isPaid ? (formData.reference || '') : '',
      notes: formData.notes || '',
      bankName: isPaid && (paymentMethod === 'Bank Transfer' || paymentMethod === 'Card') ? (formData.bankName || '') : '',
      accountNumber: isPaid && paymentMethod === 'Bank Transfer' ? (formData.accountNumber || '') : '',
      chequeNumber: isPaid && paymentMethod === 'Cheque' ? (formData.chequeNumber || '') : '',
      chequeDate: isPaid && paymentMethod === 'Cheque' && formData.chequeDate ? formData.chequeDate : null,
      cardType: isPaid && paymentMethod === 'Card' ? (formData.cardType || 'Visa') : '',
      cardLast4: isPaid && paymentMethod === 'Card' ? (formData.cardLast4 || '') : '',
      cardId: isPaid && paymentMethod === 'Card' ? (formData.cardId || '') : '',
      cardName: isPaid && paymentMethod === 'Card' ? (formData.cardName || '') : '',
      onlinePlatform: isPaid && paymentMethod === 'Online' ? (formData.onlinePlatform || 'Online Banking') : '',
      receiptNumber: isPaid && paymentMethod === 'Cash' ? (formData.receiptNumber || '') : '',
      payeeName: isPaid ? (formData.payeeName || '') : ''
    };

    const token = localStorage.getItem('adminToken');
    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          setBills(bills.map(b => b._id === editingId ? data.data : b));
          showSuccess('Expense Updated', 'Expense record updated successfully.');
          setFormData(defaultForm);
          setEditingId('');
          setShowForm(false);
        } else {
          showError('Update Failed', data.message || 'Failed to update expense');
        }
      } else {
        const res = await fetch(API_BASE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.success) {
          setBills([data.data, ...bills]);
          const statusMsg = isPaid ? 'and payment confirmed' : '(recorded as pending)';
          showSuccess('Expense Added', `New expense ${statusMsg} successfully.`);
          if (addAnother) {
            setFormData({
              ...defaultForm,
              year,
              month,
              paymentStatus,
              paymentMethod,
              paymentDate
            });
          } else {
            setFormData(defaultForm);
            setEditingId('');
            setShowForm(false);
          }
        } else {
          showError('Add Failed', data.message || 'Failed to add expense');
        }
      }
    } catch (_) {
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Expense?',
      message: 'Are you sure you want to delete this expense record?',
      confirmText: 'Delete Expense',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setBills(bills.filter((b) => b._id !== id));
        showSuccess('Expense Deleted', 'Expense record removed successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete expense');
      }
    } catch (_) {
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const handleEdit = (bill) => {
    setFormData({
      year: bill.year || '',
      month: bill.month || '',
      type: bill.type || '',
      price: String(bill.price || ''),
      paymentStatus: bill.paymentStatus || 'Paid',
      paymentMethod: bill.paymentMethod || 'Cash',
      paymentDate: bill.paymentDate ? new Date(bill.paymentDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      reference: bill.reference || '',
      notes: bill.notes || '',
      bankName: bill.bankName || '',
      accountNumber: bill.accountNumber || '',
      chequeNumber: bill.chequeNumber || '',
      chequeDate: bill.chequeDate ? new Date(bill.chequeDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      cardType: bill.cardType || 'Visa',
      cardLast4: bill.cardLast4 || '',
      cardId: bill.cardId || '',
      cardName: bill.cardName || '',
      onlinePlatform: bill.onlinePlatform || 'Online Banking',
      receiptNumber: bill.receiptNumber || '',
      payeeName: bill.payeeName || ''
    });
    setEditingId(bill._id);
    setShowForm(true);
    setError('');
  };

  // Open Pay Modal for Pending Bill
  const handleOpenPayModal = (bill) => {
    setPayModalExpense(bill);
    setPayModalData({
      paymentMethod: 'Cash',
      paymentDate: new Date().toISOString().slice(0, 10),
      reference: '',
      notes: '',
      bankName: '',
      accountNumber: '',
      chequeNumber: '',
      chequeDate: new Date().toISOString().slice(0, 10),
      cardType: bill.cardType || 'Visa',
      cardLast4: bill.cardLast4 || '',
      cardId: bill.cardId || '',
      cardName: bill.cardName || '',
      onlinePlatform: 'Online Banking',
      receiptNumber: '',
      payeeName: ''
    });
  };

  // Confirm Payment in Pay Modal
  const handleConfirmPayModal = async (e) => {
    e.preventDefault();
    if (!payModalExpense) return;
    const token = localStorage.getItem('adminToken');
    setSubmittingPayModal(true);

    const payload = {
      paymentStatus: 'Paid',
      paymentMethod: payModalData.paymentMethod,
      paymentDate: payModalData.paymentDate,
      reference: payModalData.reference || '',
      notes: payModalData.notes || '',
      bankName: (payModalData.paymentMethod === 'Bank Transfer' || payModalData.paymentMethod === 'Card') ? (payModalData.bankName || '') : '',
      accountNumber: payModalData.paymentMethod === 'Bank Transfer' ? (payModalData.accountNumber || '') : '',
      chequeNumber: payModalData.paymentMethod === 'Cheque' ? (payModalData.chequeNumber || '') : '',
      chequeDate: payModalData.paymentMethod === 'Cheque' && payModalData.chequeDate ? payModalData.chequeDate : null,
      cardType: payModalData.paymentMethod === 'Card' ? (payModalData.cardType || 'Visa') : '',
      cardLast4: payModalData.paymentMethod === 'Card' ? (payModalData.cardLast4 || '') : '',
      cardId: payModalData.paymentMethod === 'Card' ? (payModalData.cardId || '') : '',
      cardName: payModalData.paymentMethod === 'Card' ? (payModalData.cardName || '') : '',
      onlinePlatform: payModalData.paymentMethod === 'Online' ? (payModalData.onlinePlatform || 'Online Banking') : '',
      receiptNumber: payModalData.paymentMethod === 'Cash' ? (payModalData.receiptNumber || '') : '',
      payeeName: payModalData.payeeName || ''
    };

    try {
      const res = await fetch(`${API_BASE}/${payModalExpense._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setBills(bills.map((b) => (b._id === payModalExpense._id ? data.data : b)));
        showSuccess('Payment Recorded', `Payment for ${payModalExpense.type} (LKR ${Number(payModalExpense.price).toLocaleString()}) marked as Paid via ${payModalData.paymentMethod}.`);
        setPayModalExpense(null);
      } else {
        showError('Payment Failed', data.message || 'Failed to record payment');
      }
    } catch (_) {
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setSubmittingPayModal(false);
    }
  };

  return (
    <div className="expenses-page">
      <Sidebar />
      <div className="expenses-main-content">
        <Topbar userName={instituteName ? `${instituteName} Admin` : 'Admin'} />

        <div className="expenses-content">
          {/* 1. Page Header with Breadcrumb */}
          <div className="expenses-header">
            <div className="expenses-header-left">
              <h1 className="expenses-title">Expenses</h1>
              <p className="expenses-subtitle">Manage facility utility bills, operational costs, and operational expenditures</p>
            </div>

            <div className="expenses-header-actions">
              <div className="expenses-search">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by year, month, type..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="expenses-search-input"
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
              <ReportDropdown
                onDownloadPdf={() => handleGenerateReport('pdf')}
                onDownloadExcel={() => handleGenerateReport('excel')}
                disabled={filteredBills.length === 0}
                className="btn-report-outlined"
              />
              <button 
                type="button"
                className={`btn-add-expense-gradient ${showForm ? 'is-cancel' : ''}`} 
                onClick={() => { setShowForm(!showForm); setFormData(defaultForm); setEditingId(''); setError(''); }}
              >
                {showForm ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                )}
                <span>{showForm ? 'Cancel' : editingId ? 'Edit Bill' : 'Add Bill'}</span>
              </button>
            </div>
          </div>

          {/* 2. Summary Cards Row */}
          <div className="expenses-summary-grid">
            <div className="expense-stat-card">
              <div className="stat-card-badge badge-primary">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Total Expenses</span>
                <span className="stat-card-value">LKR {total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="stat-card-subtext">Overall operational expenditures</span>
              </div>
            </div>

            <div className="expense-stat-card">
              <div className="stat-card-badge badge-accent">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Number of Bills</span>
                <span className="stat-card-value">{bills.length}</span>
                <span className="stat-card-subtext">{filteredBills.length !== bills.length ? `${filteredBills.length} matching search` : 'Logged bill records'}</span>
              </div>
            </div>

            <div className="expense-stat-card">
              <div className="stat-card-badge badge-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                  <path d="M22 12A10 10 0 0 0 12 2v10z" />
                </svg>
              </div>
              <div className="stat-card-info">
                <span className="stat-card-label">Highest Expense Category</span>
                <span className="stat-card-value category-name">
                  {typeStats.topCategoryName !== 'None' ? (
                    <>
                      <span className="category-emoji">{getCategoryIcon(typeStats.topCategoryName)}</span>
                      <span>{typeStats.topCategoryName}</span>
                    </>
                  ) : (
                    'None'
                  )}
                </span>
                <span className="stat-card-subtext">
                  {typeStats.topCategoryAmount > 0 
                    ? `LKR ${typeStats.topCategoryAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} across ${typeStats.uniqueTypesCount} categories`
                    : 'No expense recorded'}
                </span>
              </div>
            </div>
          </div>

          {/* Form Container (Toggleable) */}
          {showForm && (
            <div className="expense-form-container">
              <div className="form-card-header">
                <h2>{editingId ? 'Edit Bill Record' : 'Record New Utility Bill / Expense'}</h2>
                <p>Enter the billing details below to update the institutional expenditures</p>
              </div>
              <form className="expense-form" onSubmit={handleSubmit}>
                {error && <div className="error-message">{error}</div>}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="year">Year *</label>
                    <input
                      id="year"
                      name="year"
                      type="number"
                      placeholder="e.g. 2025"
                      value={formData.year}
                      onChange={handleChange}
                      min="2000"
                      max="2100"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="month">Month *</label>
                    <select
                      id="month"
                      name="month"
                      value={formData.month}
                      onChange={handleChange}
                      required
                    >
                      <option value="" disabled>Select month</option>
                      {monthOptions.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group type-autocomplete-group">
                    <div className="type-label-row">
                      <label htmlFor="type">Type of bill *</label>
                      <span className="type-label-hint">Type or choose from suggestions</span>
                    </div>
                    <div className="type-input-wrapper">
                      <span className="type-input-icon">{getCategoryIcon(formData.type)}</span>
                      <input
                        id="type"
                        name="type"
                        type="text"
                        placeholder="e.g. Water, Electricity, Salary, Rent, Maintenance..."
                        value={formData.type}
                        onChange={handleTypeChange}
                        onFocus={() => setShowTypeSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowTypeSuggestions(false), 220)}
                        autoComplete="off"
                        required
                      />
                      {formData.type && (
                        <button
                          type="button"
                          className="type-clear-inline-btn"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, type: '' }));
                            setShowTypeSuggestions(true);
                          }}
                          title="Clear type"
                        >
                          ×
                        </button>
                      )}

                      {/* Auto-suggest Dropdown */}
                      {showTypeSuggestions && filteredTypeSuggestions.length > 0 && (
                        <div className="type-suggestions-dropdown">
                          <div className="suggestions-dropdown-header">
                            <span>Suggestions ({filteredTypeSuggestions.length})</span>
                            <span className="suggestions-tip">Click to autofill</span>
                          </div>
                          <div className="suggestions-list">
                            {filteredTypeSuggestions.map((item, idx) => {
                              const isPast = bills.some(
                                (b) => b.type && b.type.toLowerCase() === item.toLowerCase()
                              );
                              return (
                                <div
                                  key={idx}
                                  className={`suggestion-item-row ${
                                    formData.type.toLowerCase() === item.toLowerCase() ? 'active' : ''
                                  }`}
                                  onMouseDown={() => handleSelectTypeSuggestion(item)}
                                >
                                  <span className="suggestion-item-icon">{getCategoryIcon(item)}</span>
                                  <span className="suggestion-item-name">{item}</span>
                                  {isPast && (
                                    <span className="suggestion-history-badge">Previously used</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Quick Common Category Chips */}
                    <div className="quick-type-chips">
                      <span className="quick-chips-label">Quick select:</span>
                      {['Water', 'Electricity', 'Internet', 'Maintenance', 'Rent', 'Salary'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`quick-chip-btn ${
                            formData.type.toLowerCase() === preset.toLowerCase() ? 'active' : ''
                          }`}
                          onClick={() => handleSelectTypeSuggestion(preset)}
                        >
                          <span>{getCategoryIcon(preset)}</span>
                          <span>{preset}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="price">Price (LKR) *</label>
                    <input
                      id="price"
                      name="price"
                      type="number"
                      placeholder="e.g. 4500"
                      value={formData.price}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                {/* Payment Option & Details Section */}
                <div className="expense-payment-card-section">
                  <div className="expense-payment-header-row">
                    <div className="expense-payment-header-left">
                      <span className="expense-payment-header-icon">💳</span>
                      <div className="expense-payment-header-text">
                        <span className="expense-payment-section-title">Payment Option</span>
                        <span className="expense-payment-section-subtitle">
                          Choose whether this expense is paid immediately or logged as pending
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="payment-status-choice-grid">
                    <button
                      type="button"
                      className={`payment-choice-card ${formData.paymentStatus === 'Paid' ? 'is-selected paid' : ''}`}
                      onClick={() => setFormData((prev) => ({ ...prev, paymentStatus: 'Paid' }))}
                    >
                      <div className="choice-card-radio">
                        <span className="radio-circle" />
                      </div>
                      <div className="choice-card-content">
                        <span className="choice-card-title">💳 Pay Now (Paid)</span>
                        <span className="choice-card-desc">Payment settled immediately upon recording</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`payment-choice-card ${formData.paymentStatus === 'Pending' ? 'is-selected pending' : ''}`}
                      onClick={() => setFormData((prev) => ({ ...prev, paymentStatus: 'Pending' }))}
                    >
                      <div className="choice-card-radio">
                        <span className="radio-circle" />
                      </div>
                      <div className="choice-card-content">
                        <span className="choice-card-title">⏳ Pay Later (Pending Bill)</span>
                        <span className="choice-card-desc">Keep invoice pending to pay or settle at a later date</span>
                      </div>
                    </button>
                  </div>

                  {formData.paymentStatus === 'Paid' && (
                    <div className="payment-expanded-fields">
                      <div className="form-group">
                        <label>Payment Method *</label>
                        <div className="payment-method-pills-row">
                          {['Cash', 'Bank Transfer', 'Card', 'Online', 'Cheque'].map((method) => (
                            <button
                              key={method}
                              type="button"
                              className={`method-pill-item ${formData.paymentMethod === method ? 'active' : ''}`}
                              onClick={() => setFormData((prev) => ({ ...prev, paymentMethod: method }))}
                            >
                              <span>{getPaymentMethodIcon(method)}</span>
                              <span>{method}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 1. CASH SPECIFIC FIELDS */}
                      {formData.paymentMethod === 'Cash' && (
                        <div className="method-fields-container cash-container">
                          <div className="method-badge-notice">
                            <span>💵</span>
                            <span>Cash Payment Details: Record cash handover and counter receipt / voucher</span>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="paymentDate">Payment Date *</label>
                              <input
                                id="paymentDate"
                                name="paymentDate"
                                type="date"
                                value={formData.paymentDate}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="receiptNumber">Cash Receipt / Voucher No</label>
                              <input
                                id="receiptNumber"
                                name="receiptNumber"
                                type="text"
                                placeholder="e.g. REC-2026-042, VOU-981"
                                value={formData.receiptNumber}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="payeeName">Handed Over To / Counter Cashier</label>
                              <input
                                id="payeeName"
                                name="payeeName"
                                type="text"
                                placeholder="e.g. CEB Cashier, Water Board counter..."
                                value={formData.payeeName}
                                onChange={handleChange}
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="notes">Remarks / Notes</label>
                              <input
                                id="notes"
                                name="notes"
                                type="text"
                                placeholder="e.g. Paid in cash from petty cash ledger"
                                value={formData.notes}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 2. BANK TRANSFER SPECIFIC FIELDS */}
                      {formData.paymentMethod === 'Bank Transfer' && (
                        <div className="method-fields-container bank-container">
                          <div className="method-badge-notice">
                            <span>🏦</span>
                            <span>Bank Transfer Details: Enter beneficiary bank and electronic transfer reference</span>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="paymentDate">Transfer Date *</label>
                              <input
                                id="paymentDate"
                                name="paymentDate"
                                type="date"
                                value={formData.paymentDate}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="reference">Transaction Reference / Transfer ID *</label>
                              <input
                                id="reference"
                                name="reference"
                                type="text"
                                placeholder="e.g. TXN-84918293, REF-CEB-01"
                                value={formData.reference}
                                onChange={handleChange}
                                required
                              />
                            </div>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="bankName">Beneficiary / Issuing Bank *</label>
                              <input
                                id="bankName"
                                name="bankName"
                                type="text"
                                placeholder="e.g. Commercial Bank, BOC, Sampath Bank, HNB"
                                value={formData.bankName}
                                onChange={handleChange}
                                list="bank-name-suggestions"
                                required
                              />
                              <datalist id="bank-name-suggestions">
                                <option value="Commercial Bank" />
                                <option value="Bank of Ceylon (BOC)" />
                                <option value="Sampath Bank" />
                                <option value="Hatton National Bank (HNB)" />
                                <option value="People's Bank" />
                                <option value="Seylan Bank" />
                                <option value="Nations Trust Bank (NTB)" />
                              </datalist>
                            </div>
                            <div className="form-group">
                              <label htmlFor="accountNumber">Account No / Branch (Optional)</label>
                              <input
                                id="accountNumber"
                                name="accountNumber"
                                type="text"
                                placeholder="e.g. 1000293812 - Col 03"
                                value={formData.accountNumber}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. CARD SPECIFIC FIELDS */}
                      {formData.paymentMethod === 'Card' && (
                        <div className="method-fields-container card-container">
                          <div className="method-badge-notice">
                            <span>💳</span>
                            <span>Card Payment Details: Select official institute bank card or enter custom slip details</span>
                          </div>

                          {/* Institute Bank Cards Selection Component */}
                          <div className="institute-cards-picker-section">
                            <div className="picker-header-row">
                              <div className="picker-title-group">
                                <span className="picker-tag">INSTITUTE BANK CARDS</span>
                                <h4 className="picker-heading">Official Institute Bank Cards</h4>
                                <p className="picker-subtext">Click any official card to link this expense, or add a new institute card</p>
                              </div>
                              <button
                                type="button"
                                className="btn-add-new-card-trigger"
                                onClick={() => setShowAddCardModal(true)}
                              >
                                <span className="btn-plus-icon">+</span>
                                <span>Add Institute Card</span>
                              </button>
                            </div>

                            <div className="institute-cards-carousel">
                              {instituteCards.map((card) => {
                                const isSelected =
                                  formData.cardId === card._id ||
                                  (!formData.cardId && formData.cardLast4 === card.cardLast4 && formData.bankName === card.bankName);
                                return (
                                  <div
                                    key={card._id}
                                    className={`institute-card-widget color-${card.cardColor || 'blue'} ${isSelected ? 'is-selected' : ''}`}
                                    onClick={() => handleSelectInstituteCard(card, false)}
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
                                          {card.cardLabel ? `${card.cardLabel} (${card.cardHolder || (instituteName ? instituteName.toUpperCase() : 'INSTITUTE')})` : (card.cardHolder || `${(instituteName || 'INSTITUTE').toUpperCase()} INSTITUTE`)}
                                        </span>
                                      </div>
                                      <div className="card-expiry-info">
                                        <span className="card-info-lbl">EXPIRES</span>
                                        <span className="card-expiry-val">{card.expiry || '12/28'}</span>
                                      </div>
                                    </div>

                                    {isSelected && (
                                      <div className="card-active-indicator">
                                        <span>✓ Selected Card</span>
                                      </div>
                                    )}

                                    {/* Delete card button */}
                                    <button
                                      type="button"
                                      className="btn-delete-card-mini"
                                      title="Remove this card"
                                      onClick={(e) => handleDeleteCard(e, card._id, card.cardLabel)}
                                    >
                                      🗑
                                    </button>
                                  </div>
                                );
                              })}

                              {/* Add Another Card Slot */}
                              <div
                                className="institute-card-add-slot"
                                onClick={() => setShowAddCardModal(true)}
                                title="Add another institute bank card"
                              >
                                <div className="add-slot-circle">+</div>
                                <span className="add-slot-text">Add Another Card</span>
                                <span className="add-slot-hint">Visa, MasterCard, BOC, Sampath, etc.</span>
                              </div>
                            </div>

                            {formData.cardName && (
                              <div className="selected-card-banner">
                                <div className="banner-left">
                                  <span className="banner-check">✓</span>
                                  <span>Selected Institute Card: <strong>{formData.cardName}</strong> ({formData.bankName} •••• {formData.cardLast4})</span>
                                </div>
                                <button
                                  type="button"
                                  className="btn-clear-selected-card"
                                  onClick={() => setFormData(prev => ({ ...prev, cardId: '', cardName: '' }))}
                                >
                                  Clear Selection
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="paymentDate">Payment Date *</label>
                              <input
                                id="paymentDate"
                                name="paymentDate"
                                type="date"
                                value={formData.paymentDate}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="cardType">Card Network / Type *</label>
                              <select
                                id="cardType"
                                name="cardType"
                                value={formData.cardType}
                                onChange={handleChange}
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
                              <label htmlFor="reference">Slip Approval Code / POS Reference *</label>
                              <input
                                id="reference"
                                name="reference"
                                type="text"
                                placeholder="e.g. APP-409182, SLIP-8419, POS-991"
                                value={formData.reference}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="cardLast4">Card Last 4 Digits</label>
                              <input
                                id="cardLast4"
                                name="cardLast4"
                                type="text"
                                maxLength="4"
                                placeholder="e.g. 4242"
                                value={formData.cardLast4}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 4. ONLINE SPECIFIC FIELDS */}
                      {formData.paymentMethod === 'Online' && (
                        <div className="method-fields-container online-container">
                          <div className="method-badge-notice">
                            <span>🌐</span>
                            <span>Online Banking &amp; Gateway Details: Record web portal or digital payment platform</span>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="paymentDate">Payment Date *</label>
                              <input
                                id="paymentDate"
                                name="paymentDate"
                                type="date"
                                value={formData.paymentDate}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="onlinePlatform">Platform / Gateway *</label>
                              <select
                                id="onlinePlatform"
                                name="onlinePlatform"
                                value={formData.onlinePlatform}
                                onChange={handleChange}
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
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="reference">Online Transaction ID / Reference *</label>
                              <input
                                id="reference"
                                name="reference"
                                type="text"
                                placeholder="e.g. ONL-928194819"
                                value={formData.reference}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="notes">Notes / Payee Reference</label>
                              <input
                                id="notes"
                                name="notes"
                                type="text"
                                placeholder="e.g. Paid through institutional e-bill portal"
                                value={formData.notes}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 5. CHEQUE SPECIFIC FIELDS */}
                      {formData.paymentMethod === 'Cheque' && (
                        <div className="method-fields-container cheque-container">
                          <div className="method-badge-notice">
                            <span>📝</span>
                            <span>Cheque Details: Record issued institutional cheque number, date, and bank branch</span>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="chequeNumber">Cheque Number *</label>
                              <input
                                id="chequeNumber"
                                name="chequeNumber"
                                type="text"
                                placeholder="e.g. CHQ-004812"
                                value={formData.chequeNumber}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="chequeDate">Cheque Date *</label>
                              <input
                                id="chequeDate"
                                name="chequeDate"
                                type="date"
                                value={formData.chequeDate}
                                onChange={handleChange}
                                required
                              />
                            </div>
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="bankName">Issuing Bank &amp; Branch *</label>
                              <input
                                id="bankName"
                                name="bankName"
                                type="text"
                                placeholder="e.g. Commercial Bank - Colombo 07"
                                value={formData.bankName}
                                onChange={handleChange}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label htmlFor="payeeName">Payee Name (Written On Cheque)</label>
                              <input
                                id="payeeName"
                                name="payeeName"
                                type="text"
                                placeholder="e.g. Ceylon Electricity Board"
                                value={formData.payeeName}
                                onChange={handleChange}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setShowForm(false);
                      setFormData(defaultForm);
                      setEditingId('');
                      setError('');
                    }}
                  >
                    Cancel
                  </button>
                  {!editingId && (
                    <button
                      type="button"
                      className="btn-save-another"
                      onClick={(e) => handleSubmit(e, true)}
                    >
                      + Save &amp; Add Another
                    </button>
                  )}
                  <button
                    type="submit"
                    className={`submit-btn ${formData.paymentStatus === 'Paid' ? 'btn-pay-save' : 'btn-save-pending'}`}
                  >
                    {editingId
                      ? 'Update Bill'
                      : formData.paymentStatus === 'Paid'
                      ? '💳 Pay & Save Bill'
                      : '⏳ Save as Pending'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Filter Toolbar: Year, Month, Category/Type & Payment Status Dropdowns */}
          <div className="expenses-filter-toolbar">
            <div className="filter-toolbar-header">
              <div className="filter-toolbar-title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary, #0369A1)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>Filter Expenses</span>
              </div>
              <div className="filter-toolbar-actions">
                <span className="filter-results-badge">
                  {filteredBills.length} {filteredBills.length === 1 ? 'bill' : 'bills'}
                  {filteredBills.length !== bills.length && ` (of ${bills.length})`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="filter-clear-all-btn"
                    onClick={handleClearFilters}
                    title="Reset all filters"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            <div className="expenses-filter-grid">
              {/* Year Filter */}
              <div className="filter-field-item">
                <label htmlFor="expense-filter-year">Year</label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="expense-filter-year"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className={`toolbar-filter-select ${selectedYear !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Years</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </ThemeSelect>
                </div>
              </div>

              {/* Month Filter */}
              <div className="filter-field-item">
                <label htmlFor="expense-filter-month">Month</label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="expense-filter-month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className={`toolbar-filter-select ${selectedMonth !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Months</option>
                    {monthOptions.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </ThemeSelect>
                </div>
              </div>

              {/* Type / Category Filter */}
              <div className="filter-field-item">
                <label htmlFor="expense-filter-type">Type / Category</label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="expense-filter-type"
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className={`toolbar-filter-select ${selectedType !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Types</option>
                    {availableTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </ThemeSelect>
                </div>
              </div>

              {/* Payment Status Filter */}
              <div className="filter-field-item">
                <label htmlFor="expense-filter-payment-status">Payment Status</label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="expense-filter-payment-status"
                    value={selectedPaymentStatus}
                    onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                    className={`toolbar-filter-select ${selectedPaymentStatus !== 'All' ? 'active-filter' : ''}`}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </ThemeSelect>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Table Card with sticky header, soft-tint chips, and visually distinct total row */}
          <div className="expenses-table-card">
            {loading ? (
              <div className="table-skeleton-wrapper">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-row">
                    <div className="skeleton-cell w-15" />
                    <div className="skeleton-cell w-20" />
                    <div className="skeleton-cell w-25" />
                    <div className="skeleton-cell w-20" />
                    <div className="skeleton-cell w-15" />
                  </div>
                ))}
              </div>
            ) : bills.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--primary, #0369A1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <h3>No bills added yet</h3>
                <p>Click "+ Add Bill" to record your first operational utility or facility expense.</p>
                <button 
                  type="button" 
                  className="btn-add-expense-gradient"
                  onClick={() => { setShowForm(true); setFormData(defaultForm); setEditingId(''); setError(''); }}
                >
                  + Add Bill
                </button>
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3>No expenses match your filters</h3>
                <p>We couldn't find any expenses matching the active search or filters. Try adjusting your selections.</p>
                <button 
                  type="button" 
                  className="btn-clear-search-pill"
                  onClick={handleClearFilters}
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="table-responsive-wrapper">
                <table className="expenses-table">
                  <thead>
                    <tr>
                      <th className="th-year">Year</th>
                      <th className="th-month">Month</th>
                      <th className="th-type">Type</th>
                      <th className="th-price">Price (LKR)</th>
                      <th className="th-payment-status">Payment Status &amp; Method</th>
                      <th className="th-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBills.map((b) => (
                      <tr key={b._id}>
                        <td className="td-year">{b.year}</td>
                        <td className="td-month">{b.month}</td>
                        <td className="td-type">
                          <span className="type-chip-soft">
                            <span className="type-icon">{getCategoryIcon(b.type)}</span>
                            <span className="type-text">{b.type}</span>
                          </span>
                        </td>
                        <td className="td-price">
                          {(b.price !== undefined && b.price !== null ? Number(b.price) : 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="td-payment-status">
                          {b.paymentStatus === 'Pending' ? (
                            <div className="payment-status-wrapper">
                              <span className="expense-status-badge pending">
                                <span className="badge-pulse-dot" />
                                <span>Pending</span>
                              </span>
                              <button
                                type="button"
                                className="btn-table-pay-now"
                                onClick={() => handleOpenPayModal(b)}
                                title="Pay this bill now"
                              >
                                <span>💳 Pay Now</span>
                              </button>
                            </div>
                          ) : (
                            <div className="payment-status-wrapper">
                              <span className="expense-status-badge paid">
                                <span>✓ Paid</span>
                              </span>
                              <span className="payment-method-subtext">
                                <span>{getPaymentMethodIcon(b.paymentMethod)} {b.paymentMethod || 'Cash'}</span>
                                {b.paymentDate && (
                                  <span className="payment-date-small">
                                    • {new Date(b.paymentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </span>
                                )}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="td-actions">
                          <div className="action-buttons-group">
                            {/* Slip Download Dropdown */}
                            <div className="slip-dropdown-wrapper">
                              <button
                                type="button"
                                className={`btn-action-slip ${activeSlipMenuId === b._id ? 'is-active' : ''}`}
                                onClick={() => setActiveSlipMenuId(activeSlipMenuId === b._id ? null : b._id)}
                                title="Download voucher slip for this expense"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                  <polyline points="14 2 14 8 20 8" />
                                  <line x1="16" y1="13" x2="8" y2="13" />
                                  <line x1="16" y1="17" x2="8" y2="17" />
                                  <polyline points="10 9 9 9 8 9" />
                                </svg>
                                <span>Slip</span>
                                <span className="slip-caret">▾</span>
                              </button>

                              {activeSlipMenuId === b._id && (
                                <div className="slip-menu-popover">
                                  <div className="slip-menu-header">
                                    <span>Download Voucher Slip</span>
                                  </div>
                                  <button
                                    type="button"
                                    className="slip-menu-item"
                                    onClick={() => handleDownloadSlip(b, true)}
                                    title="Download with official institutional letterhead & branding"
                                  >
                                    <span className="slip-item-icon">🏛️</span>
                                    <div className="slip-item-text">
                                      <strong>With Header</strong>
                                      <small>Official Educo letterhead &amp; logo</small>
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    className="slip-menu-item"
                                    onClick={() => handleDownloadSlip(b, false)}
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

                            <button 
                              type="button"
                              className="btn-action-edit" 
                              onClick={() => handleEdit(b)}
                              title="Edit expense"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              className="btn-action-delete" 
                              onClick={() => handleDelete(b._id)}
                              title="Delete expense"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="total-highlight-row">
                      <td colSpan="3" className="total-title-cell">
                        <span className="total-badge-label">Total</span>
                        <span className="total-desc-label">({filteredBills.length} {filteredBills.length === 1 ? 'bill' : 'bills'})</span>
                      </td>
                      <td className="total-amount-cell">
                        <span className="currency-prefix">LKR</span>{' '}
                        {filteredTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td colSpan="2" className="total-empty-cell"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Quick Pay Modal for Pending Expenses */}
          {payModalExpense && (
            <div className="expense-pay-modal-backdrop" onClick={() => setPayModalExpense(null)}>
              <div className="expense-pay-modal" onClick={(e) => e.stopPropagation()}>
                <div className="pay-modal-header">
                  <div className="pay-modal-title">
                    <span className="pay-modal-icon">💳</span>
                    <div>
                      <h3>Pay Utility Bill / Expense</h3>
                      <p>Complete payment record for this operational bill</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pay-modal-close"
                    onClick={() => setPayModalExpense(null)}
                  >
                    ×
                  </button>
                </div>

                <div className="pay-modal-summary-box">
                  <div className="pay-summary-item">
                    <span className="pay-summary-label">Expense</span>
                    <span className="pay-summary-val">
                      {getCategoryIcon(payModalExpense.type)} {payModalExpense.type}
                    </span>
                  </div>
                  <div className="pay-summary-item">
                    <span className="pay-summary-label">Period</span>
                    <span className="pay-summary-val">{payModalExpense.month} {payModalExpense.year}</span>
                  </div>
                  <div className="pay-summary-item highlight">
                    <span className="pay-summary-label">Amount Due</span>
                    <span className="pay-summary-amount">
                      LKR {Number(payModalExpense.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleConfirmPayModal} className="pay-modal-form">
                  <div className="form-group">
                    <label>Payment Method *</label>
                    <div className="payment-method-pills-row">
                      {['Cash', 'Bank Transfer', 'Card', 'Online', 'Cheque'].map((method) => (
                        <button
                          key={method}
                          type="button"
                          className={`method-pill-item ${payModalData.paymentMethod === method ? 'active' : ''}`}
                          onClick={() => setPayModalData((prev) => ({ ...prev, paymentMethod: method }))}
                        >
                          <span>{getPaymentMethodIcon(method)}</span>
                          <span>{method}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Modal Method-Specific Fields */}
                  {payModalData.paymentMethod === 'Cash' && (
                    <div className="method-fields-container cash-container modal-compact">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-payment-date">Payment Date *</label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            value={payModalData.paymentDate}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, paymentDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-receipt-number">Cash Receipt / Voucher No</label>
                          <input
                            id="modal-receipt-number"
                            type="text"
                            placeholder="e.g. REC-2026-042"
                            value={payModalData.receiptNumber}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, receiptNumber: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label htmlFor="modal-payee-name">Handed Over To / Cashier</label>
                        <input
                          id="modal-payee-name"
                          type="text"
                          placeholder="e.g. CEB Counter Cashier"
                          value={payModalData.payeeName}
                          onChange={(e) => setPayModalData((prev) => ({ ...prev, payeeName: e.target.value }))}
                        />
                      </div>
                    </div>
                  )}

                  {payModalData.paymentMethod === 'Bank Transfer' && (
                    <div className="method-fields-container bank-container modal-compact">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-payment-date">Transfer Date *</label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            value={payModalData.paymentDate}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, paymentDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-reference">Transfer Reference / TXN ID *</label>
                          <input
                            id="modal-reference"
                            type="text"
                            placeholder="e.g. TXN-84918293"
                            value={payModalData.reference}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, reference: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-bank-name">Beneficiary Bank *</label>
                          <input
                            id="modal-bank-name"
                            type="text"
                            placeholder="e.g. Commercial Bank, BOC, Sampath"
                            value={payModalData.bankName}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, bankName: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-account-number">Account No / Branch</label>
                          <input
                            id="modal-account-number"
                            type="text"
                            placeholder="e.g. 1000293812"
                            value={payModalData.accountNumber}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, accountNumber: e.target.value }))}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {payModalData.paymentMethod === 'Card' && (
                    <div className="method-fields-container card-container modal-compact">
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
                            const isSelected =
                              payModalData.cardId === card._id ||
                              (!payModalData.cardId && payModalData.cardLast4 === card.cardLast4 && payModalData.bankName === card.bankName);
                            return (
                              <div
                                key={card._id}
                                className={`institute-card-widget compact color-${card.cardColor || 'blue'} ${isSelected ? 'is-selected' : ''}`}
                                onClick={() => handleSelectInstituteCard(card, true)}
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

                        {payModalData.cardName && (
                          <div className="selected-card-banner compact">
                            <span>✓ Selected: <strong>{payModalData.cardName}</strong> ({payModalData.bankName} •••• {payModalData.cardLast4})</span>
                          </div>
                        )}
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-payment-date">Payment Date *</label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            value={payModalData.paymentDate}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, paymentDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-card-type">Card Type *</label>
                          <select
                            id="modal-card-type"
                            value={payModalData.cardType}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, cardType: e.target.value }))}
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
                          <label htmlFor="modal-reference">Slip Approval Code / TXN *</label>
                          <input
                            id="modal-reference"
                            type="text"
                            placeholder="e.g. APP-409182"
                            value={payModalData.reference}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, reference: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-card-last4">Card Last 4 Digits</label>
                          <input
                            id="modal-card-last4"
                            type="text"
                            maxLength="4"
                            placeholder="e.g. 4242"
                            value={payModalData.cardLast4}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, cardLast4: e.target.value }))}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {payModalData.paymentMethod === 'Online' && (
                    <div className="method-fields-container online-container modal-compact">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-payment-date">Payment Date *</label>
                          <input
                            id="modal-payment-date"
                            type="date"
                            value={payModalData.paymentDate}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, paymentDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-online-platform">Platform / Gateway *</label>
                          <select
                            id="modal-online-platform"
                            value={payModalData.onlinePlatform}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, onlinePlatform: e.target.value }))}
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
                      <div className="form-group">
                        <label htmlFor="modal-reference">Online Transaction Reference *</label>
                        <input
                          id="modal-reference"
                          type="text"
                          placeholder="e.g. ONL-928194819"
                          value={payModalData.reference}
                          onChange={(e) => setPayModalData((prev) => ({ ...prev, reference: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {payModalData.paymentMethod === 'Cheque' && (
                    <div className="method-fields-container cheque-container modal-compact">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="modal-cheque-number">Cheque Number *</label>
                          <input
                            id="modal-cheque-number"
                            type="text"
                            placeholder="e.g. CHQ-004812"
                            value={payModalData.chequeNumber}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, chequeNumber: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="modal-cheque-date">Cheque Date *</label>
                          <input
                            id="modal-cheque-date"
                            type="date"
                            value={payModalData.chequeDate}
                            onChange={(e) => setPayModalData((prev) => ({ ...prev, chequeDate: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label htmlFor="modal-bank-name">Issuing Bank &amp; Branch *</label>
                        <input
                          id="modal-bank-name"
                          type="text"
                          placeholder="e.g. Commercial Bank - Colombo 07"
                          value={payModalData.bankName}
                          onChange={(e) => setPayModalData((prev) => ({ ...prev, bankName: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="pay-modal-actions">
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setPayModalExpense(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="submit-btn btn-confirm-pay"
                      disabled={submittingPayModal}
                    >
                      {submittingPayModal ? 'Recording Payment...' : '✓ Confirm & Pay Bill'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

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
                      <p>Register a corporate bank debit/credit card for official institutional spending</p>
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
        </div>
      </div>
    </div>
  );
};

export default ExpensesPage;


