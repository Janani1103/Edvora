import React, { useState, useCallback, useEffect } from 'react';
import './AcademicMonthFilter.css';

const ALL_MONTHS = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'
];

const SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const ResetIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 .49-3.5" />
  </svg>
);

const CheckIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/**
 * AcademicMonthFilter
 *
 * Props:
 *   selectedMonths  string[]   – currently applied months (calendar-ordered)
 *   onChange        (months: string[]) => void  – called on every toggle / preset
 *   onApply         (months: string[]) => void  – called when "Apply filter" is clicked
 */
export default function AcademicMonthFilter({ selectedMonths = [], onChange, onApply }) {
  // Local draft – nothing changes upstream until Apply is clicked
  const [draft, setDraft] = useState(selectedMonths);

  useEffect(() => {
    setDraft(selectedMonths);
  }, [selectedMonths]);

  /* ── helpers ─────────────────────────────────────────────── */
  const setOrdered = useCallback((months) => {
    const ordered = ALL_MONTHS.filter((m) => months.includes(m));
    setDraft(ordered);
  }, []);

  const toggle = (month) => {
    setOrdered(
      draft.includes(month)
        ? draft.filter((m) => m !== month)
        : [...draft, month]
    );
  };

  /* ── presets ─────────────────────────────────────────────── */
  const applyPreset = (preset) => {
    const now = new Date();
    if (preset === 'this') {
      setOrdered([ALL_MONTHS[now.getMonth()]]);
    } else if (preset === 'last3') {
      const idxs = [0, 1, 2].map((i) => (now.getMonth() - i + 12) % 12);
      setOrdered(idxs.map((i) => ALL_MONTHS[i]));
    } else {
      setOrdered([...ALL_MONTHS]);
    }
  };

  const reset = () => setDraft([]);

  const handleApply = () => {
    onChange && onChange(draft);
    onApply && onApply(draft);
  };

  /* ── status text ─────────────────────────────────────────── */
  const statusText =
    draft.length === 0
      ? 'No month selected — showing all records'
      : draft.length === 12
      ? 'All 12 months selected'
      : `${draft.length} of 12 months selected`;

  return (
    <div className="amf-panel" role="group" aria-labelledby="amf-title">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="amf-header">
        <div className="amf-header-left">
          <span className="amf-icon-wrap" aria-hidden="true">
            <CalendarIcon />
          </span>
          <div>
            <p className="amf-title" id="amf-title">Filter by academic month</p>
            <p className="amf-status">{statusText}</p>
          </div>
        </div>

        <div className="amf-presets" aria-label="Quick presets">
          {[
            { key: 'this',  label: 'This month' },
            { key: 'last3', label: 'Last 3 months' },
            { key: 'all',   label: 'All months' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="amf-preset-pill"
              onClick={() => applyPreset(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Month grid ─────────────────────────────────────── */}
      <div className="amf-grid" role="group" aria-label="Month selection">
        {ALL_MONTHS.map((month, idx) => {
          const selected = draft.includes(month);
          return (
            <button
              key={month}
              type="button"
              role="checkbox"
              aria-checked={selected}
              aria-label={month}
              className={`amf-chip ${selected ? 'amf-chip--selected' : ''}`}
              onClick={() => toggle(month)}
            >
              <span className="amf-chip-label">{month}</span>
              <span className="amf-chip-indicator" aria-hidden="true">
                {selected && <CheckIcon />}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Divider ────────────────────────────────────────── */}
      <hr className="amf-divider" />

      {/* ── Footer ─────────────────────────────────────────── */}
      <div className="amf-footer">
        {/* Selected month chips */}
        <div className="amf-selected-chips" aria-live="polite" aria-label="Selected months">
          {draft.length === 0 ? (
            <span className="amf-no-selection">No months selected</span>
          ) : (
            draft.map((m) => (
              <span key={m} className="amf-selected-chip">
                {SHORT[ALL_MONTHS.indexOf(m)]}
                <button
                  type="button"
                  className="amf-chip-remove"
                  aria-label={`Remove ${m}`}
                  onClick={() => toggle(m)}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="amf-actions">
          <button
            type="button"
            className="amf-btn-reset"
            onClick={reset}
            disabled={draft.length === 0}
            aria-label="Reset month selection"
          >
            <ResetIcon />
            Reset
          </button>
          <button
            type="button"
            className="amf-btn-apply"
            onClick={handleApply}
          >
            Apply filter
          </button>
        </div>
      </div>
    </div>
  );
}

