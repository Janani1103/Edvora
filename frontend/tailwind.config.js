/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: 'var(--primary, #6D28D9)',
          navyHover: 'var(--primary-hover, #8B5CF6)',
          accent: 'var(--primary-hover, #8B5CF6)',
          softTint: 'var(--primary-soft, #EDE5F5)',
          sidebarInactive: '#C4B5FD',
          bannerChipBg: 'var(--primary-soft, #EDE5F5)',
          bannerChipText: 'var(--primary, #6D28D9)',
          bannerLabel: 'var(--text-muted, #475569)',
          soft: 'var(--bg-page, #F7F4FC)',
          border: 'var(--border-color, #EDE5F5)',
          text: 'var(--text-main, #352052)',
          muted: 'var(--text-muted, #475569)',
          focus: 'var(--primary, #6D28D9)',
          error: '#C0392B',
          success: '#0F7A4D',
          warning: '#9A5B00',
          badgeRed: '#C0392B',
          // Dark mode tokens
          darkBg: 'var(--bg-page, #16082D)',
          darkSoft: 'var(--bg-surface, #241044)',
          darkBorder: '#352052',
          darkText: 'var(--text-main, #F7F4FC)',
          darkButton: 'var(--primary, #8B5CF6)',
        },
      },
      fontFamily: {
        poppins: ['var(--app-font)', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['var(--app-font)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      screens: {
        split: '860px',
        xs: '420px',
      },
    },
  },
  plugins: [],
};
