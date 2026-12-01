import React, { useState, useEffect } from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import { API_CONFIG } from '../../config/api';
import './NoticeboardPage.css';

const CATEGORIES = ['All', 'Urgent', 'Academic', 'Holiday', 'Exam', 'General', 'Fee Reminder', 'Event'];

export default function NoticeboardPage() {
  const { studentUser } = useStudent() || {};
  const { instituteName } = useSettings();

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const lookupParam = studentUser?.studentId || studentUser?.email || studentUser?._id;
      const res = await fetch(`${API_CONFIG.API_URL}/notices/student/${encodeURIComponent(lookupParam || 'general')}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setNotices(data.data);
      } else {
        setNotices([]);
      }
    } catch (err) {
      console.error('Failed to fetch student notices:', err);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, [studentUser?.studentId, studentUser?.email, studentUser?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter notices
  const filteredNotices = notices.filter((n) => {
    if (selectedCategory !== 'All') {
      if (selectedCategory === 'Urgent') {
        if (n.priority !== 'Urgent') return false;
      } else if (n.category !== selectedCategory) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (n.title || '').toLowerCase().includes(q);
      const matchContent = (n.content || '').toLowerCase().includes(q);
      const matchBy = (n.postedBy || '').toLowerCase().includes(q);
      return matchTitle || matchContent || matchBy;
    }

    return true;
  });

  const urgentCount = notices.filter((n) => n.priority === 'Urgent').length;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-brand-border/60">
        <div>
          <h1 className="text-2xl font-bold text-brand-text tracking-tight flex items-center gap-2.5">
            <span>Institute Noticeboard</span>
            {notices.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-navy text-white">
                {filteredNotices.length} of {notices.length} {notices.length === 1 ? 'Notice' : 'Notices'}
              </span>
            )}
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Stay informed with the latest academic schedules, seminar notifications, exam timetables, and institute holidays from {instituteName || 'Educo'}.
          </p>
        </div>

        {urgentCount > 0 && (
          <div className="flex items-center gap-3 p-2.5 px-4 rounded-xl bg-[#FFF1F2] dark:bg-[#2A1519] border border-[#FECDD3] dark:border-[#5C1D24] shadow-xs shrink-0 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-[11px] text-[#E11D48] dark:text-[#FB7185] uppercase block font-semibold">
                Urgent Notices
              </span>
              <span className="text-sm font-extrabold text-[#9F1239] dark:text-[#FECDD3]">
                {urgentCount} Urgent Alert{urgentCount > 1 ? 's' : ''}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#FFE4E6] text-[#E11D48] border border-[#FDA4AF] flex items-center justify-center font-bold text-xs">
              🚨
            </div>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="noticeboard-toolbar">
        <div className="noticeboard-search-wrapper">
          <svg className="noticeboard-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search notices by keyword, title, or topic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="noticeboard-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="noticeboard-clear-btn"
              onClick={() => setSearchQuery('')}
            >
              ×
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="noticeboard-category-chips">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === 'Urgent' ? '🚨 Urgent' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notices Feed */}
      {loading ? (
        <div className="noticeboard-loading-card">
          <div className="noticeboard-spinner" />
          <p>Loading notices from {instituteName || 'Educo'} administration...</p>
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="noticeboard-empty-card">
          <div className="empty-notice-icon">📢</div>
          <h3 className="empty-notice-title">No notices at this time</h3>
          <p className="empty-notice-desc">
            {notices.length === 0
              ? 'There are currently no active announcements or notices posted for your grade.'
              : 'No notices matched your filter. Try choosing "All" or clearing the search keyword.'}
          </p>
        </div>
      ) : (
        <div className="student-notices-list">
          {filteredNotices.map((notice) => {
            const isUrgent = notice.priority === 'Urgent';
            const isImportant = notice.priority === 'Important';

            return (
              <div
                key={notice._id}
                className={`student-notice-card ${notice.isPinned ? 'pinned-notice' : ''} ${isUrgent ? 'urgent-notice' : ''}`}
              >
                {/* Notice Top Meta: Badges & Pin */}
                <div className="notice-card-topbar">
                  <div className="notice-chips-row">
                    {notice.isPinned && (
                      <span className="chip-pinned">
                        📌 Pinned
                      </span>
                    )}

                    <span className={`chip-priority ${notice.priority.toLowerCase()}`}>
                      {isUrgent ? '🚨 Urgent Alert' : isImportant ? '⚠️ Important' : 'Official Notice'}
                    </span>

                    <span className="chip-category">
                      {notice.category}
                    </span>

                    <span className="chip-audience">
                      {notice.targetAudience === 'all' && '👥 All Students'}
                      {notice.targetAudience === 'grade' && `🎓 ${notice.targetGrade || 'Grade'}`}
                      {notice.targetAudience === 'subject' && `📘 ${notice.targetSubjectId?.name || notice.targetSubject || 'Subject'}`}
                    </span>
                  </div>

                  <span className="notice-post-date">
                    {new Date(notice.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                {/* Title */}
                <h2 className="student-notice-title">{notice.title}</h2>

                {/* Content */}
                <div className="student-notice-content">
                  <p>{notice.content}</p>
                </div>

                {/* Notice Bottom Bar */}
                <div className="student-notice-footer">
                  <div className="notice-publisher-info">
                    <span className="publisher-icon">🏛️</span>
                    <span>Issued by: <strong>{notice.postedBy || 'Educo Administration'}</strong></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
