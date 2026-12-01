import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import './ExamPage.css';

// Pre-defined time options for start and end time dropdowns (15/30-minute intervals)
const TIME_OPTIONS = [
  '06:00 AM', '06:30 AM',
  '07:00 AM', '07:30 AM',
  '08:00 AM', '08:15 AM', '08:30 AM', '08:45 AM',
  '09:00 AM', '09:15 AM', '09:30 AM', '09:45 AM',
  '10:00 AM', '10:15 AM', '10:30 AM', '10:45 AM',
  '11:00 AM', '11:15 AM', '11:30 AM', '11:45 AM',
  '12:00 PM', '12:15 PM', '12:30 PM', '12:45 PM',
  '01:00 PM', '01:15 PM', '01:30 PM', '01:45 PM',
  '02:00 PM', '02:15 PM', '02:30 PM', '02:45 PM',
  '03:00 PM', '03:15 PM', '03:30 PM', '03:45 PM',
  '04:00 PM', '04:15 PM', '04:30 PM', '04:45 PM',
  '05:00 PM', '05:15 PM', '05:30 PM', '05:45 PM',
  '06:00 PM', '06:15 PM', '06:30 PM', '06:45 PM',
  '07:00 PM', '07:30 PM',
  '08:00 PM', '08:30 PM',
  '09:00 PM'
];

const ExamPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [examRecords, setExamRecords] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Dropdown filter states
  const [selectedGradeFilter, setSelectedGradeFilter] = useState('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('all');
  const [selectedExamNameFilter, setSelectedExamNameFilter] = useState('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState('');

  // Student autocomplete search state
  const [studentIdInput, setStudentIdInput] = useState('');
  const [validatedStudent, setValidatedStudent] = useState(null);
  const [validatingStudent, setValidatingStudent] = useState(false);
  const [studentValidationError, setStudentValidationError] = useState('');
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [allStudents, setAllStudents] = useState([]);

  // Available subjects for dropdown
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [editingExam, setEditingExam] = useState(null);

  // The 10 Form Points (with Start Time & End Time)
  const [formData, setFormData] = useState({
    studentName: '',
    studentIdNumber: '',
    grade: '',
    subject: '',
    subjectId: '',
    examName: '',
    examDate: '',
    startTime: '',
    endTime: '',
    examTime: '',
    examHall: '',
    teacherName: '',
    guardianContact: ''
  });

  const token = localStorage.getItem('adminToken');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userName = (user.name && user.name !== 'Admin') ? user.name : 'Educo Admin';

  useEffect(() => {
    fetchExams();
    fetchSubjects();
    fetchAllStudents();
  }, []);

  // Fetch subjects with teacher info
  const fetchSubjects = async () => {
    setLoadingSubjects(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      
      if (data.success && data.data) {
        const subjects = data.data.map(sub => ({
          id: sub._id,
          name: sub.name,
          teacherName: sub.conductedBy?.name || ''
        }));
        setAvailableSubjects(subjects);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
    } finally {
      setLoadingSubjects(false);
    }
  };

  // Fetch all exam records
  const fetchExams = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/exams`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setExamRecords(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching exams:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all students for quick autocomplete search
  const fetchAllStudents = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setAllStudents(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  // Format date helper for table and reports
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Autocomplete suggestions based on student ID or name
  const getStudentSuggestions = (query) => {
    if (!query || query.trim().length < 1) {
      return [];
    }

    const searchLower = query.toLowerCase().trim();
    const suggestions = [];

    allStudents.forEach(student => {
      const studentName = (student.name || '').trim().toLowerCase();
      const studentId = (student.studentId || '').toLowerCase();
      
      if (studentId.includes(searchLower)) {
        suggestions.push({
          ...student,
          matchType: 'ID',
          displayText: `${student.name} (${student.studentId})`
        });
        return;
      }

      if (studentName.includes(searchLower)) {
        suggestions.push({
          ...student,
          matchType: 'Name',
          displayText: `${student.name} (${student.studentId})`
        });
      }
    });

    return suggestions.sort((a, b) => {
      if (a.matchType === 'ID' && b.matchType !== 'ID') return -1;
      if (a.matchType !== 'ID' && b.matchType === 'ID') return 1;
      return a.name.localeCompare(b.name);
    }).slice(0, 10);
  };

  const handleStudentSearchChange = (e) => {
    const value = e.target.value;
    setStudentIdInput(value);
    
    if (value.trim()) {
      const suggestions = getStudentSuggestions(value);
      setStudentSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } else {
      setStudentSuggestions([]);
      setShowSuggestions(false);
    }

    setValidatedStudent(null);
    setStudentValidationError('');
  };

  // Auto-fill student details when selected from suggestions
  const handleStudentSuggestionSelect = (student) => {
    setStudentIdInput(`${student.name} (${student.studentId})`);
    setStudentSuggestions([]);
    setShowSuggestions(false);
    setValidatedStudent(student);
    setStudentValidationError('');
    setShowForm(true);

    // Look up previous exam records for this student to pre-fill grade if recorded
    const prevExam = examRecords.find(
      ex => (ex.studentIdNumber === student.studentId || ex.studentId?._id === student._id) && ex.grade
    );

    // Format parent/guardian phone number
    let contactNumber = student.guardianTelephone || student.mobile || '';
    if (contactNumber) {
      if (contactNumber.startsWith('+94')) {
        contactNumber = contactNumber.substring(3);
      } else if (contactNumber.startsWith('0')) {
        contactNumber = contactNumber.substring(1);
      }
      contactNumber = contactNumber.replace(/\D/g, '');
    }

    setFormData(prev => ({
      ...prev,
      studentName: student.name || '',
      studentIdNumber: student.studentId || '',
      guardianContact: contactNumber,
      grade: prev.grade || prevExam?.grade || ''
    }));
  };

  // Validate student button handler
  const validateStudent = () => {
    if (!studentIdInput.trim()) {
      setStudentValidationError('Please enter a Student ID or Name');
      return;
    }

    if (validatedStudent) return;

    setValidatingStudent(true);
    setStudentValidationError('');

    const term = studentIdInput.trim().toLowerCase();
    const student = allStudents.find(
      s => (s.studentId && s.studentId.toLowerCase() === term) ||
           (s.name && s.name.toLowerCase().includes(term))
    );

    if (student) {
      handleStudentSuggestionSelect(student);
    } else {
      setStudentValidationError('Student not found. Please select from the suggestion list or enter a valid Student ID.');
    }
    setValidatingStudent(false);
  };

  // Subject change handler: auto-fills teacher name from the selected subject
  const handleSubjectChange = (e) => {
    const selectedSubId = e.target.value;
    const selectedSub = availableSubjects.find(s => s.id === selectedSubId);
    
    if (selectedSub) {
      setFormData(prev => ({
        ...prev,
        subjectId: selectedSub.id,
        subject: selectedSub.name,
        teacherName: selectedSub.teacherName || prev.teacherName || ''
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        subjectId: '',
        subject: selectedSubId
      }));
    }
    setError('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  // Handle start time change
  const handleStartTimeChange = (e) => {
    const val = e.target.value;
    setFormData(prev => ({
      ...prev,
      startTime: val,
      examTime: val && prev.endTime ? `${val} - ${prev.endTime}` : (val || '')
    }));
    setError('');
  };

  // Handle end time change
  const handleEndTimeChange = (e) => {
    const val = e.target.value;
    setFormData(prev => ({
      ...prev,
      endTime: val,
      examTime: prev.startTime && val ? `${prev.startTime} - ${val}` : (val || '')
    }));
    setError('');
  };

  // Contact number formatting with +94
  const handleGuardianContactChange = (e) => {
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
      guardianContact: value
    }));
    setError('');
  };

  // Form Reset
  const handleReset = () => {
    setStudentIdInput('');
    setValidatedStudent(null);
    setFormData({
      studentName: '',
      studentIdNumber: '',
      grade: '',
      subject: '',
      subjectId: '',
      examName: '',
      examDate: '',
      startTime: '',
      endTime: '',
      examTime: '',
      examHall: '',
      teacherName: '',
      guardianContact: ''
    });
    setShowForm(false);
    setEditingExam(null);
    setError('');
    setStudentValidationError('');
  };

  // Edit exam record
  const handleEdit = (exam) => {
    setEditingExam(exam);
    const sId = exam.studentIdNumber || exam.studentId?.studentId || '';
    const sName = exam.studentName || exam.studentId?.name || (exam.firstName ? `${exam.firstName} ${exam.lastName || ''}`.trim() : '');
    
    setStudentIdInput(sName ? `${sName} (${sId})` : sId);
    setValidatedStudent(exam.studentId || { _id: exam.studentId?._id, name: sName, studentId: sId });

    let examDateFormatted = '';
    if (exam.examDate) {
      const date = new Date(exam.examDate);
      examDateFormatted = date.toISOString().split('T')[0];
    }

    let subId = exam.subjectId?._id || exam.subjectId || '';
    let subName = exam.subject || (exam.exams && exam.exams[0]?.subjectName) || '';
    if (!subId && exam.exams && exam.exams[0]?.subjectId) {
      subId = typeof exam.exams[0].subjectId === 'object' ? exam.exams[0].subjectId._id : exam.exams[0].subjectId;
    }

    let contact = exam.guardianContact || exam.guardianTelephone || exam.mobile || exam.studentId?.guardianTelephone || '';
    if (contact) {
      if (contact.startsWith('+94')) contact = contact.substring(3);
      else if (contact.startsWith('0')) contact = contact.substring(1);
      contact = contact.replace(/\D/g, '');
    }

    let sTime = exam.startTime || '';
    let eTime = exam.endTime || '';
    if ((!sTime || !eTime) && exam.examTime) {
      const parts = exam.examTime.split('-').map(p => p.trim());
      sTime = sTime || parts[0] || '';
      eTime = eTime || parts[1] || '';
    }

    setFormData({
      studentName: sName,
      studentIdNumber: sId,
      grade: exam.grade || '',
      subject: subName,
      subjectId: subId,
      examName: exam.examName || exam.exam || (exam.exams && exam.exams[0]?.subjectName) || '',
      examDate: examDateFormatted,
      startTime: sTime,
      endTime: eTime,
      examTime: exam.examTime || (sTime && eTime ? `${sTime} - ${eTime}` : sTime),
      examHall: exam.examHall || '',
      teacherName: exam.teacherName || '',
      guardianContact: contact
    });

    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Delete exam record
  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Exam Record',
      message: 'Are you sure you want to delete this exam registration? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/exams/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        toastSuccess('Exam record deleted successfully');
        await fetchExams();
      } else {
        showError('Delete Failed', data.message || 'Failed to delete exam record');
      }
    } catch (err) {
      console.error('Error deleting exam:', err);
      showError('Delete Failed', 'Network error. Please try again.');
    }
  };

  // Submit handler for creating/updating
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!formData.studentName.trim() || !formData.studentIdNumber.trim()) {
      setError('Please select or validate a student first');
      setLoading(false);
      return;
    }

    if (!formData.subject.trim()) {
      setError('Please select a Subject');
      setLoading(false);
      return;
    }

    if (!formData.examName.trim()) {
      setError('Please enter or select Exam/Test Name');
      setLoading(false);
      return;
    }

    if (!formData.examDate) {
      setError('Please select Exam Date');
      setLoading(false);
      return;
    }

    if (!formData.startTime || !formData.endTime) {
      setError('Please select both Exam Start Time and End Time');
      setLoading(false);
      return;
    }

    const computedExamTime = `${formData.startTime} - ${formData.endTime}`;

    let formattedContact = (formData.guardianContact || '').trim();
    if (formattedContact) {
      formattedContact = formattedContact.replace(/\D/g, '');
      if (formattedContact.startsWith('0')) {
        formattedContact = formattedContact.substring(1);
      }
      formattedContact = '+94' + formattedContact;
    }

    // Resolve studentId ObjectId
    let studentObjectId = validatedStudent?._id;
    if (!studentObjectId) {
      const match = allStudents.find(s => s.studentId === formData.studentIdNumber.trim());
      if (match) studentObjectId = match._id;
    }

    const payload = {
      studentId: studentObjectId,
      studentIdNumber: formData.studentIdNumber.trim(),
      studentName: formData.studentName.trim(),
      grade: formData.grade.trim() || undefined,
      subject: formData.subject.trim(),
      subjectId: formData.subjectId || undefined,
      examName: formData.examName.trim(),
      examDate: formData.examDate,
      startTime: formData.startTime.trim(),
      endTime: formData.endTime.trim(),
      examTime: computedExamTime,
      examHall: formData.examHall.trim() || undefined,
      teacherName: formData.teacherName.trim() || undefined,
      guardianContact: formattedContact || undefined
    };

    try {
      const url = editingExam
        ? `${API_CONFIG.API_URL}/exams/${editingExam._id}`
        : `${API_CONFIG.API_URL}/exams`;
      
      const method = editingExam ? 'PUT' : 'POST';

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
        showSuccess(
          editingExam ? 'Exam Updated' : 'Exam Registered',
          editingExam ? 'Exam record updated successfully!' : 'Exam registered successfully!'
        );
        setSuccess(editingExam ? 'Exam record updated successfully!' : 'Exam registered successfully!');
        await fetchExams();
        handleReset();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const errorMsg = data.message || `Failed to ${editingExam ? 'update' : 'create'} exam record`;
        setError(errorMsg);
        showError('Registration Failed', errorMsg);
      }
    } catch (err) {
      console.error('Error saving exam:', err);
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Safe helper to extract YYYY-MM-DD from examDate
  const getExamDateKey = (dateVal) => {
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

  // Distinct options for dropdown filters
  const uniqueGradeOptions = React.useMemo(() => {
    const set = new Set();
    examRecords.forEach((exam) => {
      if (exam.grade && exam.grade.trim()) {
        set.add(exam.grade.trim());
      }
    });
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10);
      const numB = parseInt(b.replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
  }, [examRecords]);

  const uniqueSubjectOptions = React.useMemo(() => {
    const set = new Set();
    examRecords.forEach((exam) => {
      const sub = exam.subject || (exam.exams && exam.exams[0]?.subjectName) || exam.exam;
      if (sub && sub.trim()) set.add(sub.trim());
    });
    availableSubjects.forEach((s) => {
      if (s.name && s.name.trim()) set.add(s.name.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [examRecords, availableSubjects]);

  const uniqueTeacherOptions = React.useMemo(() => {
    const set = new Set();
    examRecords.forEach((exam) => {
      if (exam.teacherName && exam.teacherName.trim()) {
        set.add(exam.teacherName.trim());
      }
    });
    availableSubjects.forEach((s) => {
      if (s.teacherName && s.teacherName.trim()) {
        set.add(s.teacherName.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [examRecords, availableSubjects]);

  const uniqueExamNameOptions = React.useMemo(() => {
    const set = new Set();
    examRecords.forEach((exam) => {
      const name = exam.examName || exam.exam;
      if (name && name.trim()) set.add(name.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [examRecords]);

  // Comprehensive filter logic
  const filteredExams = React.useMemo(() => {
    return examRecords.filter((exam) => {
      // 1. Text search match
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const studentId = (exam.studentIdNumber || exam.studentId?.studentId || '').toLowerCase();
        const studentName = (exam.studentName || exam.studentId?.name || `${exam.firstName || ''} ${exam.lastName || ''}`).toLowerCase();
        const grade = (exam.grade || '').toLowerCase();
        const subject = (exam.subject || (exam.exams && exam.exams[0]?.subjectName) || exam.exam || '').toLowerCase();
        const examName = (exam.examName || exam.exam || '').toLowerCase();
        const hall = (exam.examHall || '').toLowerCase();
        const teacher = (exam.teacherName || '').toLowerCase();
        const contact = (exam.guardianContact || exam.guardianTelephone || exam.mobile || '').toLowerCase();

        const matchesSearch = (
          studentId.includes(term) ||
          studentName.includes(term) ||
          grade.includes(term) ||
          subject.includes(term) ||
          examName.includes(term) ||
          hall.includes(term) ||
          teacher.includes(term) ||
          contact.includes(term)
        );

        if (!matchesSearch) return false;
      }

      // 2. Grade dropdown filter
      if (selectedGradeFilter !== 'all') {
        const grade = (exam.grade || '').trim().toLowerCase();
        if (grade !== selectedGradeFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 3. Subject dropdown filter
      if (selectedSubjectFilter !== 'all') {
        const subject = (exam.subject || (exam.exams && exam.exams[0]?.subjectName) || exam.exam || '').trim().toLowerCase();
        if (subject !== selectedSubjectFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 4. Teacher dropdown filter
      if (selectedTeacherFilter !== 'all') {
        const teacher = (exam.teacherName || '').trim().toLowerCase();
        if (teacher !== selectedTeacherFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 5. Exam Name dropdown filter
      if (selectedExamNameFilter !== 'all') {
        const name = (exam.examName || exam.exam || '').trim().toLowerCase();
        if (name !== selectedExamNameFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 6. Exam Date filter
      if (selectedDateFilter) {
        const recordDate = getExamDateKey(exam.examDate);
        if (recordDate !== selectedDateFilter) {
          return false;
        }
      }

      return true;
    });
  }, [
    examRecords,
    searchTerm,
    selectedGradeFilter,
    selectedSubjectFilter,
    selectedTeacherFilter,
    selectedExamNameFilter,
    selectedDateFilter
  ]);

  const hasActiveFilters = Boolean(
    searchTerm.trim() !== '' ||
    selectedGradeFilter !== 'all' ||
    selectedSubjectFilter !== 'all' ||
    selectedTeacherFilter !== 'all' ||
    selectedExamNameFilter !== 'all' ||
    selectedDateFilter !== ''
  );

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedGradeFilter('all');
    setSelectedSubjectFilter('all');
    setSelectedTeacherFilter('all');
    setSelectedExamNameFilter('all');
    setSelectedDateFilter('');
  };

  // Summary statistics for cards row
  const examStats = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalRegistrations = examRecords.length;
    
    // Future / upcoming exams count
    const upcomingExams = examRecords.filter((exam) => {
      if (!exam.examDate) return false;
      const d = new Date(exam.examDate);
      return !isNaN(d.getTime()) && d >= today;
    }).length;

    // Unique subjects covered count
    const uniqueSubjects = new Set(
      examRecords
        .map((exam) => exam.subject || (exam.exams && exam.exams[0]?.subjectName))
        .filter(Boolean)
    ).size;

    return {
      totalRegistrations,
      upcomingExams,
      uniqueSubjects
    };
  }, [examRecords]);

  // Generate Clean CSV/PDF Report with filtered criteria
  const handleGenerateReport = (format = 'pdf') => {
    if (!examRecords || examRecords.length === 0) {
      showWarning('No Exam Records', 'No exam records available to generate a report.');
      return;
    }

    if (filteredExams.length === 0) {
      showWarning('No Matching Records', 'No exam records match your active filters or search criteria.');
      return;
    }

    const headers = [
      'Student ID',
      'Student Name',
      'Grade / Class',
      'Subject',
      'Exam / Test Name',
      'Exam Date',
      'Exam Time',
      'Exam Hall / Location',
      'Teacher Name',
      'Parent/Guardian Contact Number'
    ];

    const rows = filteredExams.map((exam) => {
      const studentId = exam.studentIdNumber || exam.studentId?.studentId || 'N/A';
      const studentName = exam.studentName || exam.studentId?.name || `${exam.firstName || ''} ${exam.lastName || ''}`.trim() || 'N/A';
      const grade = exam.grade || 'N/A';
      const subject = exam.subject || (exam.exams && exam.exams.map(e => e.subjectName).join(', ')) || exam.exam || 'N/A';
      const examName = exam.examName || exam.exam || 'N/A';
      const examDate = exam.examDate ? formatDate(exam.examDate) : 'N/A';
      const examTime = exam.examTime || 'N/A';
      const examHall = exam.examHall || 'N/A';
      const teacherName = exam.teacherName || 'N/A';
      const contact = exam.guardianContact || exam.guardianTelephone || exam.mobile || exam.studentId?.guardianTelephone || 'N/A';

      return [
        studentId,
        studentName,
        grade,
        subject,
        examName,
        examDate,
        examTime,
        examHall,
        teacherName,
        contact
      ];
    });

    const uniqueSubjects = new Set(filteredExams.map(e => e.subject).filter(Boolean)).size;
    const uniqueStudents = new Set(filteredExams.map(e => e.studentIdNumber || e.studentId?.studentId).filter(Boolean)).size;

    const reportConfig = {
      title: 'Student Examination Registration Directory',
      subtitle: 'Educo Institute of Higher Education • Official Academic Examination Schedule & Hall Allocation',
      filename: `exam-registration-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      orientation: 'landscape',
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : []),
        ...(selectedGradeFilter !== 'all' ? [{ label: 'Grade / Class', value: selectedGradeFilter }] : []),
        ...(selectedSubjectFilter !== 'all' ? [{ label: 'Subject', value: selectedSubjectFilter }] : []),
        ...(selectedTeacherFilter !== 'all' ? [{ label: 'Teacher', value: selectedTeacherFilter }] : []),
        ...(selectedExamNameFilter !== 'all' ? [{ label: 'Exam / Test Name', value: selectedExamNameFilter }] : []),
        ...(selectedDateFilter ? [{ label: 'Scheduled Date', value: formatDate(selectedDateFilter) }] : [])
      ],
      summaryCards: [
        { label: 'Total Registrations', value: filteredExams.length },
        { label: 'Unique Students', value: uniqueStudents, color: 'green' },
        { label: 'Subjects Involved', value: uniqueSubjects }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Exam registration Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Exam registration PDF report downloaded successfully');
    }
  };

  return (
    <div className="exam-page">
      <Sidebar />
      <div className="exam-main-content">
        <Topbar userName={userName} />
        
        <div className="exam-content">
          {/* 1. Modern Page Header with Breadcrumb */}
          <div className="exam-header">
            <div className="exam-header-left">
              <div className="exam-title-wrapper">
                <h1 className="exam-title">Exam Registration</h1>
                <p className="exam-subtitle">
                  Register and manage student examinations, test schedules, venues, and teachers.
                </p>
              </div>
            </div>

            <div className="exam-header-actions">
              <div className="exam-search">
                <span className="exam-search-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search by ID, name, subject..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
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
                disabled={!examRecords || examRecords.length === 0}
                className="generate-report-btn"
              />

              <button 
                type="button"
                className="add-exam-btn" 
                onClick={() => {
                  if (showForm) {
                    handleReset();
                  } else {
                    setShowForm(true);
                    setEditingExam(null);
                  }
                }}
              >
                {showForm ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                )}
                <span>{showForm ? 'Cancel' : 'Register Exam'}</span>
              </button>
            </div>
          </div>

          {/* 2. Summary Cards Row */}
          <div className="exam-summary-cards-row">
            {/* Total Registrations */}
            <div className="exam-summary-card">
              <div className="summary-card-icon-badge badge-primary">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 11l3 3L22 4"></path>
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                </svg>
              </div>
              <div className="summary-card-info">
                <span className="summary-card-label">Total Registrations</span>
                <span className="summary-card-value">{examStats.totalRegistrations}</span>
                <span className="summary-card-subtext">Overall candidate entries</span>
              </div>
            </div>

            {/* Upcoming Exams */}
            <div className="exam-summary-card">
              <div className="summary-card-icon-badge badge-accent">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
              </div>
              <div className="summary-card-info">
                <span className="summary-card-label">Upcoming Exams</span>
                <span className="summary-card-value">{examStats.upcomingExams}</span>
                <span className="summary-card-subtext">Scheduled for today or future</span>
              </div>
            </div>

            {/* Subjects Covered */}
            <div className="exam-summary-card">
              <div className="summary-card-icon-badge badge-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                </svg>
              </div>
              <div className="summary-card-info">
                <span className="summary-card-label">Subjects Covered</span>
                <span className="summary-card-value">{examStats.uniqueSubjects}</span>
                <span className="summary-card-subtext">Distinct exam disciplines</span>
              </div>
            </div>
          </div>

          {showForm && (
            <div className="exam-form-container">
              <h2>{editingExam ? 'Edit Exam Registration' : 'New Exam Registration'}</h2>
              <form onSubmit={handleSubmit} className="exam-form">
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                {/* Student Selection & Autocomplete */}
                <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                  <label htmlFor="studentSearchInput">
                    Select Registered Student (by ID or Name) <span className="required">*</span>
                  </label>
                  <div className="student-id-validation">
                    <div className="student-search-container" style={{ position: 'relative', width: '100%' }}>
                      <input
                        type="text"
                        id="studentSearchInput"
                        value={studentIdInput}
                        onChange={handleStudentSearchChange}
                        onFocus={() => {
                          if (studentIdInput) {
                            const suggestions = getStudentSuggestions(studentIdInput);
                            setStudentSuggestions(suggestions);
                            setShowSuggestions(suggestions.length > 0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowSuggestions(false), 250);
                        }}
                        placeholder="Type Student ID or Name to auto-fill details..."
                        disabled={!!validatedStudent}
                        autoComplete="off"
                        style={{ width: '100%' }}
                      />
                      {showSuggestions && studentSuggestions.length > 0 && (
                        <div className="student-suggestions-dropdown" style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          backgroundColor: 'white',
                          border: '1px solid #BAE6FD',
                          borderRadius: '6px',
                          maxHeight: '220px',
                          overflowY: 'auto',
                          zIndex: 1000,
                          boxShadow: '0 4px 12px rgba(3, 105, 161, 0.12)',
                          marginTop: '3px'
                        }}>
                          {studentSuggestions.map((student, index) => (
                            <div
                              key={student._id || index}
                              onClick={() => handleStudentSuggestionSelect(student)}
                              style={{
                                padding: '8px 12px',
                                cursor: 'pointer',
                                borderBottom: index < studentSuggestions.length - 1 ? '1px solid #f1f5f9' : 'none'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F0F9FF'}
                              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                            >
                              <div style={{ fontWeight: '600', color: '#0369A1', fontSize: '0.8125rem' }}>{student.name}</div>
                              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                ID: <span style={{ fontWeight: '500', color: '#334155' }}>{student.studentId}</span>
                                {student.mobile && ` • Mobile: ${student.mobile}`}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {!validatedStudent ? (
                      <button
                        type="button"
                        className="validate-btn"
                        onClick={validateStudent}
                        disabled={validatingStudent || !studentIdInput.trim()}
                      >
                        {validatingStudent ? 'Searching...' : 'Auto-Fill Details'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="change-student-btn"
                        onClick={() => {
                          setValidatedStudent(null);
                          setStudentIdInput('');
                          setFormData(prev => ({
                            ...prev,
                            studentName: '',
                            studentIdNumber: '',
                            guardianContact: ''
                          }));
                        }}
                      >
                        Change Student
                      </button>
                    )}
                  </div>
                  {studentValidationError && (
                    <div className="error-message" style={{ marginTop: '4px' }}>{studentValidationError}</div>
                  )}
                  {validatedStudent && (
                    <div style={{
                      marginTop: '4px',
                      padding: '4px 8px',
                      background: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      borderRadius: '4px',
                      color: '#15803D',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <span>✓</span>
                      <span>Details pre-filled for <strong>{validatedStudent.name}</strong> ({validatedStudent.studentId})</span>
                    </div>
                  )}
                </div>

                {/* THE 10 FIELDS IN A CLEAN 2-COLUMN GRID */}
                <div className="exam-form-fields-grid" style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: '0.75rem',
                  padding: '1rem',
                  borderRadius: '6px'
                }}>
                  {/* Point 1: Student Name */}
                  <div className="form-group">
                    <label htmlFor="studentName">
                      1. Student Name <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      id="studentName"
                      name="studentName"
                      value={formData.studentName}
                      onChange={handleInputChange}
                      placeholder="Auto-filled on student selection"
                      required
                    />
                  </div>

                  {/* Point 2: Student ID / Registration No. */}
                  <div className="form-group">
                    <label htmlFor="studentIdNumber">
                      2. Student ID / Registration No. <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      id="studentIdNumber"
                      name="studentIdNumber"
                      value={formData.studentIdNumber}
                      onChange={handleInputChange}
                      placeholder="e.g. ST-2026-001"
                      required
                    />
                  </div>

                  {/* Point 3: Grade / Class */}
                  <div className="form-group">
                    <label htmlFor="grade">
                      3. Grade / Class
                    </label>
                    <input
                      type="text"
                      id="grade"
                      name="grade"
                      list="gradeList"
                      value={formData.grade}
                      onChange={handleInputChange}
                      placeholder="e.g. Grade 10, Grade 11, A/L"
                    />
                    <datalist id="gradeList">
                      <option value="Grade 6" />
                      <option value="Grade 7" />
                      <option value="Grade 8" />
                      <option value="Grade 9" />
                      <option value="Grade 10" />
                      <option value="Grade 11" />
                      <option value="Grade 12" />
                      <option value="Grade 13" />
                      <option value="Ordinary Level (O/L)" />
                      <option value="Advanced Level (A/L)" />
                    </datalist>
                  </div>

                  {/* Point 4: Subject */}
                  <div className="form-group">
                    <label htmlFor="subject">
                      4. Subject <span className="required">*</span>
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subjectId || ''}
                      onChange={handleSubjectChange}
                      disabled={loadingSubjects}
                      required
                    >
                      <option value="" disabled>Select Subject</option>
                      {availableSubjects.map(sub => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} {sub.teacherName ? `(${sub.teacherName})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Point 5: Exam/Test Name */}
                  <div className="form-group">
                    <label htmlFor="examName">
                      5. Exam / Test Name <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      id="examName"
                      name="examName"
                      list="examNameList"
                      value={formData.examName}
                      onChange={handleInputChange}
                      placeholder="e.g. Monthly Test, Term Test, Model Paper"
                      required
                    />
                    <datalist id="examNameList">
                      <option value="Monthly Test" />
                      <option value="Term Test" />
                      <option value="First Term Test" />
                      <option value="Second Term Test" />
                      <option value="Third Term Test" />
                      <option value="Model Paper" />
                      <option value="Unit Test" />
                      <option value="Mid-Term Examination" />
                      <option value="Final Examination" />
                    </datalist>
                  </div>

                  {/* Point 6: Exam Date */}
                  <div className="form-group">
                    <label htmlFor="examDate">
                      6. Exam Date <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      id="examDate"
                      name="examDate"
                      value={formData.examDate}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  {/* Point 7: Exam Time (Start Time & End Time Dropdowns) */}
                  <div className="form-group">
                    <label>
                      7. Exam Time (Start Time & End Time) <span className="required">*</span>
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '8px', alignItems: 'center' }}>
                      <select
                        id="startTime"
                        name="startTime"
                        value={formData.startTime}
                        onChange={handleStartTimeChange}
                        required
                        style={{ width: '100%' }}
                      >
                        <option value="" disabled>Start Time</option>
                        {formData.startTime && !TIME_OPTIONS.includes(formData.startTime) && (
                          <option value={formData.startTime}>{formData.startTime}</option>
                        )}
                        {TIME_OPTIONS.map((time) => (
                          <option key={`start-${time}`} value={time}>{time}</option>
                        ))}
                      </select>
                      <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b' }}>to</span>
                      <select
                        id="endTime"
                        name="endTime"
                        value={formData.endTime}
                        onChange={handleEndTimeChange}
                        required
                        style={{ width: '100%' }}
                      >
                        <option value="" disabled>End Time</option>
                        {formData.endTime && !TIME_OPTIONS.includes(formData.endTime) && (
                          <option value={formData.endTime}>{formData.endTime}</option>
                        )}
                        {TIME_OPTIONS.map((time) => (
                          <option key={`end-${time}`} value={time}>{time}</option>
                        ))}
                      </select>
                    </div>
                    {formData.startTime && formData.endTime && (
                      <div style={{
                        fontSize: '0.6875rem',
                        color: '#0369A1',
                        fontWeight: '600',
                        marginTop: '3px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <span>⏱️</span>
                        <span>{formData.startTime} – {formData.endTime}</span>
                      </div>
                    )}
                  </div>

                  {/* Point 8: Exam Hall / Location */}
                  <div className="form-group">
                    <label htmlFor="examHall">
                      8. Exam Hall / Location
                    </label>
                    <input
                      type="text"
                      id="examHall"
                      name="examHall"
                      value={formData.examHall}
                      onChange={handleInputChange}
                      placeholder="e.g. Main Hall, Room 102, Lab 1"
                    />
                  </div>

                  {/* Point 9: Teacher Name */}
                  <div className="form-group">
                    <label htmlFor="teacherName">
                      9. Teacher Name
                    </label>
                    <input
                      type="text"
                      id="teacherName"
                      name="teacherName"
                      value={formData.teacherName}
                      onChange={handleInputChange}
                      placeholder="Auto-filled from selected Subject"
                    />
                  </div>

                  {/* Point 10: Parent/Guardian Contact Number */}
                  <div className="form-group">
                    <label htmlFor="guardianContact">
                      10. Parent / Guardian Contact Number
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                      <span style={{
                        padding: '0.4375rem 0.625rem',
                        background: '#E2E8F0',
                        border: '1.5px solid #E2E8F0',
                        borderRight: 'none',
                        borderRadius: '5px 0 0 5px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        color: '#475569'
                      }}>
                        +94
                      </span>
                      <input
                        type="tel"
                        id="guardianContact"
                        name="guardianContact"
                        value={formData.guardianContact}
                        onChange={handleGuardianContactChange}
                        placeholder="771234567"
                        maxLength="9"
                        style={{ borderRadius: '0 5px 5px 0' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-btn" 
                    onClick={handleReset}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading 
                      ? (editingExam ? 'Updating...' : 'Saving...') 
                      : (editingExam ? 'Update Exam' : 'Register Exam')
                    }
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. Modern Dropdown Filter Toolbar */}
          <div className="exam-filter-toolbar">
            <div className="filter-toolbar-header">
              <div className="filter-toolbar-title-wrap">
                <div className="filter-icon-circle">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                </div>
                <div>
                  <h3 className="filter-toolbar-title">Filter Registrations</h3>
                  <p className="filter-toolbar-subtitle">Filter registered exam candidates by grade, subject, teacher, exam type, or schedule date</p>
                </div>
              </div>

              <div className="filter-toolbar-stats">
                <span className="filter-results-badge">
                  Showing <strong>{filteredExams.length}</strong> of <strong>{examRecords.length}</strong> registrations
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="filter-reset-btn"
                    onClick={handleResetFilters}
                    title="Reset all filters"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            <div className="filter-controls-row">
              {/* 1. Grade Dropdown Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="exam-grade-filter">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                  Grade / Class
                </label>
                <ThemeSelect
                  id="exam-grade-filter"
                  className={`toolbar-filter-select ${selectedGradeFilter !== 'all' ? 'active-filter' : ''}`}
                  value={selectedGradeFilter}
                  onChange={(e) => setSelectedGradeFilter(e.target.value)}
                >
                  <option value="all">All Grades ({uniqueGradeOptions.length || 'Any'})</option>
                  {uniqueGradeOptions.map((grd) => (
                    <option key={grd} value={grd}>{grd}</option>
                  ))}
                  {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Grade 13', 'Ordinary Level (O/L)', 'Advanced Level (A/L)']
                    .filter((std) => !uniqueGradeOptions.includes(std))
                    .map((std) => (
                      <option key={std} value={std}>{std}</option>
                    ))}
                </ThemeSelect>
              </div>

              {/* 2. Subject Dropdown Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="exam-subject-filter">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                  Subject
                </label>
                <ThemeSelect
                  id="exam-subject-filter"
                  className={`toolbar-filter-select ${selectedSubjectFilter !== 'all' ? 'active-filter' : ''}`}
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                >
                  <option value="all">All Subjects ({uniqueSubjectOptions.length})</option>
                  {uniqueSubjectOptions.map((subj) => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 3. Teacher Dropdown Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="exam-teacher-filter">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  Teacher
                </label>
                <ThemeSelect
                  id="exam-teacher-filter"
                  className={`toolbar-filter-select ${selectedTeacherFilter !== 'all' ? 'active-filter' : ''}`}
                  value={selectedTeacherFilter}
                  onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                >
                  <option value="all">All Teachers ({uniqueTeacherOptions.length})</option>
                  {uniqueTeacherOptions.map((tch) => (
                    <option key={tch} value={tch}>{tch}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 4. Exam Name Dropdown Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="exam-name-filter">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  Exam / Test Name
                </label>
                <ThemeSelect
                  id="exam-name-filter"
                  className={`toolbar-filter-select ${selectedExamNameFilter !== 'all' ? 'active-filter' : ''}`}
                  value={selectedExamNameFilter}
                  onChange={(e) => setSelectedExamNameFilter(e.target.value)}
                >
                  <option value="all">All Exam Types ({uniqueExamNameOptions.length || 'Any'})</option>
                  {uniqueExamNameOptions.map((exName) => (
                    <option key={exName} value={exName}>{exName}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 5. Exam Date Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="exam-date-filter">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  Exam Date
                </label>
                <div className="filter-date-wrapper">
                  <input
                    type="date"
                    id="exam-date-filter"
                    className={`toolbar-filter-date-input ${selectedDateFilter ? 'active-filter' : ''}`}
                    value={selectedDateFilter}
                    onChange={(e) => setSelectedDateFilter(e.target.value)}
                  />
                  {selectedDateFilter && (
                    <button
                      type="button"
                      className="date-clear-btn"
                      onClick={() => setSelectedDateFilter('')}
                      title="Clear date filter"
                      aria-label="Clear date filter"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Exam Records Table Card */}
          <div className="exam-records-card">
            <div className="exam-records-card-header">
              <div className="records-header-left">
                <h2 className="records-title">Exam Registrations</h2>
                <span className="records-count-badge">
                  {filteredExams.length}
                </span>
              </div>
              <div className="records-header-right">
                <span className="records-showing-text">
                  Showing <strong>{filteredExams.length}</strong> of <strong>{examRecords.length}</strong> registrations
                </span>
              </div>
            </div>

            {loading ? (
              <div className="exam-table-container">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Grade / Class</th>
                      <th>Subject</th>
                      <th>Exam Name</th>
                      <th>Exam Date</th>
                      <th>Exam Time</th>
                      <th>Hall / Location</th>
                      <th>Teacher</th>
                      <th>Guardian Contact</th>
                      <th style={{ textAlign: 'right', paddingRight: '1.25rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(6)].map((_, i) => (
                      <tr key={i} className="exam-skeleton-row">
                        <td><div className="exam-skeleton-box" style={{ width: '85px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '130px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '70px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '90px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '120px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '85px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '110px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '95px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '100px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '100px' }}></div></td>
                        <td><div className="exam-skeleton-box" style={{ width: '110px', marginLeft: 'auto' }}></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : examRecords.length === 0 ? (
              <div className="exam-empty-state">
                <div className="exam-empty-icon-circle">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </div>
                <h3>No exam registrations yet</h3>
                <p>Click "+ Register Exam" to create and schedule your first exam entry.</p>
                <button
                  type="button"
                  className="btn-add-exam-pill"
                  onClick={() => {
                    setShowForm(true);
                    setEditingExam(null);
                  }}
                >
                  + Register Exam
                </button>
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="exam-empty-state">
                <div className="exam-empty-icon-circle">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </div>
                <h3>No exam registrations match your filters</h3>
                <p>
                  {hasActiveFilters
                    ? 'No registered candidates match the selected criteria. Try adjusting your filter parameters or click below to reset.'
                    : `We couldn't find any registrations matching "${searchTerm}". Try different keywords.`}
                </p>
                <button 
                  type="button"
                  className="btn-clear-exam-search"
                  onClick={handleResetFilters}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="exam-table-container">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Grade / Class</th>
                      <th>Subject</th>
                      <th>Exam Name</th>
                      <th>Exam Date</th>
                      <th>Exam Time</th>
                      <th>Hall / Location</th>
                      <th>Teacher</th>
                      <th>Guardian Contact</th>
                      <th style={{ textAlign: 'right', paddingRight: '1.25rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExams.map((exam) => {
                      const studentId = exam.studentIdNumber || exam.studentId?.studentId || '-';
                      const studentName = exam.studentName || exam.studentId?.name || (exam.firstName ? `${exam.firstName} ${exam.lastName || ''}`.trim() : '-');
                      const grade = exam.grade || '-';
                      const subject = exam.subject || (exam.exams && exam.exams.map(e => e.subjectName).join(', ')) || exam.exam || '-';
                      const examName = exam.examName || exam.exam || '-';
                      const examDate = exam.examDate ? formatDate(exam.examDate) : '-';
                      const examTime = exam.examTime || '-';
                      const examHall = exam.examHall || '-';
                      const teacher = exam.teacherName || '-';
                      const contact = exam.guardianContact || exam.guardianTelephone || exam.mobile || exam.studentId?.guardianTelephone || '-';

                      return (
                        <tr key={exam._id}>
                          {/* Student ID: monospace tint badge */}
                          <td>
                            <span className="exam-student-id-badge">
                              {studentId}
                            </span>
                          </td>

                          {/* Student Name: bold */}
                          <td className="exam-student-name">
                            {studentName}
                          </td>

                          {/* Grade / Class: muted small text */}
                          <td className="exam-grade-text">
                            {grade}
                          </td>

                          {/* Subject: small tint chip */}
                          <td>
                            <span className="exam-subject-chip">
                              {subject}
                            </span>
                          </td>

                          {/* Exam Name: bold primary-colored text */}
                          <td className="exam-name-primary">
                            {examName}
                          </td>

                          {/* Exam Date: plain, no wrapping */}
                          <td className="exam-date-cell">
                            {examDate}
                          </td>

                          {/* Exam Time: plain, no wrapping */}
                          <td className="exam-time-cell">
                            {examTime}
                          </td>

                          {/* Hall / Location: with location icon */}
                          <td className="exam-location-cell">
                            {examHall !== '-' ? (
                              <span className="exam-location-text">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                  <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                                <span>{examHall}</span>
                              </span>
                            ) : (
                              <span>-</span>
                            )}
                          </td>

                          {/* Teacher: plain text */}
                          <td className="exam-teacher-text">
                            {teacher}
                          </td>

                          {/* Guardian Contact: primary-colored, semibold, no wrapping */}
                          <td className="exam-contact-cell">
                            {contact}
                          </td>

                          {/* Actions: Edit & Delete, compact, same row */}
                          <td style={{ textAlign: 'right', paddingRight: '1.25rem' }}>
                            <div className="exam-actions-group">
                              <button
                                type="button"
                                className="btn-exam-action-edit"
                                onClick={() => handleEdit(exam)}
                                title={`Edit ${examName} for ${studentName}`}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-exam-action-delete"
                                onClick={() => handleDelete(exam._id)}
                                title={`Delete ${examName} registration`}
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamPage;
