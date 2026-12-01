import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStudent } from '../../context/StudentContext';
import { useTheme } from '../../context/ThemeContext';
import { getImageUrl } from '../../utils/imageUtils';
import './StudentTopbar.css';

const StudentTopbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = (location.pathname || '').toLowerCase();
  const isDashboard = currentPath === '/dashboard' || currentPath === '/student/dashboard';
  const { theme, isDark, toggleTheme } = useTheme();
  const {
    studentUser,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    logoutStudent,
  } = useStudent();

  const [searchQuery, setSearchQuery] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  const studentName = studentUser?.name || 'Student';
  const studentRole = studentUser?.grade ? `${studentUser.grade} • Student` : 'Student Portal';
  const studentEmail = studentUser?.email || studentUser?.username || 'student@institute.lk';

  // Compute initials for the avatar
  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(studentName);

  // Toggle handlers (mutual exclusion)
  const toggleNotifications = () => {
    setIsNotificationsOpen((prev) => !prev);
    setIsProfileOpen(false);
  };

  const toggleProfile = () => {
    setIsProfileOpen((prev) => !prev);
    setIsNotificationsOpen(false);
  };

  // Click outside and ESC key listener
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setIsProfileOpen(false);
    if (logoutStudent) {
      logoutStudent();
    } else {
      localStorage.removeItem('studentToken');
      localStorage.removeItem('studentUser');
      localStorage.removeItem('student');
      navigate('/student/login');
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      if (q.includes('pay') || q.includes('fee')) {
        navigate('/payments');
      } else if (q.includes('class') || q.includes('schedule')) {
        navigate('/classes');
      } else if (q.includes('exam paper') || q.includes('paper')) {
        navigate('/exam-papers');
      } else if (q.includes('exam') || q.includes('test')) {
        navigate('/exams');
      } else if (q.includes('result') || q.includes('mark') || q.includes('grade')) {
        navigate('/my-results');
      } else if (q.includes('my') || q.includes('learn') || q.includes('course')) {
        navigate('/my-learning');
      } else {
        navigate(`/courses?search=${encodeURIComponent(searchQuery.trim())}`);
      }
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'payment':
        return (
          <span className="notif-badge-icon payment">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </span>
        );
      case 'result':
        return (
          <span className="notif-badge-icon exam">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </span>
        );
      case 'notice':
        return (
          <span className="notif-badge-icon notice">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </span>
        );
      case 'class':
      default:
        return (
          <span className="notif-badge-icon student">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary, #0369A1)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
        );
    }
  };

  return (
    <header className="student-topbar">
      {/* Mobile Hamburger Button (< 720px) */}
      <button
        type="button"
        className="topbar-hamburger-btn"
        onClick={() => document.dispatchEvent(new CustomEvent('toggle-sidebar'))}
        aria-label="Toggle navigation menu"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* 1. Left Side: Search Input (Only shown on Dashboard) */}
      {isDashboard && (
        <div className="topbar-search-container">
          <div className="topbar-search-wrapper">
            <svg
              className="search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="topbar-search-input"
              placeholder="Search subjects, classes, exams, results..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              aria-label="Student portal search"
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-topbar-search"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search input"
              >
                &times;
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Right Side, Grouped Controls */}
      <div className="topbar-right-group">
        
        {/* Dark/Light Mode Toggle Button */}
        <div className="topbar-action-item">
          <button
            type="button"
            className="topbar-bell-btn theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          >
            {isDark ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>

        {/* 2A. Notification Bell Icon Button */}
        <div className="topbar-action-item" ref={notificationsRef}>
          <button
            type="button"
            className={`topbar-bell-btn ${isNotificationsOpen ? 'active' : ''}`}
            onClick={toggleNotifications}
            aria-expanded={isNotificationsOpen}
            aria-label={`Notifications (${unreadNotificationsCount} unread)`}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadNotificationsCount > 0 && (
              <span className="notification-red-badge" aria-label={`${unreadNotificationsCount} new notifications`}>
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {isNotificationsOpen && (
            <div className="topbar-dropdown notifications-dropdown-panel" role="region" aria-label="Notifications panel">
              <div className="dropdown-panel-header">
                <div className="panel-title-group">
                  <h3 className="panel-title">Notifications</h3>
                  {unreadNotificationsCount > 0 && (
                    <span className="unread-pill">{unreadNotificationsCount} new</span>
                  )}
                </div>
                {unreadNotificationsCount > 0 && (
                  <button
                    type="button"
                    className="mark-all-btn"
                    onClick={markAllNotificationsRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notifications-list-scrollable">
                {(!notifications || notifications.length === 0) ? (
                  <div className="empty-notif-message">
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`notif-item ${!notif.read ? 'unread' : ''}`}
                      onClick={() => {
                        markNotificationRead(notif.id);
                        if (notif.type === 'exam-paper' || notif.type === 'exam') {
                          setIsNotificationsOpen(false);
                          navigate('/exam-papers');
                        } else if (notif.type === 'class') {
                          setIsNotificationsOpen(false);
                          navigate('/classes');
                        } else if (notif.type === 'notice') {
                          setIsNotificationsOpen(false);
                          navigate('/noticeboard');
                        }
                      }}
                    >
                      <div className="notif-icon-col">
                        {getNotificationIcon(notif.type)}
                      </div>
                      <div className="notif-content-col">
                        <div className="notif-title-row">
                          <p className="notif-title">{notif.title}</p>
                          {!notif.read && <span className="notif-blue-dot" aria-hidden="true" />}
                        </div>
                        <p className="notif-desc">{notif.message || notif.desc}</p>
                        <span className="notif-time">{notif.date || notif.timestamp || 'Recent'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="dropdown-panel-footer">
                <button
                  type="button"
                  className="view-all-notifs-btn"
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    navigate('/notifications');
                  }}
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2B. Vertical Divider */}
        <div className="topbar-vertical-divider" aria-hidden="true" />

        {/* 2C. Profile Section (Avatar + Name/Role + Chevron) */}
        <div className="topbar-action-item" ref={profileRef}>
          <button
            type="button"
            className={`topbar-profile-trigger ${isProfileOpen ? 'active' : ''}`}
            onClick={toggleProfile}
            aria-expanded={isProfileOpen}
            aria-label="Student account menu"
          >
            {/* Circular Gradient Avatar with Initials or Photo */}
            {studentUser?.profileImage ? (
              <img
                src={getImageUrl(studentUser.profileImage)}
                alt={studentName}
                className="profile-avatar-img"
              />
            ) : (
              <div className="profile-avatar-gradient">
                {initials}
              </div>
            )}

            {/* Name & Role */}
            <div className="profile-text-details">
              <span className="profile-user-name">{studentName}</span>
              <span className="profile-user-role">{studentRole}</span>
            </div>

            {/* Small Chevron */}
            <svg
              className={`profile-chevron-icon ${isProfileOpen ? 'rotated' : ''}`}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#64748b"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && (
            <div className="topbar-dropdown profile-dropdown-panel" role="menu" aria-label="Student profile options">
              <div className="profile-dropdown-top">
                {studentUser?.profileImage ? (
                  <img
                    src={getImageUrl(studentUser.profileImage)}
                    alt={studentName}
                    className="profile-avatar-img large"
                  />
                ) : (
                  <div className="profile-avatar-gradient large">
                    {initials}
                  </div>
                )}
                <div className="dropdown-user-meta">
                  <p className="meta-name">{studentName}</p>
                  <p className="meta-email">{studentEmail}</p>
                  <span className="meta-role-pill">{studentUser?.studentId || 'Student'}</span>
                </div>
              </div>

              <div className="dropdown-panel-divider" />

              <div className="dropdown-action-list">
                <button
                  type="button"
                  className="dropdown-action-btn"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/profile');
                  }}
                  role="menuitem"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>My Profile</span>
                </button>

                <div className="dropdown-panel-divider" />

                <button
                  type="button"
                  className="dropdown-action-btn logout-action-btn"
                  onClick={handleLogout}
                  role="menuitem"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default StudentTopbar;
