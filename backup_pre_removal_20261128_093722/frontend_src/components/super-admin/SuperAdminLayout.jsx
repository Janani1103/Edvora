import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import API_CONFIG from '../../config/api';
import './SuperAdminLayout.css';

const TITLES = {
  '/super-admin/overview': '01. Super Admin Dashboard (Overview & Analytics)',
  '/super-admin/institute': '02. Institute Overview & Branch Governance',
  '/super-admin/academic': '03. Academic Management (Grades, Subjects & Syllabus)',
  '/super-admin/users': '04. User Management (Students, Teachers, Staff & Parents)',
  '/super-admin/courses': '05. Course & Learning Management (LMS)',
  '/super-admin/classes': '06. Class & Batch Management & Master Timetable',
  '/super-admin/admissions': '07. Admissions & Enrollment Central',
  '/super-admin/approvals': '07. Admissions & Enrollment Approvals',
  '/super-admin/attendance': '08. Attendance Management Central',
  '/super-admin/exams': '09. Examination & Results Governance',
  '/super-admin/finance': '10. Executive Finance, Invoicing & Payments',
  '/super-admin/communication': '11. Communication Center (SMS, Email, WhatsApp)',
  '/super-admin/notifications': '11. Communication & Notice Broadcasts',
  '/super-admin/library': '12. Digital Library Management & E-Resources',
  '/super-admin/reports': '13. Comprehensive Reports & Analytics Engine',
  '/super-admin/certificates': '14. Certificates & Student Achievements',
  '/super-admin/website': '15. Website & Portal Management CMS',
  '/super-admin/settings': '16. System Settings, Branding & Integrations',
  '/super-admin/security': '17. Security & Comprehensive Audit Logs',
  '/super-admin/audit': '17. Audit Trail & Security Monitoring',
  '/super-admin/admins': 'Admin & Staff Access Governance'
};

const SuperAdminLayout = () => {
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  const fetchBadge = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (json.success && json.data?.kpis) {
        setPendingCount(json.data.kpis.pendingApprovalsCount || 0);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchBadge();
  }, [location.pathname]);

  const pageTitle = TITLES[location.pathname] || 'Owner Executive Cockpit';

  return (
    <div className="sa-portal-shell">
      <SuperAdminSidebar pendingCount={pendingCount} />
      <div className="sa-main-area">
        <SuperAdminTopbar pageTitle={pageTitle} onRefresh={fetchBadge} />
        <main className="sa-page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
