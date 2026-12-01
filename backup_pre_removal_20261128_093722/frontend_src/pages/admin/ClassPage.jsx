import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { getImageUrl } from '../../utils/imageUtils';
import {
  Image,
  MoreHorizontal,
  Play,
  Upload,
  Globe,
  EyeOff,
  RefreshCw,
  Trash2,
  X,
  Video,
  CheckCircle,
  AlertCircle,
  Clock,
  Calendar,
  RotateCcw,
  Filter,
  Pencil,
  Square,
  User,
  ExternalLink,
  Copy,
  Check,
  FileText,
  BookOpen,
  Download,
  Eye,
  Plus,
  Search
} from 'lucide-react';
import './ClassPage.css';

// Helper: Format Date for active session badge (e.g., "Tue, Oct 13, 2026")
const formatSessionDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const cleanDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
    const parts = cleanDate.split('-').map(Number);
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
  } catch (e) { }
  return dateStr;
};

// Helper: Determine if a class's scheduled date & end time have already elapsed
const isClassPastEndTime = (classItem) => {
  if (!classItem) return false;
  const s = (classItem.status || '').toLowerCase();
  if (s === 'completed' || s === 'ended' || s === 'finished') return true;
  if (s !== 'ongoing') return false;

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

// Component: Modern Teacher Profile Avatar with guaranteed circular clipping and graceful fallback
const TeacherAvatar = ({ profileImage, name = 'Teacher', size = 32 }) => {
  const [imageError, setImageError] = useState(false);
  const imageUrl = profileImage && !imageError ? getImageUrl(profileImage) : null;

  return (
    <div
      className="teacher-avatar-circle"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        minWidth: `${size}px`,
        minHeight: `${size}px`,
        maxWidth: `${size}px`,
        maxHeight: `${size}px`,
      }}
      title={name || 'Teacher'}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name || 'Teacher'}
          className="teacher-avatar-img"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="teacher-avatar-icon-fallback">
          <User size={size >= 32 ? 16 : 14} />
        </div>
      )}
    </div>
  );
};

// Component: Live Active Class Session Timer (ticking every second)
const ClassSessionLiveTimer = ({ classItem }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!classItem) return null;

  let sTime = classItem.startTime || '';
  let eTime = classItem.endTime || '';

  if ((!sTime || !eTime) && classItem.time && classItem.time.includes('-')) {
    const [s, e] = classItem.time.split('-');
    if (!sTime) sTime = s.trim();
    if (!eTime) eTime = e.trim();
  }

  const parseTime = (tStr) => {
    if (!tStr) return null;
    const isPM = /pm/i.test(tStr);
    const isAM = /am/i.test(tStr);
    const clean = tStr.replace(/(am|pm)/gi, '').trim();
    const parts = clean.split(':').map(Number);
    if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
    let hour = parts[0];
    const min = parts[1];
    if (isPM && hour < 12) hour += 12;
    if (isAM && hour === 12) hour = 0;
    return { hour, min };
  };

  const parsedStart = parseTime(sTime);
  const parsedEnd = parseTime(eTime);

  if (!parsedStart || !parsedEnd || !classItem.date) {
    return null;
  }

  const cleanDate = classItem.date.includes('T') ? classItem.date.split('T')[0] : classItem.date;
  const dateParts = cleanDate.split('-').map(Number);
  if (dateParts.length !== 3 || isNaN(dateParts[0]) || isNaN(dateParts[1]) || isNaN(dateParts[2])) {
    return null;
  }

  const startDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], parsedStart.hour, parsedStart.min, 0);
  const endDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], parsedEnd.hour, parsedEnd.min, 0);

  const startMs = startDate.getTime();
  const endMs = endDate.getTime();
  const totalSec = Math.max(0, Math.floor((endMs - startMs) / 1000));

  const formatTimer = (sec) => {
    if (isNaN(sec) || sec < 0) sec = 0;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  };

  // State 1: Currently Ongoing & In-session
  if (now >= startMs && now <= endMs) {
    const elapsedSec = Math.floor((now - startMs) / 1000);
    const remSec = Math.floor((endMs - now) / 1000);
    return (
      <span className="session-timer-badge session-timer-running" title={`Live session in progress. Elapsed: ${formatTimer(elapsedSec)}, Remaining: ${formatTimer(remSec)}`}>
        <span className="timer-pulse-dot" />
        <span className="timer-count-text">
          {formatTimer(elapsedSec)} / {formatTimer(totalSec)} ({formatTimer(remSec)} left)
        </span>
      </span>
    );
  }

  // State 2: Scheduled in the future (Upcoming)
  if (now < startMs) {
    const untilStartSec = Math.floor((startMs - now) / 1000);
    return (
      <span className="session-timer-badge session-timer-upcoming" title={`Starts at ${sTime}`}>
        <Clock size={13} className="session-chip-icon" />
        <span className="timer-count-text">Starts in {formatTimer(untilStartSec)}</span>
      </span>
    );
  }

  // State 3: Past End Time (Overdue / Scheduled Time Ended)
  return (
    <span className="session-timer-badge session-timer-ended" title={`Class ended at ${eTime}. Total scheduled duration was ${formatTimer(totalSec)}.`}>
      <Clock size={13} className="session-chip-icon" />
      <span className="timer-count-text">Duration: {formatTimer(totalSec)}</span>
      <span className="timer-sub-text">(Time Ended)</span>
    </span>
  );
};

// Component: Modern Active Class Session Widget (matches sleek horizontal card style from 1st pic)
const SubjectActiveSession = ({
  existingClass,
  subject,
  canEdit,
  canStart,
  endingClassId,
  handleEditClassClick,
  handleCloseClass,
  handleStartClassClick,
  handleStartScheduledClass,
  handleDeleteClass,
  formatSessionDate,
  formatTimeDisplay
}) => {
  const [now, setNow] = useState(Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!existingClass) return null;

  const isOngoing = (existingClass.status || '').toLowerCase() === 'ongoing';
  const isOnline = (existingClass.classType || '').toLowerCase() === 'online';
  const rawLink = (existingClass.onlineLink || '').trim();
  const hasLink = Boolean(rawLink);
  const cleanLink = hasLink ? (rawLink.startsWith('http://') || rawLink.startsWith('https://') ? rawLink : `https://${rawLink}`) : '';

  const getDisplayMeetingName = (url) => {
    if (!url) return 'Online Class';
    try {
      const full = url.startsWith('http') ? url : `https://${url}`;
      const parsed = new URL(full);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('zoom.us')) return 'Zoom Meeting';
      if (host.includes('meet.google.com')) return 'Google Meet';
      if (host.includes('teams.microsoft.com') || host.includes('teams.live.com')) return 'MS Teams';
      if (host.includes('webex.com')) return 'Webex';
      return host.replace(/^www\./, '');
    } catch (e) {
      return 'Online Meeting';
    }
  };

  const handleCopyLink = async (e, linkToCopy) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!linkToCopy) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(linkToCopy);
      } else {
        const ta = document.createElement('textarea');
        ta.value = linkToCopy;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  let sTime = existingClass.startTime || '';
  let eTime = existingClass.endTime || '';

  if ((!sTime || !eTime) && existingClass.time && existingClass.time.includes('-')) {
    const [s, e] = existingClass.time.split('-');
    if (!sTime) sTime = s.trim();
    if (!eTime) eTime = e.trim();
  }

  const parseTime = (tStr) => {
    if (!tStr) return null;
    const isPM = /pm/i.test(tStr);
    const isAM = /am/i.test(tStr);
    const clean = tStr.replace(/(am|pm)/gi, '').trim();
    const parts = clean.split(':').map(Number);
    if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
    let hour = parts[0];
    const min = parts[1];
    if (isPM && hour < 12) hour += 12;
    if (isAM && hour === 12) hour = 0;
    return { hour, min };
  };

  const parsedStart = parseTime(sTime);
  const parsedEnd = parseTime(eTime);

  const cleanDate = existingClass.date?.includes('T') ? existingClass.date.split('T')[0] : (existingClass.date || '');
  const dateParts = cleanDate ? cleanDate.split('-').map(Number) : [];

  const formatTimer = (sec) => {
    if (isNaN(sec) || sec < 0) sec = 0;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  };

  let statusText = isOngoing ? 'Live now' : 'Scheduled';
  let statusMode = isOngoing ? 'live' : 'scheduled';
  let timeRemainingText = '';
  let progressPercent = 0;

  if (isOngoing) {
    statusMode = 'live';
    statusText = 'Live now';
    if (parsedStart && parsedEnd && dateParts.length === 3 && !isNaN(dateParts[0]) && !isNaN(dateParts[1]) && !isNaN(dateParts[2])) {
      const startDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], parsedStart.hour, parsedStart.min, 0);
      const endDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], parsedEnd.hour, parsedEnd.min, 0);
      const startMs = startDate.getTime();
      const endMs = endDate.getTime();
      const totalSec = Math.max(1, Math.floor((endMs - startMs) / 1000));

      // Calculate actual start time: timer starts from the moment "Start Class" was clicked
      const classIdStr = (existingClass._id || existingClass.id)?.toString();
      const classKey = `class_started_${classIdStr}`;
      let actualStartMs = null;
      if (existingClass.startedAt) {
        actualStartMs = new Date(existingClass.startedAt).getTime();
      } else {
        const localStarted = localStorage.getItem(classKey);
        if (localStarted && !isNaN(Number(localStarted))) {
          actualStartMs = Number(localStarted);
        } else {
          actualStartMs = now;
          localStorage.setItem(classKey, now.toString());
        }
      }

      const elapsedSec = Math.max(0, Math.floor((now - actualStartMs) / 1000));
      const remSec = Math.max(0, totalSec - elapsedSec);
      if (remSec > 0) {
        statusMode = 'live';
        statusText = 'Live now';
        timeRemainingText = `${formatTimer(remSec)} left`;
        progressPercent = Math.min(100, Math.max(0, (elapsedSec / totalSec) * 100));
      } else {
        statusMode = 'ended';
        statusText = 'Ended';
        timeRemainingText = 'Class time completed';
        progressPercent = 100;
      }
    } else {
      timeRemainingText = '';
      progressPercent = 40;
    }
  } else {
    // Scheduled: Waiting for teacher/admin to explicitly start class
    statusMode = 'scheduled';
    statusText = 'Scheduled';
    progressPercent = 0;
    timeRemainingText = 'Ready to start';
  }

  const isEnding = endingClassId === (existingClass._id || existingClass.id)?.toString();

  return (
    <div className="active-session-cell-content">
      {/* Left: Info Block */}
      <div className="session-info-block">
        <div className="session-status-row">
          <div className={`session-status-badge session-status-${statusMode}`}>
            <span className="session-live-dot" />
            <span className="session-live-text">{statusText}</span>
            {existingClass.topic && (
              <span className="session-topic-inline" title={`Topic: ${existingClass.topic}`}>
                • {existingClass.topic}
              </span>
            )}
          </div>
          {timeRemainingText && (
            <span className="session-time-remaining">{timeRemainingText}</span>
          )}
        </div>

        {/* Thin progress track */}
        <div className="session-progress-track">
          <div
            className="session-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Meta row: Mode badge, Date, Time, and Online Meeting Link */}
        <div className="session-meta-row">
          {/* Class Mode Chip: Online vs Physical */}
          <span
            className={`session-mode-chip ${isOnline ? 'mode-chip-online' : 'mode-chip-physical'}`}
            title={`Class Mode: ${isOnline ? 'Online' : 'Physical'}`}
          >
            {isOnline ? (
              <Globe size={11} className="session-mode-icon" />
            ) : (
              <span className="session-mode-emoji" role="img" aria-label="Physical">🏫</span>
            )}
            <span>{isOnline ? 'Online' : 'Physical'}</span>
          </span>

          {/* Date chip */}
          <span className="session-meta-item" title="Class Date">
            <Calendar size={13} className="session-meta-icon" />
            <span>{formatSessionDate(existingClass.date)}</span>
          </span>

          {/* Time chip */}
          <span className="session-meta-item" title="Scheduled Class Time">
            <Clock size={13} className="session-meta-icon" />
            <span>{formatTimeDisplay(existingClass.startTime, existingClass.endTime, existingClass.time)}</span>
          </span>

          {/* If Online and has meeting link: Link chip with copy button */}
          {isOnline && hasLink && (
            <div className="session-link-wrapper" title={`Meeting URL: ${cleanLink}`}>
              <a
                href={cleanLink}
                target="_blank"
                rel="noopener noreferrer"
                className="session-online-link-chip"
                onClick={(e) => e.stopPropagation()}
              >
                <Video size={12} className="session-link-icon" />
                <span className="session-link-text">{getDisplayMeetingName(cleanLink)}</span>
                <ExternalLink size={11} className="session-link-ext-icon" />
              </a>
              <button
                type="button"
                className={`session-copy-btn ${copiedLink ? 'copied' : ''}`}
                onClick={(e) => handleCopyLink(e, cleanLink)}
                title={copiedLink ? 'Copied to clipboard!' : 'Copy meeting link'}
              >
                {copiedLink ? <Check size={11} className="copy-icon-check" /> : <Copy size={11} />}
                <span>{copiedLink ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          )}

          {/* If Online but no meeting link yet: Quick + Add Link prompt */}
          {isOnline && !hasLink && canEdit && (
            <button
              type="button"
              className="session-no-link-chip"
              onClick={(e) => {
                e.stopPropagation();
                handleEditClassClick(existingClass);
              }}
              title="No meeting link added yet. Click to add link."
            >
              <Video size={11} className="session-link-icon" />
              <span>+ Add Link</span>
            </button>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="actions-button-row">
        {isOngoing ? (
          <>
            {isOnline && hasLink && (
              <a
                href={cleanLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-action-join-link"
                title={`Join live meeting: ${cleanLink}`}
              >
                <Video size={13} className="btn-action-icon" />
                <span>Join Class</span>
              </a>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  className="btn-action-update-outline"
                  onClick={() => handleEditClassClick(existingClass)}
                  title="Update Class Date & Time"
                >
                  <Pencil size={14} className="btn-action-icon" />
                  <span>Update</span>
                </button>
                <button
                  type="button"
                  className="btn-action-end-outline"
                  onClick={() => handleCloseClass(existingClass._id || existingClass.id)}
                  disabled={isEnding}
                  title="End this live class"
                >
                  <Square size={11} fill="currentColor" stroke="currentColor" className="btn-action-icon btn-action-stop-icon" />
                  <span>{isEnding ? 'Ending...' : 'End class'}</span>
                </button>
              </>
            )}
            {canStart && (
              <button
                type="button"
                className="btn-action-add-outline"
                onClick={() => handleStartClassClick(subject)}
                title="Add another session for this subject"
              >
                <span>+ Add Class</span>
              </button>
            )}
          </>
        ) : (
          <>
            {/* Start Class Button for Scheduled Session in Subjects Overview */}
            {canStart && handleStartScheduledClass && (
              <button
                type="button"
                className="btn-action-start-class"
                onClick={() => handleStartScheduledClass(existingClass, subject)}
                title={`Start live class for ${subject?.name || 'this subject'}`}
              >
                <Play size={13} fill="currentColor" className="btn-action-icon" />
                <span>Start Class</span>
              </button>
            )}
            {isOnline && hasLink && (
              <a
                href={cleanLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-action-join-link btn-action-join-scheduled"
                title={`Open meeting link: ${cleanLink}`}
              >
                <Video size={13} className="btn-action-icon" />
                <span>Join Class</span>
              </a>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  className="btn-action-update-outline"
                  onClick={() => handleEditClassClick(existingClass)}
                  title="Update Scheduled Date & Time"
                >
                  <Pencil size={14} className="btn-action-icon" />
                  <span>Update</span>
                </button>
                {handleDeleteClass && (
                  <button
                    type="button"
                    className="btn-action-delete-outline"
                    onClick={() => handleDeleteClass(existingClass._id || existingClass.id)}
                    title="Delete this scheduled class"
                  >
                    <Trash2 size={13} className="btn-action-icon" />
                    <span>Delete</span>
                  </button>
                )}
              </>
            )}
            {canStart && (
              <button
                type="button"
                className="btn-action-add-outline"
                onClick={() => handleStartClassClick(subject)}
                title="Schedule another session"
              >
                <span>+ Add Class</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const ClassPage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [activeTab, setActiveTab] = useState('classes'); // 'classes' or 'subjects'
  const [classSearchTerm, setClassSearchTerm] = useState('');
  const [subjectSearchTerm, setSubjectSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userType, setUserType] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [showClassModal, setShowClassModal] = useState(false);
  const navigate = useNavigate();
  const [showEditClassModal, setShowEditClassModal] = useState(false);
  const [selectedClassForEdit, setSelectedClassForEdit] = useState(null);
  const [classFormData, setClassFormData] = useState({
    date: '',
    time: '',
    startTime: '',
    endTime: '',
    classType: 'Physical',
    onlineLink: '',
    topic: ''
  });
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentAttendance, setStudentAttendance] = useState(null);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendancePeriod, setAttendancePeriod] = useState('weekly'); // 'weekly' or 'monthly'

  // Recording State & Modals
  const [showRecordingModal, setShowRecordingModal] = useState(false);
  const [recordingTargetClass, setRecordingTargetClass] = useState(null);
  const [recordingSourceType, setRecordingSourceType] = useState('file'); // 'file' or 'url'
  const [recordingFile, setRecordingFile] = useState(null);
  const [recordingUrlInput, setRecordingUrlInput] = useState('');
  const [recordingTitleInput, setRecordingTitleInput] = useState('');
  const [recordingDurationInput, setRecordingDurationInput] = useState('');
  const [recordingThumbnailFile, setRecordingThumbnailFile] = useState(null);
  const [recordingThumbnailPreview, setRecordingThumbnailPreview] = useState('');
  const [endingClassId, setEndingClassId] = useState(null);
  const [recordingThumbnailUrlInput, setRecordingThumbnailUrlInput] = useState('');
  const [isUploadingRecording, setIsUploadingRecording] = useState(false);
  const [recordingHasExpiration, setRecordingHasExpiration] = useState(false);
  const [recordingExpiresAtInput, setRecordingExpiresAtInput] = useState('');

  // Re-enable Expired Recording Modal State
  const [reEnableModal, setReEnableModal] = useState({
    isOpen: false,
    classItem: null,
    hasExpiration: true,
    expiresAt: '',
    submitting: false
  });

  // Study Materials State & Modals (Tutes & Short Notes)
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [materialSearchTerm, setMaterialSearchTerm] = useState('');
  const [materialSubjectFilter, setMaterialSubjectFilter] = useState('All');
  const [materialTypeFilter, setMaterialTypeFilter] = useState('All');
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [materialFile, setMaterialFile] = useState(null);
  const [isUploadingMaterial, setIsUploadingMaterial] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState(null);

  const fetchMaterials = async () => {
    try {
      setLoadingMaterials(true);
      const res = await fetch(`${API_CONFIG.API_URL}/study-materials`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setMaterials(json.data);
      }
    } catch (e) {
      console.warn('Could not fetch study materials:', e);
    } finally {
      setLoadingMaterials(false);
    }
  };

  // Consolidated teacher list for materials dropdown (extracts clean id and name from both subjects & classes)
  const teacherList = useMemo(() => {
    const map = new Map();
    (subjects || []).forEach(s => {
      const t = s.conductedBy;
      if (t) {
        if (typeof t === 'object' && t.name) {
          const id = (t._id || t.name).toString();
          if (!map.has(id)) map.set(id, { id, name: t.name });
        } else if (typeof t === 'string' && t.trim()) {
          if (!map.has(t)) map.set(t, { id: t, name: t });
        }
      }
    });
    (classes || []).forEach(c => {
      const teacher = c.teacherId || c.subjectId?.conductedBy;
      if (teacher && teacher.name) {
        const id = (teacher._id || teacher.name).toString();
        if (!map.has(id)) map.set(id, { id, name: teacher.name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [subjects, classes]);

  const [materialFormData, setMaterialFormData] = useState({
    title: '',
    subject: '',
    teacherId: '',
    teacherName: '',
    materialType: 'Tute',
    grade: 'All Grades',
    lessonTopic: '',
    description: '',
    fileUrl: '',
    fileName: '',
    fileSize: '',
    status: 'Published'
  });
  const [materialErrors, setMaterialErrors] = useState({});
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  useEffect(() => {
    fetchMaterials();
  }, []);

  const handleOpenAddMaterial = () => {
    setEditingMaterial(null);
    setMaterialErrors({});
    setIsDraggingFile(false);
    const defaultSubject = subjects[0]?.name || '';
    let defaultTeacherName = '';
    let defaultTeacherId = '';
    if (subjects[0]?.conductedBy) {
      const cond = subjects[0].conductedBy;
      if (typeof cond === 'object' && cond.name) {
        defaultTeacherName = cond.name;
        defaultTeacherId = (cond._id || cond.name).toString();
      } else if (typeof cond === 'string') {
        defaultTeacherName = cond;
        defaultTeacherId = cond;
      }
    }
    setMaterialFormData({
      title: '',
      subject: defaultSubject,
      teacherId: defaultTeacherId,
      teacherName: defaultTeacherName,
      materialType: 'Tute',
      grade: 'All Grades',
      lessonTopic: '',
      description: '',
      fileUrl: '',
      fileName: '',
      fileSize: '',
      status: 'Published'
    });
    setMaterialFile(null);
    setShowMaterialModal(true);
  };

  const handleOpenEditMaterial = (mat) => {
    setEditingMaterial(mat);
    setMaterialErrors({});
    setIsDraggingFile(false);
    let initialTeacherName = mat.teacherName || '';
    let initialTeacherId = '';
    const matched = teacherList.find(t => t.name === initialTeacherName || t.id === initialTeacherName);
    if (matched) {
      initialTeacherId = matched.id;
      initialTeacherName = matched.name;
    } else if (initialTeacherName) {
      initialTeacherId = initialTeacherName;
    }

    setMaterialFormData({
      title: mat.title || '',
      subject: mat.subject || '',
      teacherId: initialTeacherId,
      teacherName: initialTeacherName,
      materialType: mat.materialType || 'Tute',
      grade: mat.grade || 'All Grades',
      lessonTopic: mat.lessonTopic || '',
      description: mat.description || '',
      fileUrl: mat.fileUrl || '',
      fileName: mat.fileName || '',
      fileSize: mat.fileSize || '',
      status: mat.status || 'Published'
    });
    setMaterialFile(null);
    setShowMaterialModal(true);
  };

  const updateMaterialField = (field, value) => {
    setMaterialFormData(prev => ({ ...prev, [field]: value }));
    if (materialErrors[field]) {
      setMaterialErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleMaterialSubjectChange = (e) => {
    const selSubName = e.target.value;
    updateMaterialField('subject', selSubName);

    const foundSub = subjects.find(s => s.name === selSubName);
    if (foundSub?.conductedBy) {
      const cond = foundSub.conductedBy;
      if (typeof cond === 'object' && cond.name) {
        setMaterialFormData(prev => ({
          ...prev,
          subject: selSubName,
          teacherName: cond.name,
          teacherId: (cond._id || cond.name).toString()
        }));
      } else if (typeof cond === 'string') {
        setMaterialFormData(prev => ({
          ...prev,
          subject: selSubName,
          teacherName: cond,
          teacherId: cond
        }));
      }
    }
  };

  const handleMaterialTeacherChange = (e) => {
    const selectedId = e.target.value;
    const found = teacherList.find(t => t.id === selectedId);
    setMaterialFormData(prev => ({
      ...prev,
      teacherId: selectedId,
      teacherName: found ? found.name : ''
    }));
  };

  const handleMaterialFileSelected = (file) => {
    if (!file) return;
    const maxSizeBytes = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSizeBytes) {
      setMaterialErrors(prev => ({
        ...prev,
        file: `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 50MB limit.`
      }));
      return;
    }

    const allowedExtensions = ['.pdf', '.docx', '.doc', '.pptx', '.ppt', '.jpg', '.jpeg', '.png'];
    const lowerName = file.name.toLowerCase();
    const isAllowed = allowedExtensions.some(ext => lowerName.endsWith(ext));
    if (!isAllowed) {
      setMaterialErrors(prev => ({
        ...prev,
        file: 'Supported formats are PDF, DOCX, PPTX, JPG, PNG.'
      }));
      return;
    }

    setMaterialErrors(prev => {
      const next = { ...prev };
      delete next.file;
      return next;
    });

    setMaterialFile(file);
    setMaterialFormData(prev => ({
      ...prev,
      fileName: file.name,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`
    }));
  };

  const handleRemoveMaterialFile = (e) => {
    e?.stopPropagation();
    setMaterialFile(null);
    setMaterialFormData(prev => ({
      ...prev,
      fileName: '',
      fileSize: '',
      fileUrl: ''
    }));
    const fileInput = document.getElementById('material-file-upload-input');
    if (fileInput) fileInput.value = '';
  };

  const handleSaveMaterial = async (e) => {
    e?.preventDefault();

    // Required fields validation
    const errs = {};
    if (!materialFormData.title.trim()) {
      errs.title = 'Title is required';
    }
    if (!materialFormData.subject.trim()) {
      errs.subject = 'Subject is required';
    }
    if (!materialFormData.materialType.trim()) {
      errs.materialType = 'Category is required';
    }
    if (!editingMaterial && !materialFile && !materialFormData.fileUrl) {
      errs.file = 'Please upload a document file (PDF, DOCX, etc.)';
    }

    if (Object.keys(errs).length > 0) {
      setMaterialErrors(errs);
      return;
    }

    try {
      setIsUploadingMaterial(true);
      const formData = new FormData();
      formData.append('title', materialFormData.title.trim());
      formData.append('subject', materialFormData.subject.trim());
      formData.append('teacherName', materialFormData.teacherName.trim() || 'Teacher');
      if (materialFormData.teacherId) {
        formData.append('teacherId', materialFormData.teacherId);
      }
      formData.append('materialType', materialFormData.materialType);
      formData.append('grade', materialFormData.grade || 'All Grades');
      formData.append('lessonTopic', materialFormData.lessonTopic || '');
      formData.append('description', materialFormData.description || '');
      formData.append('status', materialFormData.status || 'Published');

      if (materialFile) {
        formData.append('materialFile', materialFile);
      } else if (materialFormData.fileUrl) {
        formData.append('fileUrl', materialFormData.fileUrl);
        formData.append('fileName', materialFormData.fileName || 'Document.pdf');
        formData.append('fileSize', materialFormData.fileSize || '1.0 MB');
      }

      const url = editingMaterial
        ? `${API_CONFIG.API_URL}/study-materials/${editingMaterial._id}`
        : `${API_CONFIG.API_URL}/study-materials`;
      const method = editingMaterial ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.success) {
        showSuccessModal(
          editingMaterial ? 'Material Updated' : 'Material Uploaded',
          editingMaterial ? 'Study material updated successfully.' : 'Tute / Short Note uploaded and published to Student Portal successfully!'
        );
        setShowMaterialModal(false);
        setEditingMaterial(null);
        setMaterialFile(null);
        setMaterialErrors({});
        await fetchMaterials();
      } else {
        showErrorModal('Upload Failed', data.message || 'Failed to save study material.');
      }
    } catch (err) {
      console.error('Error saving study material:', err);
      showErrorModal('Upload Error', err.message || 'An error occurred while uploading.');
    } finally {
      setIsUploadingMaterial(false);
    }
  };

  const handleDeleteMaterial = (material) => {
    showConfirm({
      title: 'Delete Study Material?',
      message: `Are you sure you want to delete "${material.title}"? It will be removed from both the Admin and Student Portals.`,
      confirmText: 'Delete',
      confirmBtnColor: '#dc2626',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_CONFIG.API_URL}/study-materials/${material._id}`, {
            method: 'DELETE'
          });
          const data = await res.json();
          if (res.ok && data.success) {
            setMaterials(prev => prev.filter(m => m._id !== material._id));
            showSuccessModal('Material Deleted', 'The study material has been removed.');
          } else {
            showErrorModal('Error', data.message || 'Failed to delete material.');
          }
        } catch (err) {
          console.error('Error deleting material:', err);
          showErrorModal('Network Error', 'Could not delete material.');
        }
      }
    });
  };

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter(mat => {
      const q = materialSearchTerm.trim().toLowerCase();
      if (q) {
        const matchTitle = (mat.title || '').toLowerCase().includes(q);
        const matchSub = (mat.subject || '').toLowerCase().includes(q);
        const matchTeacher = (mat.teacherName || '').toLowerCase().includes(q);
        const matchTopic = (mat.lessonTopic || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSub && !matchTeacher && !matchTopic) return false;
      }
      if (materialSubjectFilter !== 'All') {
        if ((mat.subject || '').toLowerCase() !== materialSubjectFilter.toLowerCase()) return false;
      }
      if (materialTypeFilter !== 'All') {
        if (mat.materialType !== materialTypeFilter) return false;
      }
      return true;
    });
  }, [materials, materialSearchTerm, materialSubjectFilter, materialTypeFilter]);

  const hasActiveMaterialFilters = Boolean(
    materialSearchTerm.trim() !== '' ||
    materialSubjectFilter !== 'All' ||
    materialTypeFilter !== 'All'
  );

  const handleResetMaterialFilters = () => {
    setMaterialSearchTerm('');
    setMaterialSubjectFilter('All');
    setMaterialTypeFilter('All');
  };

  const formatMaterialDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  // Row Action Dropdown (⋯ menu) - Smart Viewport Positioning
  const [activeMenuClassId, setActiveMenuClassId] = useState(null);
  const [menuCoords, setMenuCoords] = useState(null);

  // Column Filter States
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('all');
  const [selectedModeFilter, setSelectedModeFilter] = useState('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [selectedRecordingFilter, setSelectedRecordingFilter] = useState('all');

  // Video Preview Modal
  const [previewRecordingClass, setPreviewRecordingClass] = useState(null);

  // Confirmation Dialog Modal (for Publish / Unpublish / Delete)
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    confirmType: 'primary', // 'primary' or 'danger'
    onConfirm: null
  });

  const showSuccessModal = (title, message) => {
    showSuccess(title, message);
  };

  const showErrorModal = (title, message) => {
    showError(title, message);
  };

  const getAuthToken = () => {
    return localStorage.getItem('adminToken') || localStorage.getItem('token') || '';
  };
  const token = getAuthToken();

  useEffect(() => {
    fetchUserInfo();
    fetchSubjects();
    fetchAllClasses();
  }, []);

  useEffect(() => {
    if (currentUserId && userType) {
      fetchAllClasses();
    }
  }, [currentUserId, userType]);

  // Helper: Open/Toggle smart row actions menu
  const handleToggleRowMenu = (e, classId) => {
    e.stopPropagation();
    if (activeMenuClassId === classId) {
      setActiveMenuClassId(null);
      setMenuCoords(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuEstimatedHeight = 310;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpwards = spaceBelow < menuEstimatedHeight && rect.top > menuEstimatedHeight;

      setMenuCoords({
        top: openUpwards ? undefined : Math.min(rect.bottom + 4, window.innerHeight - menuEstimatedHeight),
        bottom: openUpwards ? Math.max(window.innerHeight - rect.top + 4, 10) : undefined,
        right: Math.max(window.innerWidth - rect.right, 10),
        openUpwards
      });
      setActiveMenuClassId(classId);
    }
  };

  const handleCloseRowMenu = () => {
    setActiveMenuClassId(null);
    setMenuCoords(null);
  };

  // Close row action dropdown when clicking outside or scrolling
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.row-actions-dropdown-container') && !e.target.closest('.row-actions-menu')) {
        handleCloseRowMenu();
      }
    };
    const handleScrollOrResize = () => {
      handleCloseRowMenu();
    };

    document.addEventListener('click', handleOutsideClick);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const fetchUserInfo = () => {
    // Get current user ID and type from localStorage
    const userData = localStorage.getItem('user');
    const userTypeData = localStorage.getItem('userType');

    if (userData) {
      const user = JSON.parse(userData);
      setCurrentUserId(user.id);
      setUserType(user.type || userTypeData);
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await response.json();
      if (data.success) {
        setSubjects(data.data || []);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch subjects');
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching subjects:', err);
      setError('Failed to fetch subjects');
      setLoading(false);
    }
  };

  const fetchAllClasses = async () => {
    try {
      const currentToken = getAuthToken();
      const response = await fetch(`${API_CONFIG.API_URL}/classes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        }
      });

      const data = await response.json();
      if (data.success) {
        const userData = localStorage.getItem('user');
        const userTypeData = localStorage.getItem('userType');
        let parsedUser = null;
        if (userData) {
          try { parsedUser = JSON.parse(userData); } catch (e) { }
        }
        const uType = parsedUser?.type || userTypeData || userType;
        const uId = parsedUser?.id || parsedUser?._id || currentUserId;

        // Filter by teacher if not admin
        if (uType !== 'admin' && uId) {
          const filtered = data.data.filter(classItem => {
            const teacherId = classItem.teacherId?._id || classItem.teacherId;
            return teacherId?.toString() === uId?.toString();
          });
          setClasses(filtered);
        } else {
          setClasses(data.data);
        }
      }
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const formatTimeDisplay = (startTime, endTime, rawTime) => {
    const to12h = (t) => {
      if (!t) return '';
      const parts = t.split(':');
      if (parts.length < 2) return t;
      let hour = parseInt(parts[0], 10);
      const min = parts[1];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12 || 12;
      return `${hour}:${min} ${ampm}`;
    };

    if (startTime && endTime) {
      return `${to12h(startTime)} - ${to12h(endTime)}`;
    }
    if (startTime) {
      return to12h(startTime);
    }
    if (rawTime && rawTime.includes('-')) {
      const [s, e] = rawTime.split('-');
      return `${to12h(s.trim())} - ${to12h(e.trim())}`;
    }
    return rawTime || 'N/A';
  };

  const getSubjectInitials = (name) => {
    if (!name) return 'SB';
    const words = name.trim().split(/\s+/);
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[1][0]).toUpperCase();
  };

  // Unique filter options derived from current subjects and classes
  const uniqueSubjects = useMemo(() => {
    const map = new Map();
    (subjects || []).forEach(s => {
      if (s?._id && s?.name) map.set(s._id.toString(), { id: s._id.toString(), name: s.name });
    });
    (classes || []).forEach(c => {
      const s = c.subjectId;
      if (s && (s._id || s.name)) {
        const id = (s._id || s.name).toString();
        const name = s.name || 'Unnamed';
        if (!map.has(id)) map.set(id, { id, name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [subjects, classes]);

  const uniqueTeachers = useMemo(() => {
    const map = new Map();
    (classes || []).forEach(c => {
      const teacher = c.teacherId || c.subjectId?.conductedBy;
      if (teacher && teacher.name) {
        const id = (teacher._id || teacher.name).toString();
        if (!map.has(id)) map.set(id, { id, name: teacher.name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [classes]);

  const hasActiveFilters = Boolean(
    classSearchTerm.trim() ||
    (selectedSubjectFilter && selectedSubjectFilter !== 'all') ||
    (selectedTeacherFilter && selectedTeacherFilter !== 'all') ||
    (selectedModeFilter && selectedModeFilter !== 'all') ||
    selectedDateFilter ||
    (selectedStatusFilter && selectedStatusFilter !== 'all') ||
    (selectedRecordingFilter && selectedRecordingFilter !== 'all')
  );

  const handleResetAllFilters = () => {
    setClassSearchTerm('');
    setSelectedSubjectFilter('all');
    setSelectedTeacherFilter('all');
    setSelectedModeFilter('all');
    setSelectedDateFilter('');
    setSelectedStatusFilter('all');
    setSelectedRecordingFilter('all');
  };

  const filteredClassesList = useMemo(() => {
    return classes.filter(cls => {
      // 1. Keyword search (Subject, Teacher, Date, Time, Status)
      if (classSearchTerm.trim()) {
        const term = classSearchTerm.trim().toLowerCase();
        const subjectName = (cls.subjectId?.name || '').toLowerCase();
        const teacherName = (cls.teacherId?.name || cls.subjectId?.conductedBy?.name || '').toLowerCase();
        const date = (cls.date || '').toLowerCase();
        const time = (cls.time || '').toLowerCase();
        const status = (cls.status || '').toLowerCase();
        const matchesSearch =
          subjectName.includes(term) ||
          teacherName.includes(term) ||
          date.includes(term) ||
          time.includes(term) ||
          status.includes(term);
        if (!matchesSearch) return false;
      }

      // 2. Subject Filter
      if (selectedSubjectFilter && selectedSubjectFilter !== 'all') {
        const sId = (cls.subjectId?._id || cls.subjectId)?.toString();
        const sName = cls.subjectId?.name;
        if (sId !== selectedSubjectFilter && sName !== selectedSubjectFilter) {
          return false;
        }
      }

      // 3. Teacher Filter (Conducted By)
      if (selectedTeacherFilter && selectedTeacherFilter !== 'all') {
        const tId = (cls.teacherId?._id || cls.teacherId)?.toString();
        const tName = cls.teacherId?.name || cls.subjectId?.conductedBy?.name;
        if (tId !== selectedTeacherFilter && tName !== selectedTeacherFilter) {
          return false;
        }
      }

      // 4. Class Mode Filter
      if (selectedModeFilter && selectedModeFilter !== 'all') {
        const mode = (cls.classType || 'Physical').toLowerCase();
        if (mode !== selectedModeFilter.toLowerCase()) {
          return false;
        }
      }

      // 5. Class Date Filter
      if (selectedDateFilter) {
        if (cls.date !== selectedDateFilter) {
          return false;
        }
      }

      // 6. Status Filter
      if (selectedStatusFilter && selectedStatusFilter !== 'all') {
        const hasEnded = isClassPastEndTime(cls);
        const effectiveStatus = hasEnded ? 'completed' : (cls.status || 'scheduled').toLowerCase();
        const targetFilter = selectedStatusFilter.toLowerCase();
        if (targetFilter === 'completed' || targetFilter === 'ended' || targetFilter === 'finished') {
          if (effectiveStatus !== 'completed' && effectiveStatus !== 'ended' && effectiveStatus !== 'finished') {
            return false;
          }
        } else if (effectiveStatus !== targetFilter) {
          return false;
        }
      }

      // 7. Recording Filter
      if (selectedRecordingFilter && selectedRecordingFilter !== 'all') {
        const hasRec = Boolean(cls.recording && cls.recording.trim());
        const isExp = isRecordingExpired(cls);
        const recStatus = cls.recording_status || (hasRec ? 'draft' : 'none');

        if (selectedRecordingFilter === 'expired') {
          if (!isExp) return false;
        } else if (selectedRecordingFilter === 'published') {
          if (isExp || recStatus !== 'published') return false;
        } else if (selectedRecordingFilter === 'draft') {
          if (isExp || recStatus !== 'draft' || !hasRec) return false;
        } else if (selectedRecordingFilter === 'not_uploaded') {
          if (hasRec) return false;
        }
      }

      return true;
    });
  }, [
    classes,
    classSearchTerm,
    selectedSubjectFilter,
    selectedTeacherFilter,
    selectedModeFilter,
    selectedDateFilter,
    selectedStatusFilter,
    selectedRecordingFilter
  ]);

  const filteredSubjectsList = useMemo(() => {
    const term = subjectSearchTerm.trim().toLowerCase();
    if (!term) return subjects;
    return subjects.filter(subject => {
      const subjectName = subject.name || '';
      const teacherName = subject.conductedBy?.name || '';
      return (
        subjectName.toLowerCase().includes(term) ||
        teacherName.toLowerCase().includes(term)
      );
    });
  }, [subjects, subjectSearchTerm]);

  const handleCloseClass = (classId) => {
    const targetId = (classId?._id || classId?.id || classId)?.toString();
    if (!targetId) return;

    showConfirm({
      title: 'End Class Session?',
      message: 'Are you sure you want to end this live class? Attendance will be marked for all attending students.',
      confirmText: 'End Class',
      confirmBtnColor: '#dc2626',
      onConfirm: async () => {
        setEndingClassId(targetId);
        try {
          const currentToken = getAuthToken();
          const response = await fetch(`${API_CONFIG.API_URL}/classes/${targetId}/close`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentToken}`
            }
          });

          const data = await response.json();

          if (response.ok && data.success) {
            try {
              localStorage.removeItem(`class_started_${targetId}`);
            } catch (e) {}
            // Optimistically update classes immediately so the active session badge turns back into "+ Add Class"
            setClasses(prev => prev.map(c => {
              const cId = (c._id || c.id)?.toString();
              return cId === targetId ? { ...c, status: 'completed' } : c;
            }));

            showSuccessModal(
              'Class Ended Successfully',
              data.attendance?.message || data.message || 'Class ended and attendance recorded.'
            );
            await fetchAllClasses();
            await fetchSubjects();
          } else {
            // If already completed or closed on server, update local UI so it doesn't get stuck
            if (data.message && data.message.toLowerCase().includes('already closed')) {
              try {
                localStorage.removeItem(`class_started_${targetId}`);
              } catch (e) {}
              setClasses(prev => prev.map(c => {
                const cId = (c._id || c.id)?.toString();
                return cId === targetId ? { ...c, status: 'completed' } : c;
              }));
              await fetchAllClasses();
              showSuccessModal('Class Already Closed', 'This class session is already completed.');
            } else {
              showErrorModal('Failed to End Class', data.message || 'Failed to end class');
            }
          }
        } catch (err) {
          console.error('Error ending class:', err);
          showErrorModal('Network Error', 'Network error. Please try again.');
        } finally {
          setEndingClassId(null);
        }
      }
    });
  };

  const handleStartScheduledClass = (classItem, subjectFallback) => {
    const classId = classItem._id || classItem.id;
    const subjectName = classItem.subjectId?.name || subjectFallback?.name || 'Class';
    showConfirm({
      title: 'Start Live Class?',
      message: `Are you sure you want to start the live class for "${subjectName}"? The class will become ONGOING and students can immediately join.`,
      confirmText: 'Start Class',
      confirmBtnColor: '#16a34a',
      onConfirm: async () => {
        try {
          const currentToken = getAuthToken();
          if (!currentToken) {
            showErrorModal('Session Expired', 'Please log in again to start classes.');
            return;
          }

          try {
            localStorage.setItem(`class_started_${classId}`, Date.now().toString());
          } catch (e) {}

          const response = await fetch(`${API_CONFIG.API_URL}/classes/${classId}/start`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentToken}`
            }
          });

          const data = await response.json();

          if (response.ok && data.success) {
            showSuccessModal(
              'Class Started Live!',
              `The class "${subjectName}" is now live (Ongoing). Students can now view and join this class.`
            );
            await fetchAllClasses();
            await fetchSubjects();
          } else {
            showErrorModal('Failed to Start', data.message || 'Could not start class.');
          }
        } catch (err) {
          console.error('Error starting class:', err);
          showErrorModal('Network Error', 'Network error. Please try again.');
        }
      }
    });
  };

  const handleStartClassClick = (subject) => {
    setSelectedSubject(subject);
    setShowClassModal(true);
    // Set default date to today, start time to current hour, and end time to 2 hours later
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    const endNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const endTimeStr = endNow.toTimeString().slice(0, 5);
    setClassFormData({
      date: dateStr,
      time: `${timeStr} - ${endTimeStr}`,
      startTime: timeStr,
      endTime: endTimeStr,
      classType: 'Physical',
      onlineLink: '',
      topic: ''
    });
  };

  const handleAddNewClassClick = () => {
    const eligibleSubjects = userType === 'admin'
      ? subjects
      : subjects.filter(s => (s.conductedBy?._id || s.conductedBy)?.toString() === currentUserId?.toString());
    const initialSubject = eligibleSubjects.length > 0 ? eligibleSubjects[0] : null;

    setSelectedSubject(initialSubject);
    setShowClassModal(true);

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    const endNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const endTimeStr = endNow.toTimeString().slice(0, 5);

    setClassFormData({
      date: dateStr,
      time: `${timeStr} - ${endTimeStr}`,
      startTime: timeStr,
      endTime: endTimeStr,
      classType: 'Physical',
      onlineLink: '',
      topic: ''
    });
  };

  const handleCloseModal = () => {
    setShowClassModal(false);
    setSelectedSubject(null);
    setClassFormData({ date: '', time: '', startTime: '', endTime: '', classType: 'Physical', onlineLink: '', topic: '' });
  };

  const handleStartClass = async () => {
    if (!selectedSubject || !selectedSubject._id) {
      showErrorModal('Selection Required', 'Please select a subject for the class');
      return;
    }
    if (!classFormData.date || !classFormData.startTime || !classFormData.endTime) {
      showErrorModal('Missing Information', 'Please select class date, start time, and end time');
      return;
    }

    const formattedTime = `${classFormData.startTime} - ${classFormData.endTime}`;

    try {
      const currentToken = getAuthToken();
      if (!currentToken) {
        showErrorModal('Session Expired', 'Please log in again to schedule classes.');
        return;
      }

      const response = await fetch(`${API_CONFIG.API_URL}/subjects/${selectedSubject._id}/start-class`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify({
          date: classFormData.date,
          time: formattedTime,
          startTime: classFormData.startTime,
          endTime: classFormData.endTime,
          classType: classFormData.classType || 'Physical',
          onlineLink: classFormData.classType === 'Online' ? (classFormData.onlineLink || '').trim() : '',
          topic: (classFormData.topic || '').trim(),
          status: 'scheduled'
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setShowClassModal(false);
        setSelectedSubject(null);
        await fetchAllClasses();
        await fetchSubjects();
        showSuccessModal(
          'Class Scheduled Successfully',
          `The class for "${selectedSubject.name}" (${classFormData.classType || 'Physical'}) has been scheduled for ${classFormData.date} (${formattedTime}). It will remain as "SCHEDULED" until you click "Start Class" to make it live for students.`
        );
      } else {
        showErrorModal('Failed to Schedule', data.message || 'Failed to schedule class');
      }
    } catch (err) {
      console.error('Error starting class:', err);
      showErrorModal('Network Error', 'Network error. Please try again.');
    }
  };

  const handleViewClassesClick = () => {
    navigate('/admin/classes/view');
  };

  const handleEditClassClick = (classItem) => {
    setSelectedClassForEdit(classItem);
    const sTime = classItem.startTime || (classItem.time ? classItem.time.split('-')[0]?.trim() : '');
    const eTime = classItem.endTime || (classItem.time && classItem.time.includes('-') ? classItem.time.split('-')[1]?.trim() : '');
    setClassFormData({
      date: classItem.date,
      time: classItem.time,
      startTime: sTime,
      endTime: eTime,
      classType: classItem.classType || 'Physical',
      onlineLink: classItem.onlineLink || '',
      topic: classItem.topic || ''
    });
    setShowEditClassModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditClassModal(false);
    setSelectedClassForEdit(null);
    setClassFormData({ date: '', time: '', startTime: '', endTime: '', classType: 'Physical', onlineLink: '', topic: '' });
  };

  const handleUpdateClass = async () => {
    if (!classFormData.date || !classFormData.startTime || !classFormData.endTime) {
      showErrorModal('Missing Information', 'Please select both date, start time, and end time');
      return;
    }

    const formattedTime = `${classFormData.startTime} - ${classFormData.endTime}`;

    try {
      const response = await fetch(`${API_CONFIG.API_URL}/classes/${selectedClassForEdit._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          date: classFormData.date,
          time: formattedTime,
          startTime: classFormData.startTime,
          endTime: classFormData.endTime,
          classType: classFormData.classType || 'Physical',
          onlineLink: classFormData.classType === 'Online' ? (classFormData.onlineLink || '').trim() : '',
          topic: (classFormData.topic || '').trim()
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setShowEditClassModal(false);
        setSelectedClassForEdit(null);
        await fetchAllClasses();
        await fetchSubjects();
        showSuccessModal('Class Updated', 'Class date and times updated successfully.');
      } else {
        showErrorModal('Failed to Update', data.message || 'Failed to update class');
      }
    } catch (err) {
      console.error('Error updating class:', err);
      showErrorModal('Network Error', 'Network error. Please try again.');
    }
  };

  const handleDeleteClass = (classId) => {
    showConfirm({
      title: 'Delete Class?',
      message: 'Are you sure you want to delete this class? It will be removed from the active class list.',
      confirmText: 'Delete',
      confirmBtnColor: '#dc2626',
      onConfirm: async () => {
        try {
          const response = await fetch(`${API_CONFIG.API_URL}/classes/${classId}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          });

          const data = await response.json();

          if (response.ok && data.success) {
            setClasses(prev => prev.filter(cls => cls._id !== classId));
            await fetchAllClasses();
            await fetchSubjects();
            showSuccessModal('Class Deleted', data.message || 'Class removed from list successfully.');
          } else {
            showErrorModal('Failed to Delete', data.message || 'Failed to delete class');
          }
        } catch (err) {
          console.error('Error deleting class:', err);
          showErrorModal('Network Error', 'Network error. Please try again.');
        }
      }
    });
  };

  // ==========================================
  // RECORDING ACTIONS & HANDLERS
  // ==========================================

  // Helper: Check if class recording has expired
  const isRecordingExpired = (classItem) => {
    if (!classItem || !classItem.recording || !classItem.recording_expires_at) return false;
    return new Date(classItem.recording_expires_at) < new Date();
  };

  // Helper: Format expiration date nicely
  const formatExpirationDate = (dateVal) => {
    if (!dateVal) return '';
    try {
      const d = new Date(dateVal);
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return String(dateVal);
    }
  };

  // Helper: Format class date nicely (e.g., "13 Oct 2026")
  const formatClassDate = (dateVal) => {
    if (!dateVal) return 'N/A';
    try {
      let d;
      if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal.trim())) {
        const [year, month, day] = dateVal.trim().split('-').map(Number);
        d = new Date(year, month - 1, day);
      } else {
        d = new Date(dateVal);
      }
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return String(dateVal);
    }
  };

  // Helper: Set expiry preset in days
  const setExpiryPresetDays = (days) => {
    const target = new Date();
    target.setDate(target.getDate() + days);
    const pad = (n) => String(n).padStart(2, '0');
    setRecordingExpiresAtInput(
      `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T23:59`
    );
    setRecordingHasExpiration(true);
  };

  const handleOpenUploadRecording = (classItem) => {
    setRecordingTargetClass(classItem);
    setRecordingFile(null);
    setRecordingUrlInput(classItem.recording && (classItem.recording.startsWith('http') || classItem.recording.startsWith('https')) ? classItem.recording : '');
    setRecordingTitleInput(classItem.recording_title || `${classItem.subjectId?.name || 'Class'} Lecture Recording`);
    setRecordingDurationInput(classItem.recording_duration || '2h 00m');
    setRecordingSourceType('file');

    if (classItem.recording_thumbnail) {
      const resolved = classItem.recording_thumbnail.startsWith('http')
        ? classItem.recording_thumbnail
        : `${API_CONFIG.BASE_URL}${classItem.recording_thumbnail.startsWith('/') ? '' : '/'}${classItem.recording_thumbnail}`;
      setRecordingThumbnailPreview(resolved);
      setRecordingThumbnailUrlInput(classItem.recording_thumbnail.startsWith('http') ? classItem.recording_thumbnail : '');
    } else {
      setRecordingThumbnailPreview('');
      setRecordingThumbnailUrlInput('');
    }

    if (classItem.recording_expires_at) {
      setRecordingHasExpiration(true);
      const d = new Date(classItem.recording_expires_at);
      const pad = (n) => String(n).padStart(2, '0');
      setRecordingExpiresAtInput(
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
      );
    } else {
      setRecordingHasExpiration(false);
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 14);
      const pad = (n) => String(n).padStart(2, '0');
      setRecordingExpiresAtInput(
        `${defaultDate.getFullYear()}-${pad(defaultDate.getMonth() + 1)}-${pad(defaultDate.getDate())}T23:59`
      );
    }

    setShowRecordingModal(true);
    setActiveMenuClassId(null);
  };

  const handleCloseRecordingModal = () => {
    setShowRecordingModal(false);
    setRecordingTargetClass(null);
    setRecordingFile(null);
    setRecordingUrlInput('');
    setRecordingTitleInput('');
    setRecordingDurationInput('');
    setRecordingThumbnailFile(null);
    setRecordingThumbnailPreview('');
    setRecordingThumbnailUrlInput('');
    setRecordingHasExpiration(false);
    setRecordingExpiresAtInput('');
    setIsUploadingRecording(false);
  };

  const handleSaveRecording = async (targetStatus = 'draft') => {
    if (!recordingTargetClass) return;

    if (recordingSourceType === 'file' && !recordingFile && !recordingTargetClass.recording) {
      showErrorModal('File Required', 'Please select a video file to upload.');
      return;
    }
    if (recordingSourceType === 'url' && !recordingUrlInput.trim()) {
      showErrorModal('URL Required', 'Please enter a valid video link.');
      return;
    }

    setIsUploadingRecording(true);
    try {
      const formData = new FormData();
      formData.append('status', targetStatus);
      formData.append('title', recordingTitleInput.trim() || `${recordingTargetClass.subjectId?.name || 'Class'} Lecture Recording`);
      formData.append('duration', recordingDurationInput.trim() || '2h 00m');

      // Expiration configuration
      if (recordingHasExpiration && recordingExpiresAtInput) {
        formData.append('recordingExpiresAt', new Date(recordingExpiresAtInput).toISOString());
        formData.append('hasExpiration', 'true');
      } else {
        formData.append('hasExpiration', 'false');
        formData.append('recordingExpiresAt', '');
      }

      if (recordingThumbnailFile) {
        formData.append('thumbnailFile', recordingThumbnailFile);
      } else if (recordingThumbnailUrlInput.trim()) {
        formData.append('thumbnailUrl', recordingThumbnailUrlInput.trim());
      } else if (recordingThumbnailPreview && recordingTargetClass.recording_thumbnail) {
        formData.append('thumbnailUrl', recordingTargetClass.recording_thumbnail);
      } else if (!recordingThumbnailPreview) {
        formData.append('thumbnailUrl', '');
      }

      if (recordingSourceType === 'file' && recordingFile) {
        formData.append('recordingFile', recordingFile);
      } else if (recordingSourceType === 'url') {
        formData.append('recordingUrl', recordingUrlInput.trim());
      } else if (recordingTargetClass.recording) {
        // keeping existing recording file/url, just updating status/title
        formData.append('recordingUrl', recordingTargetClass.recording);
      }

      const response = await fetch(`${API_CONFIG.API_URL}/classes/${recordingTargetClass._id}/recording`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (response.ok && data.success) {
        await fetchAllClasses();
        handleCloseRecordingModal();
        toastSuccess(targetStatus === 'published' ? 'Recording uploaded and published!' : 'Recording saved as draft');
      } else {
        showErrorModal('Upload Failed', data.message || 'Could not save recording');
      }
    } catch (err) {
      console.error('Error saving recording:', err);
      showErrorModal('Network Error', 'Failed to save recording. Check server connection.');
    } finally {
      setIsUploadingRecording(false);
    }
  };

  // Open Re-enable Modal for an Expired Recording
  const handleOpenReEnableModal = (classItem) => {
    setActiveMenuClassId(null);
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 14);
    const pad = (n) => String(n).padStart(2, '0');
    setReEnableModal({
      isOpen: true,
      classItem,
      hasExpiration: true,
      expiresAt: `${defaultDate.getFullYear()}-${pad(defaultDate.getMonth() + 1)}-${pad(defaultDate.getDate())}T23:59`,
      submitting: false
    });
  };

  // Confirm Re-enabling with preset or custom expiration
  const handleConfirmReEnable = async (extendDaysPreset = null, removeExpiry = false) => {
    if (!reEnableModal.classItem) return;
    setReEnableModal((prev) => ({ ...prev, submitting: true }));
    try {
      const payload = {
        status: 'published'
      };

      if (removeExpiry) {
        payload.hasExpiration = false;
        payload.recordingExpiresAt = '';
      } else if (extendDaysPreset) {
        payload.extendDays = extendDaysPreset;
      } else if (reEnableModal.hasExpiration && reEnableModal.expiresAt) {
        payload.recordingExpiresAt = new Date(reEnableModal.expiresAt).toISOString();
        payload.hasExpiration = true;
      } else {
        payload.hasExpiration = false;
        payload.recordingExpiresAt = '';
      }

      const response = await fetch(`${API_CONFIG.API_URL}/classes/${reEnableModal.classItem._id}/recording-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        await fetchAllClasses();
        toastSuccess(`Recording for "${reEnableModal.classItem.subjectId?.name || 'Class'}" re-enabled successfully!`);
        setReEnableModal({ isOpen: false, classItem: null, expiresAt: '', hasExpiration: true, submitting: false });
      } else {
        showErrorModal('Re-enable Failed', data.message || 'Could not re-enable recording');
      }
    } catch (err) {
      console.error('Error re-enabling recording:', err);
      showErrorModal('Network Error', 'Failed to re-enable recording. Check server connection.');
    } finally {
      setReEnableModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Publish / Unpublish Confirmation Dialog
  const handleTogglePublishConfirm = (classItem) => {
    setActiveMenuClassId(null);
    const isCurrentlyPublished = classItem.recording_status === 'published';
    const targetStatus = isCurrentlyPublished ? 'draft' : 'published';

    setConfirmDialog({
      isOpen: true,
      title: isCurrentlyPublished ? 'Unpublish Recording?' : 'Publish Recording?',
      message: isCurrentlyPublished
        ? `Are you sure you want to unpublish the recording for "${classItem.subjectId?.name}"? Students will no longer be able to watch it.`
        : `Are you sure you want to publish the recording for "${classItem.subjectId?.name}"? Registered students will immediately be able to watch it.`,
      confirmText: isCurrentlyPublished ? 'Unpublish' : 'Publish Now',
      confirmType: isCurrentlyPublished ? 'danger' : 'primary',
      onConfirm: async () => {
        try {
          const response = await fetch(`${API_CONFIG.API_URL}/classes/${classItem._id}/recording-status`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: targetStatus })
          });
          const data = await response.json();
          if (response.ok && data.success) {
            await fetchAllClasses();
            toastSuccess(`Recording is now ${targetStatus === 'published' ? 'Published' : 'Draft'}`);
          } else {
            showErrorModal('Action Failed', data.message || 'Could not update recording status');
          }
        } catch (err) {
          showErrorModal('Network Error', 'Failed to update status');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Delete Recording Confirmation Dialog
  const handleDeleteRecordingConfirm = (classItem) => {
    setActiveMenuClassId(null);
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Class Recording?',
      message: `Are you sure you want to delete the recording for "${classItem.subjectId?.name}"? This action cannot be undone.`,
      confirmText: 'Delete Recording',
      confirmType: 'danger',
      onConfirm: async () => {
        try {
          const response = await fetch(`${API_CONFIG.API_URL}/classes/${classItem._id}/recording`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          });
          const data = await response.json();
          if (response.ok && data.success) {
            await fetchAllClasses();
            toastSuccess('Recording deleted successfully');
          } else {
            showErrorModal('Delete Failed', data.message || 'Could not delete recording');
          }
        } catch (err) {
          showErrorModal('Network Error', 'Failed to delete recording');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleOpenPreview = (classItem) => {
    setActiveMenuClassId(null);
    setPreviewRecordingClass(classItem);
  };

  // Check if current user can start a class for a subject
  const canStartClass = (subject) => {
    // Admins can start any class
    if (userType === 'admin') {
      return true;
    }

    // Teachers can only start their own classes
    const teacherId = subject.conductedBy?._id || subject.conductedBy;
    return teacherId?.toString() === currentUserId?.toString();
  };

  // Find if an active/scheduled class exists for the given subject (prioritizes ongoing live class, then scheduled)
  const findClassForSubject = (subjectId) => {
    const subjectClasses = classes.filter(cls =>
      (cls.subjectId?._id || cls.subjectId)?.toString() === subjectId?.toString() &&
      !cls.isDeleted &&
      cls.status !== 'completed' &&
      cls.status !== 'cancelled' &&
      cls.status !== 'ended' &&
      cls.status !== 'finished' &&
      !isClassPastEndTime(cls)
    );
    const ongoing = subjectClasses.find(c => (c.status || '').toLowerCase() === 'ongoing');
    if (ongoing) return ongoing;
    const scheduled = subjectClasses.find(c => (c.status || '').toLowerCase() === 'scheduled');
    if (scheduled) return scheduled;
    return subjectClasses[0] || null;
  };

  // Search for student weekly attendance
  const handleSearchStudentAttendance = async () => {
    if (!studentSearchTerm.trim()) {
      showErrorModal('Required Field', 'Please enter a student ID or name');
      return;
    }

    setLoadingAttendance(true);
    setStudentAttendance(null);

    try {
      const searchTerm = studentSearchTerm.trim();
      const isLikelyId = /^[A-Za-z]*\d+$/.test(searchTerm) && searchTerm.length <= 20 && !searchTerm.includes(' ');
      const queryParam = isLikelyId ? 'studentId' : 'studentName';

      const response = await fetch(
        `${API_CONFIG.API_URL}/attempts/attendance/weekly?${queryParam}=${encodeURIComponent(searchTerm)}&period=${attendancePeriod}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setStudentAttendance(data);
        setShowAttendanceModal(true);
      } else {
        showErrorModal('No Records Found', data.message || 'Student not found or no attendance records for this period');
      }
    } catch (err) {
      console.error('Error fetching student attendance:', err);
      showErrorModal('Network Error', 'Network error. Please try again.');
    } finally {
      setLoadingAttendance(false);
    }
  };

  const refreshStudentAttendanceSilent = async () => {
    if (!studentAttendance?.student) return;
    try {
      const searchTerm = studentAttendance.student.studentId || studentAttendance.student.name;
      const queryParam = studentAttendance.student.studentId ? 'studentId' : 'studentName';
      const response = await fetch(
        `${API_CONFIG.API_URL}/attempts/attendance/weekly?${queryParam}=${encodeURIComponent(searchTerm)}&period=${attendancePeriod}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setStudentAttendance(data);
      }
    } catch {
      // silent background refresh
    }
  };

  // Live auto-refresh student attendance modal every 2 seconds
  useEffect(() => {
    if (!showAttendanceModal || !studentAttendance) return;
    const interval = setInterval(refreshStudentAttendanceSilent, 2000);
    return () => clearInterval(interval);
  }, [showAttendanceModal, studentAttendance?.student?.studentId, attendancePeriod]);

  const handleCloseAttendanceModal = () => {
    setShowAttendanceModal(false);
    setStudentAttendance(null);
    setStudentSearchTerm('');
  };

  // Generate attendance report (PDF or Excel)
  const handleGenerateAttendanceReport = (format = 'pdf') => {
    if (!studentAttendance) return;

    const period = attendancePeriod === 'weekly' ? 'Weekly' : 'Monthly';
    const studentName = studentAttendance.student.name;
    const studentId = studentAttendance.student.studentId;
    const dateRange = `${formatDate(studentAttendance.dateRange.start)} - ${formatDate(studentAttendance.dateRange.end)}`;

    const rows = [];
    if (studentAttendance.attendanceBySubject && studentAttendance.attendanceBySubject.length > 0) {
      studentAttendance.attendanceBySubject.forEach((subject) => {
        if (subject.classes && subject.classes.length > 0) {
          subject.classes.forEach((attempt) => {
            const teacher = attempt.classId?.teacherId?.name || 'N/A';
            const date = attempt.classId?.date || 'N/A';
            const time = attempt.classId?.time || 'N/A';
            const classStatus = attempt.classId?.status || 'N/A';
            const attendance = attempt.attendance === 'attended' ? 'Attended' :
              attempt.attendance === 'absent' ? 'Absent' : 'Pending';
            rows.push([
              subject.subjectName,
              teacher,
              date,
              time,
              classStatus,
              attendance
            ]);
          });
        }
      });
    }

    const sanitizedBase = `${period}_Attendance_${studentName}_${studentId}_${new Date().toISOString().slice(0, 10)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

    const reportConfig = {
      title: `Student ${period} Attendance Transcript`,
      subtitle: `Educo Institute of Higher Education • Attendance Report for ${studentName}`,
      headers: ['Subject', 'Teacher', 'Date', 'Time', 'Class Status', 'Attendance'],
      rows,
      filterInfo: [
        { label: 'Student', value: `${studentName} (${studentId})` },
        { label: 'Period', value: `${period} (${dateRange})` }
      ],
      summaryCards: [
        { label: 'Total Scheduled', value: studentAttendance.overallStatistics.totalClasses },
        { label: 'Attended', value: studentAttendance.overallStatistics.attended, color: 'green' },
        { label: 'Absent', value: studentAttendance.overallStatistics.absent, color: 'red' },
        { label: 'Pending', value: studentAttendance.overallStatistics.pending }
      ]
    };

    if (format === 'excel') {
      generateExcelReport({
        ...reportConfig,
        filename: `${sanitizedBase}.xlsx`
      });
      toastSuccess('Student attendance Excel report downloaded successfully');
    } else {
      generatePdfReport({
        ...reportConfig,
        filename: `${sanitizedBase}.pdf`
      });
      toastSuccess('Student attendance PDF report downloaded successfully');
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Format date and time for display
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const isTeacherUser = ['teacher', 'employee'].includes(userType);

  return (
    <div className="class-page">
      <Sidebar />
      <div className="class-main-content">
        <Topbar userName="Educo Admin" />

        <div className="class-content">
          {/* Breadcrumb & Modern Header (Matching SubjectsPage Layout) */}
          <div className="class-page-header">
            <div className="class-header-left">
              <h1 className="class-header-title">Class Management</h1>
              <p className="class-subtitle">
                {userType === 'admin'
                  ? 'View all class details and manage classes'
                  : 'View all subjects and start your assigned classes'}
              </p>
            </div>
            <div className="header-actions">
              {/* Working Search Box matching Image 2 (Subjects Header) */}
              <div className="subjects-search-wrapper">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="subjects-search-input"
                  placeholder={
                    activeTab === 'classes' ? 'Search by subject, teacher, date...' :
                    activeTab === 'subjects' ? 'Search by subject name, teacher...' :
                    'Search tutes, short notes, topic...'
                  }
                  value={
                    activeTab === 'classes' ? classSearchTerm :
                    activeTab === 'subjects' ? subjectSearchTerm :
                    materialSearchTerm
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeTab === 'classes') setClassSearchTerm(val);
                    else if (activeTab === 'subjects') setSubjectSearchTerm(val);
                    else setMaterialSearchTerm(val);
                  }}
                  aria-label="Search"
                />
                {Boolean(
                  (activeTab === 'classes' && classSearchTerm) ||
                  (activeTab === 'subjects' && subjectSearchTerm) ||
                  (activeTab === 'materials' && materialSearchTerm)
                ) && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => {
                      if (activeTab === 'classes') setClassSearchTerm('');
                      else if (activeTab === 'subjects') setSubjectSearchTerm('');
                      else setMaterialSearchTerm('');
                    }}
                    title="Clear search"
                    aria-label="Clear search query"
                  >
                    ×
                  </button>
                )}
              </div>

              {(userType === 'admin' || isTeacherUser) && activeTab !== 'materials' && (
                <button
                  type="button"
                  className="btn-add-class-primary"
                  onClick={handleAddNewClassClick}
                  title="Add / Schedule a new class"
                >
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add Class</span>
                </button>
              )}
              {(userType === 'admin' || isTeacherUser) && (
                <button
                  type="button"
                  className="btn-view-classes-outlined"
                  onClick={handleViewClassesClick}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>View My Classes</span>
                </button>
              )}
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}



          {/* Class Tabs: All Classes & Subjects Overview */}
          <div className="class-page-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'classes'}
              className={`class-tab-btn ${activeTab === 'classes' ? 'active' : ''}`}
              onClick={() => setActiveTab('classes')}
            >
              <span className="class-tab-text">All Classes</span>
              <span className="class-tab-badge">{classes.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'subjects'}
              className={`class-tab-btn ${activeTab === 'subjects' ? 'active' : ''}`}
              onClick={() => setActiveTab('subjects')}
            >
              <span className="class-tab-text">Subjects Overview</span>
              <span className="class-tab-badge">{subjects.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'materials'}
              className={`class-tab-btn ${activeTab === 'materials' ? 'active' : ''}`}
              onClick={() => setActiveTab('materials')}
            >
              <span className="class-tab-text">Tutes & Short Notes</span>
              <span className="class-tab-badge">{materials.length}</span>
            </button>
          </div>

          {activeTab === 'classes' ? (
            <div className="tab-pane-container">
              {/* Modern Search & Filters Toolbar */}
              <div className="classes-toolbar-container">
                <div className="classes-toolbar-top">
                  <div className="classes-search-wrapper">
                    <svg className="classes-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search classes by subject, teacher, date..."
                      value={classSearchTerm}
                      onChange={(e) => setClassSearchTerm(e.target.value)}
                      className="classes-search-input"
                    />
                    {classSearchTerm && (
                      <button
                        type="button"
                        className="classes-clear-btn"
                        onClick={() => setClassSearchTerm('')}
                        title="Clear search"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="classes-toolbar-actions">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="btn-reset-filters-chip"
                        onClick={handleResetAllFilters}
                        title="Reset all active filters"
                      >
                        <RotateCcw size={12} />
                        <span>Reset Filters</span>
                      </button>
                    )}
                    <div className="classes-showing-counter">
                      Showing <span className="counter-highlight">{filteredClassesList.length}</span> of <span className="counter-highlight">{classes.length}</span> classes
                    </div>
                  </div>
                </div>

                {/* 6 Column Filters Grid */}
                <div className="classes-filters-grid">
                  {/* 1. Subject Name */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Subject</label>
                    <ThemeSelect
                      value={selectedSubjectFilter}
                      onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                      className={`class-filter-select ${selectedSubjectFilter !== 'all' ? 'active-filter' : ''}`}
                    >
                      <option value="all">All Subjects</option>
                      {uniqueSubjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* 2. Conducted By (Teacher) */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Conducted By</label>
                    <ThemeSelect
                      value={selectedTeacherFilter}
                      onChange={(e) => setSelectedTeacherFilter(e.target.value)}
                      className={`class-filter-select ${selectedTeacherFilter !== 'all' ? 'active-filter' : ''}`}
                    >
                      <option value="all">All Teachers</option>
                      {uniqueTeachers.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* 3. Class Mode */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Class Mode</label>
                    <ThemeSelect
                      value={selectedModeFilter}
                      onChange={(e) => setSelectedModeFilter(e.target.value)}
                      className={`class-filter-select ${selectedModeFilter !== 'all' ? 'active-filter' : ''}`}
                    >
                      <option value="all">All Modes</option>
                      <option value="Online">Online</option>
                      <option value="Physical">Physical</option>
                    </ThemeSelect>
                  </div>

                  {/* 4. Class Date */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Class Date</label>
                    <div className="class-filter-date-wrapper">
                      <input
                        type="date"
                        value={selectedDateFilter}
                        onChange={(e) => setSelectedDateFilter(e.target.value)}
                        className={`class-filter-date ${selectedDateFilter ? 'active-filter' : ''}`}
                      />
                      {selectedDateFilter && (
                        <button
                          type="button"
                          className="class-filter-clear-date"
                          onClick={() => setSelectedDateFilter('')}
                          title="Clear date"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 5. Status */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Status</label>
                    <ThemeSelect
                      value={selectedStatusFilter}
                      onChange={(e) => setSelectedStatusFilter(e.target.value)}
                      className={`class-filter-select ${selectedStatusFilter !== 'all' ? 'active-filter' : ''}`}
                    >
                      <option value="all">All Statuses</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Ended</option>
                      <option value="cancelled">Cancelled</option>
                    </ThemeSelect>
                  </div>

                  {/* 6. Recording */}
                  <div className="class-filter-item">
                    <label className="class-filter-label">Recording</label>
                    <ThemeSelect
                      value={selectedRecordingFilter}
                      onChange={(e) => setSelectedRecordingFilter(e.target.value)}
                      className={`class-filter-select ${selectedRecordingFilter !== 'all' ? 'active-filter' : ''}`}
                    >
                      <option value="all">All Recordings</option>
                      <option value="published">Published</option>
                      <option value="expired">Expired</option>
                      <option value="draft">Draft</option>
                      <option value="not_uploaded">Not Uploaded</option>
                    </ThemeSelect>
                  </div>
                </div>
              </div>

              <div className="class-table-card">
                {loading ? (
                  <div className="class-skeleton-wrapper">
                    {[1, 2, 3, 4, 5].map((sk) => (
                      <div key={sk} className="class-skeleton-row">
                        <div className="skeleton-cell w-25" />
                        <div className="skeleton-cell w-20" />
                        <div className="skeleton-cell w-15" />
                        <div className="skeleton-cell w-15" />
                        <div className="skeleton-cell w-15" />
                        <div className="skeleton-cell w-10" />
                      </div>
                    ))}
                  </div>
                ) : classes.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <h3 className="empty-state-title">No classes scheduled yet</h3>
                    <p className="empty-state-desc">
                      Get started by scheduling your first live or physical class session.
                    </p>
                    <button
                      type="button"
                      className="btn-add-class-primary"
                      onClick={handleAddNewClassClick}
                    >
                      + Add Class
                    </button>
                  </div>
                ) : filteredClassesList.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <h3 className="empty-state-title">No classes match your search or filters</h3>
                    <p className="empty-state-desc">
                      We couldn't find any classes matching your current filter criteria.
                    </p>
                    <button
                      type="button"
                      className="btn-secondary-reset"
                      onClick={handleResetAllFilters}
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div className="class-table-responsive">
                    <table className="class-table all-classes-table">
                      <thead>
                        <tr>
                          <th className="th-col-subject">Subject</th>
                          <th className="th-col-teacher">Conducted By</th>
                          <th className="th-col-mode">Class Mode</th>
                          <th className="th-col-datetime">Date & Time</th>
                          <th className="th-col-status">Status</th>
                          <th className="th-col-recording">Recording</th>
                          <th className="th-actions th-col-actions">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredClassesList.map((classItem) => {
                          const teacherName = classItem.teacherId?.name || classItem.subjectId?.conductedBy?.name || 'N/A';
                          const isTeacherForThisClass = (classItem.teacherId?._id || classItem.teacherId)?.toString() === currentUserId?.toString();
                          const canEdit = userType === 'admin' || isTeacherForThisClass;
                          const isOnline = (classItem.classType || '').toLowerCase() === 'online';
                          const hasEnded = isClassPastEndTime(classItem);
                          const isCompleted = hasEnded || (classItem.status || '').toLowerCase() === 'completed' || (classItem.status || '').toLowerCase() === 'ended' || (classItem.status || '').toLowerCase() === 'finished';
                          const isOngoing = !hasEnded && (classItem.status || '').toLowerCase() === 'ongoing';
                          const isScheduled = !hasEnded && (classItem.status || '').toLowerCase() === 'scheduled';

                          const hasRecording = Boolean(classItem.recording && classItem.recording.trim());
                          const recordingStatus = classItem.recording_status || (hasRecording ? 'draft' : 'none');
                          const isMenuOpen = activeMenuClassId === classItem._id;

                          return (
                            <tr key={classItem._id}>
                              <td className="td-col-subject">
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <span className="subject-title">{classItem.subjectId?.name || 'N/A'}</span>
                                  {classItem.topic && (
                                    <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }} title={classItem.topic}>
                                      {classItem.topic}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="td-col-teacher">
                                <div className="conducted-wrapper">
                                  <TeacherAvatar
                                    profileImage={classItem.teacherId?.profileImage || classItem.subjectId?.conductedBy?.profileImage}
                                    name={teacherName}
                                    size={30}
                                  />
                                  <span className="teacher-name">{teacherName}</span>
                                </div>
                              </td>
                              <td className="td-col-mode">
                                <div className="class-mode-cell">
                                  <span className={`mode-badge-pill ${isOnline ? 'mode-online' : 'mode-physical'}`}>
                                    {isOnline ? 'Online' : 'Physical'}
                                  </span>
                                  {isOnline && isOngoing && classItem.onlineLink && (
                                    <a
                                      href={classItem.onlineLink.startsWith('http') ? classItem.onlineLink : `https://${classItem.onlineLink}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="class-join-link"
                                      title={classItem.onlineLink}
                                    >
                                      <Video size={13} />
                                      <span>Join class</span>
                                    </a>
                                  )}
                                </div>
                              </td>
                              <td className="td-col-datetime">
                                <div className="class-datetime-cell">
                                  <span className="class-date-text">{formatClassDate(classItem.date)}</span>
                                  <span className="class-time-text">
                                    {formatTimeDisplay(classItem.startTime, classItem.endTime, classItem.time)}
                                  </span>
                                </div>
                              </td>
                              <td className="td-col-status">
                                <span className={`status-pill ${isOngoing ? 'status-pill-ongoing' :
                                    isCompleted ? 'status-pill-completed' :
                                      isScheduled ? 'status-pill-scheduled' : 'status-pill-default'
                                  }`}>
                                  {isOngoing ? 'Ongoing' : isCompleted ? 'Ended' : isScheduled ? 'Scheduled' : 'Ended'}
                                </span>
                              </td>

                              {/* Recording Status Column */}
                              <td className="td-col-recording">
                                {!hasRecording ? (
                                  <span className="recording-badge badge-not-uploaded">
                                    Not uploaded
                                  </span>
                                ) : isRecordingExpired(classItem) ? (
                                  <div className="recording-status-col-wrapper">
                                    <span
                                      className="recording-badge badge-expired"
                                      title={`Expired on ${formatExpirationDate(classItem.recording_expires_at)}`}
                                    >
                                      Expired
                                    </span>
                                    <span className="recording-sub-expiry-date expired">
                                      {formatExpirationDate(classItem.recording_expires_at)}
                                    </span>
                                  </div>
                                ) : recordingStatus === 'published' ? (
                                  <span className="recording-badge badge-published">
                                    Published
                                  </span>
                                ) : (
                                  <span className="recording-badge badge-draft">
                                    Draft
                                  </span>
                                )}
                              </td>

                              {/* Actions Column */}
                              <td className="td-actions td-col-actions">
                                {canEdit ? (
                                  <div className="actions-button-row">
                                    {/* Primary recording button: Re-enable (if expired) or Preview (if active) or Upload recording */}
                                    {hasRecording ? (
                                      isRecordingExpired(classItem) ? (
                                        <button
                                          type="button"
                                          className="btn-outline-action btn-reenable-action"
                                          onClick={() => { handleCloseRowMenu(); handleOpenReEnableModal(classItem); }}
                                          title="Recording is expired. Click to re-enable access for students."
                                          aria-label="Re-enable class recording"
                                        >
                                          <RefreshCw size={15} />
                                          <span>Re-enable</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          className="btn-outline-action"
                                          onClick={() => { handleCloseRowMenu(); handleOpenPreview(classItem); }}
                                          title="Preview Recording"
                                          aria-label="Preview class recording"
                                        >
                                          <Play size={15} />
                                          <span>Preview</span>
                                        </button>
                                      )
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn-outline-action"
                                        onClick={() => { handleCloseRowMenu(); handleOpenUploadRecording(classItem); }}
                                        title="Upload class recording"
                                        aria-label="Upload class recording"
                                      >
                                        <Upload size={15} />
                                        <span>Upload recording</span>
                                      </button>
                                    )}

                                    {/* ⋯ More Options Menu */}
                                    <div className="row-actions-dropdown-container">
                                      <button
                                        type="button"
                                        className={`btn-more-dots ${isMenuOpen ? 'active' : ''}`}
                                        onClick={(e) => handleToggleRowMenu(e, classItem._id)}
                                        title="More actions"
                                        aria-label={`More actions for ${classItem.subjectId?.name || 'class'}`}
                                        aria-haspopup="true"
                                        aria-expanded={isMenuOpen}
                                      >
                                        <MoreHorizontal size={20} />
                                      </button>

                                      {isMenuOpen && menuCoords && (
                                        <div
                                          className={`row-actions-menu ${menuCoords.openUpwards ? 'open-upwards' : 'open-downwards'}`}
                                          style={{
                                            position: 'fixed',
                                            top: menuCoords.top !== undefined ? `${menuCoords.top}px` : 'auto',
                                            bottom: menuCoords.bottom !== undefined ? `${menuCoords.bottom}px` : 'auto',
                                            right: `${menuCoords.right}px`,
                                            zIndex: 99999
                                          }}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {hasRecording && isRecordingExpired(classItem) && (
                                            <button
                                              type="button"
                                              className="menu-item text-emerald-600 font-semibold"
                                              onClick={() => { handleCloseRowMenu(); handleOpenReEnableModal(classItem); }}
                                            >
                                              <RefreshCw size={14} className="menu-icon text-emerald-600" />
                                              <span>Re-enable Recording</span>
                                            </button>
                                          )}

                                          {hasRecording && (
                                            <button
                                              type="button"
                                              className="menu-item"
                                              onClick={() => { handleCloseRowMenu(); handleOpenPreview(classItem); }}
                                            >
                                              <Play size={14} className="menu-icon" />
                                              <span>Preview Recording</span>
                                            </button>
                                          )}

                                          {hasRecording && (
                                            <button
                                              type="button"
                                              className="menu-item"
                                              onClick={() => { handleCloseRowMenu(); handleTogglePublishConfirm(classItem); }}
                                            >
                                              {recordingStatus === 'published' ? (
                                                <>
                                                  <EyeOff size={14} className="menu-icon text-amber-600" />
                                                  <span>Unpublish Recording</span>
                                                </>
                                              ) : (
                                                <>
                                                  <Globe size={14} className="menu-icon text-emerald-600" />
                                                  <span>Publish Recording</span>
                                                </>
                                              )}
                                            </button>
                                          )}

                                          {hasRecording && !isRecordingExpired(classItem) && (
                                            <button
                                              type="button"
                                              className="menu-item"
                                              onClick={() => { handleCloseRowMenu(); handleOpenUploadRecording(classItem); }}
                                            >
                                              <Clock size={14} className="menu-icon text-blue-600" />
                                              <span>Set / Extend Expiry</span>
                                            </button>
                                          )}

                                          {hasRecording ? (
                                            <button
                                              type="button"
                                              className="menu-item"
                                              onClick={() => { handleCloseRowMenu(); handleOpenUploadRecording(classItem); }}
                                            >
                                              <RefreshCw size={14} className="menu-icon" />
                                              <span>Replace Recording</span>
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              className="menu-item"
                                              onClick={() => { handleCloseRowMenu(); handleOpenUploadRecording(classItem); }}
                                            >
                                              <Upload size={14} className="menu-icon" />
                                              <span>Upload Recording</span>
                                            </button>
                                          )}

                                          {hasRecording && (
                                            <button
                                              type="button"
                                              className="menu-item text-danger"
                                              onClick={() => { handleCloseRowMenu(); handleDeleteRecordingConfirm(classItem); }}
                                            >
                                              <Trash2 size={14} className="menu-icon" />
                                              <span>Delete Recording</span>
                                            </button>
                                          )}

                                          <div className="menu-divider" />

                                          <button
                                            type="button"
                                            className="menu-item"
                                            onClick={() => { handleCloseRowMenu(); handleEditClassClick(classItem); }}
                                          >
                                            <span>Update Class Time</span>
                                          </button>

                                          {isOngoing && (
                                            <button
                                              type="button"
                                              className="menu-item text-amber-600"
                                              onClick={() => { handleCloseRowMenu(); handleCloseClass(classItem._id); }}
                                            >
                                              <span>End Class</span>
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            className="menu-item text-danger"
                                            onClick={() => { handleCloseRowMenu(); handleDeleteClass(classItem._id); }}
                                          >
                                            <Trash2 size={14} className="menu-icon" />
                                            <span>Delete Class</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="no-access-message">View Only</span>
                                )}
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
          ) : activeTab === 'subjects' ? (
            <div className="tab-pane-container">
              {/* Toolbar above Subjects table */}
              <div className="classes-toolbar">
                <div className="classes-search-wrapper">
                  <svg className="classes-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by subject name or teacher..."
                    value={subjectSearchTerm}
                    onChange={(e) => setSubjectSearchTerm(e.target.value)}
                    className="classes-search-input"
                  />
                  {subjectSearchTerm && (
                    <button
                      type="button"
                      className="classes-clear-btn"
                      onClick={() => setSubjectSearchTerm('')}
                      title="Clear search"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  )}
                </div>
                <div className="classes-toolbar-actions">
                  <div className="classes-showing-counter">
                    Showing <span className="counter-highlight">{filteredSubjectsList.length}</span> of <span className="counter-highlight">{subjects.length}</span> subjects
                  </div>
                </div>
              </div>

              <div className="class-table-card">
                {loading ? (
                  <div className="class-skeleton-wrapper">
                    {[1, 2, 3, 4, 5].map((sk) => (
                      <div key={sk} className="class-skeleton-row">
                        <div className="skeleton-cell w-30" />
                        <div className="skeleton-cell w-30" />
                        <div className="skeleton-cell w-25" style={{ marginLeft: 'auto' }} />
                      </div>
                    ))}
                  </div>
                ) : subjects.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </div>
                    <h3 className="empty-state-title">No subjects found</h3>
                    <p className="empty-state-desc">There are no subjects configured in the LMS yet.</p>
                  </div>
                ) : filteredSubjectsList.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <h3 className="empty-state-title">No subjects match your search</h3>
                    <p className="empty-state-desc">
                      We couldn't find any subjects matching "{subjectSearchTerm}". Try different keywords or clear the filter.
                    </p>
                    <button
                      type="button"
                      className="btn-secondary-reset"
                      onClick={() => setSubjectSearchTerm('')}
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="class-table-responsive">
                    <table className="class-table">
                      <thead>
                        <tr>
                          <th>Subject Name</th>
                          <th>Conducted By</th>
                          <th className="th-actions">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSubjectsList.map((subject) => {
                          const canStart = canStartClass(subject);
                          const isTeacherForThisClass = (subject.conductedBy?._id || subject.conductedBy)?.toString() === currentUserId?.toString();
                          const existingClass = findClassForSubject(subject._id);
                          const canEdit = userType === 'admin' || isTeacherForThisClass;
                          const initials = getSubjectInitials(subject.name);

                          return (
                            <tr key={subject._id}>
                              <td className="td-subject-name">
                                <div className="subject-name-cell-group">
                                  <div className="subject-avatar-circle" title={subject.name}>
                                    <span>{initials}</span>
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <span className="subject-title">{subject.name}</span>
                                    {existingClass?.topic && (
                                      <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }} title={existingClass.topic}>
                                        {existingClass.topic}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="td-conducted-by">
                                <div className="teacher-cell-group">
                                  <TeacherAvatar
                                    profileImage={subject.conductedBy?.profileImage}
                                    name={subject.conductedBy?.name}
                                    size={32}
                                  />
                                  <span className="teacher-name-medium">{subject.conductedBy?.name || 'N/A'}</span>
                                </div>
                              </td>
                              <td className="td-actions">
                                {existingClass ? (
                                  <SubjectActiveSession
                                    existingClass={existingClass}
                                    subject={subject}
                                    canEdit={canEdit}
                                    canStart={canStart}
                                    endingClassId={endingClassId}
                                    handleEditClassClick={handleEditClassClick}
                                    handleCloseClass={handleCloseClass}
                                    handleStartClassClick={handleStartClassClick}
                                    handleStartScheduledClass={handleStartScheduledClass}
                                    handleDeleteClass={handleDeleteClass}
                                    formatSessionDate={formatSessionDate}
                                    formatTimeDisplay={formatTimeDisplay}
                                  />
                                ) : canStart ? (
                                  <div className="actions-button-row">
                                    <button
                                      type="button"
                                      className="btn-action-add-primary"
                                      onClick={() => handleStartClassClick(subject)}
                                      title={userType === 'admin' ? 'Add and schedule class for this subject' : 'Add your class'}
                                    >
                                      + Add Class
                                    </button>
                                  </div>
                                ) : userType === 'admin' ? (
                                  <span className="no-access-message">Not Assigned Teacher</span>
                                ) : (
                                  <span className="no-access-message">Not Your Class</span>
                                )}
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
          ) : (
            <div className="tab-pane-container">
              {/* STUDY MATERIALS (TUTES & SHORT NOTES) TAB */}
              <div className="classes-toolbar-container">
                <div className="classes-toolbar-top">
                  <div className="classes-search-wrapper">
                    <Search className="classes-search-icon" size={16} />
                    <input
                      type="text"
                      placeholder="Search tutes, short notes by title, topic, teacher..."
                      value={materialSearchTerm}
                      onChange={(e) => setMaterialSearchTerm(e.target.value)}
                      className="classes-search-input"
                    />
                    {materialSearchTerm && (
                      <button
                        type="button"
                        className="classes-clear-btn"
                        onClick={() => setMaterialSearchTerm('')}
                        title="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="classes-toolbar-actions">
                    {hasActiveMaterialFilters && (
                      <button
                        type="button"
                        className="btn-reset-filters-chip"
                        onClick={handleResetMaterialFilters}
                        title="Reset all active filters"
                      >
                        <RotateCcw size={12} />
                        <span>Reset Filters</span>
                      </button>
                    )}
                    <div className="classes-showing-counter">
                      Showing <span className="counter-highlight">{filteredMaterials.length}</span> of <span className="counter-highlight">{materials.length}</span> materials
                    </div>
                    <button
                      type="button"
                      className="btn-add-class-primary"
                      onClick={handleOpenAddMaterial}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Plus size={16} />
                      <span>Upload Material</span>
                    </button>
                    <button
                      type="button"
                      className="btn-view-classes-outlined"
                      onClick={fetchMaterials}
                      title="Refresh materials"
                      disabled={loadingMaterials}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <RefreshCw size={14} className={loadingMaterials ? 'animate-spin' : ''} />
                      <span>Sync</span>
                    </button>
                  </div>
                </div>

                {/* Filters Grid */}
                <div className="classes-filters-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div className="class-filter-item">
                    <label className="class-filter-label">Subject</label>
                    <ThemeSelect
                      value={materialSubjectFilter}
                      onChange={(e) => setMaterialSubjectFilter(e.target.value)}
                      className={`class-filter-select ${materialSubjectFilter !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Subjects</option>
                      {subjects.map(s => (
                        <option key={s._id} value={s.name}>{s.name}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  <div className="class-filter-item">
                    <label className="class-filter-label">Material Category</label>
                    <ThemeSelect
                      value={materialTypeFilter}
                      onChange={(e) => setMaterialTypeFilter(e.target.value)}
                      className={`class-filter-select ${materialTypeFilter !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Categories</option>
                      <option value="Tute">Tute</option>
                      <option value="Short Note">Short Note</option>
                      <option value="Summary Sheet">Summary Sheet</option>
                      <option value="Revision Material">Revision Material</option>
                      <option value="Past Paper Tute">Past Paper Tute</option>
                    </ThemeSelect>
                  </div>
                </div>
              </div>

              {/* Materials Table Card */}
              <div className="class-table-card">
                {loadingMaterials ? (
                  <div className="class-skeleton-wrapper">
                    {[1, 2, 3, 4, 5].map((sk) => (
                      <div key={sk} className="class-skeleton-row">
                        <div className="skeleton-cell w-30" />
                        <div className="skeleton-cell w-20" />
                        <div className="skeleton-cell w-15" />
                        <div className="skeleton-cell w-15" />
                        <div className="skeleton-cell w-20" />
                      </div>
                    ))}
                  </div>
                ) : materials.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <FileText size={32} color="#0369A1" />
                    </div>
                    <h3 className="empty-state-title">No study materials uploaded yet</h3>
                    <p className="empty-state-desc">
                      Click "Upload Material" to publish lesson tutorials, short notes, or summary sheets to the Student Portal.
                    </p>
                    <button
                      type="button"
                      className="btn-add-class-primary"
                      onClick={handleOpenAddMaterial}
                    >
                      + Upload First Material
                    </button>
                  </div>
                ) : filteredMaterials.length === 0 ? (
                  <div className="empty-state-modern">
                    <div className="empty-state-icon-circle">
                      <Search size={32} color="#64748b" />
                    </div>
                    <h3 className="empty-state-title">No materials match your filters</h3>
                    <p className="empty-state-desc">
                      Try clearing your search keyword or switching category filters.
                    </p>
                    <button
                      type="button"
                      className="btn-secondary-reset"
                      onClick={handleResetMaterialFilters}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="class-table-responsive">
                    <table className="class-table">
                      <thead>
                        <tr>
                          <th style={{ minWidth: '240px' }}>Material Title</th>
                          <th style={{ minWidth: '130px' }}>Subject</th>
                          <th style={{ minWidth: '160px' }}>Conducted By</th>
                          <th style={{ minWidth: '120px' }}>Category</th>
                          <th style={{ minWidth: '140px' }}>File / Size</th>
                          <th style={{ minWidth: '110px' }}>Upload Date</th>
                          <th style={{ minWidth: '110px' }}>Status</th>
                          <th className="th-actions" style={{ minWidth: '110px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMaterials.map(mat => (
                          <tr key={mat._id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                  width: '38px',
                                  height: '38px',
                                  borderRadius: '10px',
                                  background: mat.materialType === 'Short Note' ? '#F3E8FF' : mat.materialType === 'Summary Sheet' ? '#FEF3C7' : mat.materialType === 'Revision Material' ? '#DCFCE7' : '#E0F2FE',
                                  color: mat.materialType === 'Short Note' ? '#7E22CE' : mat.materialType === 'Summary Sheet' ? '#B45309' : mat.materialType === 'Revision Material' ? '#15803D' : '#0369A1',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}>
                                  <FileText size={20} />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{
                                    fontWeight: 600,
                                    fontSize: '0.88rem',
                                    color: 'var(--text-primary, #0f172a)',
                                    lineHeight: 1.35
                                  }}>
                                    {mat.title}
                                  </div>
                                  {mat.lessonTopic && (
                                    <div style={{
                                      fontSize: '0.78rem',
                                      color: '#64748b',
                                      marginTop: '2px',
                                      lineHeight: 1.2
                                    }}>
                                      {mat.lessonTopic}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap' }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary, #0f172a)', whiteSpace: 'nowrap' }}>{mat.subject}</span>
                                {mat.grade && mat.grade !== 'All' && (
                                  <span style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    fontSize: '0.72rem',
                                    fontWeight: 600,
                                    padding: '2px 7px',
                                    background: '#f1f5f9',
                                    color: '#475569',
                                    borderRadius: '6px',
                                    whiteSpace: 'nowrap',
                                    border: '1px solid #e2e8f0',
                                    lineHeight: 1.2
                                  }}>
                                    {mat.grade}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="td-conducted-by">
                              <div className="teacher-cell-group" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
                                <TeacherAvatar
                                  name={mat.teacherName || 'Teacher'}
                                  size={28}
                                />
                                <span className="teacher-name-medium" style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary, #1e293b)' }}>
                                  {mat.teacherName || 'Teacher'}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: '3px 10px',
                                borderRadius: '999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                background: mat.materialType === 'Short Note' ? '#FAF5FF' : mat.materialType === 'Summary Sheet' ? '#FFFBEB' : '#EFF6FF',
                                color: mat.materialType === 'Short Note' ? '#9333EA' : mat.materialType === 'Summary Sheet' ? '#D97706' : '#2563EB',
                                border: `1px solid ${mat.materialType === 'Short Note' ? '#E9D5FF' : mat.materialType === 'Summary Sheet' ? '#FDE68A' : '#BFDBFE'}`
                              }}>
                                {mat.materialType}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.8rem', maxWidth: '160px' }}>
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }} title={mat.fileName || 'Document.pdf'}>
                                  {mat.fileName || 'Document.pdf'}
                                </div>
                                <span style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8' }}>{mat.fileSize || 'PDF'}</span>
                              </div>
                            </td>
                            <td>
                              <span style={{ fontSize: '0.8rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                                {formatMaterialDate(mat.createdAt)}
                              </span>
                            </td>
                            <td>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                background: mat.status === 'Published' ? '#DCFCE7' : '#FEF3C7',
                                color: mat.status === 'Published' ? '#15803D' : '#B45309'
                              }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: mat.status === 'Published' ? '#16A34A' : '#D97706' }} />
                                {mat.status || 'Published'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                {mat.fileUrl && (
                                  <a
                                    href={mat.fileUrl.startsWith('http') ? mat.fileUrl : `${API_CONFIG.API_URL.replace('/api', '')}${mat.fileUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '8px',
                                      border: '1px solid #e2e8f0',
                                      background: '#ffffff',
                                      color: '#0284c7',
                                      transition: 'all 0.15s ease',
                                      cursor: 'pointer'
                                    }}
                                    title="View / Open File"
                                    onMouseEnter={(e) => { e.currentTarget.style.background = '#f0f9ff'; e.currentTarget.style.borderColor = '#bae6fd'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                  >
                                    <Eye size={15} />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditMaterial(mat)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    background: '#ffffff',
                                    color: '#d97706',
                                    transition: 'all 0.15s ease',
                                    cursor: 'pointer'
                                  }}
                                  title="Edit Material"
                                  onMouseEnter={(e) => { e.currentTarget.style.background = '#fffbeb'; e.currentTarget.style.borderColor = '#fde68a'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMaterial(mat)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    background: '#ffffff',
                                    color: '#ef4444',
                                    transition: 'all 0.15s ease',
                                    cursor: 'pointer'
                                  }}
                                  title="Delete Material"
                                  onMouseEnter={(e) => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.borderColor = '#fecaca'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Class Schedule Modal */}
      {showClassModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Add & Schedule Class</h2>
            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="select-subject">Select Subject *</label>
                <select
                  id="select-subject"
                  value={selectedSubject?._id || ''}
                  onChange={(e) => {
                    const found = subjects.find(s => s._id === e.target.value);
                    setSelectedSubject(found || null);
                  }}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    fontSize: '14px',
                    backgroundColor: '#fff'
                  }}
                >
                  <option value="">-- Choose Subject --</option>
                  {(userType === 'admin'
                    ? subjects
                    : subjects.filter(s => (s.conductedBy?._id || s.conductedBy)?.toString() === currentUserId?.toString())
                  ).map(s => (
                    <option key={s._id} value={s._id}>
                      {s.name} {s.conductedBy?.name ? `(${s.conductedBy.name})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Conducted By</label>
                <input
                  type="text"
                  value={selectedSubject?.conductedBy?.name || 'N/A'}
                  disabled
                  className="disabled-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="class-topic">Class Topic / Name</label>
                <input
                  type="text"
                  id="class-topic"
                  placeholder={`e.g. ${selectedSubject?.name || 'Mathematics'} Interactive Class, Unit 4 Discussion...`}
                  value={classFormData.topic || ''}
                  onChange={(e) => setClassFormData({ ...classFormData, topic: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    fontSize: '14px',
                    backgroundColor: '#fff'
                  }}
                />
              </div>

              <div className="form-group">
                <label>Class Mode *</label>
                <div className="class-mode-toggle-group">
                  <button
                    type="button"
                    className={`class-mode-toggle-btn ${classFormData.classType === 'Physical' ? 'active' : ''}`}
                    onClick={() => setClassFormData({ ...classFormData, classType: 'Physical' })}
                  >
                    <span className="mode-toggle-icon">🏫</span>
                    <span>Physical Class</span>
                  </button>
                  <button
                    type="button"
                    className={`class-mode-toggle-btn ${classFormData.classType === 'Online' ? 'active' : ''}`}
                    onClick={() => setClassFormData({ ...classFormData, classType: 'Online' })}
                  >
                    <span className="mode-toggle-icon">🌐</span>
                    <span>Online Class</span>
                  </button>
                </div>
              </div>

              {classFormData.classType === 'Online' && (
                <div className="form-group">
                  <label htmlFor="onlineLink">Meeting Link (Zoom / MS Teams)</label>
                  <input
                    type="url"
                    id="onlineLink"
                    placeholder="https://zoom.us/j/... or https://teams.microsoft.com/..."
                    value={classFormData.onlineLink || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, onlineLink: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px' }}
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="date">Class Date *</label>
                <input
                  type="date"
                  id="date"
                  value={classFormData.date}
                  onChange={(e) => setClassFormData({ ...classFormData, date: e.target.value })}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="startTime">Class Start Time *</label>
                  <input
                    type="time"
                    id="startTime"
                    value={classFormData.startTime || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, startTime: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="endTime">Class End Time *</label>
                  <input
                    type="time"
                    id="endTime"
                    value={classFormData.endTime || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, endTime: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={handleCloseModal}>
                Cancel
              </button>
              <button className="submit-btn" onClick={handleStartClass}>
                Add Class
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Class Modal */}
      {showEditClassModal && selectedClassForEdit && (
        <div className="modal-overlay" onClick={handleCloseEditModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Edit Class</h2>
            <div className="modal-body">
              <div className="form-group">
                <label>Subject Name</label>
                <input
                  type="text"
                  value={selectedClassForEdit.subjectId?.name || 'N/A'}
                  disabled
                  className="disabled-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-class-topic">Class Topic / Name</label>
                <input
                  type="text"
                  id="edit-class-topic"
                  placeholder={`e.g. ${selectedClassForEdit.subjectId?.name || 'Class'} Topic / Name`}
                  value={classFormData.topic || ''}
                  onChange={(e) => setClassFormData({ ...classFormData, topic: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    fontSize: '14px',
                    backgroundColor: '#fff'
                  }}
                />
              </div>

              <div className="form-group">
                <label>Class Mode *</label>
                <div className="class-mode-toggle-group">
                  <button
                    type="button"
                    className={`class-mode-toggle-btn ${classFormData.classType === 'Physical' ? 'active' : ''}`}
                    onClick={() => setClassFormData({ ...classFormData, classType: 'Physical' })}
                  >
                    <span className="mode-toggle-icon">🏫</span>
                    <span>Physical Class</span>
                  </button>
                  <button
                    type="button"
                    className={`class-mode-toggle-btn ${classFormData.classType === 'Online' ? 'active' : ''}`}
                    onClick={() => setClassFormData({ ...classFormData, classType: 'Online' })}
                  >
                    <span className="mode-toggle-icon">🌐</span>
                    <span>Online Class</span>
                  </button>
                </div>
              </div>

              {classFormData.classType === 'Online' && (
                <div className="form-group">
                  <label htmlFor="edit-onlineLink">Meeting Link (Zoom / MS Teams)</label>
                  <input
                    type="url"
                    id="edit-onlineLink"
                    placeholder="https://zoom.us/j/... or https://teams.microsoft.com/..."
                    value={classFormData.onlineLink || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, onlineLink: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px' }}
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="edit-date">Class Date *</label>
                <input
                  type="date"
                  id="edit-date"
                  value={classFormData.date}
                  onChange={(e) => setClassFormData({ ...classFormData, date: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-startTime">Class Start Time *</label>
                  <input
                    type="time"
                    id="edit-startTime"
                    value={classFormData.startTime || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, startTime: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="edit-endTime">Class End Time *</label>
                  <input
                    type="time"
                    id="edit-endTime"
                    value={classFormData.endTime || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, endTime: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={handleCloseEditModal}>
                Cancel
              </button>
              <button className="submit-btn" onClick={handleUpdateClass}>
                Update Class
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Attendance Modal */}
      {showAttendanceModal && studentAttendance && (
        <div className="modal-overlay" onClick={handleCloseAttendanceModal}>
          <div className="modal-content attendance-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{attendancePeriod === 'weekly' ? 'Weekly' : 'Monthly'} Attendance - {studentAttendance.student.name}</h2>
            <div className="attendance-student-info">
              <p><strong>Student ID:</strong> {studentAttendance.student.studentId}</p>
              <p><strong>Email:</strong> {studentAttendance.student.email}</p>
              <p><strong>Period:</strong> {formatDate(studentAttendance.dateRange.start)} - {formatDate(studentAttendance.dateRange.end)}</p>
            </div>

            <div className="attendance-statistics">
              <div className="stat-card">
                <div className="stat-value">{studentAttendance.overallStatistics.totalClasses}</div>
                <div className="stat-label">Total Classes</div>
              </div>
              <div className="stat-card stat-attended">
                <div className="stat-value">{studentAttendance.overallStatistics.attended}</div>
                <div className="stat-label">Attended</div>
              </div>
              <div className="stat-card stat-absent">
                <div className="stat-value">{studentAttendance.overallStatistics.absent}</div>
                <div className="stat-label">Absent</div>
              </div>
              <div className="stat-card stat-pending">
                <div className="stat-value">{studentAttendance.overallStatistics.pending}</div>
                <div className="stat-label">Pending</div>
              </div>
            </div>

            <div className="attendance-list-container">
              {studentAttendance.attendanceBySubject && studentAttendance.attendanceBySubject.length === 0 ? (
                <div className="empty-state">
                  <p>No attendance records for this {attendancePeriod}.</p>
                </div>
              ) : (
                <div className="attendance-by-subject">
                  {studentAttendance.attendanceBySubject.map((subject) => (
                    <div key={subject.subjectId} className="subject-attendance-group">
                      <div className="subject-header">
                        <h3 className="subject-name">{subject.subjectName}</h3>
                        <div className="subject-stats">
                          <span className="subject-stat-item">
                            <strong>Total:</strong> {subject.statistics.total}
                          </span>
                          <span className="subject-stat-item stat-attended">
                            <strong>Attended:</strong> {subject.statistics.attended}
                          </span>
                          <span className="subject-stat-item stat-absent">
                            <strong>Absent:</strong> {subject.statistics.absent}
                          </span>
                          <span className="subject-stat-item stat-pending">
                            <strong>Pending:</strong> {subject.statistics.pending}
                          </span>
                        </div>
                      </div>
                      <table className="attendance-table">
                        <thead>
                          <tr>
                            <th>Teacher</th>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Status</th>
                            <th>Attendance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subject.classes.map((attempt) => (
                            <tr key={attempt._id}>
                              <td>{attempt.classId?.teacherId?.name || 'N/A'}</td>
                              <td>{attempt.classId?.date || 'N/A'}</td>
                              <td>{attempt.classId?.time || 'N/A'}</td>
                              <td>
                                <span className={`class-status-badge status-${attempt.classId?.status || 'unknown'}`}>
                                  {attempt.classId?.status || 'N/A'}
                                </span>
                              </td>
                              <td>
                                {attempt.attendance ? (
                                  <span className={`attendance-badge attendance-${attempt.attendance}`}>
                                    {attempt.attendance === 'attended' ? 'Attended' :
                                      attempt.attendance === 'absent' ? 'Absent' : 'Pending'}
                                  </span>
                                ) : (
                                  <span className="attendance-badge attendance-pending">Pending</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <ReportDropdown
                className="generate-report-btn"
                onDownloadPdf={() => handleGenerateAttendanceReport('pdf')}
                onDownloadExcel={() => handleGenerateAttendanceReport('excel')}
                disabled={!studentAttendance || (studentAttendance.attendanceBySubject && studentAttendance.attendanceBySubject.length === 0)}
              />
              <button className="cancel-btn" onClick={handleCloseAttendanceModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          RECORDING UPLOAD / REPLACE MODAL
          Buttons: "Save as draft" (secondary) & "Upload & publish" (primary)
          ======================================================== */}
      {/* ========================================================
          RECORDING UPLOAD / REPLACE MODAL (Modernized to match Picture 3)
          ======================================================== */}
      {showRecordingModal && recordingTargetClass && (
        <div className="modal-overlay recording-modal-overlay" onClick={handleCloseRecordingModal}>
          <div className="recording-modal-card-modern" onClick={(e) => e.stopPropagation()}>
            <div className="recording-modal-header-modern">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div className="modal-icon-badge-modern">
                  <Video size={22} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <h2 className="recording-modal-title">
                      {recordingTargetClass.recording ? 'Replace Class Recording' : 'Upload Class Recording'}
                    </h2>
                    <span className="recording-header-badge-modern">
                      <Video size={12} />
                      <span>LMS Cloud Video</span>
                    </span>
                  </div>
                  <p className="modal-subtitle-modern">
                    {recordingTargetClass.subjectId?.name || 'Class'} • {recordingTargetClass.date} ({recordingTargetClass.time})
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="recording-modal-close-btn"
                onClick={handleCloseRecordingModal}
                disabled={isUploadingRecording}
                title="Close Modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="recording-modal-two-col-layout">
              {/* Left Column: Recording Information & Video Source */}
              <div className="recording-col-left">
                <div className="recording-section-card">
                  <div className="recording-section-card-header">
                    <div className="section-card-icon icon-blue">
                      <Video size={16} />
                    </div>
                    <div>
                      <h3 className="section-card-title">Recording Details</h3>
                      <span className="section-card-sub">Title, estimated duration and lecture media</span>
                    </div>
                  </div>

                  <div className="recording-form-fields">
                    {/* Recording Title */}
                    <div className="form-group-modern">
                      <label className="field-label-modern">
                        Recording Title <span className="req-star">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Bio Lecture Recording"
                        value={recordingTitleInput}
                        onChange={(e) => setRecordingTitleInput(e.target.value)}
                        className="recording-text-input-modern"
                        disabled={isUploadingRecording}
                      />
                    </div>

                    {/* Estimated Duration */}
                    <div className="form-group-modern">
                      <label className="field-label-modern">Estimated Duration</label>
                      <input
                        type="text"
                        placeholder="e.g. 2h 00m"
                        value={recordingDurationInput}
                        onChange={(e) => setRecordingDurationInput(e.target.value)}
                        className="recording-text-input-modern"
                        disabled={isUploadingRecording}
                      />
                    </div>

                    {/* Source Tab Toggle: File Upload vs URL */}
                    <div className="form-group-modern">
                      <label className="field-label-modern">Video Source Option</label>
                      <div className="recording-source-toggle-modern">
                        <button
                          type="button"
                          className={`source-toggle-btn-modern ${recordingSourceType === 'file' ? 'active' : ''}`}
                          onClick={() => setRecordingSourceType('file')}
                          disabled={isUploadingRecording}
                        >
                          <Upload size={14} />
                          <span>Upload Video File</span>
                        </button>
                        <button
                          type="button"
                          className={`source-toggle-btn-modern ${recordingSourceType === 'url' ? 'active' : ''}`}
                          onClick={() => setRecordingSourceType('url')}
                          disabled={isUploadingRecording}
                        >
                          <Globe size={14} />
                          <span>Video URL / Embed Link</span>
                        </button>
                      </div>
                    </div>

                    {recordingSourceType === 'file' ? (
                      <div className="form-group-modern">
                        <div className="recording-dropzone-modern">
                          <input
                            type="file"
                            id="recording-file-input"
                            accept="video/mp4,video/webm,video/mkv,video/quicktime"
                            onChange={(e) => setRecordingFile(e.target.files?.[0] || null)}
                            className="recording-file-hidden"
                            disabled={isUploadingRecording}
                          />
                          <label htmlFor="recording-file-input" className="dropzone-label-modern">
                            <div className="dropzone-icon-circle-modern">
                              <Upload size={22} />
                            </div>
                            {recordingFile ? (
                              <div className="dropzone-file-selected">
                                <span className="dropzone-filename">{recordingFile.name}</span>
                                <span className="dropzone-filesize">
                                  {(recordingFile.size / (1024 * 1024)).toFixed(1)} MB
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="dropzone-prompt">Click to browse or drop lecture video</span>
                                <span className="dropzone-hint">Supports MP4, WebM, MKV, MOV (up to 500MB)</span>
                              </div>
                            )}
                          </label>
                        </div>
                        {recordingTargetClass.recording && !recordingFile && (
                          <div className="existing-file-note-modern">
                            <span>Current file: <strong>{recordingTargetClass.recording.split('/').pop()}</strong></span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="form-group-modern">
                        <input
                          type="url"
                          placeholder="https://example.com/recording.mp4 or YouTube / Vimeo link"
                          value={recordingUrlInput}
                          onChange={(e) => setRecordingUrlInput(e.target.value)}
                          className="recording-text-input-modern"
                          disabled={isUploadingRecording}
                        />
                        <span className="form-field-hint-modern">Provide direct mp4 link or cloud video recording stream URL.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Expiration & Thumbnail Cards */}
              <div className="recording-col-right">
                {/* Expiration Option Section */}
                <div className="recording-section-card">
                  <div className="recording-section-card-header">
                    <div className="section-card-icon icon-amber">
                      <Clock size={16} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 className="section-card-title">Recording Expiration</h3>
                        <label className="switch-toggle" title="Enable/Disable Video Expiration">
                          <input
                            type="checkbox"
                            checked={recordingHasExpiration}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setRecordingHasExpiration(checked);
                              if (checked && !recordingExpiresAtInput) {
                                setExpiryPresetDays(14);
                              }
                            }}
                            disabled={isUploadingRecording}
                          />
                          <span className="slider-round" />
                        </label>
                      </div>
                      <span className="section-card-sub">Restrict student playback after a chosen date</span>
                    </div>
                  </div>

                  {recordingHasExpiration && (
                    <div className="expiration-config-body-modern">
                      <div className="expiration-presets-row-modern">
                        <span className="preset-label-modern">Presets:</span>
                        <button type="button" className="btn-preset-modern" onClick={() => setExpiryPresetDays(7)} disabled={isUploadingRecording}>+7d</button>
                        <button type="button" className="btn-preset-modern" onClick={() => setExpiryPresetDays(14)} disabled={isUploadingRecording}>+14d</button>
                        <button type="button" className="btn-preset-modern" onClick={() => setExpiryPresetDays(30)} disabled={isUploadingRecording}>+30d</button>
                        <button type="button" className="btn-preset-modern" onClick={() => setExpiryPresetDays(60)} disabled={isUploadingRecording}>+60d</button>
                      </div>

                      <div className="form-group-modern" style={{ marginBottom: 0, marginTop: '10px' }}>
                        <label className="field-label-modern">Expiration Date & Time</label>
                        <input
                          type="datetime-local"
                          value={recordingExpiresAtInput}
                          onChange={(e) => setRecordingExpiresAtInput(e.target.value)}
                          className="recording-text-input-modern"
                          disabled={isUploadingRecording}
                          required={recordingHasExpiration}
                        />
                      </div>
                    </div>
                  )}

                  {recordingTargetClass && isRecordingExpired(recordingTargetClass) && (
                    <div className="recording-expired-banner-modern">
                      <AlertCircle size={16} className="shrink-0 text-amber-600" />
                      <div>
                        <strong>Video is currently expired.</strong>
                        <p>Select a future date above or turn off expiration toggle to re-enable student access.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Video Thumbnail (Cover Image) */}
                <div className="recording-section-card">
                  <div className="recording-section-card-header">
                    <div className="section-card-icon icon-teal">
                      <Image size={16} />
                    </div>
                    <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h3 className="section-card-title">Video Thumbnail</h3>
                        <span className="section-card-sub">Custom cover image for students (16:9)</span>
                      </div>
                      {recordingThumbnailPreview && (
                        <button
                          type="button"
                          className="btn-remove-thumb-modern"
                          onClick={() => {
                            setRecordingThumbnailFile(null);
                            setRecordingThumbnailPreview('');
                            setRecordingThumbnailUrlInput('');
                          }}
                          disabled={isUploadingRecording}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {recordingThumbnailPreview ? (
                    <div className="recording-thumbnail-preview-card-modern">
                      <img
                        src={recordingThumbnailPreview}
                        alt="Thumbnail Preview"
                        className="recording-thumbnail-img-modern"
                      />
                      <div className="recording-thumbnail-overlay-modern">
                        <label htmlFor="recording-thumb-file-input" className="thumbnail-change-btn-modern">
                          <Upload size={13} />
                          <span>Change Thumbnail</span>
                        </label>
                      </div>
                      <input
                        type="file"
                        id="recording-thumb-file-input"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setRecordingThumbnailFile(file);
                            setRecordingThumbnailPreview(URL.createObjectURL(file));
                          }
                        }}
                        className="recording-file-hidden"
                        disabled={isUploadingRecording}
                      />
                    </div>
                  ) : (
                    <div className="recording-thumbnail-dropzone-modern">
                      <input
                        type="file"
                        id="recording-thumb-file-input"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setRecordingThumbnailFile(file);
                            setRecordingThumbnailPreview(URL.createObjectURL(file));
                          }
                        }}
                        className="recording-file-hidden"
                        disabled={isUploadingRecording}
                      />
                      <label htmlFor="recording-thumb-file-input" className="dropzone-label-modern thumbnail-label-modern">
                        <div className="dropzone-icon-circle-modern thumbnail-icon-circle-modern">
                          <Image size={20} />
                        </div>
                        <div>
                          <span className="dropzone-prompt">Click to browse or drop thumbnail</span>
                          <span className="dropzone-hint">Supports JPG, PNG, WebP (16:9 recommended)</span>
                        </div>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Actions Footer matching Picture 3 */}
            <div className="recording-modal-footer-modern">
              <button
                type="button"
                className="btn-modal-cancel-modern"
                onClick={handleCloseRecordingModal}
                disabled={isUploadingRecording}
              >
                Cancel
              </button>
              <div className="modal-right-buttons-modern">
                <button
                  type="button"
                  className="btn-recording-secondary-draft-modern"
                  onClick={() => handleSaveRecording('draft')}
                  disabled={isUploadingRecording}
                >
                  {isUploadingRecording ? 'Saving...' : 'Save as draft'}
                </button>
                <button
                  type="button"
                  className="btn-recording-primary-publish-modern"
                  onClick={() => handleSaveRecording('published')}
                  disabled={isUploadingRecording}
                >
                  {isUploadingRecording ? (
                    <>
                      <span className="btn-spinner" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={14} />
                      <span>Upload & publish</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          RE-ENABLE EXPIRED RECORDING MODAL
          Allows 1-click extension or custom expiration update
          ======================================================== */}
      {reEnableModal.isOpen && reEnableModal.classItem && (
        <div className="modal-overlay" onClick={() => setReEnableModal(prev => ({ ...prev, isOpen: false }))}>
          <div className="modal-card recording-reenable-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-with-badge">
                <div className="reenable-icon-circle">
                  <RefreshCw size={20} className="text-emerald-600" />
                </div>
                <div>
                  <h2>Re-enable Video Recording</h2>
                  <p className="modal-subtitle">
                    {reEnableModal.classItem.subjectId?.name || 'Class'} • {reEnableModal.classItem.recording_title || 'Lecture Recording'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setReEnableModal(prev => ({ ...prev, isOpen: false }))}
                disabled={reEnableModal.submitting}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body space-y-4">
              <div className="reenable-expired-info-box">
                <AlertCircle size={18} className="text-amber-500 shrink-0" />
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">This recording has expired.</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Expired on {formatExpirationDate(reEnableModal.classItem.recording_expires_at)}. Students cannot view it until re-enabled.
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block mb-2">
                  Choose Re-enable Option:
                </label>
                <div className="reenable-quick-grid">
                  <button
                    type="button"
                    className="btn-quick-extend"
                    onClick={() => handleConfirmReEnable(7)}
                    disabled={reEnableModal.submitting}
                  >
                    <Clock size={16} />
                    <span>Extend 7 Days</span>
                  </button>
                  <button
                    type="button"
                    className="btn-quick-extend"
                    onClick={() => handleConfirmReEnable(14)}
                    disabled={reEnableModal.submitting}
                  >
                    <Clock size={16} />
                    <span>Extend 14 Days</span>
                  </button>
                  <button
                    type="button"
                    className="btn-quick-extend"
                    onClick={() => handleConfirmReEnable(30)}
                    disabled={reEnableModal.submitting}
                  >
                    <Clock size={16} />
                    <span>Extend 30 Days</span>
                  </button>
                  <button
                    type="button"
                    className="btn-quick-extend btn-extend-permanent"
                    onClick={() => handleConfirmReEnable(null, true)}
                    disabled={reEnableModal.submitting}
                  >
                    <CheckCircle size={16} />
                    <span>Permanent (No Expiry)</span>
                  </button>
                </div>
              </div>

              <div className="custom-extend-section">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Or Set Custom Expiry Date:
                </label>
                <div className="custom-extend-row">
                  <input
                    type="datetime-local"
                    value={reEnableModal.expiresAt}
                    onChange={(e) => setReEnableModal(prev => ({ ...prev, expiresAt: e.target.value, hasExpiration: true }))}
                    className="recording-text-input"
                    disabled={reEnableModal.submitting}
                  />
                  <button
                    type="button"
                    className="btn-custom-reenable"
                    onClick={() => handleConfirmReEnable(null, false)}
                    disabled={reEnableModal.submitting || !reEnableModal.expiresAt}
                  >
                    {reEnableModal.submitting ? 'Re-enabling...' : 'Set & Re-enable'}
                  </button>
                </div>
              </div>
            </div>

            <div className="modal-actions" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setReEnableModal(prev => ({ ...prev, isOpen: false }))}
                disabled={reEnableModal.submitting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          VIDEO PREVIEW MODAL
          ======================================================== */}
      {previewRecordingClass && (
        <div className="modal-overlay" onClick={() => setPreviewRecordingClass(null)}>
          <div className="modal-content video-preview-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="preview-modal-header">
              <div>
                <h2>{previewRecordingClass.recording_title || `${previewRecordingClass.subjectId?.name} Class Recording`}</h2>
                <span className={`recording-badge badge-${previewRecordingClass.recording_status === 'published' ? 'published' : 'draft'}`}>
                  <span className={`recording-dot dot-${previewRecordingClass.recording_status === 'published' ? 'published' : 'draft'}`} />
                  {previewRecordingClass.recording_status === 'published' ? 'Published' : 'Draft'}
                </span>
              </div>
              <button
                type="button"
                className="modal-close-x"
                onClick={() => setPreviewRecordingClass(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="preview-modal-body">
              {previewRecordingClass.recording ? (
                <div className="video-player-frame">
                  {previewRecordingClass.recording.startsWith('http') && !previewRecordingClass.recording.includes('.mp4') ? (
                    <iframe
                      src={previewRecordingClass.recording}
                      title="Lecture Preview"
                      className="preview-iframe"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      controls
                      autoPlay
                      className="preview-native-video"
                      src={
                        previewRecordingClass.recording.startsWith('http')
                          ? previewRecordingClass.recording
                          : `${API_CONFIG.BASE_URL}${previewRecordingClass.recording.startsWith('/') ? '' : '/'}${previewRecordingClass.recording}`
                      }
                    >
                      Your browser does not support HTML video playback.
                    </video>
                  )}
                </div>
              ) : (
                <div className="empty-preview">
                  <p>No video file attached to this recording.</p>
                </div>
              )}
            </div>

            <div className="preview-modal-footer">
              <span className="preview-meta-info">
                Conducted by: <strong>{previewRecordingClass.teacherId?.name || 'Educo Lecturer'}</strong> • {previewRecordingClass.date}
              </span>
              <button
                type="button"
                className="btn-outline-action"
                onClick={() => setPreviewRecordingClass(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          CONFIRMATION DIALOG MODAL (Publish / Unpublish / Delete)
          ======================================================== */}
      {confirmDialog.isOpen && (
        <div className="modal-overlay" onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}>
          <div className="modal-content confirm-dialog-card" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-dialog-icon">
              {confirmDialog.confirmType === 'danger' ? (
                <AlertCircle size={24} className="text-red-600" />
              ) : (
                <CheckCircle size={24} className="text-[#0B4F8A]" />
              )}
            </div>
            <h3 className="confirm-dialog-title">{confirmDialog.title}</h3>
            <p className="confirm-dialog-message">{confirmDialog.message}</p>
            <div className="modal-actions confirm-dialog-actions">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn-confirm-action ${confirmDialog.confirmType === 'danger' ? 'danger' : 'primary'}`}
                onClick={() => {
                  if (confirmDialog.onConfirm) confirmDialog.onConfirm();
                }}
              >
                {confirmDialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload / Edit Study Material Modal */}
      {showMaterialModal && (
        <div
          className="material-modal-backdrop"
          onClick={() => {
            if (!isUploadingMaterial) setShowMaterialModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="material-modal-title"
        >
          <div
            className="material-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. Fixed Header */}
            <div className="material-modal-header">
              <div className="material-modal-title-group">
                <div className="material-modal-icon-badge">
                  <FileText size={22} />
                </div>
                <div>
                  <h2 id="material-modal-title">
                    {editingMaterial ? 'Edit Study Material' : 'Upload Study Material'}
                  </h2>
                  <p className="material-modal-subtitle">
                    Upload and publish lesson tutes, revision notes or past papers for students.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="material-modal-close-btn"
                onClick={() => setShowMaterialModal(false)}
                disabled={isUploadingMaterial}
                aria-label="Close dialog"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* 2. Scrollable Body */}
            <form
              id="material-upload-form"
              onSubmit={handleSaveMaterial}
              className="material-modal-body"
              noValidate
            >
              {/* Field 1: Title (required) */}
              <div className="material-form-group">
                <label htmlFor="material-title" className="material-form-label">
                  Title <span className="material-req-star">*</span>
                </label>
                <input
                  id="material-title"
                  type="text"
                  placeholder="e.g. Bio Unit 1 Cell Biology Short Notes"
                  value={materialFormData.title}
                  onChange={(e) => updateMaterialField('title', e.target.value)}
                  className={`material-form-input ${materialErrors.title ? 'material-input-error' : ''}`}
                  autoFocus
                />
                {materialErrors.title && (
                  <span className="material-field-error-text">
                    <AlertCircle size={13} /> {materialErrors.title}
                  </span>
                )}
              </div>

              {/* Two-Column Row 1: Subject + Teacher */}
              <div className="material-two-col">
                {/* Field 2: Subject (required) */}
                <div className="material-form-group">
                  <label htmlFor="material-subject" className="material-form-label">
                    Subject <span className="material-req-star">*</span>
                  </label>
                  <select
                    id="material-subject"
                    value={materialFormData.subject}
                    onChange={handleMaterialSubjectChange}
                    className={`material-form-select ${materialErrors.subject ? 'material-input-error' : ''}`}
                  >
                    <option value="">-- Select Subject --</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {materialErrors.subject && (
                    <span className="material-field-error-text">
                      <AlertCircle size={13} /> {materialErrors.subject}
                    </span>
                  )}
                </div>

                {/* Field 3: Conducted By / Teacher (dropdown) */}
                <div className="material-form-group">
                  <label htmlFor="material-teacher" className="material-form-label">
                    Conducted By / Teacher
                  </label>
                  <select
                    id="material-teacher"
                    value={materialFormData.teacherId}
                    onChange={handleMaterialTeacherChange}
                    className="material-form-select"
                  >
                    <option value="">-- Select Teacher (Optional) --</option>
                    {teacherList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Two-Column Row 2: Category + Grade */}
              <div className="material-two-col">
                {/* Field 4: Category / Material Type (required) */}
                <div className="material-form-group">
                  <label htmlFor="material-category" className="material-form-label">
                    Category / Material Type <span className="material-req-star">*</span>
                  </label>
                  <select
                    id="material-category"
                    value={materialFormData.materialType}
                    onChange={(e) => updateMaterialField('materialType', e.target.value)}
                    className={`material-form-select ${materialErrors.materialType ? 'material-input-error' : ''}`}
                  >
                    <option value="Tute">Tute</option>
                    <option value="Short Notes">Short Notes</option>
                    <option value="Past Paper">Past Paper</option>
                    <option value="Model Paper">Model Paper</option>
                    <option value="Reference">Reference</option>
                  </select>
                  {materialErrors.materialType && (
                    <span className="material-field-error-text">
                      <AlertCircle size={13} /> {materialErrors.materialType}
                    </span>
                  )}
                </div>

                {/* Field 5: Target Grade / Batch */}
                <div className="material-form-group">
                  <label htmlFor="material-grade" className="material-form-label">
                    Target Grade / Batch
                  </label>
                  <select
                    id="material-grade"
                    value={materialFormData.grade}
                    onChange={(e) => updateMaterialField('grade', e.target.value)}
                    className="material-form-select"
                  >
                    <option value="All Grades">All Grades</option>
                    <option value="Grade 9">Grade 9</option>
                    <option value="Grade 10">Grade 10</option>
                    <option value="Grade 11">Grade 11</option>
                    <option value="Grade 12">Grade 12</option>
                    <option value="Grade 13">Grade 13</option>
                  </select>
                </div>
              </div>

              {/* Field 6: Lesson Topic */}
              <div className="material-form-group">
                <label htmlFor="material-lesson-topic" className="material-form-label">
                  Lesson Topic
                </label>
                <input
                  id="material-lesson-topic"
                  type="text"
                  placeholder="e.g. Unit 1 – Cell Biology & Organelles"
                  value={materialFormData.lessonTopic}
                  onChange={(e) => updateMaterialField('lessonTopic', e.target.value)}
                  className="material-form-input"
                />
              </div>

              {/* Field 7: Brief Description / Key Notes */}
              <div className="material-form-group">
                <label htmlFor="material-description" className="material-form-label">
                  Brief Description / Key Notes
                </label>
                <textarea
                  id="material-description"
                  rows={3}
                  placeholder="Key concepts covered, learning goals or special instructions for students..."
                  value={materialFormData.description}
                  onChange={(e) => updateMaterialField('description', e.target.value)}
                  className="material-form-textarea"
                />
              </div>

              {/* Field 8: Upload Document / PDF File (required) */}
              <div className="material-form-group">
                <label className="material-form-label">
                  Upload Document / PDF File <span className="material-req-star">*</span>
                </label>
                <div
                  className={`material-dropzone-container ${isDraggingFile ? 'is-dragging' : ''} ${materialErrors.file ? 'has-error' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
                      handleMaterialFileSelected(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => document.getElementById('material-file-upload-input')?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      document.getElementById('material-file-upload-input')?.click();
                    }
                  }}
                >
                  <input
                    id="material-file-upload-input"
                    type="file"
                    accept=".pdf,.docx,.doc,.pptx,.ppt,.jpg,.jpeg,.png"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleMaterialFileSelected(e.target.files[0]);
                      }
                    }}
                  />

                  {materialFile ? (
                    <div className="material-file-card" onClick={(e) => e.stopPropagation()}>
                      <div className="material-file-card-info">
                        <div className="material-file-card-icon">
                          <FileText size={20} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="material-file-card-name" title={materialFile.name}>
                            {materialFile.name}
                          </div>
                          <div className="material-file-card-size">
                            <span>{(materialFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                            <span className="material-file-card-badge">Ready to upload</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="material-file-remove-btn"
                        onClick={handleRemoveMaterialFile}
                        title="Remove file"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  ) : materialFormData.fileUrl ? (
                    <div className="material-file-card" onClick={(e) => e.stopPropagation()}>
                      <div className="material-file-card-info">
                        <div className="material-file-card-icon">
                          <FileText size={20} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="material-file-card-name" title={materialFormData.fileName || 'Attached Document'}>
                            {materialFormData.fileName || 'Attached Document'}
                          </div>
                          <div className="material-file-card-size">
                            <span>{materialFormData.fileSize || 'PDF'}</span>
                            <span className="material-file-card-badge" style={{ background: '#e0f2fe', color: '#0369a1' }}>
                              Current File
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="material-file-remove-btn"
                        onClick={() => document.getElementById('material-file-upload-input')?.click()}
                        title="Replace current file"
                        style={{ background: '#f0f9ff', color: '#0284c7', borderColor: '#bae6fd' }}
                      >
                        <Upload size={13} />
                        <span>Replace</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="material-dropzone-icon">
                        <Upload size={22} />
                      </div>
                      <div className="material-dropzone-title">
                        <span>Click to browse</span> or drag & drop
                      </div>
                      <div className="material-dropzone-subtitle">
                        Supported formats: PDF, DOCX, PPTX, JPG, PNG (Max: 50MB)
                      </div>
                    </>
                  )}
                </div>
                {materialErrors.file && (
                  <span className="material-field-error-text">
                    <AlertCircle size={13} /> {materialErrors.file}
                  </span>
                )}
              </div>

              {/* Field 9: Publish Status (Segmented Toggle) */}
              <div className="material-form-group">
                <label className="material-form-label">
                  Publish Status
                </label>
                <div className="material-segmented-toggle" role="radiogroup" aria-label="Publish Status">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={materialFormData.status === 'Published'}
                    className={`material-segment-btn ${materialFormData.status === 'Published' ? 'active published' : ''}`}
                    onClick={() => updateMaterialField('status', 'Published')}
                  >
                    <span className="material-segment-dot dot-published" />
                    <span>Published</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={materialFormData.status === 'Draft'}
                    className={`material-segment-btn ${materialFormData.status === 'Draft' ? 'active draft' : ''}`}
                    onClick={() => updateMaterialField('status', 'Draft')}
                  >
                    <span className="material-segment-dot dot-draft" />
                    <span>Draft</span>
                  </button>
                </div>
                <p className="material-toggle-hint">
                  {materialFormData.status === 'Published'
                    ? '✓ Visible immediately to students in their "My Learning" portal.'
                    : '• Hidden from students. Saved as draft in Admin portal only.'}
                </p>
              </div>
            </form>

            {/* 3. Fixed Footer */}
            <div className="material-modal-footer">
              <button
                type="button"
                className="btn-material-cancel"
                onClick={() => setShowMaterialModal(false)}
                disabled={isUploadingMaterial}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="material-upload-form"
                className="btn-material-submit"
                disabled={isUploadingMaterial}
              >
                {isUploadingMaterial ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    <span>{editingMaterial ? 'Saving...' : 'Uploading...'}</span>
                  </>
                ) : (
                  <>
                    <Upload size={15} />
                    <span>{editingMaterial ? 'Save Changes' : 'Upload Material'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassPage;

