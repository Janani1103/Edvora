import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import { useNotification } from '../../context/NotificationContext';
import { API_CONFIG } from '../../config/api';
import './NoticePage.css';

const NOTICE_CATEGORIES = [
  'General',
  'Academic',
  'Holiday',
  'Exam',
  'Urgent',
  'Fee Reminder',
  'Event'
];

const GRADES_LIST = [
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Grade 13'
];

const NoticePage = () => {
  const { showSuccess, showError, showConfirm } = useNotification();

  const [notices, setNotices] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [audienceFilter, setAudienceFilter] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'General',
    priority: 'Normal',
    targetAudience: 'all',
    targetGrade: 'Grade 10',
    targetSubjectId: '',
    isPinned: false,
    status: 'Active',
    expiresAt: '',
    sendNotification: true
  });

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || '';

  // Fetch all notices and subjects
  const fetchNotices = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_CONFIG.API_URL}/notices`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setNotices(data.data);
      } else {
        setNotices([]);
      }
    } catch (err) {
      console.error('Failed to load notices:', err);
      showError('Failed to load notices');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/subjects`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setSubjects(data.data);
      }
    } catch (err) {
      console.warn('Could not fetch subjects for notice dropdown:', err);
    }
  };

  useEffect(() => {
    fetchNotices();
    fetchSubjects();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingNotice(null);
    setFormData({
      title: '',
      content: '',
      category: 'General',
      priority: 'Normal',
      targetAudience: 'all',
      targetGrade: 'Grade 10',
      targetSubjectId: subjects.length > 0 ? subjects[0]._id : '',
      isPinned: false,
      status: 'Active',
      expiresAt: '',
      sendNotification: true
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (notice) => {
    setEditingNotice(notice);
    setFormData({
      title: notice.title || '',
      content: notice.content || '',
      category: notice.category || 'General',
      priority: notice.priority || 'Normal',
      targetAudience: notice.targetAudience || 'all',
      targetGrade: notice.targetGrade || 'Grade 10',
      targetSubjectId: notice.targetSubjectId?._id || notice.targetSubjectId || '',
      isPinned: Boolean(notice.isPinned),
      status: notice.status || 'Active',
      expiresAt: notice.expiresAt ? notice.expiresAt.substring(0, 10) : '',
      sendNotification: false
    });
    setIsModalOpen(true);
  };

  // Submit Notice (Create or Update)
  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showError('Please enter a notice title');
      return;
    }
    if (!formData.content.trim()) {
      showError('Please enter the notice content');
      return;
    }

    try {
      setIsSubmitting(true);
      const url = editingNotice
        ? `${API_CONFIG.API_URL}/notices/${editingNotice._id}`
        : `${API_CONFIG.API_URL}/notices`;

      const method = editingNotice ? 'PUT' : 'POST';

      const payload = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        priority: formData.priority,
        targetAudience: formData.targetAudience,
        targetGrade: formData.targetAudience === 'grade' ? formData.targetGrade : null,
        targetSubjectId: formData.targetAudience === 'subject' && formData.targetSubjectId ? formData.targetSubjectId : null,
        isPinned: formData.isPinned,
        status: formData.status,
        expiresAt: formData.expiresAt ? formData.expiresAt : null,
        sendNotification: formData.sendNotification
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (result.success) {
        showSuccess(editingNotice ? 'Notice updated successfully' : 'Notice posted and broadcast to students!');
        setIsModalOpen(false);
        fetchNotices();
      } else {
        showError(result.message || 'Failed to save notice');
      }
    } catch (err) {
      console.error('Error saving notice:', err);
      showError('Error saving notice');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Pin Status
  const handleTogglePin = async (notice) => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/notices/${notice._id}/pin`, {
        method: 'PATCH',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (data.success) {
        setNotices((prev) =>
          prev.map((n) => (n._id === notice._id ? { ...n, isPinned: !n.isPinned } : n))
        );
        showSuccess(notice.isPinned ? 'Notice unpinned' : 'Notice pinned to top of student portals');
      }
    } catch (err) {
      showError('Failed to toggle pin');
    }
  };

  // Toggle Active / Archive Status
  const handleToggleStatus = async (notice) => {
    const nextStatus = notice.status === 'Active' ? 'Archived' : 'Active';
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/notices/${notice._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        setNotices((prev) =>
          prev.map((n) => (n._id === notice._id ? { ...n, status: nextStatus } : n))
        );
        showSuccess(`Notice status updated to ${nextStatus}`);
      }
    } catch (err) {
      showError('Failed to update notice status');
    }
  };

  // Delete Notice
  const handleDeleteNotice = (notice) => {
    showConfirm(
      'Delete Notice',
      `Are you sure you want to permanently delete the notice "${notice.title}"?`,
      async () => {
        try {
          const res = await fetch(`${API_CONFIG.API_URL}/notices/${notice._id}`, {
            method: 'DELETE',
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          });
          const data = await res.json();
          if (data.success) {
            showSuccess('Notice deleted successfully');
            setNotices((prev) => prev.filter((n) => n._id !== notice._id));
          } else {
            showError(data.message || 'Failed to delete notice');
          }
        } catch (err) {
          showError('Failed to delete notice');
        }
      }
    );
  };

  // Filter Notices
  const filteredNotices = notices.filter((n) => {
    if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
    if (priorityFilter !== 'All' && n.priority !== priorityFilter) return false;
    if (statusFilter !== 'All' && n.status !== statusFilter) return false;
    if (audienceFilter !== 'All' && n.targetAudience !== audienceFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (n.title || '').toLowerCase().includes(q);
      const matchContent = (n.content || '').toLowerCase().includes(q);
      const matchBy = (n.postedBy || '').toLowerCase().includes(q);
      const matchGrade = (n.targetGrade || '').toLowerCase().includes(q);
      return matchTitle || matchContent || matchBy || matchGrade;
    }
    return true;
  });

  // Calculate Metrics
  const totalCount = notices.length;
  const activeCount = notices.filter((n) => n.status === 'Active').length;
  const urgentCount = notices.filter((n) => n.priority === 'Urgent' && n.status === 'Active').length;
  const pinnedCount = notices.filter((n) => n.isPinned && n.status === 'Active').length;

  return (
    <div className="notice-admin-page">
      <Sidebar />
      <div className="notice-admin-main">
        <Topbar userName="Educo Admin" />

        <div className="notice-admin-content notice-page-content">
          {/* Breadcrumb Header */}
          <div className="notice-header-container">
            <div className="notice-header-left">
              <h1 className="notice-page-title">Noticeboard Management</h1>
              <p className="notice-page-subtitle">
                Publish, schedule, and broadcast official announcements &amp; alerts directly to the student portal
              </p>
            </div>
            <div className="notice-header-right">
              <button
                type="button"
                className="btn-create-notice"
                onClick={handleOpenCreateModal}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Post New Notice</span>
              </button>
            </div>
          </div>

          {/* 4 Stat Overview Cards */}
          <div className="notice-stats-grid">
            <div className="notice-stat-card">
              <div className="notice-stat-icon-wrapper bg-sky-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <div className="notice-stat-info">
                <span className="notice-stat-label">Total Notices</span>
                <h3 className="notice-stat-value">{totalCount}</h3>
                <span className="notice-stat-desc">Archived &amp; active records</span>
              </div>
            </div>

            <div className="notice-stat-card">
              <div className="notice-stat-icon-wrapper bg-emerald-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="notice-stat-info">
                <span className="notice-stat-label">Active on Portals</span>
                <h3 className="notice-stat-value text-emerald-600">{activeCount}</h3>
                <span className="notice-stat-desc">Currently visible to students</span>
              </div>
            </div>

            <div className="notice-stat-card">
              <div className="notice-stat-icon-wrapper bg-rose-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="notice-stat-info">
                <span className="notice-stat-label">Urgent Alerts</span>
                <h3 className="notice-stat-value text-rose-600">{urgentCount}</h3>
                <span className="notice-stat-desc">High-priority student alerts</span>
              </div>
            </div>

            <div className="notice-stat-card">
              <div className="notice-stat-icon-wrapper bg-amber-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="17" x2="12" y2="22" />
                  <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a3 3 0 0 0-6 0v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
                </svg>
              </div>
              <div className="notice-stat-info">
                <span className="notice-stat-label">Pinned Announcements</span>
                <h3 className="notice-stat-value text-amber-600">{pinnedCount}</h3>
                <span className="notice-stat-desc">Featured at top of board</span>
              </div>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="notice-toolbar-container">
            <div className="notice-toolbar-top">
              <div className="notice-search-box">
                <svg className="notice-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search notices by title, content, or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="notice-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="notice-search-clear"
                    onClick={() => setSearchQuery('')}
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="notice-counter-tag">
                Showing <strong>{filteredNotices.length}</strong> of <strong>{notices.length}</strong> notices
              </div>
            </div>

            <div className="notice-filters-row">
              <div className="notice-filter-item">
                <label>Category</label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="notice-select"
                >
                  <option value="All">All Categories</option>
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="notice-filter-item">
                <label>Priority</label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="notice-select"
                >
                  <option value="All">All Priorities</option>
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div className="notice-filter-item">
                <label>Audience</label>
                <select
                  value={audienceFilter}
                  onChange={(e) => setAudienceFilter(e.target.value)}
                  className="notice-select"
                >
                  <option value="All">All Audiences</option>
                  <option value="all">Broadcast (All Students)</option>
                  <option value="grade">Specific Grade</option>
                  <option value="subject">Specific Subject</option>
                </select>
              </div>

              <div className="notice-filter-item">
                <label>Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="notice-select"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              {(searchQuery || categoryFilter !== 'All' || priorityFilter !== 'All' || statusFilter !== 'All' || audienceFilter !== 'All') && (
                <button
                  type="button"
                  className="btn-reset-notice-filters"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('All');
                    setPriorityFilter('All');
                    setStatusFilter('All');
                    setAudienceFilter('All');
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Notices Grid / List */}
          {loading ? (
            <div className="notices-loading-state">
              <div className="notice-spinner" />
              <p>Loading notices from server...</p>
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="notices-empty-card">
              <div className="empty-bell-icon">📢</div>
              <h3 className="empty-title">No notices found</h3>
              <p className="empty-subtitle">
                {notices.length === 0
                  ? 'There are currently no notices published. Click "+ Post New Notice" to broadcast your first announcement.'
                  : 'No notices match your current filters. Try resetting your search filters.'}
              </p>
              {notices.length === 0 && (
                <button
                  type="button"
                  className="btn-create-notice-empty"
                  onClick={handleOpenCreateModal}
                >
                  Post First Notice
                </button>
              )}
            </div>
          ) : (
            <div className="notices-grid">
              {filteredNotices.map((notice) => {
                const isUrgent = notice.priority === 'Urgent';
                const isImportant = notice.priority === 'Important';
                const isArchived = notice.status === 'Archived';
                const isDraft = notice.status === 'Draft';

                return (
                  <div
                    key={notice._id}
                    className={`notice-card ${notice.isPinned ? 'pinned-notice-card' : ''} ${isUrgent ? 'urgent-border' : ''} ${isArchived ? 'archived-card' : ''}`}
                  >
                    {/* Card Top Row: Badges & Pinned Tag */}
                    <div className="notice-card-header">
                      <div className="notice-badges-group">
                        {notice.isPinned && (
                          <span className="badge-pinned" title="Pinned to top of student portal">
                            📌 Pinned
                          </span>
                        )}

                        <span className={`badge-priority ${notice.priority.toLowerCase()}`}>
                          {isUrgent ? '🚨 Urgent' : isImportant ? '⚠️ Important' : 'Normal'}
                        </span>

                        <span className="badge-category">
                          {notice.category}
                        </span>

                        <span className={`badge-status ${notice.status.toLowerCase()}`}>
                          {notice.status}
                        </span>
                      </div>

                      {/* Pin Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleTogglePin(notice)}
                        className={`btn-pin-toggle ${notice.isPinned ? 'active' : ''}`}
                        title={notice.isPinned ? 'Unpin notice' : 'Pin notice to top'}
                      >
                        📌
                      </button>
                    </div>

                    {/* Notice Title */}
                    <h3 className="notice-card-title">{notice.title}</h3>

                    {/* Target Audience Chip */}
                    <div className="notice-audience-info">
                      <span className="audience-pill">
                        {notice.targetAudience === 'all' && '👥 Broadcast to All Students'}
                        {notice.targetAudience === 'grade' && `🎓 ${notice.targetGrade || 'Specific Grade'}`}
                        {notice.targetAudience === 'subject' && `📘 ${notice.targetSubjectId?.name || notice.targetSubject || 'Specific Subject'}`}
                      </span>

                      {notice.expiresAt && (
                        <span className="expiry-pill" title="Expiry date">
                          ⏳ Valid until {new Date(notice.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {/* Notice Message Content */}
                    <div className="notice-card-body">
                      <p>{notice.content}</p>
                    </div>

                    {/* Footer: Author, Date, Actions */}
                    <div className="notice-card-footer">
                      <div className="notice-meta-left">
                        <span className="notice-date">
                          📅 {new Date(notice.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="notice-author">
                          👤 {notice.postedBy || 'Admin'}
                        </span>
                      </div>

                      <div className="notice-actions-group">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(notice)}
                          className={`btn-action-status ${notice.status === 'Active' ? 'btn-archive' : 'btn-activate'}`}
                          title={notice.status === 'Active' ? 'Archive notice' : 'Activate notice'}
                        >
                          {notice.status === 'Active' ? 'Archive' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(notice)}
                          className="btn-action-edit"
                          title="Edit notice"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteNotice(notice)}
                          className="btn-action-delete"
                          title="Delete notice"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Create / Edit Notice Modal */}
          {isModalOpen && (
            <div className="notice-modal-backdrop" onClick={() => setIsModalOpen(false)}>
              <div className="notice-modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="notice-modal-header">
                  <div>
                    <h2 className="modal-title">
                      {editingNotice ? 'Edit Notice' : 'Post Notice to Student Portal'}
                    </h2>
                    <p className="modal-subtitle">
                      {editingNotice
                        ? 'Update announcement parameters or change audience targeting.'
                        : 'Compose an official notice that will appear on student dashboards and notification alerts.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setIsModalOpen(false)}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSaveNotice} className="notice-modal-form">
                  {/* Notice Title */}
                  <div className="form-group">
                    <label className="form-label">
                      Notice Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Special Holiday Notice / Physics Seminar on Saturday"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                    />
                  </div>

                  {/* 2 Column: Category & Priority */}
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        className="form-select"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      >
                        {NOTICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Priority Level</label>
                      <select
                        className="form-select"
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      >
                        <option value="Normal">Normal (Standard Notification)</option>
                        <option value="Important">Important (Highlighted in Amber)</option>
                        <option value="Urgent">Urgent (Highlighted Alert in Red)</option>
                      </select>
                    </div>
                  </div>

                  {/* Target Audience Selector */}
                  <div className="form-group">
                    <label className="form-label">Target Audience</label>
                    <div className="audience-radio-group">
                      <label className={`audience-radio-option ${formData.targetAudience === 'all' ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="targetAudience"
                          value="all"
                          checked={formData.targetAudience === 'all'}
                          onChange={() => setFormData({ ...formData, targetAudience: 'all' })}
                        />
                        <div>
                          <strong>All Students (Broadcast)</strong>
                          <p>Visible to every active student across all grades</p>
                        </div>
                      </label>

                      <label className={`audience-radio-option ${formData.targetAudience === 'grade' ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="targetAudience"
                          value="grade"
                          checked={formData.targetAudience === 'grade'}
                          onChange={() => setFormData({ ...formData, targetAudience: 'grade' })}
                        />
                        <div>
                          <strong>Specific Grade</strong>
                          <p>Delivered only to students in a chosen grade level</p>
                        </div>
                      </label>

                      <label className={`audience-radio-option ${formData.targetAudience === 'subject' ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="targetAudience"
                          value="subject"
                          checked={formData.targetAudience === 'subject'}
                          onChange={() => setFormData({ ...formData, targetAudience: 'subject' })}
                        />
                        <div>
                          <strong>Specific Subject</strong>
                          <p>Delivered only to students enrolled in that subject</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Dynamic Target Selection */}
                  {formData.targetAudience === 'grade' && (
                    <div className="form-group animate-slide-down">
                      <label className="form-label">Select Target Grade</label>
                      <select
                        className="form-select"
                        value={formData.targetGrade}
                        onChange={(e) => setFormData({ ...formData, targetGrade: e.target.value })}
                      >
                        {GRADES_LIST.map((gr) => (
                          <option key={gr} value={gr}>{gr}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {formData.targetAudience === 'subject' && (
                    <div className="form-group animate-slide-down">
                      <label className="form-label">Select Target Subject</label>
                      <select
                        className="form-select"
                        value={formData.targetSubjectId}
                        onChange={(e) => setFormData({ ...formData, targetSubjectId: e.target.value })}
                      >
                        <option value="">Choose a subject...</option>
                        {subjects.map((sub) => (
                          <option key={sub._id} value={sub._id}>
                            {sub.name} {sub.grade ? `(${sub.grade})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Notice Content / Description */}
                  <div className="form-group">
                    <label className="form-label">
                      Notice Content / Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="form-textarea"
                      rows={5}
                      placeholder="Write the complete announcement details, instructions, or timetable updates here..."
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      required
                    />
                    <span className="character-hint">{formData.content.length} characters</span>
                  </div>

                  {/* Expiry Date & Pin Options */}
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">Expiry Date (Optional)</label>
                      <input
                        type="date"
                        className="form-input"
                        value={formData.expiresAt}
                        onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                      />
                      <span className="field-hint">Notice will automatically hide after this date</span>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Publication Status</label>
                      <select
                        className="form-select"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      >
                        <option value="Active">Active (Publish Immediately)</option>
                        <option value="Draft">Draft (Save Without Showing)</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  {/* Checkbox Options: Pinned & Instant Alert */}
                  <div className="checkboxes-section">
                    <label className="custom-checkbox-row">
                      <input
                        type="checkbox"
                        checked={formData.isPinned}
                        onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                      />
                      <div>
                        <strong>Pin to top of student noticeboard</strong>
                        <p>Keep this announcement highlighted at the very top of the student dashboard.</p>
                      </div>
                    </label>

                    {!editingNotice && (
                      <label className="custom-checkbox-row">
                        <input
                          type="checkbox"
                          checked={formData.sendNotification}
                          onChange={(e) => setFormData({ ...formData, sendNotification: e.target.checked })}
                        />
                        <div>
                          <strong>Send instant notification bell alert</strong>
                          <p>Increment students' notification count and show an instant alert in their top bar.</p>
                        </div>
                      </label>
                    )}
                  </div>

                  {/* Modal Actions */}
                  <div className="notice-modal-actions">
                    <button
                      type="button"
                      className="btn-modal-cancel"
                      onClick={() => setIsModalOpen(false)}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-modal-submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? 'Publishing...'
                        : editingNotice
                        ? 'Save Changes'
                        : 'Publish Notice'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NoticePage;
