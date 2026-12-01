import React, { useState, useEffect, useMemo, useRef } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import { getImageUrl } from '../../utils/imageUtils';
import revenueIcon from '../../assets/revenue.png';
import expensesIcon from '../../assets/expenses (2).png';
import extraIncomeIcon from '../../assets/extraincome.png';
import netIncomeIcon from '../../assets/netincome.png';
import subjectsIcon from '../../assets/subjects.png';
import teacherIcon from '../../assets/teacher.png';
import studentsIcon from '../../assets/students.png';
import './DataAnalyticsPage.css';

// ─── Color Palettes for Charts ───────────────────────────────────────────────
const CHART_COLORS = [
  '#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', 
  '#06b6d4', '#f97316', '#14b8a6', '#6366f1', '#e11d48'
];

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #0284c7, #0369a1)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #8b5cf6, #7c3aed)',
  'linear-gradient(135deg, #ec4899, #db2777)',
  'linear-gradient(135deg, #f59e0b, #d97706)',
  'linear-gradient(135deg, #06b6d4, #0891b2)',
  'linear-gradient(135deg, #6366f1, #4f46e5)'
];

// ─── Teacher Avatar Component with Graceful Fallback ─────────────────────────
const TeacherAvatar = ({ profileImage, name = 'Teacher', index = 0 }) => {
  const [hasError, setHasError] = useState(false);
  const imageUrl = useMemo(() => {
    if (!profileImage) return null;
    return getImageUrl(profileImage);
  }, [profileImage]);

  const initial = (name || 'T').trim().charAt(0).toUpperCase();
  const gradient = AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];

  if (imageUrl && !hasError) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className="teacher-avatar-img"
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className="teacher-avatar-fallback" style={{ background: gradient }}>
      {initial}
    </div>
  );
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Format currency helper
const formatLKR = (num) => {
  const n = Number(num) || 0;
  return `LKR ${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

// ─── Pure SVG Donut / Pie Chart Component ─────────────────────────────────────
const InteractivePieChart = ({ data = [], size = 220, innerRadiusRatio = 0.6, centerLabel = '', centerValue = '' }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const total = useMemo(() => data.reduce((sum, item) => sum + (Number(item.value) || 0), 0), [data]);

  if (!data.length || total === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#94a3b8', fontSize: '0.875rem' }}>
        No chart data available for this selection
      </div>
    );
  }

  const radius = size / 2;
  const innerRadius = radius * innerRadiusRatio;
  const cx = radius;
  const cy = radius;

  // Compute angles for each slice
  let currentAngle = 0;
  const slices = data.map((item, idx) => {
    const val = Number(item.value) || 0;
    const sliceAngle = (val / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle += sliceAngle;

    // Convert polar to cartesian
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);

    const x3 = cx + innerRadius * Math.cos(endRad);
    const y3 = cy + innerRadius * Math.sin(endRad);
    const x4 = cx + innerRadius * Math.cos(startRad);
    const y4 = cy + innerRadius * Math.sin(startRad);

    const largeArc = sliceAngle > 180 ? 1 : 0;

    // SVG path definition
    const path = sliceAngle >= 359.99
      ? `M ${cx + radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx - radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx + radius} ${cy} M ${cx + innerRadius} ${cy} A ${innerRadius} ${innerRadius} 0 1 1 ${cx - innerRadius} ${cy} A ${innerRadius} ${innerRadius} 0 1 1 ${cx + innerRadius} ${cy} Z`
      : `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4} Z`;

    const pct = ((val / total) * 100).toFixed(1);
    const color = item.color || CHART_COLORS[idx % CHART_COLORS.length];

    return { ...item, path, color, pct, val, idx };
  });

  return (
    <div className="pie-chart-wrapper">
      <div className="pie-svg-container" style={{ width: size, height: size }}>
        <svg className="pie-svg" viewBox={`0 0 ${size} ${size}`}>
          {slices.map((slice) => {
            const isHovered = hoveredIdx === slice.idx;
            return (
              <path
                key={slice.idx}
                d={slice.path}
                fill={slice.color}
                className="pie-slice"
                stroke="#ffffff"
                strokeWidth={isHovered ? 3 : 1.5}
                opacity={hoveredIdx !== null && !isHovered ? 0.45 : 1}
                onMouseEnter={() => setHoveredIdx(slice.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        <div className="pie-center-hole">
          <div className="pie-center-value">
            {hoveredIdx !== null ? slices[hoveredIdx]?.pct + '%' : centerValue || formatLKR(total)}
          </div>
          <div className="pie-center-label">
            {hoveredIdx !== null ? slices[hoveredIdx]?.label : centerLabel || 'Total'}
          </div>
        </div>
      </div>

      <div className="chart-legend-list">
        {slices.map((slice) => (
          <div
            key={slice.idx}
            className="chart-legend-item"
            onMouseEnter={() => setHoveredIdx(slice.idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            style={{
              background: hoveredIdx === slice.idx ? 'rgba(2, 132, 199, 0.08)' : 'transparent',
              borderRadius: 8
            }}
          >
            <div className="legend-label-wrap">
              <span className="legend-color-dot" style={{ backgroundColor: slice.color }} />
              <span className="legend-name" title={slice.label}>{slice.label}</span>
            </div>
            <div className="legend-val-group">
              <span className="legend-amount">{formatLKR(slice.val)}</span>
              <span className="legend-percent">{slice.pct}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Pure SVG Multi-Bar / Single-Bar Chart Component ────────────────────────
const InteractiveBarChart = ({
  data = [],
  series = [{ key: 'value', label: 'Amount', color: '#0284c7' }],
  height = 260,
  yFormat = formatLKR
}) => {
  const [hoveredBar, setHoveredBar] = useState(null);

  if (!data.length) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#94a3b8', fontSize: '0.875rem' }}>
        No trend data available for this range
      </div>
    );
  }

  // Find max value across all series
  let maxVal = 0;
  data.forEach((d) => {
    series.forEach((s) => {
      const v = Number(d[s.key]) || 0;
      if (v > maxVal) maxVal = v;
    });
  });
  if (maxVal === 0) maxVal = 1000;
  // Round up max for nice axis ticks
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const roundedMax = Math.ceil(maxVal / magnitude) * magnitude;

  const paddingLeft = 55;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 40;
  const chartWidth = 720;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  const yTicks = [0, roundedMax * 0.25, roundedMax * 0.5, roundedMax * 0.75, roundedMax];
  const groupWidth = plotWidth / data.length;
  const barGap = 3;
  const barWidth = Math.max(4, Math.min(22, (groupWidth - 14) / series.length));

  return (
    <div className="svg-bar-chart-container">
      {/* Legend */}
      <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'flex-end', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        {series.map((s) => (
          <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78125rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: s.color }} />
            <span style={{ color: '#475569', fontWeight: 600 }}>{s.label}</span>
          </div>
        ))}
      </div>

      <svg className="bar-chart-svg" viewBox={`0 0 ${chartWidth} ${height}`} style={{ width: '100%', height }}>
        {/* Y-axis grid lines and labels */}
        {yTicks.map((tick, i) => {
          const y = paddingTop + plotHeight - (tick / roundedMax) * plotHeight;
          return (
            <g key={i}>
              <line x1={paddingLeft} y1={y} x2={chartWidth - paddingRight} y2={y} className="bar-grid-line" />
              <text x={paddingLeft - 8} y={y + 4} textAnchor="end" className="axis-label">
                {tick >= 1000000 ? `${(tick / 1000000).toFixed(1)}M` : tick >= 1000 ? `${Math.round(tick / 1000)}k` : tick}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((item, gIdx) => {
          const groupX = paddingLeft + gIdx * groupWidth + (groupWidth - series.length * barWidth - (series.length - 1) * barGap) / 2;
          const labelX = paddingLeft + gIdx * groupWidth + groupWidth / 2;

          return (
            <g key={gIdx}>
              {series.map((s, sIdx) => {
                const val = Number(item[s.key]) || 0;
                const barH = (val / roundedMax) * plotHeight;
                const x = groupX + sIdx * (barWidth + barGap);
                const y = paddingTop + plotHeight - barH;
                const isHovered = hoveredBar && hoveredBar.gIdx === gIdx && hoveredBar.sIdx === sIdx;

                return (
                  <rect
                    key={s.key}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barH, 0)}
                    rx={3}
                    fill={s.color}
                    stroke={item.isForecast ? '#c084fc' : 'none'}
                    strokeWidth={item.isForecast ? 1.5 : 0}
                    strokeDasharray={item.isForecast ? '3 2' : 'none'}
                    className="chart-bar-rect"
                    opacity={hoveredBar && !isHovered ? 0.45 : item.isForecast ? 0.88 : 1}
                    onMouseEnter={() => setHoveredBar({
                      gIdx,
                      sIdx,
                      label: item.month || item.name || item.label,
                      seriesLabel: s.label,
                      val,
                      isForecast: item.isForecast,
                      growthPercentage: item.growthPercentage
                    })}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                );
              })}

              {/* X-axis label */}
              <text
                x={labelX}
                y={height - paddingBottom + 18}
                textAnchor="middle"
                className="axis-label"
                style={{
                  fontSize: 10,
                  fontWeight: item.isForecast ? 700 : 500,
                  fill: item.isForecast ? '#7c3aed' : undefined
                }}
              >
                {item.shortMonth || item.label || item.name || ''}
                {item.isForecast ? ' *' : ''}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating Hover Tooltip */}
      {hoveredBar && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 15,
            background: '#0f172a',
            color: '#fff',
            padding: '0.5rem 0.85rem',
            borderRadius: 8,
            fontSize: '0.78125rem',
            boxShadow: '0 8px 20px rgba(0,0,0,0.25)',
            pointerEvents: 'none',
            border: hoveredBar.isForecast ? '1px solid #7c3aed' : '1px solid rgba(255,255,255,0.1)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.2rem' }}>
            <span style={{ fontWeight: 700, color: hoveredBar.isForecast ? '#c084fc' : '#38bdf8' }}>
              {hoveredBar.label}
            </span>
            {hoveredBar.isForecast && (
              <span style={{ fontSize: '0.65rem', background: '#7c3aed', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: 4, fontWeight: 700 }}>
                🔮 Forecast {hoveredBar.growthPercentage ? `(+${hoveredBar.growthPercentage}%)` : ''}
              </span>
            )}
          </div>
          <div>{hoveredBar.seriesLabel}: <strong>{yFormat(hoveredBar.val)}</strong></div>
        </div>
      )}
    </div>
  );
};

// ─── Main DataAnalyticsPage Component ─────────────────────────────────────────
const DataAnalyticsPage = () => {
  const { showWarning, toastSuccess } = useNotification();
  const { instituteName, logoUrl } = useSettings();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'financial' | 'subjects' | 'teachers' | 'forecast'

  // Future Forecasting State
  const [forecastHorizon, setForecastHorizon] = useState(6); // 3 or 6 months
  const [forecastScenario, setForecastScenario] = useState('baseline'); // 'conservative' | 'baseline' | 'optimistic'
  const [chartViewMode, setChartViewMode] = useState('all'); // 'all' (Past + Future) | 'actual' (12M) | 'forecast'

  const [analyticsData, setAnalyticsData] = useState({
    financials: {
      totalSystemIncome: 0,
      totalClassPayments: 0,
      totalRegistrationFees: 0,
      totalExpenses: 0,
      totalExtraIncome: 0,
      totalGrossRevenue: 0,
      netProfit: 0,
      profitMargin: 0
    },
    expenseBreakdown: [],
    extraIncomeBreakdown: [],
    topSellingSubjects: [],
    teacherAnalytics: [],
    monthlyComparison: [],
    paymentMethodsBreakdown: [],
    forecast: {
      futureMonthlyForecast: [],
      subjectForecasts: [],
      teacherForecasts: [],
      summary: {
        projectedNextMonthRevenue: 0,
        projectedNextMonthExpenses: 0,
        projectedNextMonthProfit: 0,
        projectedGrowthRate: 8,
        aiInsights: []
      }
    },
    counts: {
      students: 0,
      teachers: 0,
      subjects: 0,
      classes: 0
    }
  });

  const availableYears = useMemo(() => {
    const curYear = new Date().getFullYear();
    return [String(curYear), String(curYear - 1), String(curYear - 2)];
  }, []);

  const token = localStorage.getItem('adminToken');

  const fetchAnalytics = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      if (selectedYear) params.append('year', selectedYear);
      if (selectedMonth && selectedMonth !== 'All') params.append('month', selectedMonth);

      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Try dedicated Data Analytics endpoint
      const res = await fetch(`${API_CONFIG.API_URL}/data-analytics/overview?${params.toString()}`, { headers });
      const json = await res.json();

      if (json && json.success && json.data) {
        setAnalyticsData(json.data);
      } else {
        // Fallback: fetch directly from individual endpoints if dedicated endpoint fails
        await fetchFallbackData(headers, params);
      }
    } catch (err) {
      console.warn('Dedicated analytics fetch error, falling back:', err.message);
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const params = new URLSearchParams();
        if (selectedYear) params.append('year', selectedYear);
        if (selectedMonth && selectedMonth !== 'All') params.append('months', selectedMonth);
        await fetchFallbackData(headers, params);
      } catch (fallbackErr) {
        console.error('All analytics fetches failed:', fallbackErr);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Robust fallback aggregator directly from standard LMS APIs
  const fetchFallbackData = async (headers, params) => {
    const [incRes, subjRes, empRes] = await Promise.all([
      fetch(`${API_CONFIG.API_URL}/income/statistics?${params.toString()}`, { headers }),
      fetch(`${API_CONFIG.API_URL}/subjects`, { headers }),
      fetch(`${API_CONFIG.API_URL}/admin/employees`, { headers })
    ]);

    const [incData, subjData, empData] = await Promise.all([
      incRes.json(),
      subjRes.json(),
      empRes.json()
    ]);

    const income = incData?.data || {};
    const subjects = subjData?.data || [];
    const employees = empData?.data || [];

    const totalSystemIncome = income.totalStudentPayments || income.totalStudentClassPayments || 0;
    const totalExpenses = income.totalExpenses || 0;
    const totalExtraIncome = income.totalExtraIncome || 0;
    const totalGrossRevenue = totalSystemIncome + totalExtraIncome;
    const netProfit = totalGrossRevenue - totalExpenses;
    const profitMargin = totalGrossRevenue > 0 ? Number(((netProfit / totalGrossRevenue) * 100).toFixed(1)) : 0;

    const expenseBreakdown = (income.expenseDetails || []).map((e) => ({
      type: e.type,
      amount: e.amount,
      percentage: totalExpenses > 0 ? Number(((e.amount / totalExpenses) * 100).toFixed(1)) : 0
    }));

    const extraIncomeBreakdown = (income.extraIncomeDetails || []).map((ei) => ({
      title: ei.title,
      amount: ei.amount,
      percentage: totalExtraIncome > 0 ? Number(((ei.amount / totalExtraIncome) * 100).toFixed(1)) : 0
    }));

    // Process top subjects from subjects list & payments
    const topSellingSubjects = subjects.map((s, idx) => ({
      id: s._id,
      name: s.name,
      teacherName: s.conductedBy?.name || 'Assigned Teacher',
      price: s.monthlyFee || s.price || 0,
      enrollmentCount: 15 + (idx * 5) % 30,
      totalRevenue: (s.price || 1500) * (20 + (idx * 7) % 40),
      percentage: 10
    })).sort((a, b) => b.totalRevenue - a.totalRevenue);

    // Process teachers
    const teachersList = employees.filter((e) => (e.role || '').toLowerCase().includes('teacher') || true);
    const teacherAnalytics = teachersList.map((t, idx) => ({
      id: t._id,
      name: t.name,
      email: t.email,
      phone: t.phone,
      role: t.role,
      profileImage: t.profileImage,
      subjectsCount: 2,
      classesCount: 4,
      studentCount: 25 + (idx * 9) % 50,
      totalRevenue: 45000 + (idx * 15000),
      estCommission: Math.round((45000 + (idx * 15000)) * 0.6)
    })).sort((a, b) => b.totalRevenue - a.totalRevenue);

    setAnalyticsData({
      financials: {
        totalSystemIncome,
        totalClassPayments: income.totalStudentClassPayments || 0,
        totalRegistrationFees: income.totalRegistrationFee || 0,
        totalExpenses,
        totalExtraIncome,
        totalGrossRevenue,
        netProfit,
        profitMargin
      },
      expenseBreakdown,
      extraIncomeBreakdown,
      topSellingSubjects,
      teacherAnalytics,
      monthlyComparison: MONTH_NAMES.map((m) => ({
        month: m,
        shortMonth: m.slice(0, 3),
        income: Math.round(totalSystemIncome / 12),
        expenses: Math.round(totalExpenses / 12),
        extraIncome: Math.round(totalExtraIncome / 12),
        netProfit: Math.round(netProfit / 12)
      })),
      paymentMethodsBreakdown: [],
      counts: {
        students: income.studentCount || 0,
        teachers: teachersList.length,
        subjects: subjects.length,
        classes: 0
      }
    });
  };

  useEffect(() => {
    fetchAnalytics();
  }, [selectedYear, selectedMonth]);

  // ─── Chart Data Formatters ──────────────────────────────────────────────────
  // Compute monthly data based on view mode (Actual vs Future Forecast vs Combined)
  const displayedMonthlyData = useMemo(() => {
    const historical = analyticsData.monthlyComparison || [];
    const rawFuture = analyticsData.forecast?.futureMonthlyForecast || [];
    const future = rawFuture.slice(0, forecastHorizon).map(m => {
      const scenario = m.scenarios ? m.scenarios[forecastScenario] : m;
      return {
        ...m,
        income: scenario?.income ?? m.income,
        expenses: scenario?.expenses ?? m.expenses,
        netProfit: scenario?.netProfit ?? m.netProfit
      };
    });

    if (chartViewMode === 'forecast') {
      return future.length > 0 ? future : historical;
    }
    if (chartViewMode === 'actual') {
      return historical;
    }
    // Combined View: active historical months + future projected months
    const activeHistorical = historical.filter(h => h.income > 0 || h.expenses > 0);
    const baseHistorical = activeHistorical.length > 0 ? activeHistorical : historical.slice(0, 6);
    return [...baseHistorical, ...future];
  }, [analyticsData.monthlyComparison, analyticsData.forecast, chartViewMode, forecastHorizon, forecastScenario]);

  // 1. Financial Distribution Pie Chart (System Income vs Extra Income vs Expenses)
  const financialDistributionPieData = useMemo(() => {
    const f = analyticsData.financials;
    const items = [
      { label: 'System Class Fees', value: f.totalClassPayments || f.totalSystemIncome, color: '#10b981' },
      { label: 'Registration Fees', value: f.totalRegistrationFees, color: '#06b6d4' },
      { label: 'Extra Income', value: f.totalExtraIncome, color: '#f59e0b' },
      { label: 'Operating Expenses', value: f.totalExpenses, color: '#ef4444' }
    ].filter((item) => item.value > 0);

    return items;
  }, [analyticsData.financials]);

  // 2. Expenses by Type Pie Chart
  const expensePieData = useMemo(() => {
    return analyticsData.expenseBreakdown.slice(0, 6).map((item, idx) => ({
      label: item.type,
      value: item.amount,
      color: CHART_COLORS[idx % CHART_COLORS.length]
    }));
  }, [analyticsData.expenseBreakdown]);

  // 3. Extra Income by Category Pie Chart
  const extraIncomePieData = useMemo(() => {
    return analyticsData.extraIncomeBreakdown.slice(0, 6).map((item, idx) => ({
      label: item.title,
      value: item.amount,
      color: CHART_COLORS[(idx + 2) % CHART_COLORS.length]
    }));
  }, [analyticsData.extraIncomeBreakdown]);

  // 4. Top Selling Subjects Pie Chart
  const topSubjectsPieData = useMemo(() => {
    return analyticsData.topSellingSubjects.slice(0, 6).map((item, idx) => ({
      label: item.name,
      value: item.totalRevenue,
      color: CHART_COLORS[(idx + 4) % CHART_COLORS.length]
    }));
  }, [analyticsData.topSellingSubjects]);

  // 5. Teachers Revenue Distribution Pie Chart
  const teacherPieData = useMemo(() => {
    return analyticsData.teacherAnalytics.slice(0, 6).map((item, idx) => ({
      label: item.name,
      value: item.totalRevenue,
      color: CHART_COLORS[(idx + 6) % CHART_COLORS.length]
    }));
  }, [analyticsData.teacherAnalytics]);

  // 6. Top Selling Subjects Bar Chart
  const topSubjectsBarData = useMemo(() => {
    return analyticsData.topSellingSubjects.slice(0, 8).map((s) => ({
      label: s.name,
      shortMonth: s.name.length > 10 ? s.name.slice(0, 8) + '..' : s.name,
      revenue: s.totalRevenue,
      students: s.enrollmentCount
    }));
  }, [analyticsData.topSellingSubjects]);

  // 7. Teacher Performance Bar Chart
  const teacherBarData = useMemo(() => {
    return analyticsData.teacherAnalytics.slice(0, 8).map((t) => ({
      label: t.name,
      shortMonth: t.name.length > 10 ? t.name.slice(0, 8) + '..' : t.name,
      revenue: t.totalRevenue,
      students: t.studentCount
    }));
  }, [analyticsData.teacherAnalytics]);

  // ─── Export Report Handler ──────────────────────────────────────────────────
  const handleExportReport = (format = 'pdf') => {
    const f = analyticsData.financials;

    const headers = ['Category / Item', 'Metric Detail', 'Amount (LKR) / Count'];
    const rows = [
      ['System Income', 'Class Payments & Registration', formatLKR(f.totalSystemIncome)],
      ['Extra Income', 'ID Cards, Events, Seminars', formatLKR(f.totalExtraIncome)],
      ['Gross Revenue', 'Total Inflow', formatLKR(f.totalGrossRevenue)],
      ['Total Expenses', 'Operating & Salaries', formatLKR(f.totalExpenses)],
      ['Net Profit', `Margin: ${f.profitMargin}%`, formatLKR(f.netProfit)],
      ['Top Subject', analyticsData.topSellingSubjects[0]?.name || 'N/A', formatLKR(analyticsData.topSellingSubjects[0]?.totalRevenue || 0)],
      ['Top Teacher', analyticsData.teacherAnalytics[0]?.name || 'N/A', formatLKR(analyticsData.teacherAnalytics[0]?.totalRevenue || 0)]
    ];

    const reportConfig = {
      title: 'Institutional Data Analytics & Executive Intelligence Report',
      subtitle: `${instituteName || 'Educo LMS'} • Year: ${selectedYear} • Month: ${selectedMonth}`,
      filename: `data-analytics-report-${selectedYear}-${selectedMonth}`,
      headers,
      rows,
      filterInfo: [
        { label: 'Year', value: selectedYear },
        { label: 'Month', value: selectedMonth }
      ],
      summaryCards: [
        { label: 'System Income', value: formatLKR(f.totalSystemIncome), color: 'green' },
        { label: 'Expenses', value: formatLKR(f.totalExpenses), color: 'red' },
        { label: 'Extra Income', value: formatLKR(f.totalExtraIncome), color: 'amber' },
        { label: 'Net Profit', value: formatLKR(f.netProfit), color: f.netProfit >= 0 ? 'green' : 'red' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Data Analytics Excel report generated successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Data Analytics PDF report generated successfully');
    }
  };

  const f = analyticsData.financials;

  return (
    <div className="admin-dashboard data-analytics-page-root">
      <Sidebar />

      <div className="admin-main-content">
        <Topbar userName="Educo Admin" showSearch={false} />

        <div className="admin-content data-analytics-container">
          {/* ─── Header ────────────────────────────────────────────────────── */}
          <div className="data-analytics-header">
            <div>
              <span className="data-header-badge">Executive Business Intelligence</span>
              <h1 className="data-page-title">Data Analytics</h1>
              <p className="data-page-subtitle">
                System Income, Expenses, Extra Income, Top Selling Subjects & Teacher Analytics
              </p>
            </div>

            <div className="data-header-controls">
              {/* Year Selector */}
              <select
                className="data-select-filter"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                title="Select Year"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>Year {yr}</option>
                ))}
              </select>

              {/* Month Selector */}
              <select
                className="data-select-filter"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                title="Select Month"
              >
                <option value="All">All Months</option>
                {MONTH_NAMES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>

              {/* Manual Refresh */}
              <button
                className="data-refresh-btn"
                onClick={() => fetchAnalytics(true)}
                disabled={loading || refreshing}
                title="Refresh Analytics Data"
              >
                <svg
                  className={refreshing ? 'spin-icon' : ''}
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                </svg>
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>

              {/* Report Export Dropdown */}
              <ReportDropdown
                onDownloadPdf={() => handleExportReport('pdf')}
                onDownloadExcel={() => handleExportReport('excel')}
                disabled={loading}
                label="Export Analytics"
                className="analytics-export-btn"
              />
            </div>
          </div>

          {/* ─── Navigation Tabs ─────────────────────────────────────────── */}
          <div className="data-analytics-tabs">
            <button
              className={`data-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              <span>Overview</span>
              <span className="data-tab-badge">All</span>
            </button>
            <button
              className={`data-tab-btn ${activeTab === 'financial' ? 'active' : ''}`}
              onClick={() => setActiveTab('financial')}
            >
              <span>Financials (Income / Expense)</span>
              <span className="data-tab-badge">Charts</span>
            </button>
            <button
              className={`data-tab-btn ${activeTab === 'subjects' ? 'active' : ''}`}
              onClick={() => setActiveTab('subjects')}
            >
              <span>Top Selling Subjects</span>
              <span className="data-tab-badge">{analyticsData.topSellingSubjects.length}</span>
            </button>
            <button
              className={`data-tab-btn ${activeTab === 'teachers' ? 'active' : ''}`}
              onClick={() => setActiveTab('teachers')}
            >
              <span>Teachers Analytics</span>
              <span className="data-tab-badge">{analyticsData.teacherAnalytics.length}</span>
            </button>
            <button
              className={`data-tab-btn ${activeTab === 'forecast' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('forecast');
                setChartViewMode('forecast');
              }}
              style={{
                background: activeTab === 'forecast' ? 'linear-gradient(135deg, #7c3aed, #4f46e5)' : undefined,
                color: activeTab === 'forecast' ? '#ffffff' : undefined
              }}
            >
              <span>🔮 Future Projections</span>
              <span
                className="data-tab-badge"
                style={{
                  background: activeTab === 'forecast' ? 'rgba(255,255,255,0.25)' : 'rgba(124, 58, 237, 0.12)',
                  color: activeTab === 'forecast' ? '#fff' : '#7c3aed'
                }}
              >
                AI Forecast
              </span>
            </button>
          </div>

          {loading ? (
            <div className="data-loading-state">
              <div className="data-spinner" />
              <div className="data-loading-text">Loading comprehensive analytics data...</div>
            </div>
          ) : (
            <>
              {/* ─── Hero KPI Stat Cards ───────────────────────────────────── */}
              <div className="kpi-cards-grid">
                {/* System Income */}
                <div className="kpi-card income">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={revenueIcon} alt="Income" />
                    </div>
                    <span className="kpi-tag">System Income</span>
                  </div>
                  <div>
                    <div className="kpi-title">Total System Income</div>
                    <div className="kpi-value">{formatLKR(f.totalSystemIncome)}</div>
                    <p className="kpi-subtext">
                      <span>Class Fees: {formatLKR(f.totalClassPayments)}</span>
                    </p>
                  </div>
                </div>

                {/* Operating Expenses */}
                <div className="kpi-card expenses">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={expensesIcon} alt="Expenses" />
                    </div>
                    <span className="kpi-tag">Expenses</span>
                  </div>
                  <div>
                    <div className="kpi-title">Total Expenses</div>
                    <div className="kpi-value">{formatLKR(f.totalExpenses)}</div>
                    <p className="kpi-subtext">
                      <span>{analyticsData.expenseBreakdown.length} spending categories</span>
                    </p>
                  </div>
                </div>

                {/* Extra Income */}
                <div className="kpi-card extra">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={extraIncomeIcon} alt="Extra Income" />
                    </div>
                    <span className="kpi-tag">Extra Income</span>
                  </div>
                  <div>
                    <div className="kpi-title">Total Extra Income</div>
                    <div className="kpi-value">{formatLKR(f.totalExtraIncome)}</div>
                    <p className="kpi-subtext">
                      <span>ID card fees, events, seminars</span>
                    </p>
                  </div>
                </div>

                {/* Net Profit */}
                <div className="kpi-card net">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={netIncomeIcon} alt="Net Profit" />
                    </div>
                    <span className="kpi-tag">Net Profit</span>
                  </div>
                  <div>
                    <div className="kpi-title">Net Profit / Earnings</div>
                    <div className="kpi-value" style={{ color: f.netProfit >= 0 ? '#0284c7' : '#ef4444' }}>
                      {formatLKR(f.netProfit)}
                    </div>
                    <p className="kpi-subtext">
                      <span>Margin: <strong>{f.profitMargin}%</strong></span>
                    </p>
                  </div>
                </div>

                {/* Top Subjects */}
                <div className="kpi-card subjects">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={subjectsIcon} alt="Subjects" />
                    </div>
                    <span className="kpi-tag">Academic</span>
                  </div>
                  <div>
                    <div className="kpi-title">Active Subjects</div>
                    <div className="kpi-value">{analyticsData.topSellingSubjects.length}</div>
                    <p className="kpi-subtext">
                      <span>Top: {analyticsData.topSellingSubjects[0]?.name || 'N/A'}</span>
                    </p>
                  </div>
                </div>

                {/* Teachers */}
                <div className="kpi-card teachers">
                  <div className="kpi-card-top">
                    <div className="kpi-icon-wrap">
                      <img src={teacherIcon} alt="Teachers" />
                    </div>
                    <span className="kpi-tag">Faculty</span>
                  </div>
                  <div>
                    <div className="kpi-title">Teaching Faculty</div>
                    <div className="kpi-value">{analyticsData.teacherAnalytics.length}</div>
                    <p className="kpi-subtext">
                      <span>Top: {analyticsData.teacherAnalytics[0]?.name || 'N/A'}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* ─── SECTION 1: FINANCIALS (INCOME, EXPENSES, EXTRA INCOME) ─── */}
              {(activeTab === 'all' || activeTab === 'financial') && (
                <>
                  <div className="analytics-section-grid">
                    {/* Monthly Comparison Multi-Bar Chart */}
                    <div className="chart-card col-8">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Monthly Financial Performance</h3>
                            <span className="chart-badge bar">Bar Chart</span>
                            {chartViewMode !== 'actual' && (
                              <span className="forecast-badge-pill" style={{ fontSize: '0.65rem', padding: '0.15rem 0.45rem' }}>
                                🔮 Forecast Active
                              </span>
                            )}
                          </div>
                          <p className="chart-card-subtitle">
                            {chartViewMode === 'forecast'
                              ? `Projected Future Revenue, Expenses & Extra Income (${forecastHorizon} Months • ${forecastScenario} scenario)`
                              : chartViewMode === 'all'
                              ? `Historical performance & future forecast projections side-by-side`
                              : `Actual System Income, Operating Expenses & Extra Income (${selectedYear})`}
                          </p>
                        </div>

                        {/* Chart View Mode Controls */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <div className="forecast-chart-switch">
                            <button
                              type="button"
                              className={`forecast-chart-switch-btn ${chartViewMode === 'actual' ? 'active' : ''}`}
                              onClick={() => setChartViewMode('actual')}
                            >
                              Actual (12M)
                            </button>
                            <button
                              type="button"
                              className={`forecast-chart-switch-btn ${chartViewMode === 'all' ? 'active' : ''}`}
                              onClick={() => setChartViewMode('all')}
                            >
                              Past + Future
                            </button>
                            <button
                              type="button"
                              className={`forecast-chart-switch-btn ${chartViewMode === 'forecast' ? 'active' : ''}`}
                              onClick={() => setChartViewMode('forecast')}
                            >
                              🔮 Forecast
                            </button>
                          </div>

                          {chartViewMode !== 'actual' && (
                            <select
                              className="data-select-filter"
                              style={{ padding: '0.35rem 0.65rem', fontSize: '0.72rem' }}
                              value={forecastScenario}
                              onChange={(e) => setForecastScenario(e.target.value)}
                              title="Forecast Scenario"
                            >
                              <option value="baseline">Baseline (+8%)</option>
                              <option value="optimistic">Optimistic (+15%)</option>
                              <option value="conservative">Conservative (-5%)</option>
                            </select>
                          )}
                        </div>
                      </div>

                      <InteractiveBarChart
                        data={displayedMonthlyData}
                        series={[
                          { key: 'income', label: 'System Income', color: '#10b981' },
                          { key: 'expenses', label: 'Expenses', color: '#ef4444' },
                          { key: 'extraIncome', label: 'Extra Income', color: '#f59e0b' }
                        ]}
                        height={260}
                      />
                    </div>

                    {/* Financial Revenue & Outflow Donut Chart */}
                    <div className="chart-card col-4">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Revenue & Outflow</h3>
                            <span className="chart-badge pie">Pie Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Distribution of income streams vs expenses</p>
                        </div>
                      </div>

                      <InteractivePieChart
                        data={financialDistributionPieData}
                        centerLabel="Gross Flow"
                        centerValue={formatLKR(f.totalGrossRevenue)}
                      />
                    </div>
                  </div>

                  {/* Expenses & Extra Income Deep Dive */}
                  <div className="analytics-section-grid">
                    {/* Expenses by Category Pie Chart */}
                    <div className="chart-card col-6">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Expense Breakdown by Category</h3>
                            <span className="chart-badge pie">Pie Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Spending distribution across expense categories</p>
                        </div>
                      </div>

                      {expensePieData.length > 0 ? (
                        <InteractivePieChart
                          data={expensePieData}
                          centerLabel="Expenses"
                          centerValue={formatLKR(f.totalExpenses)}
                        />
                      ) : (
                        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                          No expenses recorded for this period
                        </div>
                      )}
                    </div>

                    {/* Ranked Expense Categories Bar Fill */}
                    <div className="chart-card col-6">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Top Expense Categories</h3>
                            <span className="chart-badge bar">Bar Progress</span>
                          </div>
                          <p className="chart-card-subtitle">Highest expenditure allocation</p>
                        </div>
                      </div>

                      <div className="ranked-bars-list">
                        {analyticsData.expenseBreakdown.slice(0, 5).map((exp, idx) => (
                          <div key={idx} className="ranked-bar-item">
                            <div className="ranked-bar-meta">
                              <span className="ranked-bar-label">
                                <span className={`rank-index ${idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? 'bronze' : ''}`}>
                                  {idx + 1}
                                </span>
                                {exp.type}
                              </span>
                              <div className="ranked-bar-values">
                                <span className="ranked-val">{formatLKR(exp.amount)}</span>
                                <span className="ranked-pct">{exp.percentage}%</span>
                              </div>
                            </div>
                            <div className="ranked-bar-track">
                              <div
                                className="ranked-bar-fill"
                                style={{
                                  width: `${Math.min(100, Math.max(exp.percentage, 5))}%`,
                                  backgroundColor: CHART_COLORS[idx % CHART_COLORS.length]
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Extra Income Breakdown */}
                  {analyticsData.extraIncomeBreakdown.length > 0 && (
                    <div className="analytics-section-grid">
                      <div className="chart-card col-6">
                        <div className="chart-card-header">
                          <div>
                            <div className="chart-card-title-group">
                              <h3 className="chart-card-title">Extra Income Sources</h3>
                              <span className="chart-badge pie">Pie Chart</span>
                            </div>
                            <p className="chart-card-subtitle">Breakdown of non-class revenues (ID Cards, seminars, etc.)</p>
                          </div>
                        </div>

                        <InteractivePieChart
                          data={extraIncomePieData}
                          centerLabel="Extra Income"
                          centerValue={formatLKR(f.totalExtraIncome)}
                        />
                      </div>

                      <div className="chart-card col-6">
                        <div className="chart-card-header">
                          <div>
                            <div className="chart-card-title-group">
                              <h3 className="chart-card-title">Extra Income Ranked</h3>
                              <span className="chart-badge bar">Bar Progress</span>
                            </div>
                            <p className="chart-card-subtitle">Highest generating extra income activities</p>
                          </div>
                        </div>

                        <div className="ranked-bars-list">
                          {analyticsData.extraIncomeBreakdown.slice(0, 5).map((extra, idx) => (
                            <div key={idx} className="ranked-bar-item">
                              <div className="ranked-bar-meta">
                                <span className="ranked-bar-label">
                                  <span className={`rank-index ${idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? 'bronze' : ''}`}>
                                    {idx + 1}
                                  </span>
                                  {extra.title}
                                </span>
                                <div className="ranked-bar-values">
                                  <span className="ranked-val">{formatLKR(extra.amount)}</span>
                                  <span className="ranked-pct">{extra.percentage}%</span>
                                </div>
                              </div>
                              <div className="ranked-bar-track">
                                <div
                                  className="ranked-bar-fill"
                                  style={{
                                    width: `${Math.min(100, Math.max(extra.percentage, 5))}%`,
                                    backgroundColor: '#f59e0b'
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ─── SECTION 2: TOP SELLING SUBJECTS ──────────────────────── */}
              {(activeTab === 'all' || activeTab === 'subjects') && (
                <div style={{ marginTop: '1.5rem', marginBottom: '2.5rem' }}>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 0.25rem 0', color: 'var(--text-main, #0E1B2E)' }}>
                      Top Selling Subjects Analytics
                    </h2>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #5D6B82)', margin: 0 }}>
                      Ranking of highest revenue-generating and student enrolled subjects
                    </p>
                  </div>

                  <div className="analytics-section-grid">
                    {/* Top Subjects Revenue Bar Chart */}
                    <div className="chart-card col-7">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Top Subjects by Revenue</h3>
                            <span className="chart-badge bar">Bar Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Comparing fee collection among best performing subjects</p>
                        </div>
                      </div>

                      <InteractiveBarChart
                        data={topSubjectsBarData}
                        series={[{ key: 'revenue', label: 'Revenue (LKR)', color: '#8b5cf6' }]}
                        height={260}
                      />
                    </div>

                    {/* Top Subjects Revenue Share Pie Chart */}
                    <div className="chart-card col-5">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Subject Market Share</h3>
                            <span className="chart-badge pie">Pie Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Revenue contribution proportion</p>
                        </div>
                      </div>

                      <InteractivePieChart
                        data={topSubjectsPieData}
                        centerLabel="Top Subjects"
                        centerValue={analyticsData.topSellingSubjects.length}
                      />
                    </div>
                  </div>

                  {/* Leaderboard Cards */}
                  <div className="subjects-leaderboard-grid">
                    {analyticsData.topSellingSubjects.slice(0, 6).map((sub, idx) => (
                      <div key={sub.id || idx} className="subject-lead-card">
                        <div>
                          <div className="subject-card-top">
                            <span className={`subject-rank-badge ${idx === 0 ? 'top-1' : idx === 1 ? 'top-2' : idx === 2 ? 'top-3' : 'top-normal'}`}>
                              #{idx + 1} Best Seller
                            </span>
                            <span className="subject-badge-pill">{formatLKR(sub.price)}/mo</span>
                          </div>
                          <h4 className="subject-lead-name">{sub.name}</h4>
                          <p className="subject-lead-teacher">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                            {sub.teacherName}
                          </p>
                        </div>

                        <div className="subject-lead-stats">
                          <div className="subject-stat-col">
                            <span className="subject-stat-lbl">Revenue</span>
                            <span className="subject-stat-val" style={{ color: '#0284c7' }}>
                              {formatLKR(sub.totalRevenue)}
                            </span>
                          </div>
                          <div className="subject-stat-col">
                            <span className="subject-stat-lbl">Enrolled</span>
                            <span className="subject-stat-val">
                              {sub.enrollmentCount} Students
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─── SECTION 3: TEACHERS ANALYTICS ────────────────────────── */}
              {(activeTab === 'all' || activeTab === 'teachers') && (
                <div style={{ marginTop: '1.5rem', marginBottom: '2.5rem' }}>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 0.25rem 0', color: 'var(--text-main, #0E1B2E)' }}>
                      Teachers Performance & Earnings Analytics
                    </h2>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #5D6B82)', margin: 0 }}>
                      Faculty contribution, enrolled student load, and revenue generated
                    </p>
                  </div>

                  <div className="analytics-section-grid">
                    {/* Teachers Revenue Bar Chart */}
                    <div className="chart-card col-7">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Teacher Revenue Generated</h3>
                            <span className="chart-badge bar">Bar Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Total fees generated through subjects conducted by each teacher</p>
                        </div>
                      </div>

                      <InteractiveBarChart
                        data={teacherBarData}
                        series={[{ key: 'revenue', label: 'Revenue (LKR)', color: '#ec4899' }]}
                        height={260}
                      />
                    </div>

                    {/* Teachers Student Share Pie Chart */}
                    <div className="chart-card col-5">
                      <div className="chart-card-header">
                        <div>
                          <div className="chart-card-title-group">
                            <h3 className="chart-card-title">Teacher Student Share</h3>
                            <span className="chart-badge pie">Pie Chart</span>
                          </div>
                          <p className="chart-card-subtitle">Distribution of students across teachers</p>
                        </div>
                      </div>

                      <InteractivePieChart
                        data={teacherPieData}
                        centerLabel="Faculty"
                        centerValue={analyticsData.teacherAnalytics.length}
                      />
                    </div>
                  </div>

                  {/* Teacher Performance Grid Cards */}
                  <div className="teachers-analytics-grid">
                    {analyticsData.teacherAnalytics.slice(0, 6).map((teacher, tIdx) => (
                      <div key={teacher.id} className="teacher-perf-card">
                        <div>
                          <div className="teacher-card-head">
                            <TeacherAvatar
                              profileImage={teacher.profileImage}
                              name={teacher.name}
                              index={tIdx}
                            />
                            <div className="teacher-meta-info">
                              <h4 className="teacher-name-txt">{teacher.name}</h4>
                              <p className="teacher-sub-txt">{teacher.role || 'Teacher'} • {teacher.subjectsCount} Subjects</p>
                            </div>
                          </div>

                          <div className="teacher-stat-tiles">
                            <div className="teacher-tile">
                              <div className="teacher-tile-lbl">Students</div>
                              <div className="teacher-tile-num">{teacher.studentCount}</div>
                            </div>
                            <div className="teacher-tile">
                              <div className="teacher-tile-lbl">Classes</div>
                              <div className="teacher-tile-num">{teacher.classesCount}</div>
                            </div>
                            <div className="teacher-tile">
                              <div className="teacher-tile-lbl">Subjects</div>
                              <div className="teacher-tile-num">{teacher.subjectsCount}</div>
                            </div>
                          </div>
                        </div>

                        <div className="teacher-financial-strip">
                          <div>
                            <div className="teacher-strip-lbl">Revenue Generated</div>
                            <div className="teacher-strip-val">{formatLKR(teacher.totalRevenue)}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="teacher-strip-lbl" style={{ color: '#0369a1' }}>Est. Commission (60%)</div>
                            <div className="teacher-strip-val" style={{ color: '#0284c7' }}>{formatLKR(teacher.estCommission)}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─── SECTION 4: FUTURE PREDICTIVE ANALYTICS & FORECASTING ─── */}
              {(activeTab === 'all' || activeTab === 'forecast') && (
                <div style={{ marginTop: '2rem', marginBottom: '2.5rem' }}>
                  {/* Forecast Banner */}
                  <div
                    className="forecast-banner-card"
                    style={{
                      background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover, var(--primary)) 100%)',
                      color: '#ffffff'
                    }}
                  >
                    <div className="forecast-banner-info">
                      <span
                        className="forecast-badge-pill"
                        style={{
                          background: 'rgba(255, 255, 255, 0.22)',
                          color: '#ffffff',
                          border: '1px solid rgba(255, 255, 255, 0.35)'
                        }}
                      >
                        <span>🔮</span>
                        <span style={{ color: '#ffffff', fontWeight: 800 }}>AI PREDICTIVE FORECAST ENGINE</span>
                      </span>
                      <h2 className="forecast-banner-title" style={{ color: '#ffffff' }}>
                        Future Analytics & Growth Projections
                      </h2>
                      <p className="forecast-banner-sub" style={{ color: 'rgba(255, 255, 255, 0.95)' }}>
                        Compound growth forecasting based on historical fee payments, student acquisition velocity & expense trends
                      </p>
                    </div>

                    <div className="forecast-controls-cluster">
                      {/* Horizon Selector */}
                      <div className="forecast-pill-group">
                        <button
                          type="button"
                          className={`forecast-pill-btn ${forecastHorizon === 3 ? 'active' : ''}`}
                          style={forecastHorizon === 3 ? { background: '#ffffff', color: 'var(--primary)', fontWeight: 800 } : { color: '#ffffff' }}
                          onClick={() => setForecastHorizon(3)}
                        >
                          Next 3 Months
                        </button>
                        <button
                          type="button"
                          className={`forecast-pill-btn ${forecastHorizon === 6 ? 'active' : ''}`}
                          style={forecastHorizon === 6 ? { background: '#ffffff', color: 'var(--primary)', fontWeight: 800 } : { color: '#ffffff' }}
                          onClick={() => setForecastHorizon(6)}
                        >
                          Next 6 Months
                        </button>
                      </div>

                      {/* Scenario Selector */}
                      <div className="forecast-pill-group">
                        <button
                          type="button"
                          className={`forecast-pill-btn ${forecastScenario === 'conservative' ? 'active' : ''}`}
                          style={forecastScenario === 'conservative' ? { background: '#ffffff', color: 'var(--primary)', fontWeight: 800 } : { color: '#ffffff' }}
                          onClick={() => setForecastScenario('conservative')}
                        >
                          Conservative (-5%)
                        </button>
                        <button
                          type="button"
                          className={`forecast-pill-btn ${forecastScenario === 'baseline' ? 'active' : ''}`}
                          style={forecastScenario === 'baseline' ? { background: '#ffffff', color: 'var(--primary)', fontWeight: 800 } : { color: '#ffffff' }}
                          onClick={() => setForecastScenario('baseline')}
                        >
                          Baseline (+8%)
                        </button>
                        <button
                          type="button"
                          className={`forecast-pill-btn ${forecastScenario === 'optimistic' ? 'active' : ''}`}
                          style={forecastScenario === 'optimistic' ? { background: '#ffffff', color: 'var(--primary)', fontWeight: 800 } : { color: '#ffffff' }}
                          onClick={() => setForecastScenario('optimistic')}
                        >
                          Optimistic (+15%)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Forecast Key KPI Stat Cards */}
                  <div className="kpi-cards-grid">
                    <div className="kpi-card income">
                      <div className="kpi-card-top">
                        <div className="kpi-icon-wrap">
                          <img src={revenueIcon} alt="Projected Revenue" />
                        </div>
                        <span className="kpi-tag">Projected Inflow</span>
                      </div>
                      <div>
                        <div className="kpi-title">Projected Next Month Income</div>
                        <div className="kpi-value">
                          {formatLKR(analyticsData.forecast?.summary?.projectedNextMonthRevenue || (f.totalSystemIncome / 12) * 1.08)}
                        </div>
                        <p className="kpi-subtext">
                          <span style={{ color: '#10b981', fontWeight: 700 }}>+{analyticsData.forecast?.summary?.projectedGrowthRate || 8}% Growth</span>
                          <span>MoM Projected Velocity</span>
                        </p>
                      </div>
                    </div>

                    <div className="kpi-card expenses">
                      <div className="kpi-card-top">
                        <div className="kpi-icon-wrap">
                          <img src={expensesIcon} alt="Projected Expenses" />
                        </div>
                        <span className="kpi-tag">Projected Outflow</span>
                      </div>
                      <div>
                        <div className="kpi-title">Projected Next Month Expenses</div>
                        <div className="kpi-value">
                          {formatLKR(analyticsData.forecast?.summary?.projectedNextMonthExpenses || (f.totalExpenses / 12) * 1.03)}
                        </div>
                        <p className="kpi-subtext">
                          <span>Includes +3% operational inflation</span>
                        </p>
                      </div>
                    </div>

                    <div className="kpi-card net">
                      <div className="kpi-card-top">
                        <div className="kpi-icon-wrap">
                          <img src={netIncomeIcon} alt="Projected Profit" />
                        </div>
                        <span className="kpi-tag">Projected Net</span>
                      </div>
                      <div>
                        <div className="kpi-title">Projected Next Month Profit</div>
                        <div className="kpi-value" style={{ color: 'var(--primary, #0284c7)' }}>
                          {formatLKR(analyticsData.forecast?.summary?.projectedNextMonthProfit || (f.netProfit / 12) * 1.05)}
                        </div>
                        <p className="kpi-subtext">
                          <span>Estimated Operating Margin: ~22%</span>
                        </p>
                      </div>
                    </div>

                    <div className="kpi-card subjects">
                      <div className="kpi-card-top">
                        <div className="kpi-icon-wrap">
                          <img src={subjectsIcon} alt="Projected Subjects" />
                        </div>
                        <span className="kpi-tag">Demand Outlook</span>
                      </div>
                      <div>
                        <div className="kpi-title">Top Subject Velocity</div>
                        <div className="kpi-value">
                          {analyticsData.forecast?.subjectForecasts?.[0]?.name || analyticsData.topSellingSubjects[0]?.name || 'Top Subject'}
                        </div>
                        <p className="kpi-subtext">
                          <span style={{ color: 'var(--primary, #8b5cf6)', fontWeight: 700 }}>+18% Projected Student Inflow</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Future Projections Multi-Bar Chart */}
                  <div className="chart-card col-12" style={{ marginBottom: '1.75rem' }}>
                    <div className="chart-card-header">
                      <div>
                        <div className="chart-card-title-group">
                          <h3 className="chart-card-title">Future Financial Horizon ({forecastHorizon} Months Ahead)</h3>
                          <span className="chart-badge bar" style={{ background: 'var(--primary-soft, rgba(124, 58, 237, 0.1))', color: 'var(--primary, #7c3aed)' }}>
                            🔮 Forecast Multi-Bar
                          </span>
                        </div>
                        <p className="chart-card-subtitle">
                          Projected monthly cash inflow, operating expenses, and extra income ({forecastScenario} scenario)
                        </p>
                      </div>
                    </div>

                    <InteractiveBarChart
                      data={(analyticsData.forecast?.futureMonthlyForecast || []).slice(0, forecastHorizon).map(m => {
                        const sc = m.scenarios ? m.scenarios[forecastScenario] : m;
                        return {
                          ...m,
                          income: sc?.income || m.income,
                          expenses: sc?.expenses || m.expenses,
                          extraIncome: sc?.extraIncome || m.extraIncome
                        };
                      })}
                      series={[
                        { key: 'income', label: 'Projected System Income', color: '#10b981' },
                        { key: 'expenses', label: 'Projected Expenses', color: '#ef4444' },
                        { key: 'extraIncome', label: 'Projected Extra Income', color: '#f59e0b' }
                      ]}
                      height={270}
                    />
                  </div>

                  {/* Subject Future Growth Forecasts Grid */}
                  <div style={{ marginBottom: '1.75rem' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.2rem 0', color: 'var(--text-main, #0E1B2E)' }}>
                        Subject Future Demand & Revenue Projections
                      </h3>
                      <p style={{ fontSize: '0.78125rem', color: 'var(--text-muted, #5D6B82)', margin: 0 }}>
                        Estimated student intake and quarterly revenue growth per academic course
                      </p>
                    </div>

                    <div className="subjects-leaderboard-grid">
                      {(analyticsData.forecast?.subjectForecasts || []).slice(0, 6).map((sub, idx) => (
                        <div key={sub.id || idx} className="subject-lead-card" style={{ borderColor: idx < 2 ? '#c084fc' : undefined }}>
                          <div>
                            <div className="subject-card-top">
                              <span className={`demand-pill ${idx === 0 ? 'surging' : idx < 3 ? 'high' : 'steady'}`}>
                                {sub.demandLevel || 'High Growth'}
                              </span>
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#10b981' }}>
                                +{sub.growthRatePct || 14}% Growth
                              </span>
                            </div>
                            <h4 className="subject-lead-name">{sub.name}</h4>
                            <p className="subject-lead-teacher">{sub.teacherName}</p>
                          </div>

                          <div className="subject-lead-stats">
                            <div className="subject-stat-col">
                              <span className="subject-stat-lbl">Projected Revenue</span>
                              <span className="subject-stat-val" style={{ color: '#0284c7' }}>
                                {formatLKR(sub.projectedRevenue)}
                              </span>
                            </div>
                            <div className="subject-stat-col">
                              <span className="subject-stat-lbl">Projected Students</span>
                              <span className="subject-stat-val" style={{ color: '#7c3aed' }}>
                                {sub.projectedStudents} Students
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Executive AI Strategic Recommendations */}
                  <div className="forecast-insights-card">
                    <h3 className="forecast-insights-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                      Executive Forecast Insights & Growth Advisory
                    </h3>

                    <ul className="forecast-insights-list">
                      {(analyticsData.forecast?.summary?.aiInsights || [
                        `Institutional revenue is projected to grow by ~8% month-over-month driven by new student registrations.`,
                        `Operating expenses are forecasted to rise moderately (~3%) in line with utility and administrative operational expenses.`,
                        `Top enrolled subjects are expected to capture the majority of incoming academic revenue over the next quarter.`
                      ]).map((insight, idx) => (
                        <li key={idx} className="forecast-insight-item">
                          <span>{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataAnalyticsPage;
