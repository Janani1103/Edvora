import React, { useState, useEffect, useMemo, useRef } from 'react';
import API_CONFIG from '../../config/api';
import './AddAdvanceModal.css';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const AddAdvanceModal = ({ isOpen, onClose, employees = [], onSuccess }) => {
  const modalRef = useRef(null);
  const firstInputRef = useRef(null);

  // Compute 6 deduction months: current month + next 5 months
  const deductMonthOptions = useMemo(() => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const mName = MONTH_NAMES[d.getMonth()];
      const yr = d.getFullYear();
      list.push({
        value: mName,
        label: `${mName} ${yr}`
      });
    }
    return list;
  }, []);

  const [formData, setFormData] = useState({
    employeeId: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    method: 'one month', // 'one month' | 'installments'
    months: '2', // 2, 3, 4, 6
    deductMonth: deductMonthOptions[0]?.value || 'October',
    reason: ''
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle ESC key and focus management
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    if (firstInputRef.current) {
      firstInputRef.current.focus();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Find currently selected employee
  const selectedEmployee = employees.find(
    (emp) => String(emp._id) === String(formData.employeeId)
  );
  const basicSalary = selectedEmployee ? Number(selectedEmployee.basicSalary || 0) : 0;
  const numAmount = parseFloat(formData.amount) || 0;
  const installmentMonths = formData.method === 'installments' ? (parseInt(formData.months, 10) || 1) : 1;
  const advanceThisMonth = numAmount > 0 ? (numAmount / installmentMonths) : 0;
  const netPayable = basicSalary - advanceThisMonth;
  const isAdvanceOverBasic = Boolean(selectedEmployee && numAmount > 0 && numAmount > basicSalary);

  const canSave = Boolean(formData.employeeId && numAmount > 0);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) {
      setApiError('');
    }
  };

  const handleMethodToggle = (method) => {
    setFormData((prev) => ({
      ...prev,
      method,
      months: method === 'installments' ? (prev.months || '2') : '1'
    }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.employeeId) {
      newErrors.employeeId = 'Please select an employee';
    }
    if (!formData.amount || isNaN(parseFloat(formData.amount)) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Advance amount must be greater than 0';
    }
    if (!formData.date) {
      newErrors.date = 'Date given is required';
    }
    if (!formData.deductMonth) {
      newErrors.deductMonth = 'Please select a deduction month';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('adminToken');
      const payload = {
        employeeId: formData.employeeId,
        amount: parseFloat(formData.amount),
        date: formData.date,
        method: formData.method,
        months: formData.method === 'installments' ? parseInt(formData.months, 10) : 1,
        deductMonth: formData.deductMonth,
        reason: formData.reason.trim()
      };

      const response = await fetch(`${API_CONFIG.API_URL}/admin/advances`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (data.success) {
        if (onSuccess) {
          onSuccess();
        }
        onClose();
      } else {
        setApiError(data.message || 'Failed to save advance');
      }
    } catch (err) {
      console.error('Error saving advance:', err);
      setApiError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount) => {
    return Number(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <div
      className="advance-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="advance-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="advance-modal-title"
      >
        {/* Close "X" Button */}
        <button
          type="button"
          className="advance-modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Header */}
        <div className="advance-modal-header">
          <div className="advance-header-icon-circle" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
              <line x1="6" y1="15" x2="10" y2="15" />
              <circle cx="17" cy="15" r="1.5" />
            </svg>
          </div>
          <div className="advance-header-titles">
            <h2 id="advance-modal-title" className="advance-modal-title">
              Add Advance
            </h2>
            <p className="advance-modal-subtitle">
              Give a salary advance to a teacher
            </p>
          </div>
        </div>

        {/* Inline Server Error Message */}
        {apiError && (
          <div className="advance-modal-error-alert" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{apiError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="advance-form">
          {/* Employee Dropdown */}
          <div className="advance-form-group">
            <label htmlFor="advance-employee-select" className="advance-form-label">
              Employee <span className="required">*</span>
            </label>
            <select
              id="advance-employee-select"
              name="employeeId"
              ref={firstInputRef}
              value={formData.employeeId}
              onChange={handleChange}
              className={`advance-form-control ${errors.employeeId ? 'has-error' : ''}`}
            >
              <option value="">Select employee</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name} – {emp.role || 'Teacher'}
                </option>
              ))}
            </select>
            {errors.employeeId && (
              <span className="advance-field-error" role="alert">{errors.employeeId}</span>
            )}
          </div>

          {/* Advance Amount & Date Given: 2 Columns on Desktop, 1 Column on Mobile */}
          <div className="advance-form-row-2col">
            <div className="advance-form-group">
              <label htmlFor="advance-amount-input" className="advance-form-label">
                Advance Amount <span className="required">*</span>
              </label>
              <div className={`advance-input-prefix-wrapper ${errors.amount ? 'has-error' : ''}`}>
                <span className="advance-prefix-badge">LKR</span>
                <input
                  id="advance-amount-input"
                  type="number"
                  name="amount"
                  min="1"
                  step="any"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={handleChange}
                  className="advance-prefixed-input"
                />
              </div>
              {errors.amount && (
                <span className="advance-field-error" role="alert">{errors.amount}</span>
              )}
            </div>

            <div className="advance-form-group">
              <label htmlFor="advance-date-input" className="advance-form-label">
                Date Given <span className="required">*</span>
              </label>
              <input
                id="advance-date-input"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className={`advance-form-control ${errors.date ? 'has-error' : ''}`}
              />
              {errors.date && (
                <span className="advance-field-error" role="alert">{errors.date}</span>
              )}
            </div>
          </div>

          {/* Recovery Method Toggles */}
          <div className="advance-form-group">
            <label className="advance-form-label">Recovery Method</label>
            <div className="advance-toggle-container" role="group" aria-label="Recovery Method">
              <button
                type="button"
                className={`advance-toggle-btn ${formData.method === 'one month' ? 'is-active' : ''}`}
                onClick={() => handleMethodToggle('one month')}
              >
                Deduct in one month
              </button>
              <button
                type="button"
                className={`advance-toggle-btn ${formData.method === 'installments' ? 'is-active' : ''}`}
                onClick={() => handleMethodToggle('installments')}
              >
                Installments
              </button>
            </div>
          </div>

          {/* Installments Months Dropdown */}
          {formData.method === 'installments' && (
            <div className="advance-form-group">
              <label htmlFor="advance-months-select" className="advance-form-label">
                No. of Months <span className="required">*</span>
              </label>
              <select
                id="advance-months-select"
                name="months"
                value={formData.months}
                onChange={handleChange}
                className="advance-form-control"
              >
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="6">6</option>
              </select>
            </div>
          )}

          {/* Deduct From Month */}
          <div className="advance-form-group">
            <label htmlFor="advance-deduct-month-select" className="advance-form-label">
              Deduct From Month <span className="required">*</span>
            </label>
            <select
              id="advance-deduct-month-select"
              name="deductMonth"
              value={formData.deductMonth}
              onChange={handleChange}
              className={`advance-form-control ${errors.deductMonth ? 'has-error' : ''}`}
            >
              {deductMonthOptions.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.deductMonth && (
              <span className="advance-field-error" role="alert">{errors.deductMonth}</span>
            )}
          </div>

          {/* Reason (Optional Textarea) */}
          <div className="advance-form-group">
            <label htmlFor="advance-reason-input" className="advance-form-label">
              Reason <span className="optional-tag">(Optional)</span>
            </label>
            <textarea
              id="advance-reason-input"
              name="reason"
              rows="2"
              placeholder="e.g. Medical, personal emergency"
              value={formData.reason}
              onChange={handleChange}
              className="advance-form-control advance-textarea"
            />
          </div>

          {/* Live Summary Box (Soft Blue #E0F4FE Background) */}
          <div className="advance-live-summary-card">
            <div className="advance-summary-head-title">Payment Impact Breakdown</div>
            
            <div className="advance-summary-row">
              <span className="advance-summary-label">Basic salary</span>
              <span className="advance-summary-val">
                {selectedEmployee ? `LKR ${formatCurrency(basicSalary)}` : '—'}
              </span>
            </div>

            <div className="advance-summary-row">
              <span className="advance-summary-label">Advance (this month)</span>
              <span className={`advance-summary-val ${advanceThisMonth > 0 ? 'advance-val-red' : ''}`}>
                {advanceThisMonth > 0 ? `- LKR ${formatCurrency(advanceThisMonth)}` : 'LKR 0.00'}
              </span>
            </div>

            <hr className="advance-summary-dashed-line" />

            <div className="advance-summary-row advance-net-row">
              <span className="advance-summary-label">Net payable</span>
              <span className="advance-summary-val">
                LKR {formatCurrency(netPayable)}
              </span>
            </div>

            {/* Amber Warning if Advance exceeds Basic Salary */}
            {isAdvanceOverBasic && (
              <div className="advance-amber-warning" role="alert">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>Advance is more than the basic salary.</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="advance-modal-footer">
            <button
              type="button"
              className="advance-btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="advance-btn-save"
              disabled={!canSave || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="advance-spinner" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                'Save Advance'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAdvanceModal;
