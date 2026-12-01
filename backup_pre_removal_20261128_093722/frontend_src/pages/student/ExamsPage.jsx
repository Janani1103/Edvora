import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStudent } from '../../context/StudentContext';
import ThemeSelect from '../../components/common/ThemeSelect';

export default function ExamsPage() {
  const { exams = [], studentUser = {}, examPapers = [] } = useStudent() || {};
  const safeExams = Array.isArray(exams) ? exams.filter(Boolean) : [];
  const safePapers = Array.isArray(examPapers) ? examPapers.filter(Boolean) : [];

  const [filterSubject, setFilterSubject] = useState('All');
  const [filterExamType, setFilterExamType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState('All');

  const handlePrintSlip = () => {
    window.print();
  };

  const getExamStatus = (examDateStr) => {
    if (!examDateStr) return { label: 'Scheduled', color: 'bg-brand-bannerChipBg text-brand-bannerChipText font-bold shadow-xs' };
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const date = new Date(examDateStr);
      if (isNaN(date.getTime())) {
        return { label: 'Scheduled', color: 'bg-brand-bannerChipBg text-brand-bannerChipText font-bold shadow-xs' };
      }
      date.setHours(0, 0, 0, 0);

      const diffDays = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        return { label: 'Completed', color: 'bg-white text-brand-text font-bold shadow-xs' };
      } else if (diffDays === 0) {
        return { label: 'Today', color: 'bg-amber-100 text-amber-950 font-bold shadow-xs' };
      } else {
        return {
          label: diffDays === 1 ? 'Tomorrow' : `In ${diffDays} days`,
          color: 'bg-brand-bannerChipBg text-brand-bannerChipText font-bold shadow-xs',
        };
      }
    } catch {
      return { label: 'Scheduled', color: 'bg-brand-bannerChipBg text-brand-bannerChipText font-bold shadow-xs' };
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Date not specified';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return String(dateStr || 'Date not specified');
    }
  };

  // Safe subject name extractor
  const getSubjectName = (e) => {
    if (!e) return 'General Examination';
    if (typeof e.subject === 'string' && e.subject.trim()) return e.subject.trim();
    if (typeof e.subject === 'object' && e.subject?.name) return String(e.subject.name);
    if (typeof e.subjectId === 'object' && e.subjectId?.name) return String(e.subjectId.name);
    if (Array.isArray(e.exams) && e.exams.length > 0) {
      const first = e.exams[0];
      if (typeof first?.subjectName === 'string' && first.subjectName.trim()) return first.subjectName.trim();
      if (typeof first?.subjectId === 'object' && first?.subjectId?.name) return String(first.subjectId.name);
    }
    if (typeof e.exam === 'string' && e.exam.trim()) return e.exam.trim();
    return 'General Examination';
  };

  const getExamTypeName = (e) => {
    if (!e) return 'Examination';
    if (typeof e.examName === 'string' && e.examName.trim()) return e.examName.trim();
    if (typeof e.examType === 'string' && e.examType.trim()) return e.examType.trim();
    return 'Examination';
  };

  // Extract unique subjects, exam types & months for dropdown filters
  const uniqueSubjects = useMemo(() => {
    const set = new Set();
    safeExams.forEach(e => {
      const sub = getSubjectName(e);
      if (sub && sub !== 'General Examination') set.add(sub);
    });
    return Array.from(set).filter(Boolean);
  }, [safeExams]);

  const uniqueExamTypes = useMemo(() => {
    const set = new Set();
    safeExams.forEach(e => {
      if (typeof e.examName === 'string' && e.examName.trim()) set.add(e.examName.trim());
      if (typeof e.examType === 'string' && e.examType.trim()) set.add(e.examType.trim());
    });
    return Array.from(set).filter(Boolean);
  }, [safeExams]);

  const uniqueMonths = useMemo(() => {
    const set = new Set();
    safeExams.forEach(e => {
      if (!e.examDate) return;
      const d = new Date(e.examDate);
      if (isNaN(d.getTime())) return;
      const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
      set.add(`${months[d.getMonth()]} ${d.getFullYear()}`);
    });
    return Array.from(set);
  }, [safeExams]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    return safeExams.filter((exam) => {
      const sub = getSubjectName(exam);
      const testName = getExamTypeName(exam);
      const status = getExamStatus(exam.examDate);

      if (filterSubject !== 'All' && sub.toLowerCase() !== filterSubject.toLowerCase()) return false;
      if (filterExamType !== 'All' && testName.toLowerCase() !== filterExamType.toLowerCase()) return false;
      if (filterStatus !== 'All' && (status?.label || '').toLowerCase() !== filterStatus.toLowerCase()) return false;

      // Month Filter
      if (filterMonth !== 'All' && exam.examDate) {
        const d = new Date(exam.examDate);
        if (!isNaN(d.getTime())) {
          const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
          const mKey = `${months[d.getMonth()]} ${d.getFullYear()}`;
          if (mKey !== filterMonth) return false;
        }
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesSub = sub.toLowerCase().includes(q);
        const matchesType = testName.toLowerCase().includes(q);
        const examHall = typeof exam.examHall === 'string' ? exam.examHall : '';
        const teacherName = typeof exam.teacherName === 'string' ? exam.teacherName : '';
        const matchesHall = examHall.toLowerCase().includes(q);
        const matchesTeacher = teacherName.toLowerCase().includes(q);
        if (!matchesSub && !matchesType && !matchesHall && !matchesTeacher) return false;
      }
      return true;
    });
  }, [safeExams, filterSubject, filterExamType, filterStatus, filterMonth, searchTerm]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-brand-border/60">
        <div>
          <h1 className="text-2xl font-bold text-brand-text tracking-tight flex items-center gap-2.5">
            <span>Exams & Hall Tickets</span>
            {safeExams.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-navy text-white">
                {filteredExams.length} of {safeExams.length} {safeExams.length === 1 ? 'Exam' : 'Exams'}
              </span>
            )}
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Official examination schedules, candidate numbers, and venue guidelines registered for your student profile.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          {safePapers.length > 0 && (
            <Link
              to="/exam-papers"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-brand-navy text-white hover:bg-brand-navyHover transition-colors shadow-sm"
            >
              <span>📄 Attempt Exam Papers ({safePapers.length})</span>
              <span>→</span>
            </Link>
          )}

          {safeExams.length > 0 && (
            <button
              type="button"
              onClick={() => handlePrintSlip()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-brand-border text-brand-text hover:bg-brand-soft transition-colors shadow-sm"
            >
              <svg className="w-4 h-4 text-brand-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Print Exam Slips</span>
            </button>
          )}
        </div>
      </div>

      {/* Dropdown Filters Bar */}
      {safeExams.length > 0 && (
        <div className="p-3.5 rounded-[14px] bg-white border border-brand-border shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search exam, hall, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs p-2.5 pl-8 rounded-lg border border-slate-200 text-slate-800 outline-none focus:border-brand-navy"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400 absolute left-2.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {/* Subject Filter */}
          <div>
            <ThemeSelect value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
              <option value="All">All Subjects</option>
              {uniqueSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
            </ThemeSelect>
          </div>

          {/* Exam Type Filter */}
          <div>
            <ThemeSelect value={filterExamType} onChange={(e) => setFilterExamType(e.target.value)}>
              <option value="All">All Exam Types</option>
              {uniqueExamTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </ThemeSelect>
          </div>

          {/* Month Filter + Reset */}
          <div className="flex items-center gap-1.5">
            <ThemeSelect value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
              <option value="All">All Months</option>
              {uniqueMonths.map(m => <option key={m} value={m}>{m}</option>)}
            </ThemeSelect>
            {(filterSubject !== 'All' || filterExamType !== 'All' || filterStatus !== 'All' || filterMonth !== 'All' || searchTerm) && (
              <button
                type="button"
                onClick={() => { setFilterSubject('All'); setFilterExamType('All'); setFilterStatus('All'); setFilterMonth('All'); setSearchTerm(''); }}
                className="px-2.5 py-2.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-colors"
                title="Reset Filters"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      {safeExams.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-brand-border space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-brand-soft text-brand-muted flex items-center justify-center mx-auto">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-bold text-brand-text">No Exams Scheduled Yet</h3>
            <p className="text-xs text-brand-muted mt-1.5 leading-relaxed">
              When administration registers an official examination or candidate schedule for your Student ID (
              <span className="font-semibold text-brand-navy">{studentUser?.studentId || 'ST-2026'}</span>), it will appear here in real-time.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/exam-papers"
              className="inline-block px-5 py-2.5 rounded-full bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-colors shadow-sm"
            >
              📄 Attempt Online Exam Papers
            </Link>
            <Link
              to="/courses"
              className="inline-block px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors shadow-sm"
            >
              Browse All Subjects
            </Link>
          </div>
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-brand-border space-y-3 shadow-sm">
          <p className="text-sm font-bold text-slate-800">No exams match your selected filters</p>
          <p className="text-xs text-slate-500">Try changing or resetting your dropdown filters above.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredExams.map((exam, index) => {
            const status = getExamStatus(exam.examDate);
            const primarySubject = getSubjectName(exam);
            const testName = getExamTypeName(exam);
            const candidateName = typeof exam.studentName === 'string' && exam.studentName
              ? exam.studentName
              : typeof exam.studentId === 'object' && exam.studentId?.name
              ? exam.studentId.name
              : `${exam.title ? exam.title + ' ' : ''}${exam.firstName || studentUser?.name || ''} ${exam.lastName || ''}`.trim() || studentUser?.name || 'Student';
            const studentId = exam.studentIdNumber || (typeof exam.studentId === 'object' ? exam.studentId?.studentId : exam.studentId) || studentUser?.studentId || 'N/A';
            const gradeDisplay = typeof exam.grade === 'string' ? exam.grade : (typeof exam.grade === 'object' ? exam.grade?.name : '');
            const examHallDisplay = typeof exam.examHall === 'string' && exam.examHall ? exam.examHall : 'Main Hall / TBA';
            const teacherDisplay = typeof exam.teacherName === 'string' ? exam.teacherName : (typeof exam.subjectId === 'object' && exam.subjectId?.conductedBy ? exam.subjectId.conductedBy : '');

            return (
              <div
                key={exam._id || index}
                className="bg-white rounded-[14px] border border-brand-border shadow-card hover:border-brand-focus/40 hover:shadow-card-hover transition-all overflow-hidden"
              >
                {/* Top strip */}
                <div className="bg-brand-navy text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-bannerChipBg text-brand-bannerChipText shadow-xs">
                        {testName}
                      </span>
                      {gradeDisplay && (
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white shadow-xs">
                          {gradeDisplay}
                        </span>
                      )}
                      <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${status.color}`}>
                        {status.label}
                      </span>
                    </div>
                    <h2
                      className="text-xl sm:text-2xl font-black text-white tracking-tight exam-banner-title"
                      style={{ color: '#FFFFFF' }}
                    >
                      {primarySubject}
                    </h2>
                  </div>

                  {/* Exam Venue / Hall Box */}
                  <div className="bg-white/10 dark:bg-white/15 rounded-xl px-4 py-2.5 border border-white/20 sm:text-right shadow-xs backdrop-blur-xs flex sm:flex-col items-center sm:items-end justify-between gap-1">
                    <p
                      className="text-[11px] uppercase font-bold tracking-wider"
                      style={{ color: '#BAE6FD' }}
                    >
                      Exam Hall / Venue
                    </p>
                    <p
                      className="text-base sm:text-lg font-black text-white tracking-wide font-mono"
                      style={{ color: '#FFFFFF' }}
                    >
                      {examHallDisplay}
                    </p>
                  </div>
                </div>

                {/* Details Body */}
                <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Column 1: Schedule & Time */}
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Date & Time</p>
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand-navy flex items-center justify-center shrink-0 border border-brand-border">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeWidth="2" />
                          <line x1="16" y1="2" x2="16" y2="6" strokeWidth="2" />
                          <line x1="8" y1="2" x2="8" y2="6" strokeWidth="2" />
                          <line x1="3" y1="10" x2="21" y2="10" strokeWidth="2" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-brand-text">
                          {formatDate(exam.examDate)}
                        </p>
                        <p className="text-xs font-semibold text-brand-navy mt-0.5">
                          Time: {exam.examTime || 'To be announced'}
                        </p>
                        <p className="text-[11px] text-brand-muted mt-0.5">Please arrive 15-30 mins prior</p>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Candidate Info */}
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Registered Candidate</p>
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-brand-text text-sm">
                        {candidateName}
                      </p>
                      <p className="text-brand-muted">
                        Student ID: <span className="font-medium text-brand-text">{studentId}</span>
                      </p>
                      {gradeDisplay && (
                        <p className="text-brand-muted">
                          Grade / Class: <span className="font-medium text-brand-text">{gradeDisplay}</span>
                        </p>
                      )}
                      {(exam.guardianContact || exam.guardianTelephone || exam.mobile) && (
                        <p className="text-brand-muted">
                          Guardian Contact: <span className="font-medium text-brand-text">{exam.guardianContact || exam.guardianTelephone || exam.mobile}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Subject & Teacher Info */}
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Course & Teacher</p>
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-soft text-brand-text border border-brand-border">
                          {primarySubject}
                        </span>
                      </div>
                      {teacherDisplay && (
                        <p className="text-xs text-brand-muted">
                          Teacher: <span className="font-semibold text-brand-text">{teacherDisplay}</span>
                        </p>
                      )}
                      {examHallDisplay && (
                        <p className="text-xs text-brand-muted">
                          Location: <span className="font-medium text-brand-text">{examHallDisplay}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Special instructions or accommodations if any */}
                {(exam.specialNeeds === 'Yes' || exam.specialNeedsDetails) && (
                  <div className="px-5 sm:px-6 py-3 bg-amber-50 border-t border-amber-100 text-amber-900 text-xs flex items-center gap-2">
                    <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>
                      <strong>Special Arrangements:</strong> {typeof exam.specialNeedsDetails === 'string' ? exam.specialNeedsDetails : 'Special accommodations registered by admin.'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
