import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import { generateStudentIdCardPdf } from '../../utils/studentIdCardGenerator';
import { getImageUrl } from '../../utils/imageUtils';
import ApplyIdCardModal from '../../components/student/ApplyIdCardModal';

export default function StudentIdCardPage() {
  const { studentUser, resetIdCard } = useStudent();
  const { instituteName, logoUrl } = useSettings();
  const navigate = useNavigate();
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('card'); // 'card', 'apply'
  const [resetting, setResetting] = useState(false);

  const hasCard = Boolean(studentUser?.idCardNumber && studentUser?.idCardNumber.trim());
  const isRequested = Boolean(
    !hasCard && (studentUser?.idCardStatus === 'Requested' || studentUser?.idCardRequested)
  );

  const handlePrint = () => {
    window.print();
  };

  // Convert an image URL to base64 so jsPDF can embed it
  const loadImageAsBase64 = (url) =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          canvas.getContext('2d').drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/jpeg', 0.92));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const handleDownloadCardPdf = async () => {
    const profileUrl = studentUser?.profileImage
      ? getImageUrl(studentUser.profileImage)
      : null;

    const profileBase64 = await loadImageAsBase64(profileUrl);

    generateStudentIdCardPdf({
      name: studentUser?.name || 'STUDENT NAME',
      studentId: studentUser?.studentId || 'ID0001',
      idCardNumber: studentUser?.idCardNumber || 'WI-2026-PREVIEW',
      grade: studentUser?.grade || 'General',
      mobile: studentUser?.mobile || studentUser?.phone || studentUser?.guardianTelephone,
      instituteName: instituteName || 'Educo',
      instituteLogo: logoUrl || '',
      profileImageBase64: profileBase64,
    });
  };


  const handleResetCard = async () => {
    if (window.confirm('Are you sure you want to return to the ID Card application form?')) {
      setResetting(true);
      await resetIdCard();
      setActiveTab('apply');
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 hover:underline transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
              <span>Back to Portal</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-600 text-xs">/</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Student ID Card</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            Student ID Card
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {instituteName || 'Educo Institute'} identification, access pass & smart RFID institute card
          </p>
        </div>

        {/* Header Right Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Back to Portal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('card')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
              activeTab === 'card'
                ? 'bg-brand-navy text-white border-brand-navy'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>🪪</span>
            <span>View ID Card</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('apply');
              setIsApplyModalOpen(true);
            }}
            className="px-5 py-2 rounded-full bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
          >
            <span>✍️</span>
            <span>{hasCard ? 'Apply for New Card' : 'Apply for ID Card'}</span>
          </button>

          {hasCard && (
            <button
              type="button"
              disabled={resetting}
              onClick={handleResetCard}
              className="px-4 py-2 rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              title="Reset card to return to application screen"
            >
              <span>↺</span>
              <span>{resetting ? 'Resetting...' : 'Return to Apply Form'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Permanent Navigation Tabs (Always Available) */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'card'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          onClick={() => setActiveTab('card')}
        >
          <span>🪪</span>
          <span>{hasCard ? 'My Official ID Card' : 'View / Preview ID Card'}</span>
          {hasCard && (
            <span className="text-[10px] px-2 py-0.2 rounded-full bg-white/20 text-white font-semibold">
              Active
            </span>
          )}
        </button>

        <button
          type="button"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'apply'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          onClick={() => setActiveTab('apply')}
        >
          <span>✍️</span>
          <span>Apply for ID Card</span>
          {isRequested && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          )}
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'card' ? (
        /* ================= TAB 1: CARD VIEW / PREVIEW ================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Visual ID Card */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {hasCard ? 'Official Digital Pass & Institute Card' : 'Institute ID Card Preview'}
                </span>
                {hasCard ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    {studentUser?.idCardStatus || 'Active'}
                  </span>
                ) : isRequested ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    Request Pending (In Review)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                    Preview Mode (Not Issued Yet)
                  </span>
                )}
              </div>

              {!hasCard && !isRequested && (
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300 flex items-center justify-between gap-3">
                  <span>
                    💡 This is how your official {instituteName || 'Educo Institute'} Student ID Card will look once issued.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('apply');
                      setIsApplyModalOpen(true);
                    }}
                    className="px-3 py-1 rounded-lg bg-brand-navy hover:bg-brand-navyHover text-white font-bold text-xs shrink-0 transition-colors shadow-sm"
                  >
                    Apply Now →
                  </button>
                </div>
              )}

              {/* Physical Card Mockup */}
              <div
                className="student-portal-id-card id-card-mockup w-full max-w-md mx-auto aspect-[1.586/1] rounded-2xl text-white p-5 flex flex-col justify-between shadow-2xl border border-sky-400/40 relative overflow-hidden select-none"
                style={{
                  background: 'linear-gradient(135deg, #0B192C 0%, #092648 50%, #0B192C 100%)',
                  boxShadow: '0 20px 40px -15px rgba(2, 132, 199, 0.4), 0 0 0 1px rgba(56, 189, 248, 0.3)'
                }}
              >
                {/* Background watermarks */}
                <div className="absolute -right-12 -top-12 w-48 h-48 bg-sky-500/10 rounded-full blur-2xl pointer-events-none"></div>
                <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>

                {/* Top Bar */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 min-w-10 min-h-10 rounded-xl bg-white border border-white/40 flex items-center justify-center p-1 shadow-md shrink-0 overflow-hidden text-sky-600">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logo"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextElementSibling) {
                              e.currentTarget.nextElementSibling.style.display = 'flex';
                            }
                          }}
                        />
                      ) : null}
                      <span
                        className="font-black text-sky-600 text-base leading-none"
                        style={{ display: logoUrl ? 'none' : 'flex' }}
                      >
                        {(instituteName || 'Educo').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h4
                        className="id-card-inst-title text-xs font-black tracking-wider uppercase truncate max-w-[170px]"
                        style={{ color: '#FFFFFF' }}
                      >
                        {(instituteName || 'Educo').toUpperCase()}
                      </h4>
                      <p className="id-card-inst-sub text-[9px] tracking-widest uppercase font-semibold" style={{ color: '#BAE6FD' }}>
                        Smart Institute Pass
                      </p>
                    </div>
                  </div>
                  {/* Gold RFID Chip */}
                  <div className="w-9 h-7 rounded bg-amber-400/90 border border-amber-300 flex items-center justify-center shadow-inner">
                    <div className="w-6 h-4 border border-amber-600/40 rounded-sm"></div>
                  </div>
                </div>

                {/* Body Details */}
                <div className="flex gap-4 items-center my-auto py-2 relative z-10">
                  <div className="w-20 h-24 rounded-xl bg-slate-800/80 border border-white/20 flex flex-col items-center justify-center text-slate-400 shrink-0 shadow-inner overflow-hidden relative">
                    {studentUser?.profileImage ? (
                      <img
                        src={getImageUrl(studentUser.profileImage)}
                        alt={studentUser?.name || 'Student'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextElementSibling) {
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <div
                      className="w-full h-full flex flex-col items-center justify-center"
                      style={{ display: studentUser?.profileImage ? 'none' : 'flex' }}
                    >
                      <span className="text-3xl">👤</span>
                      <span className="text-[8px] font-semibold tracking-wider text-slate-300 uppercase mt-1">OFFICIAL</span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <h3
                      className="id-card-student-name text-base font-extrabold uppercase text-white truncate tracking-wide"
                      style={{ color: '#FFFFFF' }}
                    >
                      {studentUser?.name || 'STUDENT NAME'}
                    </h3>
                    <div
                      className="inline-block px-2 py-0.5 rounded font-mono font-bold text-xs"
                      style={{
                        background: 'rgba(56, 189, 248, 0.2)',
                        color: '#BAE6FD',
                        border: '1px solid rgba(56, 189, 248, 0.4)'
                      }}
                    >
                      {studentUser?.idCardNumber || 'WI-2026-PREVIEW'}
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] pt-1">
                      <div>
                        <span className="block text-[9px]" style={{ color: '#94A3B8' }}>Student ID:</span>
                        <span className="font-semibold" style={{ color: '#FFFFFF' }}>{studentUser?.studentId || 'ID0001'}</span>
                      </div>
                      <div>
                        <span className="block text-[9px]" style={{ color: '#94A3B8' }}>Grade / Class:</span>
                        <span className="font-semibold" style={{ color: '#FFFFFF' }}>{studentUser?.grade || 'General'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Bar: Barcode & Validity */}
                <div className="flex items-center justify-between border-t border-white/10 pt-2.5 relative z-10">
                  <div className="flex items-center gap-0.5 opacity-80 h-4">
                    <div className="w-1 h-full bg-white"></div>
                    <div className="w-0.5 h-full bg-white"></div>
                    <div className="w-1.5 h-full bg-white"></div>
                    <div className="w-0.5 h-full bg-white"></div>
                    <div className="w-1 h-full bg-white"></div>
                    <div className="w-2 h-full bg-white"></div>
                    <div className="w-0.5 h-full bg-white"></div>
                    <div className="w-1 h-full bg-white"></div>
                    <div className="w-2 h-full bg-white"></div>
                    <div className="w-0.5 h-full bg-white"></div>
                    <div className="w-1 h-full bg-white"></div>
                  </div>
                  <div className="text-[9px]" style={{ color: '#94A3B8' }}>
                    VALID THRU: <strong className="font-mono" style={{ color: '#FFFFFF' }}>12/2028</strong>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadCardPdf}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow"
                >
                  <span>📥</span>
                  <span>Download Card (PDF)</span>
                </button>

                {hasCard && (
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-2 shadow-sm"
                  >
                    <span>🖨️</span>
                    <span>Print Digital Pass</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('apply');
                    setIsApplyModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors flex items-center gap-2 shadow-sm"
                >
                  <span>✍️</span>
                  <span>{hasCard ? 'Apply for Replacement Card' : 'Apply for ID Card Now'}</span>
                </button>

                <Link
                  to="/dashboard"
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                  <span>Back to Dashboard</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Card Status & Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">
                ID Card Information
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Official Card Number:</span>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                    {studentUser?.idCardNumber || 'Not Issued Yet'}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Card Status:</span>
                  <span className="font-semibold text-slate-800 dark:text-white">
                    {studentUser?.idCardStatus || (isRequested ? 'Requested (Pending)' : 'Not Issued')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Payment Status:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {studentUser?.idCardPaymentStatus || (isRequested ? 'Pending' : 'Not applicable')}
                  </span>
                </div>
                {studentUser?.idCardFulfillment && (
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Fulfillment Method:</span>
                    <span className="font-semibold text-slate-800 dark:text-white capitalize">
                      {studentUser.idCardFulfillment === 'cod' ? 'Cash on Delivery' : 'Institute Pickup'}
                    </span>
                  </div>
                )}
                {studentUser?.idCardDeliveryDetails?.referenceNumber && (
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Tracking Reference:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {studentUser.idCardDeliveryDetails.referenceNumber}
                    </span>
                  </div>
                )}
              </div>

              {studentUser?.idCardStatus === 'Ready for pickup' && (
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300">
                  📍 <strong>Ready for Collection!</strong> Your physical smart card is prepared and ready for pickup at the {instituteName || 'Educo Institute'} counter.
                </div>
              )}

              {studentUser?.idCardStatus === 'Pending delivery' && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                  🚚 <strong>Delivery in Progress:</strong> Your card has been dispatched via courier to {studentUser.idCardDeliveryDetails?.city || 'your address'}.
                </div>
              )}

              {/* Action Buttons to Re-apply or Reset */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('apply');
                    setIsApplyModalOpen(true);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-brand-navy hover:bg-brand-navyHover text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>✍️</span>
                  <span>{hasCard ? 'Apply for Replacement Card' : 'Apply for ID Card'}</span>
                </button>

                {hasCard && (
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleResetCard}
                    className="w-full py-2 px-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <span>↺</span>
                    <span>{resetting ? 'Resetting...' : 'Reset Card & Return to Apply Screen'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : isRequested ? (
        /* ================= STATE 2: REQUEST SUBMITTED & PENDING ================= */
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-700 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-2xl shadow-md shadow-amber-500/30">
                🔔
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Application Status
                </span>
                <h3 className="text-lg font-extrabold text-slate-800 dark:text-white">
                  Student ID Card Request Pending
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your application for an official {instituteName || 'Educo Institute'} Student ID Card has been submitted and is currently being reviewed by administration. Once verified, the administration team will issue and print your card.
            </p>

            {/* Request Summary Box */}
            <div className="p-4 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-amber-200 dark:border-amber-800 text-xs space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700/60">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-semibold text-slate-800 dark:text-white">{studentUser?.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700/60">
                <span className="text-slate-500">Student ID:</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">{studentUser?.studentId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700/60">
                <span className="text-slate-500">Requested Fulfillment:</span>
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  {studentUser?.idCardFulfillment === 'cod' ? '🚚 Cash on Delivery (COD)' : '🏢 Institute Pickup'}
                </span>
              </div>
              {studentUser?.idCardFulfillment === 'cod' && (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-500">Delivery Destination:</span>
                    <span className="font-semibold text-slate-800 dark:text-white">
                      {studentUser?.idCardDeliveryDetails?.city || 'City specified'} ({studentUser?.idCardDeliveryDetails?.deliveryAddress || 'Address specified'})
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-500">Contact Number:</span>
                    <span className="font-semibold text-slate-800 dark:text-white">
                      {studentUser?.idCardDeliveryDetails?.contactNumber || studentUser?.mobile}
                    </span>
                  </div>
                </>
              )}
              {studentUser?.idCardRequestDate && (
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Submission Date:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {new Date(studentUser.idCardRequestDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              )}
            </div>

            {/* Application Progress Stepper */}
            <div className="pt-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-3">
                Application Timeline:
              </span>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-semibold">
                  ✓ Step 1: Requested
                </div>
                <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 font-bold animate-pulse">
                  ⏳ Step 2: Admin Review
                </div>
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                  Step 3: Card Issued
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('card')}
                className="px-5 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navyHover text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span>🪪</span>
                <span>View ID Card Preview</span>
              </button>
              <Link
                to="/courses"
                className="px-5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
                <span>Back to Dashboard</span>
              </Link>
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetCard}
                className="px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-800 dark:text-rose-300 font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span>↺</span>
                <span>{resetting ? 'Resetting...' : 'Cancel Request & Return to Apply Form'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ================= STATE 3: APPLY FOR ID CARD VIEW ================= */
        <div className="max-w-3xl mx-auto space-y-6">
          {hasCard && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs">
              <span className="text-sky-800 dark:text-sky-300">
                You currently have an active ID Card (<strong>{studentUser.idCardNumber}</strong>). You can apply for a replacement or re-issued card below.
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('card')}
                className="px-4 py-2 bg-brand-navy hover:bg-brand-navyHover text-white font-bold rounded-xl text-xs transition-colors shrink-0 shadow-sm"
              >
                View My Issued Card →
              </button>
            </div>
          )}

          {/* Hero Banner */}
          <div className="p-8 rounded-2xl bg-gradient-to-br from-sky-600 via-sky-700 to-indigo-800 text-white shadow-xl space-y-5 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                Official Institute Identity
              </span>
            </div>

            <div className="space-y-2 max-w-lg">
              <h2 className="text-2xl font-black tracking-tight text-white">
                Get Your Smart Institutional Student ID Card
              </h2>
              <p className="text-xs text-sky-100 leading-relaxed">
                Apply for your official {instituteName || 'Educo Institute'} Student ID Pass. Equipped with smart RFID technology for rapid institute entry, library borrowing, and official exam verification.
              </p>
            </div>

            {/* Direct Actions: Apply Now OR View My ID Card */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsApplyModalOpen(true)}
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-sky-800 font-bold text-xs transition-all shadow-lg hover:shadow-xl inline-flex items-center gap-2"
              >
                <span>Apply for Student ID Card Now</span>
                <span>→</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('card')}
                className="px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-all border border-white/30 backdrop-blur-sm inline-flex items-center gap-2 shadow"
              >
                <span>🪪</span>
                <span>{hasCard ? 'View My Issued ID Card' : 'Preview Student ID Card'}</span>
              </button>
            </div>
          </div>

          {/* Perks Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-2xl">🏫</span>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Institute Access</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tap your smart card for secure physical entry to facilities and study areas.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-2xl">📝</span>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Exam Verification</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Required identification for all mid-term and semester examinations.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <span className="text-2xl">🚚</span>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Flexible Delivery</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose free institute pickup or convenient Cash on Delivery to your doorstep.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      <ApplyIdCardModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
      />
    </div>
  );
}
