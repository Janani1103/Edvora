// Dynamic Theme & Typography Manager for LMS Portals

export const AVAILABLE_FONTS = [
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', category: 'Modern Clean' },
  { id: 'Poppins', name: 'Poppins', category: 'Geometric Sans' },
  { id: 'Inter', name: 'Inter', category: 'Neutral UI' },
  { id: 'Outfit', name: 'Outfit', category: 'Contemporary' },
  { id: 'Roboto', name: 'Roboto', category: 'Classic Standard' },
  { id: 'Montserrat', name: 'Montserrat', category: 'Header Focused' },
  { id: 'Open Sans', name: 'Open Sans', category: 'Friendly & Readable' },
  { id: 'Lexend', name: 'Lexend', category: 'High Legibility' },
  { id: 'Manrope', name: 'Manrope', category: 'Geometric Tech' },
  { id: 'Raleway', name: 'Raleway', category: 'Elegant & Crisp' },
  { id: 'Urbanist', name: 'Urbanist', category: 'Futuristic Sans' },
  { id: 'Nunito', name: 'Nunito', category: 'Rounded & Soft' }
];

export const THEME_PRESETS = [
  {
    id: 'royal-dark-violet',
    name: 'Royal Dark Violet (Default)',
    primaryColor: '#6D28D9',
    primaryHoverColor: '#8B5CF6',
    primarySoftColor: '#EDE5F5',
    pageBgColor: '#F7F4FC',
    cardBgColor: '#FFFFFF',
    textColor: '#352052',
    textMutedColor: '#475569',
    headingColor: '#352052',
    darkPrimaryColor: '#8B5CF6',
    darkPageBgColor: '#16082D',
    darkCardBgColor: '#241044',
    darkTextColor: '#F7F4FC',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    primaryColor: '#0B4F8A',
    primaryHoverColor: '#083B66',
    primarySoftColor: '#E8F1FB',
    pageBgColor: '#F4F6FA',
    cardBgColor: '#FFFFFF',
    textColor: '#0E1B2E',
    textMutedColor: '#5D6B82',
    headingColor: '#0A2540',
    darkPrimaryColor: '#38BDF8',
    darkPageBgColor: '#0A1220',
    darkCardBgColor: '#111C2E',
    darkTextColor: '#E8EEF8',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'emerald-green',
    name: 'Emerald Green',
    primaryColor: '#059669',
    primaryHoverColor: '#047857',
    primarySoftColor: '#ECFDF5',
    pageBgColor: '#F2FAF6',
    cardBgColor: '#FFFFFF',
    textColor: '#062B1E',
    textMutedColor: '#4E6B61',
    headingColor: '#044E36',
    darkPrimaryColor: '#34D399',
    darkPageBgColor: '#061D15',
    darkCardBgColor: '#0B291F',
    darkTextColor: '#ECFDF5',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    primaryColor: '#7C3AED',
    primaryHoverColor: '#6D28D9',
    primarySoftColor: '#F5F3FF',
    pageBgColor: '#F8F6FF',
    cardBgColor: '#FFFFFF',
    textColor: '#1E1035',
    textMutedColor: '#625875',
    headingColor: '#3B1778',
    darkPrimaryColor: '#A78BFA',
    darkPageBgColor: '#120B24',
    darkCardBgColor: '#1C1236',
    darkTextColor: '#F5F3FF',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'crimson-scarlet',
    name: 'Crimson Scarlet',
    primaryColor: '#DC2626',
    primaryHoverColor: '#B91C1C',
    primarySoftColor: '#FEF2F2',
    pageBgColor: '#FFF5F5',
    cardBgColor: '#FFFFFF',
    textColor: '#2E0E0E',
    textMutedColor: '#755454',
    headingColor: '#5E1010',
    darkPrimaryColor: '#F87171',
    darkPageBgColor: '#1F0B0B',
    darkCardBgColor: '#2B1212',
    darkTextColor: '#FEE2E2',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'modern-indigo',
    name: 'Modern Indigo',
    primaryColor: '#4F46E5',
    primaryHoverColor: '#4338CA',
    primarySoftColor: '#EEF2FF',
    pageBgColor: '#F3F4FE',
    cardBgColor: '#FFFFFF',
    textColor: '#141433',
    textMutedColor: '#5B5C7D',
    headingColor: '#252166',
    darkPrimaryColor: '#818CF8',
    darkPageBgColor: '#0B0D1F',
    darkCardBgColor: '#141733',
    darkTextColor: '#EEF2FF',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'teal-cyan',
    name: 'Teal Cyan',
    primaryColor: '#0D9488',
    primaryHoverColor: '#0F766E',
    primarySoftColor: '#F0FDFA',
    pageBgColor: '#F1F9F8',
    cardBgColor: '#FFFFFF',
    textColor: '#082825',
    textMutedColor: '#496B68',
    headingColor: '#0A4A43',
    darkPrimaryColor: '#2DD4BF',
    darkPageBgColor: '#041816',
    darkCardBgColor: '#0A2724',
    darkTextColor: '#F0FDFA',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'amber-gold',
    name: 'Amber Gold',
    primaryColor: '#D97706',
    primaryHoverColor: '#B45309',
    primarySoftColor: '#FFFBEB',
    pageBgColor: '#FAF7F0',
    cardBgColor: '#FFFFFF',
    textColor: '#2B1A04',
    textMutedColor: '#6B5A42',
    headingColor: '#543004',
    darkPrimaryColor: '#FBBF24',
    darkPageBgColor: '#1C1304',
    darkCardBgColor: '#281E0B',
    darkTextColor: '#FEF3C7',
    darkHeadingColor: '#FFFFFF'
  },
  {
    id: 'midnight-slate',
    name: 'Midnight Slate',
    primaryColor: '#334155',
    primaryHoverColor: '#1E293B',
    primarySoftColor: '#F1F5F9',
    pageBgColor: '#F8FAFC',
    cardBgColor: '#FFFFFF',
    textColor: '#0F172A',
    textMutedColor: '#475569',
    headingColor: '#0F172A',
    darkPrimaryColor: '#94A3B8',
    darkPageBgColor: '#080C14',
    darkCardBgColor: '#0F172A',
    darkTextColor: '#F8FAFC',
    darkHeadingColor: '#FFFFFF'
  }
];

export const DEFAULT_THEME_CONFIG = {
  fontFamily: 'Plus Jakarta Sans',
  fontSize: '16px',
  themePreset: 'royal-dark-violet',
  // Colors (Light Mode — Royal Dark Violet + Soft Lavender)
  primaryColor: '#6D28D9',
  primaryHoverColor: '#8B5CF6',
  primarySoftColor: '#EDE5F5',
  pageBgColor: '#F7F4FC',
  cardBgColor: '#FFFFFF',
  textColor: '#352052',
  textMutedColor: '#475569',
  headingColor: '#352052',
  // Colors (Dark Mode)
  darkPrimaryColor: '#8B5CF6',
  darkPageBgColor: '#16082D',
  darkCardBgColor: '#241044',
  darkTextColor: '#F7F4FC',
  darkHeadingColor: '#FFFFFF'
};

const fontWeightsMap = {
  'Plus Jakarta Sans': '400;500;600;700;800',
  'Poppins': '400;500;600;700',
  'Inter': '400;500;600;700',
  'Outfit': '400;500;600;700',
  'Roboto': '400;500;700',
  'Montserrat': '400;500;600;700',
  'Open Sans': '400;500;600;700',
  'Lexend': '400;500;600;700',
  'Manrope': '400;500;600;700',
  'Raleway': '400;500;600;700',
  'Urbanist': '400;500;600;700',
  'Nunito': '400;500;600;700'
};

export const loadGoogleFont = (fontFamily) => {
  if (!fontFamily || typeof document === 'undefined') return;

  const weights = fontWeightsMap[fontFamily] || '400;500;600;700';
  const formattedFont = fontFamily.replace(/ /g, '+');
  const href = `https://fonts.googleapis.com/css2?family=${formattedFont}:wght@${weights}&display=swap`;

  let linkEl = document.getElementById(`dynamic-font-${formattedFont}`);
  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.id = `dynamic-font-${formattedFont}`;
    linkEl.rel = 'stylesheet';
    linkEl.href = href;
    document.head.appendChild(linkEl);
  }
};

export const getStoredThemeConfig = () => {
  try {
    const raw = localStorage.getItem('lms_theme_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_THEME_CONFIG, ...parsed };
    }
  } catch (e) {
    console.error('Failed to parse stored theme config', e);
  }
  return { ...DEFAULT_THEME_CONFIG };
};

export const applyThemeConfig = (config) => {
  if (typeof document === 'undefined') return;

  const safeConfig = { ...DEFAULT_THEME_CONFIG, ...(config || {}) };
  const {
    fontFamily,
    fontSize,
    primaryColor,
    primaryHoverColor,
    primarySoftColor,
    pageBgColor,
    cardBgColor,
    textColor,
    textMutedColor,
    headingColor,
    darkPrimaryColor,
    darkPageBgColor,
    darkCardBgColor,
    darkTextColor,
    darkHeadingColor
  } = safeConfig;

  // 1. Ensure Google Font is loaded
  if (fontFamily) {
    loadGoogleFont(fontFamily);
  }

  // 2. Set CSS root variables
  const root = document.documentElement;
  root.style.setProperty('--app-font', `'${fontFamily}', system-ui, -apple-system, sans-serif`);
  if (primaryColor) {
    root.style.setProperty('--primary', primaryColor);
    root.style.setProperty('--brand-navy', primaryColor);
    root.style.setProperty('--brand-focus', primaryColor);
  }
  if (primaryHoverColor) {
    root.style.setProperty('--primary-hover', primaryHoverColor);
    root.style.setProperty('--brand-navy-hover', primaryHoverColor);
  }
  if (primarySoftColor) root.style.setProperty('--primary-soft', primarySoftColor);
  if (pageBgColor) root.style.setProperty('--bg-page', pageBgColor);
  if (cardBgColor) root.style.setProperty('--bg-surface', cardBgColor);
  if (textColor) root.style.setProperty('--text-main', textColor);
  if (textMutedColor) root.style.setProperty('--text-muted', textMutedColor);

  // 3. Inject / update dynamic style block
  let styleEl = document.getElementById('lms-dynamic-theme-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'lms-dynamic-theme-style';
  }
  document.head.appendChild(styleEl);

  const css = `
    /* LMS Dynamic Typography & Theme Injected */
    :root {
      --app-font: '${fontFamily}', system-ui, -apple-system, sans-serif !important;
      --primary: ${primaryColor} !important;
      --primary-hover: ${primaryHoverColor} !important;
      --primary-soft: ${primarySoftColor} !important;
      --primary-navy: ${primaryColor} !important;
      --primary-navy-hover: ${primaryHoverColor} !important;
      --bg-page: ${pageBgColor} !important;
      --bg-surface: ${cardBgColor} !important;
      --text-main: ${textColor} !important;
      --text-muted: ${textMutedColor} !important;
      --heading-color: ${headingColor} !important;
      --att-primary: ${primaryColor} !important;
      --att-primary-hover: ${primaryHoverColor} !important;
      --att-accent: ${primaryColor} !important;
      --att-soft-tint: ${primarySoftColor} !important;
      --att-soft-border: ${primarySoftColor} !important;
      --leave-primary: ${primaryColor} !important;
      --leave-primary-hover: ${primaryHoverColor} !important;
      --leave-accent: ${primaryColor} !important;
      --leave-soft-tint: ${primarySoftColor} !important;
      --leave-soft-border: ${primarySoftColor} !important;
      --exam-primary: ${primaryColor} !important;
      --exam-primary-hover: ${primaryHoverColor} !important;
      --exam-accent: ${primaryColor} !important;
      --exam-soft-tint: ${primarySoftColor} !important;
      --exam-soft-tint-border: ${primarySoftColor} !important;
      --brand-navy: ${primaryColor} !important;
      --brand-navy-hover: ${primaryHoverColor} !important;
      --brand-focus: ${primaryColor} !important;
      --brand-banner-chip-bg: rgba(255, 255, 255, 0.22) !important;
      --brand-banner-chip-text: #ffffff !important;
      --brand-banner-label: rgba(255, 255, 255, 0.88) !important;
      --brand-sidebar-inactive: rgba(255, 255, 255, 0.7) !important;
    }

    *, *::before, *::after,
    html, body, button, input, select, textarea, optgroup, option,
    h1, h2, h3, h4, h5, h6, p, span, a, label, li, table, td, th {
      font-family: '${fontFamily}', system-ui, -apple-system, sans-serif !important;
    }

    /* =========================================================
       AUTH BRAND PANEL & AUTH CONTROLS DYNAMIC THEME
       ========================================================= */
    .auth-brand-panel {
      background: linear-gradient(145deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
      background-color: ${primaryColor} !important;
      box-sizing: border-box;
    }
    .auth-brand-panel * {
      box-sizing: border-box;
    }
    .auth-brand-content {
      background: transparent !important;
      background-color: transparent !important;
    }
    .auth-brand-headline {
      color: #ffffff !important;
    }
    .auth-brand-title {
      color: #ffffff !important;
    }
    .auth-brand-supporting {
      color: rgba(255, 255, 255, 0.88) !important;
    }
    .auth-brand-footer {
      color: rgba(255, 255, 255, 0.7) !important;
    }
    .auth-brand-badge {
      background: rgba(255, 255, 255, 0.22) !important;
      color: #ffffff !important;
      backdrop-filter: blur(4px);
    }
    .auth-brand-svg-decor path {
      stroke: #ffffff !important;
    }

    /* Auth Tab Buttons & Switch Links */
    .auth-tab-btn.active {
      background: ${primaryColor} !important;
      background-color: ${primaryColor} !important;
      color: #ffffff !important;
      box-shadow: 0 4px 12px ${primaryColor}40 !important;
    }
    .auth-switch-link {
      color: ${primaryColor} !important;
    }
    .auth-switch-link:hover {
      color: ${primaryHoverColor} !important;
    }
    .auth-forgot-link {
      color: ${primaryColor} !important;
    }
    .auth-mobile-title {
      color: ${primaryColor} !important;
    }
    .auth-input:focus {
      border-color: ${primaryColor} !important;
      box-shadow: 0 0 0 3px ${primaryColor}25 !important;
    }

    /* =========================================================
       LANDING PAGE: DARK SECTIONS HIGH-CONTRAST TEXT PROTECTION
       (PREVENTS TEXT FROM BEING HIDDEN ON DARK BACKGROUNDS)
       ========================================================= */
    .landing-page #home h1,
    .landing-page #home h2,
    #home h1,
    #home h2 {
      color: #FFFFFF !important;
    }
    .landing-page #home p,
    #home p {
      color: #E2E8F0 !important;
    }

    /* Hero Banner Dynamic Theme Overlay & Elements */
    .hero-banner-overlay,
    .landing-page #home .hero-banner-overlay,
    #home .hero-banner-overlay {
      background: linear-gradient(135deg, rgba(12, 23, 42, 0.82) 0%, ${primaryHoverColor || primaryColor}88 100%) !important;
    }

    .hero-badge,
    .landing-page #home .hero-badge,
    #home .hero-badge {
      background-color: ${primaryColor}33 !important;
      border-color: ${primaryColor}80 !important;
      color: #FFFFFF !important;
    }

    /* Top Utility Bar & Stats Strip Dynamic Backgrounds */
    .landing-page .landing-top-bar,
    .landing-page section.landing-top-bar {
      background: ${primaryHoverColor || primaryColor} !important;
      background-color: ${primaryHoverColor || primaryColor} !important;
      color: #FFFFFF !important;
    }

    .landing-page .landing-stats-banner,
    .landing-page section.landing-stats-banner {
      background: ${primaryColor} !important;
      background-color: ${primaryColor} !important;
      color: #FFFFFF !important;
    }

    .landing-page .landing-stats-banner p,
    .landing-page .landing-stats-banner span {
      color: #FFFFFF !important;
    }

    /* Results Banner */
    .landing-page section#results {
      background: ${primaryColor} !important;
      background-color: ${primaryColor} !important;
      color: #FFFFFF !important;
    }
    .landing-page section#results h2,
    .landing-page section#results p,
    .landing-page section#results span {
      color: #FFFFFF !important;
    }

    /* Footer & Contact Section — Dynamic Theme Background & High Contrast */
    .landing-page footer#contact,
    .landing-page .landing-footer-banner {
      background: ${primaryHoverColor || primaryColor} !important;
      background-color: ${primaryHoverColor || primaryColor} !important;
      color: #FFFFFF !important;
    }
    .landing-page footer#contact h4,
    .landing-page footer#contact .font-extrabold {
      color: #FFFFFF !important;
    }
    .landing-page footer#contact p,
    .landing-page footer#contact li,
    .landing-page footer#contact span {
      color: rgba(255, 255, 255, 0.9) !important;
    }
    .landing-page footer#contact a {
      color: rgba(255, 255, 255, 0.9) !important;
    }
    .landing-page footer#contact a:hover {
      color: #FFFFFF !important;
    }
    .landing-page footer#contact svg {
      color: #FFFFFF !important;
    }

    /* =========================================================
       LANDING PAGE: DYNAMIC THEME ACCENTS & CONTROLS
       ========================================================= */
    .landing-page .landing-section-tag,
    .landing-page [class*="text-[#0B4F8A]"],
    .landing-page nav a:hover {
      color: ${primaryColor} !important;
    }

    .landing-page .landing-section-divider,
    .landing-page div[class*="bg-[#0B4F8A]"],
    .landing-page span[class*="bg-[#0B4F8A]"],
    .landing-page button[class*="bg-[#0B4F8A]"] {
      background-color: ${primaryColor} !important;
    }

    .landing-page .landing-feature-icon-box,
    .landing-page .landing-faculty-badge,
    .landing-page .landing-testimonial-avatar,
    .landing-page [class*="bg-[#E8F1FB]"] {
      background-color: ${primarySoftColor || '#E8F1FB'} !important;
      color: ${primaryColor} !important;
    }

    .landing-page .landing-news-badge,
    .landing-page .landing-subject-badge {
      background-color: ${primaryColor} !important;
      color: #FFFFFF !important;
    }

    /* =========================================================
       LIGHT MODE GLOBAL THEME OVERRIDES (ADMIN DASHBOARD PAGES)
       ========================================================= */
    html:not(.dark) body:not(.auth-wrapper),
    html:not(.dark) .admin-dashboard,
    html:not(.dark) .admin-content,
    html:not(.dark) .admin-dashboard-container,
    html:not(.dark) .admin-main-content,
    html:not(.dark) .students-page,
    html:not(.dark) .students-content,
    html:not(.dark) .classes-view-page,
    html:not(.dark) .classes-view-content,
    html:not(.dark) .class-page,
    html:not(.dark) .class-content,
    html:not(.dark) .employee-page,
    html:not(.dark) .employee-content,
    html:not(.dark) .subjects-page,
    html:not(.dark) .subjects-content,
    html:not(.dark) .payment-page,
    html:not(.dark) .payment-content,
    html:not(.dark) .expenses-page,
    html:not(.dark) .expenses-content,
    html:not(.dark) .income-page,
    html:not(.dark) .income-content,
    html:not(.dark) .extra-income-page,
    html:not(.dark) .extra-income-content,
    html:not(.dark) .salary-page,
    html:not(.dark) .salary-content,
    html:not(.dark) .marks-page,
    html:not(.dark) .marks-content,
    html:not(.dark) .exam-page,
    html:not(.dark) .exam-content,
    html:not(.dark) .profile-page,
    html:not(.dark) .profile-content,
    html:not(.dark) .student-activities-page,
    html:not(.dark) .activities-page,
    html:not(.dark) .activities-content,
    html:not(.dark) .attendance-page,
    html:not(.dark) .attendance-content,
    html:not(.dark) .leave-page,
    html:not(.dark) .leave-content,
    html:not(.dark) .ep-page,
    html:not(.dark) .ep-main,
    html:not(.dark) .ep-content,
    html:not(.dark) .student-layout,
    html:not(.dark) .classes-page,
    html:not(.dark) .social-analytics-page-root,
    html:not(.dark) .social-analytics-container,
    html:not(.dark) .data-analytics-page-root,
    html:not(.dark) .data-analytics-container {
      background-color: ${pageBgColor} !important;
      color: ${textColor} !important;
    }

    /* Cards, containers, tables, forms across admin portal */
    html:not(.dark) .admin-content [class*="-card"]:not(button):not(a):not(input):not(span):not(svg):not([class*="-btn"]):not([class*="btn-"]):not([class*="badge"]):not([class*="pill"]):not([class*="tag"]):not([class*="dot"]):not(.physical-id-card-preview):not(.physical-id-card-preview *):not([class*="id-card"]):not([class*="id-card"] *):not([class*="backdrop"]):not([class*="overlay"]):not([class*="-backdrop"]):not([class*="-overlay"]):not(.forecast-banner-card):not(.forecast-banner-card *),
    html:not(.dark) .admin-dashboard [class*="-card"]:not(button):not(a):not(input):not(span):not(svg):not([class*="-btn"]):not([class*="btn-"]):not([class*="badge"]):not([class*="pill"]):not([class*="tag"]):not([class*="dot"]):not([class*="backdrop"]):not([class*="overlay"]):not([class*="-backdrop"]):not([class*="-overlay"]):not(.forecast-banner-card):not(.forecast-banner-card *),
    html:not(.dark) .metric-card,
    html:not(.dark) .dashboard-card,
    html:not(.dark) .ongoing-class-card,
    html:not(.dark) .top-course-card,
    html:not(.dark) .students-table-container,
    html:not(.dark) .student-form-container,
    html:not(.dark) .classes-table-container,
    html:not(.dark) .form-card,
    html:not(.dark) [class*="-table-card"],
    html:not(.dark) [class*="-form-container"]:not(.auth-form-container),
    html:not(.dark) [class*="-summary-card"],
    html:not(.dark) [class*="-details-card"],
    html:not(.dark) [class*="-stat-card"],
    html:not(.dark) .profile-card,
    html:not(.dark) .table-card,
    html:not(.dark) .table-responsive-wrapper,
    html:not(.dark) .ep-card,
    html:not(.dark) .ep-form-container,
    html:not(.dark) .ep-filters,
    html:not(.dark) .ep-q-card,
    html:not(.dark) .attendance-card,
    html:not(.dark) .leave-card,
    html:not(.dark) .activities-card {
      background-color: ${cardBgColor} !important;
    }

    /* Headings across admin portal (does not clobber auth headings, landing hero, or colorful hero cards) */
    html:not(.dark) .admin-content h1,
    html:not(.dark) .admin-content h2:not(.hero-title):not(.forecast-banner-title),
    html:not(.dark) .admin-content h3, 
    html:not(.dark) .admin-content h4,
    html:not(.dark) .admin-content h5,
    html:not(.dark) .admin-content h6,
    html:not(.dark) .admin-header-row h1,
    html:not(.dark) .students-header h1,
    html:not(.dark) .classes-view-header h1,
    html:not(.dark) .profile-header h1,
    html:not(.dark) .section-title,
    html:not(.dark) .page-header h1,
    html:not(.dark) .admin-dashboard h1,
    html:not(.dark) .admin-dashboard h2:not(.hero-title):not(.forecast-banner-title),
    html:not(.dark) .admin-dashboard h3,
    html:not(.dark) .ep-header h1,
    html:not(.dark) .ep-form-container h2,
    html:not(.dark) .ep-card-title,
    html:not(.dark) .attendance-page h1,
    html:not(.dark) .leave-page h1,
    html:not(.dark) .class-page h1,
    html:not(.dark) .activities-page h1 {
      color: ${headingColor} !important;
    }

    /* Hero Banner & Forecast Banner Contrast Protection (Crisp white text on colorful/dark banners) */
    .social-hero-card .hero-title,
    .social-hero-card h2,
    .social-hero-card h2.hero-title,
    h2.hero-title,
    .forecast-banner-card .forecast-banner-title,
    .forecast-banner-card h2,
    .forecast-banner-card h2.forecast-banner-title,
    h2.forecast-banner-title {
      color: #ffffff !important;
    }

    .social-hero-card .hero-desc,
    .social-hero-card p.hero-desc {
      color: rgba(255, 255, 255, 0.95) !important;
    }

    .social-hero-card .hero-category-tag {
      color: rgba(255, 255, 255, 0.9) !important;
    }

    .forecast-banner-card .forecast-banner-sub,
    .forecast-banner-card p.forecast-banner-sub {
      color: rgba(255, 255, 255, 0.95) !important;
    }

    /* Forecast Banner Card Theme Gradient & High-Contrast Protection */
    .forecast-banner-card,
    html:not(.dark) .forecast-banner-card {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor || primaryColor} 100%) !important;
      background-color: ${primaryColor} !important;
      border: 1px solid rgba(255, 255, 255, 0.25) !important;
      color: #ffffff !important;
      box-shadow: 0 10px 30px ${primaryColor}40 !important;
    }

    .forecast-banner-card .forecast-badge-pill,
    html:not(.dark) .forecast-banner-card .forecast-badge-pill {
      background: rgba(255, 255, 255, 0.22) !important;
      backdrop-filter: blur(8px) !important;
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.35) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
    }

    .forecast-banner-card .forecast-badge-pill * {
      color: #ffffff !important;
    }

    .forecast-banner-card .forecast-pill-group {
      background: rgba(0, 0, 0, 0.25) !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
    }

    .forecast-banner-card .forecast-pill-btn,
    .forecast-banner-card button.forecast-pill-btn {
      color: #ffffff !important;
      background: transparent !important;
      border: none !important;
      opacity: 0.9 !important;
    }

    .forecast-banner-card .forecast-pill-btn:hover:not(.active),
    .forecast-banner-card button.forecast-pill-btn:hover:not(.active) {
      background: rgba(255, 255, 255, 0.2) !important;
      color: #ffffff !important;
      opacity: 1 !important;
    }

    .forecast-banner-card .forecast-pill-btn.active,
    .forecast-banner-card button.forecast-pill-btn.active,
    html:not(.dark) .forecast-banner-card .forecast-pill-btn.active,
    html:not(.dark) .forecast-banner-card button.forecast-pill-btn.active {
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: ${primaryColor} !important;
      border: 1px solid #ffffff !important;
      font-weight: 800 !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22) !important;
      opacity: 1 !important;
    }

    .forecast-banner-card .forecast-pill-btn.active:hover,
    .forecast-banner-card button.forecast-pill-btn.active:hover {
      background: #f8fafc !important;
      background-color: #f8fafc !important;
      color: ${primaryHoverColor || primaryColor} !important;
      border-color: #f8fafc !important;
    }

    /* Muted text in admin portal */
    html:not(.dark) .admin-content [class*="-subtitle"],
    html:not(.dark) .admin-content [class*="-desc"]:not(.preset-desc):not(.hero-desc),
    html:not(.dark) .admin-content [class*="-hint"],
    html:not(.dark) .admin-content [class*="-meta"]:not(.badge):not(.pill),
    html:not(.dark) .ep-subtitle {
      color: ${textMutedColor} !important;
    }

    /* Table text in admin portal */
    html:not(.dark) .admin-content td,
    html:not(.dark) .table-responsive-wrapper td {
      color: ${textColor} !important;
    }

    /* =========================================================
       PHYSICAL ID CARD PRESERVATION (IMMUNE TO THEME OVERRIDES)
       ========================================================= */
    /* Physical ID card preview retains its authentic institutional RFID pass design */

    /* =========================================================
       ALL BUTTONS & ACTION CONTROLS (ADMIN & STUDENT PORTALS)
       ========================================================= */
    /* Primary Action, Add, Create, Clock-in, and Submit Buttons */
    button.submit-btn,
    button[type="submit"]:not(.clear-btn):not(.cancel-btn):not([class*="delete"]):not([class*="cancel"]):not([class*="reset"]):not([class*="close"]),
    button.btn-primary,
    button.btn-save,
    button.btn-add,
    button.btn-action-primary,
    button.btn-clock-in-gradient,
    button.btn-request-leave-primary,
    button.add-student-btn-gradient,
    button.apply-id-card-btn-gradient,
    button.add-subject-btn-gradient,
    button.add-employee-btn-gradient,
    button.add-class-btn-gradient,
    button.add-exam-btn-gradient,
    button.add-paper-btn-gradient,
    button.add-expense-btn-gradient,
    button.add-income-btn-gradient,
    button.add-extra-income-btn,
    button.add-activity-btn-gradient,
    button.btn-add-monthly-salary,
    button.btn-add-commission-gradient,
    button.btn-add-income-gradient,
    button.btn-action-pay-green,
    button.btn-filter-solid-green,
    button.filter-toggle-btn,
    .filter-toggle-btn,
    button.mark-attendance-btn,
    .mark-attendance-btn,
    button.refresh-btn-gradient,
    .refresh-btn-gradient,
    button.pay-generate-btn,
    button.action-sky-btn,
    button.confirm-cod-btn,
    button.hero-cta-btn,
    button.login-btn,
    button.auth-submit-btn,
    button.btn-enroll,
    button.btn-register,
    button.attempt-class-btn-page,
    button.print-card-action-btn,
    button.ep-create-btn,
    .ep-create-btn,
    button.ep-submit-btn,
    .ep-submit-btn,
    button.ep-add-q-btn,
    .ep-add-q-btn,
    button.btn-checkout,
    button.view-course-btn,
    button.enroll-btn,
    button.continue-btn,
    button.btn-filter,
    button[class*="btn-primary"],
    button[class*="btn-add"],
    button[class*="btn-save"],
    button[class*="btn-create"],
    button[class*="btn-submit"],
    button[class*="profile-save-btn"],
    button[class*="btn-generate"],
    button[class*="-btn-gradient"],
    button[class*="btn-gradient"],
    button[class*="add-"][class*="-btn"],
    button[class*="apply-"][class*="-btn"],
    button[class*="clock-in"],
    button[class*="request-leave"],
    .btn-clock-in-gradient,
    .btn-request-leave-primary,
    .add-student-btn-gradient,
    .apply-id-card-btn-gradient,
    .add-subject-btn-gradient,
    .add-employee-btn-gradient,
    .add-class-btn-gradient,
    .add-exam-btn-gradient,
    .add-paper-btn-gradient,
    .add-expense-btn-gradient,
    .add-income-btn-gradient,
    .add-activity-btn-gradient,
    .add-extra-income-btn,
    .print-card-action-btn,
    .btn-primary,
    .btn-save,
    .btn-add,
    .btn-submit,
    .submit-btn,
    .btn-action-primary,
    .btn-enroll,
    .btn-register,
    .hero-cta-btn,
    .attempt-class-btn-page,
    .bg-brand-navy,
    [class*="bg-brand-navy"]:not(.physical-id-card-preview):not(.physical-id-card-preview *),
    [class*="btn-add-"],
    .btn-add-income-gradient,
    .pay-generate-btn,
    .action-sky-btn,
    .confirm-cod-btn,
    .month-chip-btn.selected,
    .breakdown-chip-btn.active,
    .marks-tab-btn.active,
    .add-marks-btn,
    .btn-view-paper-gradient,
    .btn-reset-search-pill,
    button[class*="bg-[#0B4F8A]"]:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    a[class*="bg-[#0B4F8A]"]:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    button[class*="bg-sky-600"]:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *):not([class*="id-card"] *),
    a[class*="bg-sky-600"]:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *):not([class*="id-card"] *),
    .landing-upload-btn,
    button.landing-upload-btn,
    .btn-theme-save,
    button.btn-theme-save,
    .change-photo-btn,
    button.change-photo-btn,
    .profile-save-btn,
    button.profile-save-btn,
    .hero-cta-btn,
    button.hero-cta-btn,
    .social-action-btn.btn-refresh,
    button.social-action-btn.btn-refresh,
    .granularity-pill.pill-active,
    button.granularity-pill.pill-active,
    .analytics-export-btn,
    button.analytics-export-btn,
    .data-tab-btn.active,
    button.data-tab-btn.active,
    .social-report-modal-btn.btn-pdf,
    button.social-report-modal-btn.btn-pdf,
    .bundle-download-btn.btn-pdf,
    button.bundle-download-btn.btn-pdf {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
      background-color: ${primaryColor} !important;
      border: 1.5px solid ${primaryColor} !important;
      color: #FFFFFF !important;
      box-shadow: 0 4px 14px ${primaryColor}38 !important;
    }

    button.submit-btn:hover:not(:disabled),
    button[type="submit"]:not(.clear-btn):not(.cancel-btn):not([class*="delete"]):not([class*="cancel"]):not([class*="reset"]):not([class*="close"]):hover:not(:disabled),
    button.btn-primary:hover:not(:disabled),
    button.btn-save:hover:not(:disabled),
    button.btn-add:hover:not(:disabled),
    button.btn-action-primary:hover:not(:disabled),
    button.btn-clock-in-gradient:hover:not(:disabled),
    button.btn-request-leave-primary:hover:not(:disabled),
    button.add-student-btn-gradient:hover:not(:disabled),
    button.apply-id-card-btn-gradient:hover:not(:disabled),
    button.add-subject-btn-gradient:hover:not(:disabled),
    button.add-employee-btn-gradient:hover:not(:disabled),
    button.add-class-btn-gradient:hover:not(:disabled),
    button.add-exam-btn-gradient:hover:not(:disabled),
    button.add-paper-btn-gradient:hover:not(:disabled),
    button.add-expense-btn-gradient:hover:not(:disabled),
    button.add-income-btn-gradient:hover:not(:disabled),
    button.add-extra-income-btn:hover:not(:disabled),
    button.add-activity-btn-gradient:hover:not(:disabled),
    button.btn-add-monthly-salary:hover:not(:disabled),
    button.btn-add-commission-gradient:hover:not(:disabled),
    button.btn-add-income-gradient:hover:not(:disabled),
    button.btn-action-pay-green:hover:not(:disabled),
    button.btn-filter-solid-green:hover:not(:disabled),
    button.filter-toggle-btn:hover:not(:disabled),
    .filter-toggle-btn:hover:not(:disabled),
    button.pay-generate-btn:hover:not(:disabled),
    button.action-sky-btn:hover:not(:disabled),
    button.confirm-cod-btn:hover:not(:disabled),
    button.hero-cta-btn:hover:not(:disabled),
    button.login-btn:hover:not(:disabled),
    button.auth-submit-btn:hover:not(:disabled),
    button.btn-enroll:hover:not(:disabled),
    button.btn-register:hover:not(:disabled),
    button.attempt-class-btn-page:hover:not(:disabled),
    button.print-card-action-btn:hover:not(:disabled),
    button.ep-create-btn:hover:not(:disabled),
    .ep-create-btn:hover,
    button.ep-submit-btn:hover:not(:disabled),
    .ep-submit-btn:hover,
    button.ep-add-q-btn:hover:not(:disabled),
    .ep-add-q-btn:hover,
    button.btn-checkout:hover:not(:disabled),
    button.view-course-btn:hover:not(:disabled),
    button.enroll-btn:hover:not(:disabled),
    button.continue-btn:hover:not(:disabled),
    button.btn-filter:hover:not(:disabled),
    button[class*="btn-primary"]:hover:not(:disabled),
    button[class*="btn-add"]:hover:not(:disabled),
    button[class*="btn-save"]:hover:not(:disabled),
    button[class*="btn-create"]:hover:not(:disabled),
    button[class*="btn-submit"]:hover:not(:disabled),
    button[class*="profile-save-btn"]:hover:not(:disabled),
    button[class*="btn-generate"]:hover:not(:disabled),
    button[class*="-btn-gradient"]:hover:not(:disabled),
    button[class*="btn-gradient"]:hover:not(:disabled),
    button[class*="add-"][class*="-btn"]:hover:not(:disabled),
    button[class*="apply-"][class*="-btn"]:hover:not(:disabled),
    button[class*="clock-in"]:hover:not(:disabled),
    button[class*="request-leave"]:hover:not(:disabled),
    .btn-clock-in-gradient:hover:not(:disabled),
    .btn-request-leave-primary:hover:not(:disabled),
    .add-student-btn-gradient:hover:not(:disabled),
    .apply-id-card-btn-gradient:hover:not(:disabled),
    .add-subject-btn-gradient:hover:not(:disabled),
    .add-employee-btn-gradient:hover:not(:disabled),
    .add-class-btn-gradient:hover:not(:disabled),
    .add-exam-btn-gradient:hover:not(:disabled),
    .add-paper-btn-gradient:hover:not(:disabled),
    .add-expense-btn-gradient:hover:not(:disabled),
    .add-income-btn-gradient:hover:not(:disabled),
    .add-activity-btn-gradient:hover:not(:disabled),
    .add-extra-income-btn:hover:not(:disabled),
    .print-card-action-btn:hover,
    .btn-primary:hover,
    .btn-save:hover,
    .btn-add:hover,
    .btn-submit:hover,
    .submit-btn:hover,
    .btn-enroll:hover,
    .btn-register:hover,
    .hero-cta-btn:hover,
    .attempt-class-btn-page:hover,
    .bg-brand-navy:hover,
    [class*="bg-brand-navy"]:hover,
    [class*="hover:bg-brand-navyHover"]:hover,
    [class*="btn-add-"]:hover,
    .btn-add-income-gradient:hover,
    .pay-generate-btn:hover,
    .action-sky-btn:hover,
    .confirm-cod-btn:hover,
    .month-chip-btn.selected:hover,
    .breakdown-chip-btn.active:hover,
    .marks-tab-btn.active:hover,
    .add-marks-btn:hover,
    .btn-view-paper-gradient:hover,
    button.mark-attendance-btn:hover:not(:disabled),
    .mark-attendance-btn:hover,
    button.refresh-btn-gradient:hover:not(:disabled),
    .refresh-btn-gradient:hover,
    button[class*="bg-[#0B4F8A]"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    a[class*="bg-[#0B4F8A]"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    button[class*="bg-sky-600"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *):not([class*="id-card"] *),
    a[class*="bg-sky-600"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *):not([class*="id-card"] *),
    [class*="hover:bg-[#083c68]"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    [class*="hover:bg-[#083B66]"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *),
    [class*="hover:bg-sky-700"]:hover:not(.physical-id-card-preview *):not([class*="id-card-mockup"] *):not([class*="id-card"] *),
    .landing-upload-btn:hover:not(:disabled),
    button.landing-upload-btn:hover:not(:disabled),
    .btn-theme-save:hover:not(:disabled),
    button.btn-theme-save:hover:not(:disabled),
    .change-photo-btn:hover:not(:disabled),
    button.change-photo-btn:hover:not(:disabled),
    .profile-save-btn:hover:not(:disabled),
    button.profile-save-btn:hover:not(:disabled),
    .hero-cta-btn:hover:not(:disabled),
    button.hero-cta-btn:hover:not(:disabled),
    .social-action-btn.btn-refresh:hover:not(:disabled),
    button.social-action-btn.btn-refresh:hover:not(:disabled),
    .granularity-pill.pill-active:hover,
    button.granularity-pill.pill-active:hover,
    .analytics-export-btn:hover:not(:disabled),
    button.analytics-export-btn:hover:not(:disabled),
    .data-tab-btn.active:hover,
    button.data-tab-btn.active:hover {
      background: linear-gradient(135deg, ${primaryHoverColor} 0%, ${primaryColor} 100%) !important;
      background-color: ${primaryHoverColor} !important;
      border-color: ${primaryHoverColor} !important;
      color: #FFFFFF !important;
      box-shadow: 0 6px 18px ${primaryColor}50 !important;
    }

    /* Profile and Navigation Tabs */
    .profile-tab-btn.active,
    button.profile-tab-btn.active {
      color: ${primaryColor} !important;
      border-bottom-color: ${primaryColor} !important;
    }
    .profile-tab-btn:hover,
    button.profile-tab-btn:hover {
      color: ${primaryHoverColor || primaryColor} !important;
    }

    /* Secondary, Outline, and Report buttons across all pages */
    button.report-btn-outlined,
    button.btn-report-outlined,
    button.btn-leave-policy-settings,
    button.btn-filtered-report-amber,
    button.btn-add-advance-amber,
    button.receipt-action-btn,
    button.reissue-toggle-btn,
    button.change-student-btn,
    button.switch-student-btn,
    button.back-to-dir-btn,
    button.btn-action-edit-tint,
    button.btn-break-toggle,
    button.btn-clock-out-outlined,
    button.view-activity-btn,
    .view-activity-btn,
    button.report-btn,
    .report-btn,
    button.btn-download-breakdown-pdf,
    .btn-download-breakdown-pdf,
    button.ep-view-btn,
    .ep-view-btn,
    button[class*="report-btn"],
    button[class*="-outlined"],
    button[class*="btn-outline"],
    button[class*="btn-secondary"],
    .report-btn-outlined,
    .btn-report-outlined,
    .btn-leave-policy-settings,
    .btn-outline,
    .btn-secondary,
    .social-table-export-btn,
    button.social-table-export-btn,
    .data-refresh-btn,
    button.data-refresh-btn {
      background: transparent !important;
      color: ${primaryColor} !important;
      border: 1.5px solid ${primaryColor} !important;
    }

    /* Social & Data Analytics Dynamic Theme Accents */
    .hero-theme-global {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .growth-bar-fill {
      background: ${primaryColor} !important;
    }
    .growth-bar-fill.fill-daily {
      background: linear-gradient(180deg, ${primarySoftColor} 0%, ${primaryColor} 100%) !important;
    }
    .growth-col-hovered .growth-bar-fill {
      background: ${primaryHoverColor} !important;
    }
    .social-header-badge,
    .data-header-badge {
      color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor}40 !important;
    }
    .peak-hour-badge {
      color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor}40 !important;
    }
    .daily-bullet,
    .post-bullet {
      background: ${primaryColor} !important;
    }
    .social-action-btn.btn-secondary:hover,
    button.social-action-btn.btn-secondary:hover,
    .social-table-export-btn:hover,
    button.social-table-export-btn:hover {
      border-color: ${primaryColor} !important;
      color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
    }

    button.btn-cards-header-action,
    .btn-cards-header-action {
      background: #ffffff !important;
      color: ${primaryColor} !important;
      border: 1.5px solid ${primaryColor} !important;
    }

    button.report-btn-outlined:hover:not(:disabled),
    button.btn-report-outlined:hover:not(:disabled),
    button.btn-leave-policy-settings:hover:not(:disabled),
    button.btn-filtered-report-amber:hover:not(:disabled),
    button.btn-add-advance-amber:hover:not(:disabled),
    button.receipt-action-btn:hover:not(:disabled),
    button.reissue-toggle-btn:hover:not(:disabled),
    button.change-student-btn:hover:not(:disabled),
    button.switch-student-btn:hover:not(:disabled),
    button.back-to-dir-btn:hover:not(:disabled),
    button.btn-action-edit-tint:hover:not(:disabled),
    button.btn-break-toggle:hover:not(:disabled),
    button.btn-clock-out-outlined:hover:not(:disabled),
    button.view-activity-btn:hover:not(:disabled),
    .view-activity-btn:hover,
    button.ep-view-btn:hover:not(:disabled),
    .ep-view-btn:hover,
    button[class*="report-btn"]:hover:not(:disabled),
    button[class*="-outlined"]:hover:not(:disabled),
    button[class*="btn-outline"]:hover:not(:disabled),
    button[class*="btn-secondary"]:hover:not(:disabled),
    .report-btn-outlined:hover,
    .btn-report-outlined:hover,
    .btn-leave-policy-settings:hover,
    .btn-outline:hover,
    .btn-secondary:hover {
      background: ${primarySoftColor || '#E0F4FE'} !important;
      color: ${primaryHoverColor} !important;
      border-color: ${primaryHoverColor} !important;
    }

    /* Top Banners & Headers across portal */
    .attendance-header-banner,
    .admin-header-banner,
    [class*="-header-banner"] {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 60%, #0f172a 100%) !important;
    }

    /* Underline / outline tabs across all pages (Student directory, Profile, Class) */
    html:not(.dark) .student-tab-btn.active,
    html:not(.dark) .profile-tab-btn.active,
    html:not(.dark) .class-tab-btn.active {
      color: ${primaryColor} !important;
      border-bottom-color: ${primaryColor} !important;
    }

    /* Pill-style active tabs with solid background (Attendance, Marks, Breakdown chips, Month picker) MUST have white text on all children */
    html:not(.dark) .attendance-tab-switcher .att-tab-btn.active,
    html:not(.dark) .attendance-tab-switcher .att-tab-btn.active *,
    html:not(.dark) .att-tab-btn.active,
    html:not(.dark) .att-tab-btn.active *,
    html:not(.dark) .marks-tab-btn.active,
    html:not(.dark) .marks-tab-btn.active *,
    html:not(.dark) .breakdown-chip-btn.active,
    html:not(.dark) .breakdown-chip-btn.active *,
    html:not(.dark) .month-chip-btn.selected,
    html:not(.dark) .month-chip-btn.selected *,
    .attendance-tab-switcher .att-tab-btn.active,
    .attendance-tab-switcher .att-tab-btn.active *,
    .att-tab-btn.active,
    .att-tab-btn.active *,
    .marks-tab-btn.active,
    .marks-tab-btn.active *,
    .breakdown-chip-btn.active,
    .breakdown-chip-btn.active *,
    .month-chip-btn.selected,
    .month-chip-btn.selected * {
      color: #ffffff !important;
    }

    .attendance-tab-switcher .att-tab-btn.active,
    .att-tab-btn.active,
    .marks-tab-btn.active,
    .breakdown-chip-btn.active,
    .month-chip-btn.selected {
      background: ${primaryColor} !important;
      background-color: ${primaryColor} !important;
    }

    /* Inactive pill tabs text color */
    html:not(.dark) .attendance-tab-switcher .att-tab-btn:not(.active),
    html:not(.dark) .attendance-tab-switcher .att-tab-btn:not(.active) *,
    html:not(.dark) .att-tab-btn:not(.active),
    html:not(.dark) .att-tab-btn:not(.active) *,
    html:not(.dark) .marks-tab-btn:not(.active),
    html:not(.dark) .marks-tab-btn:not(.active) * {
      color: #475569 !important;
    }

    html:not(.dark) .attendance-tab-switcher .att-tab-btn:not(.active):hover,
    html:not(.dark) .attendance-tab-switcher .att-tab-btn:not(.active):hover *,
    html:not(.dark) .att-tab-btn:not(.active):hover,
    html:not(.dark) .att-tab-btn:not(.active):hover *,
    html:not(.dark) .marks-tab-btn:not(.active):hover,
    html:not(.dark) .marks-tab-btn:not(.active):hover * {
      color: #0f172a !important;
    }

    /* Pill tab badges */
    html:not(.dark) .attendance-tab-switcher .att-tab-btn.active .tab-badge,
    html:not(.dark) .att-tab-btn.active .tab-badge,
    .attendance-tab-switcher .att-tab-btn.active .tab-badge,
    .att-tab-btn.active .tab-badge {
      background: rgba(255, 255, 255, 0.25) !important;
      color: #ffffff !important;
    }

    html:not(.dark) .marks-tab-btn.active .marks-tab-count-badge,
    .marks-tab-btn.active .marks-tab-count-badge {
      background: #ffffff !important;
      color: ${primaryColor} !important;
    }

    /* Soft tint action buttons and badges (Marks view/edit, refresh, student id badge, count badges) */
    .marks-refresh-btn,
    button.marks-refresh-btn,
    .marks-action-btn.view-btn,
    .marks-action-btn.edit-btn,
    .student-id-monospace-badge,
    .count-badge,
    .submissions-hint-icon {
      background: ${primarySoftColor || '#E0F4FE'} !important;
      color: ${primaryColor} !important;
      border-color: ${primarySoftColor || '#bae6fd'} !important;
    }

    .marks-refresh-btn:hover,
    button.marks-refresh-btn:hover,
    .marks-action-btn.view-btn:hover:not(:disabled),
    .marks-action-btn.edit-btn:hover {
      background: ${primaryColor} !important;
      color: #ffffff !important;
      border-color: ${primaryColor} !important;
    }

    .month-chip-btn:hover .chip-empty-dot {
      background: ${primaryColor} !important;
    }

    .total-amount,
    .marks-count-badge strong,
    .td-percentage-primary,
    .submissions-hint-highlight {
      color: ${primaryColor} !important;
    }

    html:not(.dark) .student-tab-btn.active .tab-pill-badge,
    html:not(.dark) .tab-pill-badge,
    html:not(.dark) .policy-count-pill {
      background-color: ${primaryColor} !important;
      color: #ffffff !important;
    }

    /* Sidebar Active Item */
    html:not(.dark) .nav-item.active,
    html:not(.dark) .student-nav-item.active,
    html:not(.dark) [class*="nav-item"].active {
      background: ${primarySoftColor || '#EFF6FF'} !important;
      color: ${primaryColor || '#0A2540'} !important;
    }
    html:not(.dark) .nav-item.active .nav-icon,
    html:not(.dark) .nav-item.active svg,
    html:not(.dark) .student-nav-item.active svg,
    html:not(.dark) [class*="nav-item"].active svg {
      stroke: ${primaryColor || '#0A2540'} !important;
      color: ${primaryColor || '#0A2540'} !important;
    }
    html:not(.dark) .nav-item.active .nav-label,
    html:not(.dark) .student-nav-item.active span {
      color: ${primaryColor || '#0A2540'} !important;
    }

    /* =========================================================
       DARK MODE GLOBAL THEME OVERRIDES (ALL PAGES & COMPONENTS)
       ========================================================= */
    html.dark {
      --primary: ${darkPrimaryColor || '#38BDF8'} !important;
      --primary-hover: ${darkPrimaryColor || '#38BDF8'} !important;
      --primary-navy: ${darkPrimaryColor || '#38BDF8'} !important;
      --bg-page: ${darkPageBgColor || '#0A1220'} !important;
      --bg-surface: ${darkCardBgColor || '#111C2E'} !important;
      --text-main: ${darkTextColor || '#E8EEF8'} !important;
      --heading-color: ${darkHeadingColor || '#FFFFFF'} !important;
    }

    html.dark body:not(.auth-wrapper),
    html.dark .admin-dashboard,
    html.dark .admin-content,
    html.dark .admin-dashboard-container,
    html.dark .admin-main-content,
    html.dark .students-page,
    html.dark .students-content,
    html.dark .classes-view-page,
    html.dark .classes-view-content,
    html.dark .class-page,
    html.dark .class-content,
    html.dark .employee-page,
    html.dark .employee-content,
    html.dark .subjects-page,
    html.dark .subjects-content,
    html.dark .payment-page,
    html.dark .payment-content,
    html.dark .expenses-page,
    html.dark .expenses-content,
    html.dark .income-page,
    html.dark .income-content,
    html.dark .extra-income-page,
    html.dark .extra-income-content,
    html.dark .salary-page,
    html.dark .salary-content,
    html.dark .marks-page,
    html.dark .marks-content,
    html.dark .exam-page,
    html.dark .exam-content,
    html.dark .profile-page,
    html.dark .profile-content,
    html.dark .student-activities-page,
    html.dark .activities-page,
    html.dark .activities-content,
    html.dark .attendance-page,
    html.dark .attendance-content,
    html.dark .leave-page,
    html.dark .leave-content,
    html.dark .ep-page,
    html.dark .ep-main,
    html.dark .ep-content,
    html.dark .student-layout,
    html.dark .classes-page,
    html.dark .social-analytics-page-root,
    html.dark .social-analytics-container,
    html.dark .data-analytics-page-root,
    html.dark .data-analytics-container {
      background-color: ${darkPageBgColor || '#0A1220'} !important;
      color: ${darkTextColor || '#E8EEF8'} !important;
    }

    html.dark .admin-content [class*="-card"]:not(button):not(a):not(input):not(span):not(svg):not([class*="-btn"]):not([class*="btn-"]):not([class*="badge"]):not([class*="pill"]):not([class*="tag"]):not([class*="dot"]):not(.physical-id-card-preview):not(.physical-id-card-preview *):not([class*="id-card"]):not([class*="id-card"] *):not([class*="backdrop"]):not([class*="overlay"]):not([class*="-backdrop"]):not([class*="-overlay"]):not(.forecast-banner-card):not(.forecast-banner-card *),
    html.dark .admin-dashboard [class*="-card"]:not(button):not(a):not(input):not(span):not(svg):not([class*="-btn"]):not([class*="btn-"]):not([class*="badge"]):not([class*="pill"]):not([class*="tag"]):not([class*="dot"]):not([class*="backdrop"]):not([class*="overlay"]):not([class*="-backdrop"]):not([class*="-overlay"]):not(.forecast-banner-card):not(.forecast-banner-card *),
    html.dark .metric-card,
    html.dark .dashboard-card,
    html.dark .ongoing-class-card,
    html.dark .top-course-card,
    html.dark .students-table-container,
    html.dark .student-form-container,
    html.dark .classes-table-container,
    html.dark .form-card,
    html.dark [class*="-table-card"],
    html.dark [class*="-form-container"]:not(.auth-form-container),
    html.dark [class*="-summary-card"],
    html.dark [class*="-details-card"],
    html.dark [class*="-stat-card"],
    html.dark .profile-card,
    html.dark .table-card,
    html.dark .table-responsive-wrapper,
    html.dark .ep-card,
    html.dark .ep-form-container,
    html.dark .ep-filters,
    html.dark .ep-q-card,
    html.dark .attendance-card,
    html.dark .leave-card,
    html.dark .activities-card {
      background-color: ${darkCardBgColor || '#111C2E'} !important;
    }

    html.dark .admin-content h1,
    html.dark .admin-content h2,
    html.dark .admin-content h3, 
    html.dark .admin-content h4,
    html.dark .admin-content h5,
    html.dark .admin-content h6,
    html.dark .admin-header-row h1,
    html.dark .students-header h1,
    html.dark .classes-view-header h1,
    html.dark .profile-header h1,
    html.dark .section-title,
    html.dark .page-header h1,
    html.dark .admin-dashboard h1,
    html.dark .admin-dashboard h2,
    html.dark .admin-dashboard h3,
    html.dark .ep-header h1,
    html.dark .ep-form-container h2,
    html.dark .ep-card-title,
    html.dark .attendance-page h1,
    html.dark .leave-page h1,
    html.dark .class-page h1,
    html.dark .activities-page h1 {
      color: ${darkHeadingColor || '#FFFFFF'} !important;
    }

    html.dark .nav-item.active,
    html.dark .student-nav-item.active,
    html.dark [class*="nav-item"].active {
      background: rgba(56, 189, 248, 0.15) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .nav-item.active .nav-icon,
    html.dark .nav-item.active svg,
    html.dark .student-nav-item.active svg,
    html.dark [class*="nav-item"].active svg {
      stroke: ${darkPrimaryColor || '#38BDF8'} !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .nav-item.active .nav-label,
    html.dark .student-nav-item.active span {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    html.dark .profile-tab-btn.active,
    html.dark .class-tab-btn.active,
    html.dark [class*="-tab-btn"].active,
    html.dark [class*="-tab"].active:not(.nav-item) {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
      border-bottom-color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    html.dark button.report-btn-outlined,
    html.dark button.btn-report-outlined,
    html.dark button.btn-leave-policy-settings,
    html.dark button.receipt-action-btn,
    html.dark .receipt-action-btn,
    html.dark button.reissue-toggle-btn,
    html.dark .reissue-toggle-btn,
    html.dark button.change-student-btn,
    html.dark .change-student-btn,
    html.dark button.switch-student-btn,
    html.dark button.back-to-dir-btn,
    html.dark button.btn-break-toggle,
    html.dark button.btn-clock-out-outlined,
    html.dark button.btn-cards-header-action,
    html.dark .btn-cards-header-action,
    html.dark button.ep-view-btn,
    html.dark .ep-view-btn,
    html.dark button[class*="report-btn"],
    html.dark button[class*="-outlined"],
    html.dark button[class*="btn-outline"],
    html.dark button[class*="btn-secondary"],
    html.dark .social-table-export-btn,
    html.dark button.social-table-export-btn,
    html.dark .data-refresh-btn,
    html.dark button.data-refresh-btn {
      background: rgba(56, 189, 248, 0.08) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
      border: 1.5px solid ${darkPrimaryColor || '#38BDF8'}40 !important;
    }

    /* Social & Data Analytics Dark Mode Theme Accents */
    html.dark .hero-theme-global {
      background: linear-gradient(135deg, ${darkPrimaryColor || '#38BDF8'}26 0%, #0f172a 100%) !important;
      border: 1px solid ${darkPrimaryColor || '#38BDF8'}40 !important;
    }
    html.dark .social-header-badge,
    html.dark .data-header-badge {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
      background: ${darkPrimaryColor || '#38BDF8'}1f !important;
      border-color: ${darkPrimaryColor || '#38BDF8'}40 !important;
    }
    html.dark .granularity-pill.pill-active,
    html.dark button.granularity-pill.pill-active {
      background: ${darkPrimaryColor || '#38BDF8'} !important;
      color: #0b1120 !important;
    }
    html.dark .forecast-banner-card {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor || primaryColor} 100%) !important;
      background-color: ${primaryColor} !important;
      border: 1px solid rgba(255, 255, 255, 0.25) !important;
      color: #ffffff !important;
      box-shadow: 0 10px 30px ${primaryColor}40 !important;
    }
    html.dark .forecast-banner-card .forecast-pill-btn.active,
    html.dark .forecast-banner-card button.forecast-pill-btn.active {
      background: #ffffff !important;
      background-color: #ffffff !important;
      border-color: #ffffff !important;
      color: ${primaryColor} !important;
      font-weight: 800 !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22) !important;
    }
    html.dark .forecast-banner-card .forecast-badge-pill {
      background: rgba(255, 255, 255, 0.22) !important;
      backdrop-filter: blur(8px) !important;
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.35) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
    }
    html.dark .forecast-banner-card .forecast-badge-pill * {
      color: #ffffff !important;
    }
    html.dark .growth-bar-fill {
      background: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .social-table-export-btn:hover,
    html.dark button.social-table-export-btn:hover {
      border-color: ${darkPrimaryColor || '#38BDF8'} !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .data-tab-btn.active {
      background: ${darkPrimaryColor || '#38BDF8'} !important;
      color: #0b1120 !important;
    }

    html.dark button.report-btn-outlined:hover,
    html.dark button.btn-report-outlined:hover,
    html.dark button.btn-leave-policy-settings:hover,
    html.dark button.receipt-action-btn:hover,
    html.dark .receipt-action-btn:hover,
    html.dark button.reissue-toggle-btn:hover,
    html.dark .reissue-toggle-btn:hover,
    html.dark button.change-student-btn:hover,
    html.dark .change-student-btn:hover,
    html.dark button.switch-student-btn:hover,
    html.dark button.back-to-dir-btn:hover,
    html.dark button.btn-cards-header-action:hover,
    html.dark .btn-cards-header-action:hover,
    html.dark button.ep-view-btn:hover,
    html.dark .ep-view-btn:hover,
    html.dark button[class*="report-btn"]:hover,
    html.dark button[class*="-outlined"]:hover,
    html.dark button[class*="btn-outline"]:hover,
    html.dark button[class*="btn-secondary"]:hover {
      background: rgba(56, 189, 248, 0.18) !important;
      color: #ffffff !important;
    }

    /* Modals & Forms Theme Integration */
    /* 1. Student Registration Form Step Badges */
    .section-number {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    html.dark .section-number {
      background: rgba(56, 189, 248, 0.15) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    /* 2. Employee Permissions Modal */
    .permission-checkbox input[type="checkbox"] {
      accent-color: ${primaryColor} !important;
    }
    .permission-checkbox:has(input:checked) {
      border-color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
    }
    html.dark .permission-checkbox input[type="checkbox"] {
      accent-color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    /* 3. Leave Requests Policy Modal */
    .policy-modal-header-icon {
      background: ${primarySoftColor} !important;
      border-color: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .policy-badge-icon {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .role-chip-btn.selected {
      border-color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .btn-policy-save {
      background: ${primaryColor} !important;
    }
    .btn-policy-save:hover {
      background: ${primaryHoverColor} !important;
    }

    /* 4. Add Advance Modal */
    .advance-toggle-btn.is-active {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .advance-live-summary-card {
      background: ${primarySoftColor} !important;
      border-color: ${primarySoftColor} !important;
    }
    .advance-summary-head-title,
    .advance-net-row .advance-summary-label,
    .advance-net-row .advance-summary-val {
      color: ${primaryColor} !important;
    }
    .advance-btn-save {
      background: ${primaryColor} !important;
    }
    .advance-btn-save:hover:not(:disabled) {
      background: ${primaryHoverColor} !important;
    }

    /* 5. Add Monthly Salary Modal */
    .modal-header-icon-box {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .field-select-highlight {
      border-color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
      color: ${primaryHoverColor} !important;
    }
    .net-salary-banner-card {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .pm-tab-btn.is-active {
      color: ${primaryColor} !important;
    }
    .emp-overview-card {
      border-left-color: ${primaryColor} !important;
    }
    .emp-avatar-initials {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }

    /* 6. Student ID Card Management */
    .header-icon-pill {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
      box-shadow: 0 4px 14px ${primaryColor}40 !important;
    }
    .selection-block-header .step-num,
    .id-card-section-number {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .picker-filter-tab.active {
      background: ${primaryColor} !important;
      border-color: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .select-picker-btn {
      background: ${primaryColor} !important;
    }
    .select-picker-btn:hover {
      background: ${primaryHoverColor} !important;
    }
    .selected-student-avatar {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .sel-chip {
      background: ${primaryColor} !important;
      border-color: ${primaryColor} !important;
    }
    .selected-student-card-banner {
      background: ${primarySoftColor} !important;
      border-color: ${primarySoftColor} !important;
    }
    .id-card-choice-card.active-choice {
      border-color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
    }
    .id-card-choice-card.active-choice .choice-card-radio {
      border-color: ${primaryColor} !important;
    }
    .id-card-choice-card.active-choice .radio-dot {
      background: ${primaryColor} !important;
    }
    .id-card-choice-card.active-choice .choice-card-icon-wrap {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .id-card-choice-card.active-choice .choice-card-details h4 {
      color: ${primaryHoverColor} !important;
    }
    .choice-active-indicator {
      color: ${primaryColor} !important;
      border-color: ${primarySoftColor} !important;
    }
    .fee-shield-badge {
      background: linear-gradient(135deg, ${primaryColor}, ${primaryHoverColor}) !important;
    }
    .fee-banner-title {
      color: ${primaryHoverColor} !important;
    }
    .fee-banner-desc {
      color: ${primaryColor} !important;
    }

    /* 7. Class Management */
    .attendance-card-icon-badge {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .segmented-toggle-btn.active {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .class-tab-btn.active .class-tab-badge {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .subject-avatar-circle {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
      color: #ffffff !important;
    }
    .btn-action-add-class,
    .btn-action-add-another {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .btn-action-add-class:hover,
    .btn-action-add-another:hover {
      background: ${primaryHoverColor} !important;
    }

    /* 8. Classes View & Student Activities Pages */
    .refresh-btn,
    .refresh-modal-btn {
      background-color: ${primaryColor} !important;
    }
    .teacher-mini-avatar {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
      border-color: ${primarySoftColor} !important;
    }
    .attempt-count-link {
      color: ${primaryColor} !important;
    }
    .attempt-count-link:hover {
      color: ${primaryHoverColor} !important;
    }
    .attendance-kpi-card.kpi-rate .kpi-icon {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .attendance-kpi-card.kpi-rate .kpi-val {
      color: ${primaryColor} !important;
    }
    .attendance-tab-btn.tab-all.active {
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor} !important;
      color: ${primaryColor} !important;
    }
    .attendance-tab-btn.tab-all .tab-badge {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .strip-avatar,
    .attendance-student-avatar {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .modal-student-strip {
      background: linear-gradient(135deg, ${primarySoftColor} 0%, ${primarySoftColor} 100%) !important;
      border-color: ${primarySoftColor} !important;
    }
    .type-switch-btn.active:not(.exam) {
      color: ${primaryColor} !important;
    }
    .student-subject-tag {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
      border-color: ${primarySoftColor} !important;
    }
    .save-attendance-btn:not(.exam-save-btn):not(.reset-save-btn) {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .save-attendance-btn:not(.exam-save-btn):not(.reset-save-btn):hover:not(:disabled) {
      background: linear-gradient(135deg, ${primaryHoverColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .mini-stat-val.blue {
      color: ${primaryColor} !important;
    }
    .modal-tabs-header .tab-btn.active {
      color: ${primaryColor} !important;
      border-bottom-color: ${primaryColor} !important;
    }

    /* 9. View Paper Modal & Expense Payment Method */
    .paper-modal-header {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
    }
    .paper-filter-pill.active {
      background: ${primaryColor} !important;
      border-color: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .paper-card-badge {
      background: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .paper-modal-footer-close-btn {
      background: ${primaryColor} !important;
    }
    .paper-modal-footer-close-btn:hover {
      background: ${primaryHoverColor} !important;
    }
    .method-pill-item.active {
      background: ${primaryColor} !important;
      border-color: ${primaryColor} !important;
      color: #ffffff !important;
    }

    /* 10. Class Recording Upload & Manage Modal */
    .modal-icon-badge {
      background-color: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .source-toggle-btn.active {
      color: ${primaryColor} !important;
      background: #FFFFFF !important;
      box-shadow: 0 1px 4px ${primarySoftColor} !important;
    }
    html.dark .source-toggle-btn.active {
      color: ${primaryColor} !important;
      background: #1e2c42 !important;
    }
    .recording-text-input:focus {
      border-color: ${primaryColor} !important;
      box-shadow: 0 0 0 3px ${primarySoftColor} !important;
    }
    .recording-dropzone:hover,
    .recording-thumbnail-dropzone:hover {
      border-color: ${primaryColor} !important;
      background-color: ${primarySoftColor} !important;
    }
    .dropzone-icon-circle {
      color: ${primaryColor} !important;
      background-color: ${primarySoftColor} !important;
    }
    .dropzone-filename {
      color: ${primaryColor} !important;
    }
    .switch-toggle input:checked + .slider-round {
      background-color: ${primaryColor} !important;
    }
    .btn-preset:hover:not(:disabled) {
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor} !important;
      color: ${primaryColor} !important;
    }
    .thumbnail-change-btn {
      color: ${primaryColor} !important;
    }
    .btn-recording-primary-publish {
      background-color: ${primaryColor} !important;
      color: #ffffff !important;
    }
    .btn-recording-primary-publish:hover:not(:disabled) {
      background-color: ${primaryHoverColor} !important;
    }
    .btn-confirm-action.primary {
      background-color: ${primaryColor} !important;
    }
    .btn-confirm-action.primary:hover:not(:disabled) {
      background-color: ${primaryHoverColor} !important;
    }
    .btn-quick-extend:hover:not(:disabled) {
      border-color: ${primaryColor} !important;
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .btn-custom-reenable {
      background-color: ${primaryColor} !important;
    }
    .btn-custom-reenable:hover:not(:disabled) {
      background-color: ${primaryHoverColor} !important;
    }

    /* 11. Modal Backdrops & Overlays - Always maintain rich dark translucent backdrop */
    .add-card-modal-backdrop,
    .institute-modal-backdrop,
    .modal-overlay,
    .modal-backdrop,
    .paper-modal-overlay,
    .expense-pay-modal-backdrop {
      background: rgba(15, 23, 42, 0.65) !important;
      backdrop-filter: blur(6px) !important;
      -webkit-backdrop-filter: blur(6px) !important;
    }

    .modal-card-icon-badge {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }

    .btn-card-submit {
      background: ${primaryColor} !important;
    }
    .btn-card-submit:hover:not(:disabled) {
      background: ${primaryHoverColor} !important;
    }

    /* 12. Topbar Profile Trigger & Dropdown Menu */
    .topbar-profile-trigger.active,
    .topbar-profile-trigger:hover {
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor} !important;
    }
    .profile-avatar-gradient {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryHoverColor} 100%) !important;
      color: #ffffff !important;
    }
    .topbar-profile-trigger:hover .profile-chevron-icon,
    .profile-chevron-icon.rotated {
      stroke: ${primaryColor} !important;
    }
    .meta-role-pill {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .dropdown-action-btn:not(.logout-action-btn):hover {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .dropdown-action-btn:not(.logout-action-btn):hover svg {
      stroke: ${primaryColor} !important;
    }

    /* Dark Mode Topbar Profile Trigger & Dropdown Menu */
    html.dark .topbar-profile-trigger.active,
    html.dark .topbar-profile-trigger:hover {
      background: rgba(56, 189, 248, 0.12) !important;
      border-color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .profile-avatar-gradient {
      background: linear-gradient(135deg, ${darkPrimaryColor || '#38BDF8'} 0%, ${primaryColor} 100%) !important;
      color: #ffffff !important;
    }
    html.dark .topbar-profile-trigger:hover .profile-chevron-icon,
    html.dark .profile-chevron-icon.rotated {
      stroke: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .meta-role-pill {
      background: rgba(56, 189, 248, 0.15) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .dropdown-action-btn:not(.logout-action-btn):hover {
      background: rgba(56, 189, 248, 0.12) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .dropdown-action-btn:not(.logout-action-btn):hover svg {
      stroke: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    /* 13. Notifications Dropdown Panel */
    .topbar-bell-btn.active {
      background: ${primarySoftColor} !important;
      border-color: ${primaryColor} !important;
      color: ${primaryColor} !important;
    }
    .unread-pill {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }
    .mark-all-btn {
      color: ${primaryColor} !important;
    }
    .mark-all-btn:hover {
      color: ${primaryHoverColor || primaryColor} !important;
    }
    .notif-item.unread {
      background: ${primarySoftColor} !important;
    }
    .notif-item.unread:hover {
      background: ${primarySoftColor} !important;
    }
    .notif-blue-dot {
      background: ${primaryColor} !important;
    }
    .view-all-notifs-btn:hover {
      color: ${primaryColor} !important;
    }
    .notif-badge-icon.student,
    .notif-badge-icon.class {
      background: ${primarySoftColor} !important;
    }
    .notif-badge-icon.student svg,
    .notif-badge-icon.class svg {
      stroke: ${primaryColor} !important;
    }

    /* Dark Mode Notifications */
    html.dark .topbar-bell-btn.active {
      background: rgba(56, 189, 248, 0.12) !important;
      border-color: ${darkPrimaryColor || '#38BDF8'} !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .unread-pill {
      background: rgba(56, 189, 248, 0.15) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .mark-all-btn {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .notif-item.unread {
      background: rgba(56, 189, 248, 0.10) !important;
    }
    html.dark .notif-blue-dot {
      background: ${darkPrimaryColor || '#38BDF8'} !important;
    }
    html.dark .view-all-notifs-btn:hover {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    /* 14. All Dropdown Selects & Options */
    select,
    .toolbar-filter-select,
    .status-filter-select,
    .leave-filter-select,
    .filter-select-wrapper select,
    .form-select,
    .custom-select {
      accent-color: ${primaryColor} !important;
    }

    select:focus,
    .toolbar-filter-select:focus,
    .status-filter-select:focus,
    .leave-filter-select:focus,
    .filter-select-wrapper select:focus,
    .form-select:focus,
    .custom-select:focus {
      border-color: ${primaryColor} !important;
      outline-color: ${primaryColor} !important;
      box-shadow: 0 0 0 3px ${primarySoftColor} !important;
    }

    .filter-select-wrapper:hover .filter-select-arrow,
    .filter-select-wrapper:focus-within .filter-select-arrow {
      color: ${primaryColor} !important;
    }

    .filter-toolbar-title svg {
      stroke: ${primaryColor} !important;
    }

    .filter-results-badge {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
      border-color: ${primarySoftColor} !important;
    }

    select option {
      background-color: var(--card-bg, #ffffff);
      color: var(--text-main, #0f172a);
      padding: 8px 12px;
    }

    select option:checked {
      background-color: ${primaryColor} !important;
      background: ${primaryColor} linear-gradient(0deg, ${primaryColor} 0%, ${primaryColor} 100%) !important;
      color: #ffffff !important;
    }

    select option:hover,
    select option:focus {
      background-color: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }

    /* Custom Dropdown Items */
    .dropdown-item:hover,
    .custom-dropdown .dropdown-item:hover,
    .report-dropdown-item:hover {
      background: ${primarySoftColor} !important;
      color: ${primaryColor} !important;
    }

    /* Dark Mode Dropdown Options */
    html.dark select,
    html.dark .toolbar-filter-select,
    html.dark .status-filter-select,
    html.dark .leave-filter-select,
    html.dark .filter-select-wrapper select {
      accent-color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    html.dark select:focus,
    html.dark .toolbar-filter-select:focus,
    html.dark .status-filter-select:focus,
    html.dark .leave-filter-select:focus,
    html.dark .filter-select-wrapper select:focus {
      border-color: ${darkPrimaryColor || '#38BDF8'} !important;
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.18) !important;
    }

    html.dark .filter-select-wrapper:hover .filter-select-arrow,
    html.dark .filter-select-wrapper:focus-within .filter-select-arrow {
      color: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    html.dark .filter-toolbar-title svg {
      stroke: ${darkPrimaryColor || '#38BDF8'} !important;
    }

    html.dark .filter-results-badge {
      background: rgba(56, 189, 248, 0.15) !important;
      color: ${darkPrimaryColor || '#38BDF8'} !important;
      border-color: rgba(56, 189, 248, 0.25) !important;
    }

    html.dark select option {
      background-color: #0f172a !important;
      color: #f8fafc !important;
    }

    html.dark select option:checked {
      background-color: ${darkPrimaryColor || '#38BDF8'} !important;
      background: ${darkPrimaryColor || '#38BDF8'} linear-gradient(0deg, ${darkPrimaryColor || '#38BDF8'} 0%, ${darkPrimaryColor || '#38BDF8'} 100%) !important;
      color: #ffffff !important;
    }

    html.dark select option:hover,
    html.dark select option:focus,
    html.dark .dropdown-item:hover,
    html.dark .custom-dropdown .dropdown-item:hover,
    html.dark .report-dropdown-item:hover {
      background: rgba(56, 189, 248, 0.18) !important;
      color: #ffffff !important;
    }
  `;

  styleEl.textContent = css;

  // 4. Save to localStorage for instant hydration
  try {
    localStorage.setItem('lms_theme_config', JSON.stringify(safeConfig));
  } catch (e) {}

  // 5. Broadcast to any other listeners / tabs
  try {
    window.dispatchEvent(new CustomEvent('lms-theme-updated', { detail: safeConfig }));
  } catch (e) {}
};
