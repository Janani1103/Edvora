import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding';

export const calculateLetterGrade = (score, maxScore = 100, existingGrade = '') => {
  if (existingGrade && /^[ABCSF]$/i.test(String(existingGrade).trim())) {
    return String(existingGrade).trim().toUpperCase();
  }
  const pct = maxScore > 0 ? (score / maxScore) * 100 : score;
  const num = Math.round(pct);
  if (num >= 75) return 'A';
  if (num >= 65) return 'B';
  if (num >= 55) return 'C';
  if (num >= 35) return 'S';
  return 'F';
};

/**
 * Generates an official, beautifully styled Academic Transcript & Results PDF report.
 *
 * @param {Object} options
 * @param {Array} options.results - Student assessment results
 * @param {Object} options.studentUser - Current student user object
 * @param {string} [options.instituteName] - Optional institute name override
 * @param {string} [options.logoUrl] - Optional institute logo data URL override
 */
export const downloadTranscriptPdf = ({
  results = [],
  studentUser = {},
  instituteName: customInstName,
  logoUrl: customLogoUrl,
}) => {
  try {
    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();
    const instFullName = (customInstName || branding.name || 'EDVORA INSTITUTE').toUpperCase();
    const instLogoData = customLogoUrl || branding.logoDataUrl;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();   // 210
    const pageHeight = doc.internal.pageSize.getHeight(); // 297
    const marginLeft = 15;
    const marginRight = 15;
    const contentWidth = pageWidth - marginLeft - marginRight;

    // Theme Colors
    const primaryBlue = themeColors.primaryRgb || [3, 105, 161];
    const brandDark = [11, 25, 44];
    const accentSky = themeColors.brandAccentRgb || [56, 189, 248];
    const softTint = themeColors.brandTintRgb || [240, 249, 255];
    const cardBorder = themeColors.brandBorderTintRgb || [186, 230, 253];
    const textDark = [30, 41, 59];
    const textMuted = [100, 116, 139];
    const lightBorder = [226, 232, 240];

    // Student Data
    const studentName = (studentUser?.name || 'Student Name').toUpperCase();
    const studentId = studentUser?.studentId || studentUser?.studentIdNumber || 'ID0001';
    const grade = studentUser?.grade || studentUser?.batch || 'Grade 9';
    const now = new Date();
    const issuedDate = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const formattedTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    // Summary Statistics
    const count = results.length;
    const totalScorePct = count > 0 ? results.reduce((acc, curr) => acc + (curr.score / curr.maxScore) * 100, 0) : 0;
    const avgPct = count > 0 ? Math.round(totalScorePct / count) : 0;
    const maxPct = count > 0 ? Math.max(...results.map((r) => Math.round((r.score / r.maxScore) * 100))) : 0;
    const overallGrade = calculateLetterGrade(avgPct, 100);
    const passCount = results.filter((r) => {
      const p = Math.round((r.score / r.maxScore) * 100);
      const g = calculateLetterGrade(r.score, r.maxScore, r.grade);
      return p >= 35 && g !== 'F';
    }).length;

    // 1. Top Decorative Brand Stripes
    doc.setFillColor(...primaryBlue);
    doc.rect(0, 0, pageWidth, 5, 'F');
    doc.setFillColor(...accentSky);
    doc.rect(0, 4.2, pageWidth, 1.2, 'F');

    let currentY = 15;

    // 2. Institute Header & Logo
    let textX = marginLeft;
    if (instLogoData) {
      try {
        doc.addImage(instLogoData, 'PNG', marginLeft, currentY - 5, 13, 13);
        textX = marginLeft + 16;
      } catch (_) {
        doc.setFillColor(...primaryBlue);
        doc.roundedRect(marginLeft, currentY - 5, 12, 12, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text(branding.initial || 'E', marginLeft + 6, currentY + 3, { align: 'center' });
        textX = marginLeft + 15;
      }
    } else {
      doc.setFillColor(...primaryBlue);
      doc.roundedRect(marginLeft, currentY - 5, 12, 12, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(branding.initial || 'E', marginLeft + 6, currentY + 3, { align: 'center' });
      textX = marginLeft + 15;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...brandDark);
    doc.text(instFullName, textX, currentY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...primaryBlue);
    doc.text('OFFICIAL ACADEMIC TRANSCRIPT & STATEMENT OF RESULTS', textX, currentY + 4.5);

    // Right-aligned official document metadata
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...primaryBlue);
    doc.text('OFFICIAL TRANSCRIPT', pageWidth - marginRight, currentY, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textMuted);
    doc.text(`Issued: ${issuedDate} ${formattedTime}`, pageWidth - marginRight, currentY + 4, { align: 'right' });
    doc.text(`Ref: TR-${studentId}-${now.getFullYear()}`, pageWidth - marginRight, currentY + 7.5, { align: 'right' });

    currentY += 12;
    doc.setDrawColor(...lightBorder);
    doc.setLineWidth(0.35);
    doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
    currentY += 6;

    // 3. Student Profile Card (Rounded Box)
    const profBoxH = 22;
    doc.setFillColor(...softTint);
    doc.setDrawColor(...cardBorder);
    doc.setLineWidth(0.4);
    doc.roundedRect(marginLeft, currentY, contentWidth, profBoxH, 2, 2, 'FD');

    // Left Column: Student Name & ID
    const col1X = marginLeft + 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('CANDIDATE / STUDENT NAME:', col1X, currentY + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...brandDark);
    doc.text(studentName, col1X, currentY + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('STUDENT ID:', col1X, currentY + 16.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...primaryBlue);
    doc.text(studentId, col1X + 17, currentY + 16.5);

    // Center Column: Grade & Status
    const col2X = marginLeft + contentWidth * 0.48;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('ACADEMIC PROGRAM / GRADE:', col2X, currentY + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...brandDark);
    doc.text(grade, col2X, currentY + 10.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textMuted);
    doc.text('ACADEMIC STANDING:', col2X, currentY + 16.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(22, 163, 74); // emerald
    doc.text(avgPct >= 35 ? `Good Standing (Grade ${overallGrade})` : 'Academic Warning', col2X + 28, currentY + 16.5);

    // Right Column: Official Badge
    const badgeW = 32;
    const badgeH = 14;
    const badgeX = marginLeft + contentWidth - badgeW - 4;
    const badgeY = currentY + 4;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...cardBorder);
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...primaryBlue);
    doc.text('STATUS: VERIFIED', badgeX + badgeW / 2, badgeY + 5.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(...textMuted);
    doc.text('OFFICIAL RECORD', badgeX + badgeW / 2, badgeY + 10, { align: 'center' });

    currentY += profBoxH + 5;

    // 4. Performance Summary KPI Cards (3 Cards)
    const cardGap = 4;
    const numCards = 3;
    const kpiW = (contentWidth - cardGap * (numCards - 1)) / numCards;
    const kpiH = 15;

    const kpis = [
      {
        label: 'CUMULATIVE AVERAGE',
        value: `${avgPct}%`,
        sub: `Grade ${overallGrade} • ${avgPct >= 75 ? 'Distinction' : avgPct >= 65 ? 'Very Good' : avgPct >= 55 ? 'Credit' : avgPct >= 35 ? 'Pass' : 'Failed'}`,
        color: avgPct >= 65 ? [22, 163, 74] : primaryBlue
      },
      {
        label: 'ASSESSMENTS TAKEN',
        value: `${count} Assessment${count === 1 ? '' : 's'}`,
        sub: `${passCount} Passed (${count > 0 ? Math.round((passCount / count) * 100) : 0}%)`,
        color: brandDark
      },
      {
        label: 'PEAK SCORE ACHIEVED',
        value: `${maxPct}%`,
        sub: `Grade ${calculateLetterGrade(maxPct, 100)} • Highest Mark`,
        color: [2, 132, 199]
      }
    ];

    kpis.forEach((kpi, idx) => {
      const kX = marginLeft + idx * (kpiW + cardGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.3);
      doc.roundedRect(kX, currentY, kpiW, kpiH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(...textMuted);
      doc.text(kpi.label, kX + 4, currentY + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...kpi.color);
      doc.text(kpi.value, kX + 4, currentY + 9.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.2);
      doc.setTextColor(...textMuted);
      doc.text(kpi.sub, kX + 4, currentY + 13);
    });

    currentY += kpiH + 6;

    // 5. Results Table (autoTable)
    const tableHeaders = ['#', 'Course / Subject', 'Assessment Title', 'Type', 'Date', 'Score', 'Percentage', 'Grade', 'Result'];

    const tableRows = results.map((item, idx) => {
      const pct = Math.round((item.score / item.maxScore) * 100);
      const letterGrade = calculateLetterGrade(item.score, item.maxScore, item.grade);
      const isPass = pct >= 35 && letterGrade !== 'F';

      return [
        String(idx + 1),
        item.courseTitle || 'General',
        item.title || 'Assessment',
        item.type || 'Quiz',
        item.date || '-',
        `${item.score} / ${item.maxScore}`,
        `${pct}%`,
        letterGrade,
        isPass ? 'PASS' : 'FAILED'
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [tableHeaders],
      body: tableRows,
      theme: 'plain',
      tableWidth: contentWidth,
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: { top: 3, right: 2.5, bottom: 3, left: 2.5 },
        textColor: textDark,
        lineColor: lightBorder,
        lineWidth: 0.2,
        valign: 'middle'
      },
      headStyles: {
        fillColor: primaryBlue,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
        lineWidth: 0.3,
        lineColor: primaryBlue
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { fontStyle: 'bold' },
        3: { cellWidth: 16, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 18, halign: 'center' },
        6: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        7: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
        8: { cellWidth: 18, halign: 'center', fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          // Color code result column
          if (data.column.index === 8) {
            if (data.cell.raw === 'PASS') {
              data.cell.styles.textColor = [22, 163, 74];
            } else {
              data.cell.styles.textColor = [220, 38, 38];
            }
          }
          // Color code grade
          if (data.column.index === 7) {
            const g = data.cell.raw;
            if (g === 'A') data.cell.styles.textColor = [22, 163, 74];
            else if (g === 'B') data.cell.styles.textColor = [2, 132, 199];
            else if (g === 'C') data.cell.styles.textColor = [217, 119, 6];
            else if (g === 'S') data.cell.styles.textColor = [234, 88, 12];
            else data.cell.styles.textColor = [220, 38, 38];
          }
        }
      },
      margin: { left: marginLeft, right: marginRight, bottom: 35 }
    });

    let finalY = doc.lastAutoTable.finalY + 6;
    if (finalY > pageHeight - 45) {
      doc.addPage();
      finalY = 20;
    }

    // 6. Grading Scale Legend Strip
    doc.setFillColor(...softTint);
    doc.setDrawColor(...cardBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginLeft, finalY, contentWidth, 9, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(...primaryBlue);
    doc.text('GRADING SCHEME:', marginLeft + 3, finalY + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.2);
    doc.setTextColor(...textDark);
    doc.text(
      'A: 75% - 100% (Distinction)   |   B: 65% - 74% (Very Good)   |   C: 55% - 64% (Credit)   |   S: 35% - 54% (Pass)   |   F: Below 35% (Fail)',
      marginLeft + 26,
      finalY + 5.5
    );

    finalY += 14;

    // 7. Official Signatures & Verification Area
    const sigBoxW = (contentWidth - 10) / 2;
    const sigBoxH = 18;

    // Left: Student Acknowledgement
    doc.setDrawColor(...lightBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginLeft, finalY, sigBoxW, sigBoxH, 1.5, 1.5, 'D');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...textMuted);
    doc.text('Student Acknowledgement:', marginLeft + 4, finalY + 5);

    doc.setLineDash([0.8, 0.8], 0);
    doc.line(marginLeft + 4, finalY + 12, marginLeft + sigBoxW - 4, finalY + 12);
    doc.setLineDash([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(...textMuted);
    doc.text(studentName, marginLeft + sigBoxW / 2, finalY + 15.5, { align: 'center' });

    // Right: Registrar / Examination Controller & Seal
    const sigR_X = marginLeft + sigBoxW + 10;
    doc.roundedRect(sigR_X, finalY, sigBoxW, sigBoxH, 1.5, 1.5, 'D');

    // Circular Seal Watermark
    doc.setDrawColor(2, 132, 199);
    doc.setLineWidth(0.3);
    doc.circle(sigR_X + 9, finalY + 9, 5, 'D');
    doc.circle(sigR_X + 9, finalY + 9, 4.3, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(3.5);
    doc.setTextColor(2, 132, 199);
    doc.text('SEAL', sigR_X + 9, finalY + 10.2, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...textMuted);
    doc.text('Academic Registrar / Controller:', sigR_X + 17, finalY + 5);

    doc.setDrawColor(...lightBorder);
    doc.setLineDash([0.8, 0.8], 0);
    doc.line(sigR_X + 17, finalY + 12, sigR_X + sigBoxW - 4, finalY + 12);
    doc.setLineDash([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5);
    doc.setTextColor(...textMuted);
    doc.text('OFFICIALLY VERIFIED & CERTIFIED', sigR_X + sigBoxW / 2 + 5, finalY + 15.5, { align: 'center' });

    // 8. Page Numbering & Bottom Footer on each page
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.3);
      doc.line(marginLeft, pageHeight - 11, pageWidth - marginRight, pageHeight - 11);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...textMuted);
      doc.text(
        `${instFullName} • Academic Record Services • Official Confidential Transcript`,
        marginLeft,
        pageHeight - 6.5
      );

      doc.setFont('helvetica', 'bold');
      doc.text(
        `Page ${i} of ${totalPages}`,
        pageWidth - marginRight,
        pageHeight - 6.5,
        { align: 'right' }
      );
    }

    const safeFilename = `Academic_Transcript_${studentId}_${studentName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
    doc.save(safeFilename);
    return true;
  } catch (error) {
    console.error('Error generating Transcript PDF:', error);
    alert('Failed to generate Academic Transcript PDF: ' + error.message);
    return false;
  }
};
