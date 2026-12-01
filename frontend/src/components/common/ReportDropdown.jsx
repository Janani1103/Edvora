import React, { useState, useRef, useEffect } from 'react';
import './ReportDropdown.css';

/**
 * Universal Report Dropdown Component
 * Renders a sleek "Generate Report" button with an interactive dropdown
 * offering "Download PDF" and "Download Excel" options.
 *
 * @param {Function} onDownloadPdf - Handler when user clicks Download PDF
 * @param {Function} onDownloadExcel - Handler when user clicks Download Excel
 * @param {boolean} disabled - Whether the button is disabled
 * @param {string} label - Button label (default: "Generate Report")
 * @param {string} className - Additional CSS class for the button
 * @param {string} align - Dropdown alignment ('right' | 'left', default: 'right')
 */
export default function ReportDropdown({
  onDownloadPdf,
  onDownloadExcel,
  onPrint,
  disabled = false,
  label = 'Generate Report',
  className = '',
  align = 'right',
  title = 'Generate and download reports'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    if (!disabled) {
      setIsOpen((prev) => !prev);
    }
  };

  const handlePdfClick = (e) => {
    e.stopPropagation();
    setIsOpen(false);
    if (typeof onDownloadPdf === 'function') {
      onDownloadPdf();
    }
  };

  const handleExcelClick = (e) => {
    e.stopPropagation();
    setIsOpen(false);
    if (typeof onDownloadExcel === 'function') {
      onDownloadExcel();
    }
  };

  return (
    <div className={`report-dropdown-container ${disabled ? 'is-disabled' : ''}`} ref={dropdownRef}>
      <button
        type="button"
        className={`report-dropdown-trigger ${className} ${isOpen ? 'active-dropdown' : ''}`}
        onClick={toggleDropdown}
        disabled={disabled}
        title={title}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <svg
          className="report-doc-icon"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>

        <span className="report-btn-label">{label}</span>

        <svg
          className={`report-chevron-icon ${isOpen ? 'rotate-180' : ''}`}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div className={`report-dropdown-menu align-${align}`}>
          <div className="report-dropdown-header">
            <span>EXPORT OPTIONS</span>
          </div>

          <button
            type="button"
            className="report-dropdown-item pdf-item"
            onClick={handlePdfClick}
          >
            <div className="item-icon-box pdf-icon-box">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M9 13v-1a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1h-2" />
                <path d="M9 17v-4" />
              </svg>
            </div>
            <div className="item-text-content">
              <span className="item-title">Download PDF</span>
              <span className="item-desc">Official formatted document (.pdf)</span>
            </div>
            <span className="format-badge pdf-badge">PDF</span>
          </button>

          <button
            type="button"
            className="report-dropdown-item excel-item"
            onClick={handleExcelClick}
          >
            <div className="item-icon-box excel-icon-box">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M8 13h8" />
                <path d="M8 17h8" />
                <path d="M10 9h4" />
              </svg>
            </div>
            <div className="item-text-content">
              <span className="item-title">Download Excel</span>
              <span className="item-desc">Spreadsheet data ledger (.xlsx)</span>
            </div>
            <span className="format-badge excel-badge">XLSX</span>
          </button>

          {onPrint && (
            <button
              type="button"
              className="report-dropdown-item print-item"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onPrint();
              }}
            >
              <div className="item-icon-box print-icon-box" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
              </div>
              <div className="item-text-content">
                <span className="item-title">Print</span>
                <span className="item-desc">Print-ready document</span>
              </div>
              <span className="format-badge" style={{ background: '#dcfce7', color: '#15803d', fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px' }}>PRINT</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
