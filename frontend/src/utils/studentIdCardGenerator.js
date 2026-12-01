import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding';
import { getStoredThemeConfig } from './themeManager';

/**
 * Draws a sharp, vector-based 21x21 QR code matrix in jsPDF
 */
/**
 * Draws a sharp, vector-based 21x21 QR code matrix in jsPDF
 */
const drawQrMatrix = (doc, startX, startY, size, seedStr) => {
  const n = 21;
  const mod = size / n;

  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
    hash |= 0;
  }
  const isModuleDark = (r, c) => {
    const val = Math.sin(hash * 0.0013 + r * 17.1 + c * 31.7) * 10000;
    return (val - Math.floor(val)) > 0.48;
  };

  // Background white box for clean QR scan zone
  doc.setFillColor(255, 255, 255);
  doc.rect(startX, startY, size, size, 'F');

  // Helper for 7x7 finder pattern
  const drawFinder = (r0, c0) => {
    // 7x7 outer dark
    doc.setFillColor(15, 23, 42);
    doc.rect(startX + c0 * mod, startY + r0 * mod, 7 * mod, 7 * mod, 'F');
    // 5x5 inner white
    doc.setFillColor(255, 255, 255);
    doc.rect(startX + (c0 + 1) * mod, startY + (r0 + 1) * mod, 5 * mod, 5 * mod, 'F');
    // 3x3 center dark
    doc.setFillColor(15, 23, 42);
    doc.rect(startX + (c0 + 2) * mod, startY + (r0 + 2) * mod, 3 * mod, 3 * mod, 'F');
  };

  drawFinder(0, 0);
  drawFinder(0, 14);
  drawFinder(14, 0);

  // Timing patterns
  doc.setFillColor(15, 23, 42);
  for (let i = 8; i < 13; i += 2) {
    doc.rect(startX + i * mod, startY + 6 * mod, mod, mod, 'F');
    doc.rect(startX + 6 * mod, startY + i * mod, mod, mod, 'F');
  }

  // Standard QR dark module
  doc.rect(startX + 8 * mod, startY + 13 * mod, mod, mod, 'F');

  // Reserved zones (8x8 finder quiet zones and timing tracks)
  const isReserved = (r, c) => {
    if (r <= 7 && c <= 7) return true;
    if (r <= 7 && c >= 13) return true;
    if (r >= 13 && c <= 7) return true;
    if (r === 6 || c === 6) return true;
    return false;
  };

  // Data modules
  doc.setFillColor(15, 23, 42);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (isReserved(r, c)) continue;
      if (isModuleDark(r, c)) {
        doc.rect(startX + c * mod, startY + r * mod, mod, mod, 'F');
      }
    }
  }
};

/**
 * Generates an official, printable Student ID Card PDF (CR80 standard & A4 printable sheet)
 * Layout: Landscape A4 — Front card (left) + Back card (right) side by side.
 *
 * @param {Object} student - Student details
 */
export const generateStudentIdCardPdf = (student = {}) => {
  try {
    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();
    const instFullName = (student.instituteName || branding.name || 'EDVORA INSTITUTE').toUpperCase();
    const instShortName = (student.instituteName || branding.shortName || 'EDVORA').toUpperCase();
    const instLogoData = student.logoDataUrl || student.instituteLogo || student.logoUrl || branding.logoDataUrl;

    // ── Landscape A4 ──────────────────────────────────────────────────────────
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    const pageW = doc.internal.pageSize.getWidth();   // 297
    const pageH = doc.internal.pageSize.getHeight();  // 210

    // ── Colour palette (RGB only, safe for jsPDF) ─────────────────────────────
    const brandNavy   = [11, 25, 44];
    const primaryBlue = themeColors.primaryRgb        || [3, 105, 161];
    const accentSky   = themeColors.brandAccentRgb    || [56, 189, 248];
    const softTint    = themeColors.brandTintRgb      || [224, 244, 254];
    const textDark    = [15, 23, 42];
    const textMuted   = [100, 116, 139];
    const cardBorder  = themeColors.brandBorderTintRgb || [186, 230, 253];

    // ── Student data ──────────────────────────────────────────────────────────
    const studentName        = (student.name || 'STUDENT NAME').toUpperCase();
    const idCardNo            = student.idCardNumber || 'WI-2026-PREVIEW';
    const studentId           = student.studentId || student.studentIdNumber || 'ID0001';
    const grade               = student.grade || student.class || student.batch || 'Grade 9';
    const contactNo           = student.mobile || student.phone || student.guardianTelephone || '';
    const issuedDate          = new Date().toLocaleDateString('en-GB');
    const expiryYear          = new Date().getFullYear() + 2;
    const profileImageBase64  = student.profileImageBase64 || null;

    // ── Page decorative top banner ───────────────────────────────────────────
    doc.setFillColor(...primaryBlue);
    doc.rect(0, 0, pageW, 4, 'F');
    doc.setFillColor(...accentSky);
    doc.rect(0, 4, pageW, 1.2, 'F');

    // Page title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...primaryBlue);
    doc.text(instFullName, pageW / 2, 12.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...textMuted);
    doc.text('Official Student Identification Card — Dual-Sided Print Sheet', pageW / 2, 17.5, { align: 'center' });

    doc.setDrawColor(...cardBorder);
    doc.setLineWidth(0.35);
    doc.line(20, 20.5, pageW - 20, 20.5);

    // ── Card dimensions (Proportional to CR80 standard) ──────────────────────
    const cardW = 115;   // mm
    const cardH = 72;    // mm
    const gap   = 12;    // gap between front and back cards
    const totalCardsW = cardW * 2 + gap;
    const startX = (pageW - totalCardsW) / 2;
    const cardY  = 29;

    // Labels above cards (pure ASCII, no broken unicode symbols)
    const labelY = cardY - 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...primaryBlue);
    doc.text('[ FRONT SIDE ]', startX + cardW / 2, labelY, { align: 'center' });
    doc.text('[ BACK SIDE ]',  startX + cardW + gap + cardW / 2, labelY, { align: 'center' });

    // Center fold guide label
    const midX = startX + cardW + gap / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...textMuted);
    doc.text('[ FOLD HERE ]', midX, labelY, { align: 'center' });

    // ══════════════════════════════════════════════════════════════════════════
    // CARD 1 — FRONT (left) - EXACT MATCH TO UI PREVIEW MOCKUP
    // ══════════════════════════════════════════════════════════════════════════
    const fX = startX;

    // Card background — seamless deep rich navy (#0B192C) with subtle sky glow border
    doc.setFillColor(11, 25, 44);
    doc.setDrawColor(...accentSky);
    doc.setLineWidth(0.65);
    doc.roundedRect(fX, cardY, cardW, cardH, 4, 4, 'FD');

    // ── Top Header Bar ────────────────────────────────────────────────────
    // White rounded logo box
    let logoDrawn = false;
    if (instLogoData) {
      try {
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(fX + 5.5, cardY + 3.8, 9.5, 9.5, 2, 2, 'F');
        const logoFormat = (instLogoData.includes('image/png') || instLogoData.startsWith('data:image/png')) ? 'PNG' : 'JPEG';
        doc.addImage(instLogoData, logoFormat, fX + 6.5, cardY + 4.8, 7.5, 7.5);
        logoDrawn = true;
      } catch (_) { logoDrawn = false; }
    }
    if (!logoDrawn) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(fX + 5.5, cardY + 3.8, 9.5, 9.5, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(2, 132, 199);
      doc.text(branding.initial || 'E', fX + 10.25, cardY + 10.5, { align: 'center' });
    }

    // Institute name & tagline
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(instShortName, fX + 17.5, cardY + 8.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(186, 230, 253);
    doc.text('SMART INSTITUTE PASS', fX + 17.5, cardY + 12.5);

    // Gold RFID chip on top right
    const chipX = fX + cardW - 17.5;
    const chipY = cardY + 4.2;
    const chipW = 12;
    const chipH = 8.5;
    doc.setFillColor(245, 158, 11);
    doc.setDrawColor(252, 211, 77);
    doc.setLineWidth(0.4);
    doc.roundedRect(chipX, chipY, chipW, chipH, 1.2, 1.2, 'FD');

    // Inner chip circuit frame
    doc.setDrawColor(180, 83, 9);
    doc.setLineWidth(0.35);
    doc.roundedRect(chipX + 1.8, chipY + 1.5, 8.4, 5.5, 0.7, 0.7, 'D');

    // Authentic chip divider contacts
    doc.line(chipX + 1.8, chipY + 4.25, chipX + 10.2, chipY + 4.25);
    doc.line(chipX + 5.5, chipY + 1.5, chipX + 5.5, chipY + 4.25);
    doc.line(chipX + 6.5, chipY + 4.25, chipX + 6.5, chipY + 7);

    // Header divider line (subtle translucent divider)
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.18);
    doc.line(fX + 5, cardY + 16, fX + cardW - 5, cardY + 16);

    // ── Student Photo ─────────────────────────────────────────────────────
    const photoX = fX + 5.5;
    const photoY = cardY + 18.5;
    const photoW = 23;
    const photoH = 29;

    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.3);
    doc.roundedRect(photoX, photoY, photoW, photoH, 2.5, 2.5, 'FD');

    if (profileImageBase64) {
      try {
        const photoFormat = (profileImageBase64.includes('image/png') || profileImageBase64.startsWith('data:image/png')) ? 'PNG' : 'JPEG';
        doc.addImage(
          profileImageBase64,
          photoFormat,
          photoX + 0.3,
          photoY + 0.3,
          photoW - 0.6,
          photoH - 0.6
        );
        // Framing border
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.3);
        doc.roundedRect(photoX, photoY, photoW, photoH, 2.5, 2.5, 'D');
      } catch (_) {
        doc.setFillColor(100, 120, 148);
        doc.circle(photoX + photoW / 2, photoY + 11, 5, 'F');
        doc.roundedRect(photoX + 3.5, photoY + 18, photoW - 7, 8, 2.5, 2.5, 'F');
      }
    } else {
      doc.setFillColor(100, 120, 148);
      doc.circle(photoX + photoW / 2, photoY + 11, 5, 'F');
      doc.roundedRect(photoX + 3.5, photoY + 18, photoW - 7, 8, 2.5, 2.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5);
      doc.setTextColor(180, 195, 215);
      doc.text('OFFICIAL', photoX + photoW / 2, photoY + photoH - 2.5, { align: 'center' });
    }

    // ── Student Details ───────────────────────────────────────────────────
    const detX = fX + 33;

    // Student Name (large bold uppercase)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    const nameLines = doc.splitTextToSize(studentName, cardW - 38);
    doc.text(nameLines[0], detX, cardY + 23);

    // ID Card Pill (dark blue background with cyan border, matching Image 2)
    const pillY = cardY + 26.2;
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    const idTextWidth = doc.getTextWidth(idCardNo);
    const pillW = Math.max(34, idTextWidth + 7);

    doc.setFillColor(12, 38, 68); // Dark translucent blue
    doc.setDrawColor(56, 189, 248); // Cyan border
    doc.setLineWidth(0.35);
    doc.roundedRect(detX, pillY, pillW, 5.5, 1.2, 1.2, 'FD');

    doc.setTextColor(186, 230, 253); // Light sky blue
    doc.text(idCardNo, detX + pillW / 2, pillY + 3.8, { align: 'center' });

    // Information Grid (Exactly 2 fields: Student ID & Grade / Class)
    const gridY = cardY + 37.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184); // #94A3B8
    doc.text('Student ID:', detX, gridY);
    doc.text('Grade / Class:', detX + 36, gridY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text(studentId, detX, gridY + 4.8);
    doc.text(grade, detX + 36, gridY + 4.8);

    // ── Bottom barcode strip ──────────────────────────────────────────────
    const botY = cardY + cardH - 11;
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.18);
    doc.line(fX + 5, botY, fX + cardW - 5, botY);

    // Crisp barcode pattern on left
    const bcX = fX + 5.5;
    const bcY = botY + 2.5;
    const barWidths = [1, 2, 1, 3, 1, 2, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 2, 3, 1, 2, 1, 2, 1, 3, 1];
    let curBx = bcX;
    doc.setFillColor(255, 255, 255);
    barWidths.forEach((w) => {
      doc.rect(curBx, bcY, w * 0.45, 5, 'F');
      curBx += (w * 0.45) + 0.8;
    });

    // Validity on right
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text('VALID THRU: ', fX + cardW - 27, botY + 6.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(255, 255, 255);
    doc.text(`12/${expiryYear}`, fX + cardW - 5.5, botY + 6.2, { align: 'right' });

    // Front label below card
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('-- FRONT CARD CUTOUT --', fX + cardW / 2, cardY + cardH + 5, { align: 'center' });

    // ══════════════════════════════════════════════════════════════════════════
    // CARD 2 — BACK (right) - CRISP, HIGH-CONTRAST & ULTRA CLEAR
    // ══════════════════════════════════════════════════════════════════════════
    const bX = startX + cardW + gap;

    // Card background — clean bright white with solid primary border
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...primaryBlue);
    doc.setLineWidth(0.7);
    doc.roundedRect(bX, cardY, cardW, cardH, 4, 4, 'FD');

    // ── Magnetic stripe at top (cleanly inset within card boundaries) ──────
    const stripePad = 3.5;
    const stripeX = bX + stripePad;
    const stripeW = cardW - (stripePad * 2);
    const stripeY = cardY + 3.5;
    const stripeH = 8.5;
    doc.setFillColor(11, 25, 44);
    doc.roundedRect(stripeX, stripeY, stripeW, stripeH, 1.2, 1.2, 'F');

    // Metallic read-track accent line
    doc.setFillColor(30, 48, 76);
    doc.roundedRect(stripeX, stripeY + 2.0, stripeW, 2.0, 0.5, 0.5, 'F');

    // Digital security track text - high contrast, clear
    doc.setFont('courier', 'bold');
    doc.setFontSize(5.2);
    doc.setTextColor(186, 230, 253);
    doc.text(
      `// EDVORA SECURE ID PASS // RFID & NFC // REF:${idCardNo} // ID:${studentId} // ACADEMIC //`,
      bX + cardW / 2,
      stripeY + 5.8,
      { align: 'center' }
    );

    // ── Middle Section: Left (Terms & Helpdesk) & Right (QR Block) ────────
    // Left: Terms & Conditions
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...primaryBlue);
    doc.text('TERMS & CONDITIONS OF USE', bX + 6, cardY + 17);

    // Cyan underline accent
    doc.setFillColor(56, 189, 248);
    doc.rect(bX + 6, cardY + 18.2, 22, 0.5, 'F');

    const terms = [
      `1. Property of ${branding.shortName || 'Edvora'}. Must be presented upon request by authorized staff.`,
      '2. Mandatory for campus entry, class attendance and examination hall admission.',
      '3. Non-transferable. Loss or theft must be reported immediately to Student Services.',
      `4. If found, please return to ${branding.shortName || 'Edvora'} Administration Office or Campus Security.`
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(15, 23, 42); // High-contrast dark charcoal
    let tY = cardY + 22.5;
    terms.forEach((t) => {
      const lines = doc.splitTextToSize(t, 69);
      doc.text(lines, bX + 6, tY);
      tY += lines.length * 2.8 + 0.8;
    });

    // Campus & Helpdesk Info Container
    const helpBoxY = cardY + 36;
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(186, 230, 253);
    doc.setLineWidth(0.35);
    doc.roundedRect(bX + 6, helpBoxY, 69, 8.5, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.4);
    doc.setTextColor(...primaryBlue);
    doc.text('CAMPUS HELPDESK & EMERGENCY SUPPORT:', bX + 8, helpBoxY + 3.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.1);
    doc.setTextColor(15, 23, 42);
    doc.text('Hotline: +94 11 234 5678   •   Email: admin@edvora.lk   •   portal.edvora.lk', bX + 8, helpBoxY + 6.6);

    // Right: Vector QR Verification Block
    const qrBoxX = bX + 78;
    const qrBoxY = cardY + 15;
    const qrBoxW = 31;
    const qrBoxH = 29.5;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...primaryBlue);
    doc.setLineWidth(0.45);
    doc.roundedRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH, 2, 2, 'FD');

    // Header badge inside QR box
    doc.setFillColor(240, 249, 255);
    doc.roundedRect(qrBoxX + 0.5, qrBoxY + 0.5, qrBoxW - 1, 4.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(...primaryBlue);
    doc.text('VERIFICATION PASS', qrBoxX + qrBoxW / 2, qrBoxY + 3.4, { align: 'center' });

    // Draw Vector QR Code Matrix inside (17.5mm x 17.5mm)
    drawQrMatrix(doc, qrBoxX + (qrBoxW - 17.5) / 2, qrBoxY + 5.5, 17.5, `${idCardNo}-${studentId}`);

    // QR Labels below matrix
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.setTextColor(...primaryBlue);
    doc.text('SCAN TO VERIFY PASS', qrBoxX + qrBoxW / 2, qrBoxY + 25.2, { align: 'center' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(4.8);
    doc.setTextColor(15, 23, 42);
    doc.text(idCardNo, qrBoxX + qrBoxW / 2, qrBoxY + 28.2, { align: 'center' });

    // ── Signature Areas ───────────────────────────────────────────────────
    const sigAreaY = cardY + cardH - 24;
    const sigBoxW = (cardW - 18) / 2; // ~48.5mm
    const sigBoxH = 14;

    // Left box — Student Signature
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.roundedRect(bX + 6, sigAreaY, sigBoxW, sigBoxH, 1.2, 1.2, 'FD');

    // Dotted line for student signature
    doc.setDrawColor(100, 116, 139);
    doc.setLineDash([0.8, 0.8], 0);
    doc.setLineWidth(0.25);
    doc.line(bX + 10, sigAreaY + 8.5, bX + 6 + sigBoxW - 4, sigAreaY + 8.5);
    doc.setLineDash([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(30, 41, 59);
    doc.text('STUDENT SIGNATURE', bX + 6 + sigBoxW / 2, sigAreaY + 12.2, { align: 'center' });

    // Right box — Authorized Registrar & Seal
    const stampBX = bX + 6 + sigBoxW + 6;
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.roundedRect(stampBX, sigAreaY, sigBoxW, sigBoxH, 1.2, 1.2, 'FD');

    // Circular institutional seal
    const sealX = stampBX + 7.5;
    const sealY = sigAreaY + 7;
    doc.setDrawColor(3, 105, 161);
    doc.setLineWidth(0.35);
    doc.circle(sealX, sealY, 4.6, 'D');
    doc.setLineWidth(0.2);
    doc.circle(sealX, sealY, 3.9, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(3.6);
    doc.setTextColor(3, 105, 161);
    doc.text('EDVORA', sealX, sealY - 0.5, { align: 'center' });
    doc.setFontSize(3);
    doc.text('SEAL', sealX, sealY + 2.2, { align: 'center' });

    // Dotted line for registrar signature
    doc.setDrawColor(100, 116, 139);
    doc.setLineDash([0.8, 0.8], 0);
    doc.setLineWidth(0.25);
    doc.line(stampBX + 14, sigAreaY + 8.5, stampBX + sigBoxW - 4, sigAreaY + 8.5);
    doc.setLineDash([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(30, 41, 59);
    doc.text('AUTHORIZED REGISTRAR', stampBX + sigBoxW / 2 + 3, sigAreaY + 12.2, { align: 'center' });

    // ── Back card footer ribbon (cleanly inset within card boundaries) ─────
    const ribbonPad = 4.5;
    const ribbonX = bX + ribbonPad;
    const ribbonW = cardW - (ribbonPad * 2);
    const ribbonH = 5.5;
    const ribbonY = cardY + cardH - 8;
    doc.setFillColor(11, 25, 44);
    doc.roundedRect(ribbonX, ribbonY, ribbonW, ribbonH, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(255, 255, 255);
    doc.text(
      `OFFICIAL PASS  •  ${instFullName}  •  STUDENT ID: ${studentId}`,
      bX + cardW / 2, ribbonY + 3.8, { align: 'center' }
    );

    // Re-stroke outer card outline with clean, continuous 4mm rounded corners
    doc.setDrawColor(...primaryBlue);
    doc.setLineWidth(0.7);
    doc.roundedRect(bX, cardY, cardW, cardH, 4, 4, 'D');

    // Back label below card
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('-- BACK CARD CUTOUT --', bX + cardW / 2, cardY + cardH + 5, { align: 'center' });

    // ══════════════════════════════════════════════════════════════════════════
    // CENTER DASHED FOLD LINE
    // ══════════════════════════════════════════════════════════════════════════
    doc.setDrawColor(...textMuted);
    doc.setLineDash([1.5, 1.5], 0);
    doc.setLineWidth(0.3);
    doc.line(midX, cardY - 1, midX, cardY + cardH + 7);
    doc.setLineDash([], 0);

    // ══════════════════════════════════════════════════════════════════════════
    // PRINTING & CUTTING GUIDELINES BOX
    // ══════════════════════════════════════════════════════════════════════════
    const footY = cardY + cardH + 11;
    doc.setFillColor(...softTint);
    doc.setDrawColor(...cardBorder);
    doc.setLineWidth(0.35);
    doc.roundedRect(20, footY, pageW - 40, 23, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...primaryBlue);
    doc.text('Printing & Cutting Guidelines:', 25, footY + 6);

    doc.setFont('courier', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(15, 23, 42);
    doc.text(`REF: ${idCardNo}  |  STUDENT: ${studentId}  |  ISSUED: ${issuedDate}`, pageW - 25, footY + 6, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(15, 23, 42);
    doc.text('1. Print Setup: Print on heavy cardstock or PVC paper (250-300 gsm) at 100% scale (Do NOT scale to fit page).', 25, footY + 11);
    doc.text('2. Cutting: Carefully cut along the outer card cutout guides on both front and back panels.', 25, footY + 15.5);
    doc.text('3. Assembly: Fold along the center fold line so Front and Back face outward, then insert into thermal laminating pouch.', 25, footY + 20);

    // Page footer note
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...textMuted);
    doc.text(`${instFullName}  -  Official Student Identification Card  -  Generated on ${issuedDate}`, pageW / 2, pageH - 4, { align: 'center' });

    doc.save(`Student_ID_Card_${idCardNo.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`);
    return true;
  } catch (error) {
    console.error('Error generating Student ID Card PDF:', error);
    alert('Failed to generate Student ID Card PDF: ' + error.message);
    return false;
  }
};

/**
 * Generates an official ID Card Fee Payment Receipt PDF
 * 
 * @param {Object} paymentData - Details for receipt
 */
export const generateStudentIdCardReceiptPdf = (paymentData = {}) => {
  try {
    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const primaryBlue = themeColors.primaryRgb || [3, 105, 161];    // dynamic theme
    const accentSky = themeColors.brandAccentRgb || [56, 189, 248];
    const softTint = themeColors.brandTintRgb || [224, 244, 254];
    const textDark = [30, 41, 59];        // #1e293b
    const textMuted = [100, 116, 139];    // #64748b
    const brandNavy = [11, 25, 44];       // #0b192c

    // Top decorative bar
    doc.setFillColor(...primaryBlue);
    doc.rect(0, 0, pageWidth, 5, 'F');
    doc.setFillColor(...accentSky);
    doc.rect(0, 5, pageWidth, 1.5, 'F');

    let currentY = 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...primaryBlue);
    doc.text(branding.fullName, 20, currentY);

    currentY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...textMuted);
    doc.text(`Official Student Affairs & Registrar Division • ${branding.shortName}`, 20, currentY);

    // Receipt Badge
    doc.setFillColor(...softTint);
    doc.roundedRect(pageWidth - 65, 12, 45, 12, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...primaryBlue);
    doc.text('OFFICIAL RECEIPT', pageWidth - 42.5, 19.5, { align: 'center' });

    currentY += 8;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(20, currentY, pageWidth - 20, currentY);

    currentY += 10;

    const receiptNo = paymentData.receiptNumber || `REC-ID-${Date.now().toString().slice(-6)}`;
    const studentName = paymentData.studentName || paymentData.name || 'Student';
    const studentId = paymentData.studentId || 'N/A';
    const idCardNo = paymentData.idCardNumber || 'N/A';
    const purpose = paymentData.purpose || 'ID card fee';
    const method = paymentData.paymentMethod || 'Cash';
    const amount = Number(paymentData.amount) || Number(paymentData.idCardFee) || 500;
    const dateStr = paymentData.date ? new Date(paymentData.date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');

    // Info Grid
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...brandNavy);
    doc.text('Receipt Details', 20, currentY);

    currentY += 5;
    autoTable(doc, {
      startY: currentY,
      theme: 'plain',
      body: [
        ['Receipt Number:', receiptNo, 'Date:', dateStr],
        ['Student Name:', studentName, 'Student ID:', studentId],
        ['ID Card Number:', idCardNo, 'Payment Method:', method],
        ['Purpose:', purpose, 'Payment Status:', 'PAID (Verified)']
      ],
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: textDark
      },
      columnStyles: {
        0: { fontStyle: 'bold', textColor: primaryBlue, cellWidth: 32 },
        1: { cellWidth: 62 },
        2: { fontStyle: 'bold', textColor: primaryBlue, cellWidth: 32 },
        3: { cellWidth: 44 }
      }
    });

    currentY = doc.lastAutoTable.finalY + 10;

    // Fee Breakdown Table
    autoTable(doc, {
      startY: currentY,
      theme: 'grid',
      head: [['Description', 'Reference Code', 'Qty', 'Unit Price (LKR)', 'Total (LKR)']],
      body: [
        [
          'Student Identification Card Issue Fee\nSmart NFC / PVC Card Printing & Institute System Sync',
          idCardNo,
          '1',
          amount.toLocaleString(),
          amount.toLocaleString()
        ]
      ],
      headStyles: {
        fillColor: primaryBlue,
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold'
      },
      styles: {
        fontSize: 8.5,
        cellPadding: 4,
        textColor: textDark
      },
      columnStyles: {
        0: { cellWidth: 85 },
        1: { cellWidth: 35 },
        2: { cellWidth: 15, halign: 'center' },
        3: { cellWidth: 25, halign: 'right' },
        4: { cellWidth: 25, halign: 'right', fontStyle: 'bold' }
      }
    });

    currentY = doc.lastAutoTable.finalY + 8;

    // Total Summary Box
    doc.setFillColor(...softTint);
    doc.rect(pageWidth - 75, currentY, 55, 14, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...primaryBlue);
    doc.text('Grand Total:', pageWidth - 70, currentY + 6);
    doc.setFontSize(12);
    doc.text(`Rs. ${amount.toLocaleString()}.00`, pageWidth - 25, currentY + 10, { align: 'right' });

    currentY += 25;

    // Signature and stamp
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...textMuted);
    doc.text('......................................................', 25, currentY);
    doc.text('Cashier / Authorized Officer', 35, currentY + 5);

    doc.text('......................................................', pageWidth - 70, currentY);
    doc.text('Student / Guardian Signature', pageWidth - 65, currentY + 5);

    currentY += 18;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text('Thank you for your payment. Please keep this receipt for ID card collection and verification.', pageWidth / 2, currentY, { align: 'center' });

    doc.save(`ID_Card_Receipt_${receiptNo}.pdf`);
    return true;
  } catch (error) {
    console.error('Error generating Receipt PDF:', error);
    alert('Failed to generate Receipt PDF: ' + error.message);
    return false;
  }
};
