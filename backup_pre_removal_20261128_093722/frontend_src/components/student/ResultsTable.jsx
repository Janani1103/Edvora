import React, { useState, useMemo } from 'react';
import ThemeSelect from '../common/ThemeSelect';

export const calculateLetterGrade = (score, maxScore = 100, existingGrade = '') => {
  if (existingGrade && /^[ABCSF]$/i.test(String(existingGrade).trim())) {
    return String(existingGrade).trim().toUpperCase();
  }
  const pct = maxScore > 0 ? (score / maxScore) * 100 : score;
  const num = Math.round(pct);
  if (num >= 75) return 'A';
  if (num >= 65) return 'B';
  if (num >= 55) return 'C';
  if (num >= 35) return 'S';
  return 'F';
};

const ALL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function ResultsTable({ results = [], onDownloadPdf }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [filterGrade, setFilterGrade] = useState('All');
  const [filterMonth, setFilterMonth] = useState('All');

  if (!results || results.length === 0) {
    return (
      <div className="p-8 text-center bg-brand-soft rounded-[14px] border border-brand-border">
        <p className="text-sm text-brand-muted">
          No assessment results published yet. Complete quizzes and assignments to see your grades here.
        </p>
      </div>
    );
  }

  const totalScorePct = results.reduce((acc, curr) => acc + (curr.score / curr.maxScore) * 100, 0);
  const averagePct = Math.round(totalScorePct / results.length);
  const maxScorePct = results.length > 0 ? Math.max(...results.map((r) => Math.round((r.score / r.maxScore) * 100))) : 0;

  const getLetterGradeBadge = (grade) => {
    switch (grade) {
      case 'A':
        return (
          <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700 shadow-xs">
            A
          </span>
        );
      case 'B':
        return (
          <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-lg text-xs font-black bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700 shadow-xs">
            B
          </span>
        );
      case 'C':
        return (
          <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-lg text-xs font-black bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 shadow-xs">
            C
          </span>
        );
      case 'S':
        return (
          <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-lg text-xs font-black bg-orange-100 text-orange-800 border border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-700 shadow-xs">
            S
          </span>
        );
      case 'F':
      default:
        return (
          <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-lg text-xs font-black bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700 shadow-xs">
            F
          </span>
        );
    }
  };

  const getResultBadge = (percentage, letterGrade) => {
    const isPass = percentage >= 35 && letterGrade !== 'F';
    if (isPass) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
          <svg className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          <span>Pass</span>
          <span className="text-[11px] font-medium opacity-70">({percentage}%)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
        <svg className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
        </svg>
        <span>Failed</span>
        <span className="text-[11px] font-medium opacity-70">({percentage}%)</span>
      </span>
    );
  };

  const renderTypeBadge = (type) => {
    const norm = String(type || 'Quiz').trim();
    if (norm.toLowerCase() === 'online') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
          Online
        </span>
      );
    }
    return (
      <span className="text-xs px-2.5 py-1 rounded-full bg-brand-soft border border-brand-border font-medium text-brand-text">
        {norm}
      </span>
    );
  };

  // Distinct options
  const uniqueCourses = useMemo(() => {
    return Array.from(new Set(results.map((r) => r.courseTitle).filter(Boolean))).sort();
  }, [results]);

  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(results.map((r) => r.type || 'Quiz').filter(Boolean))).sort();
  }, [results]);

  // Filtered & Sorted results
  const filteredResults = useMemo(() => {
    let list = results.filter((item) => {
      const pct = Math.round((item.score / item.maxScore) * 100);
      const letterGrade = calculateLetterGrade(item.score, item.maxScore, item.grade);
      const isPass = pct >= 35 && letterGrade !== 'F';
      const statusStr = isPass ? 'Pass' : 'Failed';

      if (filterCourse !== 'All' && (item.courseTitle || '').toLowerCase() !== filterCourse.toLowerCase()) {
        return false;
      }
      if (filterType !== 'All' && (item.type || 'Quiz').toLowerCase() !== filterType.toLowerCase()) {
        return false;
      }
      if (filterGrade !== 'All') {
        if (filterGrade === 'Pass' && !isPass) return false;
        if (filterGrade === 'Failed' && isPass) return false;
        if (['A', 'B', 'C', 'S', 'F'].includes(filterGrade) && letterGrade !== filterGrade) return false;
      }
      // Month Filter
      if (filterMonth !== 'All') {
        let matched = false;
        if (item.month && item.month.toLowerCase().includes(filterMonth.toLowerCase())) {
          matched = true;
        } else if (item.date) {
          const match = String(item.date).match(/^\d{4}-(\d{2})-\d{2}/);
          if (match) {
            const mIdx = parseInt(match[1], 10) - 1;
            if (mIdx >= 0 && mIdx < 12 && ALL_MONTHS[mIdx].toLowerCase() === filterMonth.toLowerCase()) {
              matched = true;
            }
          }
          if (!matched) {
            const d = new Date(item.date);
            if (!isNaN(d.getTime()) && ALL_MONTHS[d.getMonth()].toLowerCase() === filterMonth.toLowerCase()) {
              matched = true;
            }
          }
          if (!matched) {
            const dStr = String(item.date).toLowerCase();
            const fStr = filterMonth.toLowerCase();
            if (dStr.includes(fStr) || dStr.includes(fStr.slice(0, 3))) {
              matched = true;
            }
          }
        }
        if (!matched) return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesCourse = (item.courseTitle || '').toLowerCase().includes(q);
        const matchesTitle = (item.title || '').toLowerCase().includes(q);
        const matchesType = (item.type || '').toLowerCase().includes(q);
        const matchesDate = (item.date || '').toLowerCase().includes(q);
        const matchesGrade = letterGrade.toLowerCase() === q || `grade ${letterGrade.toLowerCase()}` === q;
        const matchesStatus = statusStr.toLowerCase() === q;
        if (!matchesCourse && !matchesTitle && !matchesType && !matchesDate && !matchesGrade && !matchesStatus) return false;
      }
      return true;
    });

    // Default: Sort by date newest first
    list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    return list;
  }, [results, filterCourse, filterType, filterGrade, filterMonth, searchTerm]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    filterCourse !== 'All' ||
    filterType !== 'All' ||
    filterGrade !== 'All' ||
    filterMonth !== 'All';

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterCourse('All');
    setFilterType('All');
    setFilterGrade('All');
    setFilterMonth('All');
  };

  return (
    <div className="space-y-6">
      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-[14px] bg-brand-soft border border-brand-border shadow-card">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-muted mb-1">
            Overall Average
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-brand-text">
              {averagePct}%
            </span>
            <span className="text-xs text-brand-success font-medium">
              Grade {calculateLetterGrade(averagePct, 100)} • Good Standing
            </span>
          </div>
        </div>

        <div className="p-5 rounded-[14px] bg-brand-soft border border-brand-border shadow-card">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-muted mb-1">
            Assessments Taken
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-brand-text">
              {results.length}
            </span>
            <span className="text-xs text-brand-muted">Completed</span>
          </div>
        </div>

        <div className="p-5 rounded-[14px] bg-brand-soft border border-brand-border shadow-card">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-muted mb-1">
            Highest Score
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-brand-navy">
              {maxScorePct}%
            </span>
            <span className="text-xs text-brand-success font-medium">
              Grade {calculateLetterGrade(maxScorePct, 100)} • Peak Grade
            </span>
          </div>
        </div>
      </div>

      {/* Dropdown Filters Bar */}
      <div className="p-3.5 rounded-[14px] bg-white border border-brand-border shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search course, assessment, grade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs p-2.5 pl-8 rounded-lg border border-slate-200 text-slate-800 outline-none focus:border-brand-navy"
          />
          <svg
            className="w-4 h-4 text-slate-400 absolute left-2.5 top-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700 font-bold"
            >
              ×
            </button>
          )}
        </div>

        {/* Course / Subject Filter */}
        <div>
          <ThemeSelect
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className={`w-full text-xs font-semibold ${filterCourse !== 'All' ? 'active-filter' : ''}`}
          >
            <option value="All">All Courses</option>
            {uniqueCourses.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </ThemeSelect>
        </div>

        {/* Assessment Type Filter */}
        <div>
          <ThemeSelect
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className={`w-full text-xs font-semibold ${filterType !== 'All' ? 'active-filter' : ''}`}
          >
            <option value="All">All Assessment Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </ThemeSelect>
        </div>

        {/* Result & Grade Filter */}
        <div>
          <ThemeSelect
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            className={`w-full text-xs font-semibold ${filterGrade !== 'All' ? 'active-filter' : ''}`}
          >
            <option value="All">All Results & Grades</option>
            <option value="Pass">Result: Pass (≥ 35%)</option>
            <option value="Failed">Result: Failed (&lt; 35%)</option>
            <option value="A">Grade A (≥ 75%)</option>
            <option value="B">Grade B (65% - 74%)</option>
            <option value="C">Grade C (55% - 64%)</option>
            <option value="S">Grade S (35% - 54%)</option>
            <option value="F">Grade F (&lt; 35%)</option>
          </ThemeSelect>
        </div>

        {/* Month Dropdown Filter + Reset */}
        <div className="flex items-center gap-1.5">
          <ThemeSelect
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className={`w-full text-xs font-semibold ${filterMonth !== 'All' ? 'active-filter' : ''}`}
          >
            <option value="All">All Months</option>
            {ALL_MONTHS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </ThemeSelect>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset all filters"
              className="p-2.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-hidden rounded-[14px] border border-brand-border bg-white shadow-card">
        {/* Table Toolbar Header */}
        <div className="px-5 py-3 border-b border-brand-border/80 flex items-center justify-between flex-wrap gap-2 bg-slate-50/60">
          <div className="text-xs font-bold text-slate-700">
            Showing {filteredResults.length} of {results.length} assessment {results.length === 1 ? 'record' : 'records'}
          </div>
          {onDownloadPdf && filteredResults.length > 0 && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-brand-navy hover:bg-brand-soft border border-brand-border transition-colors shadow-2xs"
              title="Download Transcript (PDF)"
            >
              <svg className="w-3.5 h-3.5 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Download Transcript (PDF)</span>
            </button>
          )}
        </div>
        {filteredResults.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-semibold text-brand-text">
              No results match your filter criteria.
            </p>
            <p className="text-xs text-brand-muted">
              Try searching with different terms or reset your filters.
            </p>
            <div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-semibold bg-brand-navy text-white rounded-lg hover:bg-brand-navyHover transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-brand-border bg-brand-soft/60 text-xs font-semibold text-brand-muted uppercase tracking-wider">
                  <th scope="col" className="py-3.5 px-4 sm:px-6">Course / Assessment</th>
                  <th scope="col" className="py-3.5 px-4 hidden sm:table-cell">Type</th>
                  <th scope="col" className="py-3.5 px-4 hidden md:table-cell">Date</th>
                  <th scope="col" className="py-3.5 px-4 text-center">Score</th>
                  <th scope="col" className="py-3.5 px-4 text-center">Grade</th>
                  <th scope="col" className="py-3.5 px-4 sm:px-6 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border text-brand-text">
                {filteredResults.map((item) => {
                  const pct = Math.round((item.score / item.maxScore) * 100);
                  const letterGrade = calculateLetterGrade(item.score, item.maxScore, item.grade);

                  return (
                    <tr key={item.id} className="hover:bg-brand-soft/40 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="font-semibold text-brand-text">
                          {item.courseTitle}
                        </div>
                        <div className="text-xs text-brand-muted mt-0.5">
                          {item.title}
                        </div>
                      </td>
                      <td className="py-4 px-4 hidden sm:table-cell">
                        {renderTypeBadge(item.type)}
                      </td>
                      <td className="py-4 px-4 hidden md:table-cell text-xs text-brand-muted">
                        {item.date}
                      </td>
                      <td className="py-4 px-4 text-center font-medium">
                        {item.score} <span className="text-brand-muted text-xs">/ {item.maxScore}</span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        {getLetterGradeBadge(letterGrade)}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        {getResultBadge(pct, letterGrade)}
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
  );
}
