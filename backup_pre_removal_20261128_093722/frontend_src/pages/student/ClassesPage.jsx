import React, { useState, useMemo } from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import API_CONFIG from '../../config/api';
import { Play, Video, X, Lock, CheckCircle2 } from 'lucide-react';
import ThemeSelect from '../../components/common/ThemeSelect';

// Helper: Determine if a class's scheduled date & end time have already elapsed
const isClassPastEndTime = (classItem) => {
  if (!classItem) return false;
  const s = (classItem.status || '').toLowerCase();
  if (s === 'completed' || s === 'ended' || s === 'finished') return true;

  try {
    const cleanDate = classItem.date?.includes('T') ? classItem.date.split('T')[0] : (classItem.date || '');
    const dateParts = cleanDate ? cleanDate.split('-').map(Number) : [];
    if (dateParts.length !== 3 || isNaN(dateParts[0]) || isNaN(dateParts[1]) || isNaN(dateParts[2])) {
      return false;
    }

    let eTime = classItem.endTime || '';
    if (!eTime && classItem.time && classItem.time.includes('-')) {
      eTime = classItem.time.split('-')[1]?.trim();
    }
    if (!eTime) return false;

    const isPM = /pm/i.test(eTime);
    const isAM = /am/i.test(eTime);
    const clean = eTime.replace(/(am|pm)/gi, '').trim();
    const parts = clean.split(':').map(Number);
    if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return false;

    let hour = parts[0];
    const min = parts[1];
    if (isPM && hour < 12) hour += 12;
    if (isAM && hour === 12) hour = 0;

    const endDateTime = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], hour, min, 0);
    return Date.now() >= endDateTime.getTime();
  } catch (e) {
    return false;
  }
};

export default function ClassesPage() {
  const { instituteName } = useSettings();
  const { classes, recordAttendance, isEnrolled, studentUser, showToast } = useStudent();
  const [activeWatchingRecording, setActiveWatchingRecording] = useState(null);
  const [loadingWatch, setLoadingWatch] = useState(false);
  const [playbackData, setPlaybackData] = useState(null);
  const [joinLinkModal, setJoinLinkModal] = useState(null); // { cls } or null

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All'); // 'All' | 'Attended' | 'Not Attended' | 'Ended' | 'Recordings'
  const [filterMonth, setFilterMonth] = useState('All');

  const handleWatchRecording = async (classItem) => {
    const token = localStorage.getItem('studentToken');
    if (!token) {
      if (showToast) showToast('Please sign in as a student to view recordings', 'error');
      return;
    }

    setLoadingWatch(true);
    setActiveWatchingRecording(classItem);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/classes/${classItem.id}/recording/access`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPlaybackData(data.data);
      } else {
        if (data.requiresPayment) {
          if (showToast) showToast(data.message || 'Payment required to access this recording.', 'warning');
        } else {
          if (showToast) showToast(data.message || 'Unable to access recording.', 'error');
        }
        setPlaybackData(null);
      }
    } catch (err) {
      if (showToast) showToast('Network error while requesting recording access', 'error');
      setPlaybackData(null);
    } finally {
      setLoadingWatch(false);
    }
  };

  const handleClosePlayer = () => {
    setActiveWatchingRecording(null);
    setPlaybackData(null);
  };

  const handleJoinClass = (cls) => {
    const isOnline = (cls.classType || '').toLowerCase() === 'online';
    if (isOnline) {
      if (cls.onlineLink) {
        setJoinLinkModal(cls);
      } else {
        if (showToast) showToast('No meeting link has been added for this class yet. Please check back later.', 'warning');
      }
    } else {
      // Physical class - just record attendance
      recordAttendance(cls.id);
    }
  };

  const handleConfirmJoin = (cls) => {
    // Open the link in a new tab
    window.open(cls.onlineLink, '_blank', 'noopener,noreferrer');
    // Record attendance
    recordAttendance(cls.id);
    setJoinLinkModal(null);
  };

  const attendedCount = classes.filter((c) => c.attended).length;
  const attendanceRate = classes.length > 0 ? Math.round((attendedCount / classes.length) * 100) : 0;

  const formatDisplayTime = (timeStr) => {
    if (!timeStr) return '';
    const trimmed = timeStr.trim();
    if (trimmed.includes('AM') || trimmed.includes('PM') || trimmed.includes('am') || trimmed.includes('pm')) {
      return trimmed;
    }
    const [h, m] = trimmed.split(':');
    if (h !== undefined && m !== undefined) {
      const hour = parseInt(h, 10);
      if (!isNaN(hour)) {
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const formattedHour = hour % 12 || 12;
        return `${formattedHour}:${m.padStart(2, '0')} ${ampm}`;
      }
    }
    return trimmed;
  };

  const parseClassDate = (dateStr) => {
    if (!dateStr) return { day: '25', month: 'SEP', year: '2026', weekday: 'Fri', fullText: 'Sep 25, 2026' };
    const trimmed = dateStr.trim();

    // Check if format is YYYY-MM-DD
    const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (ymdMatch) {
      const year = ymdMatch[1];
      const monthIdx = parseInt(ymdMatch[2], 10) - 1;
      const dayNum = parseInt(ymdMatch[3], 10);
      const d = new Date(year, monthIdx, dayNum);
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monthName = months[monthIdx] || 'SEP';
      const weekdayName = weekdays[d.getDay()] || '';
      return {
        day: String(dayNum).padStart(2, '0'),
        month: monthName,
        year,
        weekday: weekdayName,
        fullText: `${weekdayName ? weekdayName + ', ' : ''}${monthName} ${dayNum}, ${year}`
      };
    }

    // Attempt standard JS Date parsing
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return {
        day: String(parsed.getDate()).padStart(2, '0'),
        month: months[parsed.getMonth()],
        year: String(parsed.getFullYear()),
        weekday: weekdays[parsed.getDay()],
        fullText: `${weekdays[parsed.getDay()]}, ${months[parsed.getMonth()]} ${parsed.getDate()}, ${parsed.getFullYear()}`
      };
    }

    // Fallback if string is formatted like "Mon, Sep 22"
    const parts = trimmed.split(',').map((p) => p.trim());
    if (parts.length >= 2) {
      const subParts = parts[1].split(' ').filter(Boolean);
      return {
        weekday: parts[0],
        month: (subParts[0] || 'SEP').toUpperCase(),
        day: subParts[1] ? subParts[1].padStart(2, '0') : '01',
        year: '2026',
        fullText: trimmed
      };
    }

    return {
      day: trimmed.slice(-2) || '01',
      month: 'DATE',
      year: '2026',
      weekday: '',
      fullText: trimmed
    };
  };

  // Distinct Filter Options
  const uniqueSubjects = useMemo(() => {
    return Array.from(new Set(classes.map((c) => c.courseTitle).filter(Boolean))).sort();
  }, [classes]);

  const uniqueMonths = useMemo(() => {
    const set = new Set();
    classes.forEach((c) => {
      const d = parseClassDate(c.date);
      if (d.month && d.year) {
        set.add(`${d.month} ${d.year}`);
      }
    });
    return Array.from(set);
  }, [classes]);

  // Filtered Class List
  const filteredClasses = useMemo(() => {
    return classes.filter((cls) => {
      // Subject Filter
      if (filterSubject !== 'All' && (cls.courseTitle || '').toLowerCase() !== filterSubject.toLowerCase()) {
        return false;
      }

      // Status Filter
      if (filterStatus === 'Attended' && !cls.attended) return false;
      if (filterStatus === 'Not Attended' && cls.attended) return false;
      const isPast = isClassPastEndTime(cls);
      const isEnded = isPast || (cls.status || '').toLowerCase() === 'completed' || (cls.status || '').toLowerCase() === 'ended';
      if (filterStatus === 'Ended' && !isEnded) return false;
      if (filterStatus === 'Recordings' && !(isEnded && cls.hasRecording)) return false;

      // Month Filter
      if (filterMonth !== 'All') {
        const d = parseClassDate(cls.date);
        const mKey = `${d.month} ${d.year}`;
        if (mKey.toLowerCase() !== filterMonth.toLowerCase()) return false;
      }

      // Search Query
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesTitle = (cls.title || '').toLowerCase().includes(q);
        const matchesCourse = (cls.courseTitle || '').toLowerCase().includes(q);
        const matchesInstructor = (cls.instructor || '').toLowerCase().includes(q);
        const matchesDate = (cls.date || '').toLowerCase().includes(q);
        const matchesTopic = (cls.topic || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesCourse && !matchesInstructor && !matchesDate && !matchesTopic) {
          return false;
        }
      }

      return true;
    });
  }, [classes, filterSubject, filterStatus, filterMonth, searchTerm]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    filterSubject !== 'All' ||
    filterStatus !== 'All' ||
    filterMonth !== 'All';

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterSubject('All');
    setFilterStatus('All');
    setFilterMonth('All');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-brand-border/60">
        <div>
          <h1 className="text-2xl font-bold text-brand-text tracking-tight flex items-center gap-2.5">
            <span>Live Class Schedule</span>
            {classes.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-navy text-white">
                {filteredClasses.length} of {classes.length} {classes.length === 1 ? 'Class' : 'Classes'}
              </span>
            )}
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Attend live interactive classes and seminars led by {instituteName || 'Educo Institute'} teachers.
          </p>
        </div>

        {/* Stats Pill */}
        <div className="flex items-center gap-3 p-2.5 px-4 rounded-xl bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] shadow-xs shrink-0 self-start sm:self-auto">
          <div className="text-right">
            <span className="text-[11px] text-[#5D6B82] dark:text-[#93A3BD] uppercase block font-semibold">
              Attendance
            </span>
            <span className="text-sm font-extrabold text-[#0E1B2E] dark:text-[#E8EEF8]">
              {attendedCount} of {classes.length} Attended ({attendanceRate}%)
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#E2F5EC] text-[#0F7A4D] border border-[#A7F3D0] flex items-center justify-center font-bold text-xs">
            ✓
          </div>
        </div>
      </div>

      {/* Dropdown Filters Bar */}
      {classes.length > 0 && (
        <div className="p-3.5 rounded-[14px] bg-white dark:bg-[#111C2E] border border-brand-border dark:border-[#22314A] shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search class, topic, teacher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs p-2.5 pl-8 rounded-lg border border-slate-200 dark:border-[#22314A] bg-white dark:bg-[#0A1220] text-slate-800 dark:text-[#E8EEF8] outline-none focus:border-brand-navy"
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-slate-400 absolute left-2.5 top-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700 font-bold"
              >
                ×
              </button>
            )}
          </div>

          {/* Subject Filter Dropdown */}
          <div>
            <ThemeSelect
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
            >
              <option value="All">All Subjects</option>
              {uniqueSubjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </ThemeSelect>
          </div>

          {/* Status & Attendance Filter Dropdown */}
          <div>
            <ThemeSelect
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Attended">Attended Only ({attendedCount})</option>
              <option value="Not Attended">Not Attended ({classes.length - attendedCount})</option>
              <option value="Ended">Class Ended</option>
              <option value="Recordings">Recordings Available</option>
            </ThemeSelect>
          </div>

          {/* Month Filter Dropdown + Reset */}
          <div className="flex items-center gap-1.5">
            <ThemeSelect
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            >
              <option value="All">All Months</option>
              {uniqueMonths.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </ThemeSelect>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset all filters"
                className="p-2.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* Class Schedule List */}
      <div className="space-y-4">
        {classes.length === 0 ? (
          <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#111C2E] rounded-[14px] border border-[#E3E8F0] dark:border-[#22314A]">
            <p className="text-sm text-[#5D6B82] dark:text-[#93A3BD]">
              No live classes currently scheduled.
            </p>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#111C2E] rounded-[14px] border border-[#E3E8F0] dark:border-[#22314A] space-y-3">
            <p className="text-base font-semibold text-brand-text">
              No classes match your filter criteria.
            </p>
            <p className="text-xs text-brand-muted">
              Try searching with different terms or reset your filters.
            </p>
            <div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-semibold bg-brand-navy text-white rounded-lg hover:bg-brand-navyHover transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        ) : (
          filteredClasses.map((cls) => {
            const displayStartTime = formatDisplayTime(cls.startTime || (cls.time ? cls.time.split('-')[0]?.trim() : ''));
            const displayEndTime = formatDisplayTime(cls.endTime || (cls.time && cls.time.includes('-') ? cls.time.split('-')[1]?.trim() : ''));
            const dateInfo = parseClassDate(cls.date);

            // Auto-mark as ended if class date is before today (past date)
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            let classDate = null;
            if (cls.date) {
              const ymdMatch = cls.date.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
              if (ymdMatch) {
                classDate = new Date(parseInt(ymdMatch[1]), parseInt(ymdMatch[2]) - 1, parseInt(ymdMatch[3]));
              } else {
                classDate = new Date(cls.date);
              }
            }
            const isPast = isClassPastEndTime(cls);
            const isPastDate = (classDate && !isNaN(classDate.getTime()) && classDate < today) || isPast;
            const effectiveStatus = isPastDate || (cls.status || '').toLowerCase() === 'completed' || (cls.status || '').toLowerCase() === 'ended' ? 'completed' : (cls.status || 'scheduled');

            return (
              <div
                key={cls.id}
                className="p-5 rounded-[14px] border border-[#E3E8F0] dark:border-[#22314A] bg-[#FFFFFF] dark:bg-[#111C2E] transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4">
                  {/* Modern Calendar-Style Date Badge */}
                  <div className="w-[72px] sm:w-[76px] rounded-xl bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] overflow-hidden shrink-0 flex flex-col text-center">
                    <div 
                      className="text-white text-[10px] font-bold uppercase tracking-wider py-1 px-1 class-date-badge-month"
                      style={{ backgroundColor: 'var(--primary, #0B4F8A)' }}
                    >
                      {dateInfo.month} {dateInfo.year}
                    </div>
                    <div className="py-1 px-1 flex flex-col items-center justify-center bg-[#F4F6FA] dark:bg-[#0A1220]">
                      <span 
                        className="text-xl sm:text-2xl font-extrabold leading-none class-date-badge-day"
                        style={{ color: 'var(--primary, #0B4F8A)' }}
                      >
                        {dateInfo.day}
                      </span>
                      {dateInfo.weekday && (
                        <span className="text-[10px] font-semibold text-[#5D6B82] dark:text-[#93A3BD] uppercase tracking-wider mt-0.5">
                          {dateInfo.weekday}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span 
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--primary, #0B4F8A)' }}
                    >
                      {cls.courseTitle}
                    </span>
                    <h3 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8] mt-0.5">
                      {cls.title}
                    </h3>

                    {/* Class Date and Times Row */}
                    <div className="flex flex-wrap items-center gap-2 mt-2 mb-1.5">
                      {/* Clean Date Pill */}
                      <span 
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-[#E3E8F0] dark:border-[#22314A]"
                        style={{ color: 'var(--primary, #0B4F8A)', backgroundColor: 'var(--primary-soft, #E8F1FB)' }}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeWidth="2" />
                          <line x1="16" y1="2" x2="16" y2="6" strokeWidth="2" />
                          <line x1="8" y1="2" x2="8" y2="6" strokeWidth="2" />
                          <line x1="3" y1="10" x2="21" y2="10" strokeWidth="2" />
                        </svg>
                        <span>{dateInfo.fullText}</span>
                      </span>

                      {/* Start Time Badge */}
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#E2F5EC] text-[#0F7A4D] border border-[#A7F3D0]">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <circle cx="12" cy="12" r="10" strokeWidth="2" />
                          <polyline points="12 6 12 12 16 14" strokeWidth="2" />
                        </svg>
                        <span>Start: {displayStartTime || 'Not Set'}</span>
                      </span>

                      {/* End Time Badge */}
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F4F6FA] dark:bg-[#15263F] text-[#5D6B82] dark:text-[#93A3BD] border border-[#E3E8F0] dark:border-[#22314A]">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <circle cx="12" cy="12" r="10" strokeWidth="2" />
                          <polyline points="12 6 12 12 16 14" strokeWidth="2" />
                        </svg>
                        <span>End: {displayEndTime || 'Not Set'}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#5D6B82] dark:text-[#93A3BD]">
                      <span>Teacher: <strong className="text-[#0E1B2E] dark:text-[#E8EEF8] font-semibold">{cls.instructor}</strong></span>
                      {(cls.classType || '').toLowerCase() === 'online' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700">
                          🌐 Online Class
                        </span>
                      )}
                    </div>

                    {/* Meeting link chip — visible directly on card for online classes */}
                    {(cls.classType || '').toLowerCase() === 'online' && cls.onlineLink && effectiveStatus !== 'completed' && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={cls.onlineLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors"
                          style={{
                            background: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#EFF6FF' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#F5F3FF' : '#F0FDF4',
                            color: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#1D4ED8' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#7C3AED' : '#065F46',
                            borderColor: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#BFDBFE' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#DDD6FE' : '#A7F3D0',
                          }}
                        >
                          <span>{cls.onlineLink.toLowerCase().includes('zoom.us') ? '📹 Zoom' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '💼 MS Teams' : '🔗 Meeting'}</span>
                          <span className="max-w-[180px] truncate opacity-70">{cls.onlineLink}</span>
                          <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0 self-end md:self-center flex items-center gap-2">
                  {/* Show "Watch recording" only for ended classes whose recording is published. Never show drafts. */}
                  {effectiveStatus === 'completed' && cls.hasRecording && (
                    <button
                      type="button"
                      onClick={() => handleWatchRecording(cls)}
                      className="px-4 py-2 rounded-[10px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Play size={13} className="fill-current" />
                      <span>Watch recording</span>
                    </button>
                  )}

                  {cls.attended ? (
                    <div className="flex flex-col items-end gap-2">
                      <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#E2F5EC] text-[#0F7A4D] border border-[#A7F3D0]">
                        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span>Attended</span>
                      </div>
                      {/* Rejoin button for online classes (even after attending) */}
                      {(cls.classType || '').toLowerCase() === 'online' && cls.onlineLink && effectiveStatus !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => window.open(cls.onlineLink, '_blank', 'noopener,noreferrer')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[11px] font-semibold border transition-colors"
                          style={{
                            background: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#EFF6FF' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#F5F3FF' : '#F0FDF4',
                            color: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#1D4ED8' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#7C3AED' : '#065F46',
                            borderColor: cls.onlineLink.toLowerCase().includes('zoom.us') ? '#BFDBFE' : cls.onlineLink.toLowerCase().includes('teams.microsoft') ? '#DDD6FE' : '#A7F3D0',
                          }}
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          <span>Rejoin</span>
                        </button>
                      )}
                    </div>
                  ) : effectiveStatus === 'scheduled' ? (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#FFF1D6] text-[#9A5B00] border border-[#FDE68A]">
                      <span className="w-2 h-2 rounded-full bg-[#9A5B00] animate-pulse"></span>
                      <span>Not Started Yet</span>
                    </div>
                  ) : effectiveStatus === 'completed' ? (
                    <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#F4F6FA] dark:bg-[#15263F] text-[#5D6B82] dark:text-[#93A3BD] border border-[#E3E8F0] dark:border-[#22314A]">
                      <span>Class Ended</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJoinClass(cls)}
                      className="px-5 py-2 rounded-[10px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>{(cls.classType || '').toLowerCase() === 'online' ? 'Join Online Class' : 'Join Class'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Join Online Class Confirmation Modal */}
      {joinLinkModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
          onClick={() => setJoinLinkModal(null)}
        >
          <div
            className="bg-white dark:bg-[#0E1B2E] border border-[#E3E8F0] dark:border-[#22314A] rounded-[14px] shadow-2xl w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon */}
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 mx-auto mb-4">
              <svg className="w-7 h-7 text-blue-600 dark:text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-center text-[#0E1B2E] dark:text-[#E8EEF8] mb-1">
              Join Online Class
            </h3>
            <p className="text-xs text-center text-[#5D6B82] dark:text-[#93A3BD] mb-1">
              {joinLinkModal.courseTitle} — {joinLinkModal.date}
            </p>
            <p className="text-xs text-center text-[#5D6B82] dark:text-[#93A3BD] mb-4">
              Teacher: <strong className="text-[#0E1B2E] dark:text-[#E8EEF8]">{joinLinkModal.instructor}</strong>
            </p>

            {/* Detect platform */}
            {(() => {
              const link = joinLinkModal.onlineLink || '';
              const isZoom = link.toLowerCase().includes('zoom.us');
              const isTeams = link.toLowerCase().includes('teams.microsoft.com') || link.toLowerCase().includes('teams.live.com');
              const platformLabel = isZoom ? 'Zoom' : isTeams ? 'Microsoft Teams' : 'Meeting Platform';
              const platformIcon = isZoom ? '📹' : isTeams ? '💼' : '🔗';
              const platformColor = isZoom ? 'text-blue-500' : isTeams ? 'text-purple-500' : 'text-brand-navy';
              return (
                <div className="rounded-[10px] bg-[#F4F6FA] dark:bg-[#15263F] border border-[#E3E8F0] dark:border-[#22314A] p-3 mb-5">
                  <p className="text-[11px] text-[#5D6B82] dark:text-[#93A3BD] mb-1 font-semibold uppercase tracking-wider">Meeting Link</p>
                  <div className={`flex items-center gap-2 text-xs font-semibold ${platformColor}`}>
                    <span className="text-base">{platformIcon}</span>
                    <span>{platformLabel}</span>
                  </div>
                  <p className="text-[10px] text-[#5D6B82] dark:text-[#93A3BD] mt-1 break-all">{link}</p>
                </div>
              );
            })()}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setJoinLinkModal(null)}
                className="flex-1 px-4 py-2.5 rounded-[10px] border border-[#E3E8F0] dark:border-[#22314A] text-xs font-semibold text-[#5D6B82] dark:text-[#93A3BD] hover:bg-[#F4F6FA] dark:hover:bg-[#15263F] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmJoin(joinLinkModal)}
                className="flex-1 px-4 py-2.5 rounded-[10px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                Open & Join
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recording Player Modal */}
      {activeWatchingRecording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn" onClick={handleClosePlayer}>
          <div className="bg-white dark:bg-[#0E1B2E] border border-[#E3E8F0] dark:border-[#22314A] rounded-[14px] shadow-2xl max-w-3xl w-full p-5 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E8F0] dark:border-[#22314A]">
              <div>
                <h3 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                  {playbackData?.title || activeWatchingRecording.title || 'Class Recording'}
                </h3>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                  {activeWatchingRecording.courseTitle} • {activeWatchingRecording.date}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClosePlayer}
                className="p-1.5 rounded-lg text-[#5D6B82] hover:bg-[#F4F6FA] dark:hover:bg-[#1A2840] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4">
              {loadingWatch ? (
                <div className="aspect-video w-full bg-slate-900 rounded-[10px] flex flex-col items-center justify-center text-white gap-3">
                  <div className="w-8 h-8 border-3 border-white/20 border-t-[#0B4F8A] rounded-full animate-spin" />
                  <span className="text-xs text-slate-300">Generating secure time-limited playback link...</span>
                </div>
              ) : playbackData?.streamUrl ? (
                <div className="aspect-video w-full bg-black rounded-[10px] overflow-hidden">
                  {playbackData.streamUrl.startsWith('http') && !playbackData.streamUrl.includes('.mp4') && !playbackData.streamUrl.includes('/stream') ? (
                    <iframe
                      src={playbackData.streamUrl}
                      title="Class Stream"
                      className="w-full h-full border-none"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                      src={
                        playbackData.streamUrl.startsWith('http')
                          ? playbackData.streamUrl
                          : `${API_CONFIG.BASE_URL}${playbackData.streamUrl.startsWith('/') ? '' : '/'}${playbackData.streamUrl}`
                      }
                    >
                      Your browser does not support HTML5 video streaming.
                    </video>
                  )}
                </div>
              ) : (
                <div className="aspect-video w-full bg-[#F4F6FA] dark:bg-[#15263F] rounded-[10px] flex flex-col items-center justify-center p-6 text-center">
                  <Lock size={32} className="text-[#C0392B] mb-2" />
                  <h4 className="text-sm font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">Access Restricted</h4>
                  <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-1 max-w-sm">
                    Only students registered for this subject can watch this recording. Please register or complete payment for the course to unlock.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E3E8F0] dark:border-[#22314A]">
              <span className="text-[11px] text-[#5D6B82] dark:text-[#93A3BD]">
                Protected Class Stream • Valid for session
              </span>
              <button
                type="button"
                onClick={handleClosePlayer}
                className="px-4 py-2 rounded-[10px] border border-[#E3E8F0] dark:border-[#22314A] text-xs font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] hover:bg-[#F4F6FA] dark:hover:bg-[#15263F] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
