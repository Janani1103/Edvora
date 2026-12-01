import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  Calendar,
  UserCheck,
  Clock,
  Award,
  DollarSign,
  MessageSquare,
  Library,
  BarChart3,
  FileCheck2,
  Globe,
  Settings,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Search,
  LogOut,
  Sparkles
} from 'lucide-react';

export const SUPER_ADMIN_NAV_GROUPS = [
  {
    id: '02',
    title: '02. Institute Overview',
    path: '/super-admin/institute',
    icon: Building2,
    subTabs: [
      { id: 'profile', title: '2.1 Institute Profile', param: 'profile' },
      { id: 'branches', title: '2.2 Branch Management', param: 'branches' },
      { id: 'academic-years', title: '2.3 Academic Years', param: 'academic-years' },
      { id: 'statistics', title: '2.4 Institute Statistics', param: 'statistics' },
      { id: 'strength', title: '2.5 Overall Institute Strength', param: 'strength' },
      { id: 'organization', title: '2.6 Organizational Structure', param: 'organization' }
    ]
  },
  {
    id: '03',
    title: '03. Academic Management',
    path: '/super-admin/academic',
    icon: GraduationCap,
    subTabs: [
      { id: 'dashboard', title: '3.1 Academic Dashboard', param: 'dashboard' },
      { id: 'grades', title: '3.2 Grades & Levels', param: 'grades' },
      { id: 'subjects', title: '3.3 Subjects', param: 'subjects' },
      { id: 'courses', title: '3.4 Courses & Programs', param: 'courses' },
      { id: 'syllabus', title: '3.5 Syllabus Management', param: 'syllabus' },
      { id: 'calendar', title: '3.6 Academic Calendar', param: 'calendar' },
      { id: 'mediums', title: '3.7 Medium Management', param: 'mediums' }
    ]
  },
  {
    id: '04',
    title: '04. User Management',
    path: '/super-admin/users',
    icon: Users,
    subTabs: [
      { id: 'all-users', title: '4.1 All Users', param: 'all-users' },
      { id: 'students', title: '4.2 Student Management', param: 'students' },
      { id: 'teachers', title: '4.3 Teacher Management', param: 'teachers' },
      { id: 'staff', title: '4.4 Staff Management', param: 'staff' },
      { id: 'parents', title: '4.5 Parent / Guardian', param: 'parents' },
      { id: 'invitations', title: '4.6 User Invitations', param: 'invitations' },
      { id: 'roles', title: '4.7 Roles & Permissions', param: 'roles' },
      { id: 'account-status', title: '4.8 Account Status', param: 'account-status' }
    ]
  },
  {
    id: '05',
    title: '05. Course & Learning',
    path: '/super-admin/courses',
    icon: BookOpen,
    subTabs: [
      { id: 'all-courses', title: '5.1 All Courses', param: 'all-courses' },
      { id: 'categories', title: '5.2 Course Categories', param: 'categories' },
      { id: 'content', title: '5.3 Course Content', param: 'content' },
      { id: 'lessons', title: '5.4 Lessons & Modules', param: 'lessons' },
      { id: 'materials', title: '5.5 Learning Materials', param: 'materials' },
      { id: 'videos', title: '5.6 Video Library', param: 'videos' },
      { id: 'past-papers', title: '5.7 Past Papers Library', param: 'past-papers' },
      { id: 'assignments', title: '5.8 Course Assignments', param: 'assignments' }
    ]
  },
  {
    id: '06',
    title: '06. Class & Batch',
    path: '/super-admin/classes',
    icon: Calendar,
    subTabs: [
      { id: 'all-classes', title: '6.1 All Classes', param: 'all-classes' },
      { id: 'batches', title: '6.2 Batch Management', param: 'batches' },
      { id: 'class-alloc', title: '6.3 Class Allocation', param: 'class-alloc' },
      { id: 'teacher-alloc', title: '6.4 Teacher Allocation', param: 'teacher-alloc' },
      { id: 'capacity', title: '6.5 Class Capacity', param: 'capacity' },
      { id: 'physical', title: '6.6 Physical Classes', param: 'physical' },
      { id: 'online', title: '6.7 Online Classes', param: 'online' },
      { id: 'hybrid', title: '6.8 Hybrid Classes', param: 'hybrid' },
      { id: 'timetables', title: '6.9 Timetable Management', param: 'timetables' }
    ]
  },
  {
    id: '07',
    title: '07. Admissions & Enrollment',
    path: '/super-admin/admissions',
    icon: UserCheck,
    hasBadge: true,
    subTabs: [
      { id: 'applications', title: '7.1 New Applications', param: 'applications' },
      { id: 'requests', title: '7.2 Admission Requests', param: 'requests' },
      { id: 'registration', title: '7.3 Student Registration', param: 'registration' },
      { id: 'enrollment', title: '7.4 Enrollment Management', param: 'enrollment' },
      { id: 'transfers', title: '7.5 Class Transfers', param: 'transfers' },
      { id: 'history', title: '7.6 Enrollment History', param: 'history' }
    ]
  },
  {
    id: '08',
    title: '08. Attendance Management',
    path: '/super-admin/attendance',
    icon: Clock,
    subTabs: [
      { id: 'student', title: '8.1 Student Attendance', param: 'student' },
      { id: 'teacher', title: '8.2 Teacher Attendance', param: 'teacher' },
      { id: 'staff', title: '8.3 Staff Attendance', param: 'staff' },
      { id: 'daily', title: '8.4 Daily Attendance', param: 'daily' },
      { id: 'monthly', title: '8.5 Monthly Attendance', param: 'monthly' },
      { id: 'reports', title: '8.6 Attendance Reports', param: 'reports' },
      { id: 'settings', title: '8.7 Attendance Settings', param: 'settings' }
    ]
  },
  {
    id: '09',
    title: '09. Examination & Results',
    path: '/super-admin/exams',
    icon: Award,
    subTabs: [
      { id: 'dashboard', title: '9.1 Examination Dashboard', param: 'dashboard' },
      { id: 'management', title: '9.2 Exam Management', param: 'management' },
      { id: 'schedules', title: '9.3 Exam Schedules', param: 'schedules' },
      { id: 'questions', title: '9.4 Question Bank', param: 'questions' },
      { id: 'online-exams', title: '9.5 Online Examinations', param: 'online-exams' },
      { id: 'marks', title: '9.6 Marks Management', param: 'marks' },
      { id: 'grading', title: '9.7 Grade Management', param: 'grading' },
      { id: 'results', title: '9.8 Results & Transcripts', param: 'results' },
      { id: 'analysis', title: '9.9 Performance Analysis', param: 'analysis' }
    ]
  },
  {
    id: '10',
    title: '10. Finance & Payments',
    path: '/super-admin/finance',
    icon: DollarSign,
    subTabs: [
      { id: 'dashboard', title: '10.1 Finance Dashboard', param: 'dashboard' },
      { id: 'structures', title: '10.2 Fee Structures', param: 'structures' },
      { id: 'student-fees', title: '10.3 Student Fee Management', param: 'student-fees' },
      { id: 'collection', title: '10.4 Payment Collection', param: 'collection' },
      { id: 'verification', title: '10.5 Payment Verification', param: 'verification' },
      { id: 'outstanding', title: '10.6 Outstanding Payments', param: 'outstanding' },
      { id: 'invoices', title: '10.7 Invoices & Receipts', param: 'invoices' },
      { id: 'expenses', title: '10.8 Expenses', param: 'expenses' },
      { id: 'income', title: '10.9 Income & Revenue', param: 'income' },
      { id: 'reports', title: '10.10 Financial Reports', param: 'reports' },
      { id: 'gateways', title: '10.11 Payment Gateway Settings', param: 'gateways' }
    ]
  },
  {
    id: '11',
    title: '11. Communication Center',
    path: '/super-admin/communication',
    icon: MessageSquare,
    subTabs: [
      { id: 'announcements', title: '11.1 Announcements', param: 'announcements' },
      { id: 'notifications', title: '11.2 Notifications', param: 'notifications' },
      { id: 'sms', title: '11.3 SMS Management', param: 'sms' },
      { id: 'email', title: '11.4 Email Management', param: 'email' },
      { id: 'whatsapp', title: '11.5 WhatsApp Integration', param: 'whatsapp' },
      { id: 'templates', title: '11.6 Message Templates', param: 'templates' },
      { id: 'history', title: '11.7 Communication History', param: 'history' }
    ]
  },
  {
    id: '12',
    title: '12. Library Management',
    path: '/super-admin/library',
    icon: Library,
    subTabs: [
      { id: 'digital-library', title: '12.1 Digital Library', param: 'digital-library' },
      { id: 'ebooks', title: '12.2 E-Books', param: 'ebooks' },
      { id: 'study-materials', title: '12.3 Study Materials', param: 'study-materials' },
      { id: 'past-papers', title: '12.4 Past Papers', param: 'past-papers' },
      { id: 'categories', title: '12.5 Resource Categories', param: 'categories' },
      { id: 'logs', title: '12.6 Downloads & Access Logs', param: 'logs' }
    ]
  },
  {
    id: '13',
    title: '13. Reports & Analytics',
    path: '/super-admin/reports',
    icon: BarChart3,
    subTabs: [
      { id: 'institute', title: '13.1 Institute Performance', param: 'institute' },
      { id: 'student-analytics', title: '13.2 Student Analytics', param: 'student-analytics' },
      { id: 'teacher-analytics', title: '13.3 Teacher Analytics', param: 'teacher-analytics' },
      { id: 'academic-reports', title: '13.4 Academic Reports', param: 'academic-reports' },
      { id: 'attendance-reports', title: '13.5 Attendance Reports', param: 'attendance-reports' },
      { id: 'financial-reports', title: '13.6 Financial Reports', param: 'financial-reports' },
      { id: 'enrollment-reports', title: '13.7 Enrollment Reports', param: 'enrollment-reports' },
      { id: 'custom-reports', title: '13.8 Custom Reports', param: 'custom-reports' },
      { id: 'export', title: '13.9 Export PDF / Excel', param: 'export' }
    ]
  },
  {
    id: '14',
    title: '14. Certificates & Awards',
    path: '/super-admin/certificates',
    icon: FileCheck2,
    subTabs: [
      { id: 'templates', title: '14.1 Certificate Templates', param: 'templates' },
      { id: 'issue', title: '14.2 Issue Certificates', param: 'issue' },
      { id: 'verification', title: '14.3 Certificate Verification', param: 'verification' },
      { id: 'achievements', title: '14.4 Student Achievements', param: 'achievements' }
    ]
  },
  {
    id: '15',
    title: '15. Website & Portal',
    path: '/super-admin/website',
    icon: Globe,
    subTabs: [
      { id: 'website-settings', title: '15.1 Website Settings', param: 'website-settings' },
      { id: 'homepage', title: '15.2 Homepage Management', param: 'homepage' },
      { id: 'publishing', title: '15.3 Course Publishing', param: 'publishing' },
      { id: 'news-events', title: '15.4 News & Events', param: 'news-events' },
      { id: 'gallery', title: '15.5 Gallery Management', param: 'gallery' },
      { id: 'contact', title: '15.6 Contact Information', param: 'contact' },
      { id: 'seo', title: '15.7 SEO Settings', param: 'seo' }
    ]
  },
  {
    id: '16',
    title: '16. System Settings',
    path: '/super-admin/settings',
    icon: Settings,
    subTabs: [
      { id: 'general', title: '16.1 General Settings', param: 'general' },
      { id: 'branding', title: '16.2 Branding & Themes', param: 'branding' },
      { id: 'language', title: '16.3 Language Settings', param: 'language' },
      { id: 'currency', title: '16.4 Currency (LKR)', param: 'currency' },
      { id: 'academic-rules', title: '16.5 Academic Settings', param: 'academic-rules' },
      { id: 'payment-settings', title: '16.6 Payment Settings', param: 'payment-settings' },
      { id: 'integrations', title: '16.7 Integrations', param: 'integrations' },
      { id: 'security-policies', title: '16.8 Security Settings', param: 'security-policies' },
      { id: 'backup', title: '16.9 Backup & Restore', param: 'backup' }
    ]
  },
  {
    id: '17',
    title: '17. Security & Audit',
    path: '/super-admin/security',
    icon: ShieldCheck,
    subTabs: [
      { id: 'activities', title: '17.1 Activity Logs', param: 'activities' },
      { id: 'login-history', title: '17.2 Login History', param: 'login-history' },
      { id: 'audit-trail', title: '17.3 Audit Trail', param: 'audit-trail' },
      { id: 'failed-logins', title: '17.4 Failed Login Attempts', param: 'failed-logins' },
      { id: 'sessions', title: '17.5 Session Management', param: 'sessions' },
      { id: 'monitoring', title: '17.6 Security Monitoring', param: 'monitoring' }
    ]
  }
];

const SuperAdminSidebar = ({ pendingCount = 0 }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTabs, setExpandedTabs] = useState(() => {
    // Expand active path by default
    const matched = SUPER_ADMIN_NAV_GROUPS.find((g) => location.pathname.startsWith(g.path));
    return matched ? { [matched.id]: true } : { '01': true };
  });

  const toggleExpand = (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedTabs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userType');
    navigate('/super-admin/login');
  };

  const filteredGroups = SUPER_ADMIN_NAV_GROUPS.filter((g) => {
    if (!searchQuery.trim()) return true;
    const matchParent = g.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSub = g.subTabs.some((s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchParent || matchSub;
  });

  return (
    <aside className="sa-sidebar" style={{ width: '280px' }}>
      {/* Brand Header */}
      <div className="sa-sidebar-brand" style={{ padding: '1.25rem 1.25rem 1rem' }}>
        <div className="sa-brand-logo">
          <Sparkles size={20} />
        </div>
        <div className="sa-brand-text">
          <h2>EDVORA ERP</h2>
          <span className="sa-brand-tag">Super Admin Portal</span>
        </div>
      </div>

      {/* Quick Search */}
      <div style={{ padding: '0.5rem 1rem 0.75rem', position: 'relative' }}>
        <input
          type="text"
          placeholder="Search 17 tabs & 100+ tools..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(237, 229, 245, 0.15)',
            borderRadius: '8px',
            padding: '0.45rem 0.75rem 0.45rem 2rem',
            color: '#FFFFFF',
            fontSize: '0.78rem',
            outline: 'none',
            boxSizing: 'border-box'
          }}
        />
        <Search
          size={13}
          style={{
            position: 'absolute',
            left: '1.6rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'rgba(237, 229, 245, 0.5)'
          }}
        />
      </div>

      {/* Navigation Sections (17 Groups) */}
      <nav className="sa-sidebar-nav" style={{ gap: '0.4rem', padding: '0.5rem 0.75rem 1.5rem' }}>
        <div style={{ fontSize: '0.66rem', fontWeight: 700, textTransform: 'uppercase', color: '#A78BFA', padding: '0 0.5rem 0.25rem', letterSpacing: '0.08em' }}>
          Institutional Administration ({SUPER_ADMIN_NAV_GROUPS.length} Modules)
        </div>

        {filteredGroups.map((group) => {
          const Icon = group.icon;
          const isActive = location.pathname.startsWith(group.path);
          const isExpanded = expandedTabs[group.id] || (searchQuery.trim().length > 0) || isActive;

          return (
            <div key={group.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <NavLink
                  to={group.path}
                  className={`sa-nav-link ${isActive ? 'active' : ''}`}
                  style={{
                    flex: 1,
                    padding: '0.55rem 0.75rem',
                    fontSize: '0.82rem',
                    borderRadius: '8px'
                  }}
                >
                  <span className="sa-nav-left" style={{ gap: '0.6rem' }}>
                    <Icon size={16} />
                    <span>{group.title}</span>
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {group.hasBadge && pendingCount > 0 && (
                      <span className="sa-badge">{pendingCount}</span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => toggleExpand(group.id, e)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'inherit',
                        cursor: 'pointer',
                        padding: '0.2rem',
                        display: 'flex',
                        alignItems: 'center',
                        opacity: 0.8
                      }}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  </div>
                </NavLink>
              </div>

              {/* Sub Tabs Dropdown */}
              {isExpanded && group.subTabs && group.subTabs.length > 0 && (
                <div style={{
                  paddingLeft: '1.75rem',
                  paddingTop: '0.25rem',
                  paddingBottom: '0.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  borderLeft: '2px solid rgba(139, 92, 246, 0.3)',
                  marginLeft: '1.25rem',
                  marginTop: '0.2rem',
                  marginBottom: '0.35rem'
                }}>
                  {group.subTabs.map((sub) => {
                    const searchParams = new URLSearchParams(location.search);
                    const currentTabParam = searchParams.get('tab');
                    const isSubActive = isActive && (currentTabParam === sub.param || (!currentTabParam && sub.param === group.subTabs[0].param));

                    return (
                      <NavLink
                        key={sub.id}
                        to={`${group.path}?tab=${sub.param}`}
                        style={{
                          fontSize: '0.76rem',
                          color: isSubActive ? '#FFFFFF' : 'rgba(237, 229, 245, 0.75)',
                          textDecoration: 'none',
                          padding: '0.35rem 0.6rem',
                          borderRadius: '6px',
                          fontWeight: isSubActive ? 700 : 500,
                          background: isSubActive ? 'rgba(109, 40, 217, 0.45)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span style={{
                          width: '4px',
                          height: '4px',
                          borderRadius: '50%',
                          background: isSubActive ? '#A78BFA' : 'rgba(237, 229, 245, 0.4)'
                        }} />
                        {sub.title}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="sa-sidebar-footer">
        <div className="sa-user-pill">
          <div className="sa-user-avatar">
            {(user.name || 'Owner')[0].toUpperCase()}
          </div>
          <div className="sa-user-meta">
            <span className="sa-user-name">{user.name || 'Edvora Super Admin'}</span>
            <span className="sa-user-role">Full Institutional Access</span>
          </div>
        </div>
        <button className="sa-logout-btn" onClick={handleLogout} title="Sign Out">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
};

export default SuperAdminSidebar;
