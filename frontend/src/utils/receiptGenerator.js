import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding';

/**
 * Generates an official, beautifully styled PDF receipt for Educo Institute student payments.
 * 
 * @param {Object} payment - Payment record
 * @param {Object} student - Student user object
 */
export const downloadPaymentReceiptPdf = (payment, student) => {
  if (!payment) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginLeft = 16;
  const marginRight = 16;
  const contentWidth = pageWidth - marginLeft - marginRight;

  const branding = getInstituteBranding();
  const themeColors = branding.theme || getReportThemeColors();
  const instFullName = branding.fullName;
  const instShortName = branding.shortName;
  const instLogoData = branding.logoDataUrl;

  // Dynamic Theme Color Palette
  const brandSky = themeColors.primaryRgb || [3, 105, 161];
  const brandDark = themeColors.primaryHoverRgb || [11, 16, 36];
  const brandAccent = themeColors.brandAccentRgb || [56, 189, 248];
  const softBlue = themeColors.brandTintRgb || [224, 244, 254];
  const textDark = [30, 41, 59];       // #1e293b
  const textMuted = [100, 116, 139];   // #64748b
  const borderGray = [226, 232, 240];  // #e2e8f0

  // 1. Decorative Header Bars
  doc.setFillColor(...brandSky);
  doc.rect(0, 0, pageWidth, 5, 'F');
  doc.setFillColor(...brandAccent);
  doc.rect(0, 4, pageWidth, 1.5, 'F');

  let currentY = 16;

  // 2. Institute Branding with Logo / Monogram
  let textX = marginLeft;
  if (instLogoData) {
    try {
      doc.addImage(instLogoData, 'PNG', marginLeft, currentY - 5, 13, 13);
      textX = marginLeft + 16;
    } catch (e) {
      doc.setFillColor(...brandSky);
      doc.roundedRect(marginLeft, currentY - 5, 12, 12, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(branding.initial, marginLeft + 6, currentY + 3.5, { align: 'center' });
      textX = marginLeft + 15;
    }
  } else {
    doc.setFillColor(...brandSky);
    doc.roundedRect(marginLeft, currentY - 5, 12, 12, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(branding.initial, marginLeft + 6, currentY + 3.5, { align: 'center' });
    textX = marginLeft + 15;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...brandSky);
  doc.text(instFullName, textX, currentY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text(`Higher Education & Academic Excellence LMS • ${instShortName}`, textX, currentY + 5);
  doc.text('Official Tuition Settlement Voucher • Student Services Division', textX, currentY + 9.5);

  // Right-aligned Document Title Badge
  doc.setFillColor(...softBlue);
  doc.roundedRect(pageWidth - marginRight - 56, currentY - 2, 56, 15, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...brandSky);
  doc.text('PAYMENT RECEIPT', pageWidth - marginRight - 28, currentY + 5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...brandDark);
  doc.text('OFFICIAL VOUCHER', pageWidth - marginRight - 28, currentY + 10, { align: 'center' });

  currentY += 20;

  // Divider line
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(0.5);
  doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);

  currentY += 8;

  // 3. Receipt Info Box (Invoice ID, Date, Status, Payment Method)
  const invoiceId = payment.id || `INV-${Date.now().toString().slice(-6)}`;
  const paymentDate = payment.date || new Date().toISOString().split('T')[0];
  const paymentMethod = payment.method || 'Online';
  const paymentStatus = payment.status || 'Paid';

  // Two columns for metadata
  const colWidth = contentWidth / 2;

  // Left Column: Student Details
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(marginLeft, currentY, colWidth - 4, 38, 3, 3, 'F');
  doc.setDrawColor(...borderGray);
  doc.roundedRect(marginLeft, currentY, colWidth - 4, 38, 3, 3, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...brandSky);
  doc.text('ISSUED TO (STUDENT):', marginLeft + 5, currentY + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...textDark);
  doc.text(student?.name || student?.studentName || 'Registered Student', marginLeft + 5, currentY + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text(`Student ID : ${student?.studentId || 'ID0001'}`, marginLeft + 5, currentY + 20);
  doc.text(`Email : ${student?.email || 'N/A'}`, marginLeft + 5, currentY + 25);
  doc.text(`Grade / Class : ${student?.grade || 'General'} • ${student?.classType || 'Online'}`, marginLeft + 5, currentY + 30);

  // Right Column: Invoice Details
  const rightX = marginLeft + colWidth + 4;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightX, currentY, colWidth - 4, 38, 3, 3, 'F');
  doc.setDrawColor(...borderGray);
  doc.roundedRect(rightX, currentY, colWidth - 4, 38, 3, 3, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...brandSky);
  doc.text('INVOICE DETAILS:', rightX + 5, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text('Invoice Number:', rightX + 5, currentY + 14);
  doc.text('Payment Date:', rightX + 5, currentY + 20);
  doc.text('Payment Method:', rightX + 5, currentY + 25);
  doc.text('Payment Status:', rightX + 5, currentY + 30);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...textDark);
  doc.text(invoiceId, rightX + colWidth - 9, currentY + 14, { align: 'right' });
  doc.text(paymentDate, rightX + colWidth - 9, currentY + 20, { align: 'right' });
  doc.text(paymentMethod, rightX + colWidth - 9, currentY + 25, { align: 'right' });

  // Paid Status Pill
  doc.setTextColor(21, 128, 61); // Green
  doc.text(`[ ${paymentStatus.toUpperCase()} ]`, rightX + colWidth - 9, currentY + 30, { align: 'right' });

  currentY += 46;

  // 4. Breakdown Table of Courses / Fees
  const rawAmount = Number(payment.amount || 0);
  const formattedAmount = `Rs. ${rawAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const tableHeaders = ['#', 'DESCRIPTION / SUBJECT', 'MONTH / TERM', 'FEE TYPE', 'AMOUNT (LKR)'];
  let tableRows = [];

  const subjectList = Array.isArray(payment.subjects) && payment.subjects.length > 0
    ? payment.subjects
    : (payment.courseTitle && payment.courseTitle.includes(','))
    ? payment.courseTitle.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  if (subjectList.length > 0) {
    const approxPerSub = Math.round((rawAmount / subjectList.length) * 100) / 100;
    tableRows = subjectList.map((sub, idx) => {
      const sName = typeof sub === 'object' ? sub.name : sub;
      const sPrice = (typeof sub === 'object' && typeof sub.price === 'number' && sub.price > 0)
        ? sub.price
        : approxPerSub;
      return [
        String(idx + 1),
        sName || 'Subject Tuition Fee',
        payment.month || 'Current Month',
        'Monthly Tuition Fee',
        `Rs. ${Number(sPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
      ];
    });
  } else {
    tableRows = [
      [
        '1',
        payment.courseTitle || 'Tuition Course Fee',
        payment.month || 'Current Month',
        'Tuition / Monthly',
        formattedAmount
      ]
    ];
  }

  autoTable(doc, {
    startY: currentY,
    head: [tableHeaders],
    body: tableRows,
    margin: { left: marginLeft, right: marginRight },
    theme: 'grid',
    headStyles: {
      fillColor: brandSky,
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 3.5,
    },
    bodyStyles: {
      textColor: textDark,
      fontSize: 8.5,
      cellPadding: 4,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto', fontStyle: 'bold' },
      2: { cellWidth: 32 },
      3: { cellWidth: 32 },
      4: { cellWidth: 36, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  // 5. Total Summary Card
  const summaryBoxWidth = 80;
  const summaryBoxX = pageWidth - marginRight - summaryBoxWidth;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(summaryBoxX, currentY, summaryBoxWidth, 24, 2, 2, 'F');
  doc.setDrawColor(...borderGray);
  doc.roundedRect(summaryBoxX, currentY, summaryBoxWidth, 24, 2, 2, 'S');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...textMuted);
  doc.text('Subtotal:', summaryBoxX + 6, currentY + 8);
  doc.text(formattedAmount, summaryBoxX + summaryBoxWidth - 6, currentY + 8, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...brandSky);
  doc.text('Total Paid:', summaryBoxX + 6, currentY + 18);
  doc.text(formattedAmount, summaryBoxX + summaryBoxWidth - 6, currentY + 18, { align: 'right' });

  currentY += 34;

  // 6. Security & Official Verification Stamp Note
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(marginLeft, currentY, contentWidth, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...brandSky);
  doc.text('SYSTEM GENERATED OFFICIAL RECEIPT', marginLeft + 6, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text(
    `This document is computer-generated and serves as an official confirmation of course enrollment & tuition payment in the ${instShortName} LMS.`,
    marginLeft + 6,
    currentY + 11
  );

  // 7. Footer
  const footerY = pageHeight - 12;
  doc.setDrawColor(...borderGray);
  doc.line(marginLeft, footerY - 4, pageWidth - marginRight, footerY - 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text(
    `Generated on: ${new Date().toLocaleString()} | ${instShortName} LMS Portal`,
    marginLeft,
    footerY
  );
  doc.text('Page 1 of 1', pageWidth - marginRight, footerY, { align: 'right' });

  // Save the PDF
  const cleanId = String(invoiceId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safePrefix = instShortName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`${safePrefix}_Receipt_${cleanId}.pdf`);
};
