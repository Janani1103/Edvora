import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import API_CONFIG from '../../config/api';
import './SuperAdminLayout.css';

const TITLES = {
  '/super-admin/overview': 'Dashboard Overview',
  '/super-admin/institute': 'Institute Management & Academic Calendar',
  '/super-admin/users': 'User Management (Teachers, Students, Admins)',
  '/super-admin/courses': 'Course & Subject Management',
  '/super-admin/classes': 'Class & Timetable Master Control',
  '/super-admin/approvals': 'Enrollment & Admission Approvals',
  '/super-admin/finance': 'Executive Financial & Profit Control',
  '/super-admin/attendance': 'Student & Teacher Attendance',
  '/super-admin/exams': 'Examination & Results Governance',
  '/super-admin/reports': 'Executive Reports & Analytics Engine',
  '/super-admin/notifications': 'Notifications, SMS & Gateway Dispatch',
  '/super-admin/settings': 'System Settings, Roles & Policies',
  '/super-admin/audit': 'Audit Trail & Security Monitoring',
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
    } catch (_) { }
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
