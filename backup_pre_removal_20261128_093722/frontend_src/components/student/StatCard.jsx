import React from 'react';
import { Link } from 'react-router-dom';

export default function StatCard({ title, value, subtitle, icon, to }) {
  const content = (
    <div className="relative overflow-hidden rounded-[14px] bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs group h-full">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6B82] dark:text-[#93A3BD] mb-1">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0E1B2E] dark:text-[#E8EEF8] tracking-tight">
            {value}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-1.5 flex items-center gap-1">
              <span>{subtitle}</span>
            </p>
          )}
        </div>

        {icon && (
          <div
            className="stat-card-icon-bubble w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors"
            style={{
              backgroundColor: 'var(--primary-soft, #E8F1FB)',
              color: 'var(--primary, #0B4F8A)'
            }}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );

  if (to) {
    return <Link to={to} className="block no-underline">{content}</Link>;
  }

  return content;
}
