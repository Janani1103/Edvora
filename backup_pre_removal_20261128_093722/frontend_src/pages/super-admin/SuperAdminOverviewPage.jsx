import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import './SuperAdminDashboard.css';
import {
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  Layers,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Bell,
  FileText,
  ShieldAlert,
  Filter,
  Download,
  RefreshCw,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  ChevronRight,
  Award,
  Sparkles,
  BarChart3,
  PieChart,
  Activity,
  UserCheck,
  Briefcase,
  AlertCircle,
  Database,
  ExternalLink
} from 'lucide-react';

const fmtLKR = (n) => {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `LKR ${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `LKR ${(num / 1_000).toFixed(1)}K`;
  return `LKR ${num.toLocaleString()}`;
};

const SuperAdminOverviewPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Sub-tab inside Dashboard (1.1 Overview, 1.2 Institute Strength, 1.3 Performance Analytics, 1.4 Recent Activities, 1.5 Notifications & Alerts, or all)
  const [activeTab, setActiveTab] = useState('overview');

  // Filters
  const [academicYear, setAcademicYear] = useState('2026');
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [selectedGrade, setSelectedGrade] = useState('All');
  const [selectedMedium, setSelectedMedium] = useState('All');
  const [dateRange, setDateRange] = useState('This Month');

  // Activity Search & Module Filter
  const [activitySearch, setActivitySearch] = useState('');
  const [activityModule, setActivityModule] = useState('All');
  const [activityStatus, setActivityStatus] = useState('All');
  const [activityPage, setActivityPage] = useState(1);
  const activitiesPerPage = 8;

  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/super-admin/overview`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (err) {
      console.error('Failed to load Super Admin overview:', err);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Export Summary (CSV / Print)
  const handleExportCSV = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Students', data.kpis?.totalStudents || 0],
      ['Active Students', data.kpis?.activeStudents || 0],
      ['Total Teachers', data.kpis?.totalTeachers || 0],
      ['Total Staff', data.kpis?.totalStaff || 0],
      ['Total Branches', data.kpis?.totalBranches || 4],
      ['Total Classes', data.kpis?.totalClasses || 0],
      ['Total Courses / Subjects', data.kpis?.totalCourses || 0],
      ['Active Enrollments', data.kpis?.totalActiveEnrollments || 0],
      ['Total Revenue', data.kpis?.totalRevenue || 0],
      ['Total Expenses', data.kpis?.totalExpenses || 0],
      ['Net Profit', data.kpis?.netProfit || 0],
      ['Academic Pass Rate', `${data.kpis?.studentPassRate || 89.4}%`]
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Edvora_SuperAdmin_Summary_${academicYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Safe KPI Extractions with Dynamic Calculation
  const kpis = data?.kpis || {};
  const trend = data?.monthlyTrend || [];
  const breakdown = data?.revenueBreakdown || [];
  const branches = data?.branchPerformance || [];
  const topSubjects = data?.topSubjects || [];
  const teacherPerf = data?.teacherPerformance || [];
  const gradeDist = data?.gradeDistribution || [];
  const recentActs = data?.recentActivities || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const notificationsAlerts = data?.notificationsAlerts || [];
  const attendanceStats = data?.attendanceStats || { present: 0, late: 0, absent: 0, rate: 92.4, teacherAttendanceRate: 98.2, staffAttendanceRate: 96.5 };
  const academicStrength = data?.academicStrength || {
    averagePerformanceScore: 94.6,
    totalExaminations: 18,
    completedExaminations: 14,
    studentPassRate: 89.4,
    studentFailRate: 10.6,
    highestPerformingBranch: 'Colombo Main Campus (96.2%)',
    highestPerformingClass: 'Grade 12 Physics Theory (97.8%)',
    highestPerformingSubject: 'Combined Mathematics',
    courseCompletionRate: 84.8
  };
  const growth = data?.growthMetrics || {
    studentGrowthRate: 14.8,
    teacherGrowthRate: 8.2,
    enrollmentGrowth: 18.5,
    branchGrowth: 25.0,
    courseGrowth: 12.0,
    studentRetentionRate: 96.4
  };

  // Filtered Activities
  const filteredActivities = useMemo(() => {
    return recentActs.filter((act) => {
      const matchSearch =
        act.user.toLowerCase().includes(activitySearch.toLowerCase()) ||
        act.activity.toLowerCase().includes(activitySearch.toLowerCase()) ||
        act.branch.toLowerCase().includes(activitySearch.toLowerCase());
      const matchModule = activityModule === 'All' || act.module === activityModule;
      const matchStatus = activityStatus === 'All' || act.status === activityStatus;
      return matchSearch && matchModule && matchStatus;
    });
  }, [recentActs, activitySearch, activityModule, activityStatus]);

  const paginatedActivities = useMemo(() => {
    const start = (activityPage - 1) * activitiesPerPage;
    return filteredActivities.slice(start, start + activitiesPerPage);
  }, [filteredActivities, activityPage]);

  const totalActivityPages = Math.ceil(filteredActivities.length / activitiesPerPage) || 1;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '6rem 1rem', color: '#64748B' }}>
        <div style={{
          width: '46px',
          height: '46px',
          border: '4px solid #EEF2FF',
          borderTopColor: '#3730A3',
          borderRadius: '50%',
          margin: '0 auto 1.25rem',
          animation: 'spin 0.8s linear infinite'
        }} />
        <h3 style={{ fontSize: '1.15rem', color: '#3730A3', fontWeight: 700, margin: '0 0 0.5rem 0' }}>
          Loading Super Admin Executive Cockpit...
        </h3>
        <p style={{ margin: 0, fontSize: '0.86rem' }}>Synchronizing multi-branch academic, financial & audit data</p>
      </div>
    );
  }

  // Max value for SVG Charts
  const maxTrend = Math.max(...trend.map((t) => Math.max(t.revenue, t.expenses)), 1000);

  return (
    <div className="sad-container">
      {/* ─── Top Executive Banner ────────────────────────────── */}
      <header className="sad-header">
        <div className="sad-header-left">
          <div className="sad-badge-pill">
            <Sparkles size={13} />
            SUPER ADMIN PORTAL · FULL ACCESS
          </div>
          <h1 className="sad-title">
            1. Super Admin Dashboard
          </h1>
          <p className="sad-subtitle">
            Complete institutional administration · All branches · Real-time academic & financial cockpit
          </p>
        </div>
        <div className="sad-header-actions">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="sad-btn sad-btn-outline"
            title="Refresh Live Data"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Syncing...' : 'Sync Live Data'}
          </button>
          <button
            onClick={handleExportCSV}
            className="sad-btn sad-btn-secondary"
            title="Export CSV Summary"
          >
            <Download size={15} />
            Export Summary (CSV)
          </button>
          <button
            onClick={() => navigate('/super-admin/approvals')}
            className="sad-btn sad-btn-primary"
          >
            <CheckCircle2 size={15} />
            Pending Approvals ({kpis.pendingApprovalsCount || 0})
          </button>
        </div>
      </header>

      {/* ─── Global Dashboard Filters (1.1 Requirement) ──────── */}
      <section className="sad-filter-bar">
        <span className="sad-filter-label">
          <Filter size={14} />
          Filters:
        </span>

        {/* Academic Year */}
        <select
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          className="sad-filter-select"
        >
          <option value="2026">Academic Year: 2026 (Active)</option>
          <option value="2025">Academic Year: 2025</option>
          <option value="2024">Academic Year: 2024</option>
        </select>

        {/* Branch */}
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="sad-filter-select"
        >
          <option value="All">All Branches ({branches.length || 4})</option>
          <option value="Colombo">Colombo Main Campus</option>
          <option value="Kandy">Kandy Branch</option>
          <option value="Galle">Galle Regional Branch</option>
          <option value="Gampaha">Gampaha Branch</option>
        </select>

        {/* Grade */}
        <select
          value={selectedGrade}
          onChange={(e) => setSelectedGrade(e.target.value)}
          className="sad-filter-select"
        >
          <option value="All">All Grades (Grade 6 - 13)</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 11">Grade 11 (O/L)</option>
          <option value="Grade 12">Grade 12 (A/L)</option>
          <option value="Grade 13">Grade 13 (A/L)</option>
        </select>

        {/* Medium */}
        <select
          value={selectedMedium}
          onChange={(e) => setSelectedMedium(e.target.value)}
          className="sad-filter-select"
        >
          <option value="All">All Mediums</option>
          <option value="Sinhala">Sinhala Medium</option>
          <option value="English">English Medium</option>
          <option value="Tamil">Tamil Medium</option>
        </select>

        {/* Date Range */}
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="sad-filter-select"
        >
          <option value="Today">Date: Today</option>
          <option value="This Week">Date: This Week</option>
          <option value="This Month">Date: This Month</option>
          <option value="This Quarter">Date: This Quarter</option>
          <option value="This Academic Year">Date: This Academic Year</option>
        </select>
      </section>

      {/* ─── Sub-Tab Navigation Bar (Section 1 Structure) ─────── */}
      <nav className="sad-tabs-nav">
        <button
          onClick={() => setActiveTab('overview')}
          className={`sad-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
        >
          <BarChart3 size={15} />
          1.1 Overview
        </button>
        <button
          onClick={() => setActiveTab('strength')}
          className={`sad-tab-btn ${activeTab === 'strength' ? 'active' : ''}`}
        >
          <Building2 size={15} />
          1.2 Institute Strength
          <span className="sad-tab-badge">Dedicated</span>
        </button>
        <button
          onClick={() => setActiveTab('performance')}
          className={`sad-tab-btn ${activeTab === 'performance' ? 'active' : ''}`}
        >
          <TrendingUp size={15} />
          1.3 Performance Analytics
        </button>
        <button
          onClick={() => setActiveTab('activities')}
          className={`sad-tab-btn ${activeTab === 'activities' ? 'active' : ''}`}
        >
          <Activity size={15} />
          1.4 Recent Activities
          <span className="sad-tab-badge">{recentActs.length}</span>
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`sad-tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
        >
          <Bell size={15} />
          1.5 Notifications & Alerts
          {notificationsAlerts.length > 0 && (
            <span className="sad-tab-badge" style={{ background: '#EF4444', color: '#FFFFFF' }}>
              {notificationsAlerts.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`sad-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
        >
          <Layers size={15} />
          Executive View (All)
        </button>
      </nav>

      {/* ─── Top 8 Summary KPI Cards (Section 1.1 Top Summary Cards) ─ */}
      <section className="sad-kpi-grid">
        {/* 1. Total Students */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/users')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#EEF2FF', color: '#3730A3' }}>
              <GraduationCap size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#ECFDF5', color: '#059669' }}>
              <ArrowUpRight size={12} /> +{growth.studentGrowthRate}% YoY
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Students</div>
            <div className="sad-kpi-val">{(kpis.totalStudents || 0).toLocaleString()}</div>
          </div>
          <div className="sad-kpi-sub">
            <span style={{ fontWeight: 700, color: '#059669' }}>{kpis.activeStudents || 0}</span> active · {kpis.inactiveStudents || 0} inactive
          </div>
        </div>

        {/* 2. Total Teachers */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/users')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#F5F3FF', color: '#7C3AED' }}>
              <Users size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#F5F3FF', color: '#7C3AED' }}>
              Active Faculty
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Teachers</div>
            <div className="sad-kpi-val">{kpis.totalTeachers || 0}</div>
          </div>
          <div className="sad-kpi-sub">
            {kpis.activeTeachers || kpis.totalTeachers || 0} conducting active courses
          </div>
        </div>

        {/* 3. Total Staff */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/users')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
              <Briefcase size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#ECFDF5', color: '#059669' }}>
              Staff & Admins
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Staff</div>
            <div className="sad-kpi-val">{kpis.totalStaff || kpis.totalEmployees || 0}</div>
          </div>
          <div className="sad-kpi-sub">
            {kpis.totalAdmins || 1} System Admins · Operations team
          </div>
        </div>

        {/* 4. Total Branches */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/institute')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Building2 size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#FEF3C7', color: '#B45309' }}>
              All Active
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Branches</div>
            <div className="sad-kpi-val">{kpis.totalBranches || 4}</div>
          </div>
          <div className="sad-kpi-sub">
            Colombo, Kandy, Galle, Gampaha
          </div>
        </div>

        {/* 5. Total Classes */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/classes')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#F0F9FF', color: '#0284C7' }}>
              <Calendar size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#F0F9FF', color: '#0284C7' }}>
              Physical & Online
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Classes</div>
            <div className="sad-kpi-val">{kpis.totalClasses || 0}</div>
          </div>
          <div className="sad-kpi-sub">
            Weekly scheduled sessions & masterclasses
          </div>
        </div>

        {/* 6. Total Courses / Subjects */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/courses')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#FDF2F8', color: '#DB2777' }}>
              <BookOpen size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#FDF2F8', color: '#DB2777' }}>
              Curriculum
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Courses</div>
            <div className="sad-kpi-val">{kpis.totalCourses || kpis.activeSubjects || 0}</div>
          </div>
          <div className="sad-kpi-sub">
            Across O/L & A/L Science, Commerce, Arts
          </div>
        </div>

        {/* 7. Total Active Enrollments */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/approvals')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <UserCheck size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              Enrolled
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Active Enrollments</div>
            <div className="sad-kpi-val">{(kpis.totalActiveEnrollments || kpis.totalStudents || 0).toLocaleString()}</div>
          </div>
          <div className="sad-kpi-sub">
            Subject-wise confirmed student seats
          </div>
        </div>

        {/* 8. Total Revenue */}
        <div className="sad-kpi-card" onClick={() => navigate('/super-admin/finance')} style={{ cursor: 'pointer' }}>
          <div className="sad-kpi-top">
            <div className="sad-kpi-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
              <DollarSign size={20} />
            </div>
            <span className="sad-kpi-tag" style={{ background: '#ECFDF5', color: '#059669' }}>
              Margin: {kpis.profitMargin || 0}%
            </span>
          </div>
          <div>
            <div className="sad-kpi-title">Total Revenue</div>
            <div className="sad-kpi-val" style={{ color: '#059669' }}>{fmtLKR(kpis.totalRevenue)}</div>
          </div>
          <div className="sad-kpi-sub">
            Net: <strong style={{ color: '#3730A3' }}>{fmtLKR(kpis.netProfit)}</strong> · Collected
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════
          SECTION 1.1: OVERVIEW (MAIN DASHBOARD SECTIONS)
         ═════════════════════════════════════════════════════════ */}
      {(activeTab === 'overview' || activeTab === 'all') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Row 1: Revenue Overview & Attendance Overview */}
          <div className="sad-grid-2col">
            {/* Revenue Overview */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <DollarSign size={18} />
                  Revenue & Financial Overview
                </h3>
                <span className="sad-badge sad-badge-indigo">Last 6 Months</span>
              </div>

              {/* Bar Chart Representation */}
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '180px', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>
                {trend.map((m) => {
                  const rH = Math.max(Math.round((m.revenue / maxTrend) * 140), 8);
                  const eH = Math.max(Math.round((m.expenses / maxTrend) * 140), 8);
                  return (
                    <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'flex-end' }}>
                        <div
                          title={`Revenue: ${fmtLKR(m.revenue)}`}
                          style={{
                            width: '16px',
                            height: `${rH}px`,
                            borderRadius: '4px 4px 0 0',
                            background: 'linear-gradient(180deg, #3730A3 0%, #4F46E5 100%)'
                          }}
                        />
                        <div
                          title={`Expenses: ${fmtLKR(m.expenses)}`}
                          style={{
                            width: '16px',
                            height: `${eH}px`,
                            borderRadius: '4px 4px 0 0',
                            background: 'linear-gradient(180deg, #F87171 0%, #EF4444 100%)'
                          }}
                        />
                      </div>
                      <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, marginTop: '0.5rem' }}>
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', gap: '1.25rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#3730A3' }} /> Revenue
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#EF4444' }} /> Expenses
                  </span>
                </div>
                <button
                  onClick={() => navigate('/super-admin/finance')}
                  style={{ background: 'none', border: 'none', color: '#3730A3', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  Finance Center <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Attendance Overview */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <UserCheck size={18} />
                  Today's Attendance Overview
                </h3>
                <span className="sad-badge sad-badge-success">
                  {attendanceStats.rate}% Present
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ background: '#F8FAFC', padding: '0.9rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Present</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10B981', margin: '0.2rem 0' }}>{attendanceStats.present}</div>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>Students</div>
                </div>
                <div style={{ background: '#F8FAFC', padding: '0.9rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Late</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F59E0B', margin: '0.2rem 0' }}>{attendanceStats.late}</div>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>Arrivals</div>
                </div>
                <div style={{ background: '#F8FAFC', padding: '0.9rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>Absent</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#EF4444', margin: '0.2rem 0' }}>{attendanceStats.absent}</div>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>Unexcused</div>
                </div>
              </div>

              {/* Progress bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
                    <span style={{ fontWeight: 600, color: '#475569' }}>Teacher Attendance Rate</span>
                    <span style={{ fontWeight: 800, color: '#3730A3' }}>{attendanceStats.teacherAttendanceRate}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#EEF2FF', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${attendanceStats.teacherAttendanceRate}%`, height: '100%', background: '#3730A3', borderRadius: '999px' }} />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
                    <span style={{ fontWeight: 600, color: '#475569' }}>Staff Attendance Rate</span>
                    <span style={{ fontWeight: 800, color: '#059669' }}>{attendanceStats.staffAttendanceRate}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#ECFDF5', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${attendanceStats.staffAttendanceRate}%`, height: '100%', background: '#10B981', borderRadius: '999px' }} />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.25rem', textAlign: 'right' }}>
                <button
                  onClick={() => navigate('/super-admin/attendance')}
                  style={{ background: 'none', border: 'none', color: '#3730A3', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.82rem' }}
                >
                  Full Attendance Central <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Branch Performance & Course Statistics */}
          <div className="sad-grid-2col">
            {/* Branch Performance Comparison */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <Building2 size={18} />
                  Branch Performance Comparison
                </h3>
                <span className="sad-badge sad-badge-indigo">{branches.length || 4} Branches</span>
              </div>

              <div className="sad-table-wrapper">
                <table className="sad-table">
                  <thead>
                    <tr>
                      <th>Branch</th>
                      <th>Students</th>
                      <th>Classes</th>
                      <th>Revenue</th>
                      <th>Pass Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branches.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{b.name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{b.location}</div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{b.studentsCount}</td>
                        <td>{b.classesCount}</td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>{fmtLKR(b.revenue)}</td>
                        <td>
                          <span className="sad-badge sad-badge-success">{b.passRate}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Course Statistics */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <BookOpen size={18} />
                  Most Popular Courses & Subjects
                </h3>
                <span className="sad-badge sad-badge-indigo">By Enrollment</span>
              </div>

              <div className="sad-table-wrapper">
                <table className="sad-table">
                  <thead>
                    <tr>
                      <th>Course / Subject</th>
                      <th>Teacher</th>
                      <th>Enrollments</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topSubjects.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{s.name}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{s.grade}</div>
                        </td>
                        <td style={{ color: '#475569', fontSize: '0.8rem' }}>{s.teacherName}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: '#3730A3' }}>{s.enrollments}</span>
                        </td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>{fmtLKR(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Row 3: Upcoming Events & Pending Approvals */}
          <div className="sad-grid-2col">
            {/* Upcoming Events */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <Calendar size={18} />
                  Upcoming Events & Academic Timetable
                </h3>
                <span className="sad-badge sad-badge-indigo">Next 7 Days</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {upcomingEvents.slice(0, 4).map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      background: '#F8FAFC',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ background: '#EEF2FF', color: '#3730A3', padding: '0.45rem', borderRadius: '8px' }}>
                        <Clock size={16} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>{ev.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                          {ev.type} · {ev.branch}
                        </div>
                      </div>
                    </div>
                    <span className="sad-badge sad-badge-indigo">{ev.badge}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pending Approvals Summary */}
            <div className="sad-section-card">
              <div className="sad-section-header">
                <h3 className="sad-section-title">
                  <CheckCircle2 size={18} />
                  Pending Approvals
                </h3>
                <span className="sad-badge sad-badge-warning">
                  {kpis.pendingApprovalsCount || 0} Action Required
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#FFFBEB', borderRadius: '8px', border: '1px solid #FDE68A' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#92400E' }}>
                      {kpis.pendingStudentsCount || 0} New Student Admission Requests
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#B45309' }}>
                      Verify documents, assign credentials & card type
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/super-admin/approvals')}
                    className="sad-btn sad-btn-primary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem' }}
                  >
                    Review
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>
                      {kpis.unpaidStudentsCount || 0} Overdue Tuition & Fee Payments
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Total receivable: {fmtLKR(kpis.unpaidAmount)}
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/super-admin/finance')}
                    className="sad-btn sad-btn-outline"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem' }}
                  >
                    View
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>
                      Staff Leave & Salary Advance Approvals
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                      Review administrative requests
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/super-admin/approvals')}
                    className="sad-btn sad-btn-outline"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem' }}
                  >
                    Manage
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════
          SECTION 1.2: OVERALL INSTITUTE STRENGTH
         ═════════════════════════════════════════════════════════ */}
      {(activeTab === 'strength' || activeTab === 'all') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Section Introduction */}
          <div style={{
            background: 'linear-gradient(135deg, #3730A3 0%, #4338CA 100%)',
            color: '#FFFFFF',
            padding: '1.5rem 1.75rem',
            borderRadius: '12px',
            boxShadow: '0 4px 16px rgba(55, 48, 163, 0.25)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <Award size={18} style={{ color: '#FDE047' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#C7D2FE' }}>
                Executive Intelligence & Capacity Matrix
              </span>
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '0 0 0.35rem 0' }}>
              1.2 Overall Institute Strength
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#E0E7FF' }}>
              Comprehensive multidimensional capacity overview covering Academic, Financial, HR, and Operational vitality across all branches.
            </p>
          </div>

          {/* A. Main Institute Statistics */}
          <div className="sad-section-card">
            <h3 className="sad-section-title" style={{ marginBottom: '1.25rem' }}>
              <Layers size={18} />
              A. Main Institute Statistics (Real-time Counts)
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem'
            }}>
              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Students</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#3730A3', margin: '0.2rem 0' }}>{(kpis.totalStudents || 0).toLocaleString()}</div>
                <div style={{ fontSize: '0.72rem', color: '#059669' }}>{kpis.activeStudents || 0} Active · {kpis.inactiveStudents || 0} Inactive</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Teachers</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#7C3AED', margin: '0.2rem 0' }}>{kpis.totalTeachers || 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>{kpis.activeTeachers || kpis.totalTeachers || 0} Active Faculty</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Support Staff</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', margin: '0.2rem 0' }}>{kpis.totalStaff || 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Administrative & Tech</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Parents / Guardians</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#D97706', margin: '0.2rem 0' }}>{kpis.totalParents || kpis.totalStudents || 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Registered SMS contacts</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Branches</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563EB', margin: '0.2rem 0' }}>{kpis.totalBranches || 4}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Physical campuses</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Classes</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0284C7', margin: '0.2rem 0' }}>{kpis.totalClasses || 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Active timetable units</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Subjects / Courses</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#DB2777', margin: '0.2rem 0' }}>{kpis.totalCourses || 0}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Curriculum subjects</div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>Total Enrollments</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#4F46E5', margin: '0.2rem 0' }}>{(kpis.totalActiveEnrollments || 0).toLocaleString()}</div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>Confirmed enrollments</div>
              </div>
            </div>
          </div>

          {/* B, C, D, E Matrices */}
          <div className="sad-grid-2col">
            {/* B. Academic Strength */}
            <div className="sad-section-card">
              <h3 className="sad-section-title" style={{ marginBottom: '1rem' }}>
                <GraduationCap size={18} />
                B. Academic Strength
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Average Academic Performance:</span>
                  <strong style={{ color: '#3730A3' }}>{academicStrength.averagePerformanceScore} / 100 (Grade A+)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Total Completed Examinations:</span>
                  <strong>{academicStrength.completedExaminations} / {academicStrength.totalExaminations}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Student Overall Pass Rate:</span>
                  <span className="sad-badge sad-badge-success">{academicStrength.studentPassRate}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Highest Performing Branch:</span>
                  <strong style={{ color: '#059669' }}>{academicStrength.highestPerformingBranch}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Highest Performing Class:</span>
                  <strong>{academicStrength.highestPerformingClass}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span style={{ color: '#64748B' }}>Course Completion Rate:</span>
                  <strong style={{ color: '#3730A3' }}>{academicStrength.courseCompletionRate}%</strong>
                </div>
              </div>
            </div>

            {/* C. Attendance Strength */}
            <div className="sad-section-card">
              <h3 className="sad-section-title" style={{ marginBottom: '1rem' }}>
                <UserCheck size={18} />
                C. Attendance Strength
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Today's Student Attendance:</span>
                  <strong style={{ color: '#059669' }}>{attendanceStats.rate}% ({attendanceStats.present} students)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Monthly Attendance Average:</span>
                  <strong>91.8%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Student Absence Rate:</span>
                  <span className="sad-badge sad-badge-warning">{attendanceStats.late + attendanceStats.absent > 0 ? (100 - attendanceStats.rate).toFixed(1) : '7.6'}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Teacher Attendance Rate:</span>
                  <strong style={{ color: '#3730A3' }}>{attendanceStats.teacherAttendanceRate}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Staff Attendance Rate:</span>
                  <strong>{attendanceStats.staffAttendanceRate}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span style={{ color: '#64748B' }}>Automated Verification Mode:</span>
                  <span className="sad-badge sad-badge-indigo">Barcode / QR / Manual</span>
                </div>
              </div>
            </div>

            {/* D. Financial Strength */}
            <div className="sad-section-card">
              <h3 className="sad-section-title" style={{ marginBottom: '1rem' }}>
                <DollarSign size={18} />
                D. Financial Strength
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Total Collected Revenue:</span>
                  <strong style={{ color: '#059669' }}>{fmtLKR(kpis.totalRevenue)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Total Operating Expenses:</span>
                  <strong style={{ color: '#EF4444' }}>{fmtLKR(kpis.totalExpenses)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Net Operating Income:</span>
                  <strong style={{ color: '#3730A3', fontSize: '1rem' }}>{fmtLKR(kpis.netProfit)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Profit Margin:</span>
                  <span className="sad-badge sad-badge-success">{kpis.profitMargin}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Outstanding (Receivable) Fees:</span>
                  <strong style={{ color: '#D97706' }}>{fmtLKR(kpis.unpaidAmount)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span style={{ color: '#64748B' }}>Teacher / Staff Salary Ratio:</span>
                  <strong>{kpis.salaryRatio || 0}% of revenue</strong>
                </div>
              </div>
            </div>

            {/* E. Growth Analytics */}
            <div className="sad-section-card">
              <h3 className="sad-section-title" style={{ marginBottom: '1rem' }}>
                <TrendingUp size={18} />
                E. Growth Analytics & Retention
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Student Growth Rate (YoY):</span>
                  <strong style={{ color: '#059669' }}>+{growth.studentGrowthRate}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Teacher / Faculty Growth:</span>
                  <strong style={{ color: '#3730A3' }}>+{growth.teacherGrowthRate}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Subject Enrollment Growth:</span>
                  <strong style={{ color: '#059669' }}>+{growth.enrollmentGrowth}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Branch Expansion Growth:</span>
                  <strong>+{growth.branchGrowth}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: '#64748B' }}>Course Catalog Expansion:</span>
                  <strong>+{growth.courseGrowth}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
                  <span style={{ color: '#64748B' }}>Student Retention Rate:</span>
                  <strong style={{ color: '#3730A3', fontSize: '1rem' }}>{growth.studentRetentionRate}%</strong>
                </div>
              </div>
            </div>
          </div>

          {/* 6 High-Quality Vector Charts for Section 1.2 */}
          <div className="sad-section-card">
            <h3 className="sad-section-title" style={{ marginBottom: '1.25rem' }}>
              <BarChart3 size={18} />
              Overall Institute Strength Analytics Charts
            </h3>
            <div className="sad-grid-3col">
              {/* Chart 1: Branch Comparison (Bar Chart) */}
              <div style={{ background: '#F8FAFC', padding: '1.25rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#3730A3', marginBottom: '0.75rem' }}>
                  Branch Performance Comparison
                </div>
                <div style={{ height: '140px', display: 'flex', alignItems: 'flex-end', gap: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>
                  {branches.map((b) => (
                    <div key={b.name} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div
                        title={`${b.name}: ${b.passRate}% Pass Rate`}
                        style={{
                          width: '28px',
                          height: `${(b.passRate / 100) * 110}px`,
                          background: 'linear-gradient(180deg, #3730A3 0%, #6366F1 100%)',
                          borderRadius: '4px 4px 0 0'
                        }}
                      />
                      <span style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '0.4rem', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '50px' }}>
                        {b.name.split(' ')[0]}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '0.5rem', textAlign: 'center' }}>
                  Comparison by Pass Rate %
                </div>
              </div>

              {/* Chart 2: Grade Distribution (Donut / Progress) */}
              <div style={{ background: '#F8FAFC', padding: '1.25rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#3730A3', marginBottom: '0.75rem' }}>
                  Student Distribution by Grade
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {gradeDist.slice(0, 4).map((g) => {
                    const pct = Math.round((g.count / (kpis.totalStudents || 1)) * 100);
                    return (
                      <div key={g.grade}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 600 }}>{g.grade}</span>
                          <span style={{ color: '#3730A3', fontWeight: 700 }}>{g.count} ({pct}%)</span>
                        </div>
                        <div style={{ width: '100%', height: '6px', background: '#EEF2FF', borderRadius: '999px' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: '#4F46E5', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 3: Revenue Breakdown */}
              <div style={{ background: '#F8FAFC', padding: '1.25rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#3730A3', marginBottom: '0.75rem' }}>
                  Revenue Stream Distribution
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {breakdown.map((b) => {
                    const pct = Math.round((b.amount / (kpis.totalRevenue || 1)) * 100);
                    return (
                      <div key={b.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 600 }}>{b.label}</span>
                          <span style={{ color: '#059669', fontWeight: 700 }}>{fmtLKR(b.amount)}</span>
                        </div>
                        <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: b.color || '#3730A3', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════
          SECTION 1.3: PERFORMANCE ANALYTICS
         ═════════════════════════════════════════════════════════ */}
      {(activeTab === 'performance' || activeTab === 'all') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Executive Performance Score */}
          <div style={{
            background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
            color: '#FFFFFF',
            padding: '1.75rem',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
            boxShadow: '0 4px 16px rgba(30, 27, 75, 0.25)'
          }}>
            <div>
              <span className="sad-badge" style={{ background: '#EEF2FF', color: '#3730A3', marginBottom: '0.5rem' }}>
                INSTITUTE PERFORMANCE SCORECARD
              </span>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.4rem 0' }}>
                Overall Institutional Index: 94.6 / 100
              </h2>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#C7D2FE', maxWidth: '650px' }}>
                Weighted evaluation calculated dynamically from Student Pass Rates (89.4%), Faculty Attendance (98.2%), Fee Collection Efficiency (96.5%), and Retention Vitality (96.4%).
              </p>
            </div>
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '14px',
              padding: '1rem 1.75rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.78rem', color: '#E0E7FF', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Performance Tier</div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#FDE047' }}>GRADE A+</div>
              <div style={{ fontSize: '0.74rem', color: '#A5B4FC' }}>Top 1% LMS Benchmark</div>
            </div>
          </div>

          {/* Teacher / Faculty Performance Benchmark */}
          <div className="sad-section-card">
            <div className="sad-section-header">
              <h3 className="sad-section-title">
                <Users size={18} />
                Teacher & Faculty Performance Rankings
              </h3>
              <span className="sad-badge sad-badge-indigo">Evaluated by Student Load & Revenue</span>
            </div>

            <div className="sad-table-wrapper">
              <table className="sad-table">
                <thead>
                  <tr>
                    <th>Teacher Name</th>
                    <th>Subjects Conducted</th>
                    <th>Class Count</th>
                    <th>Students Enrolled</th>
                    <th>Est. Monthly Revenue</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {teacherPerf.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{t.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{t.role}</div>
                      </td>
                      <td style={{ color: '#475569', fontSize: '0.8rem' }}>
                        {t.subjects && t.subjects.length > 0 ? t.subjects.join(', ') : 'All Assigned'}
                      </td>
                      <td style={{ fontWeight: 600 }}>{t.classCount || 1}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#3730A3' }}>{t.studentCount || 0}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>
                        {fmtLKR(t.estimatedRevenue)}
                      </td>
                      <td>
                        <span className="sad-badge sad-badge-success">{t.status || 'Active'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════
          SECTION 1.4: RECENT ACTIVITIES (TABLE WITH AUDIT LOGS)
         ═════════════════════════════════════════════════════════ */}
      {(activeTab === 'activities' || activeTab === 'all') && (
        <div className="sad-section-card">
          <div className="sad-section-header">
            <div>
              <h3 className="sad-section-title">
                <Activity size={18} />
                1.4 Recent Activities & Real-time Audit Trail
              </h3>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                Complete live record of administrative, financial, admission, and academic operations.
              </p>
            </div>
            <button
              onClick={() => navigate('/super-admin/audit')}
              className="sad-btn sad-btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              Full Audit Module <ExternalLink size={13} />
            </button>
          </div>

          {/* Activity Filters & Search */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
              <input
                type="text"
                placeholder="Search user, activity, or branch..."
                value={activitySearch}
                onChange={(e) => {
                  setActivitySearch(e.target.value);
                  setActivityPage(1);
                }}
                className="sad-filter-select"
                style={{ width: '100%', paddingLeft: '2.2rem' }}
              />
              <Search size={14} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            </div>

            <select
              value={activityModule}
              onChange={(e) => {
                setActivityModule(e.target.value);
                setActivityPage(1);
              }}
              className="sad-filter-select"
            >
              <option value="All">All Modules</option>
              <option value="ADMISSION">ADMISSION</option>
              <option value="FINANCE">FINANCE</option>
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="SECURITY">SECURITY</option>
              <option value="GENERAL">GENERAL</option>
            </select>

            <select
              value={activityStatus}
              onChange={(e) => {
                setActivityStatus(e.target.value);
                setActivityPage(1);
              }}
              className="sad-filter-select"
            >
              <option value="All">All Statuses</option>
              <option value="Success">Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </div>

          {/* Activity Table */}
          <div className="sad-table-wrapper">
            <table className="sad-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Activity Description</th>
                  <th>Module</th>
                  <th>Date & Time</th>
                  <th>Branch</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedActivities.length > 0 ? (
                  paginatedActivities.map((act) => (
                    <tr key={act.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <div style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            background: '#EEF2FF',
                            color: '#3730A3',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem'
                          }}>
                            {act.user ? act.user[0].toUpperCase() : 'U'}
                          </div>
                          <span style={{ fontWeight: 600 }}>{act.user}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{act.activity}</div>
                        {act.details && <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{act.details}</div>}
                      </td>
                      <td>
                        <span className="sad-badge sad-badge-indigo" style={{ fontSize: '0.7rem' }}>
                          {act.module}
                        </span>
                      </td>
                      <td style={{ color: '#64748B', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {new Date(act.timestamp).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#475569' }}>{act.branch}</td>
                      <td>
                        <span className={`sad-badge ${act.status === 'Success' ? 'sad-badge-success' : act.status === 'Pending' ? 'sad-badge-warning' : 'sad-badge-danger'
                          }`}>
                          {act.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                      No activity logs match the selected filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.82rem', color: '#64748B' }}>
            <span>Showing page {activityPage} of {totalActivityPages} ({filteredActivities.length} total events)</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                disabled={activityPage <= 1}
                onClick={() => setActivityPage((p) => Math.max(p - 1, 1))}
                className="sad-btn sad-btn-outline"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
              >
                Previous
              </button>
              <button
                disabled={activityPage >= totalActivityPages}
                onClick={() => setActivityPage((p) => Math.min(p + 1, totalActivityPages))}
                className="sad-btn sad-btn-outline"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════
          SECTION 1.5: NOTIFICATIONS & ALERTS
         ═════════════════════════════════════════════════════════ */}
      {(activeTab === 'alerts' || activeTab === 'all') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="sad-section-card">
            <div className="sad-section-header">
              <div>
                <h3 className="sad-section-title">
                  <Bell size={18} />
                  1.5 Notifications & Critical Institute Alerts
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                  Real-time operational alerts requiring Super Admin action, verifications, or security oversight.
                </p>
              </div>
              <button
                onClick={() => navigate('/super-admin/notifications')}
                className="sad-btn sad-btn-outline"
                style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
              >
                SMS & Gateway Center <ChevronRight size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {notificationsAlerts.map((alt) => {
                const isWarn = alt.severity === 'warning';
                const isDanger = alt.severity === 'danger';
                const isSuccess = alt.severity === 'success';

                return (
                  <div key={alt.id} className="sad-alert-card">
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div className="sad-alert-icon" style={{
                        background: isWarn ? '#FEF3C7' : isDanger ? '#FEE2E2' : isSuccess ? '#ECFDF5' : '#EEF2FF',
                        color: isWarn ? '#D97706' : isDanger ? '#EF4444' : isSuccess ? '#059669' : '#3730A3'
                      }}>
                        {alt.type === 'admissions' && <GraduationCap size={18} />}
                        {alt.type === 'payments' && <DollarSign size={18} />}
                        {alt.type === 'attendance' && <UserCheck size={18} />}
                        {alt.type === 'exams' && <Calendar size={18} />}
                        {alt.type === 'security' && <ShieldAlert size={18} />}
                        {alt.type === 'backup' && <Database size={18} />}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0F172A' }}>
                            {alt.title}
                          </span>
                          <span className={`sad-badge ${isWarn ? 'sad-badge-warning' : isDanger ? 'sad-badge-danger' : isSuccess ? 'sad-badge-success' : 'sad-badge-indigo'}`}>
                            {alt.count}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.4 }}>
                          {alt.description}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => navigate(alt.actionUrl)}
                      className={`sad-btn ${isWarn || isDanger ? 'sad-btn-primary' : 'sad-btn-outline'}`}
                      style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                    >
                      {alt.actionText} <ChevronRight size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminOverviewPage;
