import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import { getImageUrl } from '../../utils/imageUtils';

// ─── Clean Monochrome Outline Icons (Black & White style) ──────────────────────
const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const FolderIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const PlayCircleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <circle cx="12" cy="12" r="9" />
    <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
  </svg>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const BarChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const CheckboxIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <polyline points="9 11 12 14 22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

const DocumentTextIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const CreditCardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const BellIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IdCardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
    <circle cx="7" cy="15" r="1.5" />
    <line x1="12" y1="15" x2="18" y2="15" />
  </svg>
);

const ChatBubbleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const NAV_SECTIONS = [
  {
    title: 'ACADEMIC',
    items: [
      {
        name: 'All Subjects',
        href: '/courses',
        icon: FolderIcon
      },
      {
        name: 'My Learning',
        href: '/my-learning',
        icon: PlayCircleIcon
      },
      {
        name: 'Classes',
        href: '/classes',
        icon: CalendarIcon
      },
      {
        name: 'Results',
        href: '/my-results',
        icon: BarChartIcon
      },
      {
        name: 'Exams',
        href: '/exams',
        icon: CheckboxIcon
      },
      {
        name: 'Exam Papers',
        href: '/exam-papers',
        icon: DocumentTextIcon
      },
      {
        name: 'Noticeboard',
        href: '/noticeboard',
        icon: BellIcon
      },
      {
        name: 'Teacher Chat',
        href: '/chat',
        icon: ChatBubbleIcon
      }
    ]
  },
  {
    title: 'FINANCIAL',
    items: [
      {
        name: 'Payments',
        href: '/payments',
        icon: CreditCardIcon
      }
    ]
  },
  {
    title: 'ACCOUNT',
    items: [
      {
        name: 'Student ID Card',
        href: '/id-card',
        icon: IdCardIcon
      },
      {
        name: 'Profile',
        href: '/profile',
        icon: UserIcon
      }
    ]
  }
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const { unreadNotificationsCount, studentUser } = useStudent();
  const { instituteName, logoUrl } = useSettings();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const handleToggle = () => setIsMobileOpen((prev) => !prev);
    const handleClose = () => setIsMobileOpen(false);
    const handleResize = () => {
      if (window.innerWidth >= 720) {
        setIsMobileOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };

    document.addEventListener('toggle-sidebar', handleToggle);
    document.addEventListener('close-sidebar', handleClose);
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('toggle-sidebar', handleToggle);
      document.removeEventListener('close-sidebar', handleClose);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const handleSignOut = () => {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentUser');
    localStorage.removeItem('student');
    navigate('/student/login');
  };

  const renderNavContent = () => (
    <div className="flex flex-col justify-between h-full">
      <div className="overflow-y-auto pr-1 flex-1">
        {/* Brand Header */}
        <Link to="/courses" className="flex items-center gap-3 mb-5 px-1 group">
          <div className="w-10 h-10 min-w-10 min-h-10 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-700/80 flex items-center justify-center p-1 shadow-sm shrink-0 overflow-hidden text-sky-600">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${instituteName || 'Educo Institute'} Logo`}
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.parentElement) {
                    e.target.parentElement.innerHTML = `
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-6 h-6">
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                        <path d="M6 12v5c3 3 9 3 12 0v-5"/>
                      </svg>
                    `;
                  }
                }}
              />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            )}
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-[15px] tracking-tight text-white block leading-tight truncate">
              {instituteName || 'EDUPRIME'}
            </span>
            <span className="text-[12px] text-[#C4B5FD] block font-medium mt-0.5">
              Student Portal
            </span>
          </div>
        </Link>

        {/* Navigation Sections */}
        <nav className="space-y-4" aria-label="Student portal navigation">
          {NAV_SECTIONS.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {section.title && (
                <div className="px-3 pt-1 pb-1 text-[11px] font-bold tracking-wider uppercase text-[#C4B5FD]">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== '/dashboard' && pathname.startsWith(item.href));

                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      style={isActive ? { backgroundColor: '#6D28D9', color: '#FFFFFF' } : undefined}
                      className={`nav-item student-nav-item group relative flex items-center justify-between px-3 py-2 rounded-lg text-[14px] font-medium tracking-[-0.01em] transition-all duration-150 ${
                        isActive
                          ? 'active bg-[#6D28D9] text-white font-bold shadow-md'
                          : 'text-[#E9D5FF] hover:bg-[#8B5CF6]/20 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon />
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.hasBadge && unreadNotificationsCount > 0 && (
                        <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white bg-[#C0392B] rounded-full shrink-0">
                          {unreadNotificationsCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Student Profile Card + Sign Out */}
      <div className="pt-3 border-t border-[#EDE5F5]/15 mt-auto">
        <Link to="/profile" className="block mb-2 p-1.5 rounded-lg hover:bg-[#8B5CF6]/20 transition-colors">
          <div className="flex items-center gap-3">
            {studentUser?.profileImage ? (
              <img
                src={getImageUrl(studentUser.profileImage)}
                alt={studentUser?.name || 'Profile'}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#EDE5F5]/30"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#6D28D9] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0 border border-[#C4B5FD]/40">
                {studentUser?.name ? studentUser.name.charAt(0) : 'S'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-white truncate leading-tight">
                {studentUser?.name || 'Student'}
              </p>
              <p className="text-[11px] text-[#C4B5FD] truncate leading-tight mt-0.5">
                {studentUser?.studentId || 'ST-2026'}
              </p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* DESKTOP FIXED SIDEBAR (>= 720px) */}
      <aside className="hidden split:flex flex-col justify-between w-[252px] h-screen bg-[#241044] text-white fixed top-0 left-0 z-40 p-3.5 border-r border-[#EDE5F5]/15 select-none">
        {renderNavContent()}
      </aside>

      {/* MOBILE SLIDE-OUT DRAWER (< 720px) */}
      {isMobileOpen && (
        <div
          className="split:hidden fixed inset-0 bg-slate-900/50 z-50 backdrop-blur-xs transition-opacity"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`split:hidden fixed top-0 left-0 bottom-0 w-[260px] max-w-[85vw] bg-[#241044] text-white z-50 p-3.5 shadow-2xl border-r border-[#EDE5F5]/15 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent()}
      </aside>
    </>
  );
}
