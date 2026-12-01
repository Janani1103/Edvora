import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStudent } from '../../context/StudentContext';
import API_CONFIG from '../../config/api';
import { getImageUrl } from '../../utils/imageUtils';
import {
  Play,
  Video,
  CheckCircle2,
  Check,
  Clock,
  Calendar,
  Search,
  ArrowUpDown,
  ChevronDown,
  RotateCcw,
  BookOpen,
  Calculator,
  Dna,
  X,
  Filter,
  GraduationCap,
  Lock,
  CreditCard,
  AlertCircle,
  FileText,
  Download,
  Eye,
  BookMarked,
  ExternalLink
} from 'lucide-react';

export default function MyLearningPage() {
  const {
    recordings = [],
    courses = [],
    isEnrolled,
    processPaymentAndEnroll,
    showToast,
    getRecordingProgress,
    updateRecordingProgress,
    toggleRecordingWatched,
  } = useStudent();

  const [searchParams] = useSearchParams();
  const subjectParam = searchParams.get('subject');
  const watchParam = searchParams.get('watch');

  // --------------------------------------------------------------------------
  // Filters, Search & Sorting State
  // --------------------------------------------------------------------------
  const [selectedSubject, setSelectedSubject] = useState(subjectParam || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'watched', 'in_progress', 'not_watched'
  const [sortOrder, setSortOrder] = useState('oldest'); // 'oldest' (Lesson 1 first) or 'newest'

  // Accordion open/collapsed state per subject (tracked by subject name)
  const [expandedSections, setExpandedSections] = useState({});

  // Video Streaming State
  const [activeRecording, setActiveRecording] = useState(null);
  const [playbackData, setPlaybackData] = useState(null);
  const [loadingStream, setLoadingStream] = useState(false);

  // Quick Pay Modal State
  const [payingRecording, setPayingRecording] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '4242 4242 4242 4242',
    expDate: '12/28',
    cvv: '123'
  });

  // Sync subject filter if query param changes
  useEffect(() => {
    if (subjectParam) {
      setSelectedSubject(subjectParam);
    }
  }, [subjectParam]);

  // Toggle individual subject accordion
  const toggleSection = (subjectName) => {
    setExpandedSections((prev) => ({
      ...prev,
      [subjectName]: prev[subjectName] === undefined ? false : !prev[subjectName]
    }));
  };

  // --------------------------------------------------------------------------
  // Study Materials State & Handlers (Tutes & Short Notes)
  // --------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState('recordings'); // 'recordings' or 'materials'
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [materialSearchQuery, setMaterialSearchQuery] = useState('');
  const [materialSubjectFilter, setMaterialSubjectFilter] = useState('all');
  const [materialTypeFilter, setMaterialTypeFilter] = useState('all');
  const [materialSortOrder, setMaterialSortOrder] = useState('newest');
  const [previewMaterialModal, setPreviewMaterialModal] = useState(null);
  const [expandedMaterialSections, setExpandedMaterialSections] = useState({});

  const fetchStudentMaterials = async () => {
    try {
      setLoadingMaterials(true);
      const res = await fetch(`${API_CONFIG.API_URL}/study-materials/student`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setMaterials(json.data);
      }
    } catch (err) {
      console.warn('Could not fetch student study materials:', err);
    } finally {
      setLoadingMaterials(false);
    }
  };

  useEffect(() => {
    fetchStudentMaterials();
  }, []);

  const toggleMaterialSection = (subjectName) => {
    setExpandedMaterialSections((prev) => ({
      ...prev,
      [subjectName]: prev[subjectName] === undefined ? false : !prev[subjectName]
    }));
  };

  const uniqueMaterialSubjects = useMemo(() => {
    const set = new Set();
    materials.forEach(m => {
      if (m.subject) set.add(m.subject.trim());
    });
    return Array.from(set).sort();
  }, [materials]);

  const groupedMaterials = useMemo(() => {
    if (!materials || materials.length === 0) return [];

    const groupMap = new Map();

    materials.forEach((mat) => {
      const subjectName = (mat.subject || 'General Studies').trim();
      const teacherName = mat.teacherName || 'Educo Teacher';

      const matchedCourse = (courses || []).find(
        (c) => (c.title && c.title.toLowerCase() === subjectName.toLowerCase()) ||
               (c.name && c.name.toLowerCase() === subjectName.toLowerCase())
      );

      const subjectWallpaper = matchedCourse?.image || '';

      if (!groupMap.has(subjectName)) {
        groupMap.set(subjectName, {
          name: subjectName,
          teacher: teacherName,
          image: subjectWallpaper,
          materials: []
        });
      }

      const grp = groupMap.get(subjectName);
      if (teacherName && teacherName !== 'Educo Teacher') {
        grp.teacher = teacherName;
      }
      if (!grp.image && subjectWallpaper) {
        grp.image = subjectWallpaper;
      }
      grp.materials.push(mat);
    });

    let result = Array.from(groupMap.values());

    if (materialSubjectFilter !== 'all') {
      result = result.filter(g => g.name.toLowerCase() === materialSubjectFilter.toLowerCase());
    }

    result = result.map(g => {
      let filteredMats = g.materials;

      if (materialTypeFilter !== 'all') {
        filteredMats = filteredMats.filter(m => m.materialType === materialTypeFilter);
      }

      if (materialSearchQuery.trim()) {
        const q = materialSearchQuery.toLowerCase();
        filteredMats = filteredMats.filter(m =>
          (m.title || '').toLowerCase().includes(q) ||
          (m.lessonTopic || '').toLowerCase().includes(q) ||
          (m.description || '').toLowerCase().includes(q) ||
          (m.teacherName || '').toLowerCase().includes(q)
        );
      }

      filteredMats.sort((a, b) => {
        const dateA = new Date(a.createdAt || a.uploadDate || 0).getTime();
        const dateB = new Date(b.createdAt || b.uploadDate || 0).getTime();
        return materialSortOrder === 'newest' ? dateB - dateA : dateA - dateB;
      });

      return {
        ...g,
        materials: filteredMats
      };
    }).filter(g => g.materials.length > 0);

    return result;
  }, [materials, courses, materialSubjectFilter, materialTypeFilter, materialSearchQuery, materialSortOrder]);

  // --------------------------------------------------------------------------
  // Group REAL recordings by Subject and assign chronological lesson numbers
  // --------------------------------------------------------------------------
  const subjectsGrouped = useMemo(() => {
    if (!recordings || recordings.length === 0) return [];

    const groupMap = new Map();

    recordings.forEach((rec) => {
      const subjectName = rec.subject?.name || (typeof rec.subject === 'string' ? rec.subject : 'General Studies');
      const teacherName = rec.teacher?.name || rec.instructor || 'Educo Teacher';
      const subjectId = rec.subject?._id || (typeof rec.subject === 'object' ? rec.subject?._id : null);

      // Match course from courses registered by Admin to get admin-uploaded wallpaper
      const matchedCourse = (courses || []).find(
        (c) => (subjectId && (c.id === subjectId || c._id === subjectId)) ||
               (c.title && c.title.toLowerCase() === subjectName.toLowerCase())
      );

      const subjectWallpaper = rec.subject?.image || matchedCourse?.image || '';

      if (!groupMap.has(subjectName)) {
        groupMap.set(subjectName, {
          name: subjectName,
          teacher: teacherName,
          image: subjectWallpaper,
          lessons: []
        });
      }

      const grp = groupMap.get(subjectName);
      if (teacherName && teacherName !== 'Educo Teacher') {
        grp.teacher = teacherName;
      }
      if (!grp.image && subjectWallpaper) {
        grp.image = subjectWallpaper;
      }
      grp.lessons.push(rec);
    });

    return Array.from(groupMap.values()).map((sub) => {
      // Sort all lessons in this subject chronologically to assign stable sequential lesson numbers
      const sortedAsc = [...sub.lessons].sort((a, b) => {
        const dateA = new Date(a.date || a.published_at || 0).getTime();
        const dateB = new Date(b.date || b.published_at || 0).getTime();
        return dateA - dateB;
      });

      // Assign lessonNumber based on chronological curriculum order
      const numberedLessons = sortedAsc.map((lesson, idx) => ({
        ...lesson,
        lessonNumber: idx + 1
      }));

      // Calculate progress stats for this subject
      const totalInSub = numberedLessons.length;
      const watchedInSub = numberedLessons.filter((l) => {
        const prog = getRecordingProgress(l._id);
        return prog.completed || (prog.progress || 0) >= 100;
      }).length;
      const progressPct = totalInSub > 0 ? Math.round((watchedInSub / totalInSub) * 100) : 0;

      return {
        ...sub,
        allLessons: numberedLessons,
        totalInSub,
        watchedInSub,
        progressPct
      };
    });
  }, [recordings, courses, getRecordingProgress]);

  // Unique subjects list for the Subject dropdown filter
  const uniqueSubjectsList = useMemo(() => {
    return subjectsGrouped.map((sub) => ({
      name: sub.name,
      count: sub.totalInSub
    }));
  }, [subjectsGrouped]);

  // --------------------------------------------------------------------------
  // Processed Subjects & Lessons (Filtered by Subject, Status, Search, and Sort)
  // --------------------------------------------------------------------------
  const processedSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return subjectsGrouped
      .filter((sub) => {
        if (selectedSubject !== 'all' && sub.name.toLowerCase() !== selectedSubject.toLowerCase()) {
          return false;
        }
        return true;
      })
      .map((sub) => {
        let lessons = sub.allLessons.filter((lesson) => {
          const prog = getRecordingProgress(lesson._id);
          const isWatched = prog.completed || (prog.progress || 0) >= 100;
          const isInProgress = !isWatched && (prog.progress || 0) > 0;

          // Status filter
          if (statusFilter === 'watched' && !isWatched) return false;
          if (statusFilter === 'not_watched' && (isWatched || isInProgress)) return false;
          if (statusFilter === 'in_progress' && !isInProgress) return false;

          // Search query
          if (q) {
            const titleMatch = (lesson.title || '').toLowerCase().includes(q);
            const teacherMatch = (lesson.teacher?.name || '').toLowerCase().includes(q);
            const topicMatch = (lesson.topic || '').toLowerCase().includes(q);
            const subMatch = sub.name.toLowerCase().includes(q);
            const numMatch = `lesson ${lesson.lessonNumber}`.includes(q);
            if (!titleMatch && !teacherMatch && !topicMatch && !subMatch && !numMatch) {
              return false;
            }
          }
          return true;
        });

        // Apply chronological sort order
        lessons = [...lessons].sort((a, b) => {
          const dateA = new Date(a.date || a.published_at || 0).getTime();
          const dateB = new Date(b.date || b.published_at || 0).getTime();
          return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
        });

        return {
          ...sub,
          filteredLessons: lessons
        };
      })
      .filter((sub) => sub.filteredLessons.length > 0 || (searchQuery === '' && statusFilter === 'all'));
  }, [subjectsGrouped, selectedSubject, searchQuery, statusFilter, sortOrder, getRecordingProgress]);

  const totalFilteredLessons = useMemo(() => {
    return processedSubjects.reduce((acc, sub) => acc + sub.filteredLessons.length, 0);
  }, [processedSubjects]);

  // Overall metrics across all recordings
  const overallMetrics = useMemo(() => {
    const totalLessons = (recordings || []).length;
    const watchedLessons = (recordings || []).filter((r) => {
      const prog = getRecordingProgress(r._id);
      return prog.completed || (prog.progress || 0) >= 100;
    }).length;
    const completionPercentage = totalLessons > 0 ? Math.round((watchedLessons / totalLessons) * 100) : 0;
    return { totalLessons, watchedLessons, completionPercentage };
  }, [recordings, getRecordingProgress]);

  const isFilterActive = searchQuery.trim() !== '' || statusFilter !== 'all' || selectedSubject !== 'all';

  const handleResetFilters = () => {
    setSelectedSubject('all');
    setSearchQuery('');
    setStatusFilter('all');
    setSortOrder('oldest');
  };

  // Helper to render appropriate icon for subject
  const renderSubjectIcon = (subjectName, className = 'w-5 h-5') => {
    const s = (subjectName || '').toLowerCase();
    if (s.includes('math')) return <Calculator className={className} />;
    if (s.includes('bio') || s.includes('science')) return <Dna className={className} />;
    if (s.includes('eng') || s.includes('sinhala') || s.includes('tamil') || s.includes('lang')) return <BookOpen className={className} />;
    return <GraduationCap className={className} />;
  };

  // --------------------------------------------------------------------------
  // Watch Recording & Video Streaming
  // --------------------------------------------------------------------------
  const handleWatch = async (rec) => {
    const token = localStorage.getItem('studentToken');
    setLoadingStream(true);
    setActiveRecording(rec);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_CONFIG.API_URL}/classes/${rec._id}/recording/access`, {
        headers
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPlaybackData(data.data);
      } else {
        if (data.requiresPayment) {
          if (showToast) showToast('Payment required to access this recording.', 'warning');
          setPayingRecording(rec);
          setActiveRecording(null);
        } else {
          // If stream endpoint or streamUrl is already available on rec
          if (rec.playbackEndpoint || rec.streamUrl) {
            setPlaybackData({
              streamUrl: rec.playbackEndpoint || rec.streamUrl,
              title: rec.title
            });
          } else {
            if (showToast) showToast(data.message || 'Unable to access recording.', 'error');
            setActiveRecording(null);
          }
        }
      }
    } catch (err) {
      if (rec.playbackEndpoint || rec.streamUrl) {
        setPlaybackData({
          streamUrl: rec.playbackEndpoint || rec.streamUrl,
          title: rec.title
        });
      } else {
        if (showToast) showToast('Network error while requesting recording stream', 'error');
        setActiveRecording(null);
      }
    } finally {
      setLoadingStream(false);
    }
  };

  // Auto open player if watchParam is passed via query string
  useEffect(() => {
    if (watchParam && recordings && recordings.length > 0 && !activeRecording) {
      const target = recordings.find((r) => r._id === watchParam);
      if (target) {
        handleWatch(target);
      }
    }
  }, [watchParam, recordings]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePayAndUnlock = async (e) => {
    e.preventDefault();
    if (!payingRecording) return;

    setIsProcessingPayment(true);
    try {
      const targetCourse = {
        id: payingRecording.subject?._id,
        title: payingRecording.subject?.name || 'Class Subject',
        price: payingRecording.price || 1500
      };

      await processPaymentAndEnroll(targetCourse, { cardNumber: cardDetails.cardNumber });
      if (showToast) showToast(`Payment successful! Recording unlocked for ${targetCourse.title}.`, 'success');

      const unlockedRec = { ...payingRecording, hasAccess: true, isRegistered: true };
      setPayingRecording(null);
      handleWatch(unlockedRec);
    } catch (err) {
      if (showToast) showToast('Payment failed. Please try again.', 'error');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn text-[#0E1B2E] dark:text-[#E8EEF8]">
      {/* ====================================================================
          TOP TABS: CLASS RECORDINGS vs TUTES & SHORT NOTES
          ==================================================================== */}
      <div className="flex items-center gap-3 border-b border-[#D1D5DB] dark:border-[#334155] pt-1">
        <button
          type="button"
          onClick={() => setActiveTab('recordings')}
          className={`flex items-center gap-2 pb-3.5 px-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'recordings'
              ? 'border-[#0B4F8A] dark:border-sky-400 text-[#0B4F8A] dark:text-sky-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Video size={17} />
          <span>Class Recordings</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold">
            {recordings.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`flex items-center gap-2 pb-3.5 px-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'materials'
              ? 'border-[#0B4F8A] dark:border-sky-400 text-[#0B4F8A] dark:text-sky-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <BookOpen size={17} />
          <span>Tutes & Short Notes</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
            {materials.length}
          </span>
        </button>
      </div>

      {activeTab === 'recordings' ? (
        <>
          {/* ====================================================================
              PAGE HEADER & SUMMARY OVERVIEW
              ==================================================================== */}
      <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0E1B2E] dark:text-[#E8EEF8]">
                Class Recordings
              </h1>
              <span className="text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-[#E8F1FB] dark:bg-[#0B4F8A]/30 text-[#0B4F8A] dark:text-sky-300 border border-[#0B4F8A]/20">
                Curriculum View
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1 max-w-2xl leading-relaxed">
              Watch past live class recordings organized by subject. Follow lesson order (Lesson 1, 2, 3) to keep your learning structured and on track.
            </p>
          </div>

          {/* Quick Metrics Badge Banner */}
          <div className="flex items-center gap-3 sm:gap-4 bg-slate-50 dark:bg-[#132137] p-3 sm:p-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] shrink-0 self-stretch lg:self-auto justify-between sm:justify-start">
            <div className="text-center sm:text-left pr-2 sm:pr-4 border-r border-[#D1D5DB] dark:border-[#334155]">
              <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Total Recordings</span>
              <span className="text-lg font-bold text-[#0E1B2E] dark:text-white">
                {overallMetrics.totalLessons}
              </span>
            </div>
            <div className="text-center sm:text-left pr-2 sm:pr-4 border-r border-[#D1D5DB] dark:border-[#334155]">
              <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Watched</span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {overallMetrics.watchedLessons}
              </span>
            </div>
            <div className="text-center sm:text-left min-w-[90px]">
              <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Completed</span>
              <span className="text-lg font-bold text-[#0B4F8A] dark:text-sky-400">
                {overallMetrics.completionPercentage}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          FILTERS CONTROLS BAR: SEARCH + ALL SUBJECTS DROPDOWN + STATUS DROPDOWN + SORT
          ==================================================================== */}
      <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Wide Search Box */}
          <div className="relative flex-1 min-w-[260px] md:max-w-md lg:max-w-md">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search lessons by title, teacher or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/20 bg-white dark:bg-[#0A1220] text-slate-800 dark:text-white outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filters Group (Subjects Dropdown, Status Dropdown, Sort Toggle & Reset) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. Subjects Dropdown Filter */}
            <div className="relative min-w-[145px] sm:min-w-[165px] flex-1 sm:flex-initial">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full py-2.5 pl-3 pr-8 text-xs sm:text-sm font-medium rounded-xl border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/20 bg-white dark:bg-[#0A1220] text-slate-800 dark:text-white outline-none transition-all cursor-pointer shadow-2xs appearance-none"
              >
                <option value="all">All Subjects ({(recordings || []).length})</option>
                {uniqueSubjectsList.map((sub) => (
                  <option key={sub.name} value={sub.name}>
                    {sub.name} ({sub.count})
                  </option>
                ))}
              </select>
              <ChevronDown size={14} strokeWidth={2.2} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            </div>

            {/* 2. Status Dropdown Filter */}
            <div className="relative min-w-[130px] sm:min-w-[145px] flex-1 sm:flex-initial">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full py-2.5 pl-3 pr-8 text-xs sm:text-sm font-medium rounded-xl border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/20 bg-white dark:bg-[#0A1220] text-slate-800 dark:text-white outline-none transition-all cursor-pointer shadow-2xs appearance-none"
              >
                <option value="all">All Status</option>
                <option value="not_watched">Not watched</option>
                <option value="in_progress">In progress</option>
                <option value="watched">Watched</option>
              </select>
              <ChevronDown size={14} strokeWidth={2.2} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            </div>

            {/* 3. Oldest / Newest Chronological Sort Toggle */}
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'oldest' ? 'newest' : 'oldest'))}
              className="py-2.5 px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/20 bg-white dark:bg-[#0A1220] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-2xs"
              title="Toggle Chronological Order"
            >
              <ArrowUpDown size={14} className="text-[#0B4F8A] dark:text-sky-400" />
              <span>{sortOrder === 'oldest' ? 'Oldest first' : 'Newest first'}</span>
            </button>

            {/* 4. Reset Filters Button */}
            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="py-2.5 px-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 hover:bg-red-100/80 dark:bg-red-950/40 dark:hover:bg-red-900/40 text-red-600 dark:text-red-300 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Reset all filters"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Showing Count Information */}
        <div className="flex items-center justify-between text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#22314A]">
          <span>
            Showing <strong>{totalFilteredLessons}</strong> {totalFilteredLessons === 1 ? 'lesson' : 'lessons'} across{' '}
            <strong>{processedSubjects.filter((s) => s.filteredLessons.length > 0).length}</strong> subjects
          </span>
          <span className="hidden sm:inline-block text-[11px] text-slate-400">
            Lessons arranged in chronological order
          </span>
        </div>
      </div>

      {/* ====================================================================
          NO RECORDINGS AT ALL OR NO MATCHES EMPTY STATE
          ==================================================================== */}
      {(recordings || []).length === 0 ? (
        <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-10 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3.5 border border-[#D1D5DB] dark:border-[#334155]">
            <Video size={26} />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
            No published class recordings available at the moment
          </h3>
          <p className="text-xs sm:text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1.5 max-w-md mx-auto leading-relaxed">
            Once your teachers upload and publish recordings for your enrolled subjects, they will appear here organized sequentially by subject.
          </p>
        </div>
      ) : processedSubjects.length === 0 || totalFilteredLessons === 0 ? (
        <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-10 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3.5 border border-[#D1D5DB] dark:border-[#334155]">
            <Search size={26} />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
            No lessons match your search or filters
          </h3>
          <p className="text-xs sm:text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1.5 max-w-md mx-auto leading-relaxed">
            We couldn&apos;t find any recordings matching &ldquo;{searchQuery || statusFilter || selectedSubject}&rdquo;. Try clearing your search keyword, picking another subject, or switching status filters.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-xl bg-[#0B4F8A] hover:bg-[#083C68] text-white border border-[#0B4F8A] hover:border-[#083C68] text-xs font-semibold transition-all inline-flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Clear Search & Reset Filters</span>
            </button>
          </div>
        </div>
      ) : (
        /* ====================================================================
            SUBJECT SECTIONS WITH HORIZONTAL LESSON ROWS
            ==================================================================== */
        <div className="space-y-5">
          {processedSubjects.map((subject) => {
            const isExpanded = expandedSections[subject.name] !== false; // expanded by default
            const isSubjectFullyWatched = subject.totalInSub > 0 && subject.watchedInSub === subject.totalInSub;

            return (
              <section
                key={subject.name}
                className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] shadow-xs overflow-hidden transition-all"
              >
                {/* ------------------------------------------------------------
                    SUBJECT ACCORDION HEADER
                    ------------------------------------------------------------ */}
                <div
                  onClick={() => toggleSection(subject.name)}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-[#122238] transition-colors select-none group/header"
                >
                  {/* Left: Subject Wallpaper / Cover, Name & Lesson Count */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-[#D1D5DB] dark:border-[#334155] bg-slate-100 dark:bg-slate-800 relative group-hover/header:shadow-xs transition-shadow">
                      {subject.image ? (
                        <img
                          src={getImageUrl(subject.image)}
                          alt={subject.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover/header:scale-105"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="w-full h-full items-center justify-center bg-[#0B4F8A]/10 dark:bg-[#0B4F8A]/25 text-[#0B4F8A] dark:text-sky-300"
                        style={{ display: subject.image ? 'none' : 'flex' }}
                      >
                        {renderSubjectIcon(subject.name, 'w-6 h-6')}
                      </div>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                          {subject.name}
                        </h2>
                        {isSubjectFullyWatched && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                            <CheckCircle2 size={11} className="text-emerald-600" />
                            <span>All Watched</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                        Conducted by <strong>{subject.teacher}</strong> • {subject.filteredLessons.length} {subject.filteredLessons.length === 1 ? 'lesson' : 'lessons'} available
                      </p>
                    </div>
                  </div>

                  {/* Right: Progress Bar, Watched Counter & Collapse Chevron */}
                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="flex flex-col items-start md:items-end gap-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#5D6B82] dark:text-[#93A3BD]">
                        <span>
                          {subject.watchedInSub} of {subject.totalInSub} watched
                        </span>
                        <span className="text-[#0E1B2E] dark:text-white font-bold">
                          ({subject.progressPct}%)
                        </span>
                      </div>
                      <div className="w-32 sm:w-44 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-[#D1D5DB] dark:border-[#334155]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isSubjectFullyWatched
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-[#0B4F8A] to-sky-500'
                          }`}
                          style={{ width: `${subject.progressPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Expand/Collapse Chevron Button */}
                    <div
                      className="w-8 h-8 rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover/header:text-slate-800 dark:group-hover/header:text-white transition-all shrink-0"
                      title={isExpanded ? 'Collapse section' : 'Expand section'}
                    >
                      <ChevronDown
                        size={17}
                        className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                {/* ------------------------------------------------------------
                    LESSON ROWS CONTAINER (VISIBLE WHEN EXPANDED)
                    ------------------------------------------------------------ */}
                {isExpanded && (
                  <div className="border-t border-[#E5E7EB] dark:border-[#22314A] divide-y divide-[#E5E7EB] dark:divide-[#22314A]">
                    {subject.filteredLessons.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#5D6B82] dark:text-[#93A3BD]">
                        No lessons match the selected filter in {subject.name}.
                      </div>
                    ) : (
                      subject.filteredLessons.map((lesson) => {
                        const recProg = getRecordingProgress(lesson._id);
                        const isWatched = recProg.completed || (recProg.progress || 0) >= 100;
                        const isInProgress = !isWatched && (recProg.progress || 0) > 0;

                        const subId = lesson.subject?._id;
                        const registered = lesson.isRegistered || isEnrolled(subId);
                        const allowed = lesson.hasAccess || registered;

                        // Admin-uploaded recording picture takes top priority:
                        let thumbUrl = null;
                        if (lesson.recording_thumbnail && typeof lesson.recording_thumbnail === 'string' && lesson.recording_thumbnail.trim()) {
                          thumbUrl = getImageUrl(lesson.recording_thumbnail);
                        } else if (lesson.thumbnail && typeof lesson.thumbnail === 'string' && lesson.thumbnail.trim()) {
                          thumbUrl = getImageUrl(lesson.thumbnail);
                        }

                        // Auto-extract thumbnail if recording link is YouTube
                        if (!thumbUrl) {
                          const rawUrl = lesson.recording || lesson.streamUrl || lesson.playbackEndpoint || '';
                          if (rawUrl && (rawUrl.includes('youtube.com/watch?v=') || rawUrl.includes('youtu.be/'))) {
                            const match = rawUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
                            if (match && match[1]) {
                              thumbUrl = `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
                            }
                          }
                        }

                        // Fallback to subject wallpaper
                        if (!thumbUrl) {
                          thumbUrl = getImageUrl(lesson.subject?.image || subject.image);
                        }

                        return (
                          <div
                            key={lesson._id}
                            className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-[#111e33] transition-colors group/row"
                          >
                            {/* Left: Lesson Number Badge, Thumbnail, Title & Metadata */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
                              {/* Lesson Number Indicator (or Green Tick if Watched) */}
                              <div className="shrink-0 flex items-center sm:self-center">
                                {isWatched ? (
                                  <div
                                    className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-emerald-400"
                                    title="Lesson Completed"
                                  >
                                    <Check size={16} strokeWidth={3} />
                                  </div>
                                ) : (
                                  <div
                                    className="w-8 h-8 rounded-full border border-[#D1D5DB] dark:border-[#334155] bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs flex items-center justify-center shrink-0"
                                    title={`Lesson ${lesson.lessonNumber}`}
                                  >
                                    {String(lesson.lessonNumber).padStart(2, '0')}
                                  </div>
                                )}
                              </div>

                              {/* Thumbnail with Duration & Hover Play Overlay */}
                              <div
                                onClick={() => allowed && !lesson.isExpired && handleWatch(lesson)}
                                className={`relative w-full sm:w-36 md:w-40 aspect-video rounded-xl overflow-hidden shrink-0 border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] group/thumb bg-slate-900 shadow-2xs ${
                                  allowed && !lesson.isExpired ? 'cursor-pointer' : 'cursor-default'
                                }`}
                              >
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={lesson.title}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                <div
                                  className="w-full h-full items-center justify-center bg-gradient-to-br from-[#0B4F8A] to-[#0284C7] text-white p-4 text-center"
                                  style={{ display: thumbUrl ? 'none' : 'flex' }}
                                >
                                  <Video size={28} className="opacity-80" />
                                </div>

                                {/* Duration Pill */}
                                <div className="absolute bottom-1.5 right-1.5 pointer-events-none">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white bg-black/75 backdrop-blur-xs px-1.5 py-0.5 rounded-md border border-white/10">
                                    <Clock size={10} />
                                    <span>{lesson.duration || '2h 00m'}</span>
                                  </span>
                                </div>

                                {/* Top Badge over Thumbnail */}
                                {lesson.isExpired ? (
                                  <div className="absolute top-1.5 left-1.5 pointer-events-none">
                                    <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-rose-300 bg-black/75 px-1.5 py-0.5 rounded-md border border-rose-500/30">
                                      <AlertCircle size={10} />
                                      <span>Expired</span>
                                    </span>
                                  </div>
                                ) : !allowed ? (
                                  <div className="absolute top-1.5 left-1.5 pointer-events-none">
                                    <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-amber-300 bg-black/75 px-1.5 py-0.5 rounded-md border border-amber-500/30">
                                      <Lock size={10} />
                                      <span>Rs. {(lesson.price || 1500).toLocaleString()}</span>
                                    </span>
                                  </div>
                                ) : null}

                                {/* Hover Play Overlay */}
                                {allowed && !lesson.isExpired && (
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover/thumb:bg-black/45 transition-colors">
                                    <div className="w-8 h-8 rounded-full bg-[#0B4F8A] text-white flex items-center justify-center shadow-md transition-transform group-hover/thumb:scale-110 border border-white/30">
                                      <Play size={13} className="fill-current translate-x-0.5" />
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Lesson Title, Topic, Teacher, Date & Progress */}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-bold text-[#0B4F8A] dark:text-sky-400">
                                    Lesson {lesson.lessonNumber}
                                  </span>
                                  {lesson.topic && (
                                    <>
                                      <span className="text-slate-300 dark:text-slate-700">•</span>
                                      <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD]">
                                        {lesson.topic}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <h3
                                  onClick={() => allowed && !lesson.isExpired && handleWatch(lesson)}
                                  className={`text-sm sm:text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8] line-clamp-1 transition-colors ${
                                    allowed && !lesson.isExpired ? 'hover:text-[#0B4F8A] dark:hover:text-sky-300 cursor-pointer' : ''
                                  }`}
                                  title={lesson.title}
                                >
                                  {lesson.title}
                                </h3>

                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D6B82] dark:text-[#93A3BD]">
                                  <span>Conducted by <strong>{lesson.teacher?.name || 'Educo Teacher'}</strong></span>
                                  <span className="text-slate-300 dark:text-slate-700">•</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar size={12} className="text-slate-400" />
                                    <span>{lesson.date || 'Recent'}</span>
                                  </span>
                                </div>

                                {/* Thin Progress Bar with Status Label */}
                                <div className="pt-1.5 flex flex-wrap items-center gap-3">
                                  {isWatched ? (
                                    <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                      <CheckCircle2 size={13} className="text-emerald-600" />
                                      <span>Watched</span>
                                    </span>
                                  ) : isInProgress ? (
                                    <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-sky-600 dark:text-sky-400">
                                      <Clock size={12} />
                                      <span>In progress ({recProg.progress}%)</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-400 dark:text-slate-500">
                                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                                      <span>Not watched</span>
                                    </span>
                                  )}

                                  {/* Thin Progress Bar */}
                                  <div className="w-24 sm:w-36 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-[#D1D5DB] dark:border-[#334155]">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        isWatched ? 'bg-emerald-500' : 'bg-[#0B4F8A]'
                                      }`}
                                      style={{ width: `${recProg.progress || 0}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Right: "Mark watched" Link & Primary Action Button */}
                            <div className="flex items-center justify-between md:justify-end gap-3.5 pt-2 md:pt-0 border-t md:border-t-0 border-[#E5E7EB] dark:border-[#22314A] shrink-0">
                              {/* Mark Watched Link (for registered students with valid access) */}
                              {allowed && !lesson.isExpired && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleRecordingWatched(lesson._id);
                                  }}
                                  className={`text-xs font-semibold hover:underline cursor-pointer transition-colors ${
                                    isWatched
                                      ? 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                                      : 'text-[#0B4F8A] dark:text-sky-400'
                                  }`}
                                >
                                  {isWatched ? 'Mark unwatched' : 'Mark watched'}
                                </button>
                              )}

                              {/* Primary Action Button */}
                              {lesson.isExpired ? (
                                <div className="px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 text-xs font-semibold flex items-center gap-1.5">
                                  <AlertCircle size={13} />
                                  <span>Expired</span>
                                </div>
                              ) : !allowed ? (
                                <button
                                  type="button"
                                  onClick={() => setPayingRecording(lesson)}
                                  className="px-4 py-2 rounded-xl bg-[#FFF1D6] hover:bg-[#FDE68A] text-[#9A5B00] border border-[#FDE68A] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                >
                                  <Lock size={13} />
                                  <span>Pay Rs. {(lesson.price || 1500).toLocaleString()} to Watch</span>
                                </button>
                              ) : isWatched ? (
                                <button
                                  type="button"
                                  onClick={() => handleWatch(lesson)}
                                  className="px-4 py-2 rounded-xl bg-white dark:bg-[#0A1220] hover:bg-slate-50 dark:hover:bg-[#162740] text-slate-700 dark:text-slate-200 border border-[#D1D5DB] dark:border-[#334155] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                >
                                  <RotateCcw size={13} className="text-[#0B4F8A] dark:text-sky-400" />
                                  <span>Rewatch</span>
                                </button>
                              ) : isInProgress ? (
                                <button
                                  type="button"
                                  onClick={() => handleWatch(lesson)}
                                  className="px-4 py-2 rounded-xl bg-[#0B4F8A] hover:bg-[#083C68] text-white border border-[#0B4F8A] hover:border-[#083C68] focus:ring-2 focus:ring-[#0B4F8A]/20 text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <Play size={13} className="fill-current" />
                                  <span>Resume</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleWatch(lesson)}
                                  className="px-5 py-2 rounded-xl bg-[#0B4F8A] hover:bg-[#083C68] text-white border border-[#0B4F8A] hover:border-[#083C68] focus:ring-2 focus:ring-[#0B4F8A]/20 text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <Play size={13} className="fill-current" />
                                  <span>Watch</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
        </>
      ) : (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Metrics */}
          <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0E1B2E] dark:text-[#E8EEF8]">
                    Tutes & Short Notes
                  </h1>
                  <span className="text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Study Materials
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1 max-w-2xl leading-relaxed">
                  Access official class tutorials, quick short notes, summary sheets, and lesson guides shared by your teachers.
                </p>
              </div>

              {/* Metrics */}
              <div className="flex items-center gap-3 sm:gap-4 bg-slate-50 dark:bg-[#132137] p-3 sm:p-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] shrink-0 self-stretch lg:self-auto justify-between sm:justify-start">
                <div className="text-center sm:text-left pr-2 sm:pr-4 border-r border-[#D1D5DB] dark:border-[#334155]">
                  <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Total Materials</span>
                  <span className="text-lg font-bold text-[#0E1B2E] dark:text-white">{materials.length}</span>
                </div>
                <div className="text-center sm:text-left pr-2 sm:pr-4 border-r border-[#D1D5DB] dark:border-[#334155]">
                  <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Subjects</span>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{uniqueMaterialSubjects.length}</span>
                </div>
                <div className="text-center sm:text-left min-w-[80px]">
                  <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD] block">Downloadable</span>
                  <span className="text-lg font-bold text-[#0B4F8A] dark:text-sky-400">100%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] p-4 shadow-xs">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[260px] md:max-w-md lg:max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search tutes, short notes, topics or teachers..."
                  value={materialSearchQuery}
                  onChange={(e) => setMaterialSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-slate-800 dark:text-white outline-none focus:border-[#0B4F8A]"
                />
                {materialSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setMaterialSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={materialSubjectFilter}
                  onChange={(e) => setMaterialSubjectFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer outline-none"
                >
                  <option value="all">All Subjects ({uniqueMaterialSubjects.length})</option>
                  {uniqueMaterialSubjects.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>

                <select
                  value={materialTypeFilter}
                  onChange={(e) => setMaterialTypeFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer outline-none"
                >
                  <option value="all">All Categories</option>
                  <option value="Tute">Tutes</option>
                  <option value="Short Note">Short Notes</option>
                  <option value="Summary Sheet">Summary Sheets</option>
                  <option value="Revision Material">Revision Materials</option>
                  <option value="Past Paper Tute">Past Paper Tutes</option>
                </select>

                <select
                  value={materialSortOrder}
                  onChange={(e) => setMaterialSortOrder(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer outline-none"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>
            </div>
          </div>

          {/* Grouped Materials List */}
          {groupedMaterials.length === 0 ? (
            <div className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-dashed border-[#D1D5DB] dark:border-[#334155] p-12 text-center">
              <div className="w-14 h-14 mx-auto mb-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                <FileText size={28} />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                No study materials found
              </h3>
              <p className="text-xs sm:text-sm text-[#5D6B82] dark:text-[#93A3BD] mt-1.5 max-w-md mx-auto">
                No tutes or short notes match your current filters. Try selecting "All Subjects" or clear your search term.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedMaterials.map((subject) => {
                const isExpanded = expandedMaterialSections[subject.name] !== false; // default open
                return (
                  <section
                    key={subject.name}
                    className="bg-white dark:bg-[#0E1B2E] rounded-2xl border border-[#D1D5DB] dark:border-[#334155] shadow-xs overflow-hidden transition-all duration-200"
                  >
                    {/* Subject Accordion Header with Subject Wallpaper Icon */}
                    <div
                      onClick={() => toggleMaterialSection(subject.name)}
                      className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-[#122238] transition-colors select-none group/header"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-[#D1D5DB] dark:border-[#334155] bg-slate-100 dark:bg-slate-800 relative group-hover/header:shadow-xs transition-shadow">
                          {subject.image ? (
                            <img
                              src={getImageUrl(subject.image)}
                              alt={subject.name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover/header:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-[#0B4F8A] to-[#06335B] text-white font-extrabold text-lg">
                              {subject.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-white">
                              {subject.name}
                            </h2>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {subject.materials.length} {subject.materials.length === 1 ? 'material' : 'materials'}
                            </span>
                          </div>
                          <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                            Conducted by <strong className="font-semibold text-slate-700 dark:text-slate-200">{subject.teacher}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end md:self-auto">
                        <button
                          type="button"
                          className="w-8 h-8 rounded-full bg-slate-100 dark:bg-[#1A2C46] flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
                          aria-label={isExpanded ? 'Collapse subject' : 'Expand subject'}
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Materials List under this Subject */}
                    {isExpanded && (
                      <div className="border-t border-[#E5E7EB] dark:border-[#22314A] divide-y divide-[#E5E7EB] dark:divide-[#22314A]">
                        {subject.materials.map((mat, idx) => (
                          <div
                            key={mat._id || idx}
                            className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-[#122238]/50 transition-colors"
                          >
                            <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                              {/* Number Circle */}
                              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </div>

                              {/* Material Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                    mat.materialType === 'Short Note'
                                      ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                                      : mat.materialType === 'Summary Sheet'
                                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                      : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                                  }`}>
                                    {mat.materialType || 'Tute'}
                                  </span>

                                  {mat.grade && mat.grade !== 'All' && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                      {mat.grade}
                                    </span>
                                  )}

                                  <span className="text-xs text-slate-400">•</span>
                                  <span className="text-xs text-[#5D6B82] dark:text-[#93A3BD]">
                                    {mat.createdAt ? new Date(mat.createdAt).toLocaleDateString() : 'Recent'}
                                  </span>
                                </div>

                                <h3 className="text-sm sm:text-base font-bold text-[#0E1B2E] dark:text-white mt-1 line-clamp-1">
                                  {mat.title}
                                </h3>

                                {mat.lessonTopic && (
                                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">
                                    Topic: {mat.lessonTopic}
                                  </p>
                                )}

                                {mat.description && (
                                  <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5 line-clamp-1">
                                    {mat.description}
                                  </p>
                                )}

                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <FileText size={12} />
                                    <span>{mat.fileName || 'Document.pdf'}</span>
                                    <span>({mat.fileSize || 'PDF'})</span>
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                              {mat.fileUrl && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewMaterialModal(mat)}
                                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Eye size={14} className="text-[#0B4F8A] dark:text-sky-400" />
                                    <span>View Note</span>
                                  </button>

                                  <a
                                    href={mat.fileUrl.startsWith('http') ? mat.fileUrl : `${API_CONFIG.API_URL.replace('/api', '')}${mat.fileUrl}`}
                                    download={mat.fileName || `${mat.title}.pdf`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-4 py-2 rounded-xl bg-[#0B4F8A] hover:bg-[#083C68] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                                  >
                                    <Download size={14} />
                                    <span>Download</span>
                                  </a>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          VIDEO STREAMING MODAL (SIGNED TIME-LIMITED STREAM)
          ==================================================================== */}
      {activeRecording && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn"
          onClick={() => {
            setActiveRecording(null);
            setPlaybackData(null);
          }}
        >
          <div
            className="bg-white dark:bg-[#0E1B2E] border border-[#D1D5DB] dark:border-[#334155] rounded-2xl shadow-2xl max-w-3xl w-full p-5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3.5 border-b border-[#E5E7EB] dark:border-[#22314A]">
              <div>
                <span className="text-[11px] font-bold text-[#0B4F8A] dark:text-sky-400 uppercase tracking-wider block">
                  {activeRecording.subject?.name || 'Class Recording'} • Lesson {activeRecording.lessonNumber || 1}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8] mt-0.5 line-clamp-1">
                  {playbackData?.title || activeRecording.title}
                </h3>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                  Conducted by {activeRecording.teacher?.name || 'Educo Faculty'} • {activeRecording.date || 'Recent'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveRecording(null);
                  setPlaybackData(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Video Viewport */}
            <div className="mt-4">
              {loadingStream ? (
                <div className="aspect-video w-full bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white gap-3 border border-[#D1D5DB] dark:border-[#334155]">
                  <div className="w-8 h-8 border-3 border-white/20 border-t-[#0B4F8A] rounded-full animate-spin" />
                  <span className="text-xs text-slate-300">Authorizing stream & connecting...</span>
                </div>
              ) : playbackData?.streamUrl ? (
                <div className="aspect-video w-full bg-black rounded-xl overflow-hidden border border-[#D1D5DB] dark:border-[#334155]">
                  {playbackData.streamUrl.startsWith('http') &&
                  !playbackData.streamUrl.includes('.mp4') &&
                  !playbackData.streamUrl.includes('/stream') ? (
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
                      onTimeUpdate={(e) => {
                        if (activeRecording && e.target.duration > 0) {
                          updateRecordingProgress(activeRecording._id, e.target.currentTime, e.target.duration);
                        }
                      }}
                      onEnded={() => {
                        if (activeRecording) {
                          updateRecordingProgress(activeRecording._id, 100, 100, true);
                          if (showToast) showToast('Lesson completed! Progress saved.', 'success');
                        }
                      }}
                      onLoadedMetadata={(e) => {
                        if (activeRecording) {
                          const prev = getRecordingProgress(activeRecording._id);
                          if (prev.currentTime > 5 && prev.currentTime < (e.target.duration - 10)) {
                            e.target.currentTime = prev.currentTime;
                          }
                        }
                      }}
                    >
                      Your browser does not support HTML5 video streaming.
                    </video>
                  )}
                </div>
              ) : (
                <div className="aspect-video w-full bg-[#F4F6FA] dark:bg-[#15263F] rounded-xl flex flex-col items-center justify-center p-6 text-center border border-[#D1D5DB] dark:border-[#334155]">
                  <Lock size={32} className="text-[#C0392B] mb-2" />
                  <h4 className="text-sm font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">Access Restricted</h4>
                  <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-1 max-w-sm">
                    Only students registered for this subject can watch this recording. Please complete subject payment to unlock.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Bottom Controls */}
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#22314A]">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (activeRecording) {
                      toggleRecordingWatched(activeRecording._id);
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    getRecordingProgress(activeRecording?._id).completed
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                      : 'bg-white dark:bg-[#0A1220] hover:bg-slate-50 dark:hover:bg-[#162740] text-slate-700 dark:text-slate-300 border-[#D1D5DB] dark:border-[#334155]'
                  }`}
                >
                  <CheckCircle2
                    size={14}
                    className={getRecordingProgress(activeRecording?._id).completed ? 'text-emerald-600' : 'text-slate-400'}
                  />
                  <span>{getRecordingProgress(activeRecording?._id).completed ? '✓ Completed' : 'Mark as Completed'}</span>
                </button>
                <span className="text-[11px] font-medium text-[#5D6B82] dark:text-[#93A3BD]">
                  {getRecordingProgress(activeRecording?._id).progress}% watched
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveRecording(null);
                  setPlaybackData(null);
                }}
                className="px-4 py-2 rounded-xl border border-[#D1D5DB] dark:border-[#334155] text-xs font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] hover:bg-slate-50 dark:hover:bg-[#15263F] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAYMENT MODAL (TO UNLOCK RECORDINGS FOR UNREGISTERED STUDENTS)
          ==================================================================== */}
      {payingRecording && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
          onClick={() => setPayingRecording(null)}
        >
          <div
            className="bg-white dark:bg-[#0E1B2E] border border-[#D1D5DB] dark:border-[#334155] rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] dark:border-[#22314A]">
              <div>
                <h3 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8]">
                  Unlock Class Recording
                </h3>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                  {payingRecording.subject?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingRecording(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePayAndUnlock} className="mt-4 space-y-4">
              <div className="bg-[#E8F1FB] dark:bg-[#15263F] p-4 rounded-xl border border-[#D1D5DB] dark:border-[#334155] flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#5D6B82] dark:text-[#93A3BD] block">Subject Enrollment Fee</span>
                  <span className="text-sm font-bold text-[#0B4F8A] dark:text-[#4DA3FF]">
                    {payingRecording.subject?.name}
                  </span>
                </div>
                <span className="text-lg font-extrabold text-[#0B4F8A] dark:text-[#4DA3FF]">
                  Rs. {(payingRecording.price || 1500).toLocaleString()}
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] block mb-1">
                  Card Number
                </label>
                <input
                  type="text"
                  value={cardDetails.cardNumber}
                  onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-[#0E1B2E] dark:text-[#E8EEF8] outline-none focus:border-[#0B4F8A]"
                  placeholder="4242 4242 4242 4242"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] block mb-1">
                    Expires (MM/YY)
                  </label>
                  <input
                    type="text"
                    value={cardDetails.expDate}
                    onChange={(e) => setCardDetails({ ...cardDetails, expDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-[#0E1B2E] dark:text-[#E8EEF8] outline-none focus:border-[#0B4F8A]"
                    placeholder="12/28"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#0E1B2E] dark:text-[#E8EEF8] block mb-1">
                    CVV
                  </label>
                  <input
                    type="password"
                    value={cardDetails.cvv}
                    onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#0A1220] text-[#0E1B2E] dark:text-[#E8EEF8] outline-none focus:border-[#0B4F8A]"
                    placeholder="123"
                    maxLength={4}
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayingRecording(null)}
                  disabled={isProcessingPayment}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#5D6B82] hover:bg-[#F4F6FA] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingPayment}
                  className="px-5 py-2 rounded-xl bg-[#0B4F8A] hover:bg-[#083c68] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CreditCard size={14} />
                  <span>
                    {isProcessingPayment ? 'Processing...' : `Pay Rs. ${(payingRecording.price || 1500).toLocaleString()}`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          STUDY MATERIAL PREVIEW MODAL
          ==================================================================== */}
      {previewMaterialModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn"
          onClick={() => setPreviewMaterialModal(null)}
        >
          <div
            className="bg-white dark:bg-[#0E1B2E] border border-[#D1D5DB] dark:border-[#334155] rounded-2xl shadow-2xl max-w-4xl w-full p-5 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3.5 border-b border-[#E5E7EB] dark:border-[#22314A] shrink-0">
              <div>
                <span className="text-[11px] font-bold text-[#0B4F8A] dark:text-sky-400 uppercase tracking-wider block">
                  {previewMaterialModal.subject} • {previewMaterialModal.materialType || 'Study Material'}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#0E1B2E] dark:text-[#E8EEF8] mt-0.5 line-clamp-1">
                  {previewMaterialModal.title}
                </h3>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-0.5">
                  Conducted by {previewMaterialModal.teacherName || 'Teacher'} • {previewMaterialModal.lessonTopic || 'Lesson Material'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={previewMaterialModal.fileUrl.startsWith('http') ? previewMaterialModal.fileUrl : `${API_CONFIG.API_URL.replace('/api', '')}${previewMaterialModal.fileUrl}`}
                  download={previewMaterialModal.fileName || `${previewMaterialModal.title}.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-xl bg-[#0B4F8A] hover:bg-[#083C68] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Download size={13} />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewMaterialModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body: Document Viewer / Info */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {previewMaterialModal.description && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-bold block mb-1">Notes from Teacher:</span>
                  {previewMaterialModal.description}
                </div>
              )}

              <div className="w-full h-[55vh] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center">
                {previewMaterialModal.fileUrl && (previewMaterialModal.fileUrl.endsWith('.pdf') || previewMaterialModal.fileType === 'pdf') ? (
                  <iframe
                    src={previewMaterialModal.fileUrl.startsWith('http') ? previewMaterialModal.fileUrl : `${API_CONFIG.API_URL.replace('/api', '')}${previewMaterialModal.fileUrl}#toolbar=0`}
                    title={previewMaterialModal.title}
                    className="w-full h-full border-none"
                  />
                ) : (
                  <div className="text-center p-6 space-y-3">
                    <FileText size={48} className="mx-auto text-slate-400" />
                    <div>
                      <p className="font-bold text-slate-800 dark:text-white">{previewMaterialModal.fileName || 'Attached Document'}</p>
                      <p className="text-xs text-slate-500 mt-1">{previewMaterialModal.fileSize || 'Document file'}</p>
                    </div>
                    <a
                      href={previewMaterialModal.fileUrl.startsWith('http') ? previewMaterialModal.fileUrl : `${API_CONFIG.API_URL.replace('/api', '')}${previewMaterialModal.fileUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B4F8A] text-white text-xs font-bold"
                    >
                      <ExternalLink size={14} />
                      <span>Open Document in New Tab</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
