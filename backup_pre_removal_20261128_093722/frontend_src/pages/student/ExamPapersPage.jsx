import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import API_CONFIG from '../../config/api';
import ThemeSelect from '../../components/common/ThemeSelect';
import { downloadExamPaperPdf } from '../../utils/examPaperPdfGenerator';
import { buildPrintableExamPaperHTML, openPrintableExamPaper } from '../../utils/printableExamPaperGenerator';
import defaultLogo from '../../assets/logo.png';
import './StudentExamSitting.css';
import './StudentExamPapers.css';

// ─── Dynamic Date Helpers for Interactive Student Portal ──────────────────────
const getTodayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getTodayDisplay = () => {
  return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// ─── Time & Date Expiration Engine ──────────────────────────────────────────
export const parsePaperDate = (dateVal, displayDateVal) => {
  const val = dateVal || displayDateVal;
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }

  if (typeof val === 'string') {
    const trimmed = val.trim();
    // 1. Match YYYY-MM-DD
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    }
    // 2. Match standard textual dates (e.g. "10 Nov 2026", "November 10, 2026")
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  }

  return null;
};

export const parseStartTimeToDate = (paperDateObj, startTimeStr, timeRangeStr) => {
  if (!paperDateObj || isNaN(paperDateObj.getTime())) return null;

  let targetTimeStr = startTimeStr ? String(startTimeStr).trim() : '';

  if (!targetTimeStr && timeRangeStr) {
    const parts = String(timeRangeStr).split(/[–\-—]/);
    if (parts.length > 0) {
      targetTimeStr = parts[0].trim();
    }
  }

  const startDateTime = new Date(paperDateObj.getFullYear(), paperDateObj.getMonth(), paperDateObj.getDate());

  if (targetTimeStr) {
    // Supports "10:00 AM", "10.00am", "10.00 AM", "10:00", "14:00", "14.30", "3:08 PM", "15:08"
    const match = targetTimeStr.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = match[2] ? parseInt(match[2], 10) : 0;
      const mod = match[3] ? match[3].toUpperCase() : null;
      if (mod === 'PM' && h < 12) h += 12;
      if (mod === 'AM' && h === 12) h = 0;
      startDateTime.setHours(h, m, 0, 0);
      return startDateTime;
    }
  }

  // Fallback: start of that calendar day
  startDateTime.setHours(0, 0, 0, 0);
  return startDateTime;
};

export const parseEndTimeToDate = (paperDateObj, endTimeStr, timeRangeStr, startTimeStr, durationMinutes) => {
  if (!paperDateObj || isNaN(paperDateObj.getTime())) return null;

  let targetTimeStr = endTimeStr ? String(endTimeStr).trim() : '';

  if (!targetTimeStr && timeRangeStr) {
    const parts = String(timeRangeStr).split(/[–\-—]/);
    if (parts.length > 1) {
      targetTimeStr = parts[parts.length - 1].trim();
    }
  }

  const endDateTime = new Date(paperDateObj.getFullYear(), paperDateObj.getMonth(), paperDateObj.getDate());

  if (targetTimeStr) {
    // Supports "10:00 AM", "10.00am", "10.00 AM", "10:00", "14:00", "14.30", "3:16 PM", "15:16"
    const match = targetTimeStr.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = match[2] ? parseInt(match[2], 10) : 0;
      const mod = match[3] ? match[3].toUpperCase() : null;
      if (mod === 'PM' && h < 12) h += 12;
      if (mod === 'AM' && h === 12) h = 0;
      endDateTime.setHours(h, m, 0, 0);
      return endDateTime;
    }
  }

  // If no end time, but startTime and duration are known
  if (startTimeStr && durationMinutes) {
    const startObj = parseStartTimeToDate(paperDateObj, startTimeStr, timeRangeStr);
    if (startObj) {
      return new Date(startObj.getTime() + (parseInt(durationMinutes, 10) || 60) * 60000);
    }
  }

  // Fallback: end of that calendar day
  endDateTime.setHours(23, 59, 59, 999);
  return endDateTime;
};

export const checkPaperAvailability = (paper) => {
  if (!paper) return { isAvailable: false, isUpcoming: false, isExpired: false, isSubmitted: false, reason: null };
  if (paper.isSubmitted) return { isAvailable: false, isUpcoming: false, isExpired: false, isSubmitted: true, reason: 'submitted' };

  if (!paper.date && !paper.displayDate) {
    if (paper.isExpired || paper.status === 'Expired') {
      return { isAvailable: false, isUpcoming: false, isExpired: true, isSubmitted: false, reason: 'explicit' };
    }
    return { isAvailable: true, isUpcoming: false, isExpired: false, isSubmitted: false, reason: 'unscheduled' };
  }

  try {
    const now = new Date();
    const paperDateObj = parsePaperDate(paper.date, paper.displayDate);

    if (!paperDateObj || isNaN(paperDateObj.getTime())) {
      return { isAvailable: true, isUpcoming: false, isExpired: false, isSubmitted: false, reason: 'invalid_date' };
    }

    const startDateTime = parseStartTimeToDate(paperDateObj, paper.startTime, paper.timeRange);
    const endDateTime = parseEndTimeToDate(
      paperDateObj,
      paper.endTime,
      paper.timeRange,
      paper.startTime,
      paper.durationMinutes || paper.duration
    );

    // 1. Current clock is BEFORE the scheduled start time -> Upcoming (Locked)
    if (startDateTime && now.getTime() < startDateTime.getTime()) {
      return { isAvailable: false, isUpcoming: true, isExpired: false, isSubmitted: false, reason: 'not_started_yet', startDateTime, endDateTime };
    }

    // 2. Current clock is PAST the scheduled end time -> Expired
    if (endDateTime && now.getTime() > endDateTime.getTime()) {
      return { isAvailable: false, isUpcoming: false, isExpired: true, isSubmitted: false, reason: 'time_or_day_passed', startDateTime, endDateTime };
    }

    // 3. Otherwise within window -> Active and open to attempt
    return { isAvailable: true, isUpcoming: false, isExpired: false, isSubmitted: false, reason: 'active', startDateTime, endDateTime };
  } catch (err) {
    console.error('Error checking paper availability:', err);
    return { isAvailable: false, isUpcoming: false, isExpired: false, isSubmitted: false, reason: 'error' };
  }
};

export const checkPaperExpiration = (paper) => {
  const avail = checkPaperAvailability(paper);
  return {
    isExpired: avail.isExpired,
    reason: avail.reason,
    endDateTime: avail.endDateTime
  };
};

export const getPaperStatus = (paper) => {
  if (paper.isSubmitted) return 'Submitted';

  const avail = checkPaperAvailability(paper);
  if (avail.isExpired) return 'Expired';
  if (avail.isUpcoming) return 'Upcoming';

  const paperDateObj = parsePaperDate(paper.date, paper.displayDate);
  if (paperDateObj) {
    const now = new Date();
    if (
      paperDateObj.getFullYear() === now.getFullYear() &&
      paperDateObj.getMonth() === now.getMonth() &&
      paperDateObj.getDate() === now.getDate()
    ) {
      return 'Due today';
    }
  }

  return paper.status || 'Available';
};

// ─── Randomized Questions & Options Shuffling (Anti-Copying Engine) ──────────
export const SAMPLE_FALLBACK_QUESTIONS = [
  {
    number: 1,
    type: 'MCQ',
    questionText: 'Solve the linear equation: 2 + 2 = ?',
    options: ['1', '2', '3', '4'],
    answer: 'D',
    marks: 20
  },
  {
    number: 2,
    type: 'True/False',
    questionText: '3 * 3 = 9',
    options: ['True', 'False'],
    answer: 'True',
    marks: 20
  },
  {
    number: 3,
    type: 'Fill in the Blank',
    questionText: 'Calculate: 15 / 3 =',
    answer: '5',
    marks: 20
  }
];

export const shuffleArray = (arr) => {
  if (!Array.isArray(arr) || arr.length <= 1) return [...(arr || [])];
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Randomizes both question sequence and MCQ options for each student attempt.
 * Preserves canonical correct answers and maps new option letters so grading is 100% accurate.
 */
export const randomizeExamPaper = (paper) => {
  if (!paper) return paper;
  const questionsSource = (Array.isArray(paper.questions) && paper.questions.length > 0)
    ? paper.questions
    : SAMPLE_FALLBACK_QUESTIONS;

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // 1. Randomize MCQ options within each question and compute new letter mapping
  const randomizedQuestions = questionsSource.map((q, originalIdx) => {
    const rawType = (q.type || 'MCQ').toLowerCase();
    const isMCQ = rawType.includes('mcq') || rawType.includes('multiple');
    const origNumber = q.number || originalIdx + 1;

    if (isMCQ && Array.isArray(q.options) && q.options.length > 1) {
      // Find the canonical correct answer text
      let correctText = '';
      const ansStr = (q.answer != null ? String(q.answer) : '').trim();
      const letterIndex = LETTERS.indexOf(ansStr.toUpperCase());
      if (letterIndex >= 0 && q.options[letterIndex] != null) {
        correctText = String(q.options[letterIndex]).trim();
      } else {
        correctText = ansStr;
      }

      // Shuffle the options array using Fisher-Yates
      const shuffledOptions = shuffleArray(q.options);

      // Map the correct answer to the new letter in the shuffled options
      let newAnswerLetter = ansStr;
      const newCorrectIdx = shuffledOptions.findIndex(
        opt => String(opt).trim().toLowerCase() === correctText.toLowerCase()
      );
      if (newCorrectIdx >= 0) {
        newAnswerLetter = LETTERS[newCorrectIdx] || String(newCorrectIdx + 1);
      }

      return {
        ...q,
        options: shuffledOptions,
        answer: newAnswerLetter,
        correctText: correctText,
        originalNumber: origNumber,
        originalIndex: originalIdx,
        isShuffled: true
      };
    }

    return {
      ...q,
      originalNumber: origNumber,
      originalIndex: originalIdx,
      correctText: q.answer
    };
  });

  // 2. Shuffle the question list itself for unique ordering per student attempt
  const shuffledQuestions = shuffleArray(randomizedQuestions).map((q, newIdx) => ({
    ...q,
    number: newIdx + 1 // Sequential display number
  }));

  return {
    ...paper,
    questions: shuffledQuestions,
    isShuffled: true
  };
};

// ─── Mock Exam Papers Dataset (Per prompt: "Use mock data only") ─────────────
const INITIAL_MOCK_PAPERS = [
  {
    _id: 'mock-maths-today',
    title: 'Mathematics',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'Mathematics',
    teacherName: 'Kamala Perera',
    status: 'Due today',
    date: getTodayStr(),
    displayDate: getTodayDisplay(),
    startTime: '08:00 AM',
    endTime: '11:59 PM',
    timeRange: '08:00 AM – 11:59 PM',
    duration: 120,
    durationMinutes: 120,
    durationText: '2 hours',
    totalMarks: 60,
    passMark: 20,
    isSubmitted: false,
    questions: [
      {
        number: 1,
        type: 'MCQ',
        questionText: 'Solve the linear equation: 2 + 2 = ?',
        options: ['1', '2', '3', '4'],
        answer: 'D',
        marks: 20
      },
      {
        number: 2,
        type: 'True/False',
        questionText: '3 * 3 = 9',
        options: ['True', 'False'],
        answer: 'True',
        marks: 20
      },
      {
        number: 3,
        type: 'Fill in the Blank',
        questionText: 'Calculate: 15 / 3 =',
        answer: '5',
        marks: 20
      }
    ]
  },
  {
    _id: 'mock-history-today-expired',
    title: 'History',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'History',
    teacherName: 'Kamala Perera',
    date: getTodayStr(),
    displayDate: getTodayDisplay(),
    startTime: '06:00 AM',
    endTime: '08:00 AM',
    timeRange: '06:00 AM – 08:00 AM',
    duration: 60,
    durationMinutes: 60,
    durationText: '1 hour',
    totalMarks: 40,
    passMark: 20,
    isSubmitted: false,
    questions: []
  },
  {
    _id: 'mock-maths-nov10',
    title: 'Maths',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'Mathematics',
    teacherName: 'Kamala Perera',
    date: '2026-11-10',
    displayDate: '10 Nov 2026',
    startTime: '08:00 AM',
    endTime: '10:00 AM',
    timeRange: '08:00 AM – 10:00 AM',
    duration: 120,
    durationMinutes: 120,
    durationText: '2 hours',
    totalMarks: 60,
    passMark: 20,
    isSubmitted: false,
    questions: []
  },
  {
    _id: 'mock-maths-1',
    title: 'Maths',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'Mathematics',
    teacherName: 'Kamala Perera',
    status: 'Expired',
    date: '2026-11-11',
    displayDate: '11 Nov 2026',
    startTime: '10:00 AM',
    endTime: '12:00 PM',
    timeRange: '10:00 AM – 12:00 PM',
    duration: 120,
    durationMinutes: 120,
    durationText: '2 hours',
    totalMarks: 60,
    passMark: 20,
    isSubmitted: false,
    questions: [
      {
        number: 1,
        type: 'MCQ',
        questionText: 'Solve the linear equation: 2 + 2 = ?',
        options: ['1', '2', '3', '4'],
        answer: 'D',
        marks: 20
      },
      {
        number: 2,
        type: 'True/False',
        questionText: '3 * 3 = 9',
        options: ['True', 'False'],
        answer: 'True',
        marks: 20
      },
      {
        number: 3,
        type: 'Fill in the Blank',
        questionText: 'Calculate: 15 / 3 =',
        answer: '5',
        marks: 20
      }
    ]
  },
  {
    _id: 'mock-maths-2',
    title: 'maths',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'Mathematics',
    teacherName: 'Kamala Perera',
    status: 'Submitted',
    date: null,
    displayDate: 'Not scheduled',
    startTime: '10:52 AM',
    endTime: '10:57 AM',
    timeRange: '10:52 AM – 10:57 AM',
    duration: 5,
    durationMinutes: 5,
    durationText: '5 min',
    totalMarks: 1,
    passMark: 10,
    isSubmitted: true,
    score: {
      earned: 0,
      total: 1,
      percentage: 0
    },
    submission: {
      earnedMarks: 0,
      totalMarks: 1,
      percentage: 0,
      submittedAt: '2026-11-11T10:57:00',
      answers: [
        {
          questionNumber: 1,
          questionText: '2 + 2 =',
          studentAnswer: '3',
          correctAnswer: '4',
          earnedMarks: 0,
          isCorrect: false
        }
      ]
    },
    questions: [
      {
        number: 1,
        type: 'Short Answer',
        questionText: '2 + 2 =',
        answer: '4',
        marks: 1
      }
    ]
  },
  {
    _id: 'mock-science-3',
    title: 'Science',
    examType: '2nd term test',
    grade: 'Grade 9',
    subject: 'Science',
    teacherName: 'Sunil Weerasinghe',
    status: 'Available',
    date: '2026-11-20',
    displayDate: '20 Nov 2026',
    startTime: '08:30 AM',
    endTime: '10:00 AM',
    timeRange: '08:30 AM – 10:00 AM',
    duration: 90,
    durationMinutes: 90,
    durationText: '1 h 30 min',
    totalMarks: 50,
    passMark: 25,
    isSubmitted: false,
    questions: [
      {
        number: 1,
        type: 'MCQ',
        questionText: 'Which planet is known as the Red Planet?',
        options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
        answer: 'B',
        marks: 25
      },
      {
        number: 2,
        type: 'True/False',
        questionText: 'Water freezes at 0 degrees Celsius.',
        options: ['True', 'False'],
        answer: 'True',
        marks: 25
      }
    ]
  },
  {
    _id: 'mock-english-4',
    title: 'English',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'English',
    teacherName: 'Anoma Silva',
    status: 'Submitted',
    date: '2026-10-28',
    displayDate: '28 Oct 2026',
    startTime: '09:00 AM',
    endTime: '10:00 AM',
    timeRange: '09:00 AM – 10:00 AM',
    duration: 60,
    durationMinutes: 60,
    durationText: '1 hour',
    totalMarks: 40,
    passMark: 20,
    isSubmitted: true,
    score: {
      earned: 32,
      total: 40,
      percentage: 80
    },
    submission: {
      earnedMarks: 32,
      totalMarks: 40,
      percentage: 80,
      submittedAt: '2026-10-28T10:00:00',
      answers: [
        {
          questionNumber: 1,
          questionText: 'Choose the correct synonym for "Benevolent".',
          studentAnswer: 'Kind',
          correctAnswer: 'Kind',
          earnedMarks: 20,
          isCorrect: true
        },
        {
          questionNumber: 2,
          questionText: 'Write the past tense of "run".',
          studentAnswer: 'Ran',
          correctAnswer: 'Ran',
          earnedMarks: 12,
          isCorrect: true
        }
      ]
    }
  },
  {
    _id: 'mock-history-5',
    title: 'History',
    examType: '1st term test',
    grade: 'Grade 9',
    subject: 'History',
    teacherName: 'Kamala Perera',
    status: 'Expired',
    isExpired: true,
    isSubmitted: false,
    date: '2026-11-05',
    displayDate: '05 Nov 2026',
    startTime: '08:00 AM',
    endTime: '09:00 AM',
    timeRange: '08:00 AM – 09:00 AM',
    duration: 60,
    durationMinutes: 60,
    durationText: '1 hour',
    totalMarks: 40,
    passMark: 20,
    questions: []
  }
];

// Helper to determine if a past submission was made before this paper was rescheduled
export const isSubmissionStaleDueToReschedule = (paper, sub) => {
  if (!paper || !sub) return false;
  const subTime = new Date(sub.submittedAt || sub.createdAt || sub.date || 0).getTime();
  if (!subTime || isNaN(subTime)) return false;

  // 1. If paper was updated after this submission was recorded (with 30s buffer)
  if (paper.updatedAt) {
    const paperUpdateTime = new Date(paper.updatedAt).getTime();
    if (!isNaN(paperUpdateTime) && paperUpdateTime > subTime + 30000) {
      return true;
    }
  }

  // 2. If paper's scheduled date is later than submission calendar date
  if (paper.date) {
    const paperDate = new Date(paper.date);
    const subDate = new Date(subTime);
    if (!isNaN(paperDate.getTime())) {
      const paperDay = new Date(paperDate.getFullYear(), paperDate.getMonth(), paperDate.getDate()).getTime();
      const subDay = new Date(subDate.getFullYear(), subDate.getMonth(), subDate.getDate()).getTime();
      if (paperDay > subDay) {
        return true;
      }
      // If same calendar day, check if scheduled start time is after submission time
      if (paperDay === subDay && paper.startTime) {
        const startTimeObj = parseStartTimeToDate(paperDate, paper.startTime, paper.timeRange);
        if (startTimeObj && startTimeObj.getTime() > subTime + 30000) {
          return true;
        }
      }
    }
  }

  return false;
};

// Helper to match a paper with a submission record
const matchPaperWithSubmission = (paper, submissionsList) => {
  if (!paper || !Array.isArray(submissionsList)) return null;
  const pId = String(paper._id || paper.id || '').trim().toLowerCase();
  const pTitle = String(paper.title || '').trim().toLowerCase();
  const pSubj = String(paper.subject || '').trim().toLowerCase();

  return submissionsList.find(sub => {
    if (!sub) return false;

    // Past submission from prior schedule must not match rescheduled paper
    if (isSubmissionStaleDueToReschedule(paper, sub)) {
      return false;
    }

    const subExamId = String(typeof sub.examPaperId === 'object' ? sub.examPaperId?._id : (sub.examPaperId || '')).trim().toLowerCase();
    if (subExamId && pId && subExamId === pId) return true;

    const sTitle = String(sub.paperTitle || sub.title || '').trim().toLowerCase();
    const sSubj = String(sub.subject || sub.courseTitle || '').trim().toLowerCase();
    if (pTitle && sTitle && pTitle === sTitle) {
      if (!pSubj || !sSubj || pSubj === sSubj) {
        return true;
      }
    }
    return false;
  }) || null;
};

// Helper to load initially merged mock papers from local storage
const loadInitialMockPapers = () => {
  try {
    let localSaved = [];
    let localOnline = [];
    try {
      localSaved = JSON.parse(localStorage.getItem('student_submitted_papers') || '[]');
    } catch {}
    try {
      localOnline = JSON.parse(localStorage.getItem('student_online_exam_submissions') || '[]');
    } catch {}

    const allLocal = [...localSaved, ...localOnline];
    if (allLocal.length === 0) return INITIAL_MOCK_PAPERS;

    return INITIAL_MOCK_PAPERS.map(paper => {
      if (paper.isSubmitted) return paper;
      const match = matchPaperWithSubmission(paper, allLocal);
      if (match) {
        const earned = Number(match.earnedMarks ?? match.score?.earned ?? match.score ?? match.mark ?? 0);
        const total = Number(match.totalMarks ?? match.score?.total ?? match.maxScore ?? paper.totalMarks ?? 60);
        const percentage = Number(match.percentage ?? match.score?.percentage ?? (total > 0 ? Math.round((earned / total) * 100) : 0));
        return {
          ...paper,
          isSubmitted: true,
          status: 'Submitted',
          score: { earned, total, percentage },
          submission: match
        };
      }
      return paper;
    });
  } catch (err) {
    console.error('Error loading initial mock papers:', err);
    return INITIAL_MOCK_PAPERS;
  }
};

// ─── Normalize Backend Paper to Student Portal Schema ────────────────────────
export const normalizeBackendPaper = (rawPaper) => {
  if (!rawPaper) return null;
  const p = { ...rawPaper };
  const id = p._id || p.id;
  const title = p.title || 'Untitled Exam Paper';
  const subject = typeof p.subjectId === 'object' ? (p.subjectId?.name || p.subject || 'General') : (p.subject || 'General');
  const teacherName = p.teacherName || (typeof p.subjectId === 'object' && p.subjectId?.conductedBy?.name) || 'Academic Staff';
  const grade = p.grade || 'All Grades';
  const examType = p.examType || 'Term Test';
  const status = p.status || 'Published';

  // Date parsing & display
  let dateStr = '';
  let displayDateStr = 'Not scheduled';
  if (p.date) {
    try {
      const dObj = new Date(p.date);
      if (!isNaN(dObj.getTime())) {
        const y = dObj.getFullYear();
        const m = String(dObj.getMonth() + 1).padStart(2, '0');
        const day = String(dObj.getDate()).padStart(2, '0');
        dateStr = `${y}-${m}-${day}`;
        displayDateStr = dObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      } else {
        dateStr = String(p.date);
        displayDateStr = String(p.date);
      }
    } catch {
      dateStr = String(p.date);
    }
  }

  // Time formatting
  const formatTimeStr = (t) => {
    if (!t) return '';
    const m = String(t).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!m) return t;
    let h = parseInt(m[1], 10);
    const min = m[2];
    const mod = m[3];
    if (mod) return `${h}:${min} ${mod.toUpperCase()}`;
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${min} ${period}`;
  };

  const startTimeFmt = formatTimeStr(p.startTime);
  const endTimeFmt = formatTimeStr(p.endTime);
  const timeRange = (startTimeFmt && endTimeFmt)
    ? `${startTimeFmt} – ${endTimeFmt}`
    : (startTimeFmt || endTimeFmt || 'Flexible timing');

  const durationMin = parseInt(p.duration, 10) || 60;
  const durationText = durationMin >= 60
    ? `${Math.floor(durationMin / 60)} hour${Math.floor(durationMin / 60) > 1 ? 's' : ''}${durationMin % 60 ? ` ${durationMin % 60} mins` : ''}`
    : `${durationMin} mins`;

  // Questions
  const questions = (Array.isArray(p.questions) ? p.questions : []).map((q, idx) => ({
    number: q.number || idx + 1,
    type: q.type || 'MCQ',
    questionText: q.questionText || '',
    options: Array.isArray(q.options) && q.options.length > 0 ? q.options : ['A', 'B', 'C', 'D'],
    answer: q.answer || '',
    marks: Number(q.marks) || 1
  }));

  const computedTotalMarks = p.totalMarks ?? questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  return {
    ...p,
    _id: id,
    id: id,
    title,
    subject,
    teacherName,
    grade,
    examType,
    status,
    date: dateStr,
    displayDate: displayDateStr,
    startTime: startTimeFmt,
    endTime: endTimeFmt,
    timeRange,
    duration: durationMin,
    durationMinutes: durationMin,
    durationText,
    totalMarks: computedTotalMarks || 60,
    passMark: Number(p.passMark) || 0,
    instructions: p.instructions || '',
    questions,
    isSubmitted: false,
    isExpired: false
  };
};

export default function ExamPapersPage() {
  const { studentUser = {}, showToast, recordOnlineExamSubmission, paperSubmissions = [] } = useStudent() || {};
  const { instituteName, logoUrl } = useSettings() || {};

  // Mock & backend papers state (initialized with cache, then updated with live backend papers)
  const [mockPapers, setMockPapers] = useState(loadInitialMockPapers);
  const [loadingPapers, setLoadingPapers] = useState(false);

  const [activePaper, setActivePaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isTimeExpired, setIsTimeExpired] = useState(false);
  const [score, setScore] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [timerRef, setTimerRef] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [viewingPastSubmission, setViewingPastSubmission] = useState(null);
  const answersRef = useRef({});

  // Online Exam Sitting States
  const [flaggedQuestions, setFlaggedQuestions] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Anti-Cheat Protection States (Tab switch monitoring & warnings)
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showAntiCheatModal, setShowAntiCheatModal] = useState(false);
  const [antiCheatWarningData, setAntiCheatWarningData] = useState(null);
  const [antiCheatLogs, setAntiCheatLogs] = useState([]);
  const [wasCheatingTerminated, setWasCheatingTerminated] = useState(false);
  const lastTabSwitchTriggerRef = useRef(0);
  const tabLeftTimeRef = useRef(0);
  const MAX_TAB_SWITCH_LIMIT = 1;

  // Sound generator using Web Audio API for Anti-Cheat alert beep
  const playAntiCheatBeep = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(520, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch (e) {}
  };

  const triggerAntiCheatViolation = (reason = 'Tab switch detected') => {
    const now = Date.now();
    // Debounce to prevent multiple triggers for the same switch (e.g. blur + visibilitychange)
    if (now - lastTabSwitchTriggerRef.current < 2500) return;
    lastTabSwitchTriggerRef.current = now;

    playAntiCheatBeep();

    setTabSwitchCount((prevCount) => {
      const newCount = prevCount + 1;
      const remaining = 0;
      const isFinal = true;
      const timeStr = new Date().toLocaleTimeString();
      const logEntry = `Violation: Tab switch detected at ${timeStr} (${reason}) - Zero Tolerance Exam Termination`;

      setAntiCheatLogs((logs) => [...logs, logEntry]);

      setAntiCheatWarningData({
        violationNumber: newCount,
        maxLimit: 1,
        remaining: 0,
        isFinal: true,
        reason,
        time: timeStr
      });
      setShowAntiCheatModal(true);
      setWasCheatingTerminated(true);

      if (showToast) {
        showToast(
          '🚨 Anti-Cheat: Tab switch detected! Your exam has been terminated and submitted automatically.',
          'error'
        );
      }

      setTimeout(() => {
        doSubmit(activePaper, answersRef.current, false, true, newCount);
      }, 2000);

      return newCount;
    });
  };

  // Anti-Cheat: Event Listeners for visibilitychange, blur/focus, and key combinations
  useEffect(() => {
    if (!activePaper || submitted) return;

    const handleVisibilityChange = () => {
      if (!activePaper || submitted || submitting) return;
      if (document.hidden || document.visibilityState === 'hidden') {
        tabLeftTimeRef.current = Date.now();
      } else {
        triggerAntiCheatViolation('Tab switched or browser minimized');
      }
    };

    const handleWindowBlur = () => {
      if (!activePaper || submitted || submitting) return;
      tabLeftTimeRef.current = Date.now();
    };

    const handleWindowFocus = () => {
      if (!activePaper || submitted || submitting) return;
      if (tabLeftTimeRef.current && Date.now() - tabLeftTimeRef.current > 400) {
        triggerAntiCheatViolation('Window lost focus / switched application');
      }
    };

    const handleAntiCheatKeys = (e) => {
      if (!activePaper || submitted) return;
      if (
        (e.ctrlKey && ['c', 'v', 'u', 's', 'a', 'p'].includes(e.key.toLowerCase())) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        if (showToast) {
          showToast('Copying, pasting, and inspector shortcuts are disabled during the examination.', 'warning');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('keydown', handleAntiCheatKeys);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('keydown', handleAntiCheatKeys);
    };
  }, [activePaper, submitted, submitting]);

  // Lock portal navigation (Back button, reload, close window) during active exam
  useEffect(() => {
    if (!activePaper || submitted) return;

    // 1. Warn on page reload or close
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Your exam paper is in progress! If you leave, your remaining time will continue counting down.';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // 2. Prevent browser back button navigation via history trap
    window.history.pushState({ inExam: true }, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState({ inExam: true }, '', window.location.href);
      if (showToast) {
        showToast('⚠️ Navigation is locked during an active exam paper! Please submit your paper using "Submit paper".', 'error');
      }
    };
    window.addEventListener('popstate', handlePopState);

    // 3. Lock background body scrolling so only the exam sitting scrolls
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      document.body.style.overflow = origOverflow;
    };
  }, [activePaper, submitted, showToast]);

  // Real-time synchronization of ongoing exam session to localStorage
  useEffect(() => {
    if (!activePaper || submitted) return;
    try {
      const raw = localStorage.getItem('student_ongoing_exam_session');
      if (raw) {
        const cur = JSON.parse(raw);
        cur.answers = answers;
        cur.flaggedQuestions = flaggedQuestions;
        cur.currentQuestionIndex = currentQuestionIndex;
        cur.tabSwitchCount = tabSwitchCount;
        cur.antiCheatLogs = antiCheatLogs;
        localStorage.setItem('student_ongoing_exam_session', JSON.stringify(cur));
      }
    } catch (e) {}
  }, [answers, flaggedQuestions, currentQuestionIndex, tabSwitchCount, antiCheatLogs, activePaper, submitted]);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showConfirmModal) {
        setShowConfirmModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showConfirmModal]);

  // Filter states
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterExamType, setFilterExamType] = useState('All');
  const [filterMonth, setFilterMonth] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Live timer interval to automatically refresh paper availability and expiration as time passes
  const [, setClockTicker] = useState(0);
  useEffect(() => {
    const ticker = setInterval(() => {
      setClockTicker((prev) => prev + 1);
    }, 10000); // Check every 10 seconds
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // ── Fetch live exam papers from backend and merge with submissions ─────────────
  const fetchLivePapers = async () => {
    setLoadingPapers(true);
    const studentId = studentUser?.studentId || studentUser?.email || studentUser?._id || 'ID0001';

    try {
      // 1. Fetch papers for student
      let rawBackendPapers = [];
      try {
        const res = await fetch(`${API_CONFIG.API_URL}/exam-papers/for-student/${encodeURIComponent(studentId)}`);
        const json = await res.json();
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          rawBackendPapers = [...json.data];
        }
      } catch (err) {
        console.warn('Could not fetch papers for student endpoint:', err);
      }

      // Also query general exam-papers endpoint to ensure ALL published papers are available to students
      try {
        const resAll = await fetch(`${API_CONFIG.API_URL}/exam-papers`);
        const jsonAll = await resAll.json();
        if (jsonAll?.success && Array.isArray(jsonAll.data)) {
          const publishedGeneral = jsonAll.data.filter(
            p => String(p.status || '').toLowerCase() === 'published'
          );
          const existingIds = new Set(rawBackendPapers.map(p => String(p._id || p.id)));
          publishedGeneral.forEach(p => {
            const pId = String(p._id || p.id);
            if (!existingIds.has(pId)) {
              rawBackendPapers.push(p);
              existingIds.add(pId);
            }
          });
        }
      } catch (err) {
        console.warn('Could not fetch general exam-papers:', err);
      }

      // 2. Fetch submissions
      let backendSubmissions = [];
      try {
        const subRes = await fetch(`${API_CONFIG.API_URL}/exam-submissions/student/${encodeURIComponent(studentId)}`);
        const subJson = await subRes.json();
        if (subJson?.success && Array.isArray(subJson.data)) {
          backendSubmissions = subJson.data;
        }
      } catch (err) {
        console.warn('Could not fetch backend exam submissions:', err);
      }

      let localSaved = [];
      let localOnline = [];
      try {
        localSaved = JSON.parse(localStorage.getItem('student_submitted_papers') || '[]');
      } catch {}
      try {
        localOnline = JSON.parse(localStorage.getItem('student_online_exam_submissions') || '[]');
      } catch {}

      const allSubmissions = [
        ...backendSubmissions,
        ...(paperSubmissions || []),
        ...localSaved,
        ...localOnline
      ];

      // 3. Normalize backend papers
      const normalizedBackend = rawBackendPapers.map(normalizeBackendPaper).filter(Boolean);

      // Clean up stale ongoing session from localStorage if paper was rescheduled
      try {
        const rawOngoing = localStorage.getItem('student_ongoing_exam_session');
        if (rawOngoing) {
          const ongoing = JSON.parse(rawOngoing);
          const matchedPaper = normalizedBackend.find(
            p => String(p._id || p.id) === String(ongoing?.paperId) ||
                 (p.title === ongoing?.paper?.title && p.subject === ongoing?.paper?.subject)
          );
          if (matchedPaper) {
            const paperUpdateTime = matchedPaper.updatedAt ? new Date(matchedPaper.updatedAt).getTime() : 0;
            if (paperUpdateTime > (ongoing.startedAt || 0) + 30000) {
              localStorage.removeItem('student_ongoing_exam_session');
            }
          }
        }
      } catch (e) {}

      // Clean up stale submissions from local storage for rescheduled papers
      try {
        let changedSaved = false;
        let changedOnline = false;
        normalizedBackend.forEach(paper => {
          if (paper.updatedAt || paper.date) {
            const prevSavedLen = localSaved.length;
            localSaved = localSaved.filter(sub => {
              const subId = typeof sub.examPaperId === 'object' ? sub.examPaperId?._id : sub.examPaperId;
              if (String(subId) === String(paper._id) || (sub.paperTitle === paper.title && sub.subject === paper.subject)) {
                return !isSubmissionStaleDueToReschedule(paper, sub);
              }
              return true;
            });
            if (localSaved.length !== prevSavedLen) changedSaved = true;

            const prevOnlineLen = localOnline.length;
            localOnline = localOnline.filter(sub => {
              const subId = typeof sub.examPaperId === 'object' ? sub.examPaperId?._id : sub.examPaperId;
              if (String(subId) === String(paper._id) || (sub.paperTitle === paper.title && sub.subject === paper.subject)) {
                return !isSubmissionStaleDueToReschedule(paper, sub);
              }
              return true;
            });
            if (localOnline.length !== prevOnlineLen) changedOnline = true;
          }
        });
        if (changedSaved) {
          localStorage.setItem('student_submitted_papers', JSON.stringify(localSaved));
        }
        if (changedOnline) {
          localStorage.setItem('student_online_exam_submissions', JSON.stringify(localOnline));
        }
      } catch (e) {}

      // Merge backend papers with initial mock papers (backend papers take precedence)
      let combined = [];
      if (normalizedBackend.length > 0) {
        const existingKeys = new Set(
          normalizedBackend.map(p => `${(p.title || '').trim().toLowerCase()}_${(p.subject || '').trim().toLowerCase()}`)
        );
        const nonConflictingMock = INITIAL_MOCK_PAPERS.filter(
          mp => !existingKeys.has(`${(mp.title || '').trim().toLowerCase()}_${(mp.subject || '').trim().toLowerCase()}`)
        );
        combined = [...normalizedBackend, ...nonConflictingMock];
      } else {
        combined = [...INITIAL_MOCK_PAPERS];
      }

      // 4. Attach submissions
      const mergedWithSubmissions = combined.map(paper => {
        const match = matchPaperWithSubmission(paper, allSubmissions);
        if (match) {
          const earned = Number(match.earnedMarks ?? match.score?.earned ?? match.score ?? match.mark ?? 0);
          const total = Number(match.totalMarks ?? match.score?.total ?? match.maxScore ?? paper.totalMarks ?? 60);
          const percentage = Number(match.percentage ?? match.score?.percentage ?? (total > 0 ? Math.round((earned / total) * 100) : 0));
          return {
            ...paper,
            isSubmitted: true,
            status: 'Submitted',
            score: { earned, total, percentage },
            submission: match
          };
        }
        return paper;
      });

      setMockPapers(mergedWithSubmissions);
    } catch (err) {
      console.error('Error fetching live papers:', err);
    } finally {
      setLoadingPapers(false);
    }
  };

  useEffect(() => {
    fetchLivePapers();
    // Poll every 10 seconds so freshly published papers appear automatically
    const poller = setInterval(() => {
      fetchLivePapers();
    }, 10000);
    return () => clearInterval(poller);
  }, [studentUser, paperSubmissions]);

  // Window focus listener: refetch automatically when student tab gains focus
  useEffect(() => {
    const handleFocus = () => {
      fetchLivePapers();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [studentUser]);

  // Sync any pre-submitted online papers to student results
  useEffect(() => {
    if (typeof recordOnlineExamSubmission === 'function') {
      mockPapers.forEach((p) => {
        if (p.isSubmitted && p.submission) {
          recordOnlineExamSubmission({
            examPaperId: p._id,
            paperTitle: p.title,
            subject: p.subject,
            grade: p.grade,
            examType: p.examType,
            teacherName: p.teacherName,
            totalMarks: p.totalMarks || p.submission.totalMarks,
            earnedMarks: p.submission.earnedMarks ?? p.score?.earned ?? 0,
            submittedAt: p.submission.submittedAt || p.date,
            type: 'Online'
          });
        }
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const formatTimeDisplay = (timeStr) => {
    if (!timeStr) return '';
    const s = String(timeStr).trim();
    const match = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return timeStr;
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const modifier = match[3] ? match[3].toUpperCase() : null;
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    const period = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    const minsStr = minutes < 10 ? `0${minutes}` : minutes;
    return `${h12}:${minsStr} ${period}`;
  };

  const formatDuration = (minutes, isShort = false) => {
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

  const formatDate = (d) => {
    if (!d) return 'Not scheduled';
    try {
      const date = new Date(d);
      if (isNaN(date.getTime())) return String(d);
      return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return String(d || 'Not scheduled');
    }
  };

  // Helper to download paper in official real exam structure
  const handleDownloadPaperPdf = (paper, submission = null) => {
    try {
      if (!submission && !paper?.submission) {
        openPrintableExamPaper(paper, { instituteName: instituteName || 'Educo School', logoUrl });
        if (showToast) {
          showToast('Printable Exam Question Paper preview opened.', 'success');
        }
        return;
      }

      downloadExamPaperPdf({
        paper: paper || {},
        submission: submission || paper?.submission || null,
        studentUser: studentUser || { name: 'Shenal Perera', grade: 'Grade 9', studentId: 'ID0001' },
        instituteName: instituteName || 'Educo School',
        logoUrl
      });
      if (showToast) {
        showToast('Official Exam Paper PDF generated and downloaded successfully.', 'success');
      }
    } catch (err) {
      console.error('Download paper PDF error:', err);
      if (showToast) {
        showToast('Could not download paper PDF: ' + err.message, 'error');
      }
    }
  };

  // ── Start attempt ──────────────────────────────────────────
  const startAttempt = (paper) => {
    if (paper.isSubmitted) {
      if (showToast) {
        showToast('You have already submitted this exam paper. Multiple attempts are not permitted.', 'warning');
      }
      setViewingPastSubmission(paper.submission);
      return;
    }

    // Check if an ongoing exam session exists for another paper
    try {
      const ongoingRaw = localStorage.getItem('student_ongoing_exam_session');
      if (ongoingRaw) {
        const ongoing = JSON.parse(ongoingRaw);
        const curPaperId = String(paper._id || paper.id || paper.title);
        if (ongoing?.paperId && String(ongoing.paperId) !== curPaperId) {
          if (showToast) {
            showToast(`You already have an active exam in progress (${ongoing.paper?.title || 'Another paper'}). Please submit that exam before starting a new one.`, 'error');
          }
          return;
        }
      }
    } catch (e) {}

    const { isExpired } = checkPaperExpiration(paper);
    if (isExpired) {
      if (showToast) {
        showToast('This exam paper attempt time and date have passed and it has expired.', 'error');
      }
      return;
    }

    const { isUpcoming } = checkPaperAvailability(paper);
    if (isUpcoming) {
      if (showToast) {
        const timeFmt = paper.startTime || (paper.timeRange ? paper.timeRange.split(/[–\-—]/)[0].trim() : '');
        const dateFmt = paper.displayDate || (paper.date ? formatDate(paper.date) : 'the scheduled date');
        showToast(
          `This exam has not started yet. You can attempt it starting at ${timeFmt || 'the scheduled time'}${dateFmt ? ` on ${dateFmt}` : ''}.`,
          'warning'
        );
      }
      return;
    }

    let totalSeconds = (paper.durationMinutes || paper.duration || 60) * 60;
    let initialAnswers = {};
    let initialFlags = {};
    let initialQIndex = 0;
    let initialSwitchCount = 0;
    let initialLogs = [];
    let effectivePaper = paper;

    // Check if resuming this same paper's ongoing session
    try {
      const ongoingRaw = localStorage.getItem('student_ongoing_exam_session');
      if (ongoingRaw) {
        const ongoing = JSON.parse(ongoingRaw);
        const curPaperId = String(paper._id || paper.id || paper.title);
        if (ongoing?.paperId && String(ongoing.paperId) === curPaperId) {
          // If the paper was rescheduled after this session was started, purge old session
          const paperUpdateTime = paper?.updatedAt ? new Date(paper.updatedAt).getTime() : 0;
          if (paperUpdateTime > (ongoing.startedAt || 0) + 30000) {
            localStorage.removeItem('student_ongoing_exam_session');
          } else if (ongoing.expiresAt) {
            const rem = Math.floor((ongoing.expiresAt - Date.now()) / 1000);
            if (rem > 0) {
              totalSeconds = rem;
              initialAnswers = ongoing.answers || {};
              initialFlags = ongoing.flaggedQuestions || {};
              initialQIndex = ongoing.currentQuestionIndex || 0;
              initialSwitchCount = ongoing.tabSwitchCount || 0;
              initialLogs = ongoing.antiCheatLogs || [];
              if (ongoing.paper?.questions && ongoing.paper.questions.length > 0) {
                effectivePaper = ongoing.paper;
              }
            }
          }
        }
      }
    } catch (e) {}

    // If starting fresh (not resuming an ongoing session with preserved questions), randomize question sequence & MCQ options
    if (effectivePaper === paper || !effectivePaper.isShuffled) {
      effectivePaper = randomizeExamPaper(paper);
    }

    setActivePaper(effectivePaper);
    setAnswers(initialAnswers);
    answersRef.current = initialAnswers;
    setFlaggedQuestions(initialFlags);
    setCurrentQuestionIndex(initialQIndex);
    setShowConfirmModal(false);
    setSubmitted(false);
    setIsTimeExpired(false);
    setScore(null);
    setSubmitting(false);
    setSubmitError('');
    setViewingPastSubmission(null);

    // Reset or restore Anti-Cheat states on attempt start
    setTabSwitchCount(initialSwitchCount);
    setShowAntiCheatModal(false);
    setAntiCheatWarningData(null);
    setAntiCheatLogs(initialLogs);
    setWasCheatingTerminated(false);
    lastTabSwitchTriggerRef.current = Date.now() + 2000; // 2s grace period on opening paper
    tabLeftTimeRef.current = 0;

    setTimeLeft(totalSeconds);

    // Save session in localStorage with exact expiry timestamp (timer cannot restart)
    try {
      const sessionData = {
        paperId: String(effectivePaper._id || effectivePaper.id || effectivePaper.title),
        paper: effectivePaper,
        startedAt: Date.now(),
        expiresAt: Date.now() + totalSeconds * 1000,
        initialDurationSeconds: totalSeconds,
        answers: initialAnswers,
        flaggedQuestions: initialFlags,
        currentQuestionIndex: initialQIndex,
        tabSwitchCount: initialSwitchCount,
        antiCheatLogs: initialLogs
      };
      localStorage.setItem('student_ongoing_exam_session', JSON.stringify(sessionData));
    } catch (e) {
      console.warn('Could not store ongoing session in localStorage:', e);
    }

    if (timerRef) clearInterval(timerRef);
    const ref = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(ref);
          if (showToast) {
            showToast('Time duration expired! Your paper has been submitted automatically.', 'warning');
          }
          doSubmit(effectivePaper, answersRef.current, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setTimerRef(ref);
  };

  // ── Core submit logic (also called on auto-submit & anti-cheat auto-submit) ──
  const doSubmit = (paper, currentAnswers, wasExpired = false, wasCheating = false, finalSwitchCount = null) => {
    if (submitting || submitted) return;
    if (timerRef) clearInterval(timerRef);
    setSubmitting(true);
    setSubmitError('');
    setShowAntiCheatModal(false);

    setTimeout(() => {
      setSubmitted(true);
      setIsTimeExpired(wasExpired);
      const isCheatingTermination = wasCheating || wasCheatingTerminated;
      if (isCheatingTermination) {
        setWasCheatingTerminated(true);
      }

      // Auto-grade question answers with support for shuffled questions and randomized MCQ options
      let total = 0;
      let earned = 0;
      const evaluatedAnswers = [];

      (paper.questions || []).forEach((q, idx) => {
        const qMarks = Number(q.marks) || 1;
        total += qMarks;
        const studentAns = (currentAnswers[idx] != null ? String(currentAnswers[idx]) : '').trim();
        const correctAns = (q.answer != null ? String(q.answer) : '').trim();
        const correctText = (q.correctText != null ? String(q.correctText) : '').trim();

        let isCorrect = false;
        if (correctAns || correctText) {
          if (q.type === 'MCQ' || q.type === 'True/False') {
            // 1. Direct letter or text match (e.g. studentAns === correctAns)
            isCorrect = studentAns.toLowerCase() === correctAns.toLowerCase();

            // 2. Check letter index in current shuffled options
            if (!isCorrect && q.options && Array.isArray(q.options)) {
              const letterIndex = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(studentAns.toUpperCase());
              if (letterIndex >= 0 && q.options[letterIndex]) {
                const chosenOptionText = String(q.options[letterIndex]).trim().toLowerCase();
                if (correctText && chosenOptionText === correctText.toLowerCase()) {
                  isCorrect = true;
                }
              }
              const correctLetter = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(correctAns.toUpperCase());
              if (correctLetter >= 0 && q.options[correctLetter]) {
                isCorrect = isCorrect || (studentAns.toLowerCase() === String(q.options[correctLetter]).trim().toLowerCase());
              }
            }

            // 3. Direct match against canonical correct option text
            if (!isCorrect && correctText && studentAns.toLowerCase() === correctText.toLowerCase()) {
              isCorrect = true;
            }
          } else {
            isCorrect = studentAns.toLowerCase() === correctAns.toLowerCase() ||
                        (correctText && studentAns.toLowerCase() === correctText.toLowerCase());
          }
        } else {
          isCorrect = studentAns.length > 0;
        }

        if (isCorrect) {
          earned += qMarks;
        }

        evaluatedAnswers.push({
          questionNumber: idx + 1,
          originalNumber: q.originalNumber || idx + 1,
          questionText: q.questionText || `Question ${idx + 1}`,
          questionType: q.type || 'MCQ',
          studentAnswer: studentAns,
          correctAnswer: correctAns,
          correctOptionText: correctText,
          isCorrect,
          earnedMarks: isCorrect ? qMarks : 0,
          totalMarks: qMarks
        });
      });

      if (total === 0) {
        total = Number(paper.totalMarks) || 100;
        earned = Number(paper.totalMarks) || 100;
      }
      const percentage = total > 0 ? Math.round((earned / total) * 100) : 0;
      const passed = earned >= (paper.passMark || 0);
      const resScore = { earned, total, percentage, passed, passMark: paper.passMark, wasTerminatedForCheating: isCheatingTermination };
      setScore(resScore);

      const submissionDate = new Date().toISOString();
      const resolvedTabSwitchCount = finalSwitchCount !== null ? finalSwitchCount : tabSwitchCount;
      const subPayload = {
        examPaperId: paper._id,
        paperTitle: paper.title,
        subject: paper.subject,
        grade: paper.grade,
        examType: paper.examType,
        teacherName: paper.teacherName,
        totalMarks: total,
        earnedMarks: earned,
        percentage,
        passed,
        passMark: paper.passMark || 0,
        wasTimeExpired: wasExpired,
        wasTerminatedForCheating: isCheatingTermination,
        tabSwitchCount: resolvedTabSwitchCount,
        antiCheatFlags: antiCheatLogs,
        submittedAt: submissionDate,
        score: resScore,
        type: 'Online',
        answers: evaluatedAnswers
      };

      // Automatically register online exam result into student results engine
      if (typeof recordOnlineExamSubmission === 'function') {
        recordOnlineExamSubmission(subPayload);
      }

      // Sync to backend asynchronously if endpoint exists
      try {
        const studentId = studentUser?.studentId || studentUser?.email || studentUser?._id || 'ID0001';
        const studentName = studentUser?.name || 'Shenal Perera';
        const studentEmail = studentUser?.email || '';
        fetch(`${API_CONFIG.API_URL}/exam-submissions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            examPaperId: paper._id,
            studentId,
            studentName,
            studentEmail,
            paperTitle: paper.title,
            subject: paper.subject,
            grade: paper.grade,
            examType: paper.examType,
            teacherName: paper.teacherName,
            totalMarks: total,
            earnedMarks: earned,
            passMark: paper.passMark || 0,
            answers: evaluatedAnswers,
            questions: paper.questions,
            tabSwitchCount: resolvedTabSwitchCount,
            antiCheatFlags: antiCheatLogs,
            wasTerminatedForCheating: isCheatingTermination
          })
        }).catch(err => console.warn('Could not post online submission to backend:', err));
      } catch (err) {
        console.warn('Network error posting submission:', err);
      }

      // Persist to localStorage immediately
      try {
        let localSaved = [];
        try {
          localSaved = JSON.parse(localStorage.getItem('student_submitted_papers') || '[]');
        } catch {}
        const updatedSaved = [
          subPayload,
          ...localSaved.filter(s => {
            const sId = typeof s.examPaperId === 'object' ? s.examPaperId?._id : s.examPaperId;
            return sId !== subPayload.examPaperId && s.paperTitle !== subPayload.paperTitle;
          })
        ];
        localStorage.setItem('student_submitted_papers', JSON.stringify(updatedSaved));
      } catch (e) {
        console.warn('Could not save to localStorage:', e);
      }

      // Remove ongoing session now that paper has been submitted
      try {
        localStorage.removeItem('student_ongoing_exam_session');
      } catch (e) {}

      // Update mock list so this paper shows as submitted
      setMockPapers(prev => prev.map(p => {
        if (p._id === paper._id || (p.title === paper.title && p.subject === paper.subject)) {
          return {
            ...p,
            isSubmitted: true,
            status: 'Submitted',
            score: resScore,
            submission: subPayload
          };
        }
        return p;
      }));

      if (showToast) {
        if (isCheatingTermination) {
          showToast('Exam terminated: Maximum tab switch violations exceeded (3/3). Paper submitted for review.', 'error');
        } else if (wasExpired) {
          showToast('Time expired! Your paper has been submitted automatically.', 'warning');
        } else {
          showToast('Paper submitted successfully. Results updated in Academic Results.', 'success');
        }
      }
      setSubmitting(false);
    }, 350);
  };

  const handleSubmit = () => {
    doSubmit(activePaper, answers);
  };

  // ── Auto-Resume Ongoing Exam Session (Ensures timer continuity & blocks restarting) ──
  useEffect(() => {
    try {
      const rawSession = localStorage.getItem('student_ongoing_exam_session');
      if (!rawSession) return;
      const session = JSON.parse(rawSession);
      if (!session || !session.paper || !session.expiresAt) return;

      const now = Date.now();
      const remainingSecs = Math.floor((session.expiresAt - now) / 1000);

      if (remainingSecs <= 0) {
        // If paper was rescheduled since this session was created, discard stale session
        const pDate = session.paper?.date ? new Date(session.paper.date).getTime() : 0;
        const pUpdate = session.paper?.updatedAt ? new Date(session.paper.updatedAt).getTime() : 0;
        if (pDate > session.expiresAt || pUpdate > session.expiresAt) {
          localStorage.removeItem('student_ongoing_exam_session');
          return;
        }

        // Exam time expired while student was away!
        localStorage.removeItem('student_ongoing_exam_session');
        if (showToast) {
          showToast('Your exam time expired while you were away! The paper has been automatically submitted.', 'error');
        }
        doSubmit(session.paper, session.answers || {}, true, false);
        return;
      }

      // Resume exam with exact remaining time!
      setActivePaper(session.paper);
      setAnswers(session.answers || {});
      answersRef.current = session.answers || {};
      setFlaggedQuestions(session.flaggedQuestions || {});
      setCurrentQuestionIndex(session.currentQuestionIndex || 0);
      setSubmitted(false);
      setIsTimeExpired(false);
      setScore(null);
      setSubmitting(false);
      setTimeLeft(remainingSecs);

      // Record navigating away / reload as a violation
      const prevCount = session.tabSwitchCount || 0;
      const newCount = prevCount + 1;
      setTabSwitchCount(newCount);
      const timeStr = new Date().toLocaleTimeString();
      const logEntry = `Violation at ${timeStr} (Page reload / navigating away during active exam) - Zero Tolerance Exam Termination`;
      const updatedLogs = [...(session.antiCheatLogs || []), logEntry];
      setAntiCheatLogs(updatedLogs);

      setWasCheatingTerminated(true);
      setAntiCheatWarningData({
        violationNumber: newCount,
        maxLimit: 1,
        remaining: 0,
        isFinal: true,
        reason: 'Exam interrupted / navigating away or page reload (Tab switching strictly prohibited)',
        time: timeStr
      });
      setShowAntiCheatModal(true);
      playAntiCheatBeep();
      if (showToast) {
        showToast(
          '🚨 Anti-Cheat: Navigating away / reload detected! Exam terminated and submitted automatically.',
          'error'
        );
      }
      setTimeout(() => {
        doSubmit(session.paper, session.answers || {}, false, true, newCount);
      }, 2000);

      if (timerRef) clearInterval(timerRef);
      const ref = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(ref);
            if (showToast) {
              showToast('Time duration expired! Your paper has been submitted automatically.', 'warning');
            }
            doSubmit(session.paper, answersRef.current, true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      setTimerRef(ref);

    } catch (err) {
      console.warn('Could not restore ongoing exam session:', err);
    }
  }, []);

  const formatHHMMSS = (totalSecs) => {
    if (totalSecs === null || totalSecs === undefined || isNaN(totalSecs)) return '00:00:00';
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ── Unique Filter Options ──────────────────────────────────
  const uniqueSubjects = useMemo(() => {
    const set = new Set();
    mockPapers.forEach(p => {
      if (p?.subject) set.add(p.subject.trim());
    });
    return Array.from(set).filter(Boolean).sort();
  }, [mockPapers]);

  const uniqueExamTypes = useMemo(() => {
    const set = new Set();
    mockPapers.forEach(p => {
      if (p?.examType) set.add(p.examType.trim());
    });
    return Array.from(set).filter(Boolean).sort();
  }, [mockPapers]);

  const uniqueMonths = useMemo(() => {
    const set = new Set();
    mockPapers.forEach(p => {
      if (!p?.date && !p?.displayDate) return;
      const d = parsePaperDate(p.date, p.displayDate);
      if (!d || isNaN(d.getTime())) return;
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      set.add(`${months[d.getMonth()]} ${d.getFullYear()}`);
    });
    return Array.from(set);
  }, [mockPapers]);

  // ── Filtered Papers ────────────────────────────────────────
  const filteredExamPapers = useMemo(() => {
    return mockPapers.filter(paper => {
      if (!paper) return false;
      const paperSubject = String(paper.subject || '');
      const paperExamType = String(paper.examType || '');
      const paperTitle = String(paper.title || '');
      const paperTeacher = String(paper.teacherName || '');

      if (filterSubject !== 'All' && paperSubject.toLowerCase() !== filterSubject.toLowerCase()) return false;
      if (filterExamType !== 'All' && paperExamType.toLowerCase() !== filterExamType.toLowerCase()) return false;

      // Month Filter
      if (filterMonth !== 'All') {
        const d = parsePaperDate(paper.date, paper.displayDate);
        if (!d || isNaN(d.getTime())) return false;
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const mKey = `${months[d.getMonth()]} ${d.getFullYear()}`;
        if (mKey !== filterMonth) return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesTitle = paperTitle.toLowerCase().includes(q);
        const matchesSub = paperSubject.toLowerCase().includes(q);
        const matchesTeacher = paperTeacher.toLowerCase().includes(q);
        if (!matchesTitle && !matchesSub && !matchesTeacher) return false;
      }
      return true;
    });
  }, [mockPapers, filterSubject, filterExamType, filterMonth, searchTerm]);

  // Stat tile counts
  const totalAssignedCount = mockPapers.length;
  const toAttemptCount = mockPapers.filter(p => !p.isSubmitted && !checkPaperExpiration(p).isExpired).length;
  const submittedCount = mockPapers.filter(p => p.isSubmitted).length;

  // ── Attempt UI ─────────────────────────────────────────────
  if (activePaper) {
    const sampleFallbackQuestions = [
      {
        number: 1,
        type: 'MCQ',
        questionText: 'Solve the linear equation: 2 + 2 = ?',
        options: ['1', '2', '3', '4'],
        answer: 'D',
        marks: 20
      },
      {
        number: 2,
        type: 'True/False',
        questionText: '3 * 3 = 9',
        options: ['True', 'False'],
        answer: 'True',
        marks: 20
      },
      {
        number: 3,
        type: 'Fill in the Blank',
        questionText: 'Calculate: 15 / 3 =',
        answer: '5',
        marks: 20
      }
    ];

    const activeQuestions = Array.isArray(activePaper.questions) && activePaper.questions.length > 0
      ? activePaper.questions
      : sampleFallbackQuestions;

    const activePaperSubject = activePaper.subject || 'Mathematics';
    const activePaperExamType = activePaper.examType || '1st term test';
    const activePaperTeacher = activePaper.teacherName || 'Kamala Perera';
    const activePaperDateStr = activePaper.displayDate || (activePaper.date ? formatDate(activePaper.date) : '11 Nov 2026');

    const durMins = parseInt(activePaper.durationMinutes || activePaper.duration, 10) || 60;
    const durFormatted = activePaper.durationText || (durMins >= 60
      ? (durMins % 60 === 0 ? `${Math.floor(durMins / 60)} hour${Math.floor(durMins / 60) > 1 ? 's' : ''}` : `${Math.floor(durMins / 60)}h ${durMins % 60}m`)
      : `${durMins} minutes`);
    const activePaperDurationStr = activePaper.timeRange
      ? `${durFormatted} (${activePaper.timeRange})`
      : durFormatted;

    const totalMarks = activeQuestions.reduce((sum, q) => sum + (Number(q.marks) || 20), 0);

    const answeredCount = activeQuestions.filter((_, idx) => {
      const val = answers[idx];
      return val !== undefined && val !== null && String(val).trim() !== '';
    }).length;

    const totalQuestionsCount = activeQuestions.length;
    const unansweredCount = totalQuestionsCount - answeredCount;
    const flaggedCount = Object.keys(flaggedQuestions).filter(k => flaggedQuestions[k]).length;
    const progressPercent = totalQuestionsCount > 0 ? (answeredCount / totalQuestionsCount) * 100 : 0;

    const isTimerWarning = timeLeft !== null && timeLeft <= 600 && timeLeft > 300;
    const isTimerDanger = timeLeft !== null && timeLeft <= 300;

    const toggleFlag = (idx) => {
      setFlaggedQuestions(prev => ({
        ...prev,
        [idx]: !prev[idx]
      }));
    };

    const scrollToQuestion = (idx) => {
      setCurrentQuestionIndex(idx);
      const el = document.getElementById(`question-card-${idx}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    const handleSelectOption = (qIdx, optVal) => {
      setAnswers(prev => {
        const cur = prev[qIdx];
        if (cur === optVal || String(cur).trim().toLowerCase() === String(optVal).trim().toLowerCase()) {
          const updated = { ...prev };
          delete updated[qIdx];
          return updated;
        }
        return { ...prev, [qIdx]: optVal };
      });
    };

    const handleClearAnswer = (qIdx) => {
      setAnswers(prev => {
        const updated = { ...prev };
        delete updated[qIdx];
        return updated;
      });
    };

    const handleTextChange = (qIdx, val) => {
      setAnswers(prev => ({ ...prev, [qIdx]: val }));
    };

    const isQuestionAnswered = (idx) => {
      const ans = answers[idx];
      return ans !== undefined && ans !== null && String(ans).trim() !== '';
    };

    // After Submitting Screen
    if (submitted) {
      return (
        <div className="exam-sitting-wrapper">
          <div className="exam-submitted-overlay animate-fadeIn" style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', padding: '1.5rem' }}>
            <div className="exam-submitted-card" role="alert" aria-live="polite" style={{ maxWidth: '480px', width: '100%', borderRadius: '20px', padding: '2.5rem 2rem', textAlign: 'center', margin: 'auto' }}>
              <div className="exam-success-icon-wrap" style={{ width: '76px', height: '76px', minWidth: '76px', minHeight: '76px', maxWidth: '76px', maxHeight: '76px', borderRadius: '50%', margin: '0 auto 1.5rem auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg className="exam-success-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '38px', height: '38px', maxWidth: '38px', maxHeight: '38px', display: 'block' }}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>

              <h2 className="exam-submitted-title">Paper submitted</h2>

              {wasCheatingTerminated && (
                <div style={{
                  margin: '8px auto 14px',
                  padding: '10px 14px',
                  background: '#FEE2E2',
                  color: '#991B1B',
                  border: '1.5px solid #FCA5A5',
                  borderRadius: '10px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 2px 8px rgba(239, 68, 68, 0.15)'
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ width: 17, height: 17, flexShrink: 0 }}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>Exam Terminated: Tab switch violation detected (Zero Tolerance)</span>
                </div>
              )}

              {isTimeExpired && !wasCheatingTerminated && (
                <div style={{
                  margin: '8px auto 14px',
                  padding: '8px 14px',
                  background: '#FEE2E2',
                  color: '#991B1B',
                  border: '1px solid #FECACA',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 15, height: 15, shrink: 0 }}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>Time duration expired – Paper automatically submitted</span>
                </div>
              )}

              <p className="exam-submitted-body">
                Your answers for <strong>{activePaper.title || activePaperSubject}</strong> have been recorded.
                You answered <strong>{answeredCount}</strong> of <strong>{totalQuestionsCount}</strong> questions.
                Results will appear under Results once your teacher has marked the paper.
              </p>

              {score && (
                <div className="exam-submitted-stats">
                  <div className="stat-pill">
                    <span className="stat-pill-label">Earned</span>
                    <span className="stat-pill-value">{score.earned} / {score.total}</span>
                  </div>
                  <div className="stat-pill">
                    <span className="stat-pill-label">Percentage</span>
                    <span className="stat-pill-value">{score.percentage}%</span>
                  </div>
                  <div className="stat-pill">
                    <span className="stat-pill-label">Status</span>
                    <span className={`stat-pill-value ${score.passed ? 'text-green' : 'text-danger'}`}>
                      {score.passed ? 'Passed ✓' : 'Failed ✗'}
                    </span>
                  </div>
                </div>
              )}

              <div className="exam-submitted-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    try {
                      localStorage.removeItem('student_ongoing_exam_session');
                    } catch (e) {}
                    setActivePaper(null);
                    setSubmitted(false);
                    setScore(null);
                    setTabSwitchCount(0);
                    setShowAntiCheatModal(false);
                    setAntiCheatWarningData(null);
                    setWasCheatingTerminated(false);
                  }}
                >
                  Back to exam papers
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="exam-sitting-wrapper anticheat-active" onContextMenu={(e) => e.preventDefault()}>
        <div className="exam-container">
          {/* 1. Paper Masthead */}
          <header className="exam-masthead" role="banner">
            <div className="exam-masthead-header">
              <div className="exam-masthead-brand">
                <div className="exam-logo-img-box">
                  <img
                    src={logoUrl || defaultLogo}
                    alt="Educo Logo"
                    className="exam-logo-img"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = defaultLogo;
                    }}
                  />
                </div>
                <div className="exam-brand-text-group">
                  <span className="exam-brand-name">Educo</span>
                  <span className="exam-brand-sub">Student Portal</span>
                </div>
              </div>

              <div className="exam-masthead-titles">
                <h1 className="exam-main-title">
                  {activePaperSubject} – {activePaper.grade || 'Grade 9'}
                </h1>
                <p className="exam-term-subtitle">{activePaperExamType}</p>
              </div>

              <div className="exam-masthead-right" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="exam-paper-type-pill">Online Exam</span>
                <span
                  className={`exam-anticheat-pill ${tabSwitchCount === 0 ? 'safe' : 'danger'}`}
                  title="Anti-Cheat System Status"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 14, height: 14, flexShrink: 0 }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <span>
                    {tabSwitchCount === 0 ? 'Anti-Cheat: Strict (0 Chances)' : 'Violation: Exam Terminated'}
                  </span>
                </span>
              </div>
            </div>

            <div className="exam-details-table">
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Subject</span>
                <span className="exam-detail-value">{activePaperSubject}</span>
              </div>
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Grade</span>
                <span className="exam-detail-value">{activePaper.grade || 'Grade 9'}</span>
              </div>
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Date</span>
                <span className="exam-detail-value">{activePaperDateStr}</span>
              </div>
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Duration</span>
                <span className="exam-detail-value">{activePaperDurationStr}</span>
              </div>
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Teacher</span>
                <span className="exam-detail-value">{activePaperTeacher}</span>
              </div>
              <div className="exam-detail-cell">
                <span className="exam-detail-label">Total marks</span>
                <span className="exam-detail-value font-semibold">{totalMarks}</span>
              </div>
            </div>
          </header>

          {/* 2. Formal Instructions Box */}
          <div className="exam-instructions-box" role="note" aria-label="Exam Instructions">
            <h3 className="exam-instructions-title">Instructions</h3>
            <ul className="exam-instructions-list">
              <li>Answer every question.</li>
              <li>Your answers are kept as you go, and the paper is submitted automatically when the timer reaches zero.</li>
              <li>Use Flag for review to mark questions you want to revisit.</li>
              <li style={{ color: '#DC2626', fontWeight: 700, backgroundColor: '#FEF2F2', padding: '0.75rem 1rem', borderRadius: '8px', border: '1.5px solid #FCA5A5', lineHeight: 1.5 }}>
                🚨 <strong>STRICT ANTI-CHEAT POLICY (ZERO TOLERANCE):</strong> Do NOT switch tabs, minimize the browser, or navigate away from this exam window. <u>NO warnings or second chances are given</u>. If you switch tabs or leave this window even once, your examination will be <strong>IMMEDIATELY TERMINATED AND AUTOMATICALLY SUBMITTED</strong>.
              </li>
            </ul>
          </div>

          {/* 4. Main Two-Column Area */}
          <div className="exam-main-grid">
            {/* Left Column: Question Cards */}
            <main className="exam-questions-column" role="main">
              {activeQuestions.map((q, idx) => {
                const qNum = idx + 1;
                const isAnswered = isQuestionAnswered(idx);
                const isFlagged = Boolean(flaggedQuestions[idx]);
                const rawType = (q.type || 'MCQ').toLowerCase();
                const isMCQ = rawType.includes('mcq') || rawType.includes('multiple');
                const isTF = rawType.includes('true') || rawType.includes('tf');
                const isFill = !isMCQ && !isTF;
                const qMarks = Number(q.marks) || 20;

                return (
                  <article
                    key={idx}
                    id={`question-card-${idx}`}
                    className={`exam-q-card ${isFlagged ? 'flagged' : ''}`}
                  >
                    <div className="exam-q-header">
                      <div className="exam-q-text-wrap">
                        <h3 className="exam-q-title">
                          <span className="exam-q-num-prefix">{qNum}. </span>
                          {q.questionText || `Question ${qNum}`}
                        </h3>
                      </div>

                      <div className="exam-q-badges">
                        {isAnswered && (
                          <span className="exam-badge-answered">
                            <svg className="exam-check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Answered
                          </span>
                        )}
                        <span className="exam-badge-type">
                          {isMCQ ? 'MCQ' : isTF ? 'True / False' : 'Fill in the blank'}
                        </span>
                        <span className="exam-badge-marks">
                          {qMarks} mark{qMarks !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>

                    {/* Multiple Choice (4 full-width options) */}
                    {isMCQ && (
                      <div className="exam-options-mcq" role="radiogroup" aria-label={`Question ${qNum} Options`}>
                        {(q.options && q.options.length > 0 ? q.options : ['1', '2', '3', '4']).map((opt, oIdx) => {
                          const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
                          const letter = letters[oIdx] || String(oIdx + 1);
                          const isSelected = String(answers[idx] || '').trim() === String(opt).trim() ||
                                            String(answers[idx] || '').trim() === letter;

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              className={`exam-opt-row ${isSelected ? 'selected' : ''}`}
                              onClick={() => handleSelectOption(idx, letter)}
                              role="radio"
                              aria-checked={isSelected}
                            >
                              <span className="exam-letter-square">{letter}</span>
                              <span className="exam-opt-text">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* True / False (stacked vertically one below the other, identical to MCQ) */}
                    {isTF && (
                      <div className="exam-options-tf" role="radiogroup" aria-label={`Question ${qNum} True or False`}>
                        {[
                          { label: 'True', letter: 'A', value: 'True' },
                          { label: 'False', letter: 'B', value: 'False' }
                        ].map((item) => {
                          const isSelected = String(answers[idx] || '').trim().toLowerCase() === item.value.toLowerCase() ||
                                            String(answers[idx] || '').trim().toUpperCase() === item.letter;

                          return (
                            <button
                              key={item.value}
                              type="button"
                              className={`exam-opt-row ${isSelected ? 'selected' : ''}`}
                              onClick={() => handleSelectOption(idx, item.value)}
                              role="radio"
                              aria-checked={isSelected}
                            >
                              <span className="exam-letter-square">{item.letter}</span>
                              <span className="exam-opt-text">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Fill in the blank (Large textarea + counter) */}
                    {isFill && (
                      <div className="exam-fill-blank-wrap">
                        <textarea
                          className="exam-textarea"
                          rows={4}
                          maxLength={500}
                          placeholder="Type your answer here"
                          value={answers[idx] || ''}
                          onChange={(e) => handleTextChange(idx, e.target.value)}
                        />
                        <div className="exam-char-counter">
                          {(answers[idx] || '').length} / 500
                        </div>
                      </div>
                    )}

                    <footer className="exam-q-footer">
                      <div className="exam-q-footer-left">
                        <button
                          type="button"
                          className={`exam-btn-flag ${isFlagged ? 'active' : ''}`}
                          onClick={() => toggleFlag(idx)}
                          aria-pressed={isFlagged}
                        >
                          <svg className="exam-flag-icon" viewBox="0 0 24 24" fill={isFlagged ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                            <line x1="4" y1="22" x2="4" y2="15" />
                          </svg>
                          <span>{isFlagged ? 'Flagged for review' : 'Flag for review'}</span>
                        </button>

                        {isAnswered && (
                          <button
                            type="button"
                            className="exam-btn-clear"
                            onClick={() => handleClearAnswer(idx)}
                            title="Clear your answer for this question"
                          >
                            <svg className="exam-clear-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="15" y1="9" x2="9" y2="15" />
                              <line x1="9" y1="9" x2="15" y2="15" />
                            </svg>
                            <span>Clear answer</span>
                          </button>
                        )}
                      </div>

                      <div className="exam-card-status-indicator">
                        {isAnswered ? (
                          <span className="exam-q-status-text saved">
                            Answer saved
                          </span>
                        ) : (
                          <span className="exam-q-status-text unanswered">
                            Not answered
                          </span>
                        )}
                      </div>
                    </footer>
                  </article>
                );
              })}
            </main>

            {/* Right Column: Question Navigator */}
            <aside className="exam-nav-panel" role="complementary" aria-label="Question Navigator">
              <h3 className="exam-nav-title">Questions</h3>

              <div className="exam-nav-grid" role="group" aria-label="Jump to question">
                {activeQuestions.map((_, idx) => {
                  const qNum = idx + 1;
                  const isAns = isQuestionAnswered(idx);
                  const isCur = currentQuestionIndex === idx;
                  const isFlg = Boolean(flaggedQuestions[idx]);

                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`exam-nav-btn ${isAns ? 'answered' : ''} ${isCur ? 'current' : ''}`}
                      onClick={() => scrollToQuestion(idx)}
                      title={`Go to Question ${qNum}${isAns ? ' (Answered)' : ' (Unanswered)'}${isFlg ? ' [Flagged]' : ''}`}
                    >
                      {qNum}
                      {isFlg && <span className="exam-nav-dot" />}
                    </button>
                  );
                })}
              </div>

              {/* Time Left Timer inside Navigator under Questions */}
              <div
                className={`exam-nav-timer-box ${isTimerDanger ? 'danger' : isTimerWarning ? 'warning' : ''}`}
                title="Time left"
                aria-live="polite"
              >
                <div className="exam-timer-left-content">
                  <svg className="exam-clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span className="exam-timer-label">Time left</span>
                </div>
                <span className="exam-timer-digits">
                  {timeLeft !== null ? formatHHMMSS(timeLeft) : '02:00:00'}
                </span>
              </div>

              {/* Anti-Cheat Proctoring Monitor Box */}
              <div className={`exam-nav-anticheat-box ${tabSwitchCount > 0 ? 'has-violations' : ''}`}>
                <div className="exam-anticheat-header">
                  <div className="exam-anticheat-title-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ width: 14, height: 14, color: tabSwitchCount > 0 ? '#DC2626' : '#047857' }}>
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <span>Anti-Cheat Monitor</span>
                  </div>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', background: tabSwitchCount > 0 ? '#FEE2E2' : '#DCFCE7', color: tabSwitchCount > 0 ? '#DC2626' : '#15803D' }}>
                    {tabSwitchCount > 0 ? 'VIOLATED' : '0 CHANCES'}
                  </span>
                </div>
                <div className="exam-anticheat-subtext">
                  {tabSwitchCount === 0 ? (
                    <>Tab switching is strictly prohibited. Leaving or switching tabs even once will <strong style={{ color: '#DC2626' }}>auto-submit immediately</strong>.</>
                  ) : (
                    <strong style={{ color: '#DC2626' }}>Tab switch detected! Examination terminated.</strong>
                  )}
                </div>
              </div>

              <div className="exam-nav-legend">
                <div className="exam-legend-item">
                  <span className="exam-legend-chip answered" />
                  <span>Answered</span>
                </div>
                <div className="exam-legend-item">
                  <span className="exam-legend-chip unanswered" />
                  <span>Not answered</span>
                </div>
                <div className="exam-legend-item">
                  <span className="exam-legend-chip flagged" />
                  <span>Flagged for review</span>
                </div>
              </div>

              <div className="exam-nav-summary">
                <div className="exam-summary-row">
                  <span>Questions</span>
                  <strong>{totalQuestionsCount}</strong>
                </div>
                <div className="exam-summary-row">
                  <span>Total marks</span>
                  <strong>{totalMarks}</strong>
                </div>
                <div className="exam-summary-row">
                  <span>Flagged count</span>
                  <strong>{flaggedCount}</strong>
                </div>
              </div>

              <button
                type="button"
                className="exam-btn-primary exam-nav-submit-btn"
                onClick={() => setShowConfirmModal(true)}
              >
                Submit paper
              </button>
            </aside>
          </div>
        </div>

        {/* 5. Submit Confirmation Dialog */}
        {showConfirmModal && (
          <div className="exam-modal-backdrop" onClick={() => setShowConfirmModal(false)}>
            <div
              className="exam-modal-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-modal-title"
            >
              <h2 id="confirm-modal-title" className="exam-modal-title">
                Submit your paper?
              </h2>

              <p className="exam-modal-message">
                {unansweredCount > 0 ? (
                  <>You still have unanswered questions. Once you submit, you can't change your answers.</>
                ) : (
                  <>You've answered every question. Once you submit, you can't change your answers.</>
                )}
              </p>

              <div className="exam-modal-stats">
                <div className="exam-stat-box">
                  <span className="exam-stat-num text-green">{answeredCount}</span>
                  <span className="exam-stat-label">Answered</span>
                </div>

                <div className={`exam-stat-box ${unansweredCount > 0 ? 'highlight' : ''}`}>
                  <span className="exam-stat-num">{unansweredCount}</span>
                  <span className="exam-stat-label">Unanswered</span>
                </div>

                <div className="exam-stat-box">
                  <span className="exam-stat-num">{flaggedCount}</span>
                  <span className="exam-stat-label">Flagged</span>
                </div>
              </div>

              {submitError && (
                <div className="exam-modal-error-alert" role="alert">
                  {submitError}
                </div>
              )}

              <div className="exam-modal-actions">
                <button
                  type="button"
                  className="exam-btn-secondary"
                  onClick={() => setShowConfirmModal(false)}
                  autoFocus
                >
                  Keep working
                </button>
                <button
                  type="button"
                  className="exam-btn-primary"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit paper'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. Anti-Cheat Tab Switch Warning Modal */}
        {showAntiCheatModal && antiCheatWarningData && (
          <div className="exam-anticheat-backdrop" onClick={(e) => e.stopPropagation()}>
            <div
              className={`exam-anticheat-modal ${antiCheatWarningData.isFinal ? 'final-warning' : ''}`}
              role="alertdialog"
              aria-modal="true"
            >
              <div className="exam-anticheat-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 36, height: 36 }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>

              <h2 className="exam-anticheat-modal-title">
                🚨 Exam Terminated: Tab Switch Detected
              </h2>

              <p className="exam-anticheat-modal-desc">
                Navigating away from this exam tab, switching applications, or minimizing the browser window is strictly prohibited under zero tolerance examination rules. <strong>No second chances or warnings are allowed.</strong> Your examination paper has been immediately terminated and automatically submitted.
              </p>

              <div className="exam-anticheat-stats-bar">
                <div className="exam-anticheat-stat-pill">
                  <span className="exam-anticheat-stat-label">Violations Detected</span>
                  <span className="exam-anticheat-stat-val danger">
                    {antiCheatWarningData.violationNumber} / 1
                  </span>
                </div>
                <div className="exam-anticheat-stat-pill">
                  <span className="exam-anticheat-stat-label">Chances Remaining</span>
                  <span className="exam-anticheat-stat-val">
                    0 (Zero Tolerance)
                  </span>
                </div>
              </div>

              <div style={{ color: '#DC2626', fontWeight: 700, fontSize: '0.925rem', padding: '1rem', background: '#FEE2E2', borderRadius: '10px', textAlign: 'center', border: '1.5px solid #FCA5A5' }}>
                ⏳ Submitting your examination paper now... Please wait.
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Exam Papers List (Educo Student Portal) ───────────────────────
  return (
    <div className="ep-listing-page animate-fadeIn">
      <div className="ep-listing-container">

        {/* PAGE TOP */}
        <div className="ep-page-header">
          <h1 className="ep-page-title text-2xl font-bold text-brand-text tracking-tight">Exam papers</h1>
          <p className="ep-page-desc text-sm text-brand-muted mt-1">
            Papers assigned to you based on your subject, grade and class type.
          </p>
        </div>

        {/* 3 Small Stat Tiles in a Row */}
        <div className="ep-stats-row">
          <div className="ep-stat-tile">
            <span className="ep-stat-num">{totalAssignedCount}</span>
            <span className="ep-stat-label">Assigned papers</span>
          </div>
          <div className="ep-stat-tile">
            <span className="ep-stat-num">{toAttemptCount}</span>
            <span className="ep-stat-label">To attempt</span>
          </div>
          <div className="ep-stat-tile">
            <span className="ep-stat-num">{submittedCount}</span>
            <span className="ep-stat-label">Submitted</span>
          </div>
        </div>

        {/* Dropdown Filters Bar (Matches Picture 1) */}
        <div className="p-3.5 rounded-[14px] bg-white border border-brand-border shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {/* Search Box */}
          <div className="relative flex items-center">
            <input
              type="text"
              placeholder="Search exam, hall, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs p-2.5 pl-8 rounded-lg border border-slate-200 text-slate-800 outline-none focus:border-brand-navy"
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-slate-400 absolute left-2.5 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Subject Filter */}
          <div>
            <ThemeSelect value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
              <option value="All">All Subjects</option>
              {uniqueSubjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </ThemeSelect>
          </div>

          {/* Exam Type Filter */}
          <div>
            <ThemeSelect value={filterExamType} onChange={(e) => setFilterExamType(e.target.value)}>
              <option value="All">All Exam Types</option>
              {uniqueExamTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </ThemeSelect>
          </div>

          {/* Month Filter + Reset */}
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <ThemeSelect value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
                <option value="All">All Months</option>
                {uniqueMonths.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </ThemeSelect>
            </div>
            <button
              type="button"
              onClick={fetchLivePapers}
              disabled={loadingPapers}
              className="px-2.5 py-2.5 rounded-lg text-xs font-semibold text-gray-600 hover:text-navy-900 hover:bg-gray-100 border border-gray-200 transition-colors shrink-0 flex items-center gap-1.5"
              title="Refresh Papers"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: '14px', height: '14px', animation: loadingPapers ? 'spin 1s linear infinite' : 'none' }}
              >
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
              <span>{loadingPapers ? 'Syncing...' : 'Sync'}</span>
            </button>
            {(filterSubject !== 'All' || filterExamType !== 'All' || filterMonth !== 'All' || searchTerm.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setFilterSubject('All');
                  setFilterExamType('All');
                  setFilterMonth('All');
                  setSearchTerm('');
                }}
                className="px-2.5 py-2.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-colors shrink-0"
                title="Reset Filters"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Paper Cards List or Empty State */}
        {filteredExamPapers.length === 0 ? (
          <div className="ep-empty-dashed">
            No papers match your filters. Clear a filter to see more.
          </div>
        ) : (
          <div className="ep-cards-list">
            {filteredExamPapers.map((paper, idx) => {
              const isSub = Boolean(paper.isSubmitted);
              const avail = checkPaperAvailability(paper);
              const isExp = avail.isExpired;
              const isUpcoming = avail.isUpcoming;
              const status = isSub ? 'Submitted' : isExp ? 'Expired' : isUpcoming ? 'Upcoming' : getPaperStatus(paper);

              const startTimeFormatted = paper.startTime || (paper.timeRange ? paper.timeRange.split(/[–\-—]/)[0].trim() : '');
              const upcomingBtnText = startTimeFormatted ? `Starts at ${startTimeFormatted}` : 'Scheduled';

              return (
                <div key={paper._id || idx} className="ep-paper-card">
                  {/* LEFT (Navy band, about 260px wide) */}
                  <div className="ep-card-left">
                    <div className="ep-left-top">
                      <div className="ep-pills-row">
                        <span className="ep-pill-type">{paper.examType}</span>
                        {paper.grade && (
                          <span className="ep-pill-grade">{paper.grade}</span>
                        )}
                      </div>
                      <h2 className="ep-paper-title text-white" style={{ color: '#FFFFFF' }}>
                        <span style={{ color: '#FFFFFF' }}>{paper.title}</span>
                      </h2>
                      <p className="ep-paper-sub-teacher text-white/80" style={{ color: 'rgba(255, 255, 255, 0.82)' }}>
                        {paper.subject} · {paper.teacherName}
                      </p>
                    </div>

                    <div className="ep-left-bottom">
                      {status === 'Submitted' && (
                        <span className="ep-status-pill submitted">Submitted</span>
                      )}
                      {status === 'Expired' && (
                        <span className="ep-status-pill expired">Expired</span>
                      )}
                      {status === 'Upcoming' && (
                        <span className="ep-status-pill upcoming">Upcoming</span>
                      )}
                      {status === 'Due today' && (
                        <span className="ep-status-pill due-today">Due today</span>
                      )}
                      {status === 'Available' && (
                        <span className="ep-status-pill available">Available</span>
                      )}
                    </div>
                  </div>

                  {/* MIDDLE (White, 4 columns with small uppercase labels) */}
                  <div className="ep-card-middle">
                    <div className="ep-details-grid">
                      {/* DATE */}
                      <div className="ep-detail-col">
                        <span className="ep-col-label">Date</span>
                        <span className="ep-col-val">{paper.displayDate || formatDate(paper.date)}</span>
                      </div>

                      {/* TIME AND DURATION */}
                      <div className="ep-detail-col">
                        <span className="ep-col-label">Time and duration</span>
                        <span className="ep-col-val ep-time-range">{paper.timeRange || `${paper.startTime} – ${paper.endTime}`}</span>
                        <span className="ep-duration-line">{paper.durationText || formatDuration(paper.durationMinutes || paper.duration)}</span>
                      </div>

                      {/* TOTAL MARKS */}
                      <div className="ep-detail-col">
                        <span className="ep-col-label">Total marks</span>
                        <span className="ep-col-val">
                          {paper.totalMarks} {paper.totalMarks === 1 ? 'mark' : 'marks'}
                        </span>
                      </div>

                      {/* PASS MARK */}
                      <div className="ep-detail-col">
                        <span className="ep-col-label">Pass mark</span>
                        <span className="ep-col-val">{paper.passMark || '—'}</span>
                      </div>
                    </div>

                    {/* For submitted papers: green rounded line below columns */}
                    {isSub && (
                      <div className="ep-score-line">
                        Score {paper.score?.earned ?? 0} / {paper.score?.total ?? paper.totalMarks} ({paper.score?.percentage ?? 0}%)
                      </div>
                    )}
                  </div>

                  {/* RIGHT (Navy panel, about 220px wide, buttons only) */}
                  <div className="ep-card-right">
                    {isExp ? (
                      <div className="ep-not-attempted-wrap">
                        <button
                          type="button"
                          className="ep-btn ep-btn-not-attempted"
                          disabled
                          title="You did not attempt this exam paper during the scheduled time"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px', flexShrink: 0 }}>
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <line x1="17" y1="8" x2="22" y2="13" />
                            <line x1="22" y1="8" x2="17" y2="13" />
                          </svg>
                          <span>Not Attempted</span>
                        </button>
                        <span className="ep-not-attempted-sub">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '12px', height: '12px', flexShrink: 0, opacity: 0.85 }}>
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                          <span>Absent · Window closed</span>
                        </span>
                      </div>
                    ) : isUpcoming ? (
                      <div className="ep-upcoming-wrap">
                        <button
                          type="button"
                          className="ep-btn ep-btn-upcoming"
                          disabled
                          title={`Scheduled to start at ${startTimeFormatted || 'the specified time'}${paper.displayDate ? ` on ${paper.displayDate}` : ''}`}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px', flexShrink: 0 }}>
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                          <span>{upcomingBtnText}</span>
                        </button>
                        <span className="ep-upcoming-sub">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '12px', height: '12px', flexShrink: 0, opacity: 0.85 }}>
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span>Locked until start time</span>
                        </span>
                      </div>
                    ) : !isSub ? (() => {
                      let isOngoingThis = false;
                      try {
                        const raw = localStorage.getItem('student_ongoing_exam_session');
                        if (raw) {
                          const og = JSON.parse(raw);
                          if (og?.paperId && String(og.paperId) === String(paper._id || paper.id || paper.title)) {
                            isOngoingThis = true;
                          }
                        }
                      } catch (e) {}

                      return (
                        <button
                          type="button"
                          className="ep-btn ep-btn-attempt"
                          style={isOngoingThis ? { backgroundColor: '#DC2626', borderColor: '#B91C1C' } : {}}
                          onClick={() => startAttempt(paper)}
                          title={isOngoingThis ? 'Exam in progress - Click to resume with remaining time' : 'Attempt paper'}
                        >
                          <span>{isOngoingThis ? 'Resume exam' : 'Attempt paper'}</span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                          </svg>
                        </button>
                      );
                    })() : (
                      <>
                        <button
                          type="button"
                          className="ep-btn ep-btn-action"
                          onClick={() => handleDownloadPaperPdf(paper, paper.submission)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          <span>Download paper</span>
                        </button>

                        <button
                          type="button"
                          className="ep-btn ep-btn-action"
                          onClick={() => setViewingPastSubmission({
                            paperTitle: paper.title,
                            subject: paper.subject,
                            grade: paper.grade,
                            teacherName: paper.teacherName,
                            earnedMarks: paper.score?.earned ?? 0,
                            totalMarks: paper.score?.total ?? paper.totalMarks,
                            percentage: paper.score?.percentage ?? 0,
                            passed: (paper.score?.earned ?? 0) >= (paper.passMark || 0),
                            submittedAt: paper.submission?.submittedAt || paper.date || '2026-11-11',
                            answers: paper.submission?.answers || [],
                            examPaperId: paper
                          })}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          <span>View details</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Past Submission Modal */}
        {viewingPastSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white dark:bg-[#132235] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-brand-border">
              <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                <h3 className="text-base font-bold text-brand-text dark:text-white flex items-center gap-2">
                  <span>Submission Details</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setViewingPastSubmission(null)}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1.5">
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {viewingPastSubmission.paperTitle || 'Exam Paper'}
                  </p>
                  <p className="text-slate-500">
                    Subject: <span className="font-semibold text-slate-700 dark:text-slate-300">{viewingPastSubmission.subject}</span> &bull; Grade: <span className="font-semibold text-slate-700 dark:text-slate-300">{viewingPastSubmission.grade || 'All'}</span>
                  </p>
                  <p className="text-slate-500">
                    Teacher: <span className="font-semibold text-slate-700 dark:text-slate-300">{viewingPastSubmission.teacherName || 'Kamala Perera'}</span>
                  </p>
                  <p className="text-slate-500">
                    Submitted: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatDate(viewingPastSubmission.submittedAt)}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200">
                    <p className="text-[10px] uppercase font-bold text-blue-600">Marks</p>
                    <p className="text-sm font-extrabold mt-0.5">{viewingPastSubmission.earnedMarks ?? 0} / {viewingPastSubmission.totalMarks ?? 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200">
                    <p className="text-[10px] uppercase font-bold text-purple-600">Percentage</p>
                    <p className="text-sm font-extrabold mt-0.5">{viewingPastSubmission.percentage ?? 0}%</p>
                  </div>
                  <div className={`p-2.5 rounded-xl ${viewingPastSubmission.passed ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200'}`}>
                    <p className="text-[10px] uppercase font-bold">Result</p>
                    <p className="text-sm font-extrabold mt-0.5">{viewingPastSubmission.passed ? 'Passed ✓' : 'Failed ✗'}</p>
                  </div>
                </div>

                {Array.isArray(viewingPastSubmission.answers) && viewingPastSubmission.answers.length > 0 && (
                  <div className="max-h-60 overflow-y-auto space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-700 dark:text-slate-300">Recorded Answers:</p>
                    {viewingPastSubmission.answers.map((ans, ai) => (
                      <div key={ai} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold">Q{ans.questionNumber || ai + 1}: </span>
                          <span>{ans.questionText || `Question ${ai + 1}`}</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Your answer: <strong className="text-brand-navy">{ans.studentAnswer || '—'}</strong>
                            {ans.correctAnswer && <span className="ml-2 text-emerald-600">(Correct: {ans.correctAnswer})</span>}
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ans.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                          {ans.earnedMarks ?? 0} mk
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    handleDownloadPaperPdf(viewingPastSubmission.examPaperId || {}, viewingPastSubmission);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                  title="Download Real Exam Paper & Answer Script PDF"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Download Paper (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingPastSubmission(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
