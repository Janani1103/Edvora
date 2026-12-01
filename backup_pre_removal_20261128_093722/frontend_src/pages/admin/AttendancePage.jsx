import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import { getImageUrl } from '../../utils/imageUtils';
import './AttendancePage.css';

// Helper: Format date string YYYY-MM-DD
const formatDateString = (dateObj) => {
  const d = new Date(dateObj);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper: Format 12-hour time HH:MM AM/PM
const formatTime12h = (dateInput) => {
  if (!dateInput) return '—';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return '—';
  }
};

// Helper: Format minutes to Xh Ym
const formatDuration = (minutes) => {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
};

// Helper: Extract Initials from Name
const getInitials = (name) => {
  if (!name) return 'EM';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const AttendancePage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const navigate = useNavigate();
  
  // Logged-in User Information
  const token = localStorage.getItem('adminToken');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userType = localStorage.getItem('userType') || 'admin';
  const isAdmin = userType === 'admin';
  const userName = user.name || 'Educo User';

  // Tabs: 'my' (My Attendance), 'team' (Team Records), 'policies', 'assign', 'leave'
  const [activeTab, setActiveTab] = useState('my');

  // Live Clock State (HH:MM:SS)
  const [currentClock, setCurrentClock] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentClock(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // -------------------------------------------------------------------------
  // FEATURE 1: "MY ATTENDANCE" STATE & METHODS
  // -------------------------------------------------------------------------
  const [todayRecord, setTodayRecord] = useState(null);
  const [myHistory, setMyHistory] = useState([]);
  const [loadingMyHistory, setLoadingMyHistory] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Month & Year Filter for My Attendance
  const currentYearNow = new Date().getFullYear();
  const currentMonthNow = new Date().getMonth() + 1; // 1-12
  const [selectedMonth, setSelectedMonth] = useState(currentMonthNow);
  const [selectedYear, setSelectedYear] = useState(currentYearNow);

  // Fetch today status
  const fetchMyTodayStatus = async () => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/attendance/today`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTodayRecord(data.data);
      }
    } catch (err) {
      console.error('Error fetching today status:', err);
    }
  };

  // Fetch My monthly attendance history
  const fetchMyHistory = async () => {
    setLoadingMyHistory(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/attendance/my-history?year=${selectedYear}&month=${selectedMonth}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMyHistory(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching my attendance history:', err);
    } finally {
      setLoadingMyHistory(false);
    }
  };

  useEffect(() => {
    fetchMyTodayStatus();
  }, []);

  useEffect(() => {
    fetchMyHistory();
  }, [selectedMonth, selectedYear]);

  // Handle Clock In
  const handleClockIn = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/attendance/clock-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess('Successfully clocked in for today!');
        await fetchMyTodayStatus();
        await fetchMyHistory();
      } else {
        showError('Clock In Failed', data.message || 'Could not clock in.');
      }
    } catch (err) {
      showError('Network Error', 'Please check your connection and try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Clock Out
  const handleClockOut = () => {
    // Check if worked time is unusually long (> 12 hours)
    if (todayRecord && todayRecord.clockIn) {
      const hoursWorked = (new Date() - new Date(todayRecord.clockIn)) / (1000 * 60 * 60);
      if (hoursWorked > 12) {
        showConfirm({
          title: 'Long Shift Duration',
          message: `Your shift has been active for more than 12 hours (${hoursWorked.toFixed(1)} hours). Are you sure you want to clock out now?`,
          confirmText: 'Clock Out',
          confirmBtnColor: '#dc2626',
          onConfirm: performClockOut
        });
        return;
      }
    }
    showConfirm({
      title: 'Clock Out Confirmation',
      message: 'Are you ready to clock out and end your work session for today?',
      confirmText: 'Clock Out',
      confirmBtnColor: '#dc2626',
      onConfirm: performClockOut
    });
  };

  const performClockOut = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/attendance/clock-out`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess('Successfully clocked out. Have a great evening!');
        await fetchMyTodayStatus();
        await fetchMyHistory();
      } else {
        showError('Clock Out Failed', data.message || 'Could not clock out.');
      }
    } catch (err) {
      showError('Network Error', 'Please check your connection and try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Break Toggle
  const handleToggleBreak = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/attendance/break`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toastSuccess(data.message);
        await fetchMyTodayStatus();
      } else {
        showError('Break Action Failed', data.message || 'Could not toggle break.');
      }
    } catch (err) {
      showError('Network Error', 'Please check your connection and try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Check if user is currently on break
  const isOnBreak = useMemo(() => {
    if (!todayRecord || !todayRecord.breaks) return false;
    return todayRecord.breaks.some(b => !b.endTime);
  }, [todayRecord]);

  const isClockedIn = Boolean(todayRecord && todayRecord.clockIn && !todayRecord.clockOut);
  const isClockedOut = Boolean(todayRecord && todayRecord.clockOut);

  // Computed 5 Summary Cards for Logged-In User's Selected Month
  const myMonthlyStats = useMemo(() => {
    let presentCount = 0;
    let halfDaysCount = 0;
    let leavesTaken = 0;
    let absentCount = 0;
    let totalWorkedMinutes = 0;

    myHistory.forEach((rec) => {
      if (rec.status === 'present' || rec.status === 'working') {
        presentCount += 1;
      } else if (rec.status === 'half_day') {
        halfDaysCount += 1;
      } else if (rec.status === 'late') {
        presentCount += 1;
      } else if (rec.status === 'absent') {
        absentCount += 1;
      }
      totalWorkedMinutes += (rec.workedMinutes || 0);
    });

    const totalHours = (totalWorkedMinutes / 60).toFixed(1);

    return {
      presentDays: presentCount,
      halfDays: halfDaysCount,
      leavesTaken,
      absentDays: absentCount,
      totalHours: `${totalHours} hrs`
    };
  }, [myHistory]);

  // Days in selected month for the Trend Chart
  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth, 0).getDate();
  }, [selectedYear, selectedMonth]);

  // Build daily trend status map
  const dailyTrendMap = useMemo(() => {
    const map = {};
    myHistory.forEach(rec => {
      // rec.date is YYYY-MM-DD
      const dayNum = parseInt(rec.date.split('-')[2], 10);
      map[dayNum] = rec.status;
    });
    return map;
  }, [myHistory]);

  // -------------------------------------------------------------------------
  // FEATURE 2: "TEAM RECORDS" STATE & METHODS (Admin Only)
  // -------------------------------------------------------------------------
  const [teamDate, setTeamDate] = useState(formatDateString(new Date()));
  const [teamSearch, setTeamSearch] = useState('');
  const [teamStatusFilter, setTeamStatusFilter] = useState('All');
  const [teamRecords, setTeamRecords] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);

  const fetchTeamAttendance = async () => {
    setLoadingTeam(true);
    try {
      const res = await fetch(
        `${API_CONFIG.API_URL}/attendance/team?date=${teamDate}&status=${teamStatusFilter}&search=${encodeURIComponent(teamSearch)}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setTeamRecords(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching team attendance:', err);
    } finally {
      setLoadingTeam(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'team') {
      fetchTeamAttendance();
    }
  }, [activeTab, teamDate, teamStatusFilter, teamSearch]);

  // Live 4 Team Summary Cards
  const teamStats = useMemo(() => {
    let presentToday = 0;
    let currentlyWorking = 0;
    let lateToday = 0;
    let absentToday = 0;

    teamRecords.forEach(emp => {
      if (emp.status === 'working') {
        currentlyWorking += 1;
        presentToday += 1;
      } else if (emp.status === 'present' || emp.status === 'half_day') {
        presentToday += 1;
      } else if (emp.status === 'late') {
        lateToday += 1;
        presentToday += 1;
      } else if (emp.status === 'absent') {
        absentToday += 1;
      }
    });

    return {
      presentToday,
      currentlyWorking,
      lateToday,
      absentToday
    };
  }, [teamRecords]);

  // Human readable full date label: "Wednesday, September 30"
  const formattedFullTeamDate = useMemo(() => {
    try {
      const [y, m, d] = teamDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return teamDate;
    }
  }, [teamDate]);

  // -------------------------------------------------------------------------
  // EXPORT HANDLERS: PDF & EXCEL (CSV)
  // -------------------------------------------------------------------------
  const exportMyAttendancePdf = () => {
    if (!myHistory || myHistory.length === 0) {
      showWarning('No Records', 'No attendance history available to export.');
      return;
    }

    const headers = ['Date', 'Status', 'Clock In', 'Clock Out', 'Break (Mins)', 'Worked Duration'];
    const rows = myHistory.map((rec) => [
      rec.date,
      (rec.status || 'N/A').toUpperCase(),
      formatTime12h(rec.clockIn),
      formatTime12h(rec.clockOut),
      `${rec.totalBreakMinutes || 0}m`,
      formatDuration(rec.workedMinutes)
    ]);

    generatePdfReport({
      title: 'Personal Attendance History Transcript',
      subtitle: `Educo Institute of Higher Education • Official HR Records for ${userName}`,
      filename: `my-attendance-${selectedYear}-${String(selectedMonth).padStart(2, '0')}.pdf`,
      headers,
      rows,
      filterInfo: [
        { label: 'Employee', value: userName },
        { label: 'Month/Year', value: `${selectedMonth}/${selectedYear}` }
      ],
      summaryCards: [
        { label: 'Present Days', value: myMonthlyStats.presentDays, color: 'green' },
        { label: 'Half Days', value: myMonthlyStats.halfDays, color: 'blue' },
        { label: 'Absent Days', value: myMonthlyStats.absentDays, color: 'red' },
        { label: 'Total Hours', value: myMonthlyStats.totalHours }
      ]
    });
    toastSuccess('My Attendance PDF report downloaded successfully');
  };

  const exportMyAttendanceExcel = () => {
    if (!myHistory || myHistory.length === 0) {
      showWarning('No Records', 'No attendance history available to export.');
      return;
    }

    const headers = ['Date', 'Status', 'Clock In', 'Clock Out', 'Break (Mins)', 'Worked Duration'];
    const rows = myHistory.map((rec) => [
      rec.date,
      (rec.status || 'N/A').toUpperCase(),
      formatTime12h(rec.clockIn),
      formatTime12h(rec.clockOut),
      `${rec.totalBreakMinutes || 0}m`,
      formatDuration(rec.workedMinutes)
    ]);

    generateExcelReport({
      title: 'Personal Attendance History Transcript',
      subtitle: `Educo Institute of Higher Education • Official HR Records for ${userName}`,
      filename: `my-attendance-${selectedYear}-${String(selectedMonth).padStart(2, '0')}.xlsx`,
      headers,
      rows,
      filterInfo: [
        { label: 'Employee', value: userName },
        { label: 'Month/Year', value: `${selectedMonth}/${selectedYear}` }
      ],
      summaryCards: [
        { label: 'Present Days', value: myMonthlyStats.presentDays },
        { label: 'Half Days', value: myMonthlyStats.halfDays },
        { label: 'Absent Days', value: myMonthlyStats.absentDays },
        { label: 'Total Hours', value: myMonthlyStats.totalHours }
      ]
    });
    toastSuccess('My Attendance Excel report downloaded successfully');
  };

  const exportTeamAttendancePdf = () => {
    if (!teamRecords || teamRecords.length === 0) {
      showWarning('No Records', 'No team attendance records found to export.');
      return;
    }

    const headers = ['Employee Name', 'Role', 'Date', 'Clock In', 'Clock Out', 'Worked Hours', 'Status'];
    const rows = teamRecords.map((emp) => [
      emp.name,
      emp.role,
      teamDate,
      formatTime12h(emp.clockIn),
      formatTime12h(emp.clockOut),
      formatDuration(emp.workedMinutes),
      (emp.status || 'N/A').toUpperCase()
    ]);

    generatePdfReport({
      title: 'Institutional Team Attendance Daily Directory',
      subtitle: `Educo Institute of Higher Education • Staff Attendance for ${formattedFullTeamDate}`,
      filename: `team-attendance-${teamDate}.pdf`,
      headers,
      rows,
      filterInfo: [
        { label: 'Date', value: formattedFullTeamDate },
        ...(teamStatusFilter !== 'All' ? [{ label: 'Status Filter', value: teamStatusFilter }] : [])
      ],
      summaryCards: [
        { label: 'Present Today', value: teamStats.presentToday, color: 'green' },
        { label: 'Currently Working', value: teamStats.currentlyWorking, color: 'blue' },
        { label: 'Late Today', value: teamStats.lateToday, color: 'amber' },
        { label: 'Absent Today', value: teamStats.absentToday, color: 'red' }
      ]
    });
    toastSuccess('Team Attendance PDF report downloaded successfully');
  };

  const exportTeamAttendanceExcel = () => {
    if (!teamRecords || teamRecords.length === 0) {
      showWarning('No Records', 'No team attendance records found to export.');
      return;
    }

    const headers = ['Employee Name', 'Role', 'Date', 'Clock In', 'Clock Out', 'Worked Hours', 'Status'];
    const rows = teamRecords.map((emp) => [
      emp.name,
      emp.role,
      teamDate,
      formatTime12h(emp.clockIn),
      formatTime12h(emp.clockOut),
      formatDuration(emp.workedMinutes),
      (emp.status || 'N/A').toUpperCase()
    ]);

    generateExcelReport({
      title: 'Institutional Team Attendance Daily Directory',
      subtitle: `Educo Institute of Higher Education • Staff Attendance for ${formattedFullTeamDate}`,
      filename: `team-attendance-${teamDate}.xlsx`,
      headers,
      rows,
      filterInfo: [
        { label: 'Date', value: formattedFullTeamDate },
        ...(teamStatusFilter !== 'All' ? [{ label: 'Status Filter', value: teamStatusFilter }] : [])
      ],
      summaryCards: [
        { label: 'Present Today', value: teamStats.presentToday },
        { label: 'Currently Working', value: teamStats.currentlyWorking },
        { label: 'Late Today', value: teamStats.lateToday },
        { label: 'Absent Today', value: teamStats.absentToday }
      ]
    });
    toastSuccess('Team Attendance Excel report downloaded successfully');
  };

  return (
    <div className="attendance-page">
      <Sidebar />
      <div className="attendance-main-content">
        <Topbar userName={userName} />

        <div className="attendance-content">
          {/* ================================================================= */}
          {/* MODERN PAGE HEADER & BREADCRUMBS                                  */}
          {/* ================================================================= */}
          <div className="attendance-page-header">
            <div className="attendance-header-left">
              <h1 className="attendance-page-title">HR & Attendance</h1>
              <p className="attendance-page-subtitle">
                Configure shift policies, grace time, leave deductions, and track employee hours.
              </p>
            </div>

            <div className="attendance-header-right">
              <ReportDropdown
                label="Generate Report"
                className="report-btn-outlined"
                onDownloadPdf={activeTab === 'team' ? exportTeamAttendancePdf : exportMyAttendancePdf}
                onDownloadExcel={activeTab === 'team' ? exportTeamAttendanceExcel : exportMyAttendanceExcel}
                disabled={activeTab === 'team' ? (!teamRecords || teamRecords.length === 0) : (!myHistory || myHistory.length === 0)}
              />
              <button 
                type="button"
                className="attendance-action-btn-gradient" 
                onClick={() => navigate('/admin/leave-requests')}
                title="View and Manage Leave Requests"
              >
                <span className="btn-icon">+</span>
                <span>Leave Requests</span>
              </button>
            </div>
          </div>

          {/* ================================================================= */}
          {/* PILL-STYLE TAB SWITCHER                                           */}
          {/* ================================================================= */}
          <div className="attendance-tab-switcher" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'my'}
              className={`att-tab-btn ${activeTab === 'my' ? 'active' : ''}`}
              onClick={() => setActiveTab('my')}
            >
              <span>My Attendance</span>
              <span className="tab-badge">{myHistory.length}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'team'}
                className={`att-tab-btn ${activeTab === 'team' ? 'active' : ''}`}
                onClick={() => setActiveTab('team')}
              >
                <span>Team Records</span>
                <span className="tab-badge">{teamRecords.length}</span>
              </button>
            )}

            <button
              type="button"
              className="att-tab-btn"
              onClick={() => navigate('/admin/leave-requests')}
              title="View and Manage Leave Requests"
            >
              <span>Leave Requests</span>
            </button>
          </div>

          {/* ================================================================= */}
          {/* TAB 1: MY ATTENDANCE VIEW                                         */}
          {/* ================================================================= */}
          {activeTab === 'my' && (
            <div className="my-attendance-view">
              {/* CLOCK CARD */}
              <div className="clock-card">
                <div className="clock-card-left">
                  <div className="clock-date-line">
                    {currentClock.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                  <div className="clock-time-display">
                    {currentClock.toLocaleTimeString('en-US', { hour12: false })}
                  </div>
                  <div className="clock-status-wrapper">
                    {/* Status Pill */}
                    {isClockedIn ? (
                      <span className="status-pill-working">
                        <span className="status-dot-pulse" />
                        <span>Working</span>
                      </span>
                    ) : (
                      <span className="status-pill-notclocked">
                        <span>Not Clocked In</span>
                      </span>
                    )}

                    {/* Status Line */}
                    <span className="clock-status-line">
                      {isClockedIn
                        ? `Clocked in at ${formatTime12h(todayRecord.clockIn)}`
                        : isClockedOut
                        ? `Clocked out at ${formatTime12h(todayRecord.clockOut)}`
                        : 'Not Clocked In Yet'}
                    </span>
                  </div>
                </div>

                <div className="clock-card-actions">
                  {/* Start/End Break Button */}
                  <button
                    type="button"
                    className={`btn-break-toggle ${isOnBreak ? 'active-break' : ''}`}
                    onClick={handleToggleBreak}
                    disabled={actionLoading || !isClockedIn}
                    title={isOnBreak ? 'Click to resume work' : 'Click to start break'}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                      <line x1="6" y1="1" x2="6" y2="4" />
                      <line x1="10" y1="1" x2="10" y2="4" />
                      <line x1="14" y1="1" x2="14" y2="4" />
                    </svg>
                    <span>{isOnBreak ? 'End Break' : 'Start Break'}</span>
                  </button>

                  {/* Real Toggle: Clock In (Primary Gradient) vs Clock Out (Outlined) */}
                  {isClockedIn ? (
                    <button
                      type="button"
                      className="btn-clock-out-outlined"
                      onClick={handleClockOut}
                      disabled={actionLoading}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Clock Out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-clock-in-gradient"
                      onClick={handleClockIn}
                      disabled={actionLoading || isClockedOut}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <polyline points="10 17 15 12 10 7" />
                        <line x1="15" y1="12" x2="3" y2="12" />
                      </svg>
                      <span>{isClockedOut ? 'Clocked Out Today' : 'Clock In'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5 SUMMARY CARDS FOR LOGGED-IN USER */}
              <div className="att-summary-grid-5">
                {/* Present Days */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-green">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Present Days</span>
                    <span className="att-stat-value">{myMonthlyStats.presentDays}</span>
                    <span className="att-stat-badge badge-green">On Schedule</span>
                  </div>
                </div>

                {/* Half Days */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-blue">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor" opacity="0.3" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Half Days</span>
                    <span className="att-stat-value">{myMonthlyStats.halfDays}</span>
                    <span className="att-stat-badge badge-blue">Short Shifts</span>
                  </div>
                </div>

                {/* Leaves Taken */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-amber">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Leaves Taken</span>
                    <span className="att-stat-value">{myMonthlyStats.leavesTaken}</span>
                    <span className="att-stat-badge badge-amber">Approved</span>
                  </div>
                </div>

                {/* Absent Days */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-red">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Absent Days</span>
                    <span className="att-stat-value">{myMonthlyStats.absentDays}</span>
                    <span className="att-stat-badge badge-red">Unattended</span>
                  </div>
                </div>

                {/* Total Hours */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-accent">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 15 15" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Total Hours</span>
                    <span className="att-stat-value">{myMonthlyStats.totalHours}</span>
                    <span className="att-stat-badge badge-accent">Recorded</span>
                  </div>
                </div>
              </div>

              {/* MONTH/YEAR FILTER ROW & EXPORTS */}
              <div className="att-filter-toolbar">
                <div className="att-filter-left">
                  <ThemeSelect
                    className="att-select-pill"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  >
                    {[
                      'January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'
                    ].map((m, idx) => (
                      <option key={m} value={idx + 1}>{m}</option>
                    ))}
                  </ThemeSelect>

                  <ThemeSelect
                    className="att-select-pill"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                  >
                    {[currentYearNow - 1, currentYearNow, currentYearNow + 1].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </ThemeSelect>
                </div>

                <div className="att-export-actions">
                  <ReportDropdown
                    label="Generate Report"
                    className="report-btn-outlined"
                    onDownloadPdf={exportMyAttendancePdf}
                    onDownloadExcel={exportMyAttendanceExcel}
                    disabled={!myHistory || myHistory.length === 0}
                  />
                </div>
              </div>

              {/* MONTHLY ATTENDANCE TREND BAR CHART */}
              <div className="att-chart-card">
                <div className="chart-header">
                  <h3 className="chart-title">Monthly Attendance Trend</h3>
                  <div className="chart-legend">
                    <span className="legend-item"><span className="legend-color-dot dot-green" /> Present</span>
                    <span className="legend-item"><span className="legend-color-dot dot-amber" /> Late</span>
                    <span className="legend-item"><span className="legend-color-dot dot-blue" /> Half Day</span>
                    <span className="legend-item"><span className="legend-color-dot dot-red" /> Absent</span>
                    <span className="legend-item"><span className="legend-color-dot dot-neutral" /> No Record</span>
                  </div>
                </div>

                <div className="chart-bars-container">
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
                    const status = dailyTrendMap[dayNum];
                    let barClass = 'bar-neutral';
                    let barHeight = '25%';

                    if (status === 'present' || status === 'working') {
                      barClass = 'bar-green';
                      barHeight = '90%';
                    } else if (status === 'late') {
                      barClass = 'bar-amber';
                      barHeight = '75%';
                    } else if (status === 'half_day') {
                      barClass = 'bar-blue';
                      barHeight = '50%';
                    } else if (status === 'absent') {
                      barClass = 'bar-red';
                      barHeight = '35%';
                    }

                    return (
                      <div key={dayNum} className="chart-day-col" title={`Day ${dayNum}: ${status || 'No record'}`}>
                        <div className={`chart-bar-fill ${barClass}`} style={{ height: barHeight }} />
                        <span className="chart-day-num">{dayNum}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ATTENDANCE HISTORY RECORDS TABLE */}
              <div className="att-table-card">
                <div className="att-table-card-header">
                  <div className="table-header-title-group">
                    <h3 className="table-card-title">Attendance History Records</h3>
                    <span className="table-count-badge">{myHistory.length} entries</span>
                  </div>
                  <div className="table-showing-counter">
                    Showing <span className="counter-bold">{myHistory.length}</span> records for selected month
                  </div>
                </div>

                {loadingMyHistory ? (
                  <div className="att-skeleton-wrapper">
                    {[1, 2, 3, 4, 5].map((sk) => (
                      <div key={sk} className="att-skeleton-row">
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '20%' }} />
                        <div className="att-skeleton-cell" style={{ width: '20%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                      </div>
                    ))}
                  </div>
                ) : myHistory.length === 0 ? (
                  <div className="att-empty-state">
                    <div className="att-empty-icon-circle">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </div>
                    <h3 className="att-empty-title">No attendance records found</h3>
                    <p className="att-empty-desc">
                      You do not have any logged attendance sessions for {selectedMonth}/{selectedYear}.
                    </p>
                  </div>
                ) : (
                  <div className="att-table-responsive">
                    <table className="att-data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Clock In</th>
                          <th>Clock Out</th>
                          <th>Break</th>
                          <th>Worked</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myHistory.map((record) => {
                          const status = record.status || 'working';
                          return (
                            <tr key={record._id}>
                              <td style={{ fontWeight: '600', color: '#0f172a' }}>{record.date}</td>
                              <td>
                                {status === 'working' ? (
                                  <span className="status-pill-working">
                                    <span className="status-dot-pulse" />
                                    <span>Working</span>
                                  </span>
                                ) : status === 'present' ? (
                                  <span className="status-pill-present">Present</span>
                                ) : status === 'late' ? (
                                  <span className="status-pill-late">Late</span>
                                ) : status === 'half_day' ? (
                                  <span className="status-pill-halfday">Half Day</span>
                                ) : (
                                  <span className="status-pill-absent">Absent</span>
                                )}
                              </td>
                              <td className="time-tabular-green">{formatTime12h(record.clockIn)}</td>
                              <td className="time-tabular-red">{formatTime12h(record.clockOut)}</td>
                              <td className="time-tabular-neutral">{record.totalBreakMinutes || 0} mins</td>
                              <td className="duration-bold">{formatDuration(record.workedMinutes)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: TEAM RECORDS VIEW (ADMIN ONLY)                             */}
          {/* ================================================================= */}
          {activeTab === 'team' && isAdmin && (
            <div className="team-records-view">
              {/* 4 SUMMARY CARDS COMPUTED FROM TEAM DATA */}
              <div className="att-summary-grid-4">
                {/* Present Today */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-green">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Present Today</span>
                    <span className="att-stat-value">{teamStats.presentToday}</span>
                    <span className="att-stat-badge badge-green">In Building</span>
                  </div>
                </div>

                {/* Currently Working */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-blue">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Currently Working</span>
                    <span className="att-stat-value">{teamStats.currentlyWorking}</span>
                    <span className="att-stat-badge badge-blue">Active Shifts</span>
                  </div>
                </div>

                {/* Late Today */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-amber">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Late Today</span>
                    <span className="att-stat-value">{teamStats.lateToday}</span>
                    <span className="att-stat-badge badge-amber">Past Grace Time</span>
                  </div>
                </div>

                {/* Absent Today */}
                <div className="att-stat-card">
                  <div className="att-stat-icon icon-red">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  </div>
                  <div className="att-stat-info">
                    <span className="att-stat-label">Absent Today</span>
                    <span className="att-stat-value">{teamStats.absentToday}</span>
                    <span className="att-stat-badge badge-red">No Clock-In</span>
                  </div>
                </div>
              </div>

              {/* TEAM TOOLBAR & TABLE CARD */}
              <div className="att-table-card">
                <div className="team-records-toolbar">
                  <div className="team-toolbar-left">
                    {/* Search */}
                    <div className="team-search-wrapper">
                      <svg className="team-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <input
                        type="text"
                        placeholder="Search employee name or role..."
                        value={teamSearch}
                        onChange={(e) => setTeamSearch(e.target.value)}
                        className="team-search-input"
                      />
                      {teamSearch && (
                        <button
                          type="button"
                          className="team-clear-btn"
                          onClick={() => setTeamSearch('')}
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {/* Status Filter Dropdown */}
                    <ThemeSelect
                      className="att-select-pill"
                      value={teamStatusFilter}
                      onChange={(e) => setTeamStatusFilter(e.target.value)}
                    >
                      <option value="All">All Statuses</option>
                      <option value="present">Present</option>
                      <option value="working">Currently Working</option>
                      <option value="late">Late</option>
                      <option value="absent">Absent</option>
                    </ThemeSelect>

                    {/* Date Picker */}
                    <input
                      type="date"
                      className="date-picker-pill"
                      value={teamDate}
                      onChange={(e) => setTeamDate(e.target.value)}
                    />

                    {/* Selected Date Full Label */}
                    <span className="date-label-full">{formattedFullTeamDate}</span>
                  </div>

                  <div className="att-export-actions">
                    <span className="table-showing-counter" style={{ marginRight: '0.5rem' }}>
                      Showing <span className="counter-bold">{teamRecords.length}</span> employees
                    </span>

                    <ReportDropdown
                      label="Generate Report"
                      className="report-btn-outlined"
                      onDownloadPdf={exportTeamAttendancePdf}
                      onDownloadExcel={exportTeamAttendanceExcel}
                      disabled={!teamRecords || teamRecords.length === 0}
                    />
                  </div>
                </div>

                {loadingTeam ? (
                  <div className="att-skeleton-wrapper">
                    {[1, 2, 3, 4, 5].map((sk) => (
                      <div key={sk} className="att-skeleton-row">
                        <div className="att-skeleton-cell" style={{ width: '25%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                        <div className="att-skeleton-cell" style={{ width: '15%' }} />
                      </div>
                    ))}
                  </div>
                ) : teamRecords.length === 0 ? (
                  <div className="att-empty-state">
                    <div className="att-empty-icon-circle">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <h3 className="att-empty-title">No employees match your search</h3>
                    <p className="att-empty-desc">
                      Try adjusting your search criteria, selecting another date, or clearing the status filter.
                    </p>
                  </div>
                ) : (
                  <div className="att-table-responsive">
                    <table className="att-data-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Role</th>
                          <th>Clock In</th>
                          <th>Clock Out</th>
                          <th>Worked</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teamRecords.map((item) => {
                          const initials = getInitials(item.name);
                          const isWorking = item.status === 'working';

                          return (
                            <tr key={item.id}>
                              <td>
                                <div className="emp-name-cell-group">
                                  {item.profileImage ? (
                                    <img
                                      src={getImageUrl(item.profileImage)}
                                      alt={item.name}
                                      className="emp-avatar-circle emp-avatar-img"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        const fallback = e.currentTarget.parentElement?.querySelector('.emp-avatar-fallback');
                                        if (fallback) fallback.classList.remove('avatar-hidden');
                                      }}
                                    />
                                  ) : null}
                                  <div
                                    className={`emp-avatar-circle emp-avatar-fallback ${item.profileImage ? 'avatar-hidden' : ''}`}
                                    title={item.name}
                                    style={item.profileImage ? { display: 'none' } : {}}
                                  >
                                    <span>{initials}</span>
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span className="emp-name-bold">{item.name}</span>
                                    <span className="emp-role-muted">{item.email}</span>
                                  </div>
                                </div>
                              </td>
                              <td style={{ fontWeight: '500', color: '#334155' }}>{item.role}</td>
                              <td className="time-tabular-green">{formatTime12h(item.clockIn)}</td>
                              <td className="time-tabular-red">
                                {item.clockOut ? formatTime12h(item.clockOut) : '—'}
                              </td>
                              <td className="duration-bold">
                                {item.workedMinutes > 0 ? formatDuration(item.workedMinutes) : '—'}
                              </td>
                              <td>
                                {isWorking ? (
                                  <span className="status-pill-working">
                                    <span className="status-dot-pulse" />
                                    <span>Working</span>
                                  </span>
                                ) : item.status === 'present' ? (
                                  <span className="status-pill-present">Present</span>
                                ) : item.status === 'late' ? (
                                  <span className="status-pill-late">Late</span>
                                ) : item.status === 'half_day' ? (
                                  <span className="status-pill-halfday">Half Day</span>
                                ) : (
                                  <span className="status-pill-absent">Absent</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
