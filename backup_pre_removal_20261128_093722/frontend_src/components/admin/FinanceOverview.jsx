import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import API_CONFIG from '../../config/api';
import {
  BarChart3,
  Receipt,
  Users,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import './FinanceOverview.css';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

// Currency formatter: LKR 85,650.00; negative: -LKR 399,580.00
const formatMoney = (amount) => {
  const num = Number(amount) || 0;
  const isNegative = num < 0;
  const absFormatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(num));

  return isNegative ? `-LKR ${absFormatted}` : `LKR ${absFormatted}`;
};

// Compact formatter for Y-axis (e.g. 50k, 100k, 1M)
const formatCompactNumber = (val) => {
  const num = Math.abs(Number(val) || 0);
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(0)}k`;
  }
  return String(num);
};

const FinanceOverview = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('adminToken');

  // Period dropdown state: 'last_6_months' | 'last_3_months' | 'this_month'
  const [period, setPeriod] = useState('last_6_months');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statistics, setStatistics] = useState(null);
  const [hoveredSource, setHoveredSource] = useState(null);

  // Advanced hover, tooltip, & series toggle state
  const [floatingTooltip, setFloatingTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    title: '',
    description: '',
    items: []
  });
  const [hoveredSeries, setHoveredSeries] = useState(null); // 'revenue' | 'expense' | null
  const [hiddenSeries, setHiddenSeries] = useState({ revenue: false, expense: false });
  const [hiddenSources, setHiddenSources] = useState({});
  const [hoveredMonthKey, setHoveredMonthKey] = useState(null);
  const [hoveredBarId, setHoveredBarId] = useState(null);
  const [hoveredExpenseIdx, setHoveredExpenseIdx] = useState(null);

  const handleMouseMove = (e) => {
    if (!floatingTooltip.visible) return;
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY);
    if (clientX === undefined || clientY === undefined) return;

    const width = 250;
    const height = 120;
    let x = clientX + 14;
    let y = clientY + 14;

    if (x + width > window.innerWidth - 12) {
      x = clientX - width - 14;
    }
    if (y + height > window.innerHeight - 12) {
      y = clientY - height - 14;
    }
    if (x < 12) x = 12;
    if (y < 12) y = 12;

    setFloatingTooltip((prev) => ({ ...prev, x, y }));
  };

  const showTooltip = (e, { title, description, items }) => {
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX) ?? 0;
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY) ?? 0;

    const width = 250;
    const height = 120;
    let x = clientX + 14;
    let y = clientY + 14;

    if (x + width > window.innerWidth - 12) {
      x = clientX - width - 14;
    }
    if (y + height > window.innerHeight - 12) {
      y = clientY - height - 14;
    }
    if (x < 12) x = 12;
    if (y < 12) y = 12;

    setFloatingTooltip({
      visible: true,
      x,
      y,
      title: title || '',
      description: description || '',
      items: items || []
    });
  };

  const showFocusTooltip = (e, { title, description, items }) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let x = rect.left + rect.width / 2;
    let y = rect.bottom + 8;
    const width = 250;
    if (x + width > window.innerWidth - 12) x = window.innerWidth - width - 12;
    if (x < 12) x = 12;

    setFloatingTooltip({
      visible: true,
      x,
      y,
      title: title || '',
      description: description || '',
      items: items || []
    });
  };

  const hideTooltip = () => {
    setFloatingTooltip((prev) => ({ ...prev, visible: false }));
  };

  const getSourceDesc = (id) => {
    switch (id) {
      case 'reg':
        return 'One-time registration and admission fees collected from newly enrolled students.';
      case 'class':
        return 'Monthly tuition payments collected from students for enrolled classes.';
      case 'idcard':
        return 'Issuance and replacement fees collected for student identity cards.';
      case 'extra':
        return 'Additional institutional earnings, seminars, and special activity income.';
      default:
        return 'Institutional revenue stream contribution.';
    }
  };

  // Compute months included in active period
  const activeMonths = useMemo(() => {
    const now = new Date();
    const currentMonthIdx = now.getMonth();
    const currentYear = now.getFullYear();

    if (period === 'all_time') {
      const list = [];
      for (let i = 0; i <= currentMonthIdx; i++) {
        list.push({
          fullName: MONTH_NAMES[i],
          shortName: SHORT_MONTHS[i],
          monthIndex: i,
          year: currentYear
        });
      }
      return list;
    }

    let count = 6;
    if (period === 'this_month') count = 1;
    else if (period === 'last_3_months') count = 3;
    else if (period === 'last_6_months') count = 6;

    const list = [];
    for (let i = count - 1; i >= 0; i--) {
      let idx = currentMonthIdx - i;
      let yr = currentYear;
      if (idx < 0) {
        idx += 12;
        yr -= 1;
      }
      list.push({
        fullName: MONTH_NAMES[idx],
        shortName: SHORT_MONTHS[idx],
        monthIndex: idx,
        year: yr
      });
    }
    return list;
  }, [period]);

  const activeMonthNames = useMemo(
    () => (period === 'all_time' ? [] : activeMonths.map((m) => m.fullName)),
    [activeMonths, period]
  );

  // Fetch data matching the Income Overview page (/admin/income)
  const fetchFinanceData = async () => {
    if (!token) return;
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      if (activeMonthNames.length > 0) {
        params.append('months', activeMonthNames.join(','));
      }

      const url = `${API_CONFIG.API_URL}/income/statistics${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (data.success) {
        setStatistics(data.data);
      } else {
        setError(data.message || 'Failed to load financial statistics');
      }
    } catch (err) {
      console.error('Error fetching finance overview:', err);
      setError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, [activeMonthNames.join(',')]);

  // Calculations for ROW 1 (KPIs)
  const kpiData = useMemo(() => {
    if (!statistics) {
      return {
        totalRevenue: 0,
        totalExpenses: 0,
        totalSalary: 0,
        netIncome: 0,
        expenseCount: 0,
        salaryCount: 0
      };
    }

    const totalRevenue = Number(statistics.totalRevenue) || Number(statistics.totalStudentPayments) || 0;
    const totalExpenses = Number(statistics.totalExpenses) || 0;
    const totalSalary = Number(statistics.totalSalary) || 0;
    const netIncome = statistics.netIncome !== undefined
      ? Number(statistics.netIncome)
      : totalRevenue - totalExpenses - totalSalary;

    return {
      totalRevenue,
      totalExpenses,
      totalSalary,
      netIncome,
      expenseCount: statistics.expenseCount || 0,
      salaryCount: statistics.salaryCount || 0
    };
  }, [statistics]);

  // ROW 2: Bar Chart Grouping per Month
  const monthlyChartData = useMemo(() => {
    if (!statistics) return [];

    const payments = statistics.paymentDetails || [];
    const registrations = statistics.registrationFeeDetails || [];
    const extraIncomes = statistics.extraIncomeDetails || [];
    const expenses = statistics.expenseItems || [];

    // Monthly base salary share if salary is reported globally
    const monthlySalaryShare = activeMonths.length > 0
      ? (Number(statistics.totalSalary) || 0) / activeMonths.length
      : 0;

    return activeMonths.map((mObj) => {
      // 1. Revenue: Class Payments + Registration Fees + Extra Income
      let monthClassPayments = 0;
      payments.forEach((p) => {
        const matchesMonth =
          (p.month && p.month.toLowerCase().includes(mObj.fullName.toLowerCase())) ||
          (p.paymentDate && new Date(p.paymentDate).getMonth() === mObj.monthIndex);
        if (matchesMonth) {
          monthClassPayments += Number(p.totalAmount) || 0;
        }
      });

      let monthRegFees = 0;
      registrations.forEach((r) => {
        const regDate = r.registrationDate ? new Date(r.registrationDate) : null;
        if (regDate && !isNaN(regDate.getTime()) && regDate.getMonth() === mObj.monthIndex) {
          monthRegFees += Number(r.totalFee) || 0;
        }
      });

      let monthExtraIncome = 0;
      extraIncomes.forEach((e) => {
        if (e.month && e.month.toLowerCase() === mObj.fullName.toLowerCase()) {
          monthExtraIncome += Number(e.amount) || 0;
        }
      });

      const monthRevenue = monthClassPayments + monthRegFees + monthExtraIncome;

      // 2. Expenses + Salary
      let monthDirectExpenses = 0;
      let monthSalaryExpenseItems = 0;
      expenses.forEach((e) => {
        const pDate = e.paymentDate ? new Date(e.paymentDate) : (e.createdAt ? new Date(e.createdAt) : null);
        const matchesMonth =
          (e.month && e.month.toLowerCase() === mObj.fullName.toLowerCase()) ||
          (pDate && !isNaN(pDate.getTime()) && pDate.getMonth() === mObj.monthIndex);
        if (matchesMonth) {
          const isSalaryItem = (e.type || '').toLowerCase().startsWith('salary');
          if (isSalaryItem) {
            monthSalaryExpenseItems += Number(e.price) || 0;
          } else {
            monthDirectExpenses += Number(e.price) || 0;
          }
        }
      });

      // Avoid double counting salary if already recorded as an expense item
      const monthSalary = monthSalaryExpenseItems > 0 ? monthSalaryExpenseItems : monthlySalaryShare;
      const monthExpensesTotal = monthDirectExpenses + monthSalary;

      return {
        monthKey: mObj.fullName,
        shortName: mObj.shortName,
        revenue: monthRevenue,
        expensesAndSalary: monthExpensesTotal
      };
    });
  }, [statistics, activeMonths]);

  // Max value for bar chart Y-axis scale
  const chartMaxY = useMemo(() => {
    let maxVal = 0;
    monthlyChartData.forEach((d) => {
      if (d.revenue > maxVal) maxVal = d.revenue;
      if (d.expensesAndSalary > maxVal) maxVal = d.expensesAndSalary;
    });
    if (maxVal === 0) return 100000;
    // Round up nicely to nearest 20%
    const step = Math.pow(10, Math.floor(Math.log10(maxVal)));
    return Math.ceil((maxVal * 1.15) / step) * step;
  }, [monthlyChartData]);

  // ROW 2: Donut Chart for Income Sources
  const incomeSources = useMemo(() => {
    if (!statistics) {
      return {
        total: 0,
        activeTotal: 0,
        circumference: 326.726,
        items: []
      };
    }

    const regFees = Number(statistics.totalRegistrationFee) || 0;
    const classPayments = Number(statistics.totalStudentClassPayments) || 0;
    const idCardFees = Number(statistics.totalIdCardIncome) || 0;
    const rawExtra = Number(statistics.totalExtraIncome) || 0;
    // Exclude ID card fees from general extra income to avoid double counting
    const extraAdmission = Math.max(0, rawExtra - idCardFees);

    const total = regFees + classPayments + idCardFees + extraAdmission;

    const sourcesConfig = [
      { id: 'reg', label: 'Registration Fees', amount: regFees, color: '#6D28D9' },
      { id: 'class', label: 'Class Payments', amount: classPayments, color: '#6366F1' },
      { id: 'idcard', label: 'Student ID Card Fees', amount: idCardFees, color: '#A78BFA' },
      { id: 'extra', label: 'Extra Income / Admission', amount: extraAdmission, color: '#EC4899' }
    ];

    const activeTotal = sourcesConfig.reduce(
      (sum, s) => sum + (hiddenSources[s.id] ? 0 : s.amount),
      0
    );

    const circumference = 2 * Math.PI * 52; // ~326.726
    let accumulatedOffset = 0;

    const itemsWithPct = sourcesConfig.map((s) => {
      const isHidden = !!hiddenSources[s.id];
      const share = total > 0 ? (s.amount / total) * 100 : 0;
      const strokeLength = !isHidden && activeTotal > 0 ? (s.amount / activeTotal) * circumference : 0;
      const offset = accumulatedOffset;
      if (!isHidden && s.amount > 0) {
        accumulatedOffset += strokeLength;
      }
      return {
        ...s,
        percentage: share,
        strokeLength,
        offset,
        circumference,
        isHidden
      };
    });

    return {
      total,
      activeTotal,
      circumference,
      items: itemsWithPct
    };
  }, [statistics, hiddenSources]);

  // ROW 3: Expense Breakdown (Categories + Progress Bar)
  const expenseBreakdown = useMemo(() => {
    if (!statistics) return [];

    const rawDetails = statistics.expenseDetails || [];
    const totalSalary = Number(statistics.totalSalary) || 0;

    // Group items. If items are "Salary - <Name>", consolidate under Salary if needed
    const grouped = {};
    let salaryIncludedInExpenses = 0;

    rawDetails.forEach((item) => {
      const type = (item.type || 'Other').trim();
      const amount = Number(item.amount) || 0;
      if (type.toLowerCase().startsWith('salary')) {
        grouped['Employee Salary'] = (grouped['Employee Salary'] || 0) + amount;
        salaryIncludedInExpenses += amount;
      } else {
        grouped[type] = (grouped[type] || 0) + amount;
      }
    });

    // If totalSalary was not part of expense items, ensure it's represented
    if (!grouped['Employee Salary'] && totalSalary > 0) {
      grouped['Employee Salary'] = totalSalary;
    }

    const totalSum = Object.values(grouped).reduce((sum, v) => sum + v, 0);

    return Object.entries(grouped)
      .map(([type, amount]) => ({
        type,
        amount,
        percentage: totalSum > 0 ? (amount / totalSum) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [statistics]);

  // ROW 3: Recent & Pending Transactions (latest 5 + pending badge)
  const recentAndPending = useMemo(() => {
    if (!statistics) {
      return {
        pendingCount: 0,
        transactions: []
      };
    }

    const registrations = statistics.registrationFeeDetails || [];
    const classPayments = statistics.paymentDetails || [];

    // Count pending
    const pendingCount = registrations.filter(
      (r) => (r.paymentStatus || '').toLowerCase() === 'pending'
    ).length;

    // Build unified transaction rows
    const txList = [];

    // Class Payments (Cleared / Paid)
    classPayments.forEach((p) => {
      const date = p.paymentDate ? new Date(p.paymentDate) : new Date();
      txList.push({
        id: `pay-${p._id}`,
        name: p.studentName || 'Student Payment',
        type: 'Class Payment',
        date: date,
        method: p.paymentMethod || 'Cash',
        amount: Number(p.totalAmount) || 0,
        isPending: false
      });
    });

    // Registration Fees (Paid or Pending)
    registrations.forEach((r) => {
      const isPending = (r.paymentStatus || '').toLowerCase() === 'pending';
      const date = r.registrationDate ? new Date(r.registrationDate) : new Date();
      txList.push({
        id: `reg-${r._id}`,
        name: r.studentName || 'Student Registration',
        type: 'Registration Fee',
        date: date,
        method: isPending ? 'Pending Cleared' : 'Official Receipt',
        amount: Number(r.totalFee) || 0,
        isPending: isPending
      });
    });

    // Sort by date descending
    txList.sort((a, b) => b.date - a.date);

    return {
      pendingCount,
      transactions: txList.slice(0, 5)
    };
  }, [statistics]);

  return (
    <section className="finance-overview-section" aria-label="Finance Overview">
      {/* SECTION HEADER */}
      <div className="finance-section-header">
        <div className="finance-header-left">
          <h2 className="metrics-section-title">Finance Overview</h2>
          <p className="finance-section-subtitle">Revenue, expenses and net income</p>
        </div>

        <div className="finance-header-right">
          {/* Period Dropdown */}
          <div className="finance-period-selector">
            <select
              id="financePeriodDropdown"
              className="finance-period-dropdown"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              aria-label="Filter finance overview by period"
            >
              <option value="last_6_months">Last 6 months</option>
              <option value="last_3_months">Last 3 months</option>
              <option value="this_month">This month</option>
              <option value="all_time">All Time</option>
            </select>
          </div>

          {/* View Full Report Link */}
          <button
            type="button"
            className="finance-full-report-link"
            onClick={() => navigate('/admin/income')}
            title="View complete finance statement in Income Overview"
          >
            <span>View full report</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* ERROR STATE */}
      {!loading && error && (
        <div className="finance-error-card">
          <AlertCircle size={20} className="finance-error-icon" />
          <div className="finance-error-content">
            <p className="finance-error-title">Unable to load finance overview</p>
            <p className="finance-error-msg">{error}</p>
          </div>
          <button
            type="button"
            className="finance-retry-btn"
            onClick={fetchFinanceData}
          >
            <RefreshCw size={14} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* ROW 1: 4 KPI CARDS */}
      <div className="finance-kpi-grid">
        {/* Card 1: Total Revenue (green) */}
        <div
          className="metric-card finance-kpi-card"
          tabIndex={0}
          role="region"
          aria-label="Total Revenue metric card"
          onMouseEnter={(e) =>
            showTooltip(e, {
              title: 'Total Revenue',
              description: 'Green indicates gross positive income. Cumulative revenue earned from class fees, registrations, and extra institutional income.',
              items: [{ color: '#22c55e', label: 'Gross Revenue:', value: formatMoney(kpiData.totalRevenue) }]
            })
          }
          onMouseMove={handleMouseMove}
          onMouseLeave={hideTooltip}
          onFocus={(e) =>
            showFocusTooltip(e, {
              title: 'Total Revenue',
              description: 'Green indicates gross positive income. Cumulative revenue earned from class fees, registrations, and extra institutional income.',
              items: [{ color: '#22c55e', label: 'Gross Revenue:', value: formatMoney(kpiData.totalRevenue) }]
            })
          }
          onBlur={hideTooltip}
        >
          <div className="metric-icon-badge badge-green">
            <BarChart3 size={20} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Total Revenue</p>
            {loading ? (
              <div className="finance-skeleton-val" />
            ) : (
              <p className="metric-value font-income">{formatMoney(kpiData.totalRevenue)}</p>
            )}
            <span className="finance-kpi-subline text-income">
              +8.4% vs last period
            </span>
          </div>
        </div>

        {/* Card 2: Total Expenses (red) */}
        <div
          className="metric-card finance-kpi-card"
          tabIndex={0}
          role="region"
          aria-label="Total Expenses metric card"
          onMouseEnter={(e) =>
            showTooltip(e, {
              title: 'Total Expenses',
              description: 'Red indicates financial outflow. Total direct operational expenditures and administrative costs logged across all categories.',
              items: [
                { color: '#ef4444', label: 'Logged Expenses:', value: formatMoney(kpiData.totalExpenses) },
                { color: '#f59e0b', label: 'Logged Items:', value: `${kpiData.expenseCount} items` }
              ]
            })
          }
          onMouseMove={handleMouseMove}
          onMouseLeave={hideTooltip}
          onFocus={(e) =>
            showFocusTooltip(e, {
              title: 'Total Expenses',
              description: 'Red indicates financial outflow. Total direct operational expenditures and administrative costs logged across all categories.',
              items: [
                { color: '#ef4444', label: 'Logged Expenses:', value: formatMoney(kpiData.totalExpenses) },
                { color: '#f59e0b', label: 'Logged Items:', value: `${kpiData.expenseCount} items` }
              ]
            })
          }
          onBlur={hideTooltip}
        >
          <div className="metric-icon-badge badge-red">
            <Receipt size={20} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Total Expenses</p>
            {loading ? (
              <div className="finance-skeleton-val" />
            ) : (
              <p className="metric-value font-expense">{formatMoney(kpiData.totalExpenses)}</p>
            )}
            <span className="finance-kpi-subline">
              {kpiData.expenseCount} items
            </span>
          </div>
        </div>

        {/* Card 3: Employee Salary (amber) */}
        <div
          className="metric-card finance-kpi-card"
          tabIndex={0}
          role="region"
          aria-label="Employee Salary metric card"
          onMouseEnter={(e) =>
            showTooltip(e, {
              title: 'Employee Salary',
              description: 'Amber denotes employee compensation. Total payroll disbursed to instructors, lecturers, and staff members.',
              items: [
                { color: '#f59e0b', label: 'Total Salary:', value: formatMoney(kpiData.totalSalary) },
                { color: '#38bdf8', label: 'Beneficiaries:', value: `${kpiData.salaryCount} employees` }
              ]
            })
          }
          onMouseMove={handleMouseMove}
          onMouseLeave={hideTooltip}
          onFocus={(e) =>
            showFocusTooltip(e, {
              title: 'Employee Salary',
              description: 'Amber denotes employee compensation. Total payroll disbursed to instructors, lecturers, and staff members.',
              items: [
                { color: '#f59e0b', label: 'Total Salary:', value: formatMoney(kpiData.totalSalary) },
                { color: '#38bdf8', label: 'Beneficiaries:', value: `${kpiData.salaryCount} employees` }
              ]
            })
          }
          onBlur={hideTooltip}
        >
          <div className="metric-icon-badge badge-amber">
            <Users size={20} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Employee Salary</p>
            {loading ? (
              <div className="finance-skeleton-val" />
            ) : (
              <p className="metric-value font-salary">{formatMoney(kpiData.totalSalary)}</p>
            )}
            <span className="finance-kpi-subline">
              {kpiData.salaryCount} employees
            </span>
          </div>
        </div>

        {/* Card 4: Net Income (green if positive, red if negative) */}
        <div
          className="metric-card finance-kpi-card"
          tabIndex={0}
          role="region"
          aria-label="Net Income metric card"
          onMouseEnter={(e) =>
            showTooltip(e, {
              title: 'Net Income',
              description: 'Formula: Total Revenue – Total Expenses – Employee Salary. Green indicates net operating profit; Red indicates net operational loss.',
              items: [
                {
                  color: kpiData.netIncome >= 0 ? '#22c55e' : '#ef4444',
                  label: 'Net Balance:',
                  value: formatMoney(kpiData.netIncome),
                  valueClass: kpiData.netIncome >= 0 ? 'text-income font-bold' : 'text-expense font-bold'
                }
              ]
            })
          }
          onMouseMove={handleMouseMove}
          onMouseLeave={hideTooltip}
          onFocus={(e) =>
            showFocusTooltip(e, {
              title: 'Net Income',
              description: 'Formula: Total Revenue – Total Expenses – Employee Salary. Green indicates net operating profit; Red indicates net operational loss.',
              items: [
                {
                  color: kpiData.netIncome >= 0 ? '#22c55e' : '#ef4444',
                  label: 'Net Balance:',
                  value: formatMoney(kpiData.netIncome),
                  valueClass: kpiData.netIncome >= 0 ? 'text-income font-bold' : 'text-expense font-bold'
                }
              ]
            })
          }
          onBlur={hideTooltip}
        >
          <div className={`metric-icon-badge ${kpiData.netIncome >= 0 ? 'badge-green' : 'badge-red'}`}>
            {kpiData.netIncome >= 0 ? (
              <TrendingUp size={20} />
            ) : (
              <TrendingDown size={20} />
            )}
          </div>
          <div className="metric-info">
            <p className="metric-label">Net Income</p>
            {loading ? (
              <div className="finance-skeleton-val" />
            ) : (
              <p className={`metric-value ${kpiData.netIncome >= 0 ? 'font-income' : 'font-expense'}`}>
                {formatMoney(kpiData.netIncome)}
              </p>
            )}
            <span className={`finance-kpi-subline ${kpiData.netIncome >= 0 ? 'text-income' : 'text-expense'}`}>
              {kpiData.netIncome >= 0 ? 'Profit this period' : 'Loss this period'}
            </span>
          </div>
        </div>
      </div>

      {/* ROW 2: BAR CHART (2/3) + DONUT CHART (1/3) */}
      <div className="finance-row-2-grid">
        {/* Left Card: Grouped Bar Chart (Revenue vs Expenses) */}
        <div className="dashboard-panel finance-chart-panel">
          <div className="panel-header finance-panel-header">
            <div>
              <h3 className="panel-title">Revenue vs Expenses</h3>
              <p className="panel-subtitle">Monthly financial performance &amp; expenditure</p>
            </div>

            {/* Custom Legend Above Chart */}
            <div className="finance-chart-legend">
              <div
                className={`chart-legend-item ${hiddenSeries.revenue ? 'series-hidden' : ''} ${hoveredSeries === 'revenue' ? 'legend-active' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Toggle Revenue series"
                onClick={() => setHiddenSeries((prev) => ({ ...prev, revenue: !prev.revenue }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setHiddenSeries((prev) => ({ ...prev, revenue: !prev.revenue }));
                  }
                }}
                onMouseEnter={(e) => {
                  setHoveredSeries('revenue');
                  showTooltip(e, {
                    title: 'Revenue (Blue)',
                    description: 'Money received from student payments and extra income',
                    items: [
                      {
                        color: '#6D28D9',
                        label: 'Series Status:',
                        value: hiddenSeries.revenue ? 'Hidden (Click to show)' : 'Visible (Click to hide)'
                      }
                    ]
                  });
                }}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => {
                  setHoveredSeries(null);
                  hideTooltip();
                }}
                onFocus={(e) => {
                  setHoveredSeries('revenue');
                  showFocusTooltip(e, {
                    title: 'Revenue (Blue)',
                    description: 'Money received from student payments and extra income',
                    items: [
                      {
                        color: '#6D28D9',
                        label: 'Series Status:',
                        value: hiddenSeries.revenue ? 'Hidden (Press Enter to show)' : 'Visible (Press Enter to hide)'
                      }
                    ]
                  });
                }}
                onBlur={() => {
                  setHoveredSeries(null);
                  hideTooltip();
                }}
              >
                <span className="legend-dot dot-revenue" />
                <span className="chart-legend-text">Revenue</span>
              </div>

              <div
                className={`chart-legend-item ${hiddenSeries.expense ? 'series-hidden' : ''} ${hoveredSeries === 'expense' ? 'legend-active' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Toggle Expenses and Salary series"
                onClick={() => setHiddenSeries((prev) => ({ ...prev, expense: !prev.expense }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setHiddenSeries((prev) => ({ ...prev, expense: !prev.expense }));
                  }
                }}
                onMouseEnter={(e) => {
                  setHoveredSeries('expense');
                  showTooltip(e, {
                    title: 'Expenses + Salary (Red)',
                    description: 'Operational costs plus employee salaries',
                    items: [
                      {
                        color: '#ef4444',
                        label: 'Series Status:',
                        value: hiddenSeries.expense ? 'Hidden (Click to show)' : 'Visible (Click to hide)'
                      }
                    ]
                  });
                }}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => {
                  setHoveredSeries(null);
                  hideTooltip();
                }}
                onFocus={(e) => {
                  setHoveredSeries('expense');
                  showFocusTooltip(e, {
                    title: 'Expenses + Salary (Red)',
                    description: 'Operational costs plus employee salaries',
                    items: [
                      {
                        color: '#ef4444',
                        label: 'Series Status:',
                        value: hiddenSeries.expense ? 'Hidden (Press Enter to show)' : 'Visible (Press Enter to hide)'
                      }
                    ]
                  });
                }}
                onBlur={() => {
                  setHoveredSeries(null);
                  hideTooltip();
                }}
              >
                <span className="legend-dot dot-expense" />
                <span className="chart-legend-text">Expenses + Salary</span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="finance-chart-skeleton">
              <div className="skeleton-bar-line" />
              <div className="skeleton-bar-line" />
              <div className="skeleton-bar-line" />
            </div>
          ) : monthlyChartData.length === 0 ? (
            <div className="empty-state">
              <p>No monthly financial records found for this period.</p>
            </div>
          ) : (
            <div className="finance-bar-chart-container">
              {/* Y-Axis Labels */}
              <div className="chart-y-axis">
                <span>{formatCompactNumber(chartMaxY)}</span>
                <span>{formatCompactNumber(chartMaxY * 0.66)}</span>
                <span>{formatCompactNumber(chartMaxY * 0.33)}</span>
                <span>0</span>
              </div>

              {/* Chart Grid & Bars Area */}
              <div className="chart-bars-viewport">
                {/* 3 Horizontal Gridlines Only */}
                <div className="chart-gridline gridline-top" />
                <div className="chart-gridline gridline-mid" />
                <div className="chart-gridline gridline-low" />
                <div className="chart-gridline gridline-bottom" />

                {/* Bars per Month */}
                <div className="chart-bars-row">
                  {monthlyChartData.map((d, index) => {
                    const isMonthHovered = hoveredMonthKey === d.monthKey;
                    const isRevHidden = hiddenSeries.revenue;
                    const isExpHidden = hiddenSeries.expense;

                    const revHeightPct = isRevHidden ? 0 : Math.min(100, Math.max(3, (d.revenue / chartMaxY) * 100));
                    const expHeightPct = isExpHidden ? 0 : Math.min(100, Math.max(3, (d.expensesAndSalary / chartMaxY) * 100));

                    const net = d.revenue - d.expensesAndSalary;

                    const monthFaded = hoveredMonthKey && hoveredMonthKey !== d.monthKey;
                    const revFaded = isRevHidden || monthFaded || (hoveredSeries === 'expense') || (hoveredBarId && hoveredBarId !== `${d.monthKey}-rev`);
                    const expFaded = isExpHidden || monthFaded || (hoveredSeries === 'revenue') || (hoveredBarId && hoveredBarId !== `${d.monthKey}-exp`);

                    const revHighlighted = hoveredSeries === 'revenue' || hoveredBarId === `${d.monthKey}-rev` || isMonthHovered;
                    const expHighlighted = hoveredSeries === 'expense' || hoveredBarId === `${d.monthKey}-exp` || isMonthHovered;

                    const monthTooltipData = {
                      title: `${d.monthKey}`,
                      items: [
                        { color: '#6D28D9', label: 'Revenue:', value: formatMoney(d.revenue) },
                        { color: '#ef4444', label: 'Expenses + Salary:', value: formatMoney(d.expensesAndSalary) },
                        {
                          color: net >= 0 ? '#22c55e' : '#ef4444',
                          label: 'Net:',
                          value: (net < 0 ? `-LKR ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(net))}` : `LKR ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(net)}`),
                          valueClass: net >= 0 ? 'text-income font-bold' : 'text-expense font-bold'
                        }
                      ]
                    };

                    return (
                      <div
                        key={d.monthKey || index}
                        className={`chart-month-group ${isMonthHovered ? 'month-hovered' : ''}`}
                        tabIndex={0}
                        role="group"
                        aria-label={`${d.monthKey}: Revenue ${formatMoney(d.revenue)}, Expenses ${formatMoney(d.expensesAndSalary)}, Net ${formatMoney(net)}`}
                        onMouseEnter={(e) => {
                          setHoveredMonthKey(d.monthKey);
                          showTooltip(e, monthTooltipData);
                        }}
                        onMouseMove={handleMouseMove}
                        onMouseLeave={() => {
                          setHoveredMonthKey(null);
                          setHoveredBarId(null);
                          hideTooltip();
                        }}
                        onFocus={(e) => {
                          setHoveredMonthKey(d.monthKey);
                          showFocusTooltip(e, monthTooltipData);
                        }}
                        onBlur={() => {
                          setHoveredMonthKey(null);
                          hideTooltip();
                        }}
                      >
                        <div className="chart-bars-pair">
                          {/* Bar 1: Revenue (#0369A1) */}
                          <div
                            className={`chart-bar bar-revenue ${revHighlighted ? 'bar-highlighted' : ''}`}
                            style={{
                              height: `${revHeightPct}%`,
                              opacity: revFaded ? 0.35 : 1,
                              transform: hoveredBarId === `${d.monthKey}-rev` ? 'scaleY(1.04)' : undefined,
                              visibility: isRevHidden ? 'hidden' : 'visible'
                            }}
                            onMouseEnter={(e) => {
                              e.stopPropagation();
                              setHoveredMonthKey(d.monthKey);
                              setHoveredBarId(`${d.monthKey}-rev`);
                              showTooltip(e, monthTooltipData);
                            }}
                            onMouseLeave={() => setHoveredBarId(null)}
                          />

                          {/* Bar 2: Expenses + Salary (Red #ef4444) */}
                          <div
                            className={`chart-bar bar-expense ${expHighlighted ? 'bar-highlighted' : ''}`}
                            style={{
                              height: `${expHeightPct}%`,
                              opacity: expFaded ? 0.35 : 1,
                              transform: hoveredBarId === `${d.monthKey}-exp` ? 'scaleY(1.04)' : undefined,
                              visibility: isExpHidden ? 'hidden' : 'visible'
                            }}
                            onMouseEnter={(e) => {
                              e.stopPropagation();
                              setHoveredMonthKey(d.monthKey);
                              setHoveredBarId(`${d.monthKey}-exp`);
                              showTooltip(e, monthTooltipData);
                            }}
                            onMouseLeave={() => setHoveredBarId(null)}
                          />
                        </div>
                        <span className="chart-month-label">{d.shortName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Card: Donut Chart for Income Sources */}
        <div className="dashboard-panel finance-donut-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Income Sources</h3>
              <p className="panel-subtitle">Revenue stream breakdown</p>
            </div>
            <button
              type="button"
              className="view-classes-link"
              onClick={() => navigate('/admin/income')}
              title="View all income streams in Income Overview"
            >
              View All
              <ChevronRight size={14} />
            </button>
          </div>

          {loading ? (
            <div className="finance-donut-skeleton">
              <div className="skeleton-donut-circle" />
            </div>
          ) : incomeSources.total === 0 ? (
            <div className="empty-state">
              <p>No income source transactions recorded yet.</p>
            </div>
          ) : (
            <div className="top-courses-content finance-donut-content">
              {/* Donut Chart with SVG and interactive hover */}
              <div
                className="donut-chart-wrapper"
                onMouseLeave={() => setHoveredSource(null)}
              >
                <div className="top-courses-donut-chart">
                  <svg
                    className="donut-svg"
                    viewBox="0 0 160 160"
                    width="160"
                    height="160"
                    aria-label="Income Sources Donut Chart"
                  >
                    {incomeSources.items.filter((s) => s.amount > 0).map((src) => {
                      const isHovered = hoveredSource && hoveredSource.id === src.id;
                      const isHidden = !!hiddenSources[src.id];
                      return (
                        <circle
                          key={src.id}
                          cx="80"
                          cy="80"
                          r="52"
                          fill="transparent"
                          stroke={src.color}
                          strokeWidth={isHovered ? 26 : 20}
                          strokeDasharray={`${src.strokeLength} ${src.circumference}`}
                          strokeDashoffset={-src.offset}
                          transform="rotate(-90 80 80)"
                          className="donut-slice-circle"
                          style={{
                            cursor: 'pointer',
                            transition: 'stroke-width 0.2s ease, opacity 0.2s ease, filter 0.2s ease',
                            opacity: isHidden ? 0.1 : (hoveredSource ? (isHovered ? 1 : 0.4) : 1),
                            filter: isHovered ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))' : 'none'
                          }}
                          onMouseEnter={(e) => {
                            setHoveredSource(src);
                            showTooltip(e, {
                              title: src.label,
                              items: [
                                {
                                  color: src.color,
                                  label: `${src.label}:`,
                                  value: `${formatMoney(src.amount)} (${src.percentage.toFixed(1)}%)`
                                }
                              ]
                            });
                          }}
                          onMouseMove={handleMouseMove}
                          onMouseLeave={() => {
                            setHoveredSource(null);
                            hideTooltip();
                          }}
                        />
                      );
                    })}
                  </svg>

                  <div className="top-courses-donut-inner">
                    <span className="donut-center-label" title={hoveredSource ? hoveredSource.label : 'TOTAL'}>
                      {hoveredSource ? (hoveredSource.label.length > 9 ? `${hoveredSource.label.slice(0, 8)}…` : hoveredSource.label) : 'TOTAL'}
                    </span>
                    <span className="donut-center-amount" title={hoveredSource ? formatMoney(hoveredSource.amount) : formatMoney(incomeSources.activeTotal || incomeSources.total)}>
                      {hoveredSource ? formatMoney(hoveredSource.amount) : formatMoney(incomeSources.activeTotal || incomeSources.total)}
                    </span>
                    {hoveredSource && (
                      <span className="donut-center-pct">
                        {hoveredSource.percentage.toFixed(1)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Legend with Percentage */}
              <div className="top-courses-legend finance-sources-legend">
                {incomeSources.items.map((src) => {
                  const isHovered = hoveredSource && hoveredSource.id === src.id;
                  const isHidden = !!hiddenSources[src.id];
                  return (
                    <div
                      key={src.id}
                      className={`top-course-legend-item finance-source-item ${isHovered ? 'item-hovered' : ''} ${isHidden ? 'series-hidden' : ''}`}
                      tabIndex={0}
                      role="button"
                      aria-label={`${src.label}: ${formatMoney(src.amount)} (${src.percentage.toFixed(1)}%)`}
                      onMouseEnter={(e) => {
                        setHoveredSource(src);
                        showTooltip(e, {
                          title: src.label,
                          description: getSourceDesc(src.id),
                          items: [
                            { color: src.color, label: 'Total Value:', value: `${formatMoney(src.amount)} (${src.percentage.toFixed(1)}%)` },
                            { color: '#5D6B82', label: 'Visibility:', value: isHidden ? 'Hidden (Click to show)' : 'Visible (Click to hide)' }
                          ]
                        });
                      }}
                      onMouseMove={handleMouseMove}
                      onMouseLeave={() => {
                        setHoveredSource(null);
                        hideTooltip();
                      }}
                      onFocus={(e) => {
                        setHoveredSource(src);
                        showFocusTooltip(e, {
                          title: src.label,
                          description: getSourceDesc(src.id),
                          items: [
                            { color: src.color, label: 'Total Value:', value: `${formatMoney(src.amount)} (${src.percentage.toFixed(1)}%)` },
                            { color: '#5D6B82', label: 'Visibility:', value: isHidden ? 'Hidden (Press Enter to show)' : 'Visible (Press Enter to hide)' }
                          ]
                        });
                      }}
                      onBlur={() => {
                        setHoveredSource(null);
                        hideTooltip();
                      }}
                      onClick={() => setHiddenSources((prev) => ({ ...prev, [src.id]: !prev[src.id] }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setHiddenSources((prev) => ({ ...prev, [src.id]: !prev[src.id] }));
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: src.color }}
                      />
                      <div className="legend-details">
                        <p className="legend-course-name">{src.label}</p>
                        <p className="legend-enrollment-count">
                          {formatMoney(src.amount)} ({src.percentage.toFixed(1)}%)
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ROW 3: EXPENSE BREAKDOWN (1/2) + RECENT & PENDING (1/2) */}
      <div className="finance-row-3-grid">
        {/* Left: Expense Breakdown */}
        <div className="dashboard-panel finance-breakdown-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Expense Breakdown</h3>
              <p className="panel-subtitle">Category distribution of institutional expenditure</p>
            </div>
            <button
              type="button"
              className="view-classes-link"
              onClick={() => navigate('/admin/expenses')}
              title="View all expense entries in Expenses page"
            >
              View All
              <ChevronRight size={14} />
            </button>
          </div>

          {loading ? (
            <div className="finance-list-skeleton">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : expenseBreakdown.length === 0 ? (
            <div className="empty-state">
              <p>No expenses logged for the selected period.</p>
            </div>
          ) : (
            <div className="finance-expense-list">
              {expenseBreakdown.map((exp, idx) => {
                const isHovered = hoveredExpenseIdx === idx;
                const isOtherFaded = hoveredExpenseIdx !== null && hoveredExpenseIdx !== idx;
                return (
                  <div
                    key={idx}
                    className={`finance-expense-row ${isHovered ? 'expense-row-hovered' : ''}`}
                    style={{
                      opacity: isOtherFaded ? 0.45 : 1,
                      transition: 'opacity 0.2s ease, transform 0.2s ease',
                      cursor: 'pointer'
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${exp.type}: ${formatMoney(exp.amount)} (${exp.percentage.toFixed(1)}% of total expenses)`}
                    onMouseEnter={(e) => {
                      setHoveredExpenseIdx(idx);
                      showTooltip(e, {
                        title: exp.type,
                        description: 'Institutional expenditure breakdown category.',
                        items: [
                          { color: '#ef4444', label: 'Total Amount:', value: formatMoney(exp.amount) },
                          { color: '#f59e0b', label: 'Share of Expenses:', value: `${exp.percentage.toFixed(1)}%` }
                        ]
                      });
                    }}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => {
                      setHoveredExpenseIdx(null);
                      hideTooltip();
                    }}
                    onFocus={(e) => {
                      setHoveredExpenseIdx(idx);
                      showFocusTooltip(e, {
                        title: exp.type,
                        description: 'Institutional expenditure breakdown category.',
                        items: [
                          { color: '#ef4444', label: 'Total Amount:', value: formatMoney(exp.amount) },
                          { color: '#f59e0b', label: 'Share of Expenses:', value: `${exp.percentage.toFixed(1)}%` }
                        ]
                      });
                    }}
                    onBlur={() => {
                      setHoveredExpenseIdx(null);
                      hideTooltip();
                    }}
                  >
                    <div className="expense-row-header">
                      <div className="expense-name-wrap">
                        <span className="expense-bullet-dot" />
                        <span className="expense-name">{exp.type}</span>
                      </div>
                      <div className="expense-amount-wrap">
                        <span className="expense-amount font-expense">
                          {formatMoney(exp.amount)}
                        </span>
                        <span className="expense-pct">({exp.percentage.toFixed(1)}%)</span>
                      </div>
                    </div>

                    {/* Thin Progress Bar */}
                    <div className="expense-progress-track">
                      <div
                        className="expense-progress-fill"
                        style={{ width: `${Math.min(100, Math.max(2, exp.percentage))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Recent & Pending */}
        <div className="dashboard-panel finance-recent-panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Recent &amp; Pending</h3>
              <p className="panel-subtitle">Latest revenue entries &amp; fee clearances</p>
            </div>

            {/* Amber Badge with Pending Count */}
            <span className="finance-pending-badge">
              {recentAndPending.pendingCount} Pending
            </span>
          </div>

          {loading ? (
            <div className="finance-list-skeleton">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : recentAndPending.transactions.length === 0 ? (
            <div className="empty-state">
              <p>No recent or pending transactions available.</p>
            </div>
          ) : (
            <div className="finance-transactions-list">
              {recentAndPending.transactions.map((tx) => (
                <div key={tx.id} className="top-course-legend-item finance-tx-row">
                  <div className="finance-tx-info">
                    <p className="legend-course-name finance-tx-name">
                      {tx.name} <span className="finance-tx-type">• {tx.type}</span>
                    </p>
                    <p className="legend-enrollment-count finance-tx-meta">
                      {tx.date.toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })} • {tx.method}
                    </p>
                  </div>

                  <div className="finance-tx-amount-col">
                    {tx.isPending ? (
                      <span className="finance-tx-pending-val font-pending">
                        {formatMoney(tx.amount)}
                        <span className="pending-tag">Pending</span>
                      </span>
                    ) : (
                      <span className="finance-tx-cleared-val font-income">
                        +{formatMoney(tx.amount)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FLOATING HOVER & FOCUS TOOLTIP (View-port bounded) */}
      {floatingTooltip.visible && (
        <div
          className="chart-floating-tooltip"
          style={{
            left: `${floatingTooltip.x}px`,
            top: `${floatingTooltip.y}px`
          }}
          role="tooltip"
        >
          {floatingTooltip.title && (
            <div className="cft-title">{floatingTooltip.title}</div>
          )}
          {floatingTooltip.description && (
            <div className="cft-desc">{floatingTooltip.description}</div>
          )}
          {floatingTooltip.items && floatingTooltip.items.length > 0 && (
            <div className="cft-items-list">
              {floatingTooltip.items.map((item, idx) => (
                <div key={idx} className="cft-row">
                  {item.color && (
                    <span
                      className="cft-color-square"
                      style={{ backgroundColor: item.color }}
                    />
                  )}
                  <span className="cft-label">{item.label}</span>
                  {item.value !== undefined && (
                    <span className={`cft-value ${item.valueClass || ''}`}>
                      {item.value}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default FinanceOverview;
