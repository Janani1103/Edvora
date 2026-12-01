import React, { useState, useMemo, useEffect } from 'react';
import { useStudent } from '../../context/StudentContext';
import { downloadPaymentReceiptPdf } from '../../utils/receiptGenerator';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import PaymentMonthPicker from '../../components/PaymentMonthPicker';
import ThemeSelect from '../../components/common/ThemeSelect';

export default function PaymentsPage() {
  const {
    payments,
    studentUser,
    courses,
    enrolledCourses,
    showToast,
    recordStudentMonthlyPayment
  } = useStudent();

  // Form toggle state
  const [showPayForm, setShowPayForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successPaymentData, setSuccessPaymentData] = useState(null);

  // Available subjects for this student
  const availableSubjects = useMemo(() => {
    const list = [];

    // 1. From studentUser.enrolledSubjects
    if (studentUser?.enrolledSubjects && Array.isArray(studentUser.enrolledSubjects)) {
      studentUser.enrolledSubjects.forEach(es => {
        const id = es.subjectId?._id ? String(es.subjectId._id) : (es.subjectId ? String(es.subjectId) : null);
        const name = es.subjectId?.name || es.subjectName;
        const fee = es.subjectId?.price || es.fee || 2000;
        if (name && !list.some(s => s.name.toLowerCase() === name.toLowerCase())) {
          list.push({ id: id || `es-${name}`, name, price: Number(fee) || 2000 });
        }
      });
    }

    // 2. From studentUser.subjects
    if (studentUser?.subjects && Array.isArray(studentUser.subjects)) {
      studentUser.subjects.forEach(s => {
        const id = typeof s === 'object' ? String(s._id) : String(s);
        const name = typeof s === 'object' ? s.name : s;
        const fee = typeof s === 'object' && s.price ? s.price : 2000;
        if (name && !list.some(item => item.name.toLowerCase() === name.toLowerCase())) {
          list.push({ id, name, price: Number(fee) || 2000 });
        }
      });
    }

    // 3. From studentUser.subject string (e.g., "Mathematics, English, Bio")
    if (studentUser?.subject && typeof studentUser.subject === 'string') {
      const parts = studentUser.subject.split(',').map(p => p.trim()).filter(Boolean);
      parts.forEach(pName => {
        if (!list.some(item => item.name.toLowerCase() === pName.toLowerCase())) {
          const matchedCourse = courses.find(c => c.title?.toLowerCase() === pName.toLowerCase());
          list.push({
            id: matchedCourse?.id ? String(matchedCourse.id) : `sub-${pName}`,
            name: pName,
            price: Number(matchedCourse?.price) || 2000
          });
        }
      });
    }

    // 4. From enrolledCourses context
    if (enrolledCourses && Array.isArray(enrolledCourses)) {
      enrolledCourses.forEach(c => {
        if (!list.some(item => item.name.toLowerCase() === c.title?.toLowerCase())) {
          list.push({
            id: String(c.id),
            name: c.title,
            price: Number(c.price) || 2000
          });
        }
      });
    }

    // Fallback: If no subjects found yet, expose institute courses
    if (list.length === 0 && courses.length > 0) {
      return courses.map(c => ({
        id: String(c.id),
        name: c.title,
        price: Number(c.price) || 2000
      }));
    }

    return list;
  }, [studentUser, courses, enrolledCourses]);

  // Form selections
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
  const [selectedMonths, setSelectedMonths] = useState(() => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return [months[new Date().getMonth()]];
  });
  
  // Card Type is strictly locked to what Admin registered for this student
  const studentCardType = studentUser?.cardType || 'Full Card';
  
  const [paymentMethod, setPaymentMethod] = useState('Online');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Specialized Payment Details state
  const [cardDetails, setCardDetails] = useState({
    cardholderName: studentUser?.name || '',
    cardNumber: '',
    expiry: '',
    cvc: ''
  });

  const [bankDetails, setBankDetails] = useState({
    refNumber: '',
    bankBranch: '',
    depositorName: studentUser?.name || ''
  });

  const [cashDetails, setCashDetails] = useState({
    receiptRef: '',
    counterRemarks: ''
  });

  const [copiedAccount, setCopiedAccount] = useState(false);

  // Table filter states
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterMonth, setFilterMonth] = useState('All');
  const [filterMethod, setFilterMethod] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Sync names if studentUser loads later
  useEffect(() => {
    if (studentUser?.name) {
      setCardDetails(prev => ({ ...prev, cardholderName: prev.cardholderName || studentUser.name }));
      setBankDetails(prev => ({ ...prev, depositorName: prev.depositorName || studentUser.name }));
    }
  }, [studentUser?.name]);

  // Auto-select all student subjects when availableSubjects loads
  useEffect(() => {
    if (availableSubjects.length > 0 && selectedSubjectIds.length === 0) {
      setSelectedSubjectIds(availableSubjects.map(s => s.id));
    }
  }, [availableSubjects]); // eslint-disable-line react-hooks/exhaustive-deps

  // Card input formatters
  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})/g, '$1 ').trim();
    setCardDetails(prev => ({ ...prev, cardNumber: formatted }));
  };

  const handleExpiryChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }
    setCardDetails(prev => ({ ...prev, expiry: raw }));
  };

  const handleCvcChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCardDetails(prev => ({ ...prev, cvc: raw }));
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText('800923415500');
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2500);
  };

  // Subject toggle handlers
  const handleToggleSubject = (subjectId) => {
    if (selectedSubjectIds.includes(subjectId)) {
      setSelectedSubjectIds(selectedSubjectIds.filter(id => id !== subjectId));
    } else {
      setSelectedSubjectIds([...selectedSubjectIds, subjectId]);
    }
  };

  const handleSelectAllSubjects = () => {
    setSelectedSubjectIds(availableSubjects.map(s => s.id));
  };

  const handleClearSubjects = () => {
    setSelectedSubjectIds([]);
  };

  // Fee calculation strictly tied to admin registered card type
  const cardMultiplier = useMemo(() => {
    if (studentCardType === 'Half Card') return 0.5;
    if (studentCardType === 'Free Card') return 0.0;
    return 1.0;
  }, [studentCardType]);

  const rawSubjectSubtotal = useMemo(() => {
    return availableSubjects
      .filter(s => selectedSubjectIds.includes(s.id))
      .reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  }, [availableSubjects, selectedSubjectIds]);

  const baseMonthlyFee = useMemo(() => {
    return Math.round(rawSubjectSubtotal * cardMultiplier * 100) / 100;
  }, [rawSubjectSubtotal, cardMultiplier]);

  const totalCalculatedPayment = useMemo(() => {
    return Math.round(baseMonthlyFee * (selectedMonths.length || 0) * 100) / 100;
  }, [baseMonthlyFee, selectedMonths]);

  // Form submit handler
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (selectedSubjectIds.length === 0) {
      showToast('Please select at least one subject to pay for.', 'warning');
      return;
    }

    if (selectedMonths.length === 0) {
      showToast('Please select at least one month.', 'warning');
      return;
    }

    // Build rich payment details reference note
    let methodDetailsNote = '';
    if (paymentMethod === 'Online') {
      const last4 = cardDetails.cardNumber ? cardDetails.cardNumber.replace(/\s/g, '').slice(-4) : '';
      methodDetailsNote = `Card: •••• ${last4 || 'Online Gateway'} | Holder: ${cardDetails.cardholderName || studentUser?.name || 'Student'}`;
    } else if (paymentMethod === 'Bank Transfer') {
      if (!bankDetails.refNumber.trim()) {
        showToast('Please enter the Bank Transfer / Deposit Slip Reference Number.', 'warning');
        return;
      }
      methodDetailsNote = `Bank Ref: ${bankDetails.refNumber.trim()}${bankDetails.bankBranch ? ` | Branch: ${bankDetails.bankBranch}` : ''}${bankDetails.depositorName ? ` | Depositor: ${bankDetails.depositorName}` : ''}`;
    } else if (paymentMethod === 'Cash') {
      methodDetailsNote = `Cashier Ref: ${cashDetails.receiptRef.trim() || 'Counter Settlement'}${cashDetails.counterRemarks ? ` | Remarks: ${cashDetails.counterRemarks}` : ''}`;
    }

    const fullPaymentNotes = [methodDetailsNote, notes.trim()].filter(Boolean).join(' | ');

    setIsSubmitting(true);
    try {
      const chosenSubjects = availableSubjects.filter(s => selectedSubjectIds.includes(s.id));
      const res = await recordStudentMonthlyPayment({
        subjects: chosenSubjects.map(s => s.id),
        selectedMonths,
        monthlyFee: baseMonthlyFee,
        totalAmount: totalCalculatedPayment,
        paymentMethod: paymentMethod === 'Online' ? 'Online' : paymentMethod,
        paymentDate,
        cardType: studentCardType,
        notes: fullPaymentNotes
      });

      if (res?.success && res.data) {
        setSuccessPaymentData(res.data);
        setShowPayForm(false);

        // Instantly generate and download the official payment voucher PDF
        try {
          const dlRecord = {
            id: res.data.receiptNumber || `INV-${res.data._id?.slice(-6).toUpperCase()}`,
            courseTitle: chosenSubjects.map(s => s.name).join(', ') || 'Monthly Tuition Fee',
            amount: res.data.totalAmount,
            method: res.data.paymentMethod || paymentMethod,
            date: paymentDate,
            status: 'Paid',
            month: res.data.month || selectedMonths.join(', '),
            subjects: chosenSubjects,
            notes: fullPaymentNotes
          };
          downloadPaymentReceiptPdf(dlRecord, studentUser);
        } catch (pdfErr) {
          console.warn('PDF download triggered via button:', pdfErr);
        }
      }
    } catch (err) {
      console.error('Payment submission failed:', err);
      showToast(err.message || 'Payment submission failed. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Payments Table Data
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      // Subject filter
      if (filterSubject !== 'All') {
        const title = (p.courseTitle || '').toLowerCase();
        if (!title.includes(filterSubject.toLowerCase())) return false;
      }
      // Month filter
      if (filterMonth !== 'All') {
        const m = (p.month || '').toLowerCase();
        if (!m.includes(filterMonth.toLowerCase())) return false;
      }
      // Method filter
      if (filterMethod !== 'All') {
        const meth = (p.method || p.paymentMethod || '').toLowerCase();
        if (!meth.includes(filterMethod.toLowerCase())) return false;
      }
      // Status filter
      if (filterStatus !== 'All') {
        const st = (p.status || p.paymentStatus || '').toLowerCase();
        if (st !== filterStatus.toLowerCase()) return false;
      }
      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const idMatch = (p.id || '').toLowerCase().includes(q);
        const titleMatch = (p.courseTitle || '').toLowerCase().includes(q);
        const monthMatch = (p.month || '').toLowerCase().includes(q);
        if (!idMatch && !titleMatch && !monthMatch) return false;
      }
      return true;
    });
  }, [payments, filterSubject, filterMonth, filterMethod, filterStatus, searchTerm]);

  // Extract unique subjects from payment history for dropdown
  const uniquePaymentSubjects = useMemo(() => {
    const set = new Set();
    payments.forEach(p => {
      if (p.courseTitle) {
        p.courseTitle.split(',').forEach(s => set.add(s.trim()));
      }
    });
    return Array.from(set).filter(Boolean);
  }, [payments]);

  // Re-download receipt from table row
  const handleDownloadReceipt = (payment) => {
    try {
      showToast(`Generating receipt for ${payment.id}...`, 'info');
      const formattedPayment = {
        id: payment.id || (payment._id ? `INV-${payment._id.slice(-6).toUpperCase()}` : 'INV-OFFICIAL'),
        courseTitle: payment.courseTitle || (Array.isArray(payment.subjects) ? payment.subjects.map(s => s.name || s).join(', ') : 'Tuition Monthly Fee'),
        amount: payment.amount || payment.totalAmount || 0,
        method: payment.method || payment.paymentMethod || 'Online',
        date: payment.date || (payment.paymentDate ? new Date(payment.paymentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
        status: payment.status || payment.paymentStatus || 'Paid',
        month: payment.month || 'Current Month',
        subjects: payment.subjects || payment.raw?.subjects || []
      };
      downloadPaymentReceiptPdf(formattedPayment, studentUser);
      showToast(`Receipt for ${formattedPayment.id} downloaded successfully!`, 'success');
    } catch (err) {
      console.error('Failed to generate receipt PDF:', err);
      showToast('Could not generate receipt PDF. Please try again.', 'error');
    }
  };

  const totalPaid = payments.reduce((acc, curr) => acc + (curr.amount || 0), 0);

  // Download comprehensive payment history statement PDF
  const handleDownloadPaymentStatementPdf = () => {
    try {
      showToast('Generating official payment statement PDF...', 'info');

      const recordsToExport = filteredPayments.length > 0 ? filteredPayments : payments;
      if (recordsToExport.length === 0) {
        showToast('No payment records available to export.', 'warning');
        return;
      }

      const rows = recordsToExport.map((p) => [
        p.id || 'N/A',
        p.courseTitle || 'Monthly Tuition Fee',
        p.month || 'Current',
        p.date || 'N/A',
        p.method || 'Online',
        `Rs. ${Number(p.amount || 0).toLocaleString()}`,
        p.status || 'Paid'
      ]);

      const totalFilteredAmount = recordsToExport.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

      generatePdfReport({
        title: 'Student Tuition & Fee Payment Statement',
        subtitle: `Official billing record for ${studentUser?.name || 'Registered Student'} (${studentUser?.studentId || 'ID0001'})`,
        filename: `Payment_Statement_${(studentUser?.studentId || 'ID0001')}_${new Date().toISOString().split('T')[0]}`,
        orientation: 'landscape',
        generatedBy: `${studentUser?.name || 'Student'} (${studentUser?.studentId || 'ID0001'})`,
        summaryCards: [
          { label: 'Total Investments', value: `Rs. ${totalPaid.toLocaleString()}` },
          { label: 'Invoices Recorded', value: String(payments.length) },
          { label: 'Statement Total', value: `Rs. ${totalFilteredAmount.toLocaleString()}` },
          { label: 'Card Scheme', value: studentCardType || 'Full Card' }
        ],
        filterInfo: [
          { label: 'Student Name', value: studentUser?.name || 'Student' },
          { label: 'Student ID', value: studentUser?.studentId || 'ID0001' },
          { label: 'Grade / Class', value: `${studentUser?.grade || 'General'} (${studentUser?.classType || 'Class'})` },
          { label: 'Subject Filter', value: filterSubject },
          { label: 'Month Filter', value: filterMonth },
          { label: 'Statement Date', value: new Date().toLocaleDateString('en-GB') }
        ],
        headers: [
          'Invoice ID',
          'Subject Description',
          'Month / Period',
          'Payment Date',
          'Payment Method',
          'Amount (LKR)',
          'Status'
        ],
        rows,
        columnStyles: {
          0: { cellWidth: 32, fontStyle: 'bold' },
          1: { cellWidth: 70 },
          2: { cellWidth: 32, halign: 'center' },
          3: { cellWidth: 28, halign: 'center' },
          4: { cellWidth: 28, halign: 'center' },
          5: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
          6: { cellWidth: 25, halign: 'center' }
        }
      });

      showToast('Payment statement PDF downloaded successfully!', 'success');
    } catch (err) {
      console.error('Failed to generate statement PDF:', err);
      showToast('Failed to generate statement PDF: ' + err.message, 'error');
    }
  };

  // Download Due Fees Statement PDF
  const handleDownloadDueFeesPdf = () => {
    try {
      showToast('Generating due fees statement PDF...', 'info');

      const recordsToExport = filteredDueRecords.length > 0 ? filteredDueRecords : allDueRecords;
      if (recordsToExport.length === 0) {
        showToast('No due records found to export.', 'warning');
        return;
      }

      const rows = recordsToExport.map((item) => [
        item.subjectName || 'Subject',
        item.month || 'Month',
        `${item.cardType} (Rs. ${item.baseRate.toLocaleString()})`,
        `Rs. ${item.requiredFee.toLocaleString()}`,
        item.balanceDue > 0 ? `Rs. ${item.balanceDue.toLocaleString()}` : 'Rs. 0 (Settled)',
        item.status
      ]);

      const totalDuesSum = recordsToExport.reduce((acc, curr) => acc + (curr.balanceDue || 0), 0);

      generatePdfReport({
        title: 'Outstanding Monthly Tuition Dues Report',
        subtitle: `Fee dues overview for ${studentUser?.name || 'Registered Student'} (${studentUser?.studentId || 'ID0001'})`,
        filename: `Due_Fees_Statement_${(studentUser?.studentId || 'ID0001')}_${new Date().toISOString().split('T')[0]}`,
        orientation: 'portrait',
        generatedBy: `${studentUser?.name || 'Student'} (${studentUser?.studentId || 'ID0001'})`,
        summaryCards: [
          { label: 'Total Pending Dues', value: `Rs. ${totalDuesSum.toLocaleString()}` },
          { label: 'Outstanding Subjects', value: String(recordsToExport.filter(r => r.balanceDue > 0).length) },
          { label: 'Evaluated Month', value: dueFilterMonth },
          { label: 'Card Scheme', value: studentCardType || 'Full Card' }
        ],
        filterInfo: [
          { label: 'Student Name', value: studentUser?.name || 'Student' },
          { label: 'Student ID', value: studentUser?.studentId || 'ID0001' },
          { label: 'Evaluated Period', value: dueFilterMonth },
          { label: 'Subject Filter', value: dueFilterSubject },
          { label: 'Status Filter', value: dueFilterStatus }
        ],
        headers: [
          'Subject Name',
          'Month',
          'Card Scheme',
          'Standard Fee',
          'Balance Due',
          'Status'
        ],
        rows,
        columnStyles: {
          0: { cellWidth: 50, fontStyle: 'bold' },
          1: { cellWidth: 28, halign: 'center' },
          2: { cellWidth: 35 },
          3: { cellWidth: 25, halign: 'right' },
          4: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
          5: { cellWidth: 22, halign: 'center' }
        }
      });

      showToast('Due fees statement PDF downloaded successfully!', 'success');
    } catch (err) {
      console.error('Failed to generate due fees PDF:', err);
      showToast('Failed to generate PDF: ' + err.message, 'error');
    }
  };

  // Month names constant
  const MONTH_NAMES = useMemo(() => [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ], []);

  const currentMonthName = useMemo(() => {
    return MONTH_NAMES[new Date().getMonth()];
  }, [MONTH_NAMES]);

  // Helper to determine if a subject is fully paid for a month
  const isSubjectPaidForMonth = (subject, monthName) => {
    if (studentCardType === 'Free Card') return true;

    return payments.some(p => {
      const st = (p.status || p.paymentStatus || 'Paid').toLowerCase();
      if (st !== 'paid') return false;

      const pMonth = (p.month || '').toLowerCase();
      const targetM = monthName.toLowerCase();
      if (!pMonth.includes(targetM)) return false;

      // Check subject match
      if (Array.isArray(p.subjects) && p.subjects.length > 0) {
        return p.subjects.some(s => {
          const sId = typeof s === 'object' ? (s._id || s.id) : s;
          const sName = typeof s === 'object' ? s.name : s;
          return (sId && String(sId) === String(subject.id)) ||
                 (sName && String(sName).toLowerCase() === subject.name.toLowerCase());
        });
      } else {
        const title = (p.courseTitle || '').toLowerCase();
        const parts = title.split(',').map(t => t.trim().toLowerCase());
        const hasSub = parts.some(part => part === subject.name.toLowerCase()) || title.includes(subject.name.toLowerCase());
        if (hasSub) {
          const perSubAmount = Number(p.amount || p.totalAmount || 0) / (parts.length || 1);
          const reqFee = Math.round((Number(subject.price) || 2000) * cardMultiplier);
          return perSubAmount >= reqFee || (Number(p.amount || p.totalAmount || 0) >= reqFee && parts.length === 1);
        }
        return false;
      }
    });
  };

  // Evaluated Months: Current month first, plus past and next month
  const evaluatedMonths = useMemo(() => {
    const currentIdx = new Date().getMonth();
    const currentM = MONTH_NAMES[currentIdx];
    const months = [];
    if (currentIdx > 0) months.push(MONTH_NAMES[currentIdx - 1]);
    months.push(currentM);
    if (currentIdx < 11) months.push(MONTH_NAMES[currentIdx + 1]);

    payments.forEach(p => {
      if (p.month) {
        MONTH_NAMES.forEach(m => {
          if (p.month.toLowerCase().includes(m.toLowerCase()) && !months.includes(m)) {
            months.push(m);
          }
        });
      }
    });
    return months;
  }, [MONTH_NAMES, payments]);

  // Generate all fee status records across subjects and evaluated months
  const allDueRecords = useMemo(() => {
    if (!availableSubjects || availableSubjects.length === 0) return [];
    const currentMonthIdx = new Date().getMonth();

    const records = [];
    evaluatedMonths.forEach(m => {
      const monthIdx = MONTH_NAMES.indexOf(m);
      const isPast = monthIdx !== -1 && monthIdx < currentMonthIdx;
      const isCurrent = m.toLowerCase() === currentMonthName.toLowerCase();
      const isUpcoming = monthIdx !== -1 && monthIdx > currentMonthIdx;

      availableSubjects.forEach(sub => {
        const baseRate = Number(sub.price) || 2000;
        const requiredFee = Math.round(baseRate * cardMultiplier);
        const isPaid = isSubjectPaidForMonth(sub, m);
        const balanceDue = (studentCardType === 'Free Card' || isPaid) ? 0 : requiredFee;

        let status = 'Due';
        if (studentCardType === 'Free Card') {
          status = 'Free Card';
        } else if (isPaid) {
          status = 'Paid';
        } else if (isPast) {
          status = 'Overdue';
        } else {
          status = 'Due';
        }

        records.push({
          id: `${sub.id}-${m}`,
          subjectId: sub.id,
          subjectName: sub.name,
          month: m,
          baseRate,
          cardType: studentCardType,
          requiredFee,
          balanceDue,
          status,
          isPast,
          isCurrent,
          isUpcoming
        });
      });
    });

    return records;
  }, [availableSubjects, evaluatedMonths, cardMultiplier, studentCardType, payments, MONTH_NAMES, currentMonthName]);

  // Tab and filter states for Due Fees - DEFAULT TO CURRENT MONTH!
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'due'
  const [dueSearchTerm, setDueSearchTerm] = useState('');
  const [dueFilterMonth, setDueFilterMonth] = useState(() => MONTH_NAMES[new Date().getMonth()]);
  const [dueFilterSubject, setDueFilterSubject] = useState('All');
  const [dueFilterStatus, setDueFilterStatus] = useState('DueOnly'); // 'DueOnly' | 'All' | 'Overdue' | 'Paid'

  const filteredDueRecords = useMemo(() => {
    return allDueRecords.filter(item => {
      // Status filter
      if (dueFilterStatus === 'DueOnly' && item.balanceDue <= 0) return false;
      if (dueFilterStatus === 'Paid' && item.status !== 'Paid') return false;
      if (dueFilterStatus === 'Overdue' && item.status !== 'Overdue') return false;

      // Month filter
      if (dueFilterMonth !== 'All' && item.month.toLowerCase() !== dueFilterMonth.toLowerCase()) return false;

      // Subject filter
      if (dueFilterSubject !== 'All' && item.subjectName.toLowerCase() !== dueFilterSubject.toLowerCase()) return false;

      // Search term
      if (dueSearchTerm.trim()) {
        const q = dueSearchTerm.toLowerCase();
        const subMatch = item.subjectName.toLowerCase().includes(q);
        const monthMatch = item.month.toLowerCase().includes(q);
        if (!subMatch && !monthMatch) return false;
      }
      return true;
    });
  }, [allDueRecords, dueFilterStatus, dueFilterMonth, dueFilterSubject, dueSearchTerm]);

  // Current Month Specific Due Stats
  const currentMonthDueRecords = useMemo(() => {
    return allDueRecords.filter(item => item.isCurrent && item.balanceDue > 0);
  }, [allDueRecords]);

  const currentMonthDueAmount = useMemo(() => {
    return currentMonthDueRecords.reduce((sum, item) => sum + item.balanceDue, 0);
  }, [currentMonthDueRecords]);

  const currentMonthDueCount = currentMonthDueRecords.length;

  // Active filter dues sum for banner & pay all button
  const activeDuesSum = useMemo(() => {
    return filteredDueRecords.filter(r => r.balanceDue > 0).reduce((sum, item) => sum + item.balanceDue, 0);
  }, [filteredDueRecords]);

  const activeDuesCount = useMemo(() => {
    return filteredDueRecords.filter(r => r.balanceDue > 0).length;
  }, [filteredDueRecords]);

  // Quick Pay handlers
  const handleQuickPayDue = (dueItem) => {
    setSelectedSubjectIds([dueItem.subjectId]);
    setSelectedMonths([dueItem.month]);
    setShowPayForm(true);
    showToast(`Ready to settle ${dueItem.subjectName} for ${dueItem.month}. Review payment form below.`, 'info');
    setTimeout(() => {
      document.getElementById('monthly-fee-payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handlePayAllDues = () => {
    const dueItems = filteredDueRecords.filter(item => item.balanceDue > 0);
    if (dueItems.length === 0) {
      showToast('All fees are already settled!', 'info');
      return;
    }
    const uniqueSubIds = Array.from(new Set(dueItems.map(d => d.subjectId)));
    const uniqueMonths = Array.from(new Set(dueItems.map(d => d.month)));

    setSelectedSubjectIds(uniqueSubIds);
    setSelectedMonths(uniqueMonths);
    setShowPayForm(true);
    showToast(`Loaded ${uniqueSubIds.length} subject(s) across ${uniqueMonths.length} month(s) into payment form.`, 'info');
    setTimeout(() => {
      document.getElementById('monthly-fee-payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header with Title and Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E3E8F0] dark:border-[#22314A]">
        <div>
          <h1 className="text-2xl font-bold text-[#0E1B2E] dark:text-[#E8EEF8] tracking-tight">
            Billing & Invoices
          </h1>
          <p className="text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1">
            Review your course enrollments, settle monthly class fees, and download official payment vouchers.
          </p>
        </div>

        {/* Clean, perfectly aligned header controls toolbar */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap self-start lg:self-auto">
          {/* Total Investments Stat Card */}
          <div className="h-[52px] min-w-[130px] px-3.5 py-1.5 rounded-[12px] bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] shadow-sm flex flex-col justify-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5D6B82] dark:text-[#93A3BD] block leading-tight">
              Total Investments
            </span>
            <span className="text-base font-extrabold text-[#0B4F8A] dark:text-[#4DA3FF] leading-tight mt-0.5">
              Rs. {totalPaid.toLocaleString()}
            </span>
          </div>

          {/* Current Month Due Fees Stat Card */}
          <div 
            onClick={() => {
              setActiveTab('due');
              setDueFilterMonth(currentMonthName);
            }}
            className={`h-[52px] min-w-[145px] px-3.5 py-1.5 rounded-[12px] bg-[#FFFFFF] dark:bg-[#111C2E] border shadow-sm transition-all cursor-pointer hover:shadow-md flex flex-col justify-center ${
              currentMonthDueAmount > 0
                ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20'
                : 'border-[#E3E8F0] dark:border-[#22314A]'
            }`}
            title={`Click to view ${currentMonthName} dues`}
          >
            <div className="flex items-center justify-between gap-1.5 leading-tight">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5D6B82] dark:text-[#93A3BD] block truncate">
                {currentMonthName} Due
              </span>
              {currentMonthDueCount > 0 ? (
                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-rose-600 text-white flex-shrink-0">
                  {currentMonthDueCount} Due
                </span>
              ) : (
                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-emerald-600 text-white flex-shrink-0">
                  Settled ✓
                </span>
              )}
            </div>
            <span className={`text-base font-extrabold block leading-tight mt-0.5 ${
              currentMonthDueAmount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}>
              Rs. {currentMonthDueAmount.toLocaleString()}
            </span>
          </div>

          {/* Download Statement (PDF) Button in Header */}
          <button
            type="button"
            onClick={activeTab === 'due' ? handleDownloadDueFeesPdf : handleDownloadPaymentStatementPdf}
            className="h-[52px] px-4 rounded-[12px] bg-white dark:bg-[#111C2E] hover:bg-slate-50 dark:hover:bg-[#15263F] text-brand-navy dark:text-[#38bdf8] border border-[#CBD5E1] dark:border-[#334155] text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 hover:-translate-y-0.5 active:translate-y-0 flex-shrink-0 whitespace-nowrap cursor-pointer"
            title={activeTab === 'due' ? 'Download Due Fees Report (PDF)' : 'Download Official Payment Statement (PDF)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>{activeTab === 'due' ? 'Download Dues (PDF)' : 'Download Statement (PDF)'}</span>
          </button>

          {/* Primary Action Button - Aligned in same row */}
          <button
            type="button"
            onClick={() => setShowPayForm(!showPayForm)}
            className="h-[52px] px-4 rounded-[12px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 hover:-translate-y-0.5 active:translate-y-0 flex-shrink-0 whitespace-nowrap cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span>{showPayForm ? 'Close Form' : '+ Pay Monthly Fee'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification Modal / Banner when payment settles */}
      {successPaymentData && (
        <div className="p-5 rounded-[16px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
                Payment Settled Successfully!
              </h2>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                Voucher <strong className="font-mono">{successPaymentData.receiptNumber || 'REC-STU'}</strong> for <strong>{successPaymentData.month || 'Monthly Fee'}</strong> (LKR {Number(successPaymentData.totalAmount || 0).toLocaleString()}) has been recorded and updated in Admin Portal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <button
              type="button"
              onClick={() => handleDownloadReceipt(successPaymentData)}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download Payment Slip</span>
            </button>
            <button
              type="button"
              onClick={() => setSuccessPaymentData(null)}
              className="px-3 py-2 rounded-lg text-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-xs font-semibold transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Monthly Class Fee Payment Card (Collapsible) */}
      {showPayForm && (
        <div id="monthly-fee-payment-form" className="rounded-[18px] border border-[#E3E8F0] dark:border-[#22314A] bg-[#FFFFFF] dark:bg-[#111C2E] shadow-sm overflow-hidden animate-fadeIn scroll-mt-6">
          {/* Card Header */}
          <div className="p-5 sm:p-6 border-b border-[#E3E8F0] dark:border-[#22314A] bg-[#F8FAFC] dark:bg-[#15263F]/40 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-brand-softTint text-brand-navy dark:bg-[#1e293b] dark:text-[#38bdf8] flex items-center justify-center flex-shrink-0 shadow-sm border border-brand-border/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                  Record Student Monthly Class Fee
                </h2>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD]">
                  Select enrolled subjects, pick month(s) to settle, review auto-calculated total, and record payment.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPayForm(false)}
              className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white p-1 rounded-lg text-lg leading-none"
              title="Close payment form"
            >
              ✕
            </button>
          </div>

          {/* Card Form Body */}
          <form onSubmit={handlePaymentSubmit} className="p-5 sm:p-6 space-y-6">
            {/* Student Info & Card Type Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Student Overview Box */}
              <div className="p-3.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#15263F]/50 border border-[#E2E8F0] dark:border-[#22314A] flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-navy text-white font-bold flex items-center justify-center text-sm shadow-sm">
                  {studentUser?.name ? studentUser.name.slice(0, 2).toUpperCase() : 'ST'}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-medium block">
                    Paying For Student
                  </span>
                  <span className="text-sm font-bold text-[#0F172A] dark:text-[#FFFFFF] truncate block">
                    {studentUser?.name || 'Logged-in Student'}
                  </span>
                  <span className="text-xs font-mono font-semibold text-brand-navy dark:text-[#38bdf8]">
                    {studentUser?.studentId || 'ID0001'} {studentUser?.grade ? `• ${studentUser.grade}` : ''}
                  </span>
                </div>
              </div>

              {/* Card Type / Privilege Box (Locked to Admin Registered Type) */}
              <div className="p-3.5 rounded-[12px] bg-[#F8FAFC] dark:bg-[#15263F]/50 border border-[#E2E8F0] dark:border-[#22314A] flex flex-col justify-center gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    Card Type / Fee Privilege
                  </label>
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                    Locked by Admin
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A]">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      studentCardType === 'Free Card'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : studentCardType === 'Half Card'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {studentCardType}
                    </span>
                    <span className="text-xs text-[#0F172A] dark:text-white font-medium">
                      {studentCardType === 'Free Card'
                        ? '100% Scholarship (Rs. 0 Fee)'
                        : studentCardType === 'Half Card'
                        ? '50% Concessionary Fee'
                        : '100% Standard Tuition Fee'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Select Enrolled Subject(s) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#334155] dark:text-[#CBD5E1]">
                  Select Enrolled Subject(s) <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllSubjects}
                    className="text-[11px] font-semibold text-brand-navy hover:underline dark:text-[#38bdf8]"
                  >
                    Select All
                  </button>
                  <span className="text-[#CBD5E1]">•</span>
                  <button
                    type="button"
                    onClick={handleClearSubjects}
                    className="text-[11px] font-semibold text-[#64748B] hover:underline dark:text-[#94A3B8]"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {availableSubjects.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  No enrolled subjects found. Please contact the administrator or enroll from the All Subjects catalogue.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {availableSubjects.map((sub) => {
                    const isChecked = selectedSubjectIds.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleToggleSubject(sub.id)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                          isChecked
                            ? 'bg-brand-softTint border-brand-navy/60 shadow-sm dark:bg-[#15263F] dark:border-[#38bdf8]'
                            : 'bg-[#F8FAFC] dark:bg-[#0F172A]/40 border-[#E2E8F0] dark:border-[#22314A] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-md border flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${
                              isChecked
                                ? 'bg-brand-navy border-brand-navy text-white dark:bg-[#38bdf8] dark:border-[#38bdf8] dark:text-black'
                                : 'border-[#CBD5E1] bg-white dark:bg-[#1E293B]'
                            }`}
                          >
                            {isChecked ? '✓' : ''}
                          </span>
                          <span className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                            {sub.name}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-semibold text-brand-navy dark:text-[#38bdf8] flex-shrink-0">
                          Rs. {Number(sub.price).toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Select Month(s) via Month Picker */}
            <div className="space-y-1.5">
              <PaymentMonthPicker
                selectedMonths={selectedMonths}
                onChange={setSelectedMonths}
                monthlyFee={baseMonthlyFee}
                currency="LKR"
              />
            </div>

            {/* Payment Method & Date Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <ThemeSelect
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-xs font-semibold"
                >
                  <option value="Online">Online / Card Payment</option>
                  <option value="Bank Transfer">Bank Transfer / Direct Deposit</option>
                  <option value="Cash">Cash Deposit</option>
                </ThemeSelect>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Payment Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                  required
                />
              </div>
            </div>

            {/* Dedicated Dynamic Payment Details Section */}
            <div className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-[#15263F]/50 border border-[#E2E8F0] dark:border-[#22314A] space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#22314A] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0E1B2E] dark:text-[#E8EEF8] flex items-center gap-2">
                  <span>💳</span>
                  {paymentMethod === 'Online' && 'Online / Card Payment Details'}
                  {paymentMethod === 'Bank Transfer' && 'Bank Transfer / Direct Deposit Details'}
                  {paymentMethod === 'Cash' && 'Institute Cashier Payment Details'}
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span>🔒</span> Verified & Secure
                </span>
              </div>

              {/* Mode A: Online Card Details */}
              {paymentMethod === 'Online' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Cardholder Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Shenal Perera"
                        value={cardDetails.cardholderName}
                        onChange={(e) => setCardDetails(prev => ({ ...prev, cardholderName: e.target.value }))}
                        className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Card Number (16 Digits)
                      </label>
                      <input
                        type="text"
                        placeholder="4532 8920 1029 4821"
                        maxLength="19"
                        value={cardDetails.cardNumber}
                        onChange={handleCardNumberChange}
                        className="w-full text-xs font-mono p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Expiry Date (MM/YY)
                      </label>
                      <input
                        type="text"
                        placeholder="MM/YY (e.g. 10/28)"
                        maxLength="5"
                        value={cardDetails.expiry}
                        onChange={handleExpiryChange}
                        className="w-full text-xs font-mono p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Security CVC / CVV
                      </label>
                      <input
                        type="password"
                        placeholder="•••"
                        maxLength="4"
                        value={cardDetails.cvc}
                        onChange={handleCvcChange}
                        className="w-full text-xs font-mono p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Optional Note / Reference
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Card payment note"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5 pt-1">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>Encrypted with 256-bit SSL gateway. Instant official receipt will be generated upon confirmation.</span>
                  </p>
                </div>
              )}

              {/* Mode B: Bank Transfer Details */}
              {paymentMethod === 'Bank Transfer' && (
                <div className="space-y-3 animate-fadeIn">
                  {/* Institute Bank Account Information Card */}
                  <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-bold text-brand-navy dark:text-blue-300 block">
                        Educo Institute Official Bank Account
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#0F172A] dark:text-white font-medium">
                        <span>Bank: <strong>Commercial Bank of Ceylon</strong></span>
                        <span>Account: <strong className="font-mono text-sm text-brand-navy dark:text-sky-400">8009 2341 5500</strong></span>
                        <span>Branch: <strong>Colombo City Branch</strong></span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyAccount}
                      className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-bold hover:bg-brand-navyHover transition-all flex items-center gap-1.5 self-start sm:self-center shadow-sm"
                    >
                      <span>{copiedAccount ? '✓ Copied!' : '📋 Copy Acc No'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Bank Transfer / Slip Ref No <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. TXN-948210 / CDM-449"
                        value={bankDetails.refNumber}
                        onChange={(e) => setBankDetails(prev => ({ ...prev, refNumber: e.target.value }))}
                        className="w-full text-xs font-mono font-semibold p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Depositing Bank / Branch
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Commercial Bank - Kandy or App"
                        value={bankDetails.bankBranch}
                        onChange={(e) => setBankDetails(prev => ({ ...prev, bankBranch: e.target.value }))}
                        className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Depositor Name / Notes
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Shenal Perera / Guardian"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Mode C: Cash Deposit Details */}
              {paymentMethod === 'Cash' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
                    ℹ️ <strong>Cash Settlement:</strong> Please submit cash payments directly at the Educo Institute Main Billing Counter. You can record the cashier voucher number below to instantly synchronize your portal invoice.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Cashier Receipt / Counter Token Ref
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CSH-94821 or Main Desk Counter"
                        value={cashDetails.receiptRef}
                        onChange={(e) => setCashDetails(prev => ({ ...prev, receiptRef: e.target.value }))}
                        className="w-full text-xs font-mono p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        Counter Remarks / Notes
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Paid in full at institute counter"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Total Calculation & Action Submit Row */}
            <div className="p-4 rounded-[14px] bg-[#F8FAFC] dark:bg-[#15263F]/40 border border-[#E2E8F0] dark:border-[#22314A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block">
                  Payment Summary ({selectedSubjectIds.length} Subject{selectedSubjectIds.length === 1 ? '' : 's'} × {selectedMonths.length} Month{selectedMonths.length === 1 ? '' : 's'})
                </span>
                <span className="text-xl sm:text-2xl font-black text-brand-navy dark:text-[#38bdf8] tracking-tight">
                  LKR {totalCalculatedPayment.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                {studentCardType !== 'Full Card' && (
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold ml-2">
                    ({studentCardType} discount applied)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPayForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || selectedSubjectIds.length === 0 || selectedMonths.length === 0}
                  className="px-6 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navyHover disabled:opacity-50 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>Pay & Confirm (LKR {totalCalculatedPayment.toLocaleString()})</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Main Navigation Tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E3E8F0] dark:border-[#22314A] pt-1">
        <div className="flex items-center gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'border-brand-navy text-brand-navy dark:border-[#38bdf8] dark:text-[#38bdf8] bg-white dark:bg-[#111C2E]'
                : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0E1B2E] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#15263F]/40'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Payment History</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F1F5F9] dark:bg-[#1E293B] text-[#475569] dark:text-[#94A3B8]">
              {payments.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'due'}
            onClick={() => {
              setActiveTab('due');
              setDueFilterMonth(currentMonthName);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'due'
                ? 'border-rose-600 text-rose-700 dark:border-rose-400 dark:text-rose-400 bg-white dark:bg-[#111C2E]'
                : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0E1B2E] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-[#15263F]/40'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Due Class Fees</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              currentMonthDueCount > 0
                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 font-extrabold'
                : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
            }`}>
              {currentMonthDueCount} Due
            </span>
          </button>
        </div>
      </div>

      {/* Due Class Fees Section */}
      {activeTab === 'due' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Header row with count & info */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                Outstanding Monthly Class Fees
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Review unsettled class fees for your enrolled subjects ({dueFilterMonth === 'All' ? 'All Months' : `${dueFilterMonth} 2026`}).
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Showing <strong>{filteredDueRecords.length}</strong> record{filteredDueRecords.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={handleDownloadDueFeesPdf}
                className="px-3 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-bold transition-all shadow-sm inline-flex items-center gap-1.5 cursor-pointer hover:-translate-y-0.5"
                title="Download outstanding due fees statement as PDF"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Download Dues (PDF)</span>
              </button>
            </div>
          </div>

          {/* Alert Banner */}
          {activeDuesCount > 0 ? (
            <div className="p-4 sm:p-5 rounded-[16px] bg-gradient-to-r from-amber-50 via-rose-50 to-orange-50 dark:from-amber-950/30 dark:via-rose-950/30 dark:to-orange-950/20 border border-amber-200 dark:border-amber-800/60 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-200">
                      Pending Class Fee Dues Detected
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-rose-600 text-white">
                      {activeDuesCount} Due Subject{activeDuesCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-1">
                    You have <strong>Rs. {activeDuesSum.toLocaleString()}</strong> in outstanding tuition fees for {dueFilterMonth === 'All' ? 'selected months' : dueFilterMonth}. Settle online to retain continuous class and exam access.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePayAllDues}
                className="px-4 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Pay All Due Fees (Rs. {activeDuesSum.toLocaleString()})</span>
              </button>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-[16px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 shadow-sm flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  All Monthly Class Fees Up To Date!
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Great job! You have no outstanding or overdue subject fees for {dueFilterMonth === 'All' ? 'the selected period' : dueFilterMonth}.
                </p>
              </div>
            </div>
          )}

          {/* Due Filters Bar */}
          <div className="p-3 rounded-[14px] bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {/* Search Box */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search subject or month..."
                value={dueSearchTerm}
                onChange={(e) => setDueSearchTerm(e.target.value)}
                className="w-full text-xs p-2 pl-7 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#64748B] absolute left-2 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Month Filter - Defaults to Current Month */}
            <div>
              <ThemeSelect
                value={dueFilterMonth}
                onChange={(e) => setDueFilterMonth(e.target.value)}
              >
                <option value={currentMonthName}>{currentMonthName} (Current Month)</option>
                <option value="All">All Evaluated Months</option>
                {evaluatedMonths.filter(m => m !== currentMonthName).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </ThemeSelect>
            </div>

            {/* Subject Filter */}
            <div>
              <ThemeSelect
                value={dueFilterSubject}
                onChange={(e) => setDueFilterSubject(e.target.value)}
              >
                <option value="All">All Subjects ({availableSubjects.length})</option>
                {availableSubjects.map(sub => (
                  <option key={sub.id} value={sub.name}>{sub.name}</option>
                ))}
              </ThemeSelect>
            </div>

            {/* Status Filter + Reset */}
            <div className="flex items-center gap-1.5">
              <ThemeSelect
                value={dueFilterStatus}
                onChange={(e) => setDueFilterStatus(e.target.value)}
              >
                <option value="DueOnly">Unpaid / Due Only</option>
                <option value="All">All Records</option>
                <option value="Overdue">Overdue Only</option>
                <option value="Paid">Fully Paid</option>
              </ThemeSelect>
              {(dueFilterMonth !== currentMonthName || dueFilterSubject !== 'All' || dueFilterStatus !== 'DueOnly' || dueSearchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setDueFilterMonth(currentMonthName);
                    setDueFilterSubject('All');
                    setDueFilterStatus('DueOnly');
                    setDueSearchTerm('');
                  }}
                  className="px-2 py-2 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900 transition-colors cursor-pointer"
                  title="Reset to Current Month"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Due Table - NO PAID COLUMN */}
          {filteredDueRecords.length === 0 ? (
            <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#111C2E] rounded-[16px] border border-[#E3E8F0] dark:border-[#22314A] shadow-sm">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#0E1B2E] dark:text-[#E8EEF8]">
                No due records match your criteria
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#93A3BD] mt-1 max-w-sm mx-auto">
                All class fees in this selection are settled, or you can adjust filters to view other months and records.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[16px] border border-[#E3E8F0] dark:border-[#22314A] bg-[#FFFFFF] dark:bg-[#111C2E] shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E3E8F0] dark:border-[#22314A] bg-[#F8FAFC] dark:bg-[#15263F] text-[11px] font-bold text-[#64748B] dark:text-[#93A3BD] uppercase tracking-wider">
                      <th scope="col" className="py-3.5 px-4 sm:px-6">Subject</th>
                      <th scope="col" className="py-3.5 px-4">Month / Period</th>
                      <th scope="col" className="py-3.5 px-4">Card Scheme & Rate</th>
                      <th scope="col" className="py-3.5 px-4 text-right">Due Class Fee (LKR)</th>
                      <th scope="col" className="py-3.5 px-4 text-center">Status</th>
                      <th scope="col" className="py-3.5 px-4 sm:px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#22314A] text-[#0E1B2E] dark:text-[#E8EEF8]">
                    {filteredDueRecords.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#15263F]/50 transition-colors">
                        <td className="py-4 px-4 sm:px-6">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-brand-softTint dark:bg-[#15263F] text-brand-navy dark:text-[#4DA3FF] flex items-center justify-center font-bold text-xs flex-shrink-0">
                              {item.subjectName.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-xs sm:text-sm text-[#0E1B2E] dark:text-[#E8EEF8]">
                                {item.subjectName}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                Enrolled Class
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#334155] dark:text-[#E2E8F0]">
                              {item.month}
                            </span>
                            {item.isCurrent && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                Current
                              </span>
                            )}
                            {item.isPast && item.balanceDue > 0 && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                Overdue
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs">
                            <span className="font-semibold text-[#0E1B2E] dark:text-[#E8EEF8]">
                              Rs. {item.requiredFee.toLocaleString()}
                            </span>
                            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] block">
                              {item.cardType} {item.cardType === 'Half Card' ? '(50% off)' : ''}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-extrabold text-sm">
                          {item.balanceDue > 0 ? (
                            <span className="text-rose-600 dark:text-rose-400">
                              Rs. {item.balanceDue.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Rs. 0
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          {item.balanceDue === 0 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                              ✓ Paid
                            </span>
                          ) : item.status === 'Overdue' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900">
                              ⚠️ Overdue
                            </span>
                          ) : item.status === 'Free Card' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                              Free Card
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900">
                              Unpaid / Due
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 sm:px-6 text-right">
                          {item.balanceDue > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleQuickPayDue(item)}
                              className="px-3 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm hover:-translate-y-0.5 cursor-pointer"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                              </svg>
                              <span>Pay Now</span>
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                              <span>✓</span> Settled
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Billing & Invoices History Table */}
      {activeTab === 'history' && (
      <div className="space-y-3 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
              Payment Receipts & Invoice History
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Filter payments by subject, month, method, or search invoice IDs.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Showing <strong>{filteredPayments.length}</strong> of <strong>{payments.length}</strong> record{payments.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={handleDownloadPaymentStatementPdf}
              className="px-3.5 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-bold transition-all shadow-sm inline-flex items-center gap-1.5 cursor-pointer hover:-translate-y-0.5"
              title="Download payment receipts & invoice history statement as PDF"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Dropdown Filters Bar */}
        <div className="p-3 rounded-[14px] bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search Invoice / Subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs p-2 pl-7 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white outline-none focus:border-brand-navy"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#64748B] absolute left-2 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Subject Dropdown Filter */}
          <div>
            <ThemeSelect
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
            >
              <option value="All">All Subjects</option>
              {uniquePaymentSubjects.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </ThemeSelect>
          </div>

          {/* Month Dropdown Filter */}
          <div>
            <ThemeSelect
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            >
              <option value="All">All Months</option>
              {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </ThemeSelect>
          </div>

          {/* Method Dropdown Filter */}
          <div>
            <ThemeSelect
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
            >
              <option value="All">All Methods</option>
              <option value="Online">Online / Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash Deposit</option>
            </ThemeSelect>
          </div>

          {/* Status Dropdown Filter + Reset */}
          <div className="flex items-center gap-1.5">
            <ThemeSelect
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </ThemeSelect>
            {(filterSubject !== 'All' || filterMonth !== 'All' || filterMethod !== 'All' || filterStatus !== 'All' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setFilterSubject('All');
                  setFilterMonth('All');
                  setFilterMethod('All');
                  setFilterStatus('All');
                  setSearchTerm('');
                }}
                className="px-2 py-2 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900 transition-colors"
                title="Reset Filters"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#111C2E] rounded-[16px] border border-[#E3E8F0] dark:border-[#22314A] shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-[#0E1B2E] dark:text-[#E8EEF8]">
              No payments match your filter criteria
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#93A3BD] mt-1 max-w-sm mx-auto">
              Try adjusting your dropdown filters or clear filters to view all records.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[16px] border border-[#E3E8F0] dark:border-[#22314A] bg-[#FFFFFF] dark:bg-[#111C2E] shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E3E8F0] dark:border-[#22314A] bg-[#F8FAFC] dark:bg-[#15263F] text-[11px] font-bold text-[#64748B] dark:text-[#93A3BD] uppercase tracking-wider">
                    <th scope="col" className="py-3.5 px-4 sm:px-6">Invoice ID</th>
                    <th scope="col" className="py-3.5 px-4">Subject Description</th>
                    <th scope="col" className="py-3.5 px-4">Month / Period</th>
                    <th scope="col" className="py-3.5 px-4 hidden sm:table-cell">Date</th>
                    <th scope="col" className="py-3.5 px-4 hidden md:table-cell">Method</th>
                    <th scope="col" className="py-3.5 px-4 text-right">Amount</th>
                    <th scope="col" className="py-3.5 px-4 text-center">Status</th>
                    <th scope="col" className="py-3.5 px-4 sm:px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#22314A] text-[#0E1B2E] dark:text-[#E8EEF8]">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#15263F]/50 transition-colors">
                      <td className="py-4 px-4 sm:px-6 font-mono text-xs font-bold text-[#0B4F8A] dark:text-[#4DA3FF]">
                        {p.id}
                      </td>
                      <td className="py-4 px-4 font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] max-w-xs truncate">
                        {p.courseTitle || 'Tuition Fee'}
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                        <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
                          {p.month || 'Current'}
                        </span>
                      </td>
                      <td className="py-4 px-4 hidden sm:table-cell text-xs text-[#64748B] dark:text-[#93A3BD]">
                        {p.date}
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell text-xs text-[#64748B] dark:text-[#93A3BD]">
                        {p.method}
                      </td>
                      <td className="py-4 px-4 text-right font-bold text-[#0B4F8A] dark:text-[#4DA3FF]">
                        Rs. {Number(p.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                          {p.status || 'Paid'}
                        </span>
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(p)}
                          className="px-3 py-1.5 rounded-lg bg-brand-softTint hover:bg-brand-navy hover:text-white text-brand-navy dark:bg-[#15263F] dark:text-[#4DA3FF] text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-sm"
                          title="Download Official PDF Payment Receipt"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span>Receipt (PDF)</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
