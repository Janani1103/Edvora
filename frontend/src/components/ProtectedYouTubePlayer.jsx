import React from 'react';
import { ShieldCheck } from 'lucide-react';

export function extractYouTubeId(input = '') {
  const str = String(input).trim();
  if (!str) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
  try {
    const u = new URL(str);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.replace('/', '').split('/')[0] || '';
    }
    if (u.searchParams.get('v')) {
      return u.searchParams.get('v') || '';
    }
    const parts = u.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (embedIdx !== -1 && parts[embedIdx + 1]) {
      return parts[embedIdx + 1];
    }
  } catch {
    const match = str.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return '';
}

export default function ProtectedYouTubePlayer({ urlOrId, title = 'Lesson Video' }) {
  const videoId = extractYouTubeId(urlOrId);
  if (!videoId) {
    return (
      <div className="p-6 rounded-xl bg-slate-100 border border-slate-200 text-center text-xs text-slate-500">
        Invalid or missing YouTube link. Please enter a valid YouTube URL.
      </div>
    );
  }

  const embedSrc = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&iv_load_policy=3`;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="select-none space-y-2"
    >
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-sm">
        <iframe
          src={embedSrc}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        {/* Shield top bar (blocks YouTube title, Copy Link, and Share buttons) */}
        <div
          onContextMenu={(e) => e.preventDefault()}
          className="absolute top-0 left-0 right-0 h-14 z-10 cursor-default"
          title="Protected LMS View"
        />
        {/* Shield bottom-right YouTube logo link */}
        <div
          onContextMenu={(e) => e.preventDefault()}
          className="absolute bottom-0 right-10 w-24 h-10 z-10 cursor-default"
          title="Protected LMS View"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" /> View-only LMS player — link copying &amp; sharing disabled
        </span>
      </div>
    </div>
  );
}
