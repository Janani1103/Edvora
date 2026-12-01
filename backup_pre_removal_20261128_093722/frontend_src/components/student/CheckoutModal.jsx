import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';

export default function CheckoutModal({ course, onClose, onSuccess }) {
  const { classes, studentUser } = useStudent();
  const { instituteName, logoUrl } = useSettings();

  const [classMode, setClassMode] = useState(studentUser?.classType || 'Physical'); // 'Physical' | 'Online'
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);

  // Beneficiary / Cardholder full name defaults to official Institute Details
  const defaultInstituteName = instituteName || 'Educo Institute';
  const [nameOnCard, setNameOnCard] = useState(defaultInstituteName);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);

  const modalRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Find admin scheduled classes for this course
  const scheduledAdminClasses = useMemo(() => {
    if (!Array.isArray(classes)) return [];
    return classes.filter((cls) => {
      const cid = cls.courseId?._id || cls.courseId || cls.subjectId?._id || cls.subjectId;
      const matchesId = course?.id && cid && cid.toString() === course.id.toString();
      const matchesTitle = course?.title && (
        (cls.courseTitle && cls.courseTitle.toLowerCase() === course.title.toLowerCase()) ||
        (cls.title && cls.title.toLowerCase().includes(course.title.toLowerCase()))
      );
      return matchesId || matchesTitle;
    });
  }, [classes, course]);

  // Construct available schedule slots from admin classes, or provide standard upcoming institute slots
  const availableSlots = useMemo(() => {
    if (scheduledAdminClasses.length > 0) {
      return scheduledAdminClasses.map((cls, idx) => ({
        id: cls.id || cls._id || `admin-slot-${idx}`,
        day: cls.date || cls.classDay || 'Weekly Scheduled Session',
        time: cls.time || (cls.startTime && cls.endTime ? `${cls.startTime} - ${cls.endTime}` : '08:30 AM - 10:30 AM'),
        mode: cls.classType || 'Physical',
        location: cls.classLocation || (cls.classType === 'Online' ? 'Online Streaming' : 'Class Room A'),
        instructor: cls.instructor || course?.instructor || 'Faculty Teacher',
        isAdminScheduled: true
      }));
    }

    // Default institute schedules for this subject if no specific admin class row was found
    return [
      {
        id: 'slot-sat-morning',
        day: 'Every Saturday',
        time: '08:30 AM - 10:30 AM',
        mode: classMode,
        location: classMode === 'Online' ? 'Live Online Stream' : 'Main Class Room (Room 101)',
        instructor: course?.instructor || 'Educo Faculty',
        isAdminScheduled: false
      },
      {
        id: 'slot-sun-afternoon',
        day: 'Every Sunday',
        time: '01:00 PM - 03:00 PM',
        mode: classMode,
        location: classMode === 'Online' ? 'Live Online Stream' : 'Main Class Room (Room 102)',
        instructor: course?.instructor || 'Educo Faculty',
        isAdminScheduled: false
      },
      {
        id: 'slot-weekday-evening',
        day: 'Every Wednesday',
        time: '05:30 PM - 07:30 PM',
        mode: classMode,
        location: classMode === 'Online' ? 'Live Online Stream' : 'Digital Media Lab',
        instructor: course?.instructor || 'Educo Faculty',
        isAdminScheduled: false
      }
    ];
  }, [scheduledAdminClasses, course, classMode]);

  const selectedSchedule = availableSlots[selectedSlotIndex] || availableSlots[0];

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const groups = digits.match(/.{1,4}/g);
    return groups ? groups.join(' ') : digits;
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const handleCardChange = (e) => {
    setCardNumber(formatCardNumber(e.target.value));
    if (errors.cardNumber) setErrors((prev) => ({ ...prev, cardNumber: null }));
  };

  const handleExpiryChange = (e) => {
    setExpiry(formatExpiry(e.target.value));
    if (errors.expiry) setErrors((prev) => ({ ...prev, expiry: null }));
  };

  const handleCvvChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(val);
    if (errors.cvv) setErrors((prev) => ({ ...prev, cvv: null }));
  };

  const validate = () => {
    const errs = {};
    const cleanCard = cardNumber.replace(/\s+/g, '');
    if (cleanCard.length < 15) {
      errs.cardNumber = 'Enter a valid 16-digit card number';
    }
    if (expiry.length < 5) {
      errs.expiry = 'MM/YY required';
    } else {
      const [mm, yy] = expiry.split('/').map(Number);
      if (!mm || mm < 1 || mm > 12) errs.expiry = 'Invalid month (01-12)';
    }
    if (cvv.length < 3) {
      errs.cvv = '3-4 digits';
    }
    if (!nameOnCard.trim()) {
      errs.nameOnCard = 'Institute / cardholder name required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess({
        cardNumber,
        expiry,
        nameOnCard,
        classType: classMode,
        classDay: selectedSchedule?.day || 'Saturday',
        classTime: selectedSchedule?.time || '08:30 AM - 10:30 AM',
        classLocation: selectedSchedule?.location || (classMode === 'Online' ? 'Online Streaming' : 'Main Class Room'),
        selectedClassId: selectedSchedule?.id || null
      });
    }, 850);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 relative transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Modal Header */}
        <div className="mb-5 pr-8">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Official Course Enrollment
            </span>
          </div>
          <h2 id="modal-title" className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Enroll in {course?.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure your class mode, schedule, and complete enrollment payment to {defaultInstituteName}.
          </p>
        </div>

        {/* STEP 1: Choose Class Mode (Online vs Physical) */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            1. Select Class Mode <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setClassMode('Physical')}
              className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                classMode === 'Physical'
                  ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-850'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xl">🏫</span>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  classMode === 'Physical' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300'
                }`}>
                  {classMode === 'Physical' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-white block">Physical Class</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                  Attend in-person classes on campus
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setClassMode('Online')}
              className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                classMode === 'Online'
                  ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-850'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-2xl">🌐</span>
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  classMode === 'Online' ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300'
                }`}>
                  {classMode === 'Online' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-white block">Online Class</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                  Interactive live stream & recordings
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* STEP 2: Choose Admin Scheduled Class Date & Time */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              2. Select Scheduled Class Date & Time <span className="text-rose-500">*</span>
            </label>
            {scheduledAdminClasses.length > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                ✓ {scheduledAdminClasses.length} Admin Scheduled Slots
              </span>
            )}
          </div>

          <div className="space-y-2">
            {availableSlots.map((slot, index) => {
              const isSelected = selectedSlotIndex === index;
              return (
                <div
                  key={slot.id || index}
                  onClick={() => setSelectedSlotIndex(index)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}>
                      📅
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {slot.day}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 font-semibold">
                          ⏰ {slot.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        📍 {slot.location} • 👨‍🏫 {slot.instructor}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center">
                    <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      isSelected ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 dark:border-slate-600'
                    }`}>
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 3: Institute Payment Summary */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 mb-5 space-y-2">
          {/* Official Payee / Institute Banner */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <span className="text-lg">🏛️</span>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Official Payee / Institute
                </span>
                <span className="text-xs font-extrabold text-sky-700 dark:text-sky-300">
                  {defaultInstituteName}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
              Verified Merchant
            </span>
          </div>

          <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
            <span>Course Tuition Fee ({course?.title})</span>
            <span className="font-semibold text-slate-800 dark:text-white">
              Rs. {Number(course?.price || 0).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
            <span>Class Format & Schedule</span>
            <span className="font-semibold text-slate-800 dark:text-white">
              {classMode} • {selectedSchedule?.day} ({selectedSchedule?.time})
            </span>
          </div>
          <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
            <span>Curriculum Access & Student Pass</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Included</span>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-700/60 pt-2 flex justify-between items-center text-sm font-black text-slate-900 dark:text-white">
            <span>Total Payable:</span>
            <span className="text-base text-sky-600 dark:text-sky-400">
              Rs. {Number(course?.price || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* STEP 4: Payment Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Cardholder Full Name / Institute Beneficiary Name */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cardholder / Institute Beneficiary Name
              </label>
              <span className="text-[10px] text-sky-600 dark:text-sky-400 font-medium">
                🏛️ Institute Merchant Account
              </span>
            </div>
            <input
              type="text"
              value={nameOnCard}
              onChange={(e) => {
                setNameOnCard(e.target.value);
                if (errors.nameOnCard) setErrors((prev) => ({ ...prev, nameOnCard: null }));
              }}
              placeholder={`e.g. ${defaultInstituteName}`}
              className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium ${
                errors.nameOnCard
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-300 dark:border-slate-600 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
              }`}
            />
            {errors.nameOnCard && (
              <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.nameOnCard}</p>
            )}
          </div>

          {/* Card Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Card Number
            </label>
            <input
              type="text"
              value={cardNumber}
              onChange={handleCardChange}
              placeholder="4111 2222 3333 4444"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono tracking-wider outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white ${
                errors.cardNumber
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-300 dark:border-slate-600 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
              }`}
            />
            {errors.cardNumber && (
              <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.cardNumber}</p>
            )}
          </div>

          {/* Expiry & CVV */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expiry (MM/YY)
              </label>
              <input
                type="text"
                value={expiry}
                onChange={handleExpiryChange}
                placeholder="09/27"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white ${
                  errors.expiry
                    ? 'border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-slate-300 dark:border-slate-600 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
                }`}
              />
              {errors.expiry && (
                <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.expiry}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                CVV / CVC
              </label>
              <input
                type="password"
                value={cvv}
                onChange={handleCvvChange}
                placeholder="•••"
                maxLength={4}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white ${
                  errors.cvv
                    ? 'border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-slate-300 dark:border-slate-600 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
                }`}
              />
              {errors.cvv && (
                <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.cvv}</p>
              )}
            </div>
          </div>

          {/* Demo Note */}
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-300 font-medium flex items-center gap-2">
            <span className="text-base shrink-0">🔒</span>
            <span>Simulated Payment Gateway: Real credit cards are not charged. Payment will be credited to {defaultInstituteName}.</span>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full py-3.5 px-5 rounded-xl bg-brand-navy hover:bg-brand-navyHover disabled:opacity-70 text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 mt-2"
          >
            {isProcessing ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Confirming Enrollment & Payment...</span>
              </>
            ) : (
              <>
                <span>Confirm & Enroll • Rs. {Number(course?.price || 0).toLocaleString()}</span>
                <span>→</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
