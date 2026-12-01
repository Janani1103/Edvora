import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Student Portal & Pages
import StudentLayout from './pages/student/StudentLayout';
import StudentCoursesPage from './pages/student/CoursesPage';
import CourseDetailPage from './pages/student/CourseDetailPage';
import MyLearningPage from './pages/student/MyLearningPage';
import StudentClassesPage from './pages/student/ClassesPage';
import ResultsPage from './pages/student/ResultsPage';
import CertificatesPage from './pages/student/CertificatesPage';
import ExamsPage from './pages/student/ExamsPage';
import ExamPapersPage from './pages/student/ExamPapersPage';
import PaymentsPage from './pages/student/PaymentsPage';
import NotificationsPage from './pages/student/NotificationsPage';
import NoticeboardPage from './pages/student/NoticeboardPage';
import StudentChatPage from './pages/student/StudentChatPage';
import StudentProfilePage from './pages/student/ProfilePage';
import StudentIdCardPage from './pages/student/StudentIdCardPage';
// Auth Landing & Registration Pages
import StudentAuthPage from './pages/client/StudentAuthPage';
import StudentRegisterPage from './pages/client/StudentRegisterPage';
import StudentProtectedRoute from './components/StudentProtectedRoute';
import ExamRegistrationPage from './pages/client/ExamRegistrationPage';

// Admin Pages
import LoginPage from './pages/admin/LoginPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import EmployeePage from './pages/admin/EmployeePage';
import AttendancePage from './pages/admin/AttendancePage';
import LeaveRequestsPage from './pages/admin/LeaveRequestsPage';
import StudentsPage from './pages/admin/StudentsPage';
import SalaryPage from './pages/admin/SalaryPage';
import ClassPage from './pages/admin/ClassPage';
import ClassesViewPage from './pages/admin/ClassesViewPage';
import ExpensesPage from './pages/admin/ExpensesPage';
import IncomePage from './pages/admin/IncomePage';
import ExtraIncomePage from './pages/admin/ExtraIncomePage';
import MarksPage from './pages/admin/MarksPage';
import PaymentPage from './pages/admin/PaymentPage';
import ExamPage from './pages/admin/ExamPage';
import ExamPaperPage from './pages/admin/ExamPaperPage';
import StudentActivitiesPage from './pages/admin/StudentActivitiesPage';
import AdminProfilePage from './pages/admin/ProfilePage';
import SocialAnalyticsPage from './pages/admin/SocialAnalyticsPage';
import DataAnalyticsPage from './pages/admin/DataAnalyticsPage';
import NoticePage from './pages/admin/NoticePage';
import AdminChatPage from './pages/admin/AdminChatPage';
import ProtectedRoute from './components/ProtectedRoute';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';

// Super Admin (Institute Owner) Dedicated Portal
import SuperAdminLayout from './components/super-admin/SuperAdminLayout';
import SuperAdminProtectedRoute from './components/super-admin/SuperAdminProtectedRoute';
import SuperAdminLoginPage from './pages/super-admin/SuperAdminLoginPage';
import SuperAdminOverviewPage from './pages/super-admin/SuperAdminOverviewPage';
import SuperAdminInstitutePage from './pages/super-admin/SuperAdminInstitutePage';
import SuperAdminAcademicsPage from './pages/super-admin/SuperAdminAcademicsPage';
import SuperAdminUsersPage from './pages/super-admin/SuperAdminUsersPage';
import SuperAdminCoursesPage from './pages/super-admin/SuperAdminCoursesPage';
import SuperAdminClassesPage from './pages/super-admin/SuperAdminClassesPage';
import SuperAdminAdmissionsPage from './pages/super-admin/SuperAdminAdmissionsPage';
import SuperAdminApprovalsPage from './pages/super-admin/SuperAdminApprovalsPage';
import SuperAdminAttendancePage from './pages/super-admin/SuperAdminAttendancePage';
import SuperAdminExamsPage from './pages/super-admin/SuperAdminExamsPage';
import SuperAdminFinancePage from './pages/super-admin/SuperAdminFinancePage';
import SuperAdminCommunicationPage from './pages/super-admin/SuperAdminCommunicationPage';
import SuperAdminNotificationsPage from './pages/super-admin/SuperAdminNotificationsPage';
import SuperAdminLibraryPage from './pages/super-admin/SuperAdminLibraryPage';
import SuperAdminReportsPage from './pages/super-admin/SuperAdminReportsPage';
import SuperAdminCertificatesPage from './pages/super-admin/SuperAdminCertificatesPage';
import SuperAdminWebsitePage from './pages/super-admin/SuperAdminWebsitePage';
import SuperAdminSettingsPage from './pages/super-admin/SuperAdminSettingsPage';
import SuperAdminSecurityAuditPage from './pages/super-admin/SuperAdminSecurityAuditPage';
import SuperAdminAuditPage from './pages/super-admin/SuperAdminAuditPage';
import SuperAdminAdminsPage from './pages/super-admin/SuperAdminAdminsPage';

import './App.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Portal Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#f8fafc',
          padding: '2rem',
          fontFamily: 'system-ui, sans-serif'
        }}>
          <div style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
            border: '1px solid #e2e8f0',
            textAlign: 'center'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#fee2e2',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>!</div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              Something went wrong loading this page
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '1.5rem' }}>
              {this.state.error?.message || 'An unexpected error occurred while rendering this page.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              style={{
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                padding: '0.65rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const App = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <SettingsProvider>
          <NotificationProvider>
            <Router>
              <div className="app">
                <Routes>
                  {/* Landing & Student Authentication Routes */}
                  <Route path="/" element={<StudentAuthPage initialMode="signin" />} />
                  <Route path="/student/login" element={<StudentAuthPage initialMode="signin" />} />
                  <Route path="/student/register" element={<StudentRegisterPage />} />
                  <Route path="/login" element={<Navigate to="/" replace />} />
                  <Route path="/register" element={<Navigate to="/student/register" replace />} />
                  <Route path="/about" element={<Navigate to="/" replace />} />
                  <Route path="/about-us" element={<Navigate to="/" replace />} />
                  <Route path="/subjects" element={<Navigate to="/" replace />} />
                  <Route path="/teachers" element={<Navigate to="/" replace />} />
                  <Route path="/results" element={<Navigate to="/" replace />} />
                  <Route path="/news" element={<Navigate to="/" replace />} />
                  <Route path="/news-events" element={<Navigate to="/" replace />} />
                  <Route path="/gallery" element={<Navigate to="/" replace />} />
                  <Route path="/contact" element={<Navigate to="/" replace />} />

                  {/* Student Portal Routes */}
                  <Route
                    element={
                      <StudentProtectedRoute>
                        <StudentLayout />
                      </StudentProtectedRoute>
                    }
                  >
                    <Route path="/dashboard" element={<Navigate to="/courses" replace />} />
                    <Route path="/courses" element={<StudentCoursesPage />} />
                    <Route path="/courses/:id" element={<CourseDetailPage />} />
                    <Route path="/my-learning" element={<MyLearningPage />} />
                    <Route path="/classes" element={<StudentClassesPage />} />
                    <Route path="/my-results" element={<ResultsPage />} />
                    <Route path="/student/results" element={<ResultsPage />} />
                    <Route path="/exams" element={<ExamsPage />} />
                    <Route path="/exam-papers" element={<ExamPapersPage />} />
                    <Route path="/certificates" element={<Navigate to="/exams" replace />} />
                    <Route path="/payments" element={<PaymentsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/noticeboard" element={<NoticeboardPage />} />
                    <Route path="/chat" element={<StudentChatPage />} />
                    <Route path="/messages" element={<StudentChatPage />} />
                    <Route path="/teacher-chat" element={<StudentChatPage />} />
                    <Route path="/exam-registration" element={<ExamRegistrationPage />} />
                    <Route path="/id-card" element={<StudentIdCardPage />} />
                    <Route path="/student-id-card" element={<Navigate to="/id-card" replace />} />
                    <Route path="/profile" element={<StudentProfilePage />} />
                  </Route>

                  {/* Admin Authentication (opens Admin tab on same unified page) */}
                  <Route path="/admin/login" element={<StudentAuthPage initialMode="admin" />} />

                  {/* Protected Admin Routes */}
                  <Route path="/admin/Dashboard" element={<Navigate to="/admin/students" replace />} />
                  <Route path="/admin/dashboard" element={<Navigate to="/admin/students" replace />} />
                  <Route
                    path="/admin/data-analytics"
                    element={
                      <ProtectedRoute>
                        <DataAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/data_analytics"
                    element={
                      <ProtectedRoute>
                        <DataAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/analytics"
                    element={
                      <ProtectedRoute>
                        <DataAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/social-analytics"
                    element={
                      <ProtectedRoute>
                        <SocialAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/social_analytics"
                    element={
                      <ProtectedRoute>
                        <SocialAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/subjects"
                    element={
                      <ProtectedRoute>
                        <SubjectsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/class"
                    element={
                      <ProtectedRoute>
                        <ClassPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/classes/view"
                    element={
                      <ProtectedRoute>
                        <ClassesViewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/employee"
                    element={
                      <ProtectedRoute>
                        <EmployeePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance"
                    element={
                      <ProtectedRoute>
                        <AttendancePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/leave-requests"
                    element={
                      <ProtectedRoute>
                        <LeaveRequestsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/students"
                    element={
                      <ProtectedRoute>
                        <StudentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/chat"
                    element={
                      <ProtectedRoute>
                        <AdminChatPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/messages"
                    element={
                      <ProtectedRoute>
                        <AdminChatPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/salary"
                    element={
                      <ProtectedRoute>
                        <SalaryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/expenses"
                    element={
                      <ProtectedRoute>
                        <ExpensesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/income"
                    element={
                      <ProtectedRoute>
                        <IncomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/extra-income"
                    element={
                      <ProtectedRoute>
                        <ExtraIncomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/payment"
                    element={
                      <ProtectedRoute>
                        <PaymentPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/student-activities"
                    element={
                      <ProtectedRoute>
                        <StudentActivitiesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/marks"
                    element={
                      <ProtectedRoute>
                        <MarksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/exam"
                    element={
                      <ProtectedRoute>
                        <ExamPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/exam-papers"
                    element={
                      <ProtectedRoute>
                        <ExamPaperPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/profile"
                    element={
                      <ProtectedRoute>
                        <AdminProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/notices"
                    element={
                      <ProtectedRoute>
                        <NoticePage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Clean Teacher / Staff Admin Portal Index */}
                  <Route path="/admin" element={<Navigate to="/admin/students" replace />} />
                  <Route path="/admin/*" element={<Navigate to="/admin/students" replace />} />

                  {/* ==========================================================================
                      DEDICATED SUPER ADMIN (INSTITUTE OWNER) PORTAL
                      Isolated layout, dedicated Royal Dark Violet executive dashboard
                      ========================================================================== */}
                  <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
                  <Route
                    path="/super-admin"
                    element={
                      <SuperAdminProtectedRoute>
                        <SuperAdminLayout />
                      </SuperAdminProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/super-admin/overview" replace />} />
                    {/* 01. Dashboard */}
                    <Route path="overview" element={<SuperAdminOverviewPage />} />
                    {/* 02. Institute Overview */}
                    <Route path="institute" element={<SuperAdminInstitutePage />} />
                    {/* 03. Academic Management */}
                    <Route path="academic" element={<SuperAdminAcademicsPage />} />
                    {/* 04. User Management */}
                    <Route path="users" element={<SuperAdminUsersPage />} />
                    {/* 05. Course & Learning Management */}
                    <Route path="courses" element={<SuperAdminCoursesPage />} />
                    {/* 06. Class & Batch Management */}
                    <Route path="classes" element={<SuperAdminClassesPage />} />
                    {/* 07. Admissions & Enrollment */}
                    <Route path="admissions" element={<SuperAdminAdmissionsPage />} />
                    <Route path="approvals" element={<SuperAdminApprovalsPage />} />
                    {/* 08. Attendance Management */}
                    <Route path="attendance" element={<SuperAdminAttendancePage />} />
                    {/* 09. Examination & Results */}
                    <Route path="exams" element={<SuperAdminExamsPage />} />
                    {/* 10. Finance & Payments */}
                    <Route path="finance" element={<SuperAdminFinancePage />} />
                    {/* 11. Communication Center */}
                    <Route path="communication" element={<SuperAdminCommunicationPage />} />
                    <Route path="notifications" element={<SuperAdminNotificationsPage />} />
                    {/* 12. Library Management */}
                    <Route path="library" element={<SuperAdminLibraryPage />} />
                    {/* 13. Reports & Analytics */}
                    <Route path="reports" element={<SuperAdminReportsPage />} />
                    {/* 14. Certificates & Achievements */}
                    <Route path="certificates" element={<SuperAdminCertificatesPage />} />
                    {/* 15. Website & Portal Management */}
                    <Route path="website" element={<SuperAdminWebsitePage />} />
                    {/* 16. System Settings */}
                    <Route path="settings" element={<SuperAdminSettingsPage />} />
                    {/* 17. Security & Audit */}
                    <Route path="security" element={<SuperAdminSecurityAuditPage />} />
                    <Route path="audit" element={<SuperAdminAuditPage />} />
                    <Route path="admins" element={<SuperAdminAdminsPage />} />
                  </Route>
                </Routes>
              </div>
            </Router>
          </NotificationProvider>
        </SettingsProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
