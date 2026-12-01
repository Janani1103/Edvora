import React from 'react';

/**
 * WaveDivider - Elegant SVG wave transition between sections
 * @param {string} fill - SVG fill color (e.g. '#FFFFFF', '#F0F9FF', '#E0F2FE')
 * @param {boolean} flip - Flip vertically if true
 * @param {string} className - Additional CSS classes
 */
export const WaveDivider = ({ fill = '#FFFFFF', flip = false, className = '' }) => (
  <div className={`w-full overflow-hidden leading-none pointer-events-none select-none ${className} ${flip ? 'rotate-180' : ''}`}>
    <svg
      viewBox="0 0 1440 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-8 sm:h-12 md:h-16 block"
      preserveAspectRatio="none"
    >
      <path
        d="M0,32 C320,72 480,10 720,40 C960,70 1120,18 1440,38 L1440,80 L0,80 Z"
        fill={fill}
      />
    </svg>
  </div>
);

/**
 * GlowDivider - Modern division line with smooth animated glowing beam and pulse jewel
 */
export const GlowDivider = ({ className = '' }) => (
  <div className={`relative w-full py-6 flex items-center justify-center overflow-hidden ${className}`}>
    <div className="absolute inset-x-0 h-px division-glow-line opacity-80" />
    <div className="relative z-10 flex items-center justify-center px-4 bg-gradient-to-r from-transparent via-sky-50 to-transparent">
      <div className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-lg shadow-sky-400/50 animate-pulse-subtle" />
    </div>
  </div>
);

/**
 * SoftDivider - Very subtle horizontal separator with sky-blue tint
 */
export const SoftDivider = ({ className = '' }) => (
  <div className={`w-full max-w-6xl mx-auto px-4 ${className}`}>
    <div className="h-px w-full bg-gradient-to-r from-transparent via-sky-200/80 to-transparent" />
  </div>
);

export default { WaveDivider, GlowDivider, SoftDivider };
