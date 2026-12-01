import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { authenticatedFetch } from '../../utils/apiHelper';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { generateStudentIdCardPdf, generateStudentIdCardReceiptPdf } from '../../utils/studentIdCardGenerator';
import { getImageUrl } from '../../utils/imageUtils';
import './StudentsPage.css';

const TIME_OPTIONS = [
  '07:00 AM', '07:30 AM', '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
  '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:00 PM'
];

const DAY_OPTIONS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const GRADE_OPTIONS = [
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5',
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10',
  'Grade 11', 'Grade 12', 'Grade 13'
];

/**
 * Auto-calculate school grade from Date of Birth.
 * Rule: Age 6 = Grade 1 (Grade = Age - 5)
 */
export const calculateGradeFromBirthdate = (birthdateStr) => {
  if (!birthdateStr) return '';
  const birthDate = new Date(birthdateStr);
  if (isNaN(birthDate.getTime())) return '';

  const currentYear = new Date().getFullYear();
  const birthYear = birthDate.getFullYear();
  const age = currentYear - birthYear;

  if (age <= 0) return '';

  const gradeNum = age - 5;
  if (gradeNum <= 1) {
    return 'Grade 1';
  } else if (gradeNum >= 13) {
    return 'Grade 13';
  } else {
    return `Grade ${gradeNum}`;
  }
};

const INITIAL_FORM_STATE = {
  // 1. Student Details
  name: '',
  birthday: '',
  gender: '',
  studentId: '',
  grade: '',
  // 2. Parent / Guardian Details
  guardianName: '',
  guardianRelationship: 'Father',
  guardianTelephone: '',
  guardianEmail: '',
  guardianAddress: '',
  // 3. Class Details
  subject: '',
  teacherName: '',
  classType: 'Physical',
  classDay: 'Saturday',
  startTime: '08:30 AM',
  endTime: '10:30 AM',
  classLocation: '',
  // 4. Login Details (for LMS)
  username: '',
  password: '',
  // 5. Registration Details
  registrationDate: new Date().toISOString().split('T')[0],
  registrationStatus: 'Active',
  cardType: 'Full Card',
  paymentStatus: 'Pending',
  admissionFee: '',
  monthlyClassFee: '',
  totalFee: 0,
  // 6. Student ID Card Details
  idCardOption: 'has_card', // 'has_card' | 'no_card'
  idCardNumber: '',
  idCardFulfillment: 'pickup', // 'pickup' | 'cod'
  idCardFee: 500,
  idCardDeliveryFee: 150,
  idCardPaymentMethod: 'Cash', // 'Cash' | 'Card' | 'Bank transfer'
  idCardAmountReceived: '',
  idCardCodContact: '',
  idCardCodCity: '',
  idCardCodAddress: '',
  idCardStatus: 'Existing', // 'Existing' | 'Ready for pickup' | 'Pending delivery' | 'Delivered'
  idCardPaymentStatus: 'Not applicable',
  idCardReceiptNumber: '',
  idCardReferenceNumber: '',
  idCardPickupPaid: false,
  idCardCodConfirmed: false
};

const StudentsPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const { instituteName, logoUrl } = useSettings();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'register' | 'id_card'
  const [editingStudent, setEditingStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [idCardErrors, setIdCardErrors] = useState({});
  const [idCardGenerating, setIdCardGenerating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [classModeFilter, setClassModeFilter] = useState('All');
  const [cardTypeFilter, setCardTypeFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, gradeFilter, classModeFilter, cardTypeFilter, dateFilter]);

  // Add Subject Modal State
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [selectedStudentForSubject, setSelectedStudentForSubject] = useState(null);
  const [submittingAddSubject, setSubmittingAddSubject] = useState(false);
  const [addSubjectError, setAddSubjectError] = useState('');
  const [addSubjectFormData, setAddSubjectFormData] = useState({
    subject: '',
    teacherName: '',
    classType: 'Physical',
    classDay: 'Saturday',
    startTime: '08:30 AM',
    endTime: '10:30 AM',
    classLocation: '',
    registrationDate: new Date().toISOString().split('T')[0],
    registrationStatus: 'Active',
    cardType: 'Full Card',
    paymentStatus: 'Pending',
    paymentMethod: 'Cash',
    admissionFee: '0',
    monthlyClassFee: '',
    totalFee: 0
  });

  // Remove / Drop Subject Confirmation State
  const [showRemoveConfirmModal, setShowRemoveConfirmModal] = useState(false);
  const [subjectToRemove, setSubjectToRemove] = useState(null);
  const [submittingRemoveSubject, setSubmittingRemoveSubject] = useState(false);

  // ==========================================================================
  // Student ID Card Tab State
  // ==========================================================================
  const [selectedStudentForCard, setSelectedStudentForCard] = useState(null);
  const [cardModalSearch, setCardModalSearch] = useState('');
  const [cardModalViewMode, setCardModalViewMode] = useState('auto'); // 'preview' | 'form'
  const [cardModalErrors, setCardModalErrors] = useState({});
  const [cardModalLoading, setCardModalLoading] = useState(false);
  const [cardModalData, setCardModalData] = useState({
    idCardOption: 'has_card', // 'has_card' | 'no_card'
    idCardNumber: '',
    idCardFulfillment: 'pickup', // 'pickup' | 'cod'
    idCardFee: 500,
    idCardDeliveryFee: 150,
    idCardPaymentMethod: 'Cash',
    idCardAmountReceived: '500',
    idCardCodContact: '',
    idCardCodCity: '',
    idCardCodAddress: '',
    idCardStatus: 'Existing',
    idCardPaymentStatus: 'Not applicable',
    idCardReceiptNumber: '',
    idCardReferenceNumber: '',
    idCardPickupPaid: false,
    idCardCodConfirmed: false
  });

  const [cardModalFilterTab, setCardModalFilterTab] = useState('all'); // 'all', 'requested', 'issued'

  const cardRequestedCount = useMemo(() => {
    return students.filter(s => ((s.idCardStatus === 'Requested' || s.idCardRequested) && !s.idCardNumber)).length;
  }, [students]);

  const cardModalFilteredStudents = useMemo(() => {
    let list = students;
    if (cardModalFilterTab === 'requested') {
      list = list.filter(s => (s.idCardStatus === 'Requested' || s.idCardRequested) && !s.idCardNumber);
    } else if (cardModalFilterTab === 'issued') {
      list = list.filter(s => Boolean(s.idCardNumber && s.idCardNumber.trim()));
    }

    if (cardModalSearch.trim()) {
      const q = cardModalSearch.toLowerCase();
      list = list.filter(s => 
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.grade && s.grade.toLowerCase().includes(q)) ||
        (s.mobile && s.mobile.toLowerCase().includes(q)) ||
        (s.idCardNumber && s.idCardNumber.toLowerCase().includes(q)) ||
        (s.idCardStatus && s.idCardStatus.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      const aReq = ((a.idCardStatus === 'Requested' || a.idCardRequested) && !a.idCardNumber) ? 1 : 0;
      const bReq = ((b.idCardStatus === 'Requested' || b.idCardRequested) && !b.idCardNumber) ? 1 : 0;
      if (bReq !== aReq) return bReq - aReq; // Requested first!
      return (a.studentId || '').localeCompare(b.studentId || '');
    });
  }, [students, cardModalSearch, cardModalFilterTab]);

  useEffect(() => {
    fetchStudents();
    fetchSubjects();

    const interval = setInterval(() => {
      fetchStudents();
    }, 8000);

    const handleFocus = () => {
      fetchStudents();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await authenticatedFetch(`${API_CONFIG.API_URL}/students`, {
        method: 'GET',
      });
      const data = await response.json();
      if (data.success) {
        setStudents(data.data || []);
        return data.data || [];
      } else {
        console.error('Failed to fetch students:', data.message);
        return [];
      }
    } catch (err) {
      console.error('Error fetching students:', err);
      return [];
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      if (data.success && data.data) {
        setSubjects(data.data);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'birthday') {
      const autoGrade = calculateGradeFromBirthdate(value);
      setFormData(prev => ({
        ...prev,
        birthday: value,
        grade: autoGrade || prev.grade
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    setError('');
  };

  // Handle Admission Fee and Monthly Class Fee changes and auto-calculate Total Fee
  const handleFeeChange = (e) => {
    const { name, value } = e.target;
    // Allow numbers and decimal
    const cleanVal = value.replace(/[^\d.]/g, '');
    setFormData(prev => {
      const adm = parseFloat(name === 'admissionFee' ? cleanVal : prev.admissionFee) || 0;
      const mon = parseFloat(name === 'monthlyClassFee' ? cleanVal : prev.monthlyClassFee) || 0;
      const calcTotal = Math.round((adm + mon) * 100) / 100;
      return {
        ...prev,
        [name]: cleanVal,
        totalFee: calcTotal
      };
    });
    setError('');
  };

  // Handle parent contact number input with Sri Lankan +94 format
  const handleGuardianTelephoneChange = (e) => {
    let value = e.target.value;
    value = value.replace(/[^\d+]/g, '');
    if (value.startsWith('+94')) {
      value = value.substring(3);
    } else if (value.startsWith('0')) {
      value = value.substring(1);
    }
    value = value.replace(/\D/g, '');
    setFormData(prev => ({
      ...prev,
      guardianTelephone: value
    }));
    setError('');
  };

  // Handle Card Type (Full / Half / Free) change and auto-calculate Monthly Class Fee & Total Fee
  const handleCardTypeChange = (newCardType) => {
    setFormData(prev => {
      let basePrice = 0;
      const foundSub = subjects.find(s => s.name === prev.subject || s._id === prev.subject);
      if (foundSub && foundSub.price !== undefined && foundSub.price !== null) {
        basePrice = Number(foundSub.price) || 0;
      } else if (prev.monthlyClassFee !== '') {
        const curFee = parseFloat(prev.monthlyClassFee) || 0;
        if (prev.cardType === 'Half Card') {
          basePrice = curFee * 2;
        } else if (prev.cardType === 'Full Card') {
          basePrice = curFee;
        }
      }

      let newMon = 0;
      if (newCardType === 'Free Card') {
        newMon = 0;
      } else if (newCardType === 'Half Card') {
        newMon = Math.round((basePrice / 2) * 100) / 100;
      } else {
        newMon = basePrice;
      }

      const adm = parseFloat(prev.admissionFee) || 0;
      const tot = Math.round((adm + newMon) * 100) / 100;

      return {
        ...prev,
        cardType: newCardType,
        monthlyClassFee: String(newMon),
        totalFee: tot
      };
    });
    setError('');
  };

  // When subject dropdown is changed, auto-fill teacher and default monthly price based on cardType
  const handleSubjectChange = (e) => {
    const selectedName = e.target.value;
    const foundSubject = subjects.find(s => s.name === selectedName || s._id === selectedName);
    const assignedTeacher = foundSubject?.conductedBy?.name || '';
    const basePrice = (foundSubject?.price !== undefined && foundSubject?.price !== null) ? Number(foundSubject.price) : 0;

    setFormData(prev => {
      let monthlyFee = '';
      if (prev.cardType === 'Free Card') {
        monthlyFee = '0';
      } else if (prev.cardType === 'Half Card') {
        monthlyFee = String(Math.round((basePrice / 2) * 100) / 100);
      } else {
        monthlyFee = String(basePrice);
      }

      const adm = parseFloat(prev.admissionFee) || 0;
      const mon = parseFloat(monthlyFee) || 0;
      return {
        ...prev,
        subject: selectedName,
        teacherName: assignedTeacher || prev.teacherName,
        monthlyClassFee: monthlyFee,
        totalFee: Math.round((adm + mon) * 100) / 100
      };
    });
    setError('');
  };

  const handleEdit = (student) => {
    setEditingStudent(student);

    // Format dates (YYYY-MM-DD)
    const birthdayDate = student.birthday 
      ? new Date(student.birthday).toISOString().split('T')[0] 
      : '';
    const registrationDateValue = student.registrationDate 
      ? new Date(student.registrationDate).toISOString().split('T')[0] 
      : (student.createdAt ? new Date(student.createdAt).toISOString().split('T')[0] : '');

    // Parse Guardian Phone (strip +94 / leading 0)
    let rawContact = student.guardianTelephone || student.mobile || '';
    if (rawContact.startsWith('+94')) {
      rawContact = rawContact.substring(3);
    } else if (rawContact.startsWith('0')) {
      rawContact = rawContact.substring(1);
    }
    rawContact = rawContact.replace(/\D/g, '');

    // Parse Subject name
    let subjectName = student.subject || '';
    if (!subjectName && student.subjects && student.subjects.length > 0) {
      const firstSub = student.subjects[0];
      subjectName = typeof firstSub === 'object' ? firstSub.name : firstSub;
    }

    // Parse Guardian Name
    const guardianFullName = student.guardianName || `${student.guardianFirstName || ''} ${student.guardianLastName || ''}`.trim();

    // Parse Class Time (split "08:30 AM - 10:30 AM")
    let startT = '08:30 AM';
    let endT = '10:30 AM';
    if (student.classTime && student.classTime.includes('-')) {
      const parts = student.classTime.split('-').map(p => p.trim());
      if (parts[0]) startT = parts[0];
      if (parts[1]) endT = parts[1];
    }

    const admFee = student.admissionFee !== undefined && student.admissionFee !== null ? String(student.admissionFee) : '';
    const monFee = student.monthlyClassFee !== undefined && student.monthlyClassFee !== null ? String(student.monthlyClassFee) : '';
    const totFee = student.totalFee !== undefined && student.totalFee !== null ? student.totalFee : (((parseFloat(admFee) || 0) + (parseFloat(monFee) || 0)) || (student.totalPrice || 0));

    setFormData({
      name: student.name || '',
      birthday: birthdayDate,
      gender: student.gender || '',
      studentId: student.studentId || '',
      grade: student.grade || '',
      guardianName: guardianFullName,
      guardianRelationship: student.guardianRelationship || 'Father',
      guardianTelephone: rawContact,
      guardianEmail: student.guardianEmail || '',
      guardianAddress: student.guardianAddress || '',
      subject: subjectName,
      teacherName: student.teacherName || '',
      classType: student.classType || 'Physical',
      classDay: student.classDay || 'Saturday',
      startTime: startT,
      endTime: endT,
      classLocation: student.classLocation || '',
      username: student.username || student.email || '',
      password: '', // Kept empty for security; enter only if modifying
      registrationDate: registrationDateValue || new Date().toISOString().split('T')[0],
      registrationStatus: student.registrationStatus || 'Active',
      cardType: student.cardType || student.enrolledSubjects?.[0]?.cardType || 'Full Card',
      paymentStatus: student.paymentStatus || 'Pending',
      admissionFee: admFee,
      monthlyClassFee: monFee,
      totalFee: totFee,
      // 6. Student ID Card Details
      idCardOption: student.idCardOption || (student.idCardNumber ? 'has_card' : 'has_card'),
      idCardNumber: student.idCardNumber || '',
      idCardFulfillment: student.idCardFulfillment || 'pickup',
      idCardFee: student.idCardFee !== undefined ? student.idCardFee : 500,
      idCardDeliveryFee: student.idCardDeliveryFee !== undefined ? student.idCardDeliveryFee : 150,
      idCardPaymentMethod: student.idCardPaymentMethod || 'Cash',
      idCardAmountReceived: student.idCardTotalPaid ? String(student.idCardTotalPaid) : '',
      idCardCodContact: student.idCardDeliveryDetails?.contactNumber || rawContact,
      idCardCodCity: student.idCardDeliveryDetails?.city || '',
      idCardCodAddress: student.idCardDeliveryDetails?.deliveryAddress || student.guardianAddress || '',
      idCardStatus: student.idCardStatus || (student.idCardNumber ? 'Existing' : 'None'),
      idCardPaymentStatus: student.idCardPaymentStatus || 'Not applicable',
      idCardReceiptNumber: student.idCardReceiptNumber || '',
      idCardReferenceNumber: student.idCardDeliveryDetails?.referenceNumber || '',
      idCardPickupPaid: student.idCardFulfillment === 'pickup' && student.idCardPaymentStatus === 'Paid',
      idCardCodConfirmed: student.idCardFulfillment === 'cod' && Boolean(student.idCardNumber)
    });
    setIdCardErrors({});

    setActiveTab('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingStudent(null);
    setFormData(INITIAL_FORM_STATE);
    setIdCardErrors({});
    setActiveTab('directory');
    setError('');
  };

  // Add Subject Handlers
  const handleOpenAddSubject = (student) => {
    setSelectedStudentForSubject(student);
    setAddSubjectError('');
    setAddSubjectFormData({
      subject: '',
      teacherName: '',
      classType: 'Physical',
      classDay: 'Saturday',
      startTime: '08:30 AM',
      endTime: '10:30 AM',
      classLocation: '',
      registrationDate: new Date().toISOString().split('T')[0],
      registrationStatus: 'Active',
      cardType: student?.cardType || student?.enrolledSubjects?.[0]?.cardType || 'Full Card',
      paymentStatus: 'Pending',
      paymentMethod: 'Cash',
      admissionFee: '0',
      monthlyClassFee: '',
      totalFee: 0
    });
    setShowAddSubjectModal(true);
  };

  const handleCloseAddSubject = () => {
    setShowAddSubjectModal(false);
    setSelectedStudentForSubject(null);
    setAddSubjectError('');
  };

  const handleAddSubjectChange = (e) => {
    const { name, value } = e.target;
    setAddSubjectFormData((prev) => ({ ...prev, [name]: value }));
    setAddSubjectError('');
  };

  const handleAddSubjectCardTypeChange = (newCardType) => {
    setAddSubjectFormData((prev) => {
      let basePrice = 0;
      const foundSub = subjects.find(s => s.name === prev.subject || s._id === prev.subject);
      if (foundSub && foundSub.price !== undefined && foundSub.price !== null) {
        basePrice = Number(foundSub.price) || 0;
      } else if (prev.monthlyClassFee !== '') {
        const curFee = parseFloat(prev.monthlyClassFee) || 0;
        if (prev.cardType === 'Half Card') {
          basePrice = curFee * 2;
        } else if (prev.cardType === 'Full Card') {
          basePrice = curFee;
        }
      }

      let newMon = 0;
      if (newCardType === 'Free Card') {
        newMon = 0;
      } else if (newCardType === 'Half Card') {
        newMon = Math.round((basePrice / 2) * 100) / 100;
      } else {
        newMon = basePrice;
      }

      const adm = parseFloat(prev.admissionFee) || 0;
      const tot = Math.round((adm + newMon) * 100) / 100;

      return {
        ...prev,
        cardType: newCardType,
        monthlyClassFee: String(newMon),
        totalFee: tot
      };
    });
    setAddSubjectError('');
  };

  const handleAddSubjectSelect = (e) => {
    const selectedSubName = e.target.value;
    const found = subjects.find(
      (s) => s.name === selectedSubName || s._id === selectedSubName
    );
    const teacher = found?.conductedBy?.name || '';
    const basePrice = (found?.price !== undefined && found?.price !== null) ? Number(found.price) : 0;

    setAddSubjectFormData((prev) => {
      let monthlyFee = '';
      if (prev.cardType === 'Free Card') {
        monthlyFee = '0';
      } else if (prev.cardType === 'Half Card') {
        monthlyFee = String(Math.round((basePrice / 2) * 100) / 100);
      } else {
        monthlyFee = String(basePrice);
      }

      const adm = parseFloat(prev.admissionFee) || 0;
      const mon = parseFloat(monthlyFee) || 0;
      return {
        ...prev,
        subject: selectedSubName,
        teacherName: teacher || prev.teacherName,
        monthlyClassFee: monthlyFee,
        totalFee: Math.round((adm + mon) * 100) / 100
      };
    });
    setAddSubjectError('');
  };

  const handleAddSubjectFeeChange = (e) => {
    const { name, value } = e.target;
    const clean = value.replace(/[^\d.]/g, '');
    setAddSubjectFormData((prev) => {
      const adm = parseFloat(name === 'admissionFee' ? clean : prev.admissionFee) || 0;
      const mon = parseFloat(name === 'monthlyClassFee' ? clean : prev.monthlyClassFee) || 0;
      return {
        ...prev,
        [name]: clean,
        totalFee: Math.round((adm + mon) * 100) / 100
      };
    });
    setAddSubjectError('');
  };

  const handleAddSubjectSubmit = async (e) => {
    e.preventDefault();
    setAddSubjectError('');

    if (!selectedStudentForSubject) return;

    if (!addSubjectFormData.subject || !addSubjectFormData.subject.trim()) {
      setAddSubjectError('Please select a subject to add');
      showError('Subject Required', 'Please select a subject to add');
      return;
    }

    const monFee = parseFloat(addSubjectFormData.monthlyClassFee);
    if (addSubjectFormData.cardType !== 'Free Card' && (isNaN(monFee) || monFee < 0)) {
      setAddSubjectError('Please enter a valid monthly class fee');
      showError('Fee Required', 'Please enter a valid monthly class fee');
      return;
    }

    setSubmittingAddSubject(true);

    try {
      const combinedTime = `${addSubjectFormData.startTime} - ${addSubjectFormData.endTime}`.trim();
      const adm = parseFloat(addSubjectFormData.admissionFee) || 0;
      const mon = addSubjectFormData.cardType === 'Free Card' ? 0 : (parseFloat(addSubjectFormData.monthlyClassFee) || 0);
      const tot = Math.round((adm + mon) * 100) / 100;

      const payload = {
        subject: addSubjectFormData.subject.trim(),
        teacherName: (addSubjectFormData.teacherName || '').trim(),
        classType: addSubjectFormData.classType || 'Physical',
        classDay: addSubjectFormData.classDay || 'Saturday',
        classTime: combinedTime,
        classLocation: (addSubjectFormData.classLocation || '').trim(),
        registrationDate: addSubjectFormData.registrationDate,
        registrationStatus: addSubjectFormData.registrationStatus || 'Active',
        cardType: addSubjectFormData.cardType || 'Full Card',
        paymentStatus: addSubjectFormData.paymentStatus || 'Pending',
        paymentMethod: addSubjectFormData.paymentMethod || 'Cash',
        admissionFee: adm,
        monthlyClassFee: mon,
        totalFee: tot
      };

      const response = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/${selectedStudentForSubject._id}/add-subject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchStudents();
        showSuccess(
          'Subject Added',
          `Subject "${addSubjectFormData.subject}" added successfully to ${selectedStudentForSubject.name} (${selectedStudentForSubject.studentId})!`
        );
        handleCloseAddSubject();
      } else {
        const msg = data.message || 'Failed to add subject';
        setAddSubjectError(msg);
        showError('Add Subject Failed', msg);
      }
    } catch (err) {
      console.error('Error adding subject:', err);
      setAddSubjectError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setSubmittingAddSubject(false);
    }
  };

  // Remove / Drop Subject Handlers
  const handleRequestRemoveSubject = (student, subjectItem) => {
    const subName = subjectItem.subjectName || subjectItem.subject || subjectItem.name;
    const subId = subjectItem.subjectId || subjectItem._id;
    const enrollId = subjectItem._id;
    setSubjectToRemove({
      studentId: student.studentId,
      studentMongoId: student._id,
      studentName: student.name,
      subjectName: subName,
      subjectId: subId,
      enrollmentId: enrollId
    });
    setShowRemoveConfirmModal(true);
  };

  const handleCancelRemoveSubject = () => {
    setShowRemoveConfirmModal(false);
    setSubjectToRemove(null);
    setSubmittingRemoveSubject(false);
  };

  const handleExecuteRemoveSubject = async () => {
    if (!subjectToRemove) return;
    setSubmittingRemoveSubject(true);

    try {
      const response = await authenticatedFetch(
        `${API_CONFIG.API_URL}/students/${subjectToRemove.studentMongoId}/remove-subject`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            subject: subjectToRemove.subjectName,
            subjectId: subjectToRemove.subjectId,
            enrollmentId: subjectToRemove.enrollmentId
          })
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedList = await fetchStudents();
        // If the Add/Manage modal is currently open for this student, update selectedStudentForSubject
        if (selectedStudentForSubject && selectedStudentForSubject._id === subjectToRemove.studentMongoId) {
          const freshStudent = data.data || (Array.isArray(updatedList) ? updatedList.find(s => s._id === subjectToRemove.studentMongoId) : null);
          if (freshStudent) {
            setSelectedStudentForSubject(freshStudent);
          }
        }
        showSuccess(
          'Subject Removed',
          `Subject "${subjectToRemove.subjectName}" removed successfully from ${subjectToRemove.studentName} (${subjectToRemove.studentId})!`
        );
        setShowRemoveConfirmModal(false);
        setSubjectToRemove(null);
      } else {
        const msg = data.message || 'Failed to remove subject';
        showError('Remove Subject Failed', msg);
      }
    } catch (err) {
      console.error('Error removing subject:', err);
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setSubmittingRemoveSubject(false);
    }
  };

  // ==========================================================================
  // Student ID Card Management & Modal Handlers
  // ==========================================================================
  const generateUniqueIdCardNumber = () => {
    const year = new Date().getFullYear();
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return `WI-${year}-${rand}`;
  };

  const handleOpenApplyCardModal = (student = null) => {
    setCardModalErrors({});
    setCardModalSearch('');
    if (student) {
      handleSelectStudentForCard(student);
    } else {
      setSelectedStudentForCard(null);
      setCardModalViewMode('form');
      setCardModalData({
        idCardOption: 'has_card',
        idCardNumber: '',
        idCardFulfillment: 'pickup',
        idCardFee: 500,
        idCardDeliveryFee: 150,
        idCardPaymentMethod: 'Cash',
        idCardAmountReceived: '500',
        idCardCodContact: '',
        idCardCodCity: '',
        idCardCodAddress: '',
        idCardStatus: 'Existing',
        idCardPaymentStatus: 'Not applicable',
        idCardReceiptNumber: '',
        idCardReferenceNumber: '',
        idCardPickupPaid: false,
        idCardCodConfirmed: false
      });
    }
    setActiveTab('id_card');
  };

  const handleCloseApplyCardModal = () => {
    setSelectedStudentForCard(null);
    setCardModalErrors({});
    setCardModalSearch('');
    setCardModalLoading(false);
    setActiveTab('directory');
  };

  const handleSelectStudentForCard = (student) => {
    setSelectedStudentForCard(student);
    const hasCard = Boolean(student.idCardNumber && student.idCardNumber.trim());
    const isRequested = Boolean((student.idCardStatus === 'Requested' || student.idCardRequested) && !hasCard);
    setCardModalViewMode(hasCard ? 'preview' : 'form');
    setCardModalData({
      idCardOption: isRequested ? 'no_card' : (student.idCardOption || (hasCard ? 'has_card' : 'no_card')),
      idCardNumber: student.idCardNumber || '',
      idCardFulfillment: student.idCardFulfillment || 'pickup',
      idCardFee: student.idCardFee !== undefined ? student.idCardFee : 500,
      idCardDeliveryFee: student.idCardDeliveryFee !== undefined ? student.idCardDeliveryFee : 150,
      idCardPaymentMethod: student.idCardPaymentMethod || 'Cash',
      idCardAmountReceived: student.idCardTotalPaid ? String(student.idCardTotalPaid) : String(student.idCardFee || 500),
      idCardCodContact: student.idCardDeliveryDetails?.contactNumber || student.mobile || student.guardianTelephone || '',
      idCardCodCity: student.idCardDeliveryDetails?.city || '',
      idCardCodAddress: student.idCardDeliveryDetails?.deliveryAddress || student.guardianAddress || '',
      idCardStatus: student.idCardStatus || (hasCard ? 'Existing' : 'None'),
      idCardPaymentStatus: student.idCardPaymentStatus || (hasCard ? 'Paid' : 'Not applicable'),
      idCardReceiptNumber: student.idCardReceiptNumber || '',
      idCardReferenceNumber: student.idCardDeliveryDetails?.referenceNumber || '',
      idCardPickupPaid: Boolean(hasCard && (student.idCardPaymentStatus === 'Paid' || student.idCardStatus === 'Ready for pickup')),
      idCardCodConfirmed: Boolean(hasCard && (student.idCardStatus === 'Pending delivery' || student.idCardStatus === 'Delivered'))
    });
    setCardModalErrors({});
  };

  const handleSaveExistingIdCardInModal = async () => {
    if (!selectedStudentForCard) {
      setCardModalErrors({ student: 'Please select a student first' });
      return;
    }
    if (!cardModalData.idCardNumber || !cardModalData.idCardNumber.trim()) {
      setCardModalErrors({ idCardNumber: 'Enter the ID card number' });
      return;
    }

    setCardModalLoading(true);
    setCardModalErrors({});

    try {
      const payload = {
        idCardOption: 'has_card',
        idCardNumber: cardModalData.idCardNumber.trim(),
        idCardStatus: 'Existing',
        idCardPaymentStatus: 'Not applicable',
        idCardFulfillment: 'none'
      };

      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/${selectedStudentForCard._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess(`ID Card ${payload.idCardNumber} linked to ${selectedStudentForCard.name}!`);
        showSuccess('ID Card Saved', `Student ${selectedStudentForCard.name} (${selectedStudentForCard.studentId}) ID card number saved.`);
        const updatedList = await fetchStudents();
        const updatedStudent = data.data || (Array.isArray(updatedList) ? updatedList.find(s => s._id === selectedStudentForCard._id) : null);
        if (updatedStudent) {
          handleSelectStudentForCard(updatedStudent);
        }
      } else {
        showError('Save Failed', data.message || 'Could not save ID card details');
      }
    } catch (err) {
      console.error('Error saving existing card:', err);
      showError('Error', err.message || 'Network error');
    } finally {
      setCardModalLoading(false);
    }
  };

  const handlePayAndGeneratePickupInModal = async () => {
    if (!selectedStudentForCard) {
      setCardModalErrors({ student: 'Please select a student first' });
      return;
    }
    const errs = {};
    if (!cardModalData.idCardPaymentMethod) {
      errs.paymentMethod = 'Please select a payment method';
    }
    const amt = parseFloat(cardModalData.idCardAmountReceived);
    const fee = Number(cardModalData.idCardFee) || 500;
    if (isNaN(amt) || amt < fee) {
      errs.amountReceived = `Amount received must be at least Rs. ${fee}`;
    }

    if (Object.keys(errs).length > 0) {
      setCardModalErrors(errs);
      return;
    }

    setCardModalLoading(true);
    const cardNum = cardModalData.idCardNumber && cardModalData.idCardNumber.startsWith('WI-') 
      ? cardModalData.idCardNumber 
      : generateUniqueIdCardNumber();
    const receiptNum = `REC-ID-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

    try {
      const payload = {
        idCardOption: 'no_card',
        idCardFulfillment: 'pickup',
        idCardFee: fee,
        idCardDeliveryFee: 0,
        idCardTotalPaid: fee,
        idCardNumber: cardNum,
        idCardReceiptNumber: receiptNum,
        idCardStatus: 'Ready for pickup',
        idCardPaymentStatus: 'Paid',
        idCardPaymentMethod: cardModalData.idCardPaymentMethod,
        idCardRequested: false
      };

      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/${selectedStudentForCard._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess(`Payment of Rs. ${amt} recorded! ID Card generated: ${cardNum}`);
        showSuccess('ID Card Issued', `Card No: ${cardNum} generated for ${selectedStudentForCard.name}. Status: Ready for pickup.`);
        const updatedList = await fetchStudents();
        const updatedStudent = data.data || (Array.isArray(updatedList) ? updatedList.find(s => s._id === selectedStudentForCard._id) : null);
        if (updatedStudent) {
          handleSelectStudentForCard(updatedStudent);
        }
      } else {
        showError('Issuance Failed', data.message || 'Could not issue ID card');
      }
    } catch (err) {
      console.error('Error generating card:', err);
      showError('Error', err.message || 'Network error');
    } finally {
      setCardModalLoading(false);
    }
  };

  const handleConfirmCodOrderInModal = async () => {
    if (!selectedStudentForCard) {
      setCardModalErrors({ student: 'Please select a student first' });
      return;
    }
    const errs = {};
    if (!cardModalData.idCardCodContact || !cardModalData.idCardCodContact.trim()) {
      errs.codContact = 'Enter contact number for delivery';
    }
    if (!cardModalData.idCardCodCity || !cardModalData.idCardCodCity.trim()) {
      errs.codCity = 'Enter delivery city';
    }
    if (!cardModalData.idCardCodAddress || !cardModalData.idCardCodAddress.trim()) {
      errs.codAddress = 'Enter delivery address';
    }

    if (Object.keys(errs).length > 0) {
      setCardModalErrors(errs);
      return;
    }

    setCardModalLoading(true);
    const cardNum = cardModalData.idCardNumber && cardModalData.idCardNumber.startsWith('WI-') 
      ? cardModalData.idCardNumber 
      : generateUniqueIdCardNumber();
    const refNum = `COD-DEL-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const fee = Number(cardModalData.idCardFee) || 500;
    const delFee = Number(cardModalData.idCardDeliveryFee) || 150;

    try {
      const payload = {
        idCardOption: 'no_card',
        idCardFulfillment: 'cod',
        idCardFee: fee,
        idCardDeliveryFee: delFee,
        idCardTotalPaid: 0,
        idCardNumber: cardNum,
        idCardReferenceNumber: refNum,
        idCardStatus: 'Pending delivery',
        idCardPaymentStatus: 'Unpaid (COD)',
        idCardRequested: false,
        idCardDeliveryDetails: {
          contactNumber: cardModalData.idCardCodContact.trim(),
          city: cardModalData.idCardCodCity.trim(),
          deliveryAddress: cardModalData.idCardCodAddress.trim(),
          referenceNumber: refNum,
          deliveryStatus: 'Pending'
        }
      };

      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/${selectedStudentForCard._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess(`COD order confirmed! ID Card: ${cardNum} (Ref: ${refNum})`);
        showSuccess('COD Order Confirmed', `Delivery order created with ref ${refNum}. Status: Pending delivery.`);
        const updatedList = await fetchStudents();
        const updatedStudent = data.data || (Array.isArray(updatedList) ? updatedList.find(s => s._id === selectedStudentForCard._id) : null);
        if (updatedStudent) {
          handleSelectStudentForCard(updatedStudent);
        }
      } else {
        showError('Order Failed', data.message || 'Could not place delivery order');
      }
    } catch (err) {
      console.error('Error confirming COD order:', err);
      showError('Error', err.message || 'Network error');
    } finally {
      setCardModalLoading(false);
    }
  };

  const handleMarkAsDeliveredInModal = async () => {
    if (!selectedStudentForCard) return;
    setCardModalLoading(true);
    try {
      const res = await authenticatedFetch(`${API_CONFIG.API_URL}/students/${selectedStudentForCard._id}/id-card-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Delivered' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess('Marked as Delivered! Payment collected on delivery and recorded on Payment page.');
        showSuccess('Delivered & Paid', 'The student ID card has been marked as Delivered and payment recorded as Paid.');
        const updatedList = await fetchStudents();
        const updatedStudent = data.data || (Array.isArray(updatedList) ? updatedList.find(s => s._id === selectedStudentForCard._id) : null);
        if (updatedStudent) {
          handleSelectStudentForCard(updatedStudent);
        }
      } else {
        showError('Update Failed', data.message || 'Could not update ID card status');
      }
    } catch (err) {
      console.error('Error marking delivered:', err);
      showError('Error', err.message || 'Failed to mark as delivered');
    } finally {
      setCardModalLoading(false);
    }
  };

  const handlePrintCardInModal = () => {
    if (!selectedStudentForCard) return;
    generateStudentIdCardPdf({
      name: selectedStudentForCard.name,
      studentId: selectedStudentForCard.studentId,
      idCardNumber: cardModalData.idCardNumber || selectedStudentForCard.idCardNumber,
      grade: selectedStudentForCard.grade,
      mobile: cardModalData.idCardCodContact || selectedStudentForCard.mobile || selectedStudentForCard.guardianTelephone,
      instituteName: instituteName || 'EDUCO INSTITUTE',
      instituteLogo: logoUrl || ''
    });
    toastSuccess('Student ID card PDF generated for printing!');
  };

  const handleDownloadReceiptInModal = () => {
    if (!selectedStudentForCard) return;
    generateStudentIdCardReceiptPdf({
      name: selectedStudentForCard.name,
      studentId: selectedStudentForCard.studentId,
      idCardNumber: cardModalData.idCardNumber || selectedStudentForCard.idCardNumber,
      receiptNumber: cardModalData.idCardReceiptNumber || selectedStudentForCard.idCardReceiptNumber || `REC-ID-${Date.now().toString().slice(-6)}`,
      paymentMethod: cardModalData.idCardPaymentMethod || selectedStudentForCard.idCardPaymentMethod || 'Cash',
      amount: cardModalData.idCardFee || selectedStudentForCard.idCardFee || 500,
      purpose: 'ID card fee',
      date: new Date(),
      instituteName: instituteName || 'EDUCO INSTITUTE'
    });
    toastSuccess('ID card fee payment receipt downloaded!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIdCardErrors({});
    setLoading(true);

    const trimmedName = (formData.name || '').trim();
    const trimmedGrade = (formData.grade || '').trim();
    const trimmedGuardianName = (formData.guardianName || '').trim();
    const trimmedSubject = (formData.subject || '').trim();

    // Format contact number with +94
    let trimmedContact = (formData.guardianTelephone || '').trim().replace(/\D/g, '');
    if (trimmedContact.startsWith('0')) {
      trimmedContact = trimmedContact.substring(1);
    }
    const finalContact = trimmedContact ? `+94${trimmedContact}` : '';

    // Validations
    if (!trimmedName) {
      setError('Please enter Student Full Name');
      setLoading(false);
      return;
    }
    if (!formData.birthday) {
      setError('Please select Date of Birth');
      setLoading(false);
      return;
    }
    if (!formData.gender) {
      setError('Please select Gender');
      setLoading(false);
      return;
    }
    if (!trimmedGrade) {
      setError('Please enter or select Grade / Class');
      setLoading(false);
      return;
    }
    if (!finalContact) {
      setError('Please enter Parent / Guardian Contact Number');
      setLoading(false);
      return;
    }

    try {
      const url = editingStudent 
        ? `${API_CONFIG.API_URL}/students/${editingStudent._id}`
        : `${API_CONFIG.API_URL}/students`;
      
      const method = editingStudent ? 'PUT' : 'POST';

      const combinedClassTime = `${formData.startTime} - ${formData.endTime}`.trim();
      const adm = parseFloat(formData.admissionFee) || 0;
      const mon = parseFloat(formData.monthlyClassFee) || 0;
      const tot = Math.round((adm + mon) * 100) / 100;

      const payload = {
        // 1. Student Details
        name: trimmedName,
        birthday: formData.birthday,
        gender: formData.gender,
        studentId: editingStudent ? formData.studentId : '', // empty triggers auto-generation ID####
        grade: trimmedGrade,
        // 2. Parent / Guardian Details
        guardianName: trimmedGuardianName,
        guardianRelationship: formData.guardianRelationship || 'Father',
        guardianTelephone: finalContact,
        guardianEmail: (formData.guardianEmail || '').trim().toLowerCase(),
        guardianAddress: (formData.guardianAddress || '').trim(),
        // 3. Class Details
        subject: trimmedSubject,
        teacherName: (formData.teacherName || '').trim(),
        classType: formData.classType || 'Physical',
        classDay: formData.classDay || 'Saturday',
        classTime: combinedClassTime,
        classLocation: (formData.classLocation || '').trim(),
        // 4. Login Details (for LMS)
        username: (formData.username || '').trim().toLowerCase(),
        password: formData.password ? formData.password.trim() : undefined,
        // 5. Registration Details
        registrationDate: formData.registrationDate,
        registrationStatus: formData.registrationStatus || 'Active',
        cardType: formData.cardType || 'Full Card',
        paymentStatus: formData.paymentStatus || 'Pending',
        admissionFee: adm,
        monthlyClassFee: mon,
        totalFee: tot,
        // 6. Student ID Card Details
        idCardOption: formData.idCardOption,
        idCardNumber: (formData.idCardNumber || '').trim(),
        idCardStatus: formData.idCardStatus,
        idCardFulfillment: formData.idCardOption === 'no_card' ? formData.idCardFulfillment : 'none',
        idCardFee: Number(formData.idCardFee) || 500,
        idCardDeliveryFee: Number(formData.idCardDeliveryFee) || 150,
        idCardTotalPaid: formData.idCardPaymentStatus === 'Paid' 
          ? (formData.idCardFulfillment === 'cod' ? ((Number(formData.idCardFee) || 500) + (Number(formData.idCardDeliveryFee) || 150)) : (Number(formData.idCardFee) || 500)) 
          : 0,
        idCardPaymentStatus: formData.idCardPaymentStatus,
        idCardPaymentMethod: formData.idCardPaymentMethod,
        idCardReceiptNumber: formData.idCardReceiptNumber,
        idCardDeliveryDetails: formData.idCardFulfillment === 'cod' ? {
          contactNumber: formData.idCardCodContact,
          city: formData.idCardCodCity,
          deliveryAddress: formData.idCardCodAddress,
          referenceNumber: formData.idCardReferenceNumber,
          deliveryStatus: formData.idCardStatus === 'Delivered' ? 'Delivered' : 'Pending',
          deliveredAt: formData.idCardStatus === 'Delivered' ? new Date() : undefined
        } : undefined
      };

      const response = await authenticatedFetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchStudents();
        showSuccess(
          editingStudent ? 'Student Updated' : 'Student Registered',
          editingStudent ? 'Student details updated successfully.' : `New student registered successfully with ID: ${data.data?.studentId || 'Generated'}`
        );
        setFormData(INITIAL_FORM_STATE);
        setEditingStudent(null);
        setActiveTab('directory');
        setError('');
      } else {
        const errorMessage = data.message || data.error || `Failed to ${editingStudent ? 'update' : 'add'} student`;
        setError(errorMessage);
        showError('Registration Error', errorMessage);
      }
    } catch (err) {
      console.error('Submission error:', err);
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Student?',
      message: 'Are you sure you want to delete this student record? This action cannot be undone.',
      confirmText: 'Delete Student',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await authenticatedFetch(`${API_CONFIG.API_URL}/students/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchStudents();
        showSuccess('Student Deleted', 'Student record deleted successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete student');
      }
    } catch (err) {
      console.error('Error deleting student:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return dateString;
    }
  };

  const filteredStudents = useMemo(() => {
    let result = students;

    // Filter by Grade
    if (gradeFilter !== 'All') {
      result = result.filter(
        (s) => s.grade && s.grade.toLowerCase() === gradeFilter.toLowerCase()
      );
    }

    // Filter by Class Mode (Physical / Online)
    if (classModeFilter !== 'All') {
      result = result.filter(
        (s) => (s.classType || 'Physical').toLowerCase() === classModeFilter.toLowerCase()
      );
    }

    // Filter by Card Type (Full Card / Half Card / Free Card)
    if (cardTypeFilter !== 'All') {
      const filterLower = cardTypeFilter.trim().toLowerCase();
      result = result.filter((s) => {
        const rootType = (s.cardType || '').trim().toLowerCase();
        if (rootType === filterLower) return true;
        if (Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.some(
          (es) => (es.cardType || '').trim().toLowerCase() === filterLower
        )) {
          return true;
        }
        // If student has no explicit cardType, treat as Full Card only if no special card type in subjects
        if (!s.cardType && filterLower === 'full card') {
          const hasSpecial = Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.some(
            (es) => es.cardType && es.cardType.toLowerCase() !== 'full card'
          );
          return !hasSpecial;
        }
        return false;
      });
    }

    // Filter by Registration Date
    if (dateFilter) {
      result = result.filter((s) => {
        const rawDate = s.registrationDate || s.createdAt;
        if (!rawDate) return false;
        if (typeof rawDate === 'string' && rawDate.slice(0, 10) === dateFilter) {
          return true;
        }
        try {
          const d = new Date(rawDate);
          if (isNaN(d.getTime())) return false;
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          const formatted = `${year}-${month}-${day}`;
          return formatted === dateFilter;
        } catch {
          return false;
        }
      });
    }

    const term = searchTerm.trim().toLowerCase();
    if (term) {
      result = result.filter((student) =>
        [
          student.name,
          student.studentId,
          student.grade,
          student.cardType,
          student.subject,
          student.guardianName,
          student.guardianTelephone,
          student.mobile,
          student.username,
          student.email,
          student.gender
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(term))
      );
    }

    return result;
  }, [students, searchTerm, gradeFilter, classModeFilter, cardTypeFilter, dateFilter]);

  // Summary Metrics calculations
  const totalStudentsCount = students.length;
  const activeStudentsCount = useMemo(() => {
    return students.filter((s) => (s.registrationStatus || 'Active') === 'Active').length;
  }, [students]);

  const physicalClassesCount = useMemo(() => {
    return students.filter((s) => (s.classType || 'Physical').toLowerCase() === 'physical').length;
  }, [students]);

  const onlineClassesCount = useMemo(() => {
    return students.filter((s) => (s.classType || '').toLowerCase() === 'online').length;
  }, [students]);

  const fullCardCount = useMemo(() => {
    return students.filter((s) => {
      const type = (s.cardType || '').trim().toLowerCase();
      if (type === 'full card') return true;
      if (!s.cardType) {
        const hasSpecial = Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.some(
          (es) => es.cardType && es.cardType.toLowerCase() !== 'full card'
        );
        return !hasSpecial;
      }
      return false;
    }).length;
  }, [students]);

  const halfCardCount = useMemo(() => {
    return students.filter((s) => {
      const type = (s.cardType || '').trim().toLowerCase();
      const hasEnrolled = Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.some(
        (es) => (es.cardType || '').trim().toLowerCase() === 'half card'
      );
      return type === 'half card' || hasEnrolled;
    }).length;
  }, [students]);

  const freeCardCount = useMemo(() => {
    return students.filter((s) => {
      const type = (s.cardType || '').trim().toLowerCase();
      const hasEnrolled = Array.isArray(s.enrolledSubjects) && s.enrolledSubjects.some(
        (es) => (es.cardType || '').trim().toLowerCase() === 'free card'
      );
      return type === 'free card' || hasEnrolled;
    }).length;
  }, [students]);

  // Distinct grades for filter dropdown
  const availableGrades = useMemo(() => {
    const set = new Set();
    GRADE_OPTIONS.forEach((g) => set.add(g));
    students.forEach((s) => {
      if (s.grade) set.add(s.grade);
    });
    return Array.from(set);
  }, [students]);

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredStudents.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredStudents, currentPage, itemsPerPage]);

  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Generate CSV Report matching the 5 sections + Fees
  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredStudents.length) {
      showWarning('No Students', 'No students available to generate a report.');
      return;
    }

    const headers = [
      'Student ID',
      'Student Full Name',
      'Grade',
      'Card Scheme',
      'Guardian & Contact',
      'Subject & Teacher',
      'Mode',
      'Reg. Date',
      'Status',
      'Payment',
      'Total Fee (LKR)'
    ];

    const rows = filteredStudents.map((s) => {
      const adm = s.admissionFee !== undefined ? Number(s.admissionFee) : 0;
      const mon = s.monthlyClassFee !== undefined ? Number(s.monthlyClassFee) : 0;
      const tot = s.totalFee !== undefined ? Number(s.totalFee) : (adm + mon);

      const guardianInfo = [
        s.guardianName || `${s.guardianFirstName || ''} ${s.guardianLastName || ''}`.trim(),
        s.guardianTelephone || s.mobile
      ].filter(Boolean).join('\n');

      const subjectInfo = [
        s.subject || (s.subjects?.[0]?.name || s.subjects?.[0] || ''),
        s.teacherName ? `Tr: ${s.teacherName}` : ''
      ].filter(Boolean).join('\n');

      return [
        s.studentId || '',
        s.name || '',
        s.grade || 'N/A',
        s.cardType || 'Full Card',
        guardianInfo || 'N/A',
        subjectInfo || 'N/A',
        s.classType || 'Physical',
        formatDate(s.registrationDate || s.createdAt),
        s.registrationStatus || 'Active',
        s.paymentStatus || 'Pending',
        tot.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      ];
    });

    const activeCount = filteredStudents.filter(s => (s.registrationStatus || 'Active') === 'Active').length;
    const paidCount = filteredStudents.filter(s => s.paymentStatus === 'Paid').length;

    const reportConfig = {
      title: 'Student Registration & Enrollment Directory',
      subtitle: `${instituteName || 'Educo Institute'} • Comprehensive Student Registry`,
      filename: `student-registration-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      orientation: 'landscape',
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : []),
        ...(gradeFilter !== 'All' ? [{ label: 'Grade Filter', value: gradeFilter }] : []),
        ...(classModeFilter !== 'All' ? [{ label: 'Class Mode', value: classModeFilter }] : []),
        ...(cardTypeFilter !== 'All' ? [{ label: 'Card Scheme', value: cardTypeFilter }] : []),
        ...(dateFilter ? [{ label: 'Registration Date', value: dateFilter }] : [])
      ],
      summaryCards: [
        { label: 'Total Students', value: filteredStudents.length },
        { label: 'Active Learners', value: activeCount, color: 'green' },
        { label: 'Paid Fees', value: paidCount, color: 'green' },
        { label: 'Pending Dues', value: filteredStudents.length - paidCount, color: 'red' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Student directory Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Student directory PDF report downloaded successfully');
    }
  };

  return (
    <div className="students-page">
      <Sidebar />
      <div className="students-main-content">
        <Topbar userName={instituteName ? `${instituteName} Admin` : 'Admin'} />
        
        <div className="students-content">
          {/* ==========================================================================
              1. PAGE HEADER: Breadcrumb, Title, Subtitle & Action Buttons
              ========================================================================== */}
          <div className="students-page-header">
            <div className="students-header-left">
              <h1 className="students-page-title">
                {activeTab === 'directory' 
                  ? 'Students Directory' 
                  : (editingStudent ? `Edit Student — ${editingStudent.studentId}` : 'Student Registration')
                }
              </h1>
              <p className="students-page-subtitle">
                {activeTab === 'directory'
                  ? 'Manage student admissions, parent records, class allotments, and LMS access.'
                  : 'Please complete the 5 registration sections below. Student ID is automatically generated by the system.'
                }
              </p>
            </div>
            
            <div className="students-header-right">
              {activeTab === 'directory' ? (
                <>
                  <ReportDropdown
                    onDownloadPdf={() => handleGenerateReport('pdf')}
                    onDownloadExcel={() => handleGenerateReport('excel')}
                    disabled={filteredStudents.length === 0}
                    className="report-btn-outlined"
                  />
                  <button 
                    type="button"
                    className="apply-id-card-btn-gradient" 
                    onClick={() => handleOpenApplyCardModal()}
                    title="Apply or manage student ID card"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                      <circle cx="6" cy="15" r="1" />
                      <line x1="10" y1="15" x2="18" y2="15" />
                    </svg>
                    <span>Apply Card</span>
                  </button>
                  <button 
                    type="button"
                    className="add-student-btn-gradient" 
                    onClick={() => {
                      setEditingStudent(null);
                      setFormData(INITIAL_FORM_STATE);
                      setActiveTab('register');
                    }}
                  >
                    <span className="btn-icon">+</span>
                    <span>Add Student</span>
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
          <div className="students-tab-navigation">
            <div className="students-tab-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'directory'}
                className={`student-tab-btn ${activeTab === 'directory' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('directory');
                  setEditingStudent(null);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Students Directory</span>
                <span className="tab-pill-badge">{totalStudentsCount}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                className={`student-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
                onClick={() => {
                  if (activeTab !== 'register') {
                    setEditingStudent(null);
                    setFormData(INITIAL_FORM_STATE);
                    setActiveTab('register');
                  }
                }}
              >
                {editingStudent ? (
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
                  {editingStudent ? `Edit Student: ${editingStudent.studentId}` : 'Add Student Form'}
                </span>
                {editingStudent && (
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
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'id_card'}
                className={`student-tab-btn ${activeTab === 'id_card' ? 'active' : ''}`}
                onClick={() => handleOpenApplyCardModal()}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                  <circle cx="6" cy="15" r="1" />
                  <line x1="10" y1="15" x2="18" y2="15" />
                </svg>
                <span>ID Card Management</span>
              </button>
            </div>
          </div>

          {/* ==========================================================================
              2. SUMMARY CARDS ROW: Total Students, Active, Physical, Online
              ========================================================================== */}
          {activeTab === 'directory' && (
            <div className="students-summary-cards">
            {/* Card 1: Total Students */}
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
                <span className="summary-metric-label">Total Students</span>
                <span className="summary-metric-value">{totalStudentsCount}</span>
              </div>
            </div>

            {/* Card 2: Active Learners */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge green">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Active Learners</span>
                <span className="summary-metric-value">{activeStudentsCount}</span>
              </div>
            </div>

            {/* Card 3: Physical Classes */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge sky">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Physical Classes</span>
                <span className="summary-metric-value">{physicalClassesCount}</span>
              </div>
            </div>

            {/* Card 4: Online Classes */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge lavender">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Online Classes</span>
                <span className="summary-metric-value">{onlineClassesCount}</span>
              </div>
            </div>
          </div>
        )}

          {/* ==========================================================================
              TAB 2: REGISTRATION / EDIT FORM TAB CONTENT
              ========================================================================== */}
          {activeTab === 'register' && (
            <div className="student-form-container tab-view-form">
              <div className="form-card-header tab-form-header">
                <div>
                  <h2>{editingStudent ? `Edit Student — ${editingStudent.studentId}` : 'Student Registration Form'}</h2>
                  <p>Please complete the 6 registration sections below. Student ID is automatically generated by the system.</p>
                </div>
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
              </div>

              <form onSubmit={handleSubmit} className="student-form">
                {error && <div className="error-message">{error}</div>}

                {/* 1. Student Details */}
                <div className="form-section">
                  <div className="form-section-header">
                    <span className="section-number">1</span>
                    <h3>Student Details</h3>
                  </div>
                  <div className="form-grid">
                    <div className="form-group span-2">
                      <label htmlFor="name">Student Full Name <span className="required">*</span></label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="Enter student full name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="birthday">Date of Birth <span className="required">*</span></label>
                      <input
                        type="date"
                        id="birthday"
                        name="birthday"
                        value={formData.birthday}
                        onChange={handleInputChange}
                        required
                        max={new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="gender">Gender <span className="required">*</span></label>
                      <select
                        id="gender"
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="" disabled>Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="studentId">
                        Student ID / Registration Number <span className="auto-generated">(Auto-generated ID####)</span>
                      </label>
                      <input
                        type="text"
                        id="studentId"
                        name="studentId"
                        value={editingStudent ? formData.studentId : 'Auto-generated (System ID)'}
                        readOnly
                        disabled
                        className="readonly-input"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="grade">
                        Grade / Class <span className="required">*</span> <span className="auto-generated">(Auto-calculated from DOB)</span>
                      </label>
                      <input
                        type="text"
                        id="grade"
                        name="grade"
                        list="grade-options"
                        value={formData.grade}
                        onChange={handleInputChange}
                        placeholder="e.g. Grade 10"
                        required
                      />
                      <datalist id="grade-options">
                        {GRADE_OPTIONS.map(g => (
                          <option key={g} value={g} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>

                {/* 2. Parent / Guardian Details */}
                <div className="form-section">
                  <div className="form-section-header">
                    <span className="section-number">2</span>
                    <h3>Parent / Guardian Details</h3>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="guardianName">Parent / Guardian Name <span className="required">*</span></label>
                      <input
                        type="text"
                        id="guardianName"
                        name="guardianName"
                        value={formData.guardianName}
                        onChange={handleInputChange}
                        placeholder="Enter parent or guardian name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="guardianRelationship">Relationship to Student</label>
                      <select
                        id="guardianRelationship"
                        name="guardianRelationship"
                        value={formData.guardianRelationship}
                        onChange={handleInputChange}
                      >
                        <option value="Father">Father</option>
                        <option value="Mother">Mother</option>
                        <option value="Guardian">Guardian</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="guardianTelephone">Contact Number <span className="required">*</span></label>
                      <div className="mobile-input-wrapper">
                        <span className="mobile-prefix">+94</span>
                        <input
                          type="tel"
                          id="guardianTelephone"
                          name="guardianTelephone"
                          value={formData.guardianTelephone}
                          onChange={handleGuardianTelephoneChange}
                          placeholder="771234567"
                          required
                          maxLength="9"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="guardianEmail">Email Address</label>
                      <input
                        type="email"
                        id="guardianEmail"
                        name="guardianEmail"
                        value={formData.guardianEmail}
                        onChange={handleInputChange}
                        placeholder="parent@example.com"
                      />
                    </div>

                    <div className="form-group span-2">
                      <label htmlFor="guardianAddress">Address</label>
                      <input
                        type="text"
                        id="guardianAddress"
                        name="guardianAddress"
                        value={formData.guardianAddress}
                        onChange={handleInputChange}
                        placeholder="Enter residential address"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Class Details */}
                <div className="form-section">
                  <div className="form-section-header">
                    <span className="section-number">3</span>
                    <h3>Class Details</h3>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="subject">Subject <span className="required">*</span></label>
                      <select
                        id="subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleSubjectChange}
                        required
                      >
                        <option value="" disabled>Select Subject</option>
                        {subjects.map(s => (
                          <option key={s._id} value={s.name}>
                            {s.name} {s.conductedBy?.name ? `(${s.conductedBy.name})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="teacherName">Teacher</label>
                      <input
                        type="text"
                        id="teacherName"
                        name="teacherName"
                        value={formData.teacherName}
                        onChange={handleInputChange}
                        placeholder="Teacher name (auto-filled on subject select)"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="classType">Class Type</label>
                      <select
                        id="classType"
                        name="classType"
                        value={formData.classType}
                        onChange={handleInputChange}
                      >
                        <option value="Physical">Physical</option>
                        <option value="Online">Online</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="classDay">Class Day</label>
                      <select
                        id="classDay"
                        name="classDay"
                        value={formData.classDay}
                        onChange={handleInputChange}
                      >
                        {DAY_OPTIONS.map(day => (
                          <option key={day} value={day}>{day}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group span-2">
                      <label>Class Time</label>
                      <div className="time-select-pair">
                        <div className="time-picker-block">
                          <span className="time-label">Start Time:</span>
                          <select
                            name="startTime"
                            value={formData.startTime}
                            onChange={handleInputChange}
                          >
                            {TIME_OPTIONS.map(time => (
                              <option key={`start-${time}`} value={time}>{time}</option>
                            ))}
                          </select>
                        </div>
                        <span className="time-separator">to</span>
                        <div className="time-picker-block">
                          <span className="time-label">End Time:</span>
                          <select
                            name="endTime"
                            value={formData.endTime}
                            onChange={handleInputChange}
                          >
                            {TIME_OPTIONS.map(time => (
                              <option key={`end-${time}`} value={time}>{time}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="form-group span-2">
                      <label htmlFor="classLocation">Class Location / Hall</label>
                      <input
                        type="text"
                        id="classLocation"
                        name="classLocation"
                        value={formData.classLocation}
                        onChange={handleInputChange}
                        placeholder="e.g. Hall A, Room 102, Online Zoom Link"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Login Details (for LMS) */}
                <div className="form-section">
                  <div className="form-section-header">
                    <span className="section-number">4</span>
                    <h3>Login Details (for LMS)</h3>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="username">Username / Email</label>
                      <input
                        type="text"
                        id="username"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="Enter LMS login username or email"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="password">
                        Password {editingStudent && <span className="auto-generated">(Leave blank to keep unchanged)</span>}
                      </label>
                      <div className="password-input-wrapper">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          id="password"
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder={editingStudent ? 'Enter new password to change' : 'Set student portal password'}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowPassword(!showPassword)}
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. Registration Details */}
                <div className="form-section">
                  <div className="form-section-header">
                    <span className="section-number">5</span>
                    <h3>Registration Details</h3>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="registrationDate">Registration Date <span className="required">*</span></label>
                      <input
                        type="date"
                        id="registrationDate"
                        name="registrationDate"
                        value={formData.registrationDate}
                        onChange={handleInputChange}
                        required
                        max={new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="registrationStatus">Registration Status</label>
                      <select
                        id="registrationStatus"
                        name="registrationStatus"
                        value={formData.registrationStatus}
                        onChange={handleInputChange}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="paymentStatus">Payment Status</label>
                      <select
                        id="paymentStatus"
                        name="paymentStatus"
                        value={formData.paymentStatus}
                        onChange={handleInputChange}
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>

                    {/* Card Type / Fee Concession Scheme */}
                    <div className="form-group span-2 card-type-selection-group">
                      <label className="card-type-field-label">
                        Card Type / Concession Scheme <span className="concession-hint">(Auto-adjusts monthly fee)</span>
                      </label>
                      <div className="card-type-toggle-group">
                        <button
                          type="button"
                          className={`card-type-btn ${formData.cardType === 'Full Card' ? 'active-full' : ''}`}
                          onClick={() => handleCardTypeChange('Full Card')}
                        >
                          <span className="card-type-btn-icon">💳</span>
                          <div className="card-type-btn-text">
                            <span className="card-type-btn-title">Full Card</span>
                            <span className="card-type-btn-desc">100% Standard Fee</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className={`card-type-btn ${formData.cardType === 'Half Card' ? 'active-half' : ''}`}
                          onClick={() => handleCardTypeChange('Half Card')}
                        >
                          <span className="card-type-btn-icon">🎟️</span>
                          <div className="card-type-btn-text">
                            <span className="card-type-btn-title">Half Card</span>
                            <span className="card-type-btn-desc">50% Concession Fee</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className={`card-type-btn ${formData.cardType === 'Free Card' ? 'active-free' : ''}`}
                          onClick={() => handleCardTypeChange('Free Card')}
                        >
                          <span className="card-type-btn-icon">🎁</span>
                          <div className="card-type-btn-text">
                            <span className="card-type-btn-title">Free Card</span>
                            <span className="card-type-btn-desc">100% Free (LKR 0.00)</span>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="admissionFee">Admission Fee (LKR)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        id="admissionFee"
                        name="admissionFee"
                        value={formData.admissionFee}
                        onChange={handleFeeChange}
                        placeholder="e.g. 1500"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="monthlyClassFee">Monthly Class Fee (LKR)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        id="monthlyClassFee"
                        name="monthlyClassFee"
                        value={formData.monthlyClassFee}
                        onChange={handleFeeChange}
                        placeholder="e.g. 2500"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="totalFee">
                        Total Fee <span className="auto-generated">(Admission Fee + Monthly Class Fee)</span>
                      </label>
                      <div className="total-fee-display-box">
                        <span className="currency-prefix">LKR</span>
                        <span className="total-fee-amount">
                          {Number((parseFloat(formData.admissionFee) || 0) + (parseFloat(formData.monthlyClassFee) || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-btn" 
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading 
                      ? (editingStudent ? 'Updating...' : 'Registering...') 
                      : (editingStudent ? 'Update Student Record' : 'Register Student')
                    }
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==========================================================================
              TAB 3: ID CARD MANAGEMENT TAB CONTENT
              ========================================================================== */}
          {activeTab === 'id_card' && (
            <div className="student-form-container tab-view-form id-card-tab-view">
              <div className="form-card-header tab-form-header">
                <div className="tab-header-left-with-icon">
                  <div className="id-card-modal-icon-badge header-icon-pill">
                    🪪
                  </div>
                  <div>
                    <h2>Student ID Card Management</h2>
                    <p>Select a student by ID or name, issue smart card, manage payment, and print card.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="report-btn-outlined back-to-dir-btn"
                  onClick={handleCloseApplyCardModal}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                  Back to Directory
                </button>
              </div>

              <div className="id-card-tab-body">
                {/* Step 1: Student Selection */}
                <div className="modal-student-selection-block">
                  <div className="selection-block-header">
                    <span className="step-num">Step 1</span>
                    <h4>Select Student by ID or Name</h4>
                  </div>

                  {!selectedStudentForCard ? (
                    <div className="student-search-picker-box">
                      {/* Filter tabs */}
                      <div className="picker-filter-tabs">
                        <button
                          type="button"
                          className={`picker-filter-tab ${cardModalFilterTab === 'all' ? 'active' : ''}`}
                          onClick={() => setCardModalFilterTab('all')}
                        >
                          All Students ({students.length})
                        </button>
                        <button
                          type="button"
                          className={`picker-filter-tab highlight-req-tab ${cardModalFilterTab === 'requested' ? 'active' : ''}`}
                          onClick={() => setCardModalFilterTab('requested')}
                        >
                          <span className="tab-bell-icon">🔔</span>
                          Card Requests
                          {cardRequestedCount > 0 && (
                            <span className="tab-count-badge">{cardRequestedCount}</span>
                          )}
                        </button>
                        <button
                          type="button"
                          className={`picker-filter-tab ${cardModalFilterTab === 'issued' ? 'active' : ''}`}
                          onClick={() => setCardModalFilterTab('issued')}
                        >
                          Issued Cards ({students.filter(s => Boolean(s.idCardNumber)).length})
                        </button>
                      </div>

                      <div className="picker-search-field">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                          type="text"
                          placeholder="Search student by ID (e.g. ID0004), Name, Grade..."
                          value={cardModalSearch}
                          onChange={(e) => setCardModalSearch(e.target.value)}
                          autoFocus
                        />
                        {cardModalSearch && (
                          <button type="button" className="clear-search-btn" onClick={() => setCardModalSearch('')}>×</button>
                        )}
                      </div>

                      <div className="student-picker-results-list">
                        {cardModalFilteredStudents.length === 0 ? (
                          <div className="picker-empty-state">
                            <p>
                              {cardModalFilterTab === 'requested'
                                ? 'No pending ID card requests at this time.'
                                : `No students found matching "${cardModalSearch}".`}
                            </p>
                          </div>
                        ) : (
                          cardModalFilteredStudents.map(st => {
                            const hasCard = Boolean(st.idCardNumber && st.idCardNumber.trim());
                            const isRequested = !hasCard && (st.idCardStatus === 'Requested' || Boolean(st.idCardRequested));
                            return (
                              <div
                                key={st._id}
                                className={`student-picker-row ${isRequested ? 'requested-student-row' : ''}`}
                                onClick={() => handleSelectStudentForCard(st)}
                              >
                                <div className="picker-row-info">
                                  <span className={`student-id-chip ${isRequested ? 'req-chip' : ''}`}>{st.studentId || 'ID'}</span>
                                  <div className="student-meta-col">
                                    <div className="student-name-row">
                                      <span className="student-full-name">{st.name}</span>
                                      {isRequested && (
                                        <span className="requested-tag-pill">Request Pending</span>
                                      )}
                                    </div>
                                    <span className="student-sub-detail">{st.grade || 'N/A'} • {st.mobile || st.guardianTelephone || 'No Phone'}</span>
                                  </div>
                                </div>
                                <div className="picker-row-status">
                                  {hasCard ? (
                                    <span className="card-status-badge has-card-badge">
                                      ✓ Card: {st.idCardNumber} ({st.idCardStatus || 'Active'})
                                    </span>
                                  ) : isRequested ? (
                                    <span className="card-status-badge requested-card-badge">
                                      <span className="req-pulse-dot"></span>
                                      🔔 Card Requested ({st.idCardFulfillment === 'cod' ? 'COD Delivery' : 'Pickup'})
                                    </span>
                                  ) : (
                                    <span className="card-status-badge no-card-badge">
                                      No Card Issued
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    className={`select-picker-btn ${isRequested ? 'issue-card-highlight-btn' : ''}`}
                                  >
                                    {isRequested ? 'Issue Card →' : 'Select →'}
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="selected-student-card-banner">
                        <div className="selected-student-left">
                          <div className="selected-student-avatar">
                            {selectedStudentForCard.profileImage ? (
                              <img
                                src={getImageUrl(selectedStudentForCard.profileImage)}
                                alt={selectedStudentForCard.name}
                                className="selected-student-avatar-img"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  if (e.currentTarget.nextElementSibling) {
                                    e.currentTarget.nextElementSibling.style.display = 'flex';
                                  }
                                }}
                              />
                            ) : null}
                            <span style={{ display: selectedStudentForCard.profileImage ? 'none' : 'flex' }}>
                              {selectedStudentForCard.name ? selectedStudentForCard.name.charAt(0).toUpperCase() : 'S'}
                            </span>
                          </div>
                          <div className="selected-student-meta">
                            <div className="name-and-id-row">
                              <h4 className="sel-name">{selectedStudentForCard.name}</h4>
                              <span className="student-id-chip sel-chip">{selectedStudentForCard.studentId}</span>
                            </div>
                            <p className="sel-details">
                              {selectedStudentForCard.grade || 'General'} • Contact: {selectedStudentForCard.mobile || selectedStudentForCard.guardianTelephone || '—'}
                            </p>
                            <div className="current-id-status-row">
                              <span className="status-lbl">Current ID Status:</span>
                              {((selectedStudentForCard.idCardStatus === 'Requested' || selectedStudentForCard.idCardRequested) && !selectedStudentForCard.idCardNumber) ? (
                                <span className="status-pill status-pill-requested">
                                  🔔 Request Pending ({selectedStudentForCard.idCardFulfillment === 'cod' ? 'COD Delivery' : 'Institute Pickup'})
                                </span>
                              ) : (
                                <span className={`status-pill ${selectedStudentForCard.idCardNumber ? 'has-card' : 'no-card'}`}>
                                  {selectedStudentForCard.idCardNumber 
                                    ? `Assigned: ${selectedStudentForCard.idCardNumber} (${selectedStudentForCard.idCardStatus || 'Active'})`
                                    : 'No ID Card Issued Yet'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="selected-student-right">
                          <button
                            type="button"
                            className="switch-student-btn"
                            onClick={() => setSelectedStudentForCard(null)}
                          >
                            ⇄ Change Student
                          </button>
                        </div>
                      </div>

                      {/* Request callout notice */}
                      {((selectedStudentForCard.idCardStatus === 'Requested' || selectedStudentForCard.idCardRequested) && !selectedStudentForCard.idCardNumber) && (
                        <div className="student-card-request-notice animate-fade-in">
                          <div className="notice-icon-box">🔔</div>
                          <div className="notice-content">
                            <div className="notice-header-row">
                              <h5>Student ID Card Request Received</h5>
                              <span className="notice-fulfillment-pill">
                                {selectedStudentForCard.idCardFulfillment === 'cod' ? '🚚 Cash on Delivery (COD)' : '🏢 Institute Pickup'}
                              </span>
                            </div>
                            <p className="notice-text">
                              <strong>{selectedStudentForCard.name}</strong> ({selectedStudentForCard.studentId}) submitted an official ID card request
                              {selectedStudentForCard.idCardRequestDate ? ` on ${new Date(selectedStudentForCard.idCardRequestDate).toLocaleDateString('en-GB')}` : ''}.
                              {selectedStudentForCard.idCardFulfillment === 'cod' && (
                                <span> Delivery to: <strong>{selectedStudentForCard.idCardDeliveryDetails?.city || 'City'}</strong> ({selectedStudentForCard.idCardDeliveryDetails?.deliveryAddress || 'Address'}). Phone: {selectedStudentForCard.idCardDeliveryDetails?.contactNumber || selectedStudentForCard.mobile}.</span>
                              )}
                              {selectedStudentForCard.idCardRequestNotes && (
                                <span> Note: "{selectedStudentForCard.idCardRequestNotes}"</span>
                              )}
                            </p>
                            <div className="notice-action-hint">
                              ⚡ Fulfillment details have been auto-configured below. Complete the steps in Step 2 to issue this card.
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Step 2: ID Card Workflow (Only if student is selected) */}
                {selectedStudentForCard && (
                  <div className="id-card-workflow-container animate-fade-in">
                    {/* If student has card and is in preview mode */}
                    {selectedStudentForCard.idCardNumber && cardModalViewMode === 'preview' && (
                      <div className="existing-card-preview-view">
                        <div className="preview-view-banner">
                          <div className="banner-text">
                            <h4>Active ID Card: <strong>{selectedStudentForCard.idCardNumber}</strong></h4>
                            <p>Status: <span className="status-accent">{selectedStudentForCard.idCardStatus || 'Active'}</span> • Payment: <span className="status-accent">{selectedStudentForCard.idCardPaymentStatus || 'Paid'}</span></p>
                          </div>
                          <button
                            type="button"
                            className="reissue-toggle-btn"
                            onClick={() => setCardModalViewMode('form')}
                          >
                            ✎ Re-issue or Change Card
                          </button>
                        </div>

                        {/* Interactive Live Card Preview */}
                        <div className="interactive-id-card-wrapper modal-card-wrapper">
                          <div className="physical-id-card-preview">
                            {/* Ambient glow watermarks */}
                            <div className="card-ambient-glow top-right"></div>
                            <div className="card-ambient-glow bottom-left"></div>

                            {/* Top Bar */}
                            <div className="id-card-top-bar">
                              <div className="card-brand-group">
                                <div className="card-inst-logo-sim" style={{ overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1px' }}>
                                  {logoUrl ? (
                                    <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                  ) : (
                                    (instituteName || 'W').charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div className="card-inst-text">
                                  <h5>{(instituteName || 'EDUCO INSTITUTE').toUpperCase()}</h5>
                                  <span>SMART INSTITUTE PASS</span>
                                </div>
                              </div>
                              {/* Gold RFID Chip */}
                              <div className="card-smart-chip">
                                <div className="chip-gold-lines"></div>
                              </div>
                            </div>

                            {/* Body Details */}
                            <div className="id-card-main-body">
                              <div className="id-card-photo-avatar">
                                {selectedStudentForCard.profileImage ? (
                                  <img
                                    src={getImageUrl(selectedStudentForCard.profileImage)}
                                    alt={selectedStudentForCard.name}
                                    className="id-card-photo-img"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      if (e.currentTarget.nextElementSibling) {
                                        e.currentTarget.nextElementSibling.style.display = 'flex';
                                      }
                                    }}
                                  />
                                ) : null}
                                <div
                                  className="id-card-photo-fallback"
                                  style={{ display: selectedStudentForCard.profileImage ? 'none' : 'flex' }}
                                >
                                  <span className="avatar-icon">👤</span>
                                  <span className="photo-label">OFFICIAL</span>
                                </div>
                              </div>

                              <div className="id-card-student-info">
                                <h4 className="card-holder-name">
                                  {selectedStudentForCard.name ? selectedStudentForCard.name.toUpperCase() : 'STUDENT FULL NAME'}
                                </h4>
                                <div className="card-id-highlight">
                                  <span className="card-val-number">
                                    {cardModalData.idCardNumber || selectedStudentForCard.idCardNumber || 'WI-2026-PREVIEW'}
                                  </span>
                                </div>
                                <div className="card-meta-grid">
                                  <div className="meta-col">
                                    <span className="meta-lbl">Student ID:</span>
                                    <span className="meta-val">{selectedStudentForCard.studentId || 'ID0001'}</span>
                                  </div>
                                  <div className="meta-col">
                                    <span className="meta-lbl">Grade / Class:</span>
                                    <span className="meta-val">{selectedStudentForCard.grade || 'General'}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Bottom Bar: Barcode & Validity */}
                            <div className="id-card-bottom-bar">
                              <div className="barcode-simulation">
                                <div className="barcode-line"></div>
                                <div className="barcode-line thin"></div>
                                <div className="barcode-line thick"></div>
                                <div className="barcode-line thin"></div>
                                <div className="barcode-line"></div>
                                <div className="barcode-line thick"></div>
                                <div className="barcode-line thin"></div>
                                <div className="barcode-line"></div>
                                <div className="barcode-line thick"></div>
                                <div className="barcode-line thin"></div>
                                <div className="barcode-line"></div>
                              </div>
                              <div className="card-validity">
                                <span>VALID THRU: <strong>12/2028</strong></span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="id-card-preview-actions-bar modal-actions-center">
                          <button
                            type="button"
                            className="card-action-btn print-card-action-btn"
                            onClick={handlePrintCardInModal}
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="6 9 6 2 18 2 18 9" />
                              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                              <rect x="6" y="14" width="12" height="8" />
                            </svg>
                            <span>Print Card (PDF)</span>
                          </button>

                          <button
                            type="button"
                            className="card-action-btn receipt-action-btn"
                            onClick={handleDownloadReceiptInModal}
                          >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                            </svg>
                            <span>Receipt (PDF)</span>
                          </button>

                          {selectedStudentForCard.idCardStatus === 'Pending delivery' && (
                            <button
                              type="button"
                              className="card-action-btn mark-delivered-action-btn"
                              onClick={handleMarkAsDeliveredInModal}
                              disabled={cardModalLoading}
                            >
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                <polyline points="22 4 12 14.01 9 11.01" />
                              </svg>
                              <span>Mark as Delivered</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Issuance / Update Form Mode */}
                    {(!selectedStudentForCard.idCardNumber || cardModalViewMode === 'form') && (
                      <div className="card-issuance-modal-form">
                        {selectedStudentForCard.idCardNumber && (
                          <div className="back-to-preview-bar">
                            <button
                              type="button"
                              className="back-btn-pill"
                              onClick={() => setCardModalViewMode('preview')}
                            >
                              ← Back to Current Card Preview
                            </button>
                          </div>
                        )}

                        {/* 1. Two selectable option cards: "Has an ID card" vs "No ID card" */}
                        <div className="id-card-selection-container">
                          <label className="id-card-group-label">Does the student already have an ID card?</label>
                          <div className="id-card-cards-grid">
                            <div
                              className={`id-card-choice-card ${cardModalData.idCardOption === 'has_card' ? 'active-choice' : ''}`}
                              onClick={() => {
                                setCardModalData(p => ({ ...p, idCardOption: 'has_card' }));
                                setCardModalErrors({});
                              }}
                              role="button"
                              tabIndex={0}
                            >
                              <div className="choice-card-radio">
                                <span className="radio-dot"></span>
                              </div>
                              <div className="choice-card-icon-wrap has-card-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect x="2" y="5" width="20" height="14" rx="2" />
                                  <line x1="2" y1="10" x2="22" y2="10" />
                                  <circle cx="6" cy="15" r="1" />
                                  <line x1="10" y1="15" x2="18" y2="15" />
                                </svg>
                              </div>
                              <div className="choice-card-details">
                                <h4>Has an ID card</h4>
                                <p>Student already possesses an official institutional ID card</p>
                              </div>
                              {cardModalData.idCardOption === 'has_card' && (
                                <span className="choice-active-indicator">Selected ✓</span>
                              )}
                            </div>

                            <div
                              className={`id-card-choice-card ${cardModalData.idCardOption === 'no_card' ? 'active-choice' : ''}`}
                              onClick={() => {
                                setCardModalData(p => ({ ...p, idCardOption: 'no_card' }));
                                setCardModalErrors({});
                              }}
                              role="button"
                              tabIndex={0}
                            >
                              <div className="choice-card-radio">
                                <span className="radio-dot"></span>
                              </div>
                              <div className="choice-card-icon-wrap no-card-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect x="2" y="4" width="20" height="16" rx="2" />
                                  <line x1="12" y1="8" x2="12" y2="16" />
                                  <line x1="8" y1="12" x2="16" y2="12" />
                                </svg>
                              </div>
                              <div className="choice-card-details">
                                <h4>No ID card</h4>
                                <p>Issue a new card (Pickup at counter or Cash on delivery)</p>
                              </div>
                              {cardModalData.idCardOption === 'no_card' && (
                                <span className="choice-active-indicator">Selected ✓</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Flow 1: Has an ID card */}
                        {cardModalData.idCardOption === 'has_card' && (
                          <div className="id-card-existing-input-wrap animate-fade-in">
                            <div className="form-group span-2">
                              <label htmlFor="modal-idCardNumber">
                                ID Card Number <span className="required">*</span>
                              </label>
                              <div className="styled-input-prefix-wrap">
                                <span className="input-prefix-icon">🪪</span>
                                <input
                                  type="text"
                                  id="modal-idCardNumber"
                                  value={cardModalData.idCardNumber}
                                  onChange={(e) => {
                                    setCardModalData(p => ({ ...p, idCardNumber: e.target.value }));
                                    setCardModalErrors(p => ({ ...p, idCardNumber: '' }));
                                  }}
                                  placeholder="Enter the ID card number (e.g. WI-2026-0142)"
                                  className={`styled-id-input ${cardModalErrors.idCardNumber ? 'field-has-error' : ''}`}
                                />
                              </div>
                              {cardModalErrors.idCardNumber && (
                                <span className="inline-card-error">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                  </svg>
                                  {cardModalErrors.idCardNumber}
                                </span>
                              )}
                              <span className="id-card-field-hint">Required for students who already possess an institutional student card.</span>
                            </div>

                            <div className="action-button-centered-strip">
                              <button
                                type="button"
                                className="action-sky-btn pay-generate-btn"
                                onClick={handleSaveExistingIdCardInModal}
                                disabled={cardModalLoading}
                              >
                                <span>{cardModalLoading ? 'Saving...' : 'Save & Link ID Card'}</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Flow 2: No ID card */}
                        {cardModalData.idCardOption === 'no_card' && (
                          <div className="id-card-new-issuance-flow animate-fade-in">
                            {/* Sky-Blue Fee Banner */}
                            <div className="id-card-fee-banner-sky">
                              <div className="fee-banner-info-left">
                                <div className="fee-shield-badge">
                                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    <polyline points="9 11 12 14 22 4" />
                                  </svg>
                                </div>
                                <div>
                                  <h4 className="fee-banner-title">ID Card Issuance Fee Banner</h4>
                                  <p className="fee-banner-desc">Includes official PVC high-gloss smart card printing, barcoding, and lifetime portal sync.</p>
                                </div>
                              </div>

                              <div className="fee-banner-amount-box">
                                <span className="fee-caption">Configurable Card Fee:</span>
                                <div className="fee-input-pill">
                                  <span className="currency-lbl">Rs.</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={cardModalData.idCardFee}
                                    onChange={(e) => {
                                      const val = Math.max(0, parseInt(e.target.value) || 0);
                                      setCardModalData(p => ({ ...p, idCardFee: val }));
                                    }}
                                    className="fee-custom-input"
                                    title="Configurable ID card fee (default Rs. 500)"
                                  />
                                  <span className="fee-decimal">.00</span>
                                </div>
                              </div>
                            </div>

                            {/* Fulfillment pair: Pickup vs COD */}
                            <div className="fulfillment-selection-wrap">
                              <label className="id-card-group-label">Card Collection / Fulfillment Option:</label>
                              <div className="id-card-cards-grid fulfillment-grid">
                                <div
                                  className={`id-card-choice-card ${cardModalData.idCardFulfillment === 'pickup' ? 'active-choice' : ''}`}
                                  onClick={() => {
                                    setCardModalData(p => ({ ...p, idCardFulfillment: 'pickup' }));
                                    setCardModalErrors({});
                                  }}
                                  role="button"
                                  tabIndex={0}
                                >
                                  <div className="choice-card-radio">
                                    <span className="radio-dot"></span>
                                  </div>
                                  <div className="choice-card-icon-wrap pickup-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                      <polyline points="9 22 9 12 15 12 15 22" />
                                    </svg>
                                  </div>
                                  <div className="choice-card-details">
                                    <h4>Pick up at institute</h4>
                                    <p>Pay fee now and collect the card directly from the administration desk</p>
                                  </div>
                                  {cardModalData.idCardFulfillment === 'pickup' && (
                                    <span className="choice-active-indicator">Selected ✓</span>
                                  )}
                                </div>

                                <div
                                  className={`id-card-choice-card ${cardModalData.idCardFulfillment === 'cod' ? 'active-choice' : ''}`}
                                  onClick={() => {
                                    setCardModalData(p => ({
                                      ...p,
                                      idCardFulfillment: 'cod',
                                      idCardCodContact: p.idCardCodContact || selectedStudentForCard?.mobile || selectedStudentForCard?.guardianTelephone || '',
                                      idCardCodAddress: p.idCardCodAddress || selectedStudentForCard?.guardianAddress || ''
                                    }));
                                    setCardModalErrors({});
                                  }}
                                  role="button"
                                  tabIndex={0}
                                >
                                  <div className="choice-card-radio">
                                    <span className="radio-dot"></span>
                                  </div>
                                  <div className="choice-card-icon-wrap cod-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <rect x="1" y="3" width="15" height="13" rx="2" />
                                      <polygon points="16 8 20 8 23 11 23 16 16 16 8" />
                                      <circle cx="5.5" cy="18.5" r="2.5" />
                                      <circle cx="18.5" cy="18.5" r="2.5" />
                                    </svg>
                                  </div>
                                  <div className="choice-card-details">
                                    <h4>Cash on delivery</h4>
                                    <p>Direct courier delivery to student address with payment on delivery</p>
                                  </div>
                                  {cardModalData.idCardFulfillment === 'cod' && (
                                    <span className="choice-active-indicator">Selected ✓</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Sub-flow: Pickup */}
                            {cardModalData.idCardFulfillment === 'pickup' && (
                              <div className="fulfillment-box-card pickup-box-card animate-fade-in">
                                <div className="fulfillment-box-header">
                                  <span className="box-badge">Step 1: Payment Verification</span>
                                  <h4>Over-the-Counter Payment Details</h4>
                                </div>

                                <div className="form-grid pickup-fields-grid">
                                  <div className="form-group">
                                    <label htmlFor="modal-idCardPaymentMethod">
                                      Payment Method <span className="required">*</span>
                                    </label>
                                    <select
                                      id="modal-idCardPaymentMethod"
                                      value={cardModalData.idCardPaymentMethod}
                                      onChange={(e) => {
                                        setCardModalData(p => ({ ...p, idCardPaymentMethod: e.target.value }));
                                        setCardModalErrors(p => ({ ...p, paymentMethod: '' }));
                                      }}
                                      className={cardModalErrors.paymentMethod ? 'field-has-error' : ''}
                                    >
                                      <option value="Cash">Cash</option>
                                      <option value="Card">Card</option>
                                      <option value="Bank transfer">Bank transfer</option>
                                    </select>
                                    {cardModalErrors.paymentMethod && (
                                      <span className="inline-card-error">{cardModalErrors.paymentMethod}</span>
                                    )}
                                  </div>

                                  <div className="form-group">
                                    <label htmlFor="modal-idCardAmountReceived">
                                      Amount Received (LKR) <span className="required">*</span>
                                    </label>
                                    <div className="styled-input-prefix-wrap">
                                      <span className="input-prefix-icon">Rs.</span>
                                      <input
                                        type="number"
                                        id="modal-idCardAmountReceived"
                                        value={cardModalData.idCardAmountReceived}
                                        onChange={(e) => {
                                          setCardModalData(p => ({ ...p, idCardAmountReceived: e.target.value }));
                                          setCardModalErrors(p => ({ ...p, amountReceived: '' }));
                                        }}
                                        placeholder={`Min Rs. ${cardModalData.idCardFee}`}
                                        className={cardModalErrors.amountReceived ? 'field-has-error' : ''}
                                      />
                                    </div>
                                    {cardModalErrors.amountReceived && (
                                      <span className="inline-card-error">{cardModalErrors.amountReceived}</span>
                                    )}
                                    <span className="id-card-field-hint">Must be greater than or equal to Rs. {cardModalData.idCardFee}.00</span>
                                  </div>
                                </div>

                                <div className="action-button-centered-strip">
                                  <button
                                    type="button"
                                    className="action-sky-btn pay-generate-btn"
                                    onClick={handlePayAndGeneratePickupInModal}
                                    disabled={cardModalLoading}
                                  >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                      <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                    <span>{cardModalLoading ? 'Processing...' : 'Pay and generate ID card'}</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Sub-flow: COD */}
                            {cardModalData.idCardFulfillment === 'cod' && (
                              <div className="fulfillment-box-card cod-box-card animate-fade-in">
                                <div className="fulfillment-box-header">
                                  <span className="box-badge cod-box-badge">Courier Delivery Order</span>
                                  <h4>Delivery Details & Cash on Delivery Summary</h4>
                                </div>

                                <div className="form-grid cod-fields-grid">
                                  <div className="form-group">
                                    <label htmlFor="modal-idCardCodContact">
                                      Contact Number <span className="required">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      id="modal-idCardCodContact"
                                      value={cardModalData.idCardCodContact}
                                      onChange={(e) => {
                                        setCardModalData(p => ({ ...p, idCardCodContact: e.target.value }));
                                        setCardModalErrors(p => ({ ...p, codContact: '' }));
                                      }}
                                      placeholder="+94 77 123 4567"
                                      className={cardModalErrors.codContact ? 'field-has-error' : ''}
                                    />
                                    {cardModalErrors.codContact && (
                                      <span className="inline-card-error">{cardModalErrors.codContact}</span>
                                    )}
                                  </div>

                                  <div className="form-group">
                                    <label htmlFor="modal-idCardCodCity">
                                      Delivery City <span className="required">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      id="modal-idCardCodCity"
                                      value={cardModalData.idCardCodCity}
                                      onChange={(e) => {
                                        setCardModalData(p => ({ ...p, idCardCodCity: e.target.value }));
                                        setCardModalErrors(p => ({ ...p, codCity: '' }));
                                      }}
                                      placeholder="e.g. Colombo, Kandy, Gampaha"
                                      className={cardModalErrors.codCity ? 'field-has-error' : ''}
                                    />
                                    {cardModalErrors.codCity && (
                                      <span className="inline-card-error">{cardModalErrors.codCity}</span>
                                    )}
                                  </div>

                                  <div className="form-group span-2">
                                    <label htmlFor="modal-idCardCodAddress">
                                      Delivery Address <span className="required">*</span>
                                    </label>
                                    <textarea
                                      id="modal-idCardCodAddress"
                                      rows="2"
                                      value={cardModalData.idCardCodAddress}
                                      onChange={(e) => {
                                        setCardModalData(p => ({ ...p, idCardCodAddress: e.target.value }));
                                        setCardModalErrors(p => ({ ...p, codAddress: '' }));
                                      }}
                                      placeholder="Enter full physical address for courier delivery"
                                      className={cardModalErrors.codAddress ? 'field-has-error' : ''}
                                    />
                                    {cardModalErrors.codAddress && (
                                      <span className="inline-card-error">{cardModalErrors.codAddress}</span>
                                    )}
                                  </div>
                                </div>

                                {/* Price Summary Calculation */}
                                <div className="cod-calculation-summary-card">
                                  <div className="calc-row">
                                    <span className="calc-label">ID Card Fee:</span>
                                    <span className="calc-val">Rs. {Number(cardModalData.idCardFee).toFixed(2)}</span>
                                  </div>
                                  <div className="calc-row">
                                    <span className="calc-label">Courier Delivery Charge:</span>
                                    <span className="calc-val">Rs. {Number(cardModalData.idCardDeliveryFee).toFixed(2)}</span>
                                  </div>
                                  <div className="calc-divider"></div>
                                  <div className="calc-row total-highlight-row">
                                    <span className="calc-label-total">To pay on delivery:</span>
                                    <span className="calc-val-total">
                                      Rs. {(Number(cardModalData.idCardFee) + Number(cardModalData.idCardDeliveryFee)).toFixed(2)}
                                    </span>
                                  </div>
                                </div>

                                <div className="action-button-centered-strip">
                                  <button
                                    type="button"
                                    className="action-sky-btn confirm-cod-btn"
                                    onClick={handleConfirmCodOrderInModal}
                                    disabled={cardModalLoading}
                                  >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>{cardModalLoading ? 'Creating Order...' : 'Confirm cash on delivery order'}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==========================================================================
              3. STUDENTS TABLE CARD: Toolbar, Modern Table & Pagination Footer
              ========================================================================== */}
          {activeTab === 'directory' && (
            <div className="student-table-card">
            {/* Toolbar */}
            <div className="student-table-toolbar">
              <div className="toolbar-search-wrapper">
                <svg className="toolbar-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="toolbar-search-input"
                  placeholder="Search by name, ID, grade, subject..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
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

              <div className="toolbar-filters-row">
                {/* Grade Filter */}
                <div className="toolbar-filter-group">
                  <label htmlFor="grade-filter" className="toolbar-filter-label">Grade:</label>
                  <ThemeSelect
                    id="grade-filter"
                    className={`toolbar-filter-select ${gradeFilter !== 'All' ? 'active-filter' : ''}`}
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                  >
                    <option value="All">All Grades</option>
                    {availableGrades.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </ThemeSelect>
                </div>

                {/* Class Mode Filter */}
                <div className="toolbar-filter-group">
                  <label htmlFor="mode-filter" className="toolbar-filter-label">Mode:</label>
                  <ThemeSelect
                    id="mode-filter"
                    className={`toolbar-filter-select ${classModeFilter !== 'All' ? 'active-filter' : ''}`}
                    value={classModeFilter}
                    onChange={(e) => setClassModeFilter(e.target.value)}
                  >
                    <option value="All">All Modes</option>
                    <option value="Physical">Physical</option>
                    <option value="Online">Online</option>
                  </ThemeSelect>
                </div>

                {/* Card Type Scheme Dropdown Filter */}
                <div className="toolbar-filter-group">
                  <label htmlFor="card-filter" className="toolbar-filter-label">Card Type:</label>
                  <ThemeSelect
                    id="card-filter"
                    className={`toolbar-filter-select ${cardTypeFilter !== 'All' ? 'active-filter' : ''}`}
                    value={cardTypeFilter}
                    onChange={(e) => setCardTypeFilter(e.target.value)}
                  >
                    <option value="All">All Cards ({students.length})</option>
                    <option value="Full Card">Full Card ({fullCardCount})</option>
                    <option value="Half Card">Half Card ({halfCardCount})</option>
                    <option value="Free Card">Free Card ({freeCardCount})</option>
                  </ThemeSelect>
                </div>

                {/* Registration Date Filter */}
                <div className="toolbar-filter-group">
                  <label htmlFor="date-filter" className="toolbar-filter-label">Date:</label>
                  <div className="toolbar-date-wrapper">
                    <input
                      type="date"
                      id="date-filter"
                      className={`toolbar-filter-date ${dateFilter ? 'has-date' : ''}`}
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      title="Filter by Registration Date"
                    />
                    {dateFilter && (
                      <button
                        type="button"
                        className="toolbar-date-clear-btn"
                        onClick={() => setDateFilter('')}
                        title="Clear date filter"
                        aria-label="Clear date filter"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {/* Reset Filters Shortcut Button */}
                {(searchTerm || gradeFilter !== 'All' || classModeFilter !== 'All' || cardTypeFilter !== 'All' || dateFilter) && (
                  <button
                    type="button"
                    className="toolbar-reset-all-btn"
                    onClick={() => {
                      setSearchTerm('');
                      setGradeFilter('All');
                      setClassModeFilter('All');
                      setCardTypeFilter('All');
                      setDateFilter('');
                    }}
                    title="Reset all filters"
                  >
                    Reset ✕
                  </button>
                )}
              </div>
            </div>

            {/* Table or Empty State */}
            {students.length === 0 ? (
              <div className="student-empty-state">
                <div className="empty-state-icon">🎓</div>
                <h3>No students registered yet</h3>
                <p>Click "+ Add New Student" above to get started.</p>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="student-empty-state">
                <div className="empty-state-icon">🔍</div>
                <h3>No students match your search</h3>
                <p>Try adjusting your search query or reset the grade, mode, card type, or date filters.</p>
                {(searchTerm || gradeFilter !== 'All' || classModeFilter !== 'All' || cardTypeFilter !== 'All' || dateFilter) && (
                  <button
                    type="button"
                    className="empty-state-reset-btn"
                    onClick={() => {
                      setSearchTerm('');
                      setGradeFilter('All');
                      setClassModeFilter('All');
                      setCardTypeFilter('All');
                      setDateFilter('');
                    }}
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="student-table-responsive">
                <table className="student-modern-table">
                  <thead>
                    <tr>
                      <th className="th-id">STUDENT ID</th>
                      <th className="th-student">STUDENT</th>
                      <th className="th-grade">GRADE</th>
                      <th className="th-subject">SUBJECT & TEACHER</th>
                      <th className="th-schedule">CLASS SCHEDULE</th>
                      <th className="th-parent">PARENT / GUARDIAN</th>
                      <th className="th-contact">CONTACT NO.</th>
                      <th className="th-date">REG. DATE</th>
                      <th className="th-status text-center">STATUS</th>
                      <th className="th-actions text-center">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedStudents.map((student) => {
                      const guardian = student.guardianName || `${student.guardianFirstName || ''} ${student.guardianLastName || ''}`.trim() || '-';
                      const contact = student.guardianTelephone || student.mobile || '-';
                      const subName = student.subject || (student.subjects?.[0]?.name || student.subjects?.[0] || '-');
                      const scheduleDay = student.classDay || '';
                      const scheduleTime = student.classTime || '';
                      const schedule = [scheduleDay, scheduleTime].filter(Boolean).join(' • ') || '-';
                      const isActive = (student.registrationStatus || 'Active') === 'Active';
                      const modeClass = (student.classType || 'Physical').toLowerCase() === 'online' ? 'mode-online' : 'mode-physical';

                      return (
                        <tr key={student._id} className="student-table-row">
                          {/* Student ID badge */}
                          <td className="td-id">
                            <span className="student-id-mono-badge">{student.studentId}</span>
                          </td>

                          {/* Student: Avatar + Name + Username/Email + Card Type */}
                          <td className="td-student">
                            <div className="student-profile-cell">
                              <div className="student-avatar-circle" title={student.name}>
                                {student.profileImage ? (
                                  <img
                                    src={getImageUrl(student.profileImage)}
                                    alt={student.name}
                                    className="student-avatar-img"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      if (e.currentTarget.nextElementSibling) {
                                        e.currentTarget.nextElementSibling.style.display = 'flex';
                                      }
                                    }}
                                  />
                                ) : null}
                                <span
                                  className="student-avatar-initials"
                                  style={{ display: student.profileImage ? 'none' : 'flex' }}
                                >
                                  {getInitials(student.name)}
                                </span>
                              </div>
                              <div className="student-info-col">
                                <span className="student-name-bold">{student.name}</span>
                                {student.username ? (
                                  <span className="student-subtext">@{student.username}</span>
                                ) : student.email ? (
                                  <span className="student-subtext">{student.email}</span>
                                ) : null}
                                <div className="student-card-type-tag-wrap">
                                  <span className={`card-type-chip card-type-${(student.cardType || 'Full Card').toLowerCase().replace(/\s+/g, '-')}`}>
                                    {student.cardType === 'Free Card' ? '🎁 Free Card' : student.cardType === 'Half Card' ? '🎟️ Half Card' : '💳 Full Card'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Grade / Class */}
                          <td className="td-grade">
                            <span className="grade-pill-chip">{student.grade || '—'}</span>
                          </td>

                          {/* Subject & Teacher */}
                          <td className="td-subject">
                            {student.enrolledSubjects && student.enrolledSubjects.length > 0 ? (
                              <div className="student-subjects-stack">
                                {student.enrolledSubjects.map((es, idx) => (
                                  <div key={idx} className="subject-chip-item">
                                    <div className="subject-chip-header">
                                      <div className="subject-title-with-pill">
                                        <span className="subject-title-text">{es.subjectName || es.subject}</span>
                                        {es.cardType && es.cardType !== 'Full Card' && (
                                          <span className={`subject-card-type-pill pill-${es.cardType === 'Free Card' ? 'free' : 'half'}`}>
                                            {es.cardType}
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        className="table-drop-btn"
                                        onClick={() => handleRequestRemoveSubject(student, es)}
                                        title={`Drop / Remove ${es.subjectName || es.subject}`}
                                      >
                                        ✕
                                      </button>
                                    </div>
                                    {es.teacherName && (
                                      <div className="teacher-subtitle">Teacher: {es.teacherName}</div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : subName && subName !== '-' ? (
                              <div className="subject-chip-item">
                                <div className="subject-chip-header">
                                  <div className="subject-title-with-pill">
                                    <span className="subject-title-text">{subName}</span>
                                    {student.cardType && student.cardType !== 'Full Card' && (
                                      <span className={`subject-card-type-pill pill-${student.cardType === 'Free Card' ? 'free' : 'half'}`}>
                                        {student.cardType}
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    className="table-drop-btn"
                                    onClick={() => handleRequestRemoveSubject(student, { subjectName: subName })}
                                    title={`Drop / Remove ${subName}`}
                                  >
                                    ✕
                                  </button>
                                </div>
                                {student.teacherName && (
                                  <div className="teacher-subtitle">Teacher: {student.teacherName}</div>
                                )}
                              </div>
                            ) : (
                              <span className="empty-dash">—</span>
                            )}
                          </td>

                          {/* Class Schedule */}
                          <td className="td-schedule">
                            <span className={`schedule-mode-chip ${modeClass}`}>
                              {student.classType || 'Physical'}
                            </span>
                            <div className="schedule-time-row">
                              {scheduleDay && <div className="schedule-day">{scheduleDay}</div>}
                              {scheduleTime && <div className="schedule-time">{scheduleTime}</div>}
                              {!scheduleDay && !scheduleTime && <span>-</span>}
                            </div>
                            {student.classLocation && (
                              <div className="schedule-location-row">
                                <span className="pin-icon">📍</span> {student.classLocation}
                              </div>
                            )}
                          </td>

                          {/* Parent / Guardian */}
                          <td className="td-parent">
                            <div className="parent-name">{guardian}</div>
                            {student.guardianRelationship && (
                              <div className="parent-relation">({student.guardianRelationship})</div>
                            )}
                          </td>

                          {/* Contact No. */}
                          <td className="td-contact">
                            {contact && contact !== '-' ? (
                              <a href={`tel:${contact}`} className="student-contact-link">{contact}</a>
                            ) : (
                              <span className="empty-dash">—</span>
                            )}
                          </td>

                          {/* Reg Date */}
                          <td className="td-date">
                            <span className="reg-date-text">
                              {formatDate(student.registrationDate || student.createdAt)}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="td-status text-center">
                            <span className={`student-status-chip ${isActive ? 'status-active' : 'status-inactive'}`}>
                              <span className="status-dot" />
                              <span>{student.registrationStatus || 'Active'}</span>
                            </span>
                          </td>

                          {/* Actions: Sticky/Compact no wrap */}
                          <td className="td-actions text-center">
                            <div className="student-actions-row">
                              <button
                                type="button"
                                className="action-btn-manage-subject"
                                onClick={() => handleOpenAddSubject(student)}
                                title="Add or manage enrolled subjects"
                              >
                                + Add / Manage
                              </button>
                              <button
                                type="button"
                                className="action-btn-id-card"
                                onClick={() => handleOpenApplyCardModal(student)}
                                title={student.idCardNumber ? `View / Print ID Card (${student.idCardNumber})` : "Apply / Issue ID Card"}
                              >
                                <span className="card-badge-icon">🪪</span>
                                <span>{student.idCardNumber ? 'ID Card' : 'Apply Card'}</span>
                              </button>
                              <button 
                                type="button"
                                className="action-btn-edit-student"
                                onClick={() => handleEdit(student)}
                                title="Edit student record"
                              >
                                Edit
                              </button>
                              <button 
                                type="button"
                                className="action-btn-delete-student"
                                onClick={() => handleDelete(student._id)}
                                title="Delete student record"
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
            )}

            {/* Pagination Footer */}
            {filteredStudents.length > 0 && (
              <div className="student-table-footer">
                <div className="footer-pagination-info">
                  Showing <strong>{Math.min((currentPage - 1) * itemsPerPage + 1, filteredStudents.length)}</strong> to{' '}
                  <strong>{Math.min(currentPage * itemsPerPage, filteredStudents.length)}</strong> of{' '}
                  <strong>{filteredStudents.length}</strong> students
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

      {/* Add Subject to Student Modal */}
      {showAddSubjectModal && selectedStudentForSubject && (
        <div className="modal-overlay" onClick={handleCloseAddSubject}>
          <div className="modal-content add-subject-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-title">
                <span className="modal-icon">📚</span>
                <div>
                  <h2>Manage & Add Subjects</h2>
                  <p className="modal-subtitle">Enroll student in classes or drop classes when student withdraws</p>
                </div>
              </div>
              <button 
                type="button" 
                className="modal-close-btn" 
                onClick={handleCloseAddSubject}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Automatically Loaded Student Existing Details */}
            <div className="student-profile-summary-card">
              <div className="profile-summary-header">
                <div className="student-avatar-badge">
                  {selectedStudentForSubject.profileImage ? (
                    <img
                      src={getImageUrl(selectedStudentForSubject.profileImage)}
                      alt={selectedStudentForSubject.name}
                      className="student-avatar-badge-img"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextElementSibling) {
                          e.currentTarget.nextElementSibling.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <span style={{ display: selectedStudentForSubject.profileImage ? 'none' : 'flex' }}>
                    {selectedStudentForSubject.name ? selectedStudentForSubject.name.charAt(0).toUpperCase() : 'S'}
                  </span>
                </div>
                <div className="student-info-meta">
                  <div className="student-info-name">{selectedStudentForSubject.name}</div>
                  <div className="student-info-sub">
                    <span className="info-chip"><strong>Student ID:</strong> {selectedStudentForSubject.studentId}</span>
                    <span className="info-chip"><strong>Grade:</strong> {selectedStudentForSubject.grade || '-'}</span>
                    {selectedStudentForSubject.gender && (
                      <span className="info-chip">{selectedStudentForSubject.gender}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Enrolled Subjects with Drop/Remove Option */}
              <div className="currently-enrolled-section">
                <div className="enrolled-section-title">
                  <span className="enrolled-section-icon">🎓</span>
                  <h4>Currently Enrolled Classes ({selectedStudentForSubject.enrolledSubjects?.length || (selectedStudentForSubject.subject ? selectedStudentForSubject.subject.split(',').length : 0)})</h4>
                </div>

                {selectedStudentForSubject.enrolledSubjects && selectedStudentForSubject.enrolledSubjects.length > 0 ? (
                  <div className="enrolled-cards-list">
                    {selectedStudentForSubject.enrolledSubjects.map((es, idx) => (
                      <div key={es._id || idx} className="enrolled-class-card">
                        <div className="enrolled-class-main">
                          <div className="enrolled-class-header">
                            <span className="enrolled-class-name">{es.subjectName || es.subject}</span>
                            {es.classType && (
                              <span className="enrolled-type-tag">{es.classType}</span>
                            )}
                          </div>
                          <div className="enrolled-class-meta">
                            {es.teacherName && (
                              <span className="enrolled-meta-item">👨‍🏫 {es.teacherName}</span>
                            )}
                            {(es.classDay || es.classTime) && (
                              <span className="enrolled-meta-item">
                                📅 {[es.classDay, es.classTime].filter(Boolean).join(' ')}
                              </span>
                            )}
                            {es.classLocation && (
                              <span className="enrolled-meta-item">📍 {es.classLocation}</span>
                            )}
                            {es.monthlyClassFee !== undefined && (
                              <span className="enrolled-meta-item fee">
                                💰 Fee: LKR {Number(es.monthlyClassFee).toLocaleString()}/mo
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="drop-class-action-btn"
                          onClick={() => handleRequestRemoveSubject(selectedStudentForSubject, es)}
                          title={`Drop / Remove ${es.subjectName || es.subject} for ${selectedStudentForSubject.name}`}
                        >
                          ✕ Drop Class
                        </button>
                      </div>
                    ))}
                  </div>
                ) : selectedStudentForSubject.subject ? (
                  <div className="enrolled-cards-list">
                    {selectedStudentForSubject.subject.split(',').map((sName, idx) => {
                      const trimmed = sName.trim();
                      return (
                        <div key={idx} className="enrolled-class-card">
                          <div className="enrolled-class-main">
                            <div className="enrolled-class-header">
                              <span className="enrolled-class-name">{trimmed}</span>
                              {selectedStudentForSubject.classType && (
                                <span className="enrolled-type-tag">{selectedStudentForSubject.classType}</span>
                              )}
                            </div>
                            <div className="enrolled-class-meta">
                              {selectedStudentForSubject.teacherName && (
                                <span className="enrolled-meta-item">👨‍🏫 {selectedStudentForSubject.teacherName}</span>
                              )}
                              {(selectedStudentForSubject.classDay || selectedStudentForSubject.classTime) && (
                                <span className="enrolled-meta-item">
                                  📅 {[selectedStudentForSubject.classDay, selectedStudentForSubject.classTime].filter(Boolean).join(' ')}
                                </span>
                              )}
                              {selectedStudentForSubject.classLocation && (
                                <span className="enrolled-meta-item">📍 {selectedStudentForSubject.classLocation}</span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="drop-class-action-btn"
                            onClick={() => handleRequestRemoveSubject(selectedStudentForSubject, { subjectName: trimmed })}
                            title={`Drop / Remove ${trimmed} for ${selectedStudentForSubject.name}`}
                          >
                            ✕ Drop Class
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="no-enrolled-classes-note">
                    Student is not currently enrolled in any classes. Use the form below to enroll.
                  </div>
                )}
              </div>
            </div>

            {addSubjectError && (
              <div className="modal-error-banner">
                ⚠️ {addSubjectError}
              </div>
            )}

            <form onSubmit={handleAddSubjectSubmit} className="add-subject-form">
              {/* Details Section: Add New Subject */}
              <div className="form-section-card">
                <div className="section-card-header">
                  <span className="section-badge-icon">📖</span>
                  <div>
                    <h3>Class Details (Add New Subject)</h3>
                    <p>Select subject, teacher, and schedule for the student</p>
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group span-2">
                    <label htmlFor="modal-subject">Subject <span className="required">*</span></label>
                    <select
                      id="modal-subject"
                      name="subject"
                      value={addSubjectFormData.subject}
                      onChange={handleAddSubjectSelect}
                      required
                    >
                      <option value="" disabled>-- Select Subject to Add --</option>
                      {subjects.map(s => {
                        const isAlreadyEnrolled = selectedStudentForSubject.enrolledSubjects?.some(
                          es => es.subjectName?.toLowerCase() === s.name.toLowerCase() || String(es.subjectId) === String(s._id)
                        ) || selectedStudentForSubject.subjects?.some(
                          sub => (typeof sub === 'string' && sub.toLowerCase() === s.name.toLowerCase()) || String(sub._id || sub) === String(s._id)
                        ) || (selectedStudentForSubject.subject && selectedStudentForSubject.subject.split(',').map(x => x.trim().toLowerCase()).includes(s.name.toLowerCase()));

                        return (
                          <option key={s._id} value={s.name} disabled={isAlreadyEnrolled}>
                            {s.name} {s.conductedBy?.name ? `(Teacher: ${s.conductedBy.name})` : ''} {isAlreadyEnrolled ? '— [Already Enrolled]' : (s.price ? `— LKR ${s.price}` : '')}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-teacherName">Teacher</label>
                    <input
                      type="text"
                      id="modal-teacherName"
                      name="teacherName"
                      value={addSubjectFormData.teacherName}
                      onChange={handleAddSubjectChange}
                      placeholder="Teacher name (auto-filled on select)"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-classType">Class Type</label>
                    <select
                      id="modal-classType"
                      name="classType"
                      value={addSubjectFormData.classType}
                      onChange={handleAddSubjectChange}
                    >
                      <option value="Physical">Physical</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-classDay">Class Day</label>
                    <select
                      id="modal-classDay"
                      name="classDay"
                      value={addSubjectFormData.classDay}
                      onChange={handleAddSubjectChange}
                    >
                      {DAY_OPTIONS.map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group span-2">
                    <label>Class Time</label>
                    <div className="time-select-pair">
                      <div className="time-picker-block">
                        <span className="time-label">Start Time:</span>
                        <select
                          name="startTime"
                          value={addSubjectFormData.startTime}
                          onChange={handleAddSubjectChange}
                        >
                          {TIME_OPTIONS.map(time => (
                            <option key={`modal-start-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                      <span className="time-separator">to</span>
                      <div className="time-picker-block">
                        <span className="time-label">End Time:</span>
                        <select
                          name="endTime"
                          value={addSubjectFormData.endTime}
                          onChange={handleAddSubjectChange}
                        >
                          {TIME_OPTIONS.map(time => (
                            <option key={`modal-end-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="form-group span-2">
                    <label htmlFor="modal-classLocation">Class Location / Hall</label>
                    <input
                      type="text"
                      id="modal-classLocation"
                      name="classLocation"
                      value={addSubjectFormData.classLocation}
                      onChange={handleAddSubjectChange}
                      placeholder="e.g. Hall A, Room 102, Online Zoom Link"
                    />
                  </div>
                </div>
              </div>

              {/* Details Section: Registration Details */}
              <div className="form-section-card">
                <div className="section-card-header">
                  <span className="section-badge-icon">💳</span>
                  <div>
                    <h3>Registration Details</h3>
                    <p>Registration status, payment status, and fees for this subject</p>
                  </div>
                </div>
                <div className="form-grid-3">
                  <div className="form-group">
                    <label htmlFor="modal-registrationDate">Registration Date <span className="required">*</span></label>
                    <input
                      type="date"
                      id="modal-registrationDate"
                      name="registrationDate"
                      value={addSubjectFormData.registrationDate}
                      onChange={handleAddSubjectChange}
                      required
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-registrationStatus">Registration Status</label>
                    <select
                      id="modal-registrationStatus"
                      name="registrationStatus"
                      value={addSubjectFormData.registrationStatus}
                      onChange={handleAddSubjectChange}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-paymentStatus">Payment Status</label>
                    <select
                      id="modal-paymentStatus"
                      name="paymentStatus"
                      value={addSubjectFormData.paymentStatus}
                      onChange={handleAddSubjectChange}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-paymentMethod">Payment Method</label>
                    <select
                      id="modal-paymentMethod"
                      name="paymentMethod"
                      value={addSubjectFormData.paymentMethod || 'Cash'}
                      onChange={handleAddSubjectChange}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>

                  {/* Card Type / Concession Scheme for Subject */}
                  <div className="form-group span-3 modal-card-type-group">
                    <label className="card-type-field-label">
                      Card Type / Concession <span className="concession-hint">(Auto-adjusts monthly fee)</span>
                    </label>
                    <div className="card-type-toggle-group">
                      <button
                        type="button"
                        className={`card-type-btn ${addSubjectFormData.cardType === 'Full Card' ? 'active-full' : ''}`}
                        onClick={() => handleAddSubjectCardTypeChange('Full Card')}
                      >
                        <span className="card-type-btn-icon">💳</span>
                        <div className="card-type-btn-text">
                          <span className="card-type-btn-title">Full Card</span>
                          <span className="card-type-btn-desc">100% Fee</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        className={`card-type-btn ${addSubjectFormData.cardType === 'Half Card' ? 'active-half' : ''}`}
                        onClick={() => handleAddSubjectCardTypeChange('Half Card')}
                      >
                        <span className="card-type-btn-icon">🎟️</span>
                        <div className="card-type-btn-text">
                          <span className="card-type-btn-title">Half Card</span>
                          <span className="card-type-btn-desc">50% Fee</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        className={`card-type-btn ${addSubjectFormData.cardType === 'Free Card' ? 'active-free' : ''}`}
                        onClick={() => handleAddSubjectCardTypeChange('Free Card')}
                      >
                        <span className="card-type-btn-icon">🎁</span>
                        <div className="card-type-btn-text">
                          <span className="card-type-btn-title">Free Card</span>
                          <span className="card-type-btn-desc">Free (LKR 0)</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-admissionFee">Admission Fee (LKR)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      id="modal-admissionFee"
                      name="admissionFee"
                      value={addSubjectFormData.admissionFee}
                      onChange={handleAddSubjectFeeChange}
                      placeholder="0"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-monthlyClassFee">Monthly Class Fee (LKR) <span className="required">*</span></label>
                    <input
                      type="text"
                      inputMode="decimal"
                      id="modal-monthlyClassFee"
                      name="monthlyClassFee"
                      value={addSubjectFormData.monthlyClassFee}
                      onChange={handleAddSubjectFeeChange}
                      placeholder="e.g. 2500"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="modal-totalFee">
                      Total Fee <span className="auto-generated">(Admission Fee + Monthly Fee)</span>
                    </label>
                    <div className="total-fee-display-box modal-fee-box">
                      <span className="currency-prefix">LKR</span>
                      <span className="total-fee-amount">
                        {Number((parseFloat(addSubjectFormData.admissionFee) || 0) + (parseFloat(addSubjectFormData.monthlyClassFee) || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-actions-bar">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={handleCloseAddSubject}
                  disabled={submittingAddSubject}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={submittingAddSubject}
                >
                  {submittingAddSubject ? 'Adding Subject...' : '+ Add Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Drop / Remove Subject Modal */}
      {showRemoveConfirmModal && subjectToRemove && (
        <div className="modal-overlay confirm-modal-overlay" onClick={handleCancelRemoveSubject}>
          <div className="modal-content confirm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-modal-header">
              <span className="confirm-modal-icon">⚠️</span>
              <h3>Drop / Remove Class</h3>
            </div>
            <div className="confirm-modal-body">
              <p>
                Are you sure you want to remove the subject <strong>"{subjectToRemove.subjectName}"</strong> from:
              </p>
              <div className="confirm-student-target">
                <strong>{subjectToRemove.studentName}</strong> ({subjectToRemove.studentId})
              </div>
              <div className="confirm-warning-box">
                This will unenroll the student from this class and remove the subject from upcoming payment calculations.
              </div>
            </div>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="modal-cancel-btn"
                onClick={handleCancelRemoveSubject}
                disabled={submittingRemoveSubject}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-confirm-btn"
                onClick={handleExecuteRemoveSubject}
                disabled={submittingRemoveSubject}
              >
                {submittingRemoveSubject ? 'Removing Class...' : 'Yes, Drop Class'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentsPage;
