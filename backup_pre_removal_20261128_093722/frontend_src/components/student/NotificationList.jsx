import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotificationList({ notifications = [], onMarkRead, onMarkAllRead }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'unread' 
    ? notifications.filter((n) => !n.read)
    : notifications;

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'class':
        return (
          <div className="w-9 h-9 rounded-full bg-brand-focus/15 text-brand-focus flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
        );
      case 'payment':
        return (
          <div className="w-9 h-9 rounded-full bg-brand-success/15 text-brand-success flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
      case 'quiz':
      case 'result':
        return (
          <div className="w-9 h-9 rounded-full bg-brand-navy/10 text-brand-navy flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          </div>
        );
      case 'exam':
      case 'exam-paper':
        return (
          <div className="w-9 h-9 rounded-full bg-purple-500/15 text-purple-600 flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
        );
      case 'notice':
        return (
          <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-9 h-9 rounded-full bg-brand-soft text-brand-muted flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      {/* Top Filter and Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#E3E8F0] dark:border-[#22314A]">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#FFFFFF] dark:bg-[#111C2E] border border-[#E3E8F0] dark:border-[#22314A]">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-[#0B4F8A] text-white'
                : 'text-[#5D6B82] dark:text-[#93A3BD] hover:text-[#0E1B2E] dark:hover:text-[#E8EEF8]'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filter === 'unread'
                ? 'bg-[#0B4F8A] text-white'
                : 'text-[#5D6B82] dark:text-[#93A3BD] hover:text-[#0E1B2E] dark:hover:text-[#E8EEF8]'
            }`}
          >
            Unread
            {unreadCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#C0392B] inline-block" />
            )}
          </button>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-semibold text-[#0B4F8A] dark:text-[#4DA3FF] hover:underline"
          >
            Mark all as read
          </button>
        )}
      </div>

      {/* Notifications List */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-[#FFFFFF] dark:bg-[#111C2E] rounded-[14px] border border-[#E3E8F0] dark:border-[#22314A]">
          <p className="text-sm text-[#5D6B82] dark:text-[#93A3BD]">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                onMarkRead && onMarkRead(item.id);
                if (item.type === 'exam-paper' || item.type === 'exam') {
                  navigate('/exam-papers');
                } else if (item.type === 'class') {
                  navigate('/classes');
                } else if (item.type === 'notice') {
                  navigate('/noticeboard');
                }
              }}
              className={`p-4 rounded-[14px] border transition-all cursor-pointer flex items-start gap-3.5 ${
                item.read
                  ? 'bg-[#FFFFFF] dark:bg-[#111C2E] border-[#E3E8F0] dark:border-[#22314A] opacity-80 hover:opacity-100'
                  : 'bg-[#E8F1FB] dark:bg-[#15263F] border-[#BAE6FD] dark:border-[#1E3A8A]'
              }`}
            >
              {getNotificationIcon(item.type)}

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className={`text-sm font-semibold truncate ${item.read ? 'text-[#0E1B2E] dark:text-[#E8EEF8]' : 'text-[#0B4F8A] dark:text-[#4DA3FF] font-bold'}`}>
                    {item.title}
                  </h4>
                  <span className="text-[11px] text-[#5D6B82] dark:text-[#93A3BD] shrink-0">
                    {item.timestamp}
                  </span>
                </div>
                <p className="text-xs text-[#5D6B82] dark:text-[#93A3BD] mt-1 leading-relaxed">
                  {item.message}
                </p>
              </div>

              {!item.read && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#C0392B] shrink-0 mt-1.5 ring-2 ring-white dark:ring-[#111C2E]" title="Unread" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
