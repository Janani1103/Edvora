import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { getImageUrl, getImageUrlWithFallback } from '../../utils/imageUtils';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { useNotification } from '../../context/NotificationContext';
import './SubjectsPage.css';

const SubjectsPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [subjects, setSubjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    conductedBy: '',
    grade: '',
    monthlyFee: '',
    image: '',
    description: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState('all');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('all');

  const [students, setStudents] = useState([]);
  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchSubjects();
    fetchEmployees();
    fetchStudents();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      if (data.success) {
        setSubjects(data.data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching subjects:', err);
      setLoading(false);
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
        // Filter only teachers
        const teachers = data.data.filter(emp => emp.role.toLowerCase() === 'teacher');
        setEmployees(teachers);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      const data = await response.json();
      if (data.success) {
        setStudents(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching students for enrollment counts:', err);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const url = editingSubject
        ? `${API_CONFIG.API_URL}/subjects/${editingSubject._id}`
        : `${API_CONFIG.API_URL}/subjects`;
      
      const method = editingSubject ? 'PUT' : 'POST';
      
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('conductedBy', formData.conductedBy);
      formDataToSend.append('grade', formData.grade);
      formDataToSend.append('monthlyFee', formData.monthlyFee);
      formDataToSend.append('price', formData.monthlyFee);
      formDataToSend.append('description', formData.description);
      
      // If no file is selected, use the image URL
      if (imageFile) {
        formDataToSend.append('image', imageFile);
      } else if (formData.image) {
        formDataToSend.append('image', formData.image);
      }
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formDataToSend
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchSubjects();
        showSuccess(editingSubject ? 'Subject Updated' : 'Subject Created', editingSubject ? 'Subject details updated successfully.' : 'New subject added successfully.');
        setFormData({ name: '', conductedBy: '', grade: '', monthlyFee: '', image: '', description: '' });
        setImageFile(null);
        setShowForm(false);
        setEditingSubject(null);
      } else {
        setError(data.message || 'Failed to save subject');
        showError('Save Failed', data.message || 'Failed to save subject');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (subject) => {
    setEditingSubject(subject);
    const fee = (subject.monthlyFee !== undefined && subject.monthlyFee !== null && subject.monthlyFee !== '')
      ? subject.monthlyFee
      : (subject.price !== undefined && subject.price !== null ? subject.price : '');

    setFormData({
      name: subject.name || '',
      conductedBy: subject.conductedBy?._id || subject.conductedBy || '',
      grade: subject.grade || '',
      monthlyFee: fee === 0 ? '0' : (fee || ''),
      image: (subject.image && subject.image.includes('/uploads/')) ? '' : subject.image || '',
      description: subject.description || ''
    });
    setImageFile(null);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Subject?',
      message: 'Are you sure you want to delete this subject? This action cannot be undone.',
      confirmText: 'Delete Subject',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchSubjects();
        showSuccess('Subject Deleted', 'Subject removed successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete subject');
      }
    } catch (err) {
      console.error('Error deleting subject:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingSubject(null);
    setFormData({ name: '', conductedBy: '', grade: '', monthlyFee: '', image: '', description: '' });
    setImageFile(null);
    setError('');
  };

  // Unique subjects for filter dropdown
  const uniqueSubjectOptions = useMemo(() => {
    const set = new Set();
    subjects.forEach((s) => {
      if (s.name && s.name.trim()) set.add(s.name.trim());
    });
    return Array.from(set).sort();
  }, [subjects]);

  // Unique grades for filter dropdown
  const uniqueGradeOptions = useMemo(() => {
    const set = new Set();
    subjects.forEach((s) => {
      if (s.grade && s.grade.trim()) set.add(s.grade.trim());
    });
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10);
      const numB = parseInt(b.replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
  }, [subjects]);

  // Unique teachers for filter dropdown
  const uniqueTeacherOptions = useMemo(() => {
    const map = new Map();
    employees.forEach((emp) => {
      if (emp._id && emp.name) map.set(String(emp._id), emp.name);
    });
    subjects.forEach((s) => {
      const id = s.conductedBy?._id || s.conductedBy;
      const name = s.conductedBy?.name;
      if (id && name) map.set(String(id), name);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [employees, subjects]);

  const filteredSubjects = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return subjects.filter((subject) => {
      // 1. Text search match
      const teacherName = subject.conductedBy?.name || '';
      const grade = subject.grade || '';
      if (term) {
        const matchesSearch = [subject.name, teacherName, subject.description, grade]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
        if (!matchesSearch) return false;
      }

      // 2. Subject filter
      if (selectedSubjectFilter !== 'all') {
        if (!subject.name || subject.name.trim().toLowerCase() !== selectedSubjectFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 3. Grade filter
      if (selectedGradeFilter !== 'all') {
        if (!subject.grade || subject.grade.trim().toLowerCase() !== selectedGradeFilter.trim().toLowerCase()) {
          return false;
        }
      }

      // 4. Teacher filter
      if (selectedTeacherFilter !== 'all') {
        const teacherId = subject.conductedBy?._id || subject.conductedBy;
        const teacherNameStr = subject.conductedBy?.name;
        if (
          String(teacherId) !== String(selectedTeacherFilter) &&
          teacherNameStr?.toLowerCase() !== selectedTeacherFilter.toLowerCase()
        ) {
          return false;
        }
      }

      return true;
    });
  }, [subjects, searchTerm, selectedSubjectFilter, selectedGradeFilter, selectedTeacherFilter]);

  const hasActiveFilters = searchTerm !== '' || selectedSubjectFilter !== 'all' || selectedGradeFilter !== 'all' || selectedTeacherFilter !== 'all';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSubjectFilter('all');
    setSelectedGradeFilter('all');
    setSelectedTeacherFilter('all');
  };

  // Map enrolled student count per subject (by ID or by name)
  const enrollmentCountsBySubject = useMemo(() => {
    const counts = {};
    students.forEach((student) => {
      // 1. Check enrolledSubjects array
      if (Array.isArray(student.enrolledSubjects) && student.enrolledSubjects.length > 0) {
        student.enrolledSubjects.forEach((es) => {
          const id = es.subjectId?._id || es.subjectId;
          const name = es.subjectName || es.subject;
          if (id) counts[String(id)] = (counts[String(id)] || 0) + 1;
          if (name) counts[String(name).toLowerCase()] = (counts[String(name).toLowerCase()] || 0) + 1;
        });
      } else if (student.subject) {
        // Fallback to single subject string
        counts[String(student.subject).toLowerCase()] = (counts[String(student.subject).toLowerCase()] || 0) + 1;
      }
    });
    return counts;
  }, [students]);

  const getSubjectEnrollmentCount = (subject) => {
    if (!subject) return 0;
    const byId = subject._id ? enrollmentCountsBySubject[String(subject._id)] : 0;
    const byName = subject.name ? enrollmentCountsBySubject[String(subject.name).toLowerCase()] : 0;
    return Math.max(byId || 0, byName || 0);
  };

  // Summary Metrics calculations
  const totalSubjectsCount = subjects.length;
  const uniqueLecturersCount = useMemo(() => {
    const teacherSet = new Set();
    subjects.forEach((s) => {
      const name = s.conductedBy?.name;
      if (name) teacherSet.add(name);
    });
    return teacherSet.size;
  }, [subjects]);

  const totalEnrollmentsCount = useMemo(() => {
    return subjects.reduce((sum, s) => sum + getSubjectEnrollmentCount(s), 0);
  }, [subjects, enrollmentCountsBySubject]);

  const getInitials = (name) => {
    if (!name) return 'LC';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const inferCategory = (subject) => {
    const desc = subject.description?.trim();
    if (!desc) return 'General';
    // If description is short (1-2 words), use it as category
    const words = desc.split(/\s+/);
    if (words.length <= 2 && desc.length <= 20) {
      return desc;
    }
    // Keyword heuristics
    const lower = `${subject.name} ${desc}`.toLowerCase();
    if (lower.includes('english') || lower.includes('sinhala') || lower.includes('tamil') || lower.includes('language') || lower.includes('french') || lower.includes('german')) return 'Language';
    if (lower.includes('math') || lower.includes('calculus') || lower.includes('algebra')) return 'Mathematics';
    if (lower.includes('science') || lower.includes('physics') || lower.includes('chemistry') || lower.includes('biology')) return 'Science';
    if (lower.includes('ict') || lower.includes('computer') || lower.includes('programming') || lower.includes('tech')) return 'Technology';
    if (lower.includes('commerce') || lower.includes('accounting') || lower.includes('business') || lower.includes('economics')) return 'Commerce';
    if (lower.includes('environment') || lower.includes('geography')) return 'Environment';
    if (lower.includes('art') || lower.includes('music') || lower.includes('drama') || lower.includes('dance')) return 'Aesthetic';
    return words[0] || 'General';
  };

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredSubjects.length) {
      showWarning('No Subjects', 'No subjects available to generate a report.');
      return;
    }

    const headers = [
      'Subject Name',
      'Grade / Level',
      'Monthly Fee (LKR)',
      'Conducted By / Teacher',
      'Curriculum Description'
    ];

    const rows = filteredSubjects.map((subject) => [
      subject.name || '',
      subject.grade || 'General',
      (subject.monthlyFee !== undefined && subject.monthlyFee !== null && subject.monthlyFee !== '')
        ? `LKR ${Number(subject.monthlyFee).toLocaleString()}`
        : (subject.price !== undefined && subject.price !== null && subject.price !== '')
          ? `LKR ${Number(subject.price).toLocaleString()}`
          : 'LKR 0',
      subject.conductedBy?.name || 'Unassigned',
      subject.description || 'No description provided'
    ]);

    const uniqueTeachers = new Set(filteredSubjects.map(s => s.conductedBy?.name).filter(Boolean)).size;

    const reportConfig = {
      title: 'Curriculum & Academic Subject Directory Report',
      subtitle: 'Educo Institute of Higher Education • Official Academic Program Curriculum Catalog',
      filename: `subjects-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : []),
        ...(selectedSubjectFilter !== 'all' ? [{ label: 'Subject Filter', value: selectedSubjectFilter }] : []),
        ...(selectedGradeFilter !== 'all' ? [{ label: 'Grade Filter', value: selectedGradeFilter }] : []),
        ...(selectedTeacherFilter !== 'all' ? [{ label: 'Teacher Filter', value: uniqueTeacherOptions.find(t => t.id === selectedTeacherFilter)?.name || selectedTeacherFilter }] : []),
      ],
      summaryCards: [
        { label: 'Total Subjects Offered', value: filteredSubjects.length },
        { label: 'Assigned Instructors', value: uniqueTeachers, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Subjects Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Subjects PDF report downloaded successfully');
    }
  };

  return (
    <div className="subjects-page">
      <Sidebar />
      <div className="subjects-main-content">
        <Topbar userName="Educo Admin" />
        
        <div className="subjects-content">
          {/* ==========================================================================
              1. PAGE HEADER: Breadcrumb, Title, Subtitle & Action Buttons
              ========================================================================== */}
          <div className="subjects-page-header">
            <div className="subjects-header-left">
              <h1 className="subjects-page-title">Subjects</h1>
              <p className="subjects-page-subtitle">
                Manage curriculum catalogs, assigned teachers, and student course allotments.
              </p>
            </div>
            
            <div className="subjects-header-right">
              <div className="subjects-search-wrapper">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="subjects-search-input"
                  placeholder="Search by subject name, grade, teacher..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  aria-label="Search by subject name or grade"
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                    aria-label="Clear search query"
                  >
                    ×
                  </button>
                )}
              </div>

              <ReportDropdown
                onDownloadPdf={() => handleGenerateReport('pdf')}
                onDownloadExcel={() => handleGenerateReport('excel')}
                disabled={filteredSubjects.length === 0}
                className="report-btn-outlined"
              />

              <button 
                type="button"
                className="add-subject-btn-gradient" 
                onClick={() => {
                  if (showForm) {
                    handleCancel();
                  } else {
                    setEditingSubject(null);
                    setFormData({ name: '', conductedBy: '', grade: '', monthlyFee: '', image: '', description: '' });
                    setImageFile(null);
                    setShowForm(true);
                  }
                }}
              >
                <span className="btn-icon">{showForm ? '✕' : '+'}</span>
                <span>{showForm ? 'Cancel' : 'Add New Subject'}</span>
              </button>
            </div>
          </div>

          {/* ==========================================================================
              2. SUMMARY CARDS ROW: Total Subjects, Lecturers, Total Enrollments
              ========================================================================== */}
          <div className="subjects-summary-cards">
            {/* Card 1: Total Subjects */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge sky">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  <line x1="9" y1="7" x2="15" y2="7" />
                  <line x1="9" y1="11" x2="13" y2="11" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Total Subjects</span>
                <span className="summary-metric-value">{totalSubjectsCount}</span>
              </div>
            </div>

            {/* Card 2: Lecturers (Unique count) */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge green">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Teachers</span>
                <span className="summary-metric-value">{uniqueLecturersCount}</span>
              </div>
            </div>

            {/* Card 3: Total Enrollments */}
            <div className="summary-metric-card">
              <div className="summary-icon-badge lavender">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <div className="summary-metric-info">
                <span className="summary-metric-label">Total Enrollments</span>
                <span className="summary-metric-value">{totalEnrollmentsCount}</span>
              </div>
            </div>
          </div>

          {/* Subject Add/Edit Form */}
          {showForm && (
            <div className="subject-form-container">
              <div className="form-card-header">
                <h2>{editingSubject ? `Edit Subject — ${editingSubject.name}` : 'Add New Subject'}</h2>
                <p>Provide subject curriculum details, assigned teacher, and optional banner image.</p>
              </div>
              <form onSubmit={handleSubmit} className="subject-form">
                {error && <div className="error-message">{error}</div>}
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Subject Name <span className="required">*</span></label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Advanced Level Physics"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="conductedBy">Conducted By (Teacher) <span className="required">*</span></label>
                    <select
                      id="conductedBy"
                      name="conductedBy"
                      value={formData.conductedBy}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="" disabled>Select a teacher</option>
                      {employees.map((teacher) => (
                        <option key={teacher._id} value={teacher._id}>
                          {teacher.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Grade and Monthly Fee Row */}
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="grade">Grade / Academic Level <span className="required">*</span></label>
                    <input
                      type="text"
                      id="grade"
                      name="grade"
                      list="subject-grade-options"
                      value={formData.grade}
                      onChange={handleInputChange}
                      placeholder="e.g. Grade 10, Grade 11, A/L"
                      required
                    />
                    <datalist id="subject-grade-options">
                      <option value="Grade 1" />
                      <option value="Grade 2" />
                      <option value="Grade 3" />
                      <option value="Grade 4" />
                      <option value="Grade 5" />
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
                      <option value="General / All Grades" />
                    </datalist>
                  </div>

                  <div className="form-group">
                    <label htmlFor="monthlyFee">Monthly Fee (LKR) <span className="required">*</span></label>
                    <div className="input-with-prefix">
                      <span className="input-prefix">LKR</span>
                      <input
                        type="number"
                        id="monthlyFee"
                        name="monthlyFee"
                        value={formData.monthlyFee}
                        onChange={handleInputChange}
                        placeholder="e.g. 2500"
                        min="0"
                        step="50"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="image">Cover Image (Optional)</label>
                    <input
                      type="file"
                      id="image"
                      name="image"
                      accept="image/*"
                      onChange={(e) => {
                        setImageFile(e.target.files[0]);
                        setError('');
                      }}
                    />
                    {!imageFile && formData.image && (
                      <p className="image-url-info">Or enter image URL:</p>
                    )}
                    {!imageFile && formData.image && (
                      <input
                        type="url"
                        name="imageUrl"
                        value={formData.image}
                        onChange={handleInputChange}
                        placeholder="Enter image URL"
                      />
                    )}
                    {imageFile && (
                      <p className="file-selected">Selected: {imageFile.name}</p>
                    )}
                    {(imageFile || formData.image || editingSubject?.image) && (
                      <div className="form-image-preview-wrapper">
                        <span className="preview-label">Image Preview:</span>
                        <div className="form-image-preview">
                          <img
                            src={
                              imageFile
                                ? URL.createObjectURL(imageFile)
                                : getImageUrlWithFallback(formData.image || editingSubject?.image)
                            }
                            alt="Subject preview"
                            className="preview-img"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="description">Curriculum / Category Description <span className="required">*</span></label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Brief description or category (e.g. Science, Mathematics, Language)"
                      required
                      rows="4"
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="cancel-btn" onClick={handleCancel}>
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? 'Saving...' : editingSubject ? 'Update Subject' : 'Add Subject'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==========================================================================
              3. MODERN FILTER TOOLBAR: Subject, Grade, Teacher & Quick Reset
              ========================================================================== */}
          <div className="subjects-filter-toolbar">
            <div className="filter-toolbar-header">
              <div className="filter-toolbar-title-wrap">
                <div className="filter-icon-circle">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                </div>
                <div>
                  <h3 className="filter-toolbar-title">Filter Catalogs</h3>
                  <p className="filter-toolbar-subtitle">Filter curriculum offerings by subject, academic grade, or assigned teacher</p>
                </div>
              </div>

              <div className="filter-toolbar-stats">
                <span className="filter-results-badge">
                  Showing <strong>{filteredSubjects.length}</strong> of <strong>{subjects.length}</strong> subjects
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
              {/* 1. Subject Name Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="subject-filter-select">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                  Subject Name
                </label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="subject-filter-select"
                    className={`toolbar-filter-select ${selectedSubjectFilter !== 'all' ? 'active-filter' : ''}`}
                    value={selectedSubjectFilter}
                    onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                  >
                    <option value="all">All Subjects ({subjects.length})</option>
                    {uniqueSubjectOptions.map((subjName) => (
                      <option key={subjName} value={subjName}>
                        {subjName}
                      </option>
                    ))}
                  </ThemeSelect>
                </div>
              </div>

              {/* 2. Grade Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="grade-filter-select">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                  Academic Grade
                </label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="grade-filter-select"
                    className={`toolbar-filter-select ${selectedGradeFilter !== 'all' ? 'active-filter' : ''}`}
                    value={selectedGradeFilter}
                    onChange={(e) => setSelectedGradeFilter(e.target.value)}
                  >
                    <option value="all">All Grades</option>
                    {uniqueGradeOptions.map((grd) => (
                      <option key={grd} value={grd}>
                        {grd}
                      </option>
                    ))}
                    {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Grade 13', 'Ordinary Level (O/L)', 'Advanced Level (A/L)']
                      .filter((std) => !uniqueGradeOptions.includes(std))
                      .map((std) => (
                        <option key={std} value={std}>
                          {std}
                        </option>
                      ))}
                  </ThemeSelect>
                </div>
              </div>

              {/* 3. Teacher Filter */}
              <div className="filter-control-item">
                <label className="filter-control-label" htmlFor="teacher-filter-select">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  Conducted By (Teacher)
                </label>
                <div className="filter-select-wrapper">
                  <ThemeSelect
                    id="teacher-filter-select"
                    className={`toolbar-filter-select ${selectedTeacherFilter !== 'all' ? 'active-filter' : ''}`}
                    value={selectedTeacherFilter}
                    onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                  >
                    <option value="all">All Teachers ({uniqueTeacherOptions.length})</option>
                    {uniqueTeacherOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </ThemeSelect>
                </div>
              </div>
            </div>
          </div>

          {/* Loading Skeletons */}
          {loading ? (
            <div className="subjects-grid">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="subject-card-skeleton">
                  <div className="skeleton-image shimmer" />
                  <div className="skeleton-body">
                    <div className="skeleton-title shimmer" />
                    <div className="skeleton-lecturer shimmer" />
                    <div className="skeleton-divider" />
                    <div className="skeleton-enrolled shimmer" />
                    <div className="skeleton-actions shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : subjects.length === 0 ? (
            <div className="subject-empty-state">
              <div className="empty-state-icon">📚</div>
              <h3>No subjects added yet</h3>
              <p>Click "+ Add New Subject" above to create your first curriculum subject.</p>
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="subject-empty-state">
              <div className="empty-state-icon">🔍</div>
              <h3>No subjects match your filters</h3>
              <p>Try selecting different filter options or reset all filters.</p>
              <button
                type="button"
                className="empty-state-reset-btn"
                onClick={handleResetFilters}
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="subjects-grid">
              {filteredSubjects.map((subject) => {
                const categoryPill = inferCategory(subject);
                const lecturerObj = (typeof subject.conductedBy === 'object' && subject.conductedBy !== null)
                  ? subject.conductedBy
                  : (employees || []).find(e => (e._id && subject.conductedBy && e._id.toString() === subject.conductedBy.toString()) || (e.id && subject.conductedBy && e.id.toString() === subject.conductedBy.toString()));
                const lecturerName = lecturerObj?.name || 'Unassigned';
                const lecturerPhoto = lecturerObj?.profileImage || '';
                const enrolledCount = getSubjectEnrollmentCount(subject);
                const coverUrl = subject.image ? getImageUrlWithFallback(subject.image) : '';

                return (
                  <div key={subject._id} className="modern-subject-card">
                    {/* Top Cover Image with Gradient Overlay & Category Pill */}
                    <div className="subject-card-cover-wrapper">
                      {coverUrl ? (
                        <img 
                          src={coverUrl} 
                          alt={`${subject.name} cover`} 
                          className="subject-card-cover" 
                          loading="lazy"
                          onError={(e) => {
                            // Image fallback: hide broken image and display fallback banner
                            e.currentTarget.style.display = 'none';
                            const fallback = e.currentTarget.parentElement.querySelector('.subject-cover-fallback');
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}

                      {/* Image fallback if no image or broken */}
                      <div 
                        className="subject-cover-fallback" 
                        style={{ display: coverUrl ? 'none' : 'flex' }}
                        aria-hidden="true"
                      >
                        <span className="fallback-icon">📖</span>
                        <span className="fallback-name">{subject.name}</span>
                      </div>

                      {/* Bottom subtle dark gradient overlay */}
                      <div className="cover-gradient-overlay" />

                      {/* Top-left small white category pill */}
                      <span className="cover-category-pill" title={subject.description}>
                        {categoryPill}
                      </span>

                      {/* Top-right Grade badge */}
                      {subject.grade && (
                        <span className="cover-grade-pill" title={`Target Grade: ${subject.grade}`}>
                          {subject.grade}
                        </span>
                      )}
                    </div>
                    
                    {/* Card Content */}
                    <div className="subject-card-content">
                      <h3 className="subject-card-title" title={subject.name}>
                        {subject.name}
                      </h3>

                      {/* Lecturer Row */}
                      <div className="subject-lecturer-row">
                        {lecturerPhoto ? (
                          <img
                            src={getImageUrl(lecturerPhoto)}
                            alt={lecturerName}
                            className="lecturer-avatar lecturer-avatar-img"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              const fallback = e.currentTarget.parentElement?.querySelector('.lecturer-avatar-fallback');
                              if (fallback) fallback.classList.remove('avatar-hidden');
                            }}
                          />
                        ) : null}
                        <div
                          className={`lecturer-avatar lecturer-avatar-fallback ${lecturerPhoto ? 'avatar-hidden' : ''}`}
                          title={lecturerName}
                          style={lecturerPhoto ? { display: 'none' } : {}}
                        >
                          {getInitials(lecturerName)}
                        </div>
                        <div className="lecturer-meta">
                          <span className="lecturer-label">Conducted by</span>
                          <span className="lecturer-name" title={lecturerName}>{lecturerName}</span>
                        </div>
                      </div>

                      {/* Fee & Grade Chips Row */}
                      <div className="subject-meta-chips-row">
                        <span className="subject-fee-chip">
                          <span className="fee-icon">💰</span>
                          <span className="fee-val">
                            {(subject.monthlyFee !== undefined && subject.monthlyFee !== null && subject.monthlyFee !== '')
                              ? `LKR ${Number(subject.monthlyFee).toLocaleString()}`
                              : (subject.price !== undefined && subject.price !== null && subject.price !== '')
                                ? `LKR ${Number(subject.price).toLocaleString()}`
                                : 'LKR 0'}
                          </span>
                          <span className="fee-period">/mo</span>
                        </span>
                        {subject.grade && (
                          <span className="subject-grade-chip">
                            <span className="grade-icon">🎓</span>
                            <span>{subject.grade}</span>
                          </span>
                        )}
                      </div>

                      {/* Dashed divider */}
                      <div className="subject-card-dashed-divider" />

                      {/* Enrolled Students Row */}
                      <div className="subject-enrolled-row">
                        <span className="enrolled-label">Enrolled students</span>
                        <span className="enrolled-badge">
                          {enrolledCount} {enrolledCount === 1 ? 'student' : 'students'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons Footer: Equal width with icons */}
                    <div className="subject-card-actions">
                      <button 
                        type="button"
                        className="subject-action-btn edit"
                        onClick={() => handleEdit(subject)}
                        title={`Edit ${subject.name}`}
                        aria-label={`Edit ${subject.name}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        <span>Edit</span>
                      </button>
                      <button 
                        type="button"
                        className="subject-action-btn delete"
                        onClick={() => handleDelete(subject._id)}
                        title={`Delete ${subject.name}`}
                        aria-label={`Delete ${subject.name}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <line x1="10" y1="11" x2="10" y2="17" />
                          <line x1="14" y1="11" x2="14" y2="17" />
                        </svg>
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Dashed Add New Subject Card (Hidden while filters or search are active) */}
              {!hasActiveFilters && (
                <button
                  type="button"
                  className="subject-add-dashed-card"
                  onClick={() => {
                    setEditingSubject(null);
                    setFormData({ name: '', conductedBy: '', grade: '', monthlyFee: '', image: '', description: '' });
                    setImageFile(null);
                    setShowForm(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-label="Add New Subject"
                >
                  <div className="add-dashed-icon-circle">
                    <span className="add-dashed-plus">+</span>
                  </div>
                  <span className="add-dashed-title">Add New Subject</span>
                  <span className="add-dashed-sub">Create curriculum offering & assign teacher</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectsPage;
