import React, { useState, useEffect } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import ReportDropdown from '../../components/common/ReportDropdown';
import ThemeSelect from '../../components/common/ThemeSelect';
import AcademicMonthFilter from '../../components/common/AcademicMonthFilter';
import './ExtraIncomePage.css';

const API_BASE = `${API_CONFIG.API_URL}/extra-income`;

const monthOptions = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const defaultForm = { title: '', description: '', amount: '', year: '', month: '' };

const ExtraIncomePage = () => {
  const { showSuccess, showError, showWarning, showConfirm, toastSuccess } = useNotification();
  const [extraIncomes, setExtraIncomes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(defaultForm);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [draftMonths, setDraftMonths] = useState([]);
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedTitle, setSelectedTitle] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  const token = localStorage.getItem('adminToken');

  useEffect(() => {
    fetchExtraIncomes();
  }, [selectedMonths]);

  const fetchExtraIncomes = async () => {
    try {
      // Build query parameters
      const params = new URLSearchParams();
      if (selectedMonths.length > 0) {
        params.append('months', selectedMonths.join(','));
      }

      const url = `${API_BASE}${params.toString() ? '?' + params.toString() : ''}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setExtraIncomes(data.data);
    } catch (err) {
      console.error('Error fetching extra income:', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { title, description, amount, year, month } = formData;
    if (!title || !amount || !year || !month) {
      setError('Please fill all required fields (title, amount, year, month).');
      return;
    }
    
    setLoading(true);
    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/${editingId}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}` 
          },
          body: JSON.stringify({ title, description, amount, year, month })
        });
        const data = await res.json();
        if (data.success) {
          await fetchExtraIncomes();
          showSuccess('Record Updated', 'Extra income record updated successfully.');
          setFormData(defaultForm);
          setEditingId('');
          setShowForm(false);
        } else {
          setError(data.message || 'Failed to update extra income');
          showError('Update Failed', data.message || 'Failed to update extra income');
        }
      } else {
        const res = await fetch(API_BASE, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json', 
            'Authorization': `Bearer ${token}` 
          },
          body: JSON.stringify({ title, description, amount, year, month })
        });
        const data = await res.json();
        if (data.success) {
          await fetchExtraIncomes();
          showSuccess('Record Added', 'New extra income record added successfully.');
          setFormData(defaultForm);
          setShowForm(false);
        } else {
          setError(data.message || 'Failed to add extra income');
          showError('Add Failed', data.message || 'Failed to add extra income');
        }
      }
    } catch (err) {
      setError('Network error. Please try again.');
      showError('Network Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Extra Income?',
      message: 'Are you sure you want to delete this extra income record?',
      confirmText: 'Delete Record',
      confirmBtnColor: '#dc2626'
    });

    if (!confirmed) return;
    
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        await fetchExtraIncomes();
        showSuccess('Record Deleted', 'Extra income record removed successfully.');
      } else {
        showError('Delete Failed', data.message || 'Failed to delete extra income');
      }
    } catch (err) {
      console.error('Error deleting extra income:', err);
      showError('Network Error', 'Network error. Please try again.');
    }
  };

  const handleEdit = (extraIncome) => {
    setFormData({ 
      title: extraIncome.title || '', 
      description: extraIncome.description || '', 
      amount: String(extraIncome.amount || ''), 
      year: extraIncome.year || '', 
      month: extraIncome.month || '' 
    });
    setEditingId(extraIncome._id);
    setShowForm(true);
    setError('');
  };

  const handleCancel = () => {
    setFormData(defaultForm);
    setEditingId('');
    setShowForm(false);
    setError('');
  };

  const handleMonthToggle = (month) => {
    setSelectedMonths(prev => {
      if (prev.includes(month)) {
        return prev.filter(m => m !== month);
      } else {
        return [...prev, month];
      }
    });
  };

  const handleClearFilters = () => {
    setSelectedMonths([]);
    setDraftMonths([]);
  };

  // Extract unique years from extra incomes, sorted descending
  const availableYears = React.useMemo(() => {
    const years = Array.from(new Set(extraIncomes.map((item) => item.year).filter(Boolean)));
    return years.sort((a, b) => Number(b) - Number(a));
  }, [extraIncomes]);

  // Extract unique titles from extra incomes, sorted alphabetically
  const availableTitles = React.useMemo(() => {
    const titles = Array.from(new Set(extraIncomes.map((item) => item.title).filter(Boolean)));
    return titles.sort((a, b) => String(a).localeCompare(String(b)));
  }, [extraIncomes]);

  const hasActiveFilters = selectedYear !== 'All' || selectedMonth !== 'All' || selectedTitle !== 'All' || selectedMonths.length > 0 || searchTerm.trim() !== '';

  const handleClearAllFilters = () => {
    setSelectedYear('All');
    setSelectedMonth('All');
    setSelectedTitle('All');
    setSelectedMonths([]);
    setDraftMonths([]);
    setSearchTerm('');
  };

  const filteredExtraIncomes = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return extraIncomes.filter((item) => {
      // Year dropdown filter
      if (selectedYear !== 'All' && String(item.year) !== String(selectedYear)) {
        return false;
      }
      // Month dropdown filter
      if (selectedMonth !== 'All' && String(item.month).toLowerCase() !== selectedMonth.toLowerCase()) {
        return false;
      }
      // Multi-month filter if any selected via checkbox grid
      if (selectedMonths.length > 0 && !selectedMonths.includes(item.month)) {
        return false;
      }
      // Title dropdown filter
      if (selectedTitle !== 'All' && String(item.title) !== String(selectedTitle)) {
        return false;
      }
      // Search term filter
      if (term) {
        const matches = [
          item.title,
          item.description,
          item.year?.toString(),
          item.month,
          item.amount?.toString()
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));
        if (!matches) return false;
      }
      return true;
    });
  }, [extraIncomes, selectedYear, selectedMonth, selectedMonths, selectedTitle, searchTerm]);

  const totalAmount = React.useMemo(() => {
    return filteredExtraIncomes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [filteredExtraIncomes]);

  const handleGenerateReport = (format = 'pdf') => {
    if (!filteredExtraIncomes.length) {
      showWarning('No Records', 'No extra income records available to generate a report.');
      return;
    }

    const headers = [
      'Title / Source',
      'Description',
      'Amount (LKR)',
      'Year',
      'Month'
    ];

    const rows = filteredExtraIncomes.map((item) => [
      item.title || '',
      item.description || '',
      (item.amount !== undefined && item.amount !== null ? Number(item.amount) : 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      item.year || '',
      item.month || ''
    ]);

    const totalExtra = filteredExtraIncomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const reportConfig = {
      title: 'Supplementary & Extra Revenue Streams Report',
      subtitle: 'Educo Institute of Higher Education • Miscellaneous Revenue Audit Ledger',
      filename: `extra-income-report-${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows,
      filterInfo: [
        ...(selectedYear !== 'All' ? [{ label: 'Year', value: selectedYear }] : []),
        ...(selectedMonth !== 'All' ? [{ label: 'Month', value: selectedMonth }] : []),
        ...(selectedTitle !== 'All' ? [{ label: 'Title / Source', value: selectedTitle }] : []),
        ...(selectedMonths.length > 0 ? [{ label: 'Selected Months', value: selectedMonths.join(', ') }] : []),
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Total Extra Incomes', value: filteredExtraIncomes.length },
        { label: 'Supplementary Total (LKR)', value: `LKR ${totalExtra.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Extra income Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Extra income PDF report downloaded successfully');
    }
  };

  const handleGenerateFilteredReport = (format = 'pdf') => {
    if (selectedMonths.length === 0) {
      showWarning('Select Month', 'Please select at least one month to generate a filtered report.');
      return;
    }

    if (!filteredExtraIncomes.length) {
      showWarning('No Records', 'No extra income records available to generate a report.');
      return;
    }

    const headers = [
      'Title / Source',
      'Description',
      'Amount (LKR)',
      'Year',
      'Month'
    ];

    const rows = filteredExtraIncomes.map((item) => [
      item.title || '',
      item.description || '',
      (item.amount !== undefined && item.amount !== null ? Number(item.amount) : 0).toLocaleString('en-US', { minimumFractionDigits: 2 }),
      item.year || '',
      item.month || ''
    ]);

    const totalExtra = filteredExtraIncomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const fileName = `extra-income-report-filtered-${selectedMonths.join('-')}-${new Date().toISOString().slice(0, 10)}`;

    const reportConfig = {
      title: 'Supplementary & Extra Revenue Report (Period Filtered)',
      subtitle: `Educo Institute of Higher Education • Filtered for: ${selectedMonths.join(', ')}`,
      filename: fileName,
      headers,
      rows,
      filterInfo: [
        { label: 'Selected Months', value: selectedMonths.join(', ') },
        ...(searchTerm ? [{ label: 'Search Query', value: searchTerm }] : [])
      ],
      summaryCards: [
        { label: 'Filtered Incomes', value: filteredExtraIncomes.length },
        { label: 'Supplementary Total (LKR)', value: `LKR ${totalExtra.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'green' }
      ]
    };

    if (format === 'excel') {
      generateExcelReport(reportConfig);
      toastSuccess('Filtered extra income Excel report downloaded successfully');
    } else {
      generatePdfReport(reportConfig);
      toastSuccess('Filtered extra income PDF report downloaded successfully');
    }
  };

  return (
    <div className="extra-income-page">
      <Sidebar />
      <div className="extra-income-main-content">
        <Topbar userName="Educo Admin" />
        
        <div className="extra-income-content">
          {/* 1. Page Header with Breadcrumb */}
          <div className="extra-income-header">
            <div className="extra-income-header-left">
              <h1 className="extra-income-title">Extra Income</h1>
              <p className="extra-income-subtitle">Manage supplementary revenue streams, event charges, and miscellaneous institutional earnings</p>
            </div>

            <div className="extra-income-header-actions">
              <div className="extra-income-search">
                <svg className="extra-income-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by title, description"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="extra-income-search-input"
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

              {/* Filter: Solid Green Button */}
              <button
                type="button"
                className={`btn-filter-solid-green ${showFilters ? 'active' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
                title="Toggle month filters"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>{showFilters ? 'Hide Filters' : 'Filter'}</span>
              </button>

              {/* Generate Report: Dropdown Button */}
              <ReportDropdown
                onDownloadPdf={() => handleGenerateReport('pdf')}
                onDownloadExcel={() => handleGenerateReport('excel')}
                disabled={filteredExtraIncomes.length === 0}
                className="btn-report-outlined"
              />

              {selectedMonths.length > 0 && (
                <ReportDropdown
                  label="Filtered Report"
                  onDownloadPdf={() => handleGenerateFilteredReport('pdf')}
                  onDownloadExcel={() => handleGenerateFilteredReport('excel')}
                  disabled={filteredExtraIncomes.length === 0}
                  className="btn-filtered-report-amber"
                />
              )}

              {/* + Add Extra Income: Primary Sky-Blue Gradient Button */}
              <button 
                type="button"
                className="btn-add-income-gradient" 
                onClick={() => {
                  if (showForm) {
                    handleCancel();
                  } else {
                    setShowForm(true);
                  }
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>{showForm ? 'Cancel' : '+ Add Extra Income'}</span>
              </button>
            </div>
          </div>

          {/* 2. Total Extra Income Highlighted Banner (directly under header) */}
          <div className="total-extra-income-banner">
            <div className="banner-left-info">
              <div className="banner-icon-badge">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <div className="banner-label-group">
                <span className="banner-title">Total Extra Income</span>
                <span className="banner-subtitle">
                  {filteredExtraIncomes.length} {filteredExtraIncomes.length === 1 ? 'record' : 'records'} matching current view
                </span>
              </div>
            </div>
            <div className="banner-right-amount">
              <span className="banner-amount-label">LKR {totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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

          {showForm && (
            <div className="extra-income-form-container">
              <h2>{editingId ? 'Edit Extra Income Record' : 'Record New Extra Income'}</h2>
              <form onSubmit={handleSubmit} className="extra-income-form">
                {error && <div className="error-message">{error}</div>}
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="title">Title <span className="required">*</span></label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      placeholder="e.g. Hall Booking, Lab Fee, Merchandise"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="amount">Amount (LKR) <span className="required">*</span></label>
                    <input
                      type="number"
                      id="amount"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      placeholder="e.g. 15000"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description (Optional)</label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Enter any additional remarks or details"
                    rows="3"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="year">Year <span className="required">*</span></label>
                    <input
                      type="text"
                      id="year"
                      name="year"
                      value={formData.year}
                      onChange={handleChange}
                      placeholder="e.g., 2025"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="month">Month <span className="required">*</span></label>
                    <ThemeSelect
                      id="month"
                      name="month"
                      value={formData.month}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Month</option>
                      {monthOptions.map((month) => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </ThemeSelect>
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button" 
                    className="cancel-btn" 
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading 
                      ? (editingId ? 'Updating...' : 'Adding...') 
                      : (editingId ? 'Update' : 'Add Extra Income')
                    }
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Filter Toolbar: Year, Month, Title/Source Dropdowns */}
          <div className="extra-income-filter-toolbar">
            <div className="filter-toolbar-header">
              <div className="filter-toolbar-title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>Filter Extra Income</span>
              </div>
              <div className="filter-toolbar-actions">
                <span className="filter-results-badge">
                  {filteredExtraIncomes.length} {filteredExtraIncomes.length === 1 ? 'record' : 'records'}
                  {filteredExtraIncomes.length !== extraIncomes.length && ` (of ${extraIncomes.length})`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="filter-clear-all-btn"
                    onClick={handleClearAllFilters}
                    title="Reset all filters"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            <div className="extra-income-filter-grid">
              {/* Year Filter */}
              <div className="filter-field-item">
                <label htmlFor="income-filter-year">Year</label>
                <ThemeSelect
                  id="income-filter-year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className={`toolbar-filter-select ${selectedYear !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Years</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* Month Filter */}
              <div className="filter-field-item">
                <label htmlFor="income-filter-month">Month</label>
                <ThemeSelect
                  id="income-filter-month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className={`toolbar-filter-select ${selectedMonth !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Months</option>
                  {monthOptions.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </ThemeSelect>
              </div>

              {/* Title / Source Filter */}
              <div className="filter-field-item">
                <label htmlFor="income-filter-title">Title / Source</label>
                <ThemeSelect
                  id="income-filter-title"
                  value={selectedTitle}
                  onChange={(e) => setSelectedTitle(e.target.value)}
                  className={`toolbar-filter-select ${selectedTitle !== 'All' ? 'active-filter' : ''}`}
                >
                  <option value="All">All Titles / Sources</option>
                  {availableTitles.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </ThemeSelect>
              </div>
            </div>
          </div>

          {/* 3. Table Card (rounded ~18px, subtle border, soft shadow, horizontal scroll) */}
          <div className="extra-income-table-card">
            {loading && extraIncomes.length === 0 ? (
              <div className="table-skeleton-wrapper">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-row">
                    <div className="skeleton-cell w-20" />
                    <div className="skeleton-cell w-30" />
                    <div className="skeleton-cell w-15" />
                    <div className="skeleton-cell w-10" />
                    <div className="skeleton-cell w-10" />
                    <div className="skeleton-cell w-15" />
                  </div>
                ))}
              </div>
            ) : extraIncomes.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <h3>No extra income records added yet</h3>
                <p>Click "+ Add Extra Income" to record supplementary earnings or facility rentals.</p>
                <button 
                  type="button" 
                  className="btn-add-income-gradient"
                  onClick={() => setShowForm(true)}
                >
                  + Add Extra Income
                </button>
              </div>
            ) : filteredExtraIncomes.length === 0 ? (
              <div className="empty-state-modern">
                <div className="empty-icon-circle">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3>No extra income records match your filters</h3>
                <p>We couldn't find any income records matching the active search or filters. Try adjusting your selections.</p>
                <button 
                  type="button" 
                  className="btn-clear-search-pill"
                  onClick={handleClearAllFilters}
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="table-responsive-wrapper">
                <table className="extra-income-table">
                  <thead>
                    <tr>
                      <th className="th-title">Title</th>
                      <th className="th-desc">Description</th>
                      <th className="th-amount">Amount</th>
                      <th className="th-year">Year</th>
                      <th className="th-month">Month</th>
                      <th className="th-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExtraIncomes.map((item) => (
                      <tr key={item._id}>
                        <td className="td-title">
                          <span className="income-title-text">{item.title}</span>
                        </td>
                        <td className="td-desc">
                          <span className="income-desc-text">{item.description || '-'}</span>
                        </td>
                        <td className="td-amount">
                          <span className="amount-highlight">
                            LKR {Number(item.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="td-year">
                          <span className="year-pill-soft">{item.year}</span>
                        </td>
                        <td className="td-month">
                          <span className="month-plain-text">{item.month}</span>
                        </td>
                        <td className="td-actions">
                          <div className="action-buttons-group">
                            <button 
                              type="button"
                              className="btn-action-edit-tint"
                              onClick={() => handleEdit(item)}
                              title="Edit extra income"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              className="btn-action-delete-tint"
                              onClick={() => handleDelete(item._id)}
                              title="Delete extra income"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExtraIncomePage;

