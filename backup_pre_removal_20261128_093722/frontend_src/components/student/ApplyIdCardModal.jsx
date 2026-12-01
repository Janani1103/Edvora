import React, { useState } from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';

export default function ApplyIdCardModal({ isOpen, onClose, onSuccess }) {
  const { studentUser, requestIdCard, showToast } = useStudent();
  const { instituteName } = useSettings();
  const [fulfillment, setFulfillment] = useState('pickup');
  const [contactNumber, setContactNumber] = useState(
    studentUser?.mobile || studentUser?.guardianTelephone || studentUser?.phone || ''
  );
  const [city, setCity] = useState(
    studentUser?.city || studentUser?.town || ''
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    studentUser?.address || studentUser?.guardianAddress || ''
  );
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  if (!isOpen) return null;

  const cardFee = 500;
  const deliveryFee = fulfillment === 'cod' ? 150 : 0;
  const totalPayable = cardFee + deliveryFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};

    if (fulfillment === 'cod') {
      if (!contactNumber.trim()) {
        errs.contactNumber = 'Contact number is required for delivery';
      }
      if (!city.trim()) {
        errs.city = 'City / Town is required';
      }
      if (!deliveryAddress.trim()) {
        errs.deliveryAddress = 'Delivery address is required';
      }
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      const result = await requestIdCard({
        fulfillment,
        contactNumber: contactNumber.trim(),
        city: city.trim(),
        deliveryAddress: deliveryAddress.trim(),
        notes: notes.trim()
      });

      if (result.success) {
        setSubmittedSuccess(true);
        if (onSuccess) onSuccess(result.data);
      }
    } catch (err) {
      console.error('Failed to request ID card:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSubmittedSuccess(false);
    setErrors({});
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-sky-50 via-white to-blue-50 dark:from-slate-800/80 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-sky-500/20">
              🪪
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                Apply for Student ID Card
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official {instituteName || 'Educo Institute'} Smart Student ID Pass
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors text-lg"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        {submittedSuccess ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center text-3xl mx-auto shadow-inner">
              ✓
            </div>
            <h4 className="text-xl font-bold text-slate-800 dark:text-white">
              Request Submitted Successfully!
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
              Your request for a Student ID Card has been forwarded to the administration. The admin team will review your application and issue your smart card.
            </p>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-left text-xs text-slate-600 dark:text-slate-300 space-y-1.5 max-w-md mx-auto">
              <div className="flex justify-between">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-semibold text-slate-800 dark:text-white">{studentUser?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student ID:</span>
                <span className="font-semibold text-slate-800 dark:text-white">{studentUser?.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Selected Method:</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">
                  {fulfillment === 'cod' ? 'Cash on Delivery (Island-wide)' : 'Institute Pickup (Counter)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Payable:</span>
                <span className="font-bold text-slate-800 dark:text-white">Rs. {totalPayable.toLocaleString()}</span>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 bg-brand-navy hover:bg-brand-navyHover text-white font-semibold rounded-xl text-sm transition-all shadow-md"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Student Preview Box */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center">
                  {studentUser?.name ? studentUser.name.charAt(0).toUpperCase() : 'S'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    {studentUser?.name || 'Student'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ID: <strong className="text-sky-600 dark:text-sky-400">{studentUser?.studentId || 'ID0001'}</strong> • {studentUser?.grade || 'General'}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                Fee: Rs. 500
              </span>
            </div>

            {/* Step: Choose Fulfillment */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Select Card Delivery / Collection Option <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Option 1: Pickup */}
                <div
                  onClick={() => setFulfillment('pickup')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    fulfillment === 'pickup'
                      ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-2xl">🏢</span>
                    <input
                      type="radio"
                      name="fulfillment"
                      checked={fulfillment === 'pickup'}
                      onChange={() => setFulfillment('pickup')}
                      className="text-sky-600 focus:ring-sky-500 mt-1"
                    />
                  </div>
                  <div className="mt-2">
                    <h5 className="text-sm font-bold text-slate-800 dark:text-white">
                      Pickup at Institute
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Collect at Institute Student Services Desk
                    </p>
                    <div className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Card Fee: Rs. 500 (Free Collection)
                    </div>
                  </div>
                </div>

                {/* Option 2: COD */}
                <div
                  onClick={() => setFulfillment('cod')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    fulfillment === 'cod'
                      ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-2xl">🚚</span>
                    <input
                      type="radio"
                      name="fulfillment"
                      checked={fulfillment === 'cod'}
                      onChange={() => setFulfillment('cod')}
                      className="text-sky-600 focus:ring-sky-500 mt-1"
                    />
                  </div>
                  <div className="mt-2">
                    <h5 className="text-sm font-bold text-slate-800 dark:text-white">
                      Cash on Delivery (COD)
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Direct courier to your doorstep
                    </p>
                    <div className="mt-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                      Rs. 500 + Rs. 150 del. = Rs. 650
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* COD Details (if selected) */}
            {fulfillment === 'cod' && (
              <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-3 animate-fadeIn">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs uppercase tracking-wide">
                  <span>📍</span> Delivery Contact & Address Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+94 7X XXX XXXX"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                    {errors.contactNumber && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">{errors.contactNumber}</span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      City / Town <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Colombo, Kandy, Galle..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                    {errors.city && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">{errors.city}</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Street Address <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House No, Street, Landmark..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:border-sky-500"
                  />
                  {errors.deliveryAddress && (
                    <span className="text-[11px] text-rose-500 mt-0.5 block">{errors.deliveryAddress}</span>
                  )}
                </div>
              </div>
            )}

            {/* Optional Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Additional Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special remarks for administration"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Price Summary Bar */}
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">Total Amount to Pay</span>
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {fulfillment === 'cod' ? 'Pay cash to delivery courier' : 'Pay at institute counter on pickup'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-sky-600 dark:text-sky-400">
                  Rs. {totalPayable.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navyHover disabled:opacity-50 text-white font-bold text-xs transition-all shadow-md flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <span>Submit ID Card Request</span>
                    <span>→</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
