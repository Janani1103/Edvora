import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import revenueIcon from '../../assets/revenue.png';
import expensesIcon from '../../assets/expenses (2).png';
import employeeSalaryIcon from '../../assets/employeeSalary.png';
import netIncomeIcon from '../../assets/netincome.png';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import AcademicMonthFilter from '../../components/common/AcademicMonthFilter';
import './IncomePage.css';

const IncomePage = () => {
  const { showWarning, toastSuccess } = useNotification();
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  // draftMonths is the local selection inside the filter panel;
  // selectedMonths is only updated (and data re-fetched) when Apply is clicked.
  const [draftMonths, setDraftMonths] = useState([]);

  const token = localStorage.getItem('adminToken');

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  useEffect(() => {
    fetchIncomeStatistics();
  }, [selectedMonths]);

  const handleMonthToggle = (month) => {
    setSelectedMonths((prev) => {
      if (prev.includes(month)) {
        return prev.filter((m) => m !== month);
      } else {
        return [...prev, month];
      }
    });
  };

  const handleClearFilters = () => {
    setSelectedMonths([]);
    setDraftMonths([]);
  };

  const fetchIncomeStatistics = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedMonths.length > 0) {
        params.append('months', selectedMonths.join(','));
      }

      const url = `${API_CONFIG.API_URL}/income/statistics${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (data.success) {
        setStatistics(data.data);
        setError('');
      } else {
        setError(data.message || 'Failed to fetch income statistics');
      }
    } catch (err) {
      console.error('Error fetching income statistics:', err);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Format currency with standard thousands separators and two decimals
  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  // Metric breakdown rows for the Finance Summary Details table
  const summaryRows = useMemo(() => {
    if (!statistics) {
      return [];
    }

    return [
      {
        label: 'Total Student Payments',
        amount: statistics.totalStudentPayments || 0,
        type: 'income'
      },
      {
        label: 'Total Student Registration Fee',
        amount: statistics.totalRegistrationFee || 0,
        type: 'income'
      },
      {
        label: 'Total Student Class Payments',
        amount: statistics.totalStudentClassPayments || 0,
        type: 'income'
      },
      ...(statistics.totalIdCardIncome !== undefined && statistics.totalIdCardIncome > 0 ? [{
        label: 'Total Student ID Card Fee Income',
        amount: statistics.totalIdCardIncome,
        type: 'income'
      }] : []),
      {
        label: 'Total Extra Income',
        amount: statistics.totalExtraIncome || 0,
        type: 'income'
      },
      {
        label: 'Total Expenses',
        amount: statistics.totalExpenses || 0,
        type: 'expense'
      },
      {
        label: 'Total Employee Salary',
        amount: statistics.totalSalary || 0,
        type: 'expense'
      },
      {
        label: 'Total Revenue',
        amount: statistics.totalRevenue || 0,
        type: 'income'
      },
      {
        label: 'Net Income',
        amount: statistics.netIncome || 0,
        type: 'net'
      }
    ];
  }, [statistics]);

  const filteredSummaryRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return summaryRows;
    }
    return summaryRows.filter((row) =>
      [row.label, row.amount?.toString()]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term))
    );
  }, [summaryRows, searchTerm]);

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredSummaryRows.length) {
      showWarning('No Records', 'No finance summary records available to generate a report.');
      return;
    }

    const headers = ['Financial Metric / Stream', 'Amount (LKR)'];
    const rows = filteredSummaryRows.map((row) => [
      row.label,
      (row.amount !== undefined && row.amount !== null ? Number(row.amount) : 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    ]);

    const reportConfig = {
      title: 'Institutional Financial & Revenue Summary Report',
      subtitle: 'Educo Institute of Higher Education • Executive Finance & Profit Ledger',
      filename: `finance-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Gross Revenue', value: `LKR ${(statistics?.totalIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' },
        { label: 'Total Expenses', value: `LKR ${(statistics?.totalExpenses || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' },
        { label: 'Net Income / Profit', value: `LKR ${(statistics?.netIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: ((statistics?.netIncome || 0) >= 0 ? 'green' : 'red') }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Finance Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Finance PDF report downloaded successfully');
    }
  };

  const handleGenerateFilteredReport = (format = 'pdf') => {
    if (selectedMonths.length === 0) {
      showWarning('Select Month', 'Please select at least one month to generate a filtered report.');
      return;
    }

    if (!filteredSummaryRows.length) {
      showWarning('No Records', 'No finance summary records available to generate a report.');
      return;
    }

    const headers = ['Financial Metric / Stream', 'Amount (LKR)'];
    const rows = filteredSummaryRows.map((row) => [
      row.label,
      (row.amount !== undefined && row.amount !== null ? Number(row.amount) : 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    ]);

    const fileName = `finance-report-filtered-${selectedMonths.join('-')}-${new Date().toISOString().slice(0, 10)}`;

    const reportConfig = {
      title: 'Institutional Financial Report (Period Filtered)',
      subtitle: `Educo Institute of Higher Education • Statement for: ${selectedMonths.join(', ')}`,
      filename: fileName,
      headers,
      rows,
      filterInfo: [
        { label: 'Selected Months', value: selectedMonths.join(', ') },
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Gross Revenue', value: `LKR ${(statistics?.totalIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' },
        { label: 'Total Expenses', value: `LKR ${(statistics?.totalExpenses || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' },
        { label: 'Net Income / Profit', value: `LKR ${(statistics?.netIncome || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: ((statistics?.netIncome || 0) >= 0 ? 'green' : 'red') }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Filtered finance Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Filtered finance PDF report downloaded successfully');
    }
  };

  // --- Breakdown Filters State ---
  const [breakdownType, setBreakdownType] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [expenseTypeFilter, setExpenseTypeFilter] = useState('All');
  const [breakdownSearch, setBreakdownSearch] = useState('');

  const hasActiveBreakdownFilters =
    breakdownType !== 'All' ||
    selectedMonth !== 'All' ||
    statusFilter !== 'All' ||
    expenseTypeFilter !== 'All' ||
    breakdownSearch.trim() !== '';

  const handleClearBreakdownFilters = () => {
    setBreakdownType('All');
    setSelectedMonth('All');
    setSelectedMonths([]);
    setStatusFilter('All');
    setExpenseTypeFilter('All');
    setBreakdownSearch('');
  };

  // Dynamically extract unique expense types for filtering
  const expenseTypes = useMemo(() => {
    if (!statistics?.expenseDetails) return [];
    const types = statistics.expenseDetails.map((e) => e.type).filter(Boolean);
    return Array.from(new Set(types));
  }, [statistics?.expenseDetails]);

  // 1. Filtered Registration Fee Details
  const filteredRegistrations = useMemo(() => {
    if (!statistics?.registrationFeeDetails) return [];
    const term = breakdownSearch.trim().toLowerCase();
    return statistics.registrationFeeDetails.filter((item) => {
      // Month filter
      if (selectedMonth !== 'All') {
        const itemMonth = item.registrationDate
          ? new Date(item.registrationDate).toLocaleString('en-US', { month: 'long' })
          : '';
        if (itemMonth && itemMonth.toLowerCase() !== selectedMonth.toLowerCase()) {
          return false;
        }
      }
      // Status filter
      if (statusFilter !== 'All' && (item.paymentStatus || 'Paid').toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      // Search term
      if (term) {
        const matches = [item.studentName, item.studentIdNumber, item.paymentStatus]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [statistics?.registrationFeeDetails, selectedMonth, statusFilter, breakdownSearch]);

  // 2. Filtered Class Payment Details
  const filteredClassPayments = useMemo(() => {
    if (!statistics?.paymentDetails) return [];
    const term = breakdownSearch.trim().toLowerCase();
    return statistics.paymentDetails.filter((item) => {
      // Month filter
      if (selectedMonth !== 'All') {
        const monthMatch = item.month && item.month.toLowerCase().includes(selectedMonth.toLowerCase());
        const dateMonth = item.paymentDate
          ? new Date(item.paymentDate).toLocaleString('en-US', { month: 'long' })
          : '';
        if (!monthMatch && dateMonth.toLowerCase() !== selectedMonth.toLowerCase()) {
          return false;
        }
      }
      // Status filter
      if (statusFilter !== 'All' && item.paymentStatus && item.paymentStatus.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      // Search term
      if (term) {
        const subjectsStr = Array.isArray(item.subjects) ? item.subjects.join(' ') : String(item.subjects || '');
        const matches = [item.studentName, item.studentIdNumber, subjectsStr, item.month, item.paymentMethod]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [statistics?.paymentDetails, selectedMonth, statusFilter, breakdownSearch]);

  // 3. Filtered Extra Income Details
  const filteredExtraIncomes = useMemo(() => {
    if (!statistics?.extraIncomeDetails) return [];
    const term = breakdownSearch.trim().toLowerCase();
    return statistics.extraIncomeDetails.filter((item) => {
      // Month filter
      if (selectedMonth !== 'All' && item.month && item.month.toLowerCase() !== selectedMonth.toLowerCase()) {
        return false;
      }
      // Search term
      if (term) {
        const matches = [item.title, item.month, item.year?.toString()]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [statistics?.extraIncomeDetails, selectedMonth, breakdownSearch]);

  // 4. Filtered Expense Details
  const filteredExpenses = useMemo(() => {
    if (!statistics?.expenseDetails) return [];
    const term = breakdownSearch.trim().toLowerCase();
    return statistics.expenseDetails.filter((item) => {
      // Expense Type filter
      if (expenseTypeFilter !== 'All' && item.type && item.type.toLowerCase() !== expenseTypeFilter.toLowerCase()) {
        return false;
      }
      // Search term
      if (term) {
        const matches = [item.type].filter(Boolean).some((v) => v.toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [statistics?.expenseDetails, expenseTypeFilter, breakdownSearch]);

  // PDF 1: Student Registration Fees Breakdown
  const handleDownloadRegistrationPdf = () => {
    if (!filteredRegistrations.length) {
      showWarning('No Records', 'No student registration fee records available to download.');
      return;
    }

    const headers = ['Student ID', 'Student Name', 'Admission Fee (LKR)', 'Monthly Fee (LKR)', 'Total Fee (LKR)', 'Registered Date', 'Status'];
    const rows = filteredRegistrations.map((r) => [
      r.studentIdNumber || '',
      r.studentName || '',
      (Number(r.admissionFee) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      (Number(r.monthlyClassFee) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      (Number(r.totalFee) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      r.registrationDate ? new Date(r.registrationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—',
      r.paymentStatus || 'Paid'
    ]);

    const totalAmount = filteredRegistrations.reduce((sum, r) => sum + Number(r.totalFee || 0), 0);

    generatePdfReport({
      title: 'Student Registration Fees Breakdown Report',
      subtitle: 'Educo Institute of Higher Education • Admission & Registration Fee Audit Ledger',
      filename: `registration-fees-report-${new Date().toISOString().slice(0, 10)}.pdf`,
      headers,
      rows,
      filterInfo: [
        ...(selectedMonth !== 'All' ? [{ label: 'Selected Month', value: selectedMonth }] : []),
        ...(statusFilter !== 'All' ? [{ label: 'Status', value: statusFilter }] : []),
        ...(breakdownSearch ? [{ label: 'Search Query', value: breakdownSearch }] : [])
      ],
      summaryCards: [
        { label: 'Total Registrations', value: filteredRegistrations.length },
        { label: 'Total Registration Fees (LKR)', value: `LKR ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    });
    toastSuccess('Student Registration Fees PDF report downloaded successfully');
  };

  // PDF 2: Student Class Payments Breakdown
  const handleDownloadClassPaymentsPdf = () => {
    if (!filteredClassPayments.length) {
      showWarning('No Records', 'No student class payment records available to download.');
      return;
    }

    const headers = ['Student ID', 'Student Name', 'Subject(s)', 'Month', 'Payment Date', 'Payment Method', 'Amount (LKR)'];
    const rows = filteredClassPayments.map((p) => [
      p.studentIdNumber || '',
      p.studentName || '',
      Array.isArray(p.subjects) ? p.subjects.join(', ') : (p.subjects || '—'),
      p.month || '—',
      p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—',
      p.paymentMethod || 'Cash',
      (Number(p.totalAmount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    ]);

    const totalAmount = filteredClassPayments.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);

    generatePdfReport({
      title: 'Student Class Payments Breakdown Report',
      subtitle: 'Educo Institute of Higher Education • Subject Fee Collection Audit Ledger',
      filename: `class-payments-report-${new Date().toISOString().slice(0, 10)}.pdf`,
      headers,
      rows,
      filterInfo: [
        ...(selectedMonth !== 'All' ? [{ label: 'Selected Month', value: selectedMonth }] : []),
        ...(statusFilter !== 'All' ? [{ label: 'Status', value: statusFilter }] : []),
        ...(breakdownSearch ? [{ label: 'Search Query', value: breakdownSearch }] : [])
      ],
      summaryCards: [
        { label: 'Total Payments Count', value: filteredClassPayments.length },
        { label: 'Total Class Fees (LKR)', value: `LKR ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    });
    toastSuccess('Class Payments PDF report downloaded successfully');
  };

  // PDF 3: Extra Income Breakdown
  const handleDownloadExtraIncomePdf = () => {
    if (!filteredExtraIncomes.length) {
      showWarning('No Records', 'No extra income records available to download.');
      return;
    }

    const headers = ['Title / Source', 'Period (Month & Year)', 'Amount (LKR)'];
    const rows = filteredExtraIncomes.map((item) => [
      item.title || '',
      `${item.month || ''} ${item.year || ''}`.trim() || '—',
      (Number(item.amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    ]);

    const totalAmount = filteredExtraIncomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    generatePdfReport({
      title: 'Supplementary & Extra Revenue Breakdown Report',
      subtitle: 'Educo Institute of Higher Education • Miscellaneous Institutional Revenue Ledger',
      filename: `extra-income-breakdown-report-${new Date().toISOString().slice(0, 10)}.pdf`,
      headers,
      rows,
      filterInfo: [
        ...(selectedMonth !== 'All' ? [{ label: 'Selected Month', value: selectedMonth }] : []),
        ...(breakdownSearch ? [{ label: 'Search Query', value: breakdownSearch }] : [])
      ],
      summaryCards: [
        { label: 'Total Records Count', value: filteredExtraIncomes.length },
        { label: 'Supplementary Total (LKR)', value: `LKR ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    });
    toastSuccess('Extra Income PDF report downloaded successfully');
  };

  // PDF 4: Expense Breakdown by Type
  const handleDownloadExpensesPdf = () => {
    if (!filteredExpenses.length) {
      showWarning('No Records', 'No expense breakdown records available to download.');
      return;
    }

    const headers = ['Expense Category / Type', 'Amount (LKR)'];
    const rows = filteredExpenses.map((exp) => [
      exp.type || '',
      (Number(exp.amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
    ]);

    const totalAmount = filteredExpenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);

    generatePdfReport({
      title: 'Institutional Operational Expenses Breakdown Report',
      subtitle: 'Educo Institute of Higher Education • Operational Costs by Type',
      filename: `expenses-breakdown-report-${new Date().toISOString().slice(0, 10)}.pdf`,
      headers,
      rows,
      filterInfo: [
        ...(expenseTypeFilter !== 'All' ? [{ label: 'Expense Type', value: expenseTypeFilter }] : []),
        ...(breakdownSearch ? [{ label: 'Search Query', value: breakdownSearch }] : [])
      ],
      summaryCards: [
        { label: 'Expense Categories', value: filteredExpenses.length },
        { label: 'Total Expenditure (LKR)', value: `LKR ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'red' }
      ]
    });
    toastSuccess('Expenses Breakdown PDF report downloaded successfully');
  };

  return (
    <div className="income-page">
      <Sidebar />
      <div className="income-main-content">
        <Topbar userName="Educo Admin" />

        <div className="income-content">
          {/* 1. Header & Breadcrumb */}
          <div className="income-header">
            <div className="income-header-left">
              <h1 className="income-title">Income Overview</h1>
              <p className="income-subtitle">
                Track institute revenues, operational costs, employee remuneration, and net income balances
              </p>
            </div>

            <div className="income-header-actions">
              {/* Search input with icon & clear button */}
              <div className="income-search">
                <span className="income-search-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search finance summary"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchTerm('')}
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Filter button */}
              <button
                type="button"
                className={`filter-toggle-btn btn-filter-solid-green ${showFilters ? 'active' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                </svg>
                {showFilters ? 'Hide Filters' : 'Filter'}
              </button>

              {/* Generate Report button */}
              <ReportDropdown
                onDownloadPdf={() => handleGenerateReport('pdf')}
                onDownloadExcel={() => handleGenerateReport('excel')}
                disabled={!statistics || filteredSummaryRows.length === 0}
                className="report-btn"
              />

              {selectedMonths.length > 0 && (
                <ReportDropdown
                  label="Filtered Report"
                  onDownloadPdf={() => handleGenerateFilteredReport('pdf')}
                  onDownloadExcel={() => handleGenerateFilteredReport('excel')}
                  disabled={!statistics || filteredSummaryRows.length === 0}
                  className="filtered-report-btn"
                />
              )}
            </div>
          </div>

          {/* Month Filter Section */}
          {showFilters && (
            <AcademicMonthFilter
              selectedMonths={draftMonths}
              onChange={setDraftMonths}
              onApply={(months) => {
                setSelectedMonths(months);
              }}
            />
          )}

          {/* Loading State */}
          {loading && (
            <div className="income-loading-container">
              <div className="income-spinner"></div>
              <div className="income-loading-text">Calculating financial metrics & ledger summaries...</div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && !statistics && (
            <div className="income-error-container">
              <div className="income-error-text">{error}</div>
              <button type="button" className="income-retry-btn" onClick={fetchIncomeStatistics}>
                Try Again
              </button>
            </div>
          )}

          {/* Main Content View */}
          {!loading && statistics && (
            <>
              {/* 2. Summary Cards (4 Cards) */}
              <div className="income-cards">
                {/* Total Revenue */}
                <div className="income-card revenue">
                  <div className="card-icon-badge">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="20" x2="12" y2="10"></line>
                      <line x1="18" y1="20" x2="18" y2="4"></line>
                      <line x1="6" y1="20" x2="6" y2="16"></line>
                    </svg>
                  </div>
                  <div className="card-content">
                    <div className="card-top-label">Total Revenue</div>
                    <div className="card-value positive">
                      LKR {formatCurrency(statistics.totalRevenue || statistics.totalStudentPayments)}
                    </div>
                    <p className="card-label">Student Payments ({statistics.paymentCount || 0}) + Extra Income</p>
                  </div>
                </div>

                {/* Total Expenses */}
                <div className="income-card expense">
                  <div className="card-icon-badge">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"></path>
                      <path d="M14 8H8"></path>
                      <path d="M16 12H8"></path>
                      <path d="M13 16H8"></path>
                    </svg>
                  </div>
                  <div className="card-content">
                    <div className="card-top-label">Total Expenses</div>
                    <div className="card-value negative">
                      LKR {formatCurrency(statistics.totalExpenses)}
                    </div>
                    <p className="card-label">{statistics.expenseCount || 0} expense{statistics.expenseCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>

                {/* Total Employee Salary */}
                <div className="income-card salary">
                  <div className="card-icon-badge">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <div className="card-content">
                    <div className="card-top-label">Total Employee Salary</div>
                    <div className="card-value negative">
                      LKR {formatCurrency(statistics.totalSalary)}
                    </div>
                    <p className="card-label">{statistics.salaryCount || 0} employee{statistics.salaryCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>

                {/* Net Income */}
                <div className={`income-card net ${statistics.netIncome < 0 ? 'is-negative' : ''}`}>
                  <div className="card-icon-badge">
                    {statistics.netIncome >= 0 ? (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
                        <polyline points="16 7 22 7 22 13"></polyline>
                      </svg>
                    ) : (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="22 17 13.5 8.5 8.5 13.5 2 7"></polyline>
                        <polyline points="16 17 22 17 22 11"></polyline>
                      </svg>
                    )}
                  </div>
                  <div className="card-content">
                    <div className="card-top-label">Net Income</div>
                    <div className={`card-value ${statistics.netIncome >= 0 ? 'positive' : 'negative'}`}>
                      {statistics.netIncome < 0 ? '-' : ''}LKR {formatCurrency(Math.abs(statistics.netIncome || 0))}
                    </div>
                    <p className="card-label">Revenue − Expenses − Salary</p>
                  </div>
                </div>
              </div>

              {/* 3. Income Calculation Card */}
              <div className="income-breakdown-wrapper">
                <div className="section-card-header">
                  <h2 className="section-card-title">Income Calculation</h2>
                </div>
                <div className="calc-breakdown-list">
                  {/* Total Student Payments */}
                  <div className="calc-row">
                    <div className="calc-label-col">
                      <span className="calc-main-label">Total Student Payments</span>
                      {statistics.totalRegistrationFee > 0 && (
                        <span className="calc-sub-note">
                          Registration Fees: LKR {formatCurrency(statistics.totalRegistrationFee)} + Class Payments: LKR {formatCurrency(statistics.totalStudentClassPayments || 0)}
                        </span>
                      )}
                    </div>
                    <span className="calc-value positive">+ LKR {formatCurrency(statistics.totalStudentPayments)}</span>
                  </div>

                  {/* Total Extra Income */}
                  {statistics.totalExtraIncome > 0 && (
                    <div className="calc-row">
                      <div className="calc-label-col">
                        <span className="calc-main-label">Total Extra Income</span>
                      </div>
                      <span className="calc-value positive">+ LKR {formatCurrency(statistics.totalExtraIncome)}</span>
                    </div>
                  )}

                  {/* Total Expenses */}
                  <div className="calc-row">
                    <div className="calc-label-col">
                      <span className="calc-main-label">Total Expenses</span>
                    </div>
                    <span className="calc-value negative">− LKR {formatCurrency(statistics.totalExpenses)}</span>
                  </div>

                  {/* Total Employee Salary */}
                  <div className="calc-row">
                    <div className="calc-label-col">
                      <span className="calc-main-label">Total Employee Salary</span>
                    </div>
                    <span className="calc-value negative">− LKR {formatCurrency(statistics.totalSalary)}</span>
                  </div>

                  {/* Final Net Income Row */}
                  <div className="calc-row calc-row-total">
                    <div className="calc-label-col">
                      <span className="calc-main-label">Net Income</span>
                    </div>
                    <span className={`calc-value ${statistics.netIncome >= 0 ? 'positive' : 'negative'}`}>
                      {statistics.netIncome < 0 ? '-' : ''}LKR {formatCurrency(Math.abs(statistics.netIncome || 0))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter Toolbar: Placed directly beneath Income Calculation */}
              <div className="income-breakdown-filter-toolbar">
                <div className="filter-toolbar-header">
                  <div className="filter-toolbar-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                    </svg>
                    <span>Filter Breakdown Records</span>
                    <span className="filter-toolbar-subtext">
                      Filter Student Registrations, Class Payments, Extra Income &amp; Expenses
                    </span>
                  </div>
                  <div className="filter-toolbar-actions">
                    {hasActiveBreakdownFilters && (
                      <button
                        type="button"
                        className="filter-clear-all-btn"
                        onClick={handleClearBreakdownFilters}
                        title="Reset all breakdown filters"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick breakdown type toggle chips */}
                <div className="breakdown-chips-row">
                  <button
                    type="button"
                    className={`breakdown-chip-btn ${breakdownType === 'All' ? 'active' : ''}`}
                    onClick={() => setBreakdownType('All')}
                  >
                    All Breakdowns
                  </button>
                  <button
                    type="button"
                    className={`breakdown-chip-btn ${breakdownType === 'registration' ? 'active' : ''}`}
                    onClick={() => setBreakdownType('registration')}
                  >
                    Registration Fees ({filteredRegistrations.length})
                  </button>
                  <button
                    type="button"
                    className={`breakdown-chip-btn ${breakdownType === 'class_payments' ? 'active' : ''}`}
                    onClick={() => setBreakdownType('class_payments')}
                  >
                    Class Payments ({filteredClassPayments.length})
                  </button>
                  <button
                    type="button"
                    className={`breakdown-chip-btn ${breakdownType === 'extra_income' ? 'active' : ''}`}
                    onClick={() => setBreakdownType('extra_income')}
                  >
                    Extra Income ({filteredExtraIncomes.length})
                  </button>
                  <button
                    type="button"
                    className={`breakdown-chip-btn ${breakdownType === 'expenses' ? 'active' : ''}`}
                    onClick={() => setBreakdownType('expenses')}
                  >
                    Expenses by Type ({filteredExpenses.length})
                  </button>
                </div>

                <div className="income-breakdown-filter-grid">
                  {/* Breakdown Type Dropdown Filter */}
                  <div className="filter-field-item">
                    <label htmlFor="breakdown-type-select">Breakdown Type</label>
                    <ThemeSelect
                      id="breakdown-type-select"
                      value={breakdownType}
                      onChange={(e) => setBreakdownType(e.target.value)}
                      className={`toolbar-filter-select ${breakdownType !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Breakdown Types (4)</option>
                      <option value="registration">Student Registration Fees</option>
                      <option value="class_payments">Class Payments</option>
                      <option value="extra_income">Extra Income</option>
                      <option value="expenses">Expense Breakdown by Type</option>
                    </ThemeSelect>
                  </div>

                  {/* Academic Month Filter */}
                  <div className="filter-field-item">
                    <label htmlFor="breakdown-month-select">Academic Month</label>
                    <ThemeSelect
                      id="breakdown-month-select"
                      value={selectedMonth}
                      onChange={(e) => {
                        const m = e.target.value;
                        setSelectedMonth(m);
                        if (m === 'All') {
                          setSelectedMonths([]);
                        } else {
                          setSelectedMonths([m]);
                        }
                      }}
                      className={`toolbar-filter-select ${selectedMonth !== 'All' ? 'active-filter' : ''}`}
                    >
                      <option value="All">All Months</option>
                      {months.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </ThemeSelect>
                  </div>

                  {/* Payment Status Filter (relevant to registrations & class payments) */}
                  {(breakdownType === 'All' || breakdownType === 'registration' || breakdownType === 'class_payments') && (
                    <div className="filter-field-item">
                      <label htmlFor="breakdown-status-select">Payment Status</label>
                      <ThemeSelect
                        id="breakdown-status-select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={`toolbar-filter-select ${statusFilter !== 'All' ? 'active-filter' : ''}`}
                      >
                        <option value="All">All Statuses</option>
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                      </ThemeSelect>
                    </div>
                  )}

                  {/* Expense Type Filter (relevant when viewing expenses or all) */}
                  {expenseTypes.length > 0 && (breakdownType === 'All' || breakdownType === 'expenses') && (
                    <div className="filter-field-item">
                      <label htmlFor="breakdown-expense-type-select">Expense Type</label>
                      <ThemeSelect
                        id="breakdown-expense-type-select"
                        value={expenseTypeFilter}
                        onChange={(e) => setExpenseTypeFilter(e.target.value)}
                        className={`toolbar-filter-select ${expenseTypeFilter !== 'All' ? 'active-filter' : ''}`}
                      >
                        <option value="All">All Expense Types</option>
                        {expenseTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </ThemeSelect>
                    </div>
                  )}

                  {/* Keyword Search Input */}
                  <div className="filter-field-item filter-search-field">
                    <label htmlFor="breakdown-search-input">Search Records</label>
                    <div className="filter-search-wrapper">
                      <svg className="filter-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                      </svg>
                      <input
                        id="breakdown-search-input"
                        type="text"
                        placeholder="Search student, ID, subject, title, category..."
                        value={breakdownSearch}
                        onChange={(e) => setBreakdownSearch(e.target.value)}
                        className="toolbar-filter-search-input"
                      />
                      {breakdownSearch && (
                        <button
                          type="button"
                          className="filter-search-clear"
                          onClick={() => setBreakdownSearch('')}
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Student Registration Fees Breakdown */}
              {(breakdownType === 'All' || breakdownType === 'registration') && statistics.registrationFeeDetails && (
                <div className="breakdown-section-card">
                  <div className="section-card-header">
                    <h2 className="section-card-title">
                      Student Registration Fees Breakdown
                      <span className="section-count-badge">
                        {filteredRegistrations.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      className="btn-download-breakdown-pdf"
                      onClick={handleDownloadRegistrationPdf}
                      disabled={filteredRegistrations.length === 0}
                      title="Download Student Registration Fees Breakdown PDF Report"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      <span>Download PDF</span>
                    </button>
                  </div>
                  {filteredRegistrations.length === 0 ? (
                    <div className="empty-breakdown-message">
                      No student registration fee records match your active filters.
                    </div>
                  ) : (
                    <div className="breakdown-cards-list scrollable-breakdown-list">
                      {filteredRegistrations.map((reg, index) => (
                        <div key={index} className="breakdown-item-card border-green">
                          <div className="breakdown-item-info">
                            <div className="breakdown-item-primary">
                              <span>{reg.studentName ? `${reg.studentName} (${reg.studentIdNumber})` : reg.studentIdNumber}</span>
                              <span className="breakdown-item-subtags">
                                {reg.admissionFee > 0 ? `• Admission: LKR ${formatCurrency(reg.admissionFee)}` : ''}
                                {reg.monthlyClassFee > 0 ? ` • Monthly: LKR ${formatCurrency(reg.monthlyClassFee)}` : ''}
                              </span>
                            </div>
                            <div className="breakdown-item-secondary">
                              {reg.registrationDate && (
                                <span>Registered: {new Date(reg.registrationDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                              )}
                              {reg.paymentStatus && (
                                <span className={`breakdown-item-status-pill ${reg.paymentStatus.toLowerCase() === 'paid' ? 'paid' : ''}`}>
                                  {reg.paymentStatus}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="breakdown-item-amount">
                            LKR {formatCurrency(reg.totalFee)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 5. Student Class Payments Breakdown */}
              {(breakdownType === 'All' || breakdownType === 'class_payments') && statistics.paymentDetails && (
                <div className="breakdown-section-card">
                  <div className="section-card-header">
                    <h2 className="section-card-title">
                      Class Payments Breakdown
                      <span className="section-count-badge">
                        {filteredClassPayments.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      className="btn-download-breakdown-pdf"
                      onClick={handleDownloadClassPaymentsPdf}
                      disabled={filteredClassPayments.length === 0}
                      title="Download Class Payments Breakdown PDF Report"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      <span>Download PDF</span>
                    </button>
                  </div>
                  {filteredClassPayments.length === 0 ? (
                    <div className="empty-breakdown-message">
                      No class payment records match your active filters.
                    </div>
                  ) : (
                    <div className="breakdown-cards-list scrollable-breakdown-list">
                      {filteredClassPayments.map((payment, index) => (
                        <div key={index} className="breakdown-item-card border-green">
                          <div className="breakdown-item-info">
                            <div className="breakdown-item-primary">
                              <span>{payment.studentName ? `${payment.studentName} (${payment.studentIdNumber})` : payment.studentIdNumber}</span>
                              {payment.subjects && payment.subjects.length > 0 && (
                                <span className="breakdown-item-subtags">• {payment.subjects.join(', ')}</span>
                              )}
                            </div>
                            <div className="breakdown-item-secondary">
                              {payment.month && <span>Month: {payment.month}</span>}
                              {payment.paymentDate && (
                                <span>• {new Date(payment.paymentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                              )}
                              {payment.paymentMethod && (
                                <span className="breakdown-item-status-pill">{payment.paymentMethod}</span>
                              )}
                            </div>
                          </div>
                          <div className="breakdown-item-amount">
                            LKR {formatCurrency(payment.totalAmount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. Extra Income Breakdown */}
              {(breakdownType === 'All' || breakdownType === 'extra_income') && statistics.extraIncomeDetails && (
                <div className="breakdown-section-card">
                  <div className="section-card-header">
                    <h2 className="section-card-title">
                      Extra Income Breakdown
                      <span className="section-count-badge">
                        {filteredExtraIncomes.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      className="btn-download-breakdown-pdf"
                      onClick={handleDownloadExtraIncomePdf}
                      disabled={filteredExtraIncomes.length === 0}
                      title="Download Extra Income Breakdown PDF Report"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      <span>Download PDF</span>
                    </button>
                  </div>
                  {filteredExtraIncomes.length === 0 ? (
                    <div className="empty-breakdown-message">
                      No extra income records match your active filters.
                    </div>
                  ) : (
                    <div className="breakdown-cards-list">
                      {filteredExtraIncomes.map((extra, index) => (
                        <div key={index} className="breakdown-item-card border-green">
                          <div className="breakdown-item-info">
                            <div className="breakdown-item-primary">{extra.title}</div>
                            <div className="breakdown-item-secondary">
                              <span>Period: {extra.month} {extra.year}</span>
                            </div>
                          </div>
                          <div className="breakdown-item-amount">
                            LKR {formatCurrency(extra.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 7. Expense Breakdown by Type */}
              {(breakdownType === 'All' || breakdownType === 'expenses') && statistics.expenseDetails && (
                <div className="breakdown-section-card">
                  <div className="section-card-header">
                    <h2 className="section-card-title">
                      Expense Breakdown by Type
                      <span className="section-count-badge">
                        {filteredExpenses.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      className="btn-download-breakdown-pdf"
                      onClick={handleDownloadExpensesPdf}
                      disabled={filteredExpenses.length === 0}
                      title="Download Expenses Breakdown PDF Report"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      <span>Download PDF</span>
                    </button>
                  </div>
                  {filteredExpenses.length === 0 ? (
                    <div className="empty-breakdown-message">
                      No expense breakdown records match your active filters.
                    </div>
                  ) : (
                    <div className="breakdown-cards-list">
                      {filteredExpenses.map((expense, index) => (
                        <div key={index} className="breakdown-item-card border-red">
                          <div className="breakdown-item-info">
                            <div className="breakdown-item-primary">{expense.type}</div>
                          </div>
                          <div className="breakdown-item-amount">
                            LKR {formatCurrency(expense.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 8. Finance Summary Details Table */}
              <div className="finance-summary-card">
                <div className="section-card-header">
                  <h2 className="section-card-title">Finance Summary Details</h2>
                </div>
                {filteredSummaryRows.length === 0 ? (
                  <div className="empty-summary-state">
                    <p>No finance summary entries match your search query.</p>
                  </div>
                ) : (
                  <div className="finance-summary-table-wrapper">
                    <table className="finance-summary-table">
                      <thead>
                        <tr>
                          <th className="align-left">Metric</th>
                          <th className="align-right">Amount (LKR)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSummaryRows.map((row) => {
                          const isNegativeNet = row.type === 'net' && (row.amount || 0) < 0;
                          const amountColorClass =
                            row.type === 'income'
                              ? 'color-green'
                              : row.type === 'expense'
                              ? 'color-red'
                              : isNegativeNet
                              ? 'color-red'
                              : 'color-green';

                          return (
                            <tr key={row.label}>
                              <td className="finance-table-metric">{row.label}</td>
                              <td className={`finance-table-amount ${amountColorClass}`}>
                                {isNegativeNet ? '-' : ''}LKR {formatCurrency(Math.abs(row.amount || 0))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default IncomePage;
