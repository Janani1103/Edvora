/**
 * Universal Institute Branding Utility
 * Synchronously retrieves current institute branding (Name, Logo DataURL, Monogram)
 * from persistent storage for use in PDF generators, canvas utilities, and components.
 */
import defaultLogo from '../images/logo.jpg';

export const hexToRgb = (hex, fallback = [3, 105, 161]) => {
  if (!hex || typeof hex !== 'string') return fallback;
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  if (clean.length !== 6) return fallback;
  const num = parseInt(clean, 16);
  if (isNaN(num)) return fallback;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

export const getReportThemeColors = () => {
  let primaryColor = '#0B4F8A';
  let primaryHoverColor = '#083B66';
  let primarySoftColor = '#E8F1FB';

  try {
    const raw = localStorage.getItem('lms_theme_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.primaryColor) primaryColor = parsed.primaryColor;
      if (parsed.primaryHoverColor) primaryHoverColor = parsed.primaryHoverColor;
      if (parsed.primarySoftColor) primarySoftColor = parsed.primarySoftColor;
    }
  } catch (e) {}

  const primaryRgb = hexToRgb(primaryColor, [11, 79, 138]);
  const primaryHoverRgb = hexToRgb(primaryHoverColor, [8, 59, 102]);
  const primarySoftRgb = hexToRgb(primarySoftColor, [232, 241, 251]);

  // Light soft tint for table headers & summary cards (86% white blend)
  const brandTintRgb = [
    Math.round(primaryRgb[0] * 0.14 + 255 * 0.86),
    Math.round(primaryRgb[1] * 0.14 + 255 * 0.86),
    Math.round(primaryRgb[2] * 0.14 + 255 * 0.86)
  ];

  // Soft border tint (70% white blend)
  const brandBorderTintRgb = [
    Math.round(primaryRgb[0] * 0.3 + 255 * 0.7),
    Math.round(primaryRgb[1] * 0.3 + 255 * 0.7),
    Math.round(primaryRgb[2] * 0.3 + 255 * 0.7)
  ];

  // Accent highlight (lighter shade)
  const brandAccentRgb = [
    Math.min(255, Math.round(primaryRgb[0] * 0.7 + 60)),
    Math.min(255, Math.round(primaryRgb[1] * 0.7 + 60)),
    Math.min(255, Math.round(primaryRgb[2] * 0.7 + 60))
  ];

  return {
    primaryColor,
    primaryHoverColor,
    primarySoftColor,
    primaryRgb,
    primaryHoverRgb,
    primarySoftRgb,
    brandTintRgb,
    brandBorderTintRgb,
    brandAccentRgb
  };
};

export const getInstituteBranding = () => {
  let name = 'Edvora';
  let shortName = 'Edvora';
  let logoUrl = defaultLogo;
  let logoDataUrl = '';

  try {
    const storedName = localStorage.getItem('instituteName');
    if (storedName && storedName.trim()) {
      shortName = storedName.trim();
      name = storedName.trim();
    }
    const storedLogoUrl = localStorage.getItem('instituteLogoUrl');
    if (storedLogoUrl && storedLogoUrl.trim()) {
      logoUrl = storedLogoUrl.trim();
    }
    const storedDataUrl = localStorage.getItem('instituteLogoDataUrl');
    if (storedDataUrl && storedDataUrl.trim()) {
      logoDataUrl = storedDataUrl.trim();
    }
  } catch (e) {
    // fallback to defaults
  }

  const initial = (shortName || 'W').trim().charAt(0).toUpperCase() || 'W';
  const theme = getReportThemeColors();

  return {
    name,
    fullName: name.toUpperCase(),
    shortName,
    initial,
    logoUrl,
    logoDataUrl,
    theme
  };
};

/**
 * Converts an image URL into a base64 DataURL and caches it in localStorage.
 * This enables jsPDF to embed the logo synchronously without blocking.
 */
export const cacheLogoAsDataUrl = (url, storageKey = 'instituteLogoDataUrl') => {
  if (!url) return Promise.resolve('');

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width || 200;
          canvas.height = img.naturalHeight || img.height || 200;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          localStorage.setItem(storageKey, dataUrl);
          resolve(dataUrl);
        } catch (err) {
          console.warn('Canvas conversion failed (likely CORS):', err);
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = url;
    } catch (e) {
      resolve('');
    }
  });
};
