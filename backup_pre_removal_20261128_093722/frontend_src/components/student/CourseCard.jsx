import React from 'react';
import { Link } from 'react-router-dom';

export default function CourseCard({ course, isEnrolled, onEnrollFree, onEnrollPaid }) {
  const isFree = course.price === 0;

  return (
    <div className="rounded-[14px] bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] overflow-hidden transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* Course Thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#F4F6FA] dark:bg-[#0A1220]">
          <img
            src={course.image}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=600&auto=format&fit=crop&q=80';
            }}
          />
          {isEnrolled ? (
            <div className="absolute top-3 right-3 bg-[#E2F5EC] text-[#0F7A4D] border border-[#A7F3D0] text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1">
              ✓ Registered
            </div>
          ) : (
            <div className="absolute top-3 right-3 bg-[#FFF1D6] text-[#9A5B00] border border-[#FDE68A] text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1">
              🔒 Not Registered
            </div>
          )}
        </div>

        {/* Course Info */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B4F8A] dark:text-[#4DA3FF] px-2.5 py-0.5 rounded-full bg-[#E8F1FB] dark:bg-[#15263F]">
              {course.category}
            </span>
            <span className="text-xs font-bold text-[#0B4F8A] dark:text-[#4DA3FF]">
              Rs. {(course.price || 2000).toLocaleString()}
            </span>
          </div>

          <h3 className="text-base font-bold text-[#0E1B2E] dark:text-[#E8EEF8] line-clamp-1 group-hover:text-[#0B4F8A] dark:group-hover:text-[#4DA3FF] transition-colors">
            {course.title}
          </h3>

          <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] line-clamp-2 leading-relaxed">
            {course.description}
          </p>

          <div className="pt-2 border-t border-[#E3E8F0] dark:border-[#22314A] flex items-center justify-between text-xs text-[#5D6B82] dark:text-[#93A3BD]">
            <span>{course.lessonCount || course.lessons?.length || 0} Lessons</span>
            <span>{course.duration}</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-5 pt-0">
        {isEnrolled ? (
          <Link
            to="/my-learning"
            className="w-full py-2.5 px-4 rounded-[10px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <span>Go to Course</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onEnrollPaid(course)}
            className="w-full py-2.5 px-4 rounded-[10px] bg-brand-navy hover:bg-brand-navyHover text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <span>Pay & Enroll • Rs. {(course.price || 2000).toLocaleString()}</span>
          </button>
        )}
      </div>
    </div>
  );
}
