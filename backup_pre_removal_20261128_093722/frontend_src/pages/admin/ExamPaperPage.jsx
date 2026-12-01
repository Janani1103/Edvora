import React, { useState, useEffect, useRef, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import ThemeSelect from '../../components/common/ThemeSelect';
import { getImageUrl } from '../../utils/imageUtils';
import { buildPrintableExamPaperHTML, openPrintableExamPaper } from '../../utils/printableExamPaperGenerator';
import './ExamPaperPage.css';

// ─── SVG Line Icons (No emojis) ─────────────────────────────────
const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const BuildingIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
    <line x1="9" y1="22" x2="9" y2="22.01" />
    <line x1="15" y1="22" x2="15" y2="22.01" />
    <line x1="9" y1="6" x2="9" y2="6.01" />
    <line x1="15" y1="6" x2="15" y2="6.01" />
    <line x1="9" y1="10" x2="9" y2="10.01" />
    <line x1="15" y1="10" x2="15" y2="10.01" />
    <line x1="9" y1="14" x2="9" y2="14.01" />
    <line x1="15" y1="14" x2="15" y2="14.01" />
    <line x1="9" y1="18" x2="9" y2="18.01" />
    <line x1="15" y1="18" x2="15" y2="18.01" />
  </svg>
);

const BookIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

const GradCapIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const QuestionIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const TrophyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34c3.27-.79 5-3.5 5-7.66V2H6v7c0 4.16 1.73 6.87 5 7.66z" />
  </svg>
);

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const PrinterIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

const PencilIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

const HourglassIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 22h14" />
    <path d="M5 2h14" />
    <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
    <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
  </svg>
);

const AwardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);

const TargetIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const CheckCircleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const formatQuestionType = (type) => {
  if (!type) return 'Question';
  switch (type) {
    case 'MCQ': return 'Multiple choice';
    case 'Short Answer': return 'Short answer';
    case 'True/False': return 'True / False';
    case 'Fill in the Blank': return 'Fill in the blank';
    case 'Essay': return 'Essay';
    default: return type;
  }
};

const getTeacherInitials = (name) => {
  if (!name) return 'KP';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// ─── Constants ──────────────────────────────────────────────────
const QUESTION_TYPES = ['Short Answer', 'Essay', 'MCQ', 'True/False', 'Fill in the Blank'];
const EXAM_TYPES = ['1st Term Test', '2nd Term Test', '3rd Term Test', 'Mid Term Exam', 'Final Exam', 'Monthly Test', 'Mock Exam'];
const STATUS_OPTS = ['Draft', 'Published', 'Finished', 'Archived'];
const FORM_STATUS_OPTS = ['Published', 'Draft', 'Archived'];
const STUDENT_TYPE_OPTS = [
  { value: 'Online', label: 'Online Students Only' },
  { value: 'Physical', label: 'Physical Students Only' },
  { value: 'Both', label: 'Both Online & Physical' }
];
const GRADE_OPTIONS = [
  '', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5',
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10',
  'Grade 11 (O/L)', 'Grade 12 (A/L)', 'Grade 13 (A/L)',
  'Foundation', 'Diploma', 'Degree', 'Other'
];

// ─── Sample Mock Data (Educo Admin Spec) ─────────────────────────
// TODO: Replace mock papers with actual API responses when backend is populated
export const MOCK_EXAM_PAPERS = [
  {
    _id: 'mock-1',
    title: 'Mathemat',
    examType: '1st Term Test',
    targetStudentType: 'Online',
    subject: 'Mathematics',
    grade: 'Grade 9',
    date: null,
    startTime: '11:30',
    endTime: '11:40',
    duration: 10,
    questions: Array(4).fill(null).map((_, i) => ({
      number: i + 1,
      questionText: `Mathematics sample question ${i + 1}`,
      type: 'MCQ',
      marks: 1,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      answer: 'A'
    })),
    totalMarks: 4,
    passMark: 2,
    teacherName: 'Kamala Perera',
    status: 'Published'
  },
  {
    _id: 'mock-2',
    title: 'Mathematics',
    examType: '3rd Term Test',
    targetStudentType: 'Online',
    subject: 'Mathematics',
    grade: 'Grade 9',
    date: '2026-10-15',
    startTime: '',
    endTime: '',
    duration: 60,
    questions: Array(5).fill(null).map((_, i) => ({
      number: i + 1,
      questionText: `Mathematics 3rd term question ${i + 1}`,
      type: 'Short Answer',
      marks: 2,
      options: [],
      answer: 'Sample Answer'
    })),
    totalMarks: 10,
    passMark: 4,
    teacherName: 'Kamala Perera',
    status: 'Published'
  },
  {
    _id: 'mock-3',
    title: 'English',
    examType: '1st Term Test',
    targetStudentType: 'Both',
    subject: 'English',
    grade: 'Grade 10',
    date: '2026-09-28',
    startTime: '',
    endTime: '',
    duration: 60,
    questions: [
      {
        number: 1,
        questionText: 'Write a short paragraph on modern technological advancements.',
        type: 'Essay',
        marks: 1,
        options: [],
        answer: 'Model paragraph.'
      }
    ],
    totalMarks: 1,
    passMark: 1,
    teacherName: 'Shenali Anole',
    status: 'Published'
  },
  {
    _id: 'mock-4',
    title: 'English',
    examType: '1st Term Test',
    targetStudentType: 'Both',
    subject: 'English',
    grade: 'Grade 10',
    date: '2026-09-28',
    startTime: '',
    endTime: '',
    duration: 60,
    questions: [
      {
        number: 1,
        questionText: 'Read the text and answer the questions that follow.',
        type: 'Short Answer',
        marks: 1,
        options: [],
        answer: 'Comprehensive answer.'
      }
    ],
    totalMarks: 1,
    passMark: 1,
    teacherName: 'Shenali Anole',
    status: 'Published'
  },
  {
    _id: 'mock-5',
    title: 'mat',
    examType: '1st Term Test',
    targetStudentType: 'Online',
    subject: 'Mathematics',
    grade: 'Grade 9',
    date: '2026-09-25',
    startTime: '',
    endTime: '',
    duration: 60,
    questions: Array(3).fill(null).map((_, i) => ({
      number: i + 1,
      questionText: `Quick math question ${i + 1}`,
      type: 'MCQ',
      marks: 1,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      answer: 'C'
    })),
    totalMarks: 3,
    passMark: 1.5,
    teacherName: 'Kamala Perera',
    status: 'Published'
  },
  {
    _id: 'mock-6',
    title: 'Mathematics',
    examType: '1st Term Test',
    targetStudentType: 'Online',
    subject: 'Mathematics',
    grade: 'Grade 9',
    date: '2026-09-25',
    startTime: '',
    endTime: '',
    duration: 60,
    questions: [
      {
        number: 1,
        questionText: 'Solve 2x + 5 = 15 for x.',
        type: 'Short Answer',
        marks: 1,
        options: [],
        answer: 'x = 5'
      }
    ],
    totalMarks: 1,
    passMark: 1,
    teacherName: 'Kamala Perera',
    status: 'Published'
  }
];

// ─── Helpers ────────────────────────────────────────────────────
const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const s = String(timeStr).trim();
  const match12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const modifier = match12[3] ? match12[3].toUpperCase() : null;
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  return null;
};

const calculateDurationMinutes = (start, end) => {
  const startM = parseTimeToMinutes(start);
  const endM = parseTimeToMinutes(end);
  if (startM !== null && endM !== null && endM > startM) {
    return endM - startM;
  }
  return null;
};

const formatTimeDisplay = (timeStr) => {
  if (!timeStr) return '';
  const m = parseTimeToMinutes(timeStr);
  if (m === null) return timeStr;
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const minsStr = mins < 10 ? `0${mins}` : mins;
  return `${h12}:${minsStr} ${period}`;
};

export const formatDuration = (minutes, isShort = false) => {
  const m = parseInt(minutes, 10);
  if (!m || isNaN(m) || m <= 0) return '—';
  if (m < 60) {
    return isShort ? `${m}m` : `${m} min`;
  }
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (isShort) {
    return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
  }
  if (rem === 0) {
    return `${hrs} hour${hrs > 1 ? 's' : ''}`;
  }
  return `${hrs} hour${hrs > 1 ? 's' : ''} ${rem} min`;
};

/**
 * Checks whether an exam paper has already been conducted and concluded.
 * An exam is finished if:
 * 1. paper.status is explicitly 'Finished', 'Expired', or 'Concluded'
 * 2. OR the scheduled date and end time (or duration or date) has elapsed in real time
 */
export const isExamFinished = (paper) => {
  if (!paper) return false;
  if (paper.status === 'Draft' || paper.status === 'Archived') return false;
  if (paper.status === 'Finished' || paper.status === 'Expired' || paper.status === 'Concluded') return true;

  const rawDate = paper.date || paper.displayDate;
  if (!rawDate) return false;

  try {
    let paperDateObj = null;
    if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
      paperDateObj = new Date(rawDate.getFullYear(), rawDate.getMonth(), rawDate.getDate());
    } else if (typeof rawDate === 'string') {
      const trimmed = rawDate.trim();
      const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        paperDateObj = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      } else {
        const d = new Date(trimmed);
        if (!isNaN(d.getTime())) {
          paperDateObj = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        }
      }
    }

    if (!paperDateObj || isNaN(paperDateObj.getTime())) return false;

    // Check if end time is available
    let targetTimeStr = paper.endTime ? String(paper.endTime).trim() : '';
    if (!targetTimeStr && paper.timeRange) {
      const parts = String(paper.timeRange).split(/[–\-—]/);
      if (parts.length > 1) {
        targetTimeStr = parts[parts.length - 1].trim();
      }
    }

    const endDateTime = new Date(paperDateObj);

    if (targetTimeStr) {
      const mins = parseTimeToMinutes(targetTimeStr);
      if (mins !== null) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        endDateTime.setHours(h, m, 0, 0);
        return Date.now() > endDateTime.getTime();
      }
    }

    // Check if start time + duration is available
    if (paper.startTime && (paper.duration || paper.durationMinutes)) {
      const startM = parseTimeToMinutes(paper.startTime);
      if (startM !== null) {
        const durM = parseInt(paper.duration || paper.durationMinutes, 10) || 60;
        const totalM = startM + durM;
        const h = Math.floor(totalM / 60);
        const m = totalM % 60;
        endDateTime.setHours(h, m, 0, 0);
        return Date.now() > endDateTime.getTime();
      }
    }

    // Conclude at end of the exam calendar date
    endDateTime.setHours(23, 59, 59, 999);
    return Date.now() > endDateTime.getTime();
  } catch (err) {
    console.error('Error determining isExamFinished:', err);
    return false;
  }
};

export const getAdminPaperStatus = (paper) => {
  if (!paper) return 'Published';
  if (paper.status === 'Draft') return 'Draft';
  if (paper.status === 'Archived') return 'Archived';
  if (paper.status === 'Finished') return 'Finished';
  if (isExamFinished(paper)) return 'Finished';
  return paper.status || 'Published';
};

const getInitials = (name) => {
  if (!name) return 'ED';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const emptyQuestion = () => ({
  number: 1,
  questionText: '',
  type: 'Short Answer',
  marks: 1,
  options: ['', '', '', ''],
  answer: ''
});

// ─── Sub-Component: Reusable StatBox ────────────────────────────
export const StatBox = ({ icon, value, label }) => (
  <div className="ep-stat-box">
    {icon}
    <span className="ep-stat-value">{value}</span>
    <span className="ep-stat-label">{label}</span>
  </div>
);

// ─── Sub-Component: Reusable FilterDropdown ─────────────────────
export const FilterDropdown = ({ label, value, onChange, options, activeClass }) => (
  <div className="ep-filter-item">
    <span className="ep-filter-label">{label}</span>
    <ThemeSelect
      className={activeClass ? 'active-filter' : ''}
      value={value}
      onChange={onChange}
    >
      {options.map(opt => (
        <option key={opt.value ?? opt} value={opt.value ?? opt}>
          {opt.label ?? (opt === 'All' ? `All` : opt)}
        </option>
      ))}
    </ThemeSelect>
  </div>
);

// ─── Sub-Component: Reusable PaperCard ──────────────────────────
export const PaperCard = ({ paper, onPreview, onPrint, onEdit, onDelete, onQuickPublish, teacherImageMap }) => {
  const subName = typeof paper.subjectId === 'object' ? paper.subjectId?.name : (paper.subject || 'Subject');
  const teacher = paper.teacherName || (typeof paper.subjectId === 'object' && paper.subjectId?.conductedBy?.name) || 'Staff';
  const qCount = paper.questions?.length ?? 0;
  const computedMarks = paper.totalMarks ?? (paper.questions || []).reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0);

  // Teacher profile image resolution
  const rawTeacherImage =
    paper.teacherProfileImage ||
    (typeof paper.subjectId === 'object' && paper.subjectId?.conductedBy?.profileImage) ||
    (teacherImageMap && (teacherImageMap[teacher?.toLowerCase()] || teacherImageMap[teacher]));
  const avatarUrl = rawTeacherImage ? getImageUrl(rawTeacherImage) : null;

  // Status configuration
  const displayStatus = getAdminPaperStatus(paper);
  const isFinished = displayStatus === 'Finished';
  const isPublished = displayStatus === 'Published';
  const isArchived = displayStatus === 'Archived';
  const isDraft = displayStatus === 'Draft';

  const statusBg = isFinished ? '#f1f5f9' : isPublished ? '#dcfce7' : isArchived ? '#f1f5f9' : '#fef9c3';
  const statusColor = isFinished ? '#475569' : isPublished ? '#15803d' : isArchived ? '#64748b' : '#a16207';
  const statusDot = isFinished ? '#64748b' : isPublished ? '#16a34a' : isArchived ? '#94a3b8' : '#ca8a04';
  const statusBorder = isFinished ? '1px solid #cbd5e1' : isPublished ? '1px solid #bbf7d0' : isArchived ? '1px solid #e2e8f0' : '1px solid #fde047';
  const statusClass = isFinished ? 'ep-status-finished' : isPublished ? 'ep-status-published' : isArchived ? 'ep-status-archived' : 'ep-status-draft';

  // Exam mode configuration
  const mode = paper.targetStudentType || 'Online';
  const isBoth = mode === 'Both';
  const modeBg = isBoth ? '#fef3c7' : '#E0F4FE';
  const modeColor = isBoth ? '#b45309' : '#0369A1';
  const modeBorder = isBoth ? '#fde68a' : '#BAE6FD';

  // Date formatting
  const formattedDate = paper.date
    ? new Date(paper.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="ep-card">
      <div className="ep-card-inner">
        {/* Top row: Status pill + Mode pill */}
        <div className="ep-card-top">
          <div
            className={`ep-card-status ${statusClass}`}
            style={{ background: statusBg, color: statusColor, border: statusBorder }}
            title={isFinished ? 'Exam has finished / concluded' : undefined}
          >
            <span className="ep-status-dot" style={{ background: statusDot }}></span>
            {displayStatus}
          </div>
          <div
            className="ep-card-mode"
            style={{ background: modeBg, color: modeColor, border: `1px solid ${modeBorder}` }}
          >
            {isBoth ? <BuildingIcon /> : <GlobeIcon />}
            <span>{mode}</span>
          </div>
        </div>

        {/* Term label */}
        <div className="ep-card-term">{paper.examType || '1st Term Test'}</div>

        {/* Paper title */}
        <h3 className="ep-card-title">{paper.title}</h3>

        {/* Meta line with SVG icons */}
        <div className="ep-card-meta">
          <span className="ep-meta-chip">
            <BookIcon />
            {subName}
          </span>
          {paper.grade && (
            <span className="ep-meta-chip">
              <GradCapIcon />
              {paper.grade}
            </span>
          )}
          <span className={`ep-meta-chip ${!formattedDate ? 'muted' : ''}`}>
            <CalendarIcon />
            {formattedDate || 'Not scheduled'}
          </span>
          {paper.startTime && (
            <span className="ep-meta-chip">
              <ClockIcon />
              {formatTimeDisplay(paper.startTime)}
              {paper.endTime ? ` - ${formatTimeDisplay(paper.endTime)}` : ''}
            </span>
          )}
        </div>

        {/* 3 Stat boxes */}
        <div className="ep-card-stats">
          <StatBox
            icon={<ClockIcon />}
            value={formatDuration(paper.duration || 60, true)}
            label="Duration"
          />
          <StatBox
            icon={<QuestionIcon />}
            value={qCount}
            label="Questions"
          />
          <StatBox
            icon={<TrophyIcon />}
            value={computedMarks}
            label="Marks"
          />
        </div>

        {/* Divider */}
        <hr className="ep-card-divider" />

        {/* Teacher row */}
        <div className="ep-card-teacher">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={teacher}
              className="ep-teacher-avatar-img"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.nextElementSibling) {
                  e.currentTarget.nextElementSibling.style.display = 'flex';
                }
              }}
            />
          ) : null}
          <div
            className="ep-teacher-avatar"
            style={{ display: avatarUrl ? 'none' : 'flex' }}
            title={`Teacher: ${teacher}`}
          >
            <UserIcon />
          </div>
          <span className="ep-teacher-name">{teacher}</span>
        </div>
      </div>

      {/* Actions row */}
      <div className="ep-card-actions">
        {isDraft && onQuickPublish && (
          <button
            type="button"
            className="ep-quick-publish-btn"
            onClick={() => onQuickPublish(paper)}
            title="Publish now for students"
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: '600',
              borderRadius: '6px',
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            Publish
          </button>
        )}

        <button
          type="button"
          className="ep-preview-btn"
          onClick={() => onPreview(paper)}
          title="Preview Exam Paper"
        >
          <EyeIcon />
          <span>Preview</span>
        </button>

        <button
          type="button"
          className="ep-icon-btn ep-print-btn"
          onClick={() => onPrint(paper)}
          title="Print Paper"
          aria-label="Print Paper"
        >
          <PrinterIcon />
        </button>

        <button
          type="button"
          className="ep-icon-btn ep-edit-btn"
          onClick={() => onEdit(paper)}
          title="Edit Paper"
          aria-label="Edit Paper"
        >
          <PencilIcon />
        </button>

        <button
          type="button"
          className="ep-icon-btn ep-delete-btn"
          onClick={() => onDelete(paper._id)}
          title="Delete Paper"
          aria-label="Delete Paper"
        >
          <TrashIcon />
        </button>
      </div>
    </div>
  );
};

// ─── Main Component: ExamPaperPage ──────────────────────────────
const ExamPaperPage = () => {
  const { showSuccess, showError, showConfirm } = useNotification();
  const { instituteName, logoUrl } = useSettings();

  // Primary papers state - initialized with mock data as fallback
  const [papers, setPapers] = useState(MOCK_EXAM_PAPERS);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterGrade, setFilterGrade] = useState('All');
  const [filterTeacher, setFilterTeacher] = useState('All');
  const [filterExamType, setFilterExamType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Modals & form
  const [editingPaper, setEditingPaper] = useState(null);
  const [viewingPaper, setViewingPaper] = useState(null);
  const [availableSubjects, setAvailableSubjects] = useState([]);

  // Form data
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    subjectId: '',
    grade: '',
    examType: '1st Term Test',
    targetStudentType: 'Online',
    date: '',
    startTime: '',
    endTime: '',
    duration: 60,
    passMark: 0,
    instructions: '',
    teacherName: '',
    status: 'Published'
  });
  const [questions, setQuestions] = useState([emptyQuestion()]);

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchPapers();
    fetchSubjects();
  }, []);

  // ─── API: Fetch Exam Papers ────────────────────────────────────
  // TODO: Point to real API endpoint: GET `${API_CONFIG.API_URL}/exam-papers`
  const fetchPapers = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/exam-papers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setPapers(data.data);
      } else {
        // Fallback to sample mock data
        setPapers(MOCK_EXAM_PAPERS);
      }
    } catch (err) {
      console.warn('API error or offline, fallback to mock exam papers:', err);
      setPapers(MOCK_EXAM_PAPERS);
    }
  };

  // ─── API: Fetch Subjects ──────────────────────────────────────
  // TODO: Point to real API endpoint: GET `${API_CONFIG.API_URL}/subjects`
  const fetchSubjects = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await res.json();
      if (data.success && data.data) {
        setAvailableSubjects(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const totalMarks = questions.reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0);

  const handleStartTimeChange = (val) => {
    setFormData((prev) => {
      const updated = { ...prev, startTime: val };
      if (val && prev.endTime) {
        const diff = calculateDurationMinutes(val, prev.endTime);
        if (diff && diff > 0) updated.duration = diff;
      }
      return updated;
    });
  };

  const handleEndTimeChange = (val) => {
    setFormData((prev) => {
      const updated = { ...prev, endTime: val };
      if (prev.startTime && val) {
        const diff = calculateDurationMinutes(prev.startTime, val);
        if (diff && diff > 0) updated.duration = diff;
      }
      return updated;
    });
  };

  // ─── Questions Helpers ─────────────────────────────────────────
  const addQuestion = () => {
    setQuestions((prev) => [...prev, { ...emptyQuestion(), number: prev.length + 1, options: ['', '', '', ''] }]);
  };

  const removeQuestion = (idx) => {
    if (questions.length === 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== idx).map((q, i) => ({ ...q, number: i + 1 })));
  };

  const updateQuestion = (idx, field, value) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((prev) => {
      const updated = [...prev];
      const opts = [...(updated[qIdx].options || ['', '', '', ''])];
      opts[optIdx] = value;
      updated[qIdx] = { ...updated[qIdx], options: opts };
      return updated;
    });
  };

  const moveQuestion = (idx, direction) => {
    setQuestions((prev) => {
      const arr = [...prev];
      const swapIdx = idx + direction;
      if (swapIdx < 0 || swapIdx >= arr.length) return arr;
      [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
      return arr.map((q, i) => ({ ...q, number: i + 1 }));
    });
  };

  // ─── API: Create / Update Exam Paper ───────────────────────────
  // TODO: Connect POST/PUT to API endpoint: `${API_CONFIG.API_URL}/exam-papers`
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.subject.trim()) {
      showError('Validation Error', 'Title and Subject are required.');
      return;
    }
    const incompleteQ = questions.find((q) => !q.questionText.trim());
    if (incompleteQ) {
      showError('Validation Error', `Question ${incompleteQ.number} has no text.`);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        startTime: formData.startTime || '',
        endTime: formData.endTime || '',
        duration: parseInt(formData.duration, 10) || 60,
        passMark: parseFloat(formData.passMark) || 0,
        questions: questions.map((q, i) => ({
          number: i + 1,
          questionText: q.questionText,
          type: q.type,
          marks: parseFloat(q.marks) || 1,
          options: q.type === 'MCQ' ? q.options : [],
          answer: q.answer || ''
        }))
      };

      const url = editingPaper
        ? `${API_CONFIG.API_URL}/exam-papers/${editingPaper._id}`
        : `${API_CONFIG.API_URL}/exam-papers`;
      const method = editingPaper ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchPapers();
        showSuccess(
          editingPaper ? 'Paper Updated' : 'Paper Created',
          payload.status === 'Published'
            ? 'Exam paper published & notifications dispatched to eligible students.'
            : (data.message || 'Saved successfully.')
        );
        resetForm();
        setShowForm(false);
      } else {
        // Optimistic local update for mock experience if server is offline
        if (editingPaper) {
          setPapers((prev) => prev.map((p) => (p._id === editingPaper._id ? { ...p, ...payload } : p)));
          showSuccess('Paper Updated', 'Mock update applied successfully.');
        } else {
          const newMock = { ...payload, _id: `mock-${Date.now()}` };
          setPapers((prev) => [newMock, ...prev]);
          showSuccess('Paper Created', 'New paper created in mock list.');
        }
        resetForm();
        setShowForm(false);
      }
    } catch {
      // Local fallback
      if (editingPaper) {
        setPapers((prev) => prev.map((p) => (p._id === editingPaper._id ? { ...p, ...formData, questions } : p)));
      } else {
        setPapers((prev) => [{ ...formData, questions, _id: `mock-${Date.now()}` }, ...prev]);
      }
      showSuccess(editingPaper ? 'Paper Updated' : 'Paper Created', 'Saved to mock data.');
      resetForm();
      setShowForm(false);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      subject: '',
      subjectId: '',
      grade: '',
      examType: '1st Term Test',
      targetStudentType: 'Online',
      date: '',
      startTime: '',
      endTime: '',
      duration: 60,
      passMark: 0,
      instructions: '',
      teacherName: '',
      status: 'Published'
    });
    setQuestions([emptyQuestion()]);
    setEditingPaper(null);
  };

  // ─── Actions: Edit / Delete ────────────────────────────────────
  const handleEdit = (paper) => {
    // TODO: Open edit drawer / form or navigate to edit paper view
    setViewingPaper(null);
    setEditingPaper(paper);
    setFormData({
      title: paper.title || '',
      subject: paper.subject || '',
      subjectId: typeof paper.subjectId === 'object' ? paper.subjectId?._id : paper.subjectId || '',
      grade: paper.grade || '',
      examType: paper.examType || '1st Term Test',
      targetStudentType: paper.targetStudentType || 'Online',
      date: paper.date ? paper.date.slice(0, 10) : '',
      startTime: paper.startTime || '',
      endTime: paper.endTime || '',
      duration: paper.duration || 60,
      passMark: paper.passMark || 0,
      instructions: paper.instructions || '',
      teacherName: paper.teacherName || '',
      status: (paper.status === 'Finished' || paper.status === 'Expired') ? 'Published' : (paper.status || 'Published')
    });
    setQuestions(
      paper.questions && paper.questions.length > 0
        ? paper.questions.map((q, i) => ({
            ...q,
            options: q.options && q.options.length === 4 ? q.options : ['', '', '', ''],
            number: i + 1
          }))
        : [emptyQuestion()]
    );
    setShowForm(true);
  };

  // ─── API: Delete Exam Paper ────────────────────────────────────
  // TODO: Connect DELETE to API: `${API_CONFIG.API_URL}/exam-papers/${id}`
  const handleDelete = async (id) => {
    const ok = await showConfirm({
      title: 'Delete Exam Paper?',
      message: 'This action will permanently delete this question paper.',
      confirmText: 'Delete',
      confirmBtnColor: '#dc2626'
    });
    if (!ok) return;

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/exam-papers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchPapers();
        showSuccess('Deleted', 'Exam paper removed successfully.');
        return;
      }
    } catch {
      // ignore network errors and remove locally
    }
    // Optimistic removal from state
    setPapers((prev) => prev.filter((p) => p._id !== id));
    showSuccess('Deleted', 'Exam paper removed from list.');
  };

  const handleQuickPublish = async (paper) => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/exam-papers/${paper._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...paper, status: 'Published' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showSuccess('Exam Paper Published', 'This exam paper is now active and visible to eligible students.');
        await fetchPapers();
      } else {
        setPapers((prev) => prev.map((p) => (p._id === paper._id ? { ...p, status: 'Published' } : p)));
        showSuccess('Exam Paper Published', 'Paper status updated to Published.');
      }
    } catch {
      setPapers((prev) => prev.map((p) => (p._id === paper._id ? { ...p, status: 'Published' } : p)));
      showSuccess('Exam Paper Published', 'Paper status updated to Published.');
    }
  };

  // ─── Actions: Preview & Print ──────────────────────────────────
  const handlePreview = (paper) => {
    setViewingPaper(paper);
  };

  const handlePrint = (paper) => {
    openPrintableExamPaper(paper, { instituteName, logoUrl });
  };

  const buildPrintHTML = (paper) => {
    return buildPrintableExamPaperHTML(paper, { instituteName, logoUrl });
  };

  // ─── Filtering Logic ───────────────────────────────────────────
  const filteredPapers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return papers.filter((p) => {
      const teacher = (p.teacherName || (typeof p.subjectId === 'object' && p.subjectId?.conductedBy?.name) || '').trim();
      const grade = (p.grade || '').trim();

      if (term && !`${p.title} ${p.subject} ${p.grade} ${teacher} ${p.examType}`.toLowerCase().includes(term)) {
        return false;
      }
      if (filterSubject !== 'All' && p.subject !== filterSubject) return false;
      if (filterGrade !== 'All' && grade !== filterGrade) return false;
      if (filterTeacher !== 'All' && teacher !== filterTeacher) return false;
      if (filterExamType !== 'All' && p.examType !== filterExamType) return false;
      if (filterStatus !== 'All') {
        const effStatus = getAdminPaperStatus(p);
        if (filterStatus === 'Finished') {
          if (effStatus !== 'Finished') return false;
        } else if (filterStatus === 'Published') {
          if (effStatus !== 'Published') return false;
        } else if (filterStatus === 'Draft') {
          if (p.status !== 'Draft') return false;
        } else if (filterStatus === 'Archived') {
          if (p.status !== 'Archived') return false;
        } else if (effStatus !== filterStatus) {
          return false;
        }
      }
      return true;
    });
  }, [papers, searchTerm, filterSubject, filterGrade, filterTeacher, filterExamType, filterStatus]);

  // Dynamic filter options generated from current papers
  const subjectOptions = useMemo(
    () => ['All', ...Array.from(new Set(papers.map((p) => p.subject).filter(Boolean))).sort()],
    [papers]
  );

  const gradeOptions = useMemo(() => {
    const set = new Set();
    papers.forEach((p) => {
      if (p.grade && p.grade.trim()) set.add(p.grade.trim());
    });
    const sorted = Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10);
      const numB = parseInt(b.replace(/\D/g, ''), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
    return ['All', ...sorted];
  }, [papers]);

  const teacherOptions = useMemo(() => {
    const set = new Set();
    papers.forEach((p) => {
      const t = p.teacherName || (typeof p.subjectId === 'object' && p.subjectId?.conductedBy?.name);
      if (t && t.trim()) set.add(t.trim());
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [papers]);

  const examTypeOptions = useMemo(
    () => ['All', ...Array.from(new Set(papers.map((p) => p.examType).filter(Boolean))).sort()],
    [papers]
  );

  const teacherImageMap = useMemo(() => {
    const map = {};
    availableSubjects.forEach((s) => {
      if (s.conductedBy && typeof s.conductedBy === 'object') {
        if (s.conductedBy.name && s.conductedBy.profileImage) {
          map[s.conductedBy.name.toLowerCase()] = s.conductedBy.profileImage;
          map[s.conductedBy.name] = s.conductedBy.profileImage;
        }
      }
    });
    return map;
  }, [availableSubjects]);

  const isAnyFilter =
    filterSubject !== 'All' ||
    filterGrade !== 'All' ||
    filterTeacher !== 'All' ||
    filterExamType !== 'All' ||
    filterStatus !== 'All' ||
    searchTerm.trim() !== '';

  const handleResetFilters = () => {
    setFilterSubject('All');
    setFilterGrade('All');
    setFilterTeacher('All');
    setFilterExamType('All');
    setFilterStatus('All');
    setSearchTerm('');
  };

  return (
    <div className="ep-page">
      <Sidebar />
      <div className="ep-main">
        <Topbar userName="Educo Admin" />
        <div className="ep-content">

          {/* ── Page Header ── */}
          <div className="ep-header">
            <div className="ep-header-left">
              <div>
                <h1>Exam Papers</h1>
                <p className="ep-subtitle">Create and manage exam question papers</p>
              </div>
            </div>

            <div className="ep-header-actions">
              <div className="ep-search">
                <span className="ep-search-icon">
                  <SearchIcon />
                </span>
                <input
                  type="text"
                  placeholder="Search papers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button type="button" className="ep-clear-btn" onClick={() => setSearchTerm('')}>
                    ×
                  </button>
                )}
              </div>

              {/* TODO: Connect "+ Create Paper" to create paper action / open form */}
              <button
                type="button"
                className="ep-create-btn"
                onClick={() => {
                  if (showForm) {
                    resetForm();
                    setShowForm(false);
                  } else {
                    resetForm();
                    setShowForm(true);
                  }
                }}
              >
                {showForm ? '✕ Cancel' : '+ Create Paper'}
              </button>
            </div>
          </div>

          {/* ── Form Section ── */}
          {showForm && (
            <div className="ep-form-container">
              <h2>{editingPaper ? 'Edit Exam Paper' : 'Create New Exam Paper'}</h2>
              <form onSubmit={handleSubmit} className="ep-form">
                {/* Row 1: Title + Subject */}
                <div className="ep-form-row">
                  <div className="ep-form-group ep-grow2">
                    <label>
                      Paper Title <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Mathematics – 1st Term Paper 2026"
                      required
                    />
                  </div>
                  <div className="ep-form-group ep-grow1">
                    <label>
                      Subject <span className="required">*</span>
                    </label>
                    <select
                      value={formData.subjectId}
                      onChange={(e) => {
                        const sub = availableSubjects.find((s) => s._id === e.target.value);
                        setFormData((p) => ({
                          ...p,
                          subjectId: e.target.value,
                          subject: sub ? sub.name : p.subject,
                          teacherName: sub?.conductedBy?.name || p.teacherName
                        }));
                      }}
                    >
                      <option value="">Select from database...</option>
                      {availableSubjects.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData((p) => ({ ...p, subject: e.target.value }))}
                      placeholder="Or enter subject name directly"
                      style={{ marginTop: '4px' }}
                      required
                    />
                  </div>
                </div>

                {/* Row 2: Target Student Type + Grade */}
                <div
                  className="ep-form-row"
                  style={{
                    background: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    gap: '12px'
                  }}
                >
                  <div className="ep-form-group ep-grow1">
                    <label style={{ color: '#0369a1', fontWeight: '700' }}>
                      Target Students <span className="required">*</span>
                    </label>
                    <select
                      value={formData.targetStudentType}
                      onChange={(e) => setFormData((p) => ({ ...p, targetStudentType: e.target.value }))}
                      style={{ borderColor: '#7dd3fc', background: '#fff' }}
                      required
                    >
                      {STUDENT_TYPE_OPTS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <small style={{ color: '#0369a1', fontSize: '0.72rem', marginTop: '2px' }}>
                      Published papers are visible to students matching this mode
                    </small>
                  </div>
                  <div className="ep-form-group ep-grow1">
                    <label style={{ color: '#0369a1', fontWeight: '700' }}>Grade / Class</label>
                    <select
                      value={formData.grade}
                      onChange={(e) => setFormData((p) => ({ ...p, grade: e.target.value }))}
                      style={{ borderColor: '#7dd3fc', background: '#fff' }}
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g || '— All Grades —'}
                        </option>
                      ))}
                    </select>
                    <small style={{ color: '#0369a1', fontSize: '0.72rem', marginTop: '2px' }}>
                      Leave as All Grades to make available across the institute
                    </small>
                  </div>
                </div>

                {/* Row 3: Exam Type, Date, Start, End, Duration */}
                <div className="ep-form-row">
                  <div className="ep-form-group">
                    <label>Exam Type</label>
                    <select
                      value={formData.examType}
                      onChange={(e) => setFormData((p) => ({ ...p, examType: e.target.value }))}
                    >
                      {EXAM_TYPES.map((et) => (
                        <option key={et} value={et}>
                          {et}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="ep-form-group">
                    <label>Exam Date</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                    />
                  </div>
                  <div className="ep-form-group">
                    <label>Start Time</label>
                    <input
                      type="time"
                      value={formData.startTime || ''}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                    />
                  </div>
                  <div className="ep-form-group">
                    <label>End Time</label>
                    <input
                      type="time"
                      value={formData.endTime || ''}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                    />
                  </div>
                  <div className="ep-form-group">
                    <label>Duration (minutes)</label>
                    <input
                      type="number"
                      value={formData.duration}
                      onChange={(e) => setFormData((p) => ({ ...p, duration: e.target.value }))}
                      min="1"
                      max="480"
                    />
                  </div>
                </div>

                {/* Row 4: Teacher, Pass Mark, Status */}
                <div className="ep-form-row">
                  <div className="ep-form-group ep-grow1">
                    <label>Teacher Name</label>
                    <input
                      type="text"
                      value={formData.teacherName}
                      onChange={(e) => setFormData((p) => ({ ...p, teacherName: e.target.value }))}
                      placeholder="e.g. Kamala Perera"
                    />
                  </div>
                  <div className="ep-form-group">
                    <label>Pass Mark</label>
                    <input
                      type="number"
                      value={formData.passMark}
                      onChange={(e) => setFormData((p) => ({ ...p, passMark: e.target.value }))}
                      min="0"
                    />
                  </div>
                  <div className="ep-form-group">
                    <label>Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                    >
                      {FORM_STATUS_OPTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Instructions */}
                <div className="ep-form-group" style={{ width: '100%' }}>
                  <label>Instructions (shown on paper)</label>
                  <textarea
                    value={formData.instructions}
                    onChange={(e) => setFormData((p) => ({ ...p, instructions: e.target.value }))}
                    rows={3}
                    placeholder="e.g. Answer ALL questions. Write clearly in blue or black ink."
                  />
                </div>

                {/* Questions Builder */}
                <div className="ep-questions-section">
                  <div className="ep-questions-header">
                    <h3>Questions Builder</h3>
                    <div className="ep-total-badge">
                      Total: <strong>{totalMarks}</strong> marks | <strong>{questions.length}</strong> question
                      {questions.length !== 1 ? 's' : ''}
                    </div>
                    <button type="button" className="ep-add-q-btn" onClick={addQuestion}>
                      + Add Question
                    </button>
                  </div>

                  <div className="ep-questions-list">
                    {questions.map((q, idx) => (
                      <div key={idx} className="ep-question-card">
                        <div className="ep-question-card-header">
                          <span className="ep-q-label">Q{q.number}</span>
                          <select
                            className="ep-q-type-sel"
                            value={q.type}
                            onChange={(e) => updateQuestion(idx, 'type', e.target.value)}
                          >
                            {QUESTION_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <div className="ep-q-marks-input">
                            <label>Marks:</label>
                            <input
                              type="number"
                              min="0.5"
                              step="0.5"
                              value={q.marks}
                              onChange={(e) => updateQuestion(idx, 'marks', e.target.value)}
                            />
                          </div>
                          <div className="ep-q-move-btns">
                            <button
                              type="button"
                              onClick={() => moveQuestion(idx, -1)}
                              disabled={idx === 0}
                              title="Move up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveQuestion(idx, 1)}
                              disabled={idx === questions.length - 1}
                              title="Move down"
                            >
                              ↓
                            </button>
                          </div>
                          {questions.length > 1 && (
                            <button
                              type="button"
                              className="ep-q-remove-btn"
                              onClick={() => removeQuestion(idx)}
                              title="Remove question"
                            >
                              ×
                            </button>
                          )}
                        </div>

                        <div className="ep-q-text-row">
                          <textarea
                            value={q.questionText}
                            onChange={(e) => updateQuestion(idx, 'questionText', e.target.value)}
                            placeholder={`Enter question ${q.number} here...`}
                            rows={2}
                            required
                          />
                        </div>

                        {q.type === 'MCQ' && (
                          <div className="ep-q-options">
                            {['A', 'B', 'C', 'D'].map((letter, oIdx) => (
                              <div key={oIdx} className="ep-option-row">
                                <span className="ep-option-letter">{letter}.</span>
                                <input
                                  type="text"
                                  value={q.options?.[oIdx] || ''}
                                  onChange={(e) => updateOption(idx, oIdx, e.target.value)}
                                  placeholder={`Option ${letter}`}
                                />
                              </div>
                            ))}
                            <div className="ep-answer-row">
                              <label>Correct Answer:</label>
                              <select
                                value={q.answer || ''}
                                onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                              >
                                <option value="">—</option>
                                {['A', 'B', 'C', 'D'].map((l) => (
                                  <option key={l} value={l}>
                                    {l}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}

                        {q.type === 'True/False' && (
                          <div className="ep-q-options">
                            <div className="ep-answer-row">
                              <label>Correct Answer:</label>
                              <select
                                value={q.answer || ''}
                                onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                              >
                                <option value="">—</option>
                                <option value="True">True</option>
                                <option value="False">False</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {q.type === 'Short Answer' && (
                          <div className="ep-q-options">
                            <div className="ep-answer-row ep-text-answer-row">
                              <label>Correct Answer:</label>
                              <input
                                type="text"
                                value={q.answer || ''}
                                onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                                placeholder="Enter correct or expected short answer..."
                              />
                            </div>
                          </div>
                        )}

                        {q.type === 'Fill in the Blank' && (
                          <div className="ep-q-options">
                            <div className="ep-answer-row ep-text-answer-row">
                              <label>Correct Answer:</label>
                              <input
                                type="text"
                                value={q.answer || ''}
                                onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                                placeholder="Enter the correct answer for the blank..."
                              />
                            </div>
                          </div>
                        )}

                        {q.type === 'Essay' && (
                          <div className="ep-q-options">
                            <div className="ep-answer-row ep-essay-answer-row">
                              <label>Model Answer / Marking Scheme:</label>
                              <textarea
                                rows={3}
                                value={q.answer || ''}
                                onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                                placeholder="Enter model answer, key points or grading criteria..."
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="ep-form-actions">
                  <button
                    type="button"
                    className="ep-cancel-btn"
                    onClick={() => {
                      resetForm();
                      setShowForm(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="ep-submit-btn" disabled={loading}>
                    {loading ? 'Saving...' : editingPaper ? 'Update Paper' : 'Save Paper'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ── Filter Bar ── */}
          <div className="ep-filters">
            {/* 1. Subject */}
            <FilterDropdown
              label="Subject"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              options={subjectOptions}
              activeClass={filterSubject !== 'All'}
            />

            {/* 2. Grade */}
            <FilterDropdown
              label="Grade"
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              options={gradeOptions}
              activeClass={filterGrade !== 'All'}
            />

            {/* 3. Teacher */}
            <FilterDropdown
              label="Teacher"
              value={filterTeacher}
              onChange={(e) => setFilterTeacher(e.target.value)}
              options={teacherOptions}
              activeClass={filterTeacher !== 'All'}
            />

            {/* 4. Exam Type */}
            <FilterDropdown
              label="Exam Type"
              value={filterExamType}
              onChange={(e) => setFilterExamType(e.target.value)}
              options={examTypeOptions}
              activeClass={filterExamType !== 'All'}
            />

            {/* 5. Status */}
            <FilterDropdown
              label="Status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={['All', ...STATUS_OPTS]}
              activeClass={filterStatus !== 'All'}
            />

            {/* Right side: Clear button & count */}
            <div className="ep-filter-right">
              {isAnyFilter && (
                <button
                  type="button"
                  className="ep-reset-btn"
                  onClick={handleResetFilters}
                  title="Reset all filters"
                >
                  Clear All
                </button>
              )}
              <span className="ep-count-badge">
                Showing <strong>{filteredPapers.length}</strong> of <strong>{papers.length}</strong>
              </span>
            </div>
          </div>

          {/* ── Papers Grid / Empty States ── */}
          {papers.length === 0 ? (
            <div className="ep-empty">
              <div className="ep-empty-icon">
                <DocIcon />
              </div>
              <p>No exam papers yet. Click <strong>+ Create Paper</strong> to build your first one.</p>
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="ep-empty-dashed">
              <p>No exam papers match your filters.</p>
              {isAnyFilter && (
                <button
                  type="button"
                  className="ep-reset-btn"
                  style={{ marginTop: '0.85rem' }}
                  onClick={handleResetFilters}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="ep-grid">
              {filteredPapers.map((paper) => (
                <PaperCard
                  key={paper._id}
                  paper={paper}
                  teacherImageMap={teacherImageMap}
                  onPreview={handlePreview}
                  onPrint={handlePrint}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onQuickPublish={handleQuickPublish}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── View / Preview Modal (Matches Picture 1) ── */}
      {viewingPaper && (() => {
        const subName = typeof viewingPaper.subject === 'object' && viewingPaper.subject !== null
          ? viewingPaper.subject.name
          : viewingPaper.subject || 'Mathematics';

        const teacher = viewingPaper.teacherName ||
          (typeof viewingPaper.conductedBy === 'object' && viewingPaper.conductedBy?.name) ||
          'Kamala Perera';

        const teacherAvatarUrl = viewingPaper?.conductedBy?.profileImage
          ? getImageUrl(viewingPaper.conductedBy.profileImage)
          : null;

        const computedTotalMarks = viewingPaper.totalMarks ??
          (viewingPaper.questions || []).reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0);

        return (
          <div className="ep-modal-overlay" onClick={() => setViewingPaper(null)}>
            <div className="ep-preview-modal-card" onClick={(e) => e.stopPropagation()}>
              {/* Header */}
              <div className="ep-preview-header">
                <div className="ep-preview-header-left">
                  <h2 className="ep-preview-title">{viewingPaper.title}</h2>
                  <div className="ep-preview-pill-group">
                    <span className="ep-preview-subject-pill">{subName}</span>
                    {viewingPaper.grade && (
                      <span className="ep-preview-badge-pill">{viewingPaper.grade}</span>
                    )}
                    {viewingPaper.examType && (
                      <span className="ep-preview-badge-pill">{viewingPaper.examType}</span>
                    )}
                    {(() => {
                      const mStatus = getAdminPaperStatus(viewingPaper);
                      const isMFin = mStatus === 'Finished';
                      const isMPub = mStatus === 'Published';
                      const isMArch = mStatus === 'Archived';
                      const mBg = isMFin ? '#f1f5f9' : isMPub ? '#dcfce7' : isMArch ? '#f1f5f9' : '#fef9c3';
                      const mCol = isMFin ? '#475569' : isMPub ? '#15803d' : isMArch ? '#64748b' : '#a16207';
                      const mDot = isMFin ? '#64748b' : isMPub ? '#16a34a' : isMArch ? '#94a3b8' : '#ca8a04';
                      const mBorder = isMFin ? '1px solid #cbd5e1' : isMPub ? '1px solid #bbf7d0' : '1px solid #e2e8f0';
                      return (
                        <span
                          className="ep-preview-badge-pill"
                          style={{
                            background: mBg,
                            color: mCol,
                            border: mBorder,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: mDot, display: 'inline-block' }}></span>
                          {mStatus}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <div className="ep-preview-header-right">
                  <button
                    type="button"
                    className="ep-preview-print-navy-btn"
                    onClick={() => handlePrint(viewingPaper)}
                    title="Print Exam Paper PDF"
                  >
                    <PrinterIcon />
                    <span>Print PDF</span>
                  </button>
                  <button
                    type="button"
                    className="ep-preview-close-icon-btn"
                    onClick={() => setViewingPaper(null)}
                    aria-label="Close"
                  >
                    <XIcon />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="ep-preview-modal-body">
                {/* 4 Stats Cards */}
                <div className="ep-preview-stats-grid">
                  <div className="ep-preview-stat-card">
                    <div className="ep-preview-stat-label">
                      <ClockIcon />
                      <span>Time</span>
                    </div>
                    <div className="ep-preview-stat-val">
                      {viewingPaper.startTime
                        ? `${formatTimeDisplay(viewingPaper.startTime)}${viewingPaper.endTime ? ` – ${formatTimeDisplay(viewingPaper.endTime)}` : ''}`
                        : 'Not scheduled'}
                    </div>
                  </div>

                  <div className="ep-preview-stat-card">
                    <div className="ep-preview-stat-label">
                      <HourglassIcon />
                      <span>Duration</span>
                    </div>
                    <div className="ep-preview-stat-val">
                      {formatDuration(viewingPaper.duration || 60)}
                    </div>
                  </div>

                  <div className="ep-preview-stat-card">
                    <div className="ep-preview-stat-label">
                      <AwardIcon />
                      <span>Total marks</span>
                    </div>
                    <div className="ep-preview-stat-val">
                      {computedTotalMarks}
                    </div>
                  </div>

                  <div className="ep-preview-stat-card">
                    <div className="ep-preview-stat-label">
                      <TargetIcon />
                      <span>Pass mark</span>
                    </div>
                    <div className="ep-preview-stat-val">
                      {viewingPaper.passMark ?? 0}
                    </div>
                  </div>
                </div>

                {/* Teacher Card */}
                <div className="ep-preview-teacher-box">
                  {teacherAvatarUrl ? (
                    <img
                      src={teacherAvatarUrl}
                      alt={teacher}
                      className="ep-preview-teacher-avatar"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextElementSibling) {
                          e.currentTarget.nextElementSibling.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <div
                    className="ep-preview-teacher-avatar-initials"
                    style={{ display: teacherAvatarUrl ? 'none' : 'flex' }}
                  >
                    {getTeacherInitials(teacher)}
                  </div>
                  <div className="ep-preview-teacher-meta">
                    <span className="ep-preview-teacher-label">Teacher</span>
                    <span className="ep-preview-teacher-name">{teacher}</span>
                  </div>
                </div>

                {/* Instructions Box if any */}
                {viewingPaper.instructions && (
                  <div className="ep-preview-instructions-box">
                    <strong>Instructions:</strong> {viewingPaper.instructions}
                  </div>
                )}

                {/* Questions Section */}
                <div className="ep-preview-questions-section">
                  <h3 className="ep-preview-questions-title">
                    Questions ({viewingPaper.questions?.length || 0})
                  </h3>

                  <div className="ep-preview-q-list">
                    {(viewingPaper.questions || []).map((q, i) => (
                      <div key={i} className="ep-preview-q-card">
                        <div className="ep-preview-q-top">
                          <div className="ep-preview-q-left">
                            <div className="ep-preview-q-num-circle">
                              {q.number ?? i + 1}
                            </div>
                            <div className="ep-preview-q-text">
                              {q.questionText}
                            </div>
                          </div>
                          <div className="ep-preview-q-right">
                            <span className="ep-preview-q-type-pill">
                              {formatQuestionType(q.type)}
                            </span>
                            <span className="ep-preview-q-marks-label">
                              {q.marks || 1} mark{(parseFloat(q.marks) || 1) !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        {/* Options for MCQ */}
                        {q.type === 'MCQ' && q.options && q.options.some((o) => o) && (
                          <div className="ep-preview-options-list">
                            {q.options.map((opt, oi) =>
                              opt ? (
                                <div key={oi} className="ep-preview-option-item">
                                  <span className="ep-preview-opt-letter">{['A', 'B', 'C', 'D'][oi]}.</span>
                                  <span className="ep-preview-opt-text">{opt}</span>
                                </div>
                              ) : null
                            )}
                          </div>
                        )}

                        {/* Options for True/False */}
                        {q.type === 'True/False' && (
                          <div className="ep-preview-options-list">
                            <div className="ep-preview-option-item">
                              <span className="ep-preview-opt-letter">A.</span>
                              <span className="ep-preview-opt-text">True</span>
                            </div>
                            <div className="ep-preview-option-item">
                              <span className="ep-preview-opt-letter">B.</span>
                              <span className="ep-preview-opt-text">False</span>
                            </div>
                          </div>
                        )}

                        {/* Correct Answer Badge */}
                        {q.answer && (
                          <div className="ep-preview-correct-badge">
                            <CheckCircleIcon />
                            <span>Correct answer: {q.answer}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default ExamPaperPage;
