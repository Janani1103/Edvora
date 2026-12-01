import React, { useState, useMemo } from 'react';
import { useStudent } from '../../context/StudentContext';
import CourseCard from '../../components/student/CourseCard';
import CheckoutModal from '../../components/student/CheckoutModal';
import ThemeSelect from '../../components/common/ThemeSelect';

export default function CoursesPage() {
  const {
    courses,
    isEnrolled,
    enrollCourse,
    processPayment,
  } = useStudent();

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'enrolled' | 'unregistered'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');
  const [filterPricing, setFilterPricing] = useState('All'); // 'All' | 'Free' | 'Paid'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'title_asc' | 'title_desc' | 'price_low' | 'price_high'
  const [selectedCourseForCheckout, setSelectedCourseForCheckout] = useState(null);

  const uniqueSubjects = useMemo(() => {
    return Array.from(new Set(courses.map((c) => c.title).filter(Boolean))).sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    let result = courses.filter((course) => {
      // Search
      const matchesSearch =
        !searchQuery.trim() ||
        course.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.instructor?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description?.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Registration Tab / Status
      const enrolled = isEnrolled(course.id);
      if (activeTab === 'enrolled' && !enrolled) return false;
      if (activeTab === 'unregistered' && enrolled) return false;

      // Subject Filter
      if (filterSubject !== 'All' && course.title?.toLowerCase() !== filterSubject.toLowerCase()) {
        return false;
      }

      // Pricing Filter
      if (filterPricing === 'Free' && (Number(course.price) || 0) > 0) return false;
      if (filterPricing === 'Paid' && (Number(course.price) || 0) <= 0) return false;

      return true;
    });

    // Sorting
    if (sortBy === 'title_asc') {
      result.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'title_desc') {
      result.sort((a, b) => (b.title || '').localeCompare(a.title || ''));
    } else if (sortBy === 'price_low') {
      result.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortBy === 'price_high') {
      result.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }

    return result;
  }, [courses, searchQuery, activeTab, filterSubject, filterPricing, sortBy, isEnrolled]);

  const handleEnrollPaid = (course) => {
    setSelectedCourseForCheckout(course);
  };

  const handleCompleteCheckout = (paymentDetails) => {
    if (selectedCourseForCheckout) {
      processPayment(selectedCourseForCheckout, paymentDetails);
      setSelectedCourseForCheckout(null);
    }
  };

  const enrolledCount = courses.filter((c) => isEnrolled(c.id)).length;
  const unregisteredCount = courses.length - enrolledCount;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterSubject !== 'All' ||
    filterPricing !== 'All' ||
    activeTab !== 'all' ||
    sortBy !== 'default';

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterSubject('All');
    setFilterPricing('All');
    setActiveTab('all');
    setSortBy('default');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-brand-border/60">
        <div>
          <h1 className="text-2xl font-bold text-brand-text tracking-tight flex items-center gap-2.5">
            <span>All Subjects</span>
            {courses.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-navy text-white">
                {filteredCourses.length} of {courses.length}
              </span>
            )}
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Browse all official subjects. Access your registered subjects or pay to enroll in new ones.
          </p>
        </div>

        {/* Status Pill Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-brand-soft border border-brand-border self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'all'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            All ({courses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('enrolled')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'enrolled'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            My Registered ({enrolledCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unregistered')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'unregistered'
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            Pay to Enroll ({unregisteredCount})
          </button>
        </div>
      </div>

      {/* Dropdown Filters Bar */}
      <div className="p-3.5 rounded-[14px] bg-white border border-brand-border shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search subjects, teachers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700 font-bold"
            >
              ×
            </button>
          )}
        </div>

        {/* Subject Filter Dropdown */}
        <div>
          <ThemeSelect
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
          >
            <option value="All">All Subjects</option>
            {uniqueSubjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </ThemeSelect>
        </div>

        {/* Registration Status Dropdown */}
        <div>
          <ThemeSelect
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
          >
            <option value="all">All Registrations</option>
            <option value="enrolled">My Registered ({enrolledCount})</option>
            <option value="unregistered">Pay to Enroll ({unregisteredCount})</option>
          </ThemeSelect>
        </div>

        {/* Pricing Filter Dropdown */}
        <div>
          <ThemeSelect
            value={filterPricing}
            onChange={(e) => setFilterPricing(e.target.value)}
          >
            <option value="All">All Pricing Types</option>
            <option value="Free">Free / Included</option>
            <option value="Paid">Paid / Premium</option>
          </ThemeSelect>
        </div>

        {/* Sort & Reset */}
        <div className="flex items-center gap-1.5">
          <ThemeSelect
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="default">Sort: Default</option>
            <option value="title_asc">Title (A - Z)</option>
            <option value="title_desc">Title (Z - A)</option>
            <option value="price_low">Fee: Low to High</option>
            <option value="price_high">Fee: High to Low</option>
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

      {/* Course Grid */}
      {filteredCourses.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-[14px] border border-brand-border space-y-3">
          <p className="text-base font-semibold text-brand-text">
            {courses.length === 0
              ? 'No subjects added by admin yet.'
              : 'No subjects match your filter criteria.'}
          </p>
          <p className="text-xs text-brand-muted">
            {courses.length === 0
              ? 'Subjects added by the administrator in the Admin Portal will appear here automatically.'
              : 'Try clearing some filters or searching with different keywords.'}
          </p>
          {hasActiveFilters && (
            <div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-semibold bg-brand-navy text-white rounded-lg hover:bg-brand-navyHover transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isEnrolled={isEnrolled(course.id)}
              onEnrollFree={enrollCourse}
              onEnrollPaid={handleEnrollPaid}
            />
          ))}
        </div>
      )}

      {selectedCourseForCheckout && (
        <CheckoutModal
          course={selectedCourseForCheckout}
          onClose={() => setSelectedCourseForCheckout(null)}
          onSuccess={handleCompleteCheckout}
        />
      )}
    </div>
  );
}
