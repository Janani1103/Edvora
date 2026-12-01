import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Sidebar.css';
import { useSettings } from '../../context/SettingsContext';
import { getImageUrl } from '../../utils/imageUtils';

// ─── Clean Monochrome Outline Icons (Black & White style) ──────────────────────
const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const EmployeeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const AttendanceIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const LeaveIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

const SalaryIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const StudentsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

const SubjectsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const ClassIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
  </svg>
);

const ActivitiesIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <polyline points="17 11 19 13 23 9" />
  </svg>
);

const MarksIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const ExamIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <path d="M9 16l2 2 4-4" />
  </svg>
);

const ExamPapersIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <polyline points="13 2 13 9 20 9" />
  </svg>
);

const PaymentIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const ExpensesIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const ExtraIncomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

const NoticeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    <line x1="2" y1="8" x2="4" y2="8" />
    <line x1="20" y1="8" x2="22" y2="8" />
  </svg>
);

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const FinanceIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const DataAnalyticsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  </svg>
);

const AnalyticsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nav-icon">
    <path d="M18 20V10" />
    <path d="M12 20V4" />
    <path d="M6 20v-6" />
    <circle cx="12" cy="4" r="1.5" fill="currentColor" />
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="logout-svg">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { instituteName, logoUrl } = useSettings();
  const [profileVersion, setProfileVersion] = useState(0);
  const navRef = useRef(null);

  const navSections = [
    {
      title: "DATA ANALYTICS",
      items: [
        { name: "Data Analytics", icon: DataAnalyticsIcon, path: "/admin/data-analytics" },
        { name: "Social Analytics", icon: AnalyticsIcon, path: "/admin/social-analytics" }
      ]
    },
    {
      title: "HR & STAFF",
      items: [
        { name: "Employee", icon: EmployeeIcon, path: "/admin/employee" },
        { name: "Attendance", icon: AttendanceIcon, path: "/admin/attendance" },
        { name: "Leave Requests", icon: LeaveIcon, path: "/admin/leave-requests" },
        { name: "Salary", icon: SalaryIcon, path: "/admin/salary" }
      ]
    },
    {
      title: "ACADEMIC",
      items: [
        { name: "Students", icon: StudentsIcon, path: "/admin/students" },
        { name: "Subjects", icon: SubjectsIcon, path: "/admin/subjects" },
        { name: "Class", icon: ClassIcon, path: "/admin/class" },
        { name: "Student Activities", icon: ActivitiesIcon, path: "/admin/student-activities" },
        { name: "Marks", icon: MarksIcon, path: "/admin/marks" },
        { name: "Exam", icon: ExamIcon, path: "/admin/exam" },
        { name: "Exam Papers", icon: ExamPapersIcon, path: "/admin/exam-papers" },
        { name: "Noticeboard", icon: NoticeIcon, path: "/admin/notices" },
        { name: "Student Chat", icon: ChatIcon, path: "/admin/chat" }
      ]
    },
    {
      title: "FINANCIAL",
      items: [
        { name: "Payment", icon: PaymentIcon, path: "/admin/payment" },
        { name: "Expenses", icon: ExpensesIcon, path: "/admin/expenses" },
        { name: "Extra Income", icon: ExtraIncomeIcon, path: "/admin/extra-income" },
        { name: "Finance", icon: FinanceIcon, path: "/admin/income" }
      ]
    }
  ];

  // Get user type and permissions
  void profileVersion;
  const userType = localStorage.getItem('userType');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (user.name && user.name.includes('Adminn')) {
    user.name = user.name.replace(/Adminn/g, 'Admin');
    try { localStorage.setItem('user', JSON.stringify(user)); } catch (_) {}
  }
  const userPermissions = user.permissions || {};
  const roleStr = String(user.role || '').toLowerCase();
  const isTeacher = userType === 'employee' || roleStr === 'teacher' || roleStr === 'instructor';

  const teacherSections = [
    {
      title: "CLASSES & TIMETABLE",
      items: [
        { name: "My Classes & Batches", icon: ClassIcon, path: "/admin/class" },
        { name: "Live Classes (Zoom)", icon: ClassIcon, path: "/admin/class?filter=Online" },
        { name: "Class Timetable", icon: AttendanceIcon, path: "/admin/classes/view" },
        { name: "Attendance", icon: AttendanceIcon, path: "/admin/attendance" }
      ]
    },
    {
      title: "SUBJECTS & LESSONS",
      items: [
        { name: "Subjects & Materials", icon: SubjectsIcon, path: "/admin/subjects" }
      ]
    },
    {
      title: "EXAMS & EVALUATION",
      items: [
        { name: "Examinations & MCQs", icon: ExamPapersIcon, path: "/admin/exam-papers" },
        { name: "Assignments & Reviews", icon: ExamPapersIcon, path: "/admin/exam-papers?mode=assignment" },
        { name: "Marking & Grade Entry", icon: MarksIcon, path: "/admin/marks" },
        { name: "Student Results", icon: ExamIcon, path: "/admin/exam" }
      ]
    },
    {
      title: "STUDENTS & ENGAGEMENT",
      items: [
        { name: "My Students", icon: StudentsIcon, path: "/admin/students" },
        { name: "Announcements & Notices", icon: NoticeIcon, path: "/admin/notices" },
        { name: "Student Chat & Messages", icon: ChatIcon, path: "/admin/chat" },
        { name: "Student Activities", icon: ActivitiesIcon, path: "/admin/student-activities" }
      ]
    },
    {
      title: "PERSONAL & HR",
      items: [
        { name: "Leave Requests", icon: LeaveIcon, path: "/admin/leave-requests" },
        { name: "My Salary & Commission", icon: SalaryIcon, path: "/admin/salary" }
      ]
    }
  ];

  // Check if an individual item is allowed based on user permissions
  const isItemAllowed = (item) => {
    if (userType === 'admin') return true;
    if (item.name === 'Attendance' || item.name === 'Leave Requests' || item.name === 'Social Analytics' || item.name === 'Data Analytics' || item.name === 'Noticeboard' || item.name === 'Student Chat') return true;
    if (item.name === 'Student Activities') {
      return userPermissions['Student Activities'] === true || userPermissions['Students'] === true || userPermissions['Payment'] === true;
    }
    return userPermissions[item.name] === true;
  };

  // Filter sections and only keep sections that have visible items
  const filteredSections = navSections
    .map(section => ({
      ...section,
      items: section.items.filter(isItemAllowed)
    }))
    .filter(section => section.items.length > 0);

  const displayedSections = isTeacher ? teacherSections : filteredSections;

  useEffect(() => {
    const toggleHandler = () => setIsMobileOpen((prev) => !prev);
    const closeHandler = () => setIsMobileOpen(false);
    const handleResize = () => {
      if (window.innerWidth > 1024) {
        setIsMobileOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setIsMobileOpen(false);
      }
    };

    document.addEventListener('toggle-sidebar', toggleHandler);
    document.addEventListener('close-sidebar', closeHandler);
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('toggle-sidebar', toggleHandler);
      document.removeEventListener('close-sidebar', closeHandler);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleProfileUpdated = () => setProfileVersion((v) => v + 1);
    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('profile-updated', handleProfileUpdated);
  }, []);

  // Restore sidebar scroll position and keep active item visible on navigation
  useLayoutEffect(() => {
    const restoreScroll = () => {
      if (!navRef.current) return;
      const saved = sessionStorage.getItem('admin_sidebar_scroll_top');
      if (saved !== null) {
        navRef.current.scrollTop = parseInt(saved, 10);
      }
      // Ensure the active nav item is comfortably visible within the scroll container
      const activeEl = navRef.current.querySelector('.nav-item.active');
      if (activeEl) {
        const navRect = navRef.current.getBoundingClientRect();
        const itemRect = activeEl.getBoundingClientRect();
        if (itemRect.top < navRect.top || itemRect.bottom > navRect.bottom) {
          activeEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    };

    restoreScroll();
    const rafId = requestAnimationFrame(restoreScroll);
    return () => cancelAnimationFrame(rafId);
  }, [location.pathname]);

  const handleNavScroll = (e) => {
    try {
      sessionStorage.setItem('admin_sidebar_scroll_top', e.currentTarget.scrollTop.toString());
    } catch (_) {}
  };

  const handleNavClick = (e, item) => {
    e.preventDefault();
    if (navRef.current) {
      try {
        sessionStorage.setItem('admin_sidebar_scroll_top', navRef.current.scrollTop.toString());
      } catch (_) {}
    }
    navigate(item.path);
    setIsMobileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('admin');
    navigate('/admin/login');
    setIsMobileOpen(false);
  };

  return (
    <>
      <aside className={`sidebar ${isMobileOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-circle">
            {logoUrl ? (
              <img src={logoUrl} alt={`${instituteName} Logo`} className="logo-image" />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="logo-fallback-svg">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            )}
          </div>
          <div className="logo-text-group">
            <span className="logo-text">{instituteName || 'Educo'}</span>
            <span className="logo-subtitle">{isTeacher ? 'Teacher Portal' : 'Admin Portal'}</span>
          </div>
        </div>

        <nav className="sidebar-nav" ref={navRef} onScroll={handleNavScroll}>
          {displayedSections.map((section, sIndex) => (
            <div key={sIndex} className="nav-section-group">
              <div className="nav-section-title">{section.title}</div>
              <div className="nav-section-items">
                {section.items.map((item, index) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.toLowerCase() === item.path.toLowerCase();
                  return (
                    <Link
                      key={index}
                      to={item.path}
                      onClick={(e) => handleNavClick(e, item)}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                    >
                      <Icon />
                      <span className="nav-label">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-profile" onClick={() => navigate('/admin/profile')} style={{ cursor: 'pointer' }}>
            {user.profileImage ? (
              <img src={getImageUrl(user.profileImage)} alt="Profile" className="sidebar-profile-avatar sidebar-profile-avatar-img" />
            ) : (
              <div className="sidebar-profile-avatar">
                {user.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
            )}
            <div className="sidebar-profile-info">
              <span className="sidebar-profile-name">{user.name || 'Admin'}</span>
              <span className="sidebar-profile-role">{userType === 'admin' ? 'Administrator' : 'Staff'}</span>
            </div>
          </div>
        </div>
      </aside>
      {isMobileOpen && <div className="sidebar-overlay" onClick={() => setIsMobileOpen(false)} />}
    </>
  );
};

export default Sidebar;