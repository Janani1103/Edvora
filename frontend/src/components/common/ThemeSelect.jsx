import React, { useState, useRef, useEffect, useMemo } from 'react';
import './ThemeSelect.css';

/**
 * ThemeSelect
 * A 100% theme-adaptive, drop-in replacement for HTML <select>.
 * Solves the issue where Windows Chrome native OS <select> popups ignore custom theme colors
 * and hardcode a blue highlight.
 *
 * Usage 1 (With children like native select):
 * <ThemeSelect value={val} onChange={(e) => setVal(e.target.value)} className="leave-filter-select">
 *    <option value="All">All Employees</option>
 *    <option value="1">John Doe</option>
 * </ThemeSelect>
 *
 * Usage 2 (With options prop):
 * <ThemeSelect value={val} onChange={handleChange} options={[{ value: 'All', label: 'All' }]} />
 */
// Helper to extract text from complex React children (strings, numbers, arrays, elements)
const extractTextFromNode = (node) => {
  if (node === null || node === undefined) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join('');
  if (React.isValidElement(node) && node.props && node.props.children) {
    return extractTextFromNode(node.props.children);
  }
  return '';
};

// Capitalize words and format labels properly (e.g. "all" -> "All", "in_progress" -> "In Progress", "completed" -> "Completed")
const formatOptionLabel = (str) => {
  if (str === null || str === undefined) return '';
  let text = String(str).trim();
  if (!text) return '';

  // 1. If exact "all" or starts with "all "
  if (text.toLowerCase() === 'all') return 'All';
  if (text.toLowerCase().startsWith('all ')) {
    text = 'All ' + text.slice(4);
  }

  // 2. If it has underscores like in_progress
  if (text.includes('_')) {
    text = text
      .split('_')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
      .join(' ');
  }

  // 3. Ensure the string starts with a capital letter
  if (/^[a-z]/.test(text)) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  return text;
};

const ThemeSelect = ({
  value,
  onChange,
  options: optionsProp,
  children,
  placeholder = 'Select...',
  className = '',
  containerClassName = '',
  id,
  name,
  disabled = false,
  ariaLabel,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef(null);
  const menuRef = useRef(null);

  // Normalize options from either options prop or children <option>
  const parsedOptions = useMemo(() => {
    if (optionsProp && Array.isArray(optionsProp)) {
      return optionsProp.map((opt) => {
        let val = '';
        let lbl = '';
        if (typeof opt === 'object' && opt !== null) {
          val = String(opt.value ?? opt.id ?? '');
          lbl = formatOptionLabel(String(opt.label ?? opt.name ?? opt.value ?? ''));
        } else {
          val = String(opt ?? '');
          lbl = formatOptionLabel(String(opt ?? ''));
        }
        return { value: val, label: lbl };
      });
    }

    if (children) {
      const items = [];
      React.Children.forEach(children, (child) => {
        if (!child) return;
        if (child.type === 'option') {
          const optVal = String(child.props.value ?? '');
          const rawText = extractTextFromNode(child.props.children);
          let optLabel = formatOptionLabel(rawText);
          if (!optLabel) {
            optLabel = formatOptionLabel(String(optVal));
          }
          items.push({ value: optVal, label: optLabel });
        }
      });
      return items;
    }

    return [];
  }, [optionsProp, children]);

  // Current selected option
  const currentOption = useMemo(() => {
    const stringVal = String(value ?? '');
    return parsedOptions.find((opt) => opt.value === stringVal) || null;
  }, [parsedOptions, value]);

  // Display label
  const displayLabel = useMemo(() => {
    if (currentOption) {
      return formatOptionLabel(currentOption.label);
    }
    if (value !== undefined && value !== null && value !== '') {
      return formatOptionLabel(String(value));
    }
    return placeholder || 'Select...';
  }, [currentOption, value, placeholder]);

  // Reposition dropdown if overflows viewport right
  useEffect(() => {
    if (isOpen && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      if (rect.right > (window.innerWidth - 8)) {
        menuRef.current.classList.add('align-right');
      } else {
        menuRef.current.classList.remove('align-right');
      }
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle option select
  const handleSelect = (optValue) => {
    if (disabled) return;
    setIsOpen(false);
    if (onChange) {
      // Pass event-like object for 100% backward compatibility with native select
      onChange({
        target: {
          value: optValue,
          name,
          id
        }
      });
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(0);
      } else {
        setFocusedIndex((prev) => (prev < parsedOptions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(parsedOptions.length - 1);
      } else {
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : parsedOptions.length - 1));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen && focusedIndex >= 0 && focusedIndex < parsedOptions.length) {
        handleSelect(parsedOptions[focusedIndex].value);
      } else {
        setIsOpen((prev) => !prev);
      }
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`theme-select-container ${containerClassName}`}
    >
      {/* Trigger Button mimicking the input / select */}
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        className={`theme-select-trigger ${className} ${isOpen ? 'is-open' : ''}`}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || id || name || 'Select'}
      >
        <span className={`theme-select-value-text ${!currentOption ? 'theme-select-placeholder' : ''}`}>
          {displayLabel}
        </span>

        {/* Small theme-aware chevron arrow */}
        <svg
          className={`theme-select-chevron ${isOpen ? 'rotate-180' : ''}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Custom Theme Dropdown Menu */}
      {isOpen && (
        <div
          ref={menuRef}
          className="theme-select-dropdown"
          role="listbox"
        >
          {parsedOptions.length === 0 ? (
            <div className="theme-select-empty-msg">No options available</div>
          ) : (
            parsedOptions.map((opt, index) => {
              const isSelected = String(opt.value) === String(value ?? '');
              const isFocused = index === focusedIndex;

              return (
                <button
                  key={`${opt.value}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`theme-select-option ${isSelected ? 'is-selected' : ''} ${isFocused ? 'is-focused' : ''}`}
                  onClick={() => handleSelect(opt.value)}
                  onMouseEnter={() => setFocusedIndex(index)}
                >
                  <span>{opt.label}</span>
                  {isSelected && (
                    <svg
                      className="theme-select-check-icon"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default ThemeSelect;
export { ThemeSelect };
