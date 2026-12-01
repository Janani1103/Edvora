import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding';

/**
 * Generates an official, beautifully styled Expense Payment Slip / Voucher PDF
 * Supports two distinct modes:
 * - withHeader: true  -> Includes official institutional letterhead banner, logo branding & contact details
 * - withHeader: false -> Clean voucher layout without the top institutional header, ideal for pre-printed stationery
 * 
 * @param {Object} expense - The expense record object
 * @param {Object} options - Options object: { withHeader: boolean }
 */
export const generateExpenseSlipPdf = (expense = {}, options = {}) => {
  const { withHeader = true } = options;

  try {
    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();
    const instFullName = branding.fullName;
    const instShortName = branding.shortName;
    const instLogoData = branding.logoDataUrl;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginLeft = 16;
    const marginRight = 16;
    const contentWidth = pageWidth - marginLeft - marginRight;

    // Brand color palette
    const brandNavy = [11, 25, 44];       // #0b192c
    const brandBlue = themeColors.primaryRgb || [3, 105, 161];
    const brandDark = themeColors.primaryHoverRgb || [7, 89, 133];
    const accentSky = themeColors.brandAccentRgb || [56, 189, 248];
    const brandTint = themeColors.brandTintRgb || [240, 249, 255];
    const brandBorderTint = themeColors.brandBorderTintRgb || [186, 230, 253];
    const darkGray = [30, 41, 59];        // #1e293b
    const textGray = [71, 85, 105];       // #475569
    const lightBorder = [226, 232, 240];  // #e2e8f0
    const lightBg = [248, 250, 252];      // #f8fafc
    const greenDark = [21, 128, 61];      // #15803d
    const greenBg = [220, 252, 231];      // #dcfce7
    const amberDark = [180, 83, 9];       // #b45309
    const amberBg = [254, 243, 199];      // #fef3c7

    const expYear = expense.year || new Date().getFullYear();
    const expMonth = expense.month || 'Current Period';
    const cleanId = String(expense._id || '00000').slice(-5).toUpperCase();
    const voucherNumber = `EXP-VOUCHER-${expYear}${String(expMonth).slice(0, 3).toUpperCase()}-${cleanId}`;
    const amountNum = Number(expense.price) || 0;
    const isPaid = (expense.paymentStatus || 'Paid').toLowerCase() === 'paid';

    let currentY = 16;

    if (withHeader) {
      // 1. Top Decorative Brand Bar
      doc.setFillColor(...brandBlue);
      doc.rect(0, 0, pageWidth, 4.5, 'F');
      doc.setFillColor(...accentSky);
      doc.rect(0, 4.5, pageWidth, 1.2, 'F');

      // 2. Organization Letterhead Header with Logo / Monogram
      let textX = marginLeft;
      if (instLogoData) {
        try {
          doc.addImage(instLogoData, 'PNG', marginLeft, currentY - 4.5, 12, 12);
          textX = marginLeft + 15;
        } catch (e) {
          doc.setFillColor(...brandBlue);
          doc.roundedRect(marginLeft, currentY - 4.5, 11, 11, 2, 2, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(255, 255, 255);
          doc.text(branding.initial, marginLeft + 5.5, currentY + 3, { align: 'center' });
          textX = marginLeft + 14;
        }
      } else {
        doc.setFillColor(...brandBlue);
        doc.roundedRect(marginLeft, currentY - 4.5, 11, 11, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text(branding.initial, marginLeft + 5.5, currentY + 3, { align: 'center' });
        textX = marginLeft + 14;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(...brandNavy);
      doc.text(instFullName, textX, currentY);

      currentY += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...textGray);
      doc.text(`Official Operational Expenditure & Financial Disbursement Voucher • ${instShortName}`, textX, currentY);

      currentY += 4.5;
      doc.setFontSize(7.5);
      doc.text(`Financial Operations Division • Official Institutional Records • ${instShortName}`, textX, currentY);

      // Document Voucher Title on Right
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...brandBlue);
      doc.text('PAYMENT VOUCHER', pageWidth - marginRight, 16, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...textGray);
      doc.text(`Voucher No: ${voucherNumber}`, pageWidth - marginRight, 21, { align: 'right' });
      doc.text(`Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`, pageWidth - marginRight, 25.5, { align: 'right' });

      currentY += 4;
      // Divider line
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 6;
    } else {
      // WITHOUT HEADER: Leave space for pre-printed letterhead, start clean
      currentY = 28;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(...brandNavy);
      doc.text('EXPENDITURE DISBURSEMENT VOUCHER', marginLeft, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...textGray);
      doc.text(`Voucher Ref: ${voucherNumber}`, pageWidth - marginRight, currentY, { align: 'right' });

      currentY += 4.5;
      doc.text(`Generated Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`, pageWidth - marginRight, currentY, { align: 'right' });

      currentY += 3;
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 6;
    }

    // 3. High-Level Expense Particulars Card (2-Column Box)
    const cardHeight = 32;
    doc.setFillColor(...lightBg);
    doc.setDrawColor(...lightBorder);
    doc.roundedRect(marginLeft, currentY, contentWidth, cardHeight, 3, 3, 'FD');

    // Left Column: Category & Period
    const col1X = marginLeft + 6;
    let textY = currentY + 6.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...brandBlue);
    doc.text('EXPENSE CATEGORY & PARTICULARS', col1X, textY);

    textY += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...darkGray);
    doc.text(String(expense.type || 'General Operational Expense'), col1X, textY);

    textY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...textGray);
    doc.text(`Billing Period: ${expMonth} ${expYear}`, col1X, textY);

    textY += 4.5;
    const payee = expense.payeeName || (expense.type?.startsWith('Salary - ') ? expense.type.replace('Salary - ', '') : 'Authorized Vendor / Service');
    doc.text(`Beneficiary / Payee: ${payee}`, col1X, textY);

    // Right Column: Status & Reference
    const col2X = marginLeft + (contentWidth / 2) + 6;
    let rightY = currentY + 6.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...brandBlue);
    doc.text('DISBURSEMENT AUDIT STATUS', col2X, rightY);

    rightY += 5;
    // Status Badge
    if (isPaid) {
      doc.setFillColor(...greenBg);
      doc.roundedRect(col2X, rightY - 3.8, 24, 5.5, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...greenDark);
      doc.text('PAID', col2X + 12, rightY, { align: 'center' });
    } else {
      doc.setFillColor(...amberBg);
      doc.roundedRect(col2X, rightY - 3.8, 28, 5.5, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...amberDark);
      doc.text('PENDING', col2X + 14, rightY, { align: 'center' });
    }

    rightY += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...textGray);
    doc.text(`Payment Mode: ${expense.paymentMethod || 'Cash'}`, col2X, rightY);

    rightY += 4.5;
    const refText = expense.reference || expense.receiptNumber || expense.chequeNumber || 'N/A';
    doc.text(`Reference / Doc No: ${refText}`, col2X, rightY);

    currentY += cardHeight + 6;

    // 4. Prominent Amount Highlight Card
    const amountCardHeight = 20;
    doc.setFillColor(...brandTint);
    doc.setDrawColor(...brandBorderTint);
    doc.roundedRect(marginLeft, currentY, contentWidth, amountCardHeight, 3, 3, 'FD');

    // Left border indicator bar
    doc.setFillColor(...brandBlue);
    doc.roundedRect(marginLeft, currentY, 3.5, amountCardHeight, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...brandBlue);
    doc.text('TOTAL DISBURSED AMOUNT (NET EXPENDITURE)', marginLeft + 8, currentY + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textGray);
    doc.text('Sri Lankan Rupees (LKR) • Settled in full', marginLeft + 8, currentY + 13.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(...brandNavy);
    doc.text(
      `LKR ${amountNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      pageWidth - marginRight - 6,
      currentY + 11.5,
      { align: 'right' }
    );

    currentY += amountCardHeight + 6;

    // 5. Payment Settlement Verification Breakdown Card
    const settleCardHeight = 44;
    doc.setFillColor(...lightBg);
    doc.setDrawColor(...lightBorder);
    doc.roundedRect(marginLeft, currentY, contentWidth, settleCardHeight, 3, 3, 'FD');

    let settleY = currentY + 6.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...brandBlue);
    doc.text('SETTLEMENT VERIFICATION & AUDIT DETAILS', marginLeft + 6, settleY);

    settleY += 5.5;
    const method = expense.paymentMethod || 'Cash';
    const payDateFormatted = expense.paymentDate
      ? new Date(expense.paymentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkGray);

    const midX = marginLeft + (contentWidth / 2) + 6;

    if (method === 'Cash') {
      doc.text(`Payment Date: ${payDateFormatted}`, marginLeft + 6, settleY);
      doc.text(`Cash Receipt / Voucher: ${expense.receiptNumber || expense.reference || 'CR-OFFICIAL'}`, midX, settleY);
      settleY += 5;
      doc.text(`Disbursed / Received By: ${expense.payeeName || 'Authorized Recipient'}`, marginLeft + 6, settleY);
      doc.text(`Settlement Status: Direct Cash Disbursement`, midX, settleY);
      settleY += 5;
      doc.text(`Remarks / Description: ${expense.notes || 'Institutional cash expenditure disbursed against physical receipt.'}`, marginLeft + 6, settleY);
    } else if (method === 'Bank Transfer') {
      doc.text(`Transfer Date: ${payDateFormatted}`, marginLeft + 6, settleY);
      doc.text(`TXN Reference ID: ${expense.reference || 'TXN-DIRECT-TRANSFER'}`, midX, settleY);
      settleY += 5;
      doc.text(`Beneficiary Bank: ${expense.bankName || 'Direct Account Transfer'}`, marginLeft + 6, settleY);
      doc.text(`Account Number: ${expense.accountNumber ? `•••• ${String(expense.accountNumber).slice(-4)}` : 'On Institutional Record'}`, midX, settleY);
      settleY += 5;
      doc.text(`Notes: ${expense.notes || 'Electronic fund transfer confirmed via institutional bank portal.'}`, marginLeft + 6, settleY);
    } else if (method === 'Card') {
      const cardTitle = expense.cardName || 'Official Edvora Corporate Card';
      doc.text(`Payment Date: ${payDateFormatted}`, marginLeft + 6, settleY);
      doc.text(`Card Name: ${cardTitle}`, midX, settleY);
      settleY += 5;
      doc.text(`Card Network: ${expense.cardType || 'Visa / Corporate'}`, marginLeft + 6, settleY);
      doc.text(`Card Number: •••• •••• •••• ${expense.cardLast4 || '4242'}`, midX, settleY);
      settleY += 5;
      doc.text(`Approval / Slip Reference: ${expense.reference || 'POS-SETTLED'}`, marginLeft + 6, settleY);
      doc.text(`Issuing Bank: ${expense.bankName || 'Edvora Operational Bank'}`, midX, settleY);
    } else if (method === 'Online') {
      doc.text(`Payment Date: ${payDateFormatted}`, marginLeft + 6, settleY);
      doc.text(`Online Platform: ${expense.onlinePlatform || 'Online Banking Gateway'}`, midX, settleY);
      settleY += 5;
      doc.text(`Transaction Reference: ${expense.reference || 'WEB-TXN-REF'}`, marginLeft + 6, settleY);
      doc.text(`Gateway Status: Electronic Payment Confirmed`, midX, settleY);
      settleY += 5;
      doc.text(`Notes: ${expense.notes || 'Online internet banking remittance for institutional utility.'}`, marginLeft + 6, settleY);
    } else if (method === 'Cheque') {
      const chqDateStr = expense.chequeDate ? new Date(expense.chequeDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : payDateFormatted;
      doc.text(`Cheque Number: ${expense.chequeNumber || expense.reference || 'CHQ-INSTITUTE'}`, marginLeft + 6, settleY);
      doc.text(`Cheque Date: ${chqDateStr}`, midX, settleY);
      settleY += 5;
      doc.text(`Issuing Bank & Branch: ${expense.bankName || 'Edvora Institute Corporate Branch'}`, marginLeft + 6, settleY);
      doc.text(`Payee: ${expense.payeeName || payee}`, midX, settleY);
      settleY += 5;
      doc.text(`Notes: ${expense.notes || 'Account payee institutional cheque issued.'}`, marginLeft + 6, settleY);
    }

    currentY += settleCardHeight + 6;

    // 6. Itemized Table of Particulars
    autoTable(doc, {
      startY: currentY,
      margin: { left: marginLeft, right: marginRight },
      theme: 'grid',
      head: [['Line Item / Description', 'Period', 'Settlement Channel', 'Amount (LKR)']],
      body: [
        [
          expense.type || 'Operational Utility',
          `${expMonth} ${expYear}`,
          `${method} ${expense.reference ? `(${expense.reference})` : ''}`,
          `LKR ${amountNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        ]
      ],
      headStyles: {
        fillColor: brandBlue,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left',
        cellPadding: 3
      },
      bodyStyles: {
        fontSize: 8,
        textColor: darkGray,
        cellPadding: 3.5
      },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 35 },
        2: { cellWidth: 40 },
        3: { halign: 'right', fontStyle: 'bold' }
      }
    });

    currentY = doc.lastAutoTable.finalY + 8;

    // 7. Remarks Box (if any)
    if (expense.notes) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text('ADDITIONAL NOTES / ACCOUNTING MEMO:', marginLeft, currentY);
      currentY += 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...darkGray);
      doc.text(String(expense.notes), marginLeft, currentY, { maxWidth: contentWidth });
      currentY += 8;
    }

    // 8. Official Signatures & Verification Block
    const sigY = Math.max(currentY + 6, pageHeight - 48);

    doc.setDrawColor(...lightBorder);
    doc.setLineWidth(0.5);

    const sigColWidth = contentWidth / 3;

    // Col 1: Prepared By
    const sig1X = marginLeft;
    doc.line(sig1X, sigY + 12, sig1X + sigColWidth - 8, sigY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...darkGray);
    doc.text('Prepared By', sig1X, sigY + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textGray);
    doc.text('Accounts Officer / Clerk', sig1X, sigY + 19.5);

    // Col 2: Verified By
    const sig2X = marginLeft + sigColWidth;
    doc.line(sig2X, sigY + 12, sig2X + sigColWidth - 8, sigY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...darkGray);
    doc.text('Verified & Audited By', sig2X, sigY + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textGray);
    doc.text('Finance Manager / Bursar', sig2X, sigY + 19.5);

    // Col 3: Authorized & Approved By
    const sig3X = marginLeft + (sigColWidth * 2);
    doc.line(sig3X, sigY + 12, sig3X + sigColWidth - 8, sigY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...darkGray);
    doc.text('Authorized & Approved By', sig3X, sigY + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textGray);
    doc.text('Managing Director / Principal', sig3X, sigY + 19.5);

    // 9. Document Footer
    const footerY = pageHeight - 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184); // #94a3b8
    const footerMode = withHeader ? 'Standard Institutional Letterhead' : 'Stationery / Blank Header Mode';
    doc.text(
      `${instFullName} • Official Expenditure Audit System • Format: ${footerMode} • System Generated`,
      marginLeft,
      footerY
    );
    doc.text(
      `Page 1 of 1`,
      pageWidth - marginRight,
      footerY,
      { align: 'right' }
    );

    // File name
    const sanitizedType = String(expense.type || 'expense').replace(/[^a-zA-Z0-9_-]/g, '_');
    const headerSuffix = withHeader ? 'with-header' : 'without-header';
    const filename = `expense-slip-${sanitizedType}-${expYear}-${expMonth}-${headerSuffix}.pdf`;

    doc.save(filename);
    return true;
  } catch (error) {
    console.error('Error generating expense slip PDF:', error);
    throw error;
  }
};
