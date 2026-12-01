import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import './Topbar.css';
import { getImageUrl } from '../../utils/imageUtils';

const Topbar = ({ userName, showSearch }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, isDark, toggleTheme } = useTheme();

  // Show topbar search bar ONLY on the dashboard page
  const currentPath = (location.pathname || '').toLowerCase();
  const isDashboard = currentPath === '/admin/dashboard' || currentPath === '/admin' || currentPath === '/dashboard';
  const shouldRenderSearch = showSearch !== undefined ? showSearch : isDashboard;
  const [searchQuery, setSearchQuery] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  // Bumped whenever the profile page saves changes, so the avatar/name refresh live
  const [profileVersion, setProfileVersion] = useState(0);

  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  // User details from localStorage or props (re-read on every render/profileVersion bump)
  void profileVersion;
  const { instituteName } = useSettings();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  if (storedUser.name && storedUser.name.includes('Adminn')) {
    storedUser.name = storedUser.name.replace(/Adminn/g, 'Admin');
    try { localStorage.setItem('user', JSON.stringify(storedUser)); } catch (_) {}
  }
  const userType = localStorage.getItem('userType');
  const defaultAdminName = instituteName ? `${instituteName} Admin` : 'Admin';
  const rawName = (userName && userName !== 'Admin' && userName !== 'Educo Admin')
    ? userName
    : (storedUser.name && storedUser.name !== 'Admin' && storedUser.name !== 'Educo Admin' ? storedUser.name : defaultAdminName);
  const displayName = (rawName || '').replace(/Adminn/g, 'Admin');
  const displayRole = userType === 'admin' ? 'Administrator' : (storedUser.role || 'Staff');

  // Compute initials for the avatar
  const getInitials = (name) => {
    if (!name) return 'WA';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(displayName);

  // Default admin notifications
  const DEFAULT_ADMIN_NOTIFICATIONS = [
    {
      id: 1,
      type: 'payment',
      title: 'New Payment Recorded',
      desc: 'Shanl Perera paid LKR 4,000.00 for Mathematics',
      time: '12m ago',
      read: false
    },
    {
      id: 2,
      type: 'student',
      title: 'New Student Enrollment',
      desc: 'Sara Cebe enrolled in English (Grade 12)',
      time: '1h ago',
      read: false
    },
    {
      id: 3,
      type: 'exam',
      title: 'Exam Attendance Marked',
      desc: 'Monthly test attendance updated for Science class',
      time: '3h ago',
      read: false
    },
    {
      id: 4,
      type: 'class',
      title: 'Upcoming Class Session',
      desc: 'Chemistry regular class scheduled for 11:00 AM',
      time: '5h ago',
      read: true
    },
    {
      id: 5,
      type: 'system',
      title: 'Monthly Summary Ready',
      desc: 'September income & attendance report generated',
      time: '1d ago',
      read: true
    }
  ];

  const loadAdminNotifications = () => {
    try {
      const saved = localStorage.getItem('admin_notifications');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const readIds = JSON.parse(localStorage.getItem('admin_read_notif_ids') || '[]');
      return DEFAULT_ADMIN_NOTIFICATIONS.map(n => ({
        ...n,
        read: n.read || readIds.includes(n.id)
      }));
    } catch (e) {
      return DEFAULT_ADMIN_NOTIFICATIONS;
    }
  };

  // Notifications state persisted in localStorage
  const [notifications, setNotifications] = useState(loadAdminNotifications);

  const saveAdminNotifications = (newList) => {
    setNotifications(newList);
    try {
      localStorage.setItem('admin_notifications', JSON.stringify(newList));
      const readIds = newList.filter(n => n.read).map(n => n.id);
      localStorage.setItem('admin_read_notif_ids', JSON.stringify(readIds));
    } catch (e) {}
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    saveAdminNotifications(updated);
  };

  const handleNotificationClick = (id) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveAdminNotifications(updated);
  };

  // Keep notifications in sync across tabs or navigation
  useEffect(() => {
    const syncNotifs = () => {
      setNotifications(loadAdminNotifications());
    };
    window.addEventListener('storage', syncNotifs);
    window.addEventListener('focus', syncNotifs);
    return () => {
      window.removeEventListener('storage', syncNotifs);
      window.removeEventListener('focus', syncNotifs);
    };
  }, []);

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

  useEffect(() => {
    const handleProfileUpdated = () => setProfileVersion((v) => v + 1);
    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('profile-updated', handleProfileUpdated);
  }, []);

  const handleToggleSidebar = () => {
    document.dispatchEvent(new Event('toggle-sidebar'));
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('admin');
    localStorage.removeItem('user');
    localStorage.removeItem('userType');
    setIsProfileOpen(false);
    navigate('/admin/login');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      if (q.includes('pay') || q.includes('fee')) {
        navigate('/admin/payment');
      } else if (q.includes('class')) {
        navigate('/admin/class');
      } else if (q.includes('exam') || q.includes('mark')) {
        navigate('/admin/exam');
      } else if (q.includes('employee') || q.includes('teacher') || q.includes('staff')) {
        navigate('/admin/employee');
      } else {
        navigate(`/admin/students?search=${encodeURIComponent(searchQuery.trim())}`);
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
      case 'student':
        return (
          <span className="notif-badge-icon student">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary, #0369A1)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
        );
      case 'exam':
        return (
          <span className="notif-badge-icon exam">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </span>
        );
      case 'class':
        return (
          <span className="notif-badge-icon class">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary, #38bdf8)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
        );
      default:
        return (
          <span className="notif-badge-icon system">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
        );
    }
  };

  return (
    <header className="topbar">
      {/* Mobile Hamburger Button */}
      <button
        type="button"
        className="hamburger-btn"
        onClick={handleToggleSidebar}
        aria-label="Toggle navigation menu"
      >
        <span />
        <span />
        <span />
      </button>

      {/* 1. Left Side: Search Input only shown on Dashboard */}
      {shouldRenderSearch && (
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
              placeholder="Search students, payments, classes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              aria-label="Global admin search"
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

      {/* 2. Right Side, Grouped Together */}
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

        {/* 2A. Notification Bell Icon Button (Rounded Square with Red Badge) */}
        <div className="topbar-action-item" ref={notificationsRef}>
          <button
            type="button"
            className={`topbar-bell-btn ${isNotificationsOpen ? 'active' : ''}`}
            onClick={toggleNotifications}
            aria-expanded={isNotificationsOpen}
            aria-label={`Notifications (${unreadCount} unread)`}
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
            {unreadCount > 0 && (
              <span className="notification-red-badge" aria-label={`${unreadCount} new notifications`}>
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {isNotificationsOpen && (
            <div className="topbar-dropdown notifications-dropdown-panel" role="region" aria-label="Notifications panel">
              <div className="dropdown-panel-header">
                <div className="panel-title-group">
                  <h3 className="panel-title">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="unread-pill">{unreadCount} new</span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="mark-all-btn"
                    onClick={handleMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notifications-list-scrollable">
                {notifications.length === 0 ? (
                  <div className="empty-notif-message">
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`notif-item ${!notif.read ? 'unread' : ''}`}
                      onClick={() => handleNotificationClick(notif.id)}
                    >
                      <div className="notif-icon-col">
                        {getNotificationIcon(notif.type)}
                      </div>
                      <div className="notif-content-col">
                        <div className="notif-title-row">
                          <p className="notif-title">{notif.title}</p>
                          {!notif.read && <span className="notif-blue-dot" aria-hidden="true" />}
                        </div>
                        <p className="notif-desc">{notif.desc}</p>
                        <span className="notif-time">{notif.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="dropdown-panel-footer">
                <button
                  type="button"
                  className="view-all-notifs-btn"
                  onClick={() => setIsNotificationsOpen(false)}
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
            aria-label="Admin account menu"
          >
            {/* Circular Gradient Avatar with Initials, or the real profile picture */}
            {storedUser.profileImage ? (
              <img src={getImageUrl(storedUser.profileImage)} alt="Profile" className="profile-avatar-gradient profile-avatar-img" />
            ) : (
              <div className="profile-avatar-gradient">
                {initials}
              </div>
            )}

            {/* Name & Role */}
            <div className="profile-text-details">
              <span className="profile-user-name">{displayName}</span>
              <span className="profile-user-role">{displayRole}</span>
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
            <div className="topbar-dropdown profile-dropdown-panel" role="menu" aria-label="User profile options">
              <div className="profile-dropdown-top">
                {storedUser.profileImage ? (
                  <img src={getImageUrl(storedUser.profileImage)} alt="Profile" className="profile-avatar-gradient large profile-avatar-img" />
                ) : (
                  <div className="profile-avatar-gradient large">
                    {initials}
                  </div>
                )}
                <div className="dropdown-user-meta">
                  <p className="meta-name">{displayName}</p>
                  <p className="meta-email">{storedUser.email || `admin@${(instituteName || 'institute').toLowerCase().replace(/\s+/g, '')}.lk`}</p>
                  <span className="meta-role-pill">{displayRole}</span>
                </div>
              </div>

              <div className="dropdown-panel-divider" />

              <div className="dropdown-action-list">
                <button
                  type="button"
                  className="dropdown-action-btn"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/admin/profile');
                  }}
                  role="menuitem"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>My Profile</span>
                </button>

                <button
                  type="button"
                  className="dropdown-action-btn"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/admin/profile', { state: { tab: 'institute' } });
                  }}
                  role="menuitem"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span>Settings</span>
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

export default Topbar;