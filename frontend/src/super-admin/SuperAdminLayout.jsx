import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import { SUPER_ADMIN_NAV } from './navConfig';
import './superAdminTheme.css';

export default function SuperAdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  // Find active tab title for breadcrumbs
  let currentTitle = 'Dashboard';
  for (const group of SUPER_ADMIN_NAV) {
    const found = group.tabs.find(t => location.pathname === t.path);
    if (found) {
      currentTitle = `${group.title} / ${found.title}`;
      break;
    }
  }

  return (
    <div className="super-admin-theme min-h-screen bg-[#F7F4FC] flex font-sans antialiased text-[#475569]">
      <SuperAdminSidebar collapsed={collapsed} />
      <div
        className={`flex-1 flex flex-col transition-all duration-200 min-h-screen ${
          collapsed ? 'pl-20' : 'pl-[260px]'
        }`}
      >
        <SuperAdminTopbar
          onToggleSidebar={() => setCollapsed(!collapsed)}
          breadcrumb={currentTitle}
        />
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
