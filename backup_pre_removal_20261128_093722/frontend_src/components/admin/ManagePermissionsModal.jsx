import React, { useState, useEffect, useMemo, useRef } from 'react';
import './ManagePermissionsModal.css';
import { getImageUrl } from '../../utils/imageUtils';

// ─── Website Function SVG Icons (Matching Sidebar Outline Style) ──────────────

const DashboardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const EmployeeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const StudentsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

const SubjectsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const ClassIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
  </svg>
);

const MarksIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const ExamIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <path d="M9 16l2 2 4-4" />
  </svg>
);

const AttendanceIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const PaymentIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const ExpensesIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const SalaryIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const ExtraIncomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

const FinanceIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ─── Permission Groups Definition ─────────────────────────────────────────────

export const PERMISSION_GROUPS = [
  {
    id: 'overview',
    title: 'Overview',
    items: [
      {
        key: 'Dashboard',
        label: 'Dashboard',
        hint: 'View system analytics, overall KPIs, and institutional summary',
        Icon: DashboardIcon
      }
    ]
  },
  {
    id: 'people',
    title: 'People',
    items: [
      {
        key: 'Employee',
        label: 'Employee',
        hint: 'Manage staff profiles, employee records, and credentials',
        Icon: EmployeeIcon
      },
      {
        key: 'Students',
        label: 'Students',
        hint: 'View student enrollments, directories, and registrations',
        Icon: StudentsIcon
      }
    ]
  },
  {
    id: 'academics',
    title: 'Academics',
    items: [
      {
        key: 'Subjects',
        label: 'Subjects',
        hint: 'Configure courses, curricula, and subject assignments',
        Icon: SubjectsIcon
      },
      {
        key: 'Class',
        label: 'Class',
        hint: 'Schedule classroom sessions, timetable, and batch batches',
        Icon: ClassIcon
      },
      {
        key: 'Marks',
        label: 'Marks',
        hint: 'Enter, edit, and publish student scores and test results',
        Icon: MarksIcon
      },
      {
        key: 'Exam',
        label: 'Exam',
        hint: 'Create exams, set evaluation criteria, and exam timetables',
        Icon: ExamIcon
      },
      {
        key: 'Attendance',
        label: 'Attendance',
        hint: 'Track and verify daily attendance for students and employees',
        Icon: AttendanceIcon
      }
    ]
  },
  {
    id: 'finance',
    title: 'Finance',
    items: [
      {
        key: 'Payment',
        label: 'Payment',
        hint: 'Accept student fees, track billing transactions, and receipts',
        Icon: PaymentIcon
      },
      {
        key: 'Expenses',
        label: 'Expenses',
        hint: 'Record operational expenditures, vendor invoices, and costs',
        Icon: ExpensesIcon
      },
      {
        key: 'Salary',
        label: 'Salary',
        hint: 'Process employee monthly payroll, advances, and pay slips',
        Icon: SalaryIcon
      },
      {
        key: 'Extra Income',
        label: 'Extra income',
        hint: 'Log secondary institutional revenue and special earnings',
        Icon: ExtraIncomeIcon
      },
      {
        key: 'Finance',
        label: 'Finance',
        hint: 'Access accounting ledger, revenue analysis, and reports',
        Icon: FinanceIcon
      }
    ]
  }
];

// Helper to extract initials safely
const getInitials = (name) => {
  if (!name) return 'EM';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Normalize permissions dictionary to ensure all 13 keys exist as booleans
const normalizePermissions = (source) => {
  const norm = {};
  PERMISSION_GROUPS.forEach((group) => {
    group.items.forEach((item) => {
      // Support legacy 'Income' for 'Finance'
      if (item.key === 'Finance') {
        norm[item.key] = Boolean(source?.Finance || source?.Income);
      } else {
        norm[item.key] = Boolean(source?.[item.key]);
      }
    });
  });
  return norm;
};

/**
 * ManagePermissionsModal Component
 *
 * @param {boolean} isOpen - Whether the modal is visible
 * @param {object} employee - The employee record ({ _id, name, email, role, profileImage, permissions })
 * @param {object} initialPermissions - Optional initial permission override
 * @param {function} onClose - Triggered when modal is dismissed
 * @param {function} onSave - Async callback triggered on save: onSave(updatedPermissions)
 * @param {boolean} loading - Indicates if an asynchronous save request is in progress
 */
const ManagePermissionsModal = ({
  isOpen = true,
  employee,
  initialPermissions,
  onClose,
  onSave,
  loading = false
}) => {
  const modalRef = useRef(null);
  const overlayRef = useRef(null);

  // Baseline permissions state for comparison (change detection)
  const [initialSnapshot, setInitialSnapshot] = useState(() =>
    normalizePermissions(initialPermissions || employee?.permissions)
  );

  // Current active permissions state in modal
  const [permissions, setPermissions] = useState(() =>
    normalizePermissions(initialPermissions || employee?.permissions)
  );

  // Synchronize when employee or initialPermissions prop changes
  useEffect(() => {
    const fresh = normalizePermissions(initialPermissions || employee?.permissions);
    setInitialSnapshot(fresh);
    setPermissions(fresh);
  }, [employee?._id, initialPermissions]);

  // Image load error tracking
  const [imageError, setImageError] = useState(false);
  useEffect(() => {
    setImageError(false);
  }, [employee?._id, employee?.profileImage]);

  // Handle ESC key press and trap scroll
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  // Total and enabled counts
  const allKeys = useMemo(
    () => PERMISSION_GROUPS.flatMap((group) => group.items.map((i) => i.key)),
    []
  );
  const totalCount = allKeys.length; // 13

  const enabledCount = useMemo(() => {
    return allKeys.reduce((acc, key) => (permissions[key] ? acc + 1 : acc), 0);
  }, [permissions, allKeys]);

  // Change detection: Save is disabled until something has changed
  const hasChanges = useMemo(() => {
    return allKeys.some((key) => Boolean(permissions[key]) !== Boolean(initialSnapshot[key]));
  }, [permissions, initialSnapshot, allKeys]);

  if (!isOpen || !employee) return null;

  // Toggle single permission
  const handleTogglePermission = (key) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Toggle all permissions within a section
  const handleToggleSection = (group) => {
    const groupKeys = group.items.map((i) => i.key);
    const isAllSelected = groupKeys.every((key) => Boolean(permissions[key]));

    setPermissions((prev) => {
      const next = { ...prev };
      groupKeys.forEach((key) => {
        next[key] = !isAllSelected;
      });
      return next;
    });
  };

  // Reset to initial baseline
  const handleReset = () => {
    setPermissions({ ...initialSnapshot });
  };

  // Save changes
  const handleSave = () => {
    if (!hasChanges || loading) return;
    onSave?.(permissions);
  };

  // Backdrop click dismiss
  const handleBackdropClick = (e) => {
    if (e.target === overlayRef.current) {
      onClose?.();
    }
  };

  const avatarUrl = employee?.profileImage ? getImageUrl(employee.profileImage) : null;
  const showImage = Boolean(avatarUrl && !imageError);

  return (
    <div
      ref={overlayRef}
      className="manage-perm-overlay"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-perm-title"
    >
      <div ref={modalRef} className="manage-perm-modal" tabIndex={-1}>
        {/* ==================================================================
            1. HEADER: Title, Shield Icon, Close (X), and Employee Profile Card
            ================================================================== */}
        <div className="manage-perm-header">
          <div className="manage-perm-header-top">
            <div className="manage-perm-title-group">
              <div className="manage-perm-shield-tile" aria-hidden="true">
                <ShieldIcon />
              </div>
              <div>
                <h2 id="manage-perm-title" className="manage-perm-title">
                  Manage permissions
                </h2>
                <p className="manage-perm-subtitle">
                  Configure module access and security privileges for this staff member
                </p>
              </div>
            </div>

            <button
              type="button"
              className="manage-perm-close-btn"
              onClick={onClose}
              aria-label="Close modal"
              title="Close (Esc)"
            >
              <CloseIcon />
            </button>
          </div>

          {/* Employee Avatar, Full Name, Role & Email */}
          <div className="manage-perm-employee-card">
            <div className="manage-perm-avatar-wrapper">
              {showImage ? (
                <img
                  src={avatarUrl}
                  alt={employee.name || 'Employee avatar'}
                  className="manage-perm-avatar-img"
                  onError={() => setImageError(true)}
                />
              ) : (
                <span className="manage-perm-avatar-fallback">
                  {getInitials(employee?.name)}
                </span>
              )}
            </div>

            <div className="manage-perm-employee-meta">
              <div className="manage-perm-employee-name-row">
                <span className="manage-perm-employee-name">{employee.name || 'Unnamed Employee'}</span>
                <span className="manage-perm-role-pill">
                  <span className="manage-perm-role-dot" />
                  {employee.role || 'Staff'}
                </span>
              </div>
              <span className="manage-perm-employee-email">
                {employee.email || 'No email registered'}
              </span>
            </div>
          </div>
        </div>

        {/* ==================================================================
            2. SCROLLABLE BODY: Grouped Sections, Counts & Cards
            ================================================================== */}
        <div className="manage-perm-body">
          {PERMISSION_GROUPS.map((group) => {
            const groupKeys = group.items.map((i) => i.key);
            const enabledInGroup = groupKeys.filter((key) => Boolean(permissions[key])).length;
            const totalInGroup = groupKeys.length;
            const isAllSelected = enabledInGroup === totalInGroup;

            return (
              <section key={group.id} className="manage-perm-section" aria-labelledby={`perm-sec-${group.id}`}>
                <div className="manage-perm-section-header">
                  <div className="manage-perm-section-title-wrap">
                    <h3 id={`perm-sec-${group.id}`} className="manage-perm-section-title">
                      {group.title}
                    </h3>
                    <span className="manage-perm-section-count">
                      {enabledInGroup}/{totalInGroup}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="manage-perm-section-action-btn"
                    onClick={() => handleToggleSection(group)}
                    aria-label={`${isAllSelected ? 'Clear all' : 'Select all'} in ${group.title}`}
                  >
                    {isAllSelected ? 'Clear all' : 'Select all'}
                  </button>
                </div>

                <div className="manage-perm-grid">
                  {group.items.map((item) => {
                    const isEnabled = Boolean(permissions[item.key]);
                    const IconComponent = item.Icon;

                    return (
                      <div
                        key={item.key}
                        className={`manage-perm-card ${isEnabled ? 'is-enabled' : ''}`}
                        onClick={() => handleTogglePermission(item.key)}
                        onKeyDown={(e) => {
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault();
                            handleTogglePermission(item.key);
                          }
                        }}
                        tabIndex={0}
                        role="checkbox"
                        aria-checked={isEnabled}
                        aria-label={`${item.label} permission: ${isEnabled ? 'enabled' : 'disabled'}`}
                      >
                        {/* Function Icon Tile */}
                        <div className="manage-perm-card-icon-tile" aria-hidden="true">
                          <IconComponent />
                        </div>

                        {/* Label and Hint */}
                        <div className="manage-perm-card-text">
                          <span className="manage-perm-card-label">{item.label}</span>
                          <span className="manage-perm-card-hint">{item.hint}</span>
                        </div>

                        {/* Modern Toggle Switch */}
                        <div className="manage-perm-toggle-wrapper">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            aria-label={`Toggle ${item.label} permission`}
                            className={`manage-perm-toggle-switch ${isEnabled ? 'is-active' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePermission(item.key);
                            }}
                            tabIndex={-1}
                          >
                            <span className="manage-perm-toggle-thumb" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* ==================================================================
            3. STICKY FOOTER: Counter, Reset, Cancel and Save Buttons
            ================================================================== */}
        <div className="manage-perm-footer">
          <div className="manage-perm-footer-left">
            <span className="manage-perm-counter">
              <strong>{enabledCount}</strong> of {totalCount} enabled
            </span>
            <button
              type="button"
              className="manage-perm-reset-link"
              onClick={handleReset}
              disabled={!hasChanges}
              title={hasChanges ? 'Reset all changes back to original' : 'No changes to reset'}
            >
              Reset
            </button>
          </div>

          <div className="manage-perm-footer-right">
            <button
              type="button"
              className="manage-perm-cancel-btn"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="manage-perm-save-btn"
              onClick={handleSave}
              disabled={!hasChanges || loading}
              title={!hasChanges ? 'No changes to save' : 'Save permissions'}
            >
              {loading ? (
                <>
                  <span className="manage-perm-spinner" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                'Save permissions'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagePermissionsModal;
