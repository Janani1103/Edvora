import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { X, CheckCircle, XCircle } from 'lucide-react';
import './MarksPage.css';

// Auto calculate academic grade from marks:
// >= 75: A, >= 65: B, >= 55: C, >= 35: S, < 35: F
export const calculateGrade = (marksVal) => {
  if (marksVal === '' || marksVal === null || marksVal === undefined) return '';
  const num = parseFloat(marksVal);
  if (isNaN(num)) return '';
  if (num > 100 || num < 0) return '';
  if (num >= 75) return 'A';
  if (num >= 65) return 'B';
  if (num >= 55) return 'C';
  if (num >= 35) return 'S';
  return 'F';
};

// Helper: Format submitted date to "28 Sept 2026"
export const formatSubmittedDate = (dateString) => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString);
    const day = d.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return String(dateString);
  }
};

// Helper: Strip leading option prefixes like "A.", "B)" for clean display
export const cleanOptionText = (optText) => {
  if (typeof optText !== 'string') return String(optText || '');
  const prefixRegex = /^[A-Za-z][\.\)]\s*/;
  return optText.replace(prefixRegex, '').trim();
};

// Helper: Match option by letter ('A') or text (case-insensitive)
export const checkOptionMatch = (optRaw, idx, targetAnswer) => {
  if (targetAnswer === undefined || targetAnswer === null || targetAnswer === '') return false;
  const targetStr = String(targetAnswer).trim();
  const letter = String.fromCharCode(65 + idx).toUpperCase();
  const optClean = cleanOptionText(optRaw);

  if (targetStr.toUpperCase() === letter) return true;
  if (targetStr.toUpperCase().startsWith(`${letter}.`) || targetStr.toUpperCase().startsWith(`${letter})`)) return true;
  if (targetStr.toLowerCase() === optClean.toLowerCase()) return true;
  if (targetStr.toLowerCase() === String(optRaw).trim().toLowerCase()) return true;

  return false;
};

// Data mapping function: Converts raw submission response into unified shape
export const mapSubmissionData = (raw) => {
  if (!raw) return null;

  const examPaper = raw.examPaperId && typeof raw.examPaperId === 'object' ? raw.examPaperId : null;
  const paperQuestions = Array.isArray(examPaper?.questions) ? examPaper.questions : [];

  const studentId = raw.studentId || 'N/A';
  const studentName = raw.studentName || raw.studentId || 'Student';
  const subject = raw.subject || examPaper?.subject || raw.paperTitle || 'Subject';
  const grade = raw.grade || examPaper?.grade || 'Grade';
  const term = raw.examType || examPaper?.examType || raw.term || 'Term Test';
  const submittedAt = raw.submittedAt || raw.createdAt || new Date().toISOString();

  const rawAnswers = Array.isArray(raw.answers) ? raw.answers : [];
  const sourceQuestions = rawAnswers.length > 0
    ? rawAnswers
    : paperQuestions.map(pq => ({
        questionNumber: pq.number,
        questionText: pq.questionText,
        questionType: pq.type,
        totalMarks: pq.marks,
        studentAnswer: '',
        correctAnswer: pq.answer,
        earnedMarks: null
      }));

  const answers = sourceQuestions.map((a, idx) => {
    const no = a.questionNumber !== undefined ? a.questionNumber : (a.number !== undefined ? a.number : idx + 1);
    const paperQ = paperQuestions.find(pq => pq.number === no || pq.questionNumber === no) || paperQuestions[idx];

    const type = a.questionType || a.type || paperQ?.type || 'Short Answer';
    const text = a.questionText || paperQ?.questionText || `Question ${no}`;
    const marks = Number(a.totalMarks !== undefined ? a.totalMarks : (paperQ?.marks !== undefined ? paperQ.marks : 1));

    // awarded = null means "not graded yet". options is only for MCQ.
    let awarded = null;
    const isAutoGradable = type === 'MCQ' || type === 'True/False' || type === 'Fill in the Blank';
    if (isAutoGradable) {
      if (a.earnedMarks !== undefined && a.earnedMarks !== null) {
        awarded = Number(a.earnedMarks);
      } else if (a.isCorrect !== undefined) {
        awarded = a.isCorrect ? marks : 0;
      } else {
        awarded = 0;
      }
    } else {
      if (raw.status === 'Graded' || (a.earnedMarks !== undefined && a.earnedMarks !== null && Number(a.earnedMarks) > 0)) {
        awarded = Number(a.earnedMarks || 0);
      } else if (a.earnedMarks !== undefined && a.earnedMarks !== null && raw.status === 'Graded') {
        awarded = Number(a.earnedMarks);
      } else {
        awarded = null; // Needs review
      }
    }

    const isMCQ = type === 'MCQ';
    let options = undefined;
    if (isMCQ) {
      if (Array.isArray(a.options) && a.options.length > 0) {
        options = a.options;
      } else if (Array.isArray(paperQ?.options) && paperQ.options.length > 0) {
        options = paperQ.options;
      } else {
        options = [];
      }
    }

    const studentAnswer = a.studentAnswer !== undefined && a.studentAnswer !== null ? String(a.studentAnswer).trim() : '';
    const correctAnswer = a.correctAnswer || paperQ?.answer || '';

    return {
      no,
      type,
      text,
      marks,
      awarded,
      options,
      studentAnswer,
      correctAnswer
    };
  });

  // Calculate totals: Use totalMarks and marksObtained from the API when present, otherwise sum the answers
  const totalMarks = (raw.totalMarks !== undefined && raw.totalMarks !== null && Number(raw.totalMarks) > 0)
    ? Number(raw.totalMarks)
    : (examPaper?.totalMarks !== undefined && Number(examPaper?.totalMarks) > 0
        ? Number(examPaper.totalMarks)
        : answers.reduce((sum, a) => sum + (a.marks || 0), 0));

  const marksObtained = (raw.earnedMarks !== undefined && raw.earnedMarks !== null)
    ? Number(raw.earnedMarks)
    : ((raw.marksObtained !== undefined && raw.marksObtained !== null)
        ? Number(raw.marksObtained)
        : answers.reduce((sum, a) => sum + (typeof a.awarded === 'number' ? a.awarded : 0), 0));

  const passMark = (raw.passMark !== undefined && raw.passMark !== null && Number(raw.passMark) > 0)
    ? Number(raw.passMark)
    : (examPaper?.passMark !== undefined && Number(examPaper?.passMark) > 0
        ? Number(examPaper.passMark)
        : Math.ceil(totalMarks * 0.4));

  return {
    studentId,
    studentName,
    subject,
    grade,
    term,
    submittedAt,
    marksObtained,
    totalMarks,
    passMark,
    answers
  };
};

// ── Redesigned "View Paper" Modal Component ──────────────────────────────────
export const ViewPaperModal = ({ submission, onClose }) => {
  const [activeFilter, setActiveFilter] = useState('all');

  const data = useMemo(() => mapSubmissionData(submission), [submission]);

  // Lock page scroll while open & close on Esc key
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!data) return null;

  const isPassed = data.marksObtained >= data.passMark;
  const percentage = data.totalMarks > 0
    ? Math.round((data.marksObtained / data.totalMarks) * 100)
    : 0;

  // Question status helper
  const answersWithStatus = data.answers.map((ans) => {
    let status = 'pending';
    if (ans.awarded === null) {
      status = 'pending';
    } else if (ans.awarded >= ans.marks && ans.marks > 0) {
      status = 'correct';
    } else if (ans.awarded === 0) {
      status = 'incorrect';
    } else {
      status = 'partial';
    }
    return { ...ans, status };
  });

  const allCount = answersWithStatus.length;
  const correctCount = answersWithStatus.filter(a => a.status === 'correct').length;
  const incorrectCount = answersWithStatus.filter(a => a.status === 'incorrect' || a.status === 'partial').length;
  const pendingCount = answersWithStatus.filter(a => a.status === 'pending').length;

  const filteredAnswers = answersWithStatus.filter((ans) => {
    if (activeFilter === 'correct') return ans.status === 'correct';
    if (activeFilter === 'incorrect') return ans.status === 'incorrect' || ans.status === 'partial';
    if (activeFilter === 'pending') return ans.status === 'pending';
    return true; // 'all'
  });

  return (
    <div
      className="paper-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="paper-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="paper-submission-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. HEADER (Gradient Blue, Student Name, Chips, Accessible Close) */}
        <div className="paper-modal-header">
          <div className="paper-modal-header-info">
            <span className="paper-modal-eyebrow">PAPER SUBMISSION</span>
            <h2 id="paper-submission-title" className="paper-modal-title">
              {data.studentName}
            </h2>
            <div className="paper-modal-chips">
              <span className="paper-modal-chip">ID: {data.studentId}</span>
              <span className="paper-modal-chip">{data.subject}</span>
              <span className="paper-modal-chip">{data.grade}</span>
              <span className="paper-modal-chip">{data.term}</span>
            </div>
          </div>
          <button
            type="button"
            className="paper-modal-close-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* 2. SUMMARY & 3. ANSWERS (Middle section scrolls) */}
        <div className="paper-modal-body">
          {/* Summary 4-Tile Grid */}
          <div className="paper-summary-grid">
            <div className="paper-summary-tile">
              <span className="paper-summary-tile-label">Score</span>
              <span className="paper-summary-tile-value">
                {data.marksObtained} / {data.totalMarks}
              </span>
            </div>

            <div className="paper-summary-tile">
              <span className="paper-summary-tile-label">Percentage</span>
              <span className="paper-summary-tile-value">
                {percentage}%
              </span>
              <div className="paper-percentage-track">
                <div
                  className={`paper-percentage-fill ${isPassed ? 'passed' : 'failed'}`}
                  style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                />
              </div>
            </div>

            <div className="paper-summary-tile">
              <span className="paper-summary-tile-label">Pass Mark</span>
              <span className="paper-summary-tile-value">
                {data.passMark}
              </span>
            </div>

            <div className="paper-summary-tile">
              <span className="paper-summary-tile-label">Submitted Date</span>
              <span className="paper-summary-tile-value">
                {formatSubmittedDate(data.submittedAt)}
              </span>
            </div>
          </div>

          {/* Result Banner */}
          <div className={`paper-summary-result-banner ${isPassed ? 'passed' : 'failed'}`}>
            <div className="result-banner-icon">
              {isPassed ? <CheckCircle size={20} /> : <XCircle size={20} />}
            </div>
            <div className="result-banner-text">
              <strong>{isPassed ? 'Passed' : 'Failed'}</strong> — Scored {data.marksObtained} of {data.totalMarks} marks. Pass mark is {data.passMark}.
            </div>
          </div>

          {/* Answers Section */}
          <div className="paper-answers-section">
            <div className="paper-answers-header">
              <h3 className="paper-answers-title">Answers</h3>

              {/* Filter Pills */}
              <div className="paper-filter-pills" role="tablist" aria-label="Filter answers by status">
                <button
                  type="button"
                  className={`paper-filter-pill ${activeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveFilter('all')}
                >
                  All ({allCount})
                </button>
                <button
                  type="button"
                  className={`paper-filter-pill ${activeFilter === 'correct' ? 'active' : ''}`}
                  onClick={() => setActiveFilter('correct')}
                >
                  Correct ({correctCount})
                </button>
                <button
                  type="button"
                  className={`paper-filter-pill ${activeFilter === 'incorrect' ? 'active' : ''}`}
                  onClick={() => setActiveFilter('incorrect')}
                >
                  Incorrect ({incorrectCount})
                </button>
                {pendingCount > 0 && (
                  <button
                    type="button"
                    className={`paper-filter-pill ${activeFilter === 'pending' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('pending')}
                  >
                    Needs review ({pendingCount})
                  </button>
                )}
              </div>
            </div>

            {/* Question Cards List */}
            {filteredAnswers.length === 0 ? (
              <div className="paper-empty-filter">
                No questions in this view.
              </div>
            ) : (
              <div className="paper-question-cards">
                {filteredAnswers.map((ans, idx) => {
                  const isMCQ = ans.type === 'MCQ';
                  const optionsList = ans.options || [];

                  return (
                    <div key={ans.no || idx} className="paper-question-card">
                      {/* Color bar on top: green correct, red incorrect, amber partial, grey pending */}
                      <div className={`paper-card-color-bar ${ans.status}`} />

                      <div className="paper-card-content">
                        {/* Header: Number Badge, Question Text, Type, Status & Marks Chips */}
                        <div className="paper-card-header">
                          <div className="paper-card-q-info">
                            <span className="paper-card-badge">Q{ans.no}</span>
                            <div className="paper-card-text-wrap">
                              <h4 className="paper-card-question-text">{ans.text}</h4>
                              <span className="paper-card-type">{ans.type}</span>
                            </div>
                          </div>

                          <div className="paper-card-meta">
                            <span className={`paper-status-chip ${ans.status}`}>
                              {ans.status === 'correct' && 'Correct'}
                              {ans.status === 'incorrect' && 'Incorrect'}
                              {ans.status === 'partial' && 'Partial'}
                              {ans.status === 'pending' && 'Needs review'}
                            </span>
                            <span className="paper-marks-chip">
                              {ans.awarded !== null ? `${ans.awarded} / ${ans.marks}` : '-'}
                            </span>
                          </div>
                        </div>

                        {/* MCQ: All options in 2-column grid */}
                        {isMCQ ? (
                          <div className="paper-mcq-grid">
                            {(optionsList.length > 0 ? optionsList : ['Option A', 'Option B', 'Option C', 'Option D']).map((opt, optIdx) => {
                              const letter = String.fromCharCode(65 + optIdx);
                              const isStudentChoice = checkOptionMatch(opt, optIdx, ans.studentAnswer);
                              const isCorrectChoice = checkOptionMatch(opt, optIdx, ans.correctAnswer);

                              let optionClass = 'neutral';
                              if (isCorrectChoice) {
                                optionClass = 'correct';
                              } else if (isStudentChoice && !isCorrectChoice) {
                                optionClass = 'incorrect';
                              }

                              return (
                                <div key={optIdx} className={`paper-mcq-option ${optionClass}`}>
                                  <div className="paper-mcq-option-left">
                                    <span className={`paper-mcq-option-letter ${optionClass}`}>
                                      {letter}
                                    </span>
                                    <span className="paper-mcq-option-text">
                                      {cleanOptionText(opt)}
                                    </span>
                                  </div>
                                  <div className="paper-mcq-badges">
                                    {isStudentChoice && isCorrectChoice && (
                                      <span className="paper-mcq-badge green">Student's answer (Correct)</span>
                                    )}
                                    {isStudentChoice && !isCorrectChoice && (
                                      <span className="paper-mcq-badge red">Student's answer</span>
                                    )}
                                    {!isStudentChoice && isCorrectChoice && (
                                      <span className="paper-mcq-badge green">Correct answer</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          /* Short answer / Essay boxes */
                          <div className="paper-text-answers">
                            <div className="paper-answer-box student">
                              <span className="paper-answer-box-label">Student's answer</span>
                              <div className="paper-answer-box-content">
                                {ans.studentAnswer ? (
                                  ans.studentAnswer
                                ) : (
                                  <em className="paper-no-answer">No answer</em>
                                )}
                              </div>
                            </div>
                            {ans.correctAnswer && (
                              <div className="paper-answer-box model">
                                <span className="paper-answer-box-label">Model answer</span>
                                <div className="paper-answer-box-content">
                                  {ans.correctAnswer}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4. FOOTER (Total count on left, Blue Close button on right) */}
        <div className="paper-modal-footer">
          <div className="paper-modal-footer-count">
            {data.answers.length} {data.answers.length === 1 ? 'question' : 'questions'}
          </div>
          <button
            type="button"
            className="paper-modal-footer-close-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const MarksPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [marksRecords, setMarksRecords] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [validatedStudent, setValidatedStudent] = useState(null);
  const [validatingStudent, setValidatingStudent] = useState(false);
  const [studentValidationError, setStudentValidationError] = useState('');
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [allStudents, setAllStudents] = useState([]);
  const [subjectMarks, setSubjectMarks] = useState([]);
  const [editingMarks, setEditingMarks] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedTeacher, setSelectedTeacher] = useState('All');
  const [selectedGrade, setSelectedGrade] = useState('All');
  const [selectedResultGrade, setSelectedResultGrade] = useState('All');
  const [selectedExamType, setSelectedExamType] = useState('All');
  const [teachers, setTeachers] = useState([]);
  const [examType, setExamType] = useState('1st Term Test');
  const [customExamType, setCustomExamType] = useState('');
  const [showCustomExamType, setShowCustomExamType] = useState(false);

  const token = localStorage.getItem('adminToken');

  // ── Paper Submissions state ────────────────────────────────
  const [activeTab, setActiveTab] = useState('marks'); // 'marks' | 'submissions'
  const [paperSubmissions, setPaperSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [submissionSearchTerm, setSubmissionSearchTerm] = useState('');
  const [subFilterSubject, setSubFilterSubject] = useState('All');
  const [subFilterGrade, setSubFilterGrade] = useState('All');
  const [subFilterPaper, setSubFilterPaper] = useState('All');
  const [subFilterResult, setSubFilterResult] = useState('All');
  const [subSortBy, setSubSortBy] = useState('latest'); // 'latest' | 'best' | 'top3' | 'lowest' | 'name'
  const [viewingSubmission, setViewingSubmission] = useState(null);

  useEffect(() => {
    fetchMarks();
    fetchSubjects();
    fetchAllStudents();
    fetchTeachers();
    fetchPaperSubmissions(true);
    const interval = setInterval(() => {
      fetchPaperSubmissions(false);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchTeachers = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/admin/employees`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        const teacherList = data.data
          .filter(emp => !emp.role || emp.role.toLowerCase().includes('teach') || emp.role.toLowerCase().includes('lectur'))
          .map(emp => emp.name);
        setTeachers(teacherList);
      }
    } catch (err) {
      console.error('Error fetching teachers:', err);
    }
  };

  const fetchAllStudents = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setAllStudents(data.data);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  const fetchSubjects = async () => {
    setLoadingSubjects(true);
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      
      if (data.success && data.data && data.data.length > 0) {
        // Use subjects from database with teacher information
        const subjects = data.data.map(sub => ({
          id: sub._id,
          name: sub.name,
          teacherName: sub.conductedBy?.name || ''
        }));
        setAvailableSubjects(subjects);
      } else {
        // If no subjects exist, use test subjects as fallback
        const testSubjects = [
          { id: 'test1', name: 'test1', teacherName: '' },
          { id: 'test2', name: 'test2', teacherName: '' }
        ];
        setAvailableSubjects(testSubjects);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
      const testSubjects = [
        { id: 'test1', name: 'test1', teacherName: '' },
        { id: 'test2', name: 'test2', teacherName: '' }
      ];
      setAvailableSubjects(testSubjects);
    } finally {
      setLoadingSubjects(false);
    }
  };

  const fetchMarks = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/marks`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setMarksRecords(Array.isArray(data.data) ? data.data : []);
      } else {
        console.error('Error fetching marks:', data.message);
      }
    } catch (err) {
      console.error('Error fetching marks:', err);
    }
  };

  const fetchPaperSubmissions = async (showLoading = false) => {
    if (showLoading) {
      setLoadingSubmissions(true);
    }
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/exam-submissions`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setPaperSubmissions(prev => {
          if (prev.length === data.data.length && JSON.stringify(prev) === JSON.stringify(data.data)) {
            return prev;
          }
          return data.data;
        });
      }
    } catch (err) {
      console.error('Error fetching paper submissions:', err);
    } finally {
      if (showLoading) {
        setLoadingSubmissions(false);
      }
    }
  };

  // Dynamic Options for Subject, Teacher, Student Grade
  const subjectOptions = React.useMemo(() => {
    const set = new Set();
    availableSubjects.forEach(s => {
      if (s.name) set.add(s.name.trim());
    });
    marksRecords.forEach(record => {
      record.subjects?.forEach(sub => {
        const name = typeof sub.subjectId === 'object' ? sub.subjectId?.name : (sub.subjectName || '');
        if (name) set.add(name.trim());
      });
    });
    return ['All', ...Array.from(set).sort()];
  }, [availableSubjects, marksRecords]);

  const teacherOptions = React.useMemo(() => {
    const set = new Set();
    teachers.forEach(t => {
      if (t) set.add(t.trim());
    });
    availableSubjects.forEach(s => {
      if (s.teacherName) set.add(s.teacherName.trim());
    });
    marksRecords.forEach(record => {
      record.subjects?.forEach(sub => {
        const teacher = typeof sub.subjectId === 'object' ? sub.subjectId?.conductedBy?.name : '';
        if (teacher) set.add(teacher.trim());
      });
    });
    return ['All', ...Array.from(set).sort()];
  }, [teachers, availableSubjects, marksRecords]);

  const gradeOptions = React.useMemo(() => {
    const set = new Set();
    allStudents.forEach(s => {
      if (s.grade) set.add(s.grade.trim());
    });
    marksRecords.forEach(record => {
      if (record.studentId?.grade) {
        set.add(record.studentId.grade.trim());
      }
    });
    if (set.size === 0) {
      for (let i = 1; i <= 13; i++) {
        set.add(`Grade ${i}`);
      }
    }
    return ['All', ...Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.replace(/\D/g, '')) || 0;
      return numA !== numB ? numA - numB : a.localeCompare(b);
    })];
  }, [allStudents, marksRecords]);

  const examTypeOptions = React.useMemo(() => {
    const set = new Set([
      '1st Term Test',
      '2nd Term Test',
      '3rd Term Test',
      'Mid Term Exam',
      'Final Exam',
      'Monthly Test',
      'Mock Exam'
    ]);
    marksRecords.forEach(record => {
      if (record.examType) set.add(record.examType.trim());
    });
    return ['All', ...Array.from(set).sort()];
  }, [marksRecords]);

  // Get student suggestions based on search input
  const getStudentSuggestions = (searchTerm) => {
    if (!searchTerm || searchTerm.length < 1) {
      return [];
    }

    const searchLower = searchTerm.toLowerCase().trim();
    const suggestions = [];

    allStudents.forEach(student => {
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
    setStudentIdInput(searchTerm);
    
    if (searchTerm.trim()) {
      const suggestions = getStudentSuggestions(searchTerm);
      setStudentSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } else {
      setStudentSuggestions([]);
      setShowSuggestions(false);
    }

    setValidatedStudent(null);
    setStudentValidationError('');
    setSubjectMarks([]);
  };

  const handleStudentSuggestionSelect = async (student) => {
    setStudentIdInput(`${student.name} (ID: ${student.studentId})`);
    setStudentSuggestions([]);
    setShowSuggestions(false);
    
    // Validate the selected student through the backend
    setValidatingStudent(true);
    setStudentValidationError('');
    
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/marks/validate-student/${student.studentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (data.success && data.valid) {
        setValidatedStudent(data.data);
        setSubjectMarks([{
          subjectId: '',
          subjectName: '',
          marks: '',
          grade: ''
        }]);
        setStudentValidationError('');
      } else {
        setStudentValidationError(data.message || 'Invalid Student ID. Student not found.');
        setValidatedStudent(null);
        setSubjectMarks([]);
      }
    } catch (err) {
      setStudentValidationError('Network error. Please try again.');
      setValidatedStudent(null);
      setSubjectMarks([]);
    } finally {
      setValidatingStudent(false);
    }
  };

  const validateStudentId = async () => {
    if (!studentIdInput.trim()) {
      setStudentValidationError('Please enter a Student ID, first name, last name, or full name');
      return;
    }

    // If student is already selected from suggestions, skip validation
    if (validatedStudent) {
      return;
    }

    setValidatingStudent(true);
    setStudentValidationError('');
    setValidatedStudent(null);
    setSubjectMarks([]);

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/marks/validate-student/${studentIdInput.trim()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (data.success && data.valid) {
        setValidatedStudent(data.data);
        // Initialize with one empty subject entry
        setSubjectMarks([{
          subjectId: '',
          subjectName: '',
          marks: '',
          grade: ''
        }]);
        setStudentValidationError('');
      } else {
        setStudentValidationError(data.message || 'Invalid Student ID. Student not found.');
        setValidatedStudent(null);
        setSubjectMarks([]);
      }
    } catch (err) {
      setStudentValidationError('Network error. Please try again.');
      setValidatedStudent(null);
      setSubjectMarks([]);
    } finally {
      setValidatingStudent(false);
    }
  };

  const handleSubjectMarksChange = (index, field, value) => {
    const updatedMarks = [...subjectMarks];
    updatedMarks[index][field] = value;
    
    // If subject is changed, update subjectName as well
    if (field === 'subjectId') {
      const selectedSubject = availableSubjects.find(sub => sub.id === value);
      updatedMarks[index].subjectName = selectedSubject ? selectedSubject.name : '';
    }

    // Auto-calculate grade when marks are entered or modified
    if (field === 'marks') {
      const autoGrade = calculateGrade(value);
      updatedMarks[index].grade = autoGrade;
    }
    
    setSubjectMarks(updatedMarks);
  };

  const handleAddSubject = () => {
    setSubjectMarks([...subjectMarks, {
      subjectId: '',
      subjectName: '',
      marks: '',
      grade: ''
    }]);
  };

  const handleRemoveSubject = (index) => {
    if (subjectMarks.length > 1) {
      const updatedMarks = subjectMarks.filter((_, i) => i !== index);
      setSubjectMarks(updatedMarks);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validate all subjects have subject selected, marks and grade
    const incompleteSubjects = subjectMarks.filter(sub => !sub.subjectId || !sub.marks || !sub.grade);
    if (incompleteSubjects.length > 0) {
      setError('Please select subject, enter marks and grade for all entries');
      setLoading(false);
      return;
    }

    // Validate no duplicate subjects
    const subjectIds = subjectMarks.map(sub => sub.subjectId);
    const duplicateSubjects = subjectIds.filter((id, index) => subjectIds.indexOf(id) !== index);
    if (duplicateSubjects.length > 0) {
      setError('Each subject can only be added once. Please remove duplicate subjects.');
      setLoading(false);
      return;
    }

    // Validate marks range (0-100)
    const invalidMarks = subjectMarks.filter(sub => {
      const marks = parseFloat(sub.marks);
      return isNaN(marks) || marks < 0 || marks > 100;
    });
    if (invalidMarks.length > 0) {
      setError('Marks must be between 0 and 100');
      setLoading(false);
      return;
    }

    try {
      const subjectsData = subjectMarks.map(sub => ({
        subjectId: sub.subjectId,
        marks: parseFloat(sub.marks),
        grade: sub.grade.trim()
      }));

      const url = editingMarks 
        ? `${API_CONFIG.API_URL}/marks/${editingMarks._id}`
        : `${API_CONFIG.API_URL}/marks`;
      
      const method = editingMarks ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: validatedStudent.studentId,
          examType: showCustomExamType ? customExamType.trim() || examType : examType,
          subjects: subjectsData
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchMarks();
        showSuccess(editingMarks ? 'Marks Updated' : 'Marks Recorded', editingMarks ? 'Student marks have been updated successfully.' : 'Student marks have been recorded successfully.');
        resetForm();
        setShowForm(false);
      } else {
        setError(data.message || `Failed to ${editingMarks ? 'update' : 'add'} marks`);
        showError('Save Failed', data.message || `Failed to ${editingMarks ? 'update' : 'add'} marks`);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (marksRecord) => {
    setViewingRecord(null);
    setEditingMarks(marksRecord);
    setStudentIdInput(marksRecord.studentId?.studentId || '');
    setValidatedStudent({
      studentId: marksRecord.studentId?._id,
      name: marksRecord.studentId?.name || 'Unknown Student',
      studentIdField: marksRecord.studentId?.studentId || '',
      subjects: (marksRecord.subjects || []).map(sub => sub.subjectId)
    });

    // Restore exam type
    const recExamType = marksRecord.examType || '1st Term Test';
    const knownTypes = ['1st Term Test', '2nd Term Test', '3rd Term Test', 'Mid Term Exam', 'Final Exam', 'Monthly Test', 'Mock Exam'];
    if (knownTypes.includes(recExamType)) {
      setExamType(recExamType);
      setShowCustomExamType(false);
      setCustomExamType('');
    } else {
      setExamType('Custom...');
      setShowCustomExamType(true);
      setCustomExamType(recExamType);
    }

    // Initialize subject marks from existing record
    const initialMarks = marksRecord.subjects.map(sub => {
      const subjectId = typeof sub.subjectId === 'object' ? sub.subjectId._id : sub.subjectId;
      const subjectName = typeof sub.subjectId === 'object' ? sub.subjectId.name : '';
      // If subject is not in availableSubjects, use the subjectId as fallback
      const foundSubject = availableSubjects.find(s => s.id === subjectId || s.name === subjectName);
      return {
        subjectId: foundSubject ? foundSubject.id : subjectId,
        subjectName: foundSubject ? foundSubject.name : subjectName,
        marks: sub.marks.toString(),
        grade: sub.grade
      };
    });
    setSubjectMarks(initialMarks);
    setShowForm(true);
    setError('');
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Marks?',
      message: 'Are you sure you want to delete this marks record? This action cannot be undone.',
      confirmText: 'Delete Marks',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/marks/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        await fetchMarks();
        showSuccess('Marks Deleted', 'Marks record removed successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete marks');
      }
    } catch (err) {
      console.error('Error deleting marks:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const resetForm = () => {
    setStudentIdInput('');
    setValidatedStudent(null);
    setSubjectMarks([]);
    setEditingMarks(null);
    setStudentValidationError('');
    setError('');
    setExamType('1st Term Test');
    setCustomExamType('');
    setShowCustomExamType(false);
  };

  const handleCancel = () => {
    resetForm();
    setShowForm(false);
  };

  const isAnyFilterActive = 
    selectedSubject !== 'All' || 
    selectedTeacher !== 'All' || 
    selectedGrade !== 'All' || 
    selectedResultGrade !== 'All' || 
    selectedExamType !== 'All' ||
    searchTerm.trim() !== '';

  const handleResetFilters = () => {
    setSelectedSubject('All');
    setSelectedTeacher('All');
    setSelectedGrade('All');
    setSelectedResultGrade('All');
    setSelectedExamType('All');
    setSearchTerm('');
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchMarks(), fetchSubjects(), fetchAllStudents(), fetchTeachers()]);
      handleResetFilters();
      showSuccess('Refreshed', 'Marks records and filters refreshed successfully');
    } catch (err) {
      showError('Refresh Failed', 'Unable to refresh data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredMarks = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return marksRecords.filter((record) => {
      // 0. Search term filter
      if (term) {
        const studentName = record.studentId?.name || '';
        const studentId = record.studentId?.studentId || '';
        const studentGrade = record.studentId?.grade || '';
        const subjects = record.subjects || [];
        const subjectNames = subjects
          .map((sub) => (typeof sub.subjectId === 'object' ? sub.subjectId?.name : (sub.subjectName || '')))
          .join(' ');
        const teacherNames = subjects
          .map((sub) => (typeof sub.subjectId === 'object' ? sub.subjectId?.conductedBy?.name : ''))
          .join(' ');

        const matchesSearch = [studentName, studentId, studentGrade, subjectNames, teacherNames]
          .filter(Boolean)
          .some((val) => val.toLowerCase().includes(term));
        if (!matchesSearch) return false;
      }

      // 1. Subject filter
      if (selectedSubject !== 'All') {
        const targetSub = selectedSubject.toLowerCase();
        const hasMatchingSubject = record.subjects?.some((sub) => {
          const subName = (typeof sub.subjectId === 'object' ? sub.subjectId?.name : sub.subjectName) || '';
          return subName.toLowerCase() === targetSub;
        });
        if (!hasMatchingSubject) return false;
      }

      // 2. Teacher filter
      if (selectedTeacher !== 'All') {
        const targetTeacher = selectedTeacher.toLowerCase();
        const hasMatchingTeacher = record.subjects?.some((sub) => {
          const teacher = (typeof sub.subjectId === 'object' ? sub.subjectId?.conductedBy?.name : '') || '';
          const subId = typeof sub.subjectId === 'object' ? sub.subjectId?._id : sub.subjectId;
          const foundSub = availableSubjects.find(s => s.id === subId);
          const fallbackTeacher = foundSub?.teacherName || '';
          return teacher.toLowerCase() === targetTeacher || fallbackTeacher.toLowerCase() === targetTeacher;
        });
        if (!hasMatchingTeacher) return false;
      }

      // 3. Student Grade filter
      if (selectedGrade !== 'All') {
        const studentGrade = record.studentId?.grade || '';
        if (studentGrade !== selectedGrade) {
          return false;
        }
      }

      // 4. Result Grade filter (A, B, C, S, F)
      if (selectedResultGrade !== 'All') {
        const targetResult = selectedResultGrade.toUpperCase();
        const hasMatchingResult = record.subjects?.some((sub) => {
          if (selectedSubject !== 'All') {
            const subName = (typeof sub.subjectId === 'object' ? sub.subjectId?.name : sub.subjectName) || '';
            if (subName.toLowerCase() === selectedSubject.toLowerCase()) {
              return (sub.grade || '').toUpperCase() === targetResult;
            }
            return false;
          }
          return (sub.grade || '').toUpperCase() === targetResult;
        });
        if (!hasMatchingResult) return false;
      }

      // 5. Exam Type filter
      if (selectedExamType !== 'All') {
        const recExamType = record.examType || '1st Term Test';
        if (recExamType !== selectedExamType) return false;
      }

      return true;
    });
  }, [marksRecords, searchTerm, selectedSubject, selectedTeacher, selectedGrade, selectedResultGrade, selectedExamType, availableSubjects]);

  // Dynamic filter options for Paper Submissions
  const subSubjectOptions = React.useMemo(() => {
    const set = new Set();
    paperSubmissions.forEach((s) => {
      if (s.subject && s.subject.trim()) set.add(s.subject.trim());
    });
    return ['All', ...Array.from(set).sort()];
  }, [paperSubmissions]);

  const subGradeOptions = React.useMemo(() => {
    const set = new Set();
    paperSubmissions.forEach((s) => {
      if (s.grade && s.grade.trim()) set.add(s.grade.trim());
    });
    const sorted = Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10);
      const numB = parseInt(b.replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
    return ['All', ...sorted];
  }, [paperSubmissions]);

  const subPaperOptions = React.useMemo(() => {
    const set = new Set();
    paperSubmissions.forEach((s) => {
      if (s.paperTitle && s.paperTitle.trim()) set.add(s.paperTitle.trim());
    });
    return ['All', ...Array.from(set).sort()];
  }, [paperSubmissions]);

  const isAnySubFilterActive =
    subFilterSubject !== 'All' ||
    subFilterGrade !== 'All' ||
    subFilterPaper !== 'All' ||
    subFilterResult !== 'All' ||
    subSortBy !== 'latest' ||
    (submissionSearchTerm || '').trim() !== '';

  const handleResetSubFilters = () => {
    setSubFilterSubject('All');
    setSubFilterGrade('All');
    setSubFilterPaper('All');
    setSubFilterResult('All');
    setSubSortBy('latest');
    setSubmissionSearchTerm('');
  };

  // Filter and sort paper submissions by search term, subject, grade, paper title, result, sort
  const filteredPaperSubmissions = React.useMemo(() => {
    const term = (submissionSearchTerm || '').trim().toLowerCase();
    let result = paperSubmissions.filter((sub) => {
      const studentId = (sub.studentId || '').toLowerCase();
      const studentName = (sub.studentName || '').toLowerCase();
      const paperTitle = (sub.paperTitle || '').toLowerCase();
      const subject = (sub.subject || '').toLowerCase();
      const grade = (sub.grade || '').toLowerCase();

      // 1. Search term match
      if (
        term &&
        !studentId.includes(term) &&
        !studentName.includes(term) &&
        !paperTitle.includes(term) &&
        !subject.includes(term) &&
        !grade.includes(term)
      ) {
        return false;
      }

      // 2. Subject filter
      if (subFilterSubject !== 'All' && sub.subject !== subFilterSubject) {
        return false;
      }

      // 3. Grade filter
      if (subFilterGrade !== 'All' && sub.grade !== subFilterGrade) {
        return false;
      }

      // 4. Paper Title filter
      if (subFilterPaper !== 'All' && sub.paperTitle !== subFilterPaper) {
        return false;
      }

      // 5. Result filter
      if (subFilterResult === 'Passed' && !sub.passed) {
        return false;
      }
      if (subFilterResult === 'Failed' && sub.passed) {
        return false;
      }
      if (subFilterResult === 'Top' && (Number(sub.percentage) || 0) < 75) {
        return false;
      }

      return true;
    });

    // 6. Sorting / Best Results logic
    if (subSortBy === 'best') {
      result = [...result].sort((a, b) => {
        const percDiff = (Number(b.percentage) || 0) - (Number(a.percentage) || 0);
        if (percDiff !== 0) return percDiff;
        return (Number(b.earnedMarks) || 0) - (Number(a.earnedMarks) || 0);
      });
    } else if (subSortBy === 'top3') {
      result = [...result].sort((a, b) => {
        const percDiff = (Number(b.percentage) || 0) - (Number(a.percentage) || 0);
        if (percDiff !== 0) return percDiff;
        return (Number(b.earnedMarks) || 0) - (Number(a.earnedMarks) || 0);
      }).slice(0, 3);
    } else if (subSortBy === 'lowest') {
      result = [...result].sort((a, b) => {
        const percDiff = (Number(a.percentage) || 0) - (Number(b.percentage) || 0);
        if (percDiff !== 0) return percDiff;
        return (Number(a.earnedMarks) || 0) - (Number(b.earnedMarks) || 0);
      });
    } else if (subSortBy === 'name') {
      result = [...result].sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
    }

    return result;
  }, [paperSubmissions, submissionSearchTerm, subFilterSubject, subFilterGrade, subFilterPaper, subFilterResult, subSortBy]);

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredMarks.length) {
      showWarning('No Marks Records', 'No marks records available to generate a report.');
      return;
    }

    const headers = ['Student ID', 'Student Name', 'Grade', 'Exam Type', 'Subject', 'Marks', 'Result'];

    const rows = filteredMarks.flatMap((record) => {
      const studentName = record.studentId?.name || '';
      const studentId = record.studentId?.studentId || '';
      const studentGrade = record.studentId?.grade || '-';
      const recExamType = record.examType || '1st Term Test';

      if (!record.subjects || record.subjects.length === 0) {
        return [[studentId, studentName, studentGrade, recExamType, 'N/A', '-', '-']];
      }

      let relevantSubjects = record.subjects;
      if (selectedSubject !== 'All') {
        relevantSubjects = relevantSubjects.filter(sub => {
          const subName = typeof sub.subjectId === 'object' ? sub.subjectId?.name : (sub.subjectName || '');
          return subName.toLowerCase() === selectedSubject.toLowerCase();
        });
      }
      if (selectedResultGrade !== 'All') {
        relevantSubjects = relevantSubjects.filter(sub => (sub.grade || '').toUpperCase() === selectedResultGrade.toUpperCase());
      }

      if (relevantSubjects.length === 0) {
        relevantSubjects = record.subjects;
      }

      return relevantSubjects.map((subjectEntry) => {
        const subject =
          typeof subjectEntry.subjectId === 'object' ? subjectEntry.subjectId : null;
        return [
          studentId,
          studentName,
          studentGrade,
          recExamType,
          subject?.name || 'Unknown Subject',
          subjectEntry.marks !== undefined && subjectEntry.marks !== null ? String(subjectEntry.marks) : '0',
          subjectEntry.grade ?? '-'
        ];
      });
    });

    const reportConfig = {
      title: 'Academic Performance & Examination Marks Directory',
      subtitle: 'Educo Institute of Higher Education • Official Academic Grade Sheet',
      filename: `marks-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : []),
        ...(selectedSubject !== 'All' ? [{ label: 'Subject Filter', value: selectedSubject }] : []),
        ...(selectedTeacher !== 'All' ? [{ label: 'Teacher Filter', value: selectedTeacher }] : []),
        ...(selectedGrade !== 'All' ? [{ label: 'Student Grade Filter', value: selectedGrade }] : []),
        ...(selectedResultGrade !== 'All' ? [{ label: 'Result Grade Filter', value: selectedResultGrade }] : []),
        ...(selectedExamType !== 'All' ? [{ label: 'Exam Type Filter', value: selectedExamType }] : [])
      ],
      summaryCards: [
        { label: 'Total Student Profiles', value: filteredMarks.length },
        { label: 'Total Subject Assessments', value: rows.length, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Marks Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Marks PDF report downloaded successfully');
    }
  };

  return (
    <div className="marks-page">
      <Sidebar />
      <div className="marks-main-content">
        <Topbar userName="Educo Admin" />
        
        <div className="marks-content">
          {/* 1. Header with Breadcrumb and Pill Tab Switcher */}
          <div className="marks-header">
            <div className="marks-header-left">
              <div className="marks-title-wrapper">
                <h1 className="marks-title">Marks Management</h1>
                {/* Two-Tab Pill Switcher */}
                <div className="marks-tab-switcher">
                  <button
                    type="button"
                    className={`marks-tab-btn ${activeTab === 'marks' ? 'active' : ''}`}
                    onClick={() => setActiveTab('marks')}
                  >
                    <span>Marks Records</span>
                  </button>
                  <button
                    type="button"
                    className={`marks-tab-btn ${activeTab === 'submissions' ? 'active' : ''}`}
                    onClick={() => { setActiveTab('submissions'); fetchPaperSubmissions(false); }}
                  >
                    <span>Paper Submissions</span>
                    {paperSubmissions.length > 0 && (
                      <span className="marks-tab-count-badge">{paperSubmissions.length}</span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {activeTab === 'marks' && (
              <div className="marks-header-actions">
                <div className="marks-search">
                  <span className="marks-search-icon">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                  </span>
                  <input
                    type="text"
                    placeholder="Search by student or subject"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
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
                  disabled={filteredMarks.length === 0}
                  className="report-btn"
                />

                <button 
                  className="add-marks-btn" 
                  onClick={() => {
                    if (showForm) {
                      handleCancel();
                    } else {
                      setShowForm(true);
                    }
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  {showForm ? 'Cancel' : 'Add Marks'}
                </button>
              </div>
            )}
          </div>

          {/* ── Paper Submissions Tab Content (Modern Redesign) ── */}
          {activeTab === 'submissions' && (
            <div className="submissions-container">
              {/* 1. Hint line under header */}
              <div className="submissions-hint-card">
                <span className="submissions-hint-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                </span>
                <span className="submissions-hint-text">
                  Exam papers submitted by students. Click <span className="submissions-hint-highlight">👁 View Paper</span> to see their answers and marks.
                </span>
              </div>

              {/* 2. Submissions Filter Toolbar Card */}
              <div className="submissions-filter-card">
                <div className="submissions-search-row">
                  <div className="submissions-search-wrapper">
                    <span className="submissions-search-icon">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                      </svg>
                    </span>
                    <input
                      type="text"
                      className="submissions-search-input"
                      placeholder="Search by student ID, name, paper title, or subject..."
                      value={submissionSearchTerm}
                      onChange={(e) => setSubmissionSearchTerm(e.target.value)}
                    />
                    {submissionSearchTerm && (
                      <button
                        type="button"
                        className="submissions-clear-btn"
                        onClick={() => setSubmissionSearchTerm('')}
                        title="Clear search"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="submissions-counter">
                    Showing <strong>{filteredPaperSubmissions.length}</strong> of <strong>{paperSubmissions.length}</strong> submissions
                  </div>
                </div>

                <div className="submissions-filters-row">
                  {/* 1. Subject Filter */}
                  <div className="submissions-filter-item">
                    <label>Subject</label>
                    <ThemeSelect
                      className={subFilterSubject !== 'All' ? 'active-filter' : ''}
                      value={subFilterSubject}
                      onChange={(e) => setSubFilterSubject(e.target.value)}
                    >
                      {subSubjectOptions.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub === 'All' ? 'All Subjects' : sub}
                        </option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* 2. Grade Filter */}
                  <div className="submissions-filter-item">
                    <label>Grade</label>
                    <ThemeSelect
                      className={subFilterGrade !== 'All' ? 'active-filter' : ''}
                      value={subFilterGrade}
                      onChange={(e) => setSubFilterGrade(e.target.value)}
                    >
                      {subGradeOptions.map((g) => (
                        <option key={g} value={g}>
                          {g === 'All' ? 'All Grades' : g}
                        </option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* 3. Paper Title Filter */}
                  <div className="submissions-filter-item">
                    <label>Paper Title</label>
                    <ThemeSelect
                      className={subFilterPaper !== 'All' ? 'active-filter' : ''}
                      value={subFilterPaper}
                      onChange={(e) => setSubFilterPaper(e.target.value)}
                    >
                      {subPaperOptions.map((p) => (
                        <option key={p} value={p}>
                          {p === 'All' ? 'All Papers' : p}
                        </option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* 4. Result Filter */}
                  <div className="submissions-filter-item">
                    <label>Result</label>
                    <ThemeSelect
                      className={subFilterResult !== 'All' ? 'active-filter' : ''}
                      value={subFilterResult}
                      onChange={(e) => setSubFilterResult(e.target.value)}
                    >
                      <option value="All">All Results</option>
                      <option value="Top">🏆 Top Scores (75%+)</option>
                      <option value="Passed">Passed (✅)</option>
                      <option value="Failed">Failed (❌)</option>
                    </ThemeSelect>
                  </div>

                  {/* 5. Sort / Rank Filter (Best Results Option) */}
                  <div className="submissions-filter-item">
                    <label>Sort / Rank</label>
                    <ThemeSelect
                      className={subSortBy !== 'latest' ? 'active-filter' : ''}
                      value={subSortBy}
                      onChange={(e) => setSubSortBy(e.target.value)}
                    >
                      <option value="latest">Latest Submitted</option>
                      <option value="best">🏆 Best Result (Highest %)</option>
                      <option value="top3">🥇 Top 3 Performers Only</option>
                      <option value="lowest">📉 Lowest Result First</option>
                      <option value="name">Student Name (A–Z)</option>
                    </ThemeSelect>
                  </div>

                  <div className="submissions-filter-actions">
                    {/* Quick Best Results Toggle Button */}
                    <button
                      type="button"
                      className={`btn-best-results-toggle ${subSortBy === 'best' ? 'active' : ''}`}
                      onClick={() => setSubSortBy((prev) => (prev === 'best' ? 'latest' : 'best'))}
                      title="Toggle Best Results First (Highest Marks)"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                        <path d="M4 22h16" />
                        <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34c3.27-.79 5-3.5 5-7.66V2H6v7c0 4.16 1.73 6.87 5 7.66z" />
                      </svg>
                      <span>{subSortBy === 'best' ? 'Best Results Active' : 'Best Results'}</span>
                    </button>

                    {isAnySubFilterActive && (
                      <button
                        type="button"
                        className="submissions-reset-btn"
                        onClick={handleResetSubFilters}
                        title="Clear all active filters"
                      >
                        ✕ Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Submissions Table Card */}
              <div className="submissions-table-card">
                <div className="submissions-table-wrapper">
                  {loadingSubmissions ? (
                    <table className="submissions-modern-table">
                      <thead>
                        <tr>
                          <th>Student ID</th>
                          <th>Student Name</th>
                          <th>Paper Title</th>
                          <th>Subject</th>
                          <th>Grade</th>
                          <th>Marks</th>
                          <th>%</th>
                          <th>Result</th>
                          <th>Submitted</th>
                          <th style={{ textAlign: 'right', paddingRight: '1.25rem' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...Array(5)].map((_, i) => (
                          <tr key={i} className="skeleton-row">
                            <td><div className="skeleton-box" style={{ width: '85px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '130px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '160px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '100px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '60px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '50px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '50px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '75px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '90px' }}></div></td>
                            <td><div className="skeleton-box" style={{ width: '100px', marginLeft: 'auto' }}></div></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : paperSubmissions.length === 0 ? (
                    <div className="marks-empty-state">
                      <div className="empty-state-icon">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                          <polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                      </div>
                      <p><strong>No submissions yet</strong></p>
                      <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
                        Students will appear here automatically when they complete and submit an examination paper.
                      </p>
                    </div>
                  ) : filteredPaperSubmissions.length === 0 ? (
                    <div className="marks-empty-state">
                      <div className="empty-state-icon">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <circle cx="11" cy="11" r="8"></circle>
                          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                      </div>
                      <p><strong>No submissions match your filters</strong></p>
                      <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
                        No examination paper submissions match the selected filters or search keyword.
                      </p>
                      {isAnySubFilterActive && (
                        <button
                          type="button"
                          className="btn-reset-search-pill"
                          onClick={handleResetSubFilters}
                        >
                          Clear All Filters
                        </button>
                      )}
                    </div>
                  ) : (
                    <table className="submissions-modern-table">
                      <thead>
                        <tr>
                          <th>Student ID</th>
                          <th>Student Name</th>
                          <th>Paper Title</th>
                          <th>Subject</th>
                          <th>Grade</th>
                          <th>Marks</th>
                          <th>%</th>
                          <th>Result</th>
                          <th>Submitted</th>
                          <th style={{ textAlign: 'right', paddingRight: '1.25rem' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPaperSubmissions.map((sub, idx) => (
                          <tr key={sub._id}>
                            {/* Student ID: Monospace tint badge */}
                            <td>
                              <span className="student-id-monospace-badge">
                                {sub.studentId}
                              </span>
                            </td>

                            {/* Student Name: Bold + Rank Badge if Best Results active */}
                            <td className="td-student-name">
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                {(subSortBy === 'best' || subSortBy === 'top3') && idx === 0 && (
                                  <span className="rank-trophy-badge gold" title="1st Place (Highest Score)">🥇 1st</span>
                                )}
                                {(subSortBy === 'best' || subSortBy === 'top3') && idx === 1 && (
                                  <span className="rank-trophy-badge silver" title="2nd Place">🥈 2nd</span>
                                )}
                                {(subSortBy === 'best' || subSortBy === 'top3') && idx === 2 && (
                                  <span className="rank-trophy-badge bronze" title="3rd Place">🥉 3rd</span>
                                )}
                                <span>{sub.studentName || '—'}</span>
                              </div>
                            </td>

                            {/* Paper Title: Plain text */}
                            <td className="td-paper-title" title={sub.paperTitle}>
                              {sub.paperTitle || '—'}
                            </td>

                            {/* Subject: Plain text */}
                            <td className="td-subject">
                              {sub.subject || '—'}
                            </td>

                            {/* Grade: Small muted text */}
                            <td className="td-grade-muted">
                              {sub.grade || '—'}
                            </td>

                            {/* Marks: Bold fraction */}
                            <td className="td-marks-bold">
                              {sub.earnedMarks}/{sub.totalMarks}
                            </td>

                            {/* %: Bold, primary color */}
                            <td className="td-percentage-primary">
                              {sub.percentage}%
                            </td>

                            {/* Result: Colored pill with icon */}
                            <td>
                              <span className={`result-status-pill ${sub.passed ? 'passed' : 'failed'}`}>
                                {sub.passed ? '✅ Passed' : '❌ Failed'}
                              </span>
                            </td>

                            {/* Submitted: Muted date text, no wrap */}
                            <td className="td-submitted-date">
                              {new Date(sub.submittedAt).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </td>

                            {/* Action: Sky-blue gradient button */}
                            <td style={{ textAlign: 'right', paddingRight: '1.25rem' }}>
                              <button
                                type="button"
                                className="btn-view-paper-gradient"
                                onClick={() => setViewingSubmission(sub)}
                                title={`View exam paper answers for ${sub.studentName || sub.studentId}`}
                              >
                                <span>👁</span>
                                <span>View Paper</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Marks Records Tab Content ── */}
          {activeTab === 'marks' && (
          <>

          {showForm && (
            <div className="marks-form-container">
              <h2>{editingMarks ? 'Edit Marks' : 'Add Marks'}</h2>
              <form onSubmit={handleSubmit} className="marks-form">
                {error && <div className="error-message">{error}</div>}
                
                <div className="form-group">
                  <label htmlFor="studentId">Student ID or Name <span className="required">*</span></label>
                  <div className="student-id-input-group">
                    <div className="student-search-container" style={{ position: 'relative', width: '100%' }}>
                      <input
                        type="text"
                        id="studentId"
                        value={studentIdInput}
                        onChange={handleStudentSearchChange}
                        onFocus={() => {
                          if (studentIdInput && !editingMarks) {
                            const suggestions = getStudentSuggestions(studentIdInput);
                            setStudentSuggestions(suggestions);
                            setShowSuggestions(suggestions.length > 0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowSuggestions(false), 200);
                        }}
                        placeholder="Type Student ID, first name, last name, or full name..."
                        disabled={!!editingMarks}
                        required
                        autoComplete="off"
                        style={{ width: '100%' }}
                      />
                      {showSuggestions && studentSuggestions.length > 0 && !editingMarks && (
                        <div className="student-suggestions-dropdown" style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          backgroundColor: 'white',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          zIndex: 1000,
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                          marginTop: '2px'
                        }}>
                          {studentSuggestions.map((student, index) => (
                            <div
                              key={student._id || index}
                              onClick={() => handleStudentSuggestionSelect(student)}
                              style={{
                                padding: '10px',
                                cursor: 'pointer',
                                borderBottom: index < studentSuggestions.length - 1 ? '1px solid #eee' : 'none'
                              }}
                              onMouseEnter={(e) => e.target.style.backgroundColor = '#f5f5f5'}
                              onMouseLeave={(e) => e.target.style.backgroundColor = 'white'}
                            >
                              <div style={{ fontWeight: 'bold' }}>{student.name}</div>
                              <div style={{ fontSize: '0.9em', color: '#666' }}>ID: {student.studentId}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {!editingMarks && (
                      <button
                        type="button"
                        className="validate-btn"
                        onClick={validateStudentId}
                        disabled={validatingStudent || !studentIdInput.trim()}
                      >
                        {validatingStudent ? 'Validating...' : 'Validate'}
                      </button>
                    )}
                  </div>
                  {studentValidationError && (
                    <div className="validation-error">{studentValidationError}</div>
                  )}
                  {validatedStudent && (
                    <div className="validation-success">
                      ✓ Valid Student: {validatedStudent.name} ({validatedStudent.studentIdField})
                    </div>
                  )}
                </div>

                {validatedStudent && (
                  <div className="form-group">
                    <label htmlFor="examType">Exam Type <span className="required">*</span></label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        id="examType"
                        value={examType}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExamType(val);
                          setShowCustomExamType(val === 'Custom...');
                          if (val !== 'Custom...') setCustomExamType('');
                        }}
                        style={{ flex: '1', minWidth: '180px' }}
                        required
                      >
                        <option value="1st Term Test">1st Term Test</option>
                        <option value="2nd Term Test">2nd Term Test</option>
                        <option value="3rd Term Test">3rd Term Test</option>
                        <option value="Mid Term Exam">Mid Term Exam</option>
                        <option value="Final Exam">Final Exam</option>
                        <option value="Monthly Test">Monthly Test</option>
                        <option value="Mock Exam">Mock Exam</option>
                        <option value="Custom...">Custom...</option>
                      </select>
                      {showCustomExamType && (
                        <input
                          type="text"
                          value={customExamType}
                          onChange={(e) => setCustomExamType(e.target.value)}
                          placeholder="Enter exam name..."
                          style={{ flex: '1', minWidth: '160px' }}
                          required
                        />
                      )}
                    </div>
                  </div>
                )}

                {validatedStudent && (
                  <div className="subjects-marks-section">
                    <div className="subjects-marks-header">
                      <h3>Add Subject Marks</h3>
                      <button
                        type="button"
                        className="add-subject-btn"
                        onClick={handleAddSubject}
                      >
                        + Add Subject
                      </button>
                    </div>
                    <div className="subjects-marks-list">
                      {subjectMarks.map((subject, index) => (
                        <div key={index} className="subject-marks-item">
                          <div className="subject-select-group">
                            <label>Subject <span className="required">*</span></label>
                            <select
                              value={subject.subjectId}
                              onChange={(e) => handleSubjectMarksChange(index, 'subjectId', e.target.value)}
                              required
                            >
                              <option value="" disabled>Select Subject</option>
                              {availableSubjects.map(sub => (
                                <option key={sub.id} value={sub.id}>
                                  {sub.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="marks-inputs">
                            <div className="marks-input-group">
                              <label>Marks (0-100) <span className="required">*</span></label>
                              <input
                                type="number"
                                value={subject.marks}
                                onChange={(e) => handleSubjectMarksChange(index, 'marks', e.target.value)}
                                min="0"
                                max="100"
                                step="0.01"
                                placeholder="0-100"
                                required
                              />
                            </div>
                            <div className="marks-input-group">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label>Grade <span className="required">*</span></label>
                                {subject.grade && (
                                  <span
                                    style={{
                                      fontSize: '0.68rem',
                                      fontWeight: '700',
                                      padding: '1px 8px',
                                      borderRadius: '10px',
                                      backgroundColor:
                                        subject.grade === 'A' ? '#dcfce7' :
                                        subject.grade === 'B' ? '#e0f2fe' :
                                        subject.grade === 'C' ? '#fef9c3' :
                                        subject.grade === 'S' ? '#ede9fe' : '#fee2e2',
                                      color:
                                        subject.grade === 'A' ? '#15803d' :
                                        subject.grade === 'B' ? '#0369a1' :
                                        subject.grade === 'C' ? '#a16207' :
                                        subject.grade === 'S' ? '#6d28d9' : '#b91c1c'
                                    }}
                                  >
                                    Auto: {subject.grade}
                                  </span>
                                )}
                              </div>
                              <input
                                type="text"
                                value={subject.grade}
                                onChange={(e) => handleSubjectMarksChange(index, 'grade', e.target.value.toUpperCase())}
                                placeholder="Auto (A, B, C, S, F)"
                                required
                                maxLength="5"
                              />
                            </div>
                          </div>
                          {subjectMarks.length > 1 && (
                            <button
                              type="button"
                              className="remove-subject-btn"
                              onClick={() => handleRemoveSubject(index)}
                              title="Remove this subject"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {validatedStudent && (
                  <div className="form-actions">
                    <button 
                      type="button" 
                      className="cancel-btn" 
                      onClick={handleCancel}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="submit-btn" disabled={loading}>
                      {loading 
                        ? (editingMarks ? 'Updating...' : 'Saving...') 
                        : (editingMarks ? 'Update Marks' : 'Save Marks')
                      }
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* 2. Filter Bar Card */}
          <div className="marks-filter-toolbar">
            <div className="marks-filter-dropdowns">
              {/* 1. Subject Filter */}
              <div className="marks-filter-item">
                <label>Subject</label>
                <ThemeSelect
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  {subjectOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === 'All' ? 'All Subjects' : sub}
                    </option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 2. Teacher Filter */}
              <div className="marks-filter-item">
                <label>Teacher</label>
                <ThemeSelect
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                >
                  {teacherOptions.map((teacher) => (
                    <option key={teacher} value={teacher}>
                      {teacher === 'All' ? 'All Teachers' : teacher}
                    </option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 3. Student Grade Filter */}
              <div className="marks-filter-item">
                <label>Grade</label>
                <ThemeSelect
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                >
                  {gradeOptions.map((g) => (
                    <option key={g} value={g}>
                      {g === 'All' ? 'All Grades' : g}
                    </option>
                  ))}
                </ThemeSelect>
              </div>

              {/* 4. Result Grade Filter */}
              <div className="marks-filter-item">
                <label>Result</label>
                <ThemeSelect
                  value={selectedResultGrade}
                  onChange={(e) => setSelectedResultGrade(e.target.value)}
                >
                  <option value="All">All Results (A–F)</option>
                  <option value="A">Grade A (75–100)</option>
                  <option value="B">Grade B (65–74)</option>
                  <option value="C">Grade C (55–64)</option>
                  <option value="S">Grade S (35–54)</option>
                  <option value="F">Grade F (0–34)</option>
                </ThemeSelect>
              </div>

              {/* 5. Exam Type Filter */}
              <div className="marks-filter-item">
                <label>Exam Type</label>
                <ThemeSelect
                  value={selectedExamType}
                  onChange={(e) => setSelectedExamType(e.target.value)}
                >
                  {examTypeOptions.map((et) => (
                    <option key={et} value={et}>
                      {et === 'All' ? 'All Exam Types' : et}
                    </option>
                  ))}
                </ThemeSelect>
              </div>

              {isAnyFilterActive && (
                <button
                  type="button"
                  className="marks-reset-filters-btn"
                  onClick={handleResetFilters}
                  title="Clear all active filters"
                >
                  ✕ Clear Filters
                </button>
              )}
            </div>

            <div className="marks-filter-meta">
              <span className="marks-count-badge">
                Showing <strong>{filteredMarks.length}</strong> of <strong>{marksRecords.length}</strong> records
              </span>
              <button
                type="button"
                className={`marks-refresh-btn ${loading ? 'spinning' : ''}`}
                onClick={handleRefresh}
                title="Refresh latest marks and reset filters"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <polyline points="1 20 1 14 7 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
                Refresh
              </button>
            </div>
          </div>

          {/* 3. Table Card with Sticky Header */}
          <div className="marks-table-card">
            <div className="marks-table-wrapper">
              {loading ? (
                <table className="marks-modern-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Exam Type</th>
                      <th>Subjects & Marks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(5)].map((_, i) => (
                      <tr key={i} className="skeleton-row">
                        <td><div className="skeleton-box" style={{ width: '85px' }}></div></td>
                        <td><div className="skeleton-box" style={{ width: '140px' }}></div></td>
                        <td><div className="skeleton-box" style={{ width: '90px' }}></div></td>
                        <td><div className="skeleton-box" style={{ width: '220px' }}></div></td>
                        <td><div className="skeleton-box" style={{ width: '130px' }}></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : marksRecords.length === 0 ? (
                <div className="marks-empty-state">
                  <div className="empty-state-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                    </svg>
                  </div>
                  <p>No marks records added yet. Click "+ Add Marks" to record student examination results.</p>
                </div>
              ) : filteredMarks.length === 0 ? (
                <div className="marks-empty-state">
                  <div className="empty-state-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                  </div>
                  <p>No marks records match your search or filter criteria.</p>
                </div>
              ) : (
                <table className="marks-modern-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Exam Type</th>
                      <th>Subjects & Marks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarks.map((record) => (
                      <tr key={record._id}>
                        {/* Student ID: Monospace Tint Badge */}
                        <td>
                          <span className="student-id-monospace-badge">
                            {record.studentId?.studentId || '-'}
                          </span>
                        </td>

                        {/* Student Name & Grade */}
                        <td>
                          <div className="marks-student-name-block">
                            <span className="marks-student-name">
                              {record.studentId?.name || 'Unknown Student'}
                            </span>
                            {record.studentId?.grade && (
                              <span className="marks-student-grade">
                                {record.studentId.grade}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Exam Type Chip */}
                        <td>
                          <span className="marks-exam-type-badge">
                            {record.examType || '1st Term Test'}
                          </span>
                        </td>

                        {/* Subjects & Marks */}
                        <td>
                          <div className="subjects-summary-cell">
                            <div className="subjects-summary-text">
                              <span className="subjects-count-label">
                                {record.subjects?.length
                                  ? `${record.subjects.length} subject${record.subjects.length === 1 ? '' : 's'}`
                                  : 'No subjects recorded'}
                              </span>
                              {record.subjects && record.subjects.length > 0 && (
                                <div className="subjects-tags-row">
                                  {record.subjects.slice(0, 3).map((sub, sIdx) => {
                                    const subName = typeof sub.subjectId === 'object' ? sub.subjectId?.name : (sub.subjectName || '');
                                    const gradeVal = (sub.grade || '').toUpperCase();
                                    const gradeColorClass =
                                      gradeVal === 'A' || gradeVal === 'B'
                                        ? 'grade-green'
                                        : gradeVal === 'C' || gradeVal === 'D'
                                        ? 'grade-amber'
                                        : 'grade-red';

                                    return (
                                      <span key={sIdx} className="marks-subject-tag">
                                        <span>{subName || 'Subject'}</span>
                                        <span className={`grade-badge-pill ${gradeColorClass}`}>
                                          {sub.grade || '-'}
                                        </span>
                                      </span>
                                    );
                                  })}
                                  {record.subjects.length > 3 && (
                                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                                      +{record.subjects.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Actions (View, Edit, Delete on same row) */}
                        <td>
                          <div className="marks-actions-group">
                            <button
                              type="button"
                              className="marks-action-btn view-btn"
                              onClick={() => setViewingRecord(record)}
                              disabled={!record.subjects || record.subjects.length === 0}
                              title="View all subjects and details"
                            >
                              View
                            </button>
                            <button 
                              type="button"
                              className="marks-action-btn edit-btn"
                              onClick={() => handleEdit(record)}
                              title="Edit marks record"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              className="marks-action-btn delete-btn"
                              onClick={() => handleDelete(record._id)}
                              title="Delete marks record"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          </>
          )}
        </div>
      </div>

      {viewingRecord && (
        <div className="marks-modal-overlay" onClick={() => setViewingRecord(null)}>
          <div className="marks-modal" onClick={(e) => e.stopPropagation()}>
            <div className="marks-modal-header">
              <div>
                <h2>Subject Results</h2>
                <p>
                  {viewingRecord.studentId?.name || 'Unknown Student'} •{' '}
                  {viewingRecord.studentId?.studentId || '--'}
                </p>
                <span style={{
                  display: 'inline-block',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  padding: '2px 10px',
                  borderRadius: '20px',
                  background: '#E0F4FE',
                  color: '#0369A1',
                  border: '1px solid #BAE6FD',
                  marginTop: '4px'
                }}>
                  {viewingRecord.examType || '1st Term Test'}
                </span>
              </div>
              <button
                type="button"
                className="marks-modal-close-btn"
                onClick={() => setViewingRecord(null)}
                aria-label="Close modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="marks-modal-body">
              {viewingRecord.subjects && viewingRecord.subjects.length > 0 ? (
                <div className="marks-modal-list">
                  {viewingRecord.subjects.map((sub, index) => {
                    const subject = typeof sub.subjectId === 'object' ? sub.subjectId : null;
                    return (
                      <div key={index} className="marks-modal-item">
                        <div className="marks-modal-item-top">
                          <span className="marks-modal-subject">
                            {subject?.name || 'Unknown Subject'}
                          </span>
                          <span className="marks-modal-grade">{sub.grade}</span>
                        </div>
                        <div className="marks-modal-meta">
                          <span className="marks-modal-label">Marks</span>
                          <span className="marks-modal-value">{sub.marks}</span>
                          {subject?.conductedBy?.name && (
                            <span className="marks-modal-teacher">
                              Teacher: {subject.conductedBy.name}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="marks-modal-empty">
                  No subjects or marks recorded for this student.
                </div>
              )}
            </div>
            <div className="marks-modal-footer">
              <button
                type="button"
                className="marks-modal-footer-close-btn"
                onClick={() => setViewingRecord(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Paper Submission View Modal (Redesigned) ── */}
      {viewingSubmission && (
        <ViewPaperModal
          submission={viewingSubmission}
          onClose={() => setViewingSubmission(null)}
        />
      )}
    </div>
  );
};

export default MarksPage;
