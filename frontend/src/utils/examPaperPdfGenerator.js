import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding.js';

/**
 * Helper to safely extract string from text or object
 */
const safeString = (val, fallback = '') => {
  if (val == null) return fallback;
  if (typeof val === 'object') {
    return val.name || val.title || val.label || JSON.stringify(val);
  }
  return String(val).trim() || fallback;
};

/**
 * Format date for official documents
 */
const formatDocDate = (d) => {
  if (!d) return '—';
  try {
    const date = new Date(d);
    if (isNaN(date.getTime())) return String(d);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return String(d || '—');
  }
};

/**
 * Format time with AM/PM
 */
const formatDocTime = (d) => {
  if (!d) return '';
  try {
    const date = new Date(d);
    if (!isNaN(date.getTime())) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    }
    return String(d);
  } catch {
    return String(d || '');
  }
};

/**
 * Generates and downloads an official, beautifully structured Exam Paper & Student Answer Script PDF.
 * Formatted like a prestigious, real-world national/institutional examination paper.
 *
 * @param {Object} options
 * @param {Object} options.paper - The exam paper definition (title, subject, questions, etc.)
 * @param {Object} [options.submission] - The student's submission record (answers, marks, percentage, etc.)
 * @param {Object} [options.studentUser] - The student user profile (name, studentId, email, grade)
 * @param {string} [options.instituteName] - Optional institute name override
 * @param {string} [options.logoUrl] - Optional institute logo data URL
 */
export const downloadExamPaperPdf = ({
  paper = {},
  submission = null,
  studentUser = {},
  instituteName: customInstName,
  logoUrl: customLogoUrl
}) => {
  try {
    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();
    const instFullName = (customInstName || branding.name || 'EDVORA INSTITUTE').toUpperCase();
    const instLogoData = customLogoUrl || branding.logoDataUrl;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
    const marginLeft = 15;
    const marginRight = 15;
    const contentWidth = pageWidth - marginLeft - marginRight; // 180mm

    // Palette
    const primaryBlue = themeColors.primaryRgb || [11, 79, 138];
    const brandDark   = [15, 23, 42];        // #0f172a
    const accentSky   = themeColors.brandAccentRgb || [2, 132, 199];
    const borderGray  = [203, 213, 225];     // #cbd5e1
    const bgSoft      = [248, 250, 252];     // #f8fafc
    const textDark    = [30, 41, 59];        // #1e293b
    const textMuted   = [100, 116, 139];     // #64748b
    const greenPass   = [22, 101, 52];       // #166534
    const redFail     = [185, 28, 28];       // #b91c1c

    // Paper Metadata
    const paperTitle  = safeString(paper.title || submission?.paperTitle, 'EXAMINATION PAPER').toUpperCase();
    const subjectName = safeString(paper.subject || submission?.subject, 'GENERAL SUBJECT').toUpperCase();
    const examType    = safeString(paper.examType || submission?.examType, 'TERM TEST').toUpperCase();
    const gradeName   = safeString(paper.grade || submission?.grade || studentUser?.grade, 'All Grades');
    const teacherName = safeString(paper.teacherName || submission?.teacherName, 'Examination Committee');
    const durationMin = paper.duration || 60;
    const instructions = paper.instructions || '';
    const examDateStr = formatDocDate(paper.date || submission?.submittedAt || new Date());

    // Student & Submission Metadata
    const studentName = safeString(
      submission?.studentName || studentUser?.name || studentUser?.studentName,
      'STUDENT CANDIDATE'
    ).toUpperCase();
    const studentId = safeString(
      submission?.studentId || studentUser?.studentId || studentUser?.studentIdNumber,
      'ID0001'
    );
    const studentEmail = safeString(submission?.studentEmail || studentUser?.email, '');

    const totalMarks = submission?.totalMarks != null ? submission.totalMarks : (paper.totalMarks || 0);
    const earnedMarks = submission?.earnedMarks != null ? submission.earnedMarks : 0;
    const passMark = submission?.passMark != null ? submission.passMark : (paper.passMark || 0);
    const percentage = submission?.percentage != null
      ? submission.percentage
      : (totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0);
    const isPassed = submission ? Boolean(submission.passed) : (earnedMarks >= passMark && totalMarks > 0);
    const submittedDateStr = submission?.submittedAt
      ? `${formatDocDate(submission.submittedAt)} at ${formatDocTime(submission.submittedAt)}`
      : `${formatDocDate(new Date())}`;

    // Questions and Answers Mapping
    const paperQuestions = Array.isArray(paper.questions) ? paper.questions : [];
    const submissionAnswers = Array.isArray(submission?.answers) ? submission.answers : [];

    // Build unified questions list
    const combinedQuestions = [];
    if (paperQuestions.length > 0) {
      paperQuestions.forEach((q, idx) => {
        const matchingAns = submissionAnswers.find(
          (a) => a.questionNumber === (q.number || idx + 1)
        ) || submissionAnswers[idx] || null;

        const rawOptions = Array.isArray(q.options)
          ? q.options
          : typeof q.options === 'string'
          ? q.options.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean)
          : [];

        combinedQuestions.push({
          number: q.number || idx + 1,
          questionText: q.questionText || '',
          type: q.type || 'Short Answer',
          marks: q.marks != null ? q.marks : 1,
          options: rawOptions,
          correctAnswer: q.answer || matchingAns?.correctAnswer || '',
          studentAnswer: matchingAns?.studentAnswer != null ? matchingAns.studentAnswer : '',
          isCorrect: matchingAns ? Boolean(matchingAns.isCorrect) : false,
          earnedMarks: matchingAns?.earnedMarks != null ? matchingAns.earnedMarks : (matchingAns?.isCorrect ? q.marks : 0),
          hasSubmittedAns: Boolean(matchingAns && matchingAns.studentAnswer !== '')
        });
      });
    } else if (submissionAnswers.length > 0) {
      submissionAnswers.forEach((ans, idx) => {
        combinedQuestions.push({
          number: ans.questionNumber || idx + 1,
          questionText: ans.questionText || `Question ${idx + 1}`,
          type: ans.questionType || 'Short Answer',
          marks: ans.totalMarks != null ? ans.totalMarks : 1,
          options: [],
          correctAnswer: ans.correctAnswer || '',
          studentAnswer: ans.studentAnswer || '',
          isCorrect: Boolean(ans.isCorrect),
          earnedMarks: ans.earnedMarks != null ? ans.earnedMarks : 0,
          hasSubmittedAns: Boolean(ans.studentAnswer)
        });
      });
    }

    // ── Helper: Draw Running Page Header (Page 2+) ─────────────────────────
    const drawRunningHeader = (pNum) => {
      doc.setFillColor(...primaryBlue);
      doc.rect(0, 0, pageWidth, 3, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...textMuted);
      doc.text(`${instFullName}  •  ${subjectName} - ${paperTitle}`, marginLeft, 8);
      doc.text(`Candidate: ${studentName} (${studentId})`, pageWidth - marginRight, 8, { align: 'right' });

      doc.setDrawColor(...borderGray);
      doc.setLineWidth(0.3);
      doc.line(marginLeft, 10, pageWidth - marginRight, 10);
    };

    // ── Helper: Draw Running Footer on All Pages ───────────────────────────
    const addAllPageFooters = () => {
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);

        // Thin top footer line
        doc.setDrawColor(...borderGray);
        doc.setLineWidth(0.3);
        doc.line(marginLeft, pageHeight - 11, pageWidth - marginRight, pageHeight - 11);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...textMuted);
        doc.text(
          `${instFullName}  •  Official Examination Answer Script  •  Issued on ${formatDocDate(new Date())}`,
          marginLeft,
          pageHeight - 6.5
        );
        doc.setFont('helvetica', 'bold');
        doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginRight, pageHeight - 6.5, { align: 'right' });
      }
    };

    // ── Helper: Check page overflow and add new page ───────────────────────
    let currentY = 0;
    const ensureSpace = (neededHeight) => {
      if (currentY + neededHeight > pageHeight - 18) {
        doc.addPage();
        drawRunningHeader(doc.internal.getNumberOfPages());
        currentY = 16;
      }
    };

    // ══════════════════════════════════════════════════════════════════════════
    // PAGE 1 — OFFICIAL EXAMINATION COVER & HEADING
    // ══════════════════════════════════════════════════════════════════════════

    // Top primary decorative band
    doc.setFillColor(...primaryBlue);
    doc.rect(0, 0, pageWidth, 4.5, 'F');
    doc.setFillColor(...accentSky);
    doc.rect(0, 4.5, pageWidth, 1.2, 'F');

    currentY = 12;

    // 1. Institution Header Box
    let logoDrawn = false;
    if (instLogoData) {
      try {
        const logoFormat = (instLogoData.includes('png') || instLogoData.startsWith('data:image/png')) ? 'PNG' : 'JPEG';
        doc.addImage(instLogoData, logoFormat, marginLeft, currentY, 14, 14);
        logoDrawn = true;
      } catch (_) {
        logoDrawn = false;
      }
    }

    if (!logoDrawn) {
      doc.setFillColor(...primaryBlue);
      doc.roundedRect(marginLeft, currentY, 14, 14, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text(branding.initial || 'E', marginLeft + 7, currentY + 9.5, { align: 'center' });
    }

    const headerTextX = marginLeft + 18;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...primaryBlue);
    doc.text(instFullName, headerTextX, currentY + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...textDark);
    doc.text('DIRECTORATE OF EXAMINATIONS & ACADEMIC EVALUATIONS', headerTextX, currentY + 8.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...textMuted);
    doc.text('OFFICIAL CANDIDATE EXAMINATION SCRIPT & PERFORMANCE REPORT', headerTextX, currentY + 12);

    currentY += 17;

    // Double Examination Separator Lines
    doc.setDrawColor(...primaryBlue);
    doc.setLineWidth(0.8);
    doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
    doc.setDrawColor(...accentSky);
    doc.setLineWidth(0.3);
    doc.line(marginLeft, currentY + 1.2, pageWidth - marginRight, currentY + 1.2);

    currentY += 4.5;

    // 2. Exam Title & Subject Banner
    doc.setFillColor(...bgSoft);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.4);
    doc.roundedRect(marginLeft, currentY, contentWidth, 12, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...primaryBlue);
    const headerTitleStr = subjectName.toLowerCase() === paperTitle.toLowerCase()
      ? `${subjectName} — EXAMINATION PAPER`
      : `${subjectName} — ${paperTitle}`;
    doc.text(headerTitleStr, marginLeft + 4, currentY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text(
      `Assessment Type: ${examType}  •  Grade: ${gradeName}  •  Date: ${examDateStr}  •  Duration: ${durationMin} Minutes`,
      marginLeft + 4,
      currentY + 9.2
    );

    currentY += 15;

    // 3. Two-Column Candidate & Official Evaluation Cage Box
    const colW = (contentWidth - 4) / 2;
    const boxH = 34;

    // Left Box: Candidate Credentials
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.4);
    doc.roundedRect(marginLeft, currentY, colW, boxH, 1.5, 1.5, 'FD');

    // Header strip for Candidate Info
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(marginLeft, currentY, colW, 6.5, 1.5, 1.5, 'F');
    doc.rect(marginLeft, currentY + 4, colW, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...textDark);
    doc.text('CANDIDATE IDENTIFICATION', marginLeft + 3.5, currentY + 4.5);

    let candY = currentY + 10.5;
    const drawCandField = (label, value) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...textMuted);
      doc.text(label, marginLeft + 3.5, candY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...textDark);
      const valStr = doc.splitTextToSize(String(value), colW - 35)[0] || String(value);
      doc.text(valStr, marginLeft + 33, candY);
      candY += 5.2;
    };

    drawCandField('Candidate Name:', studentName);
    drawCandField('Student / Index No:', studentId);
    drawCandField('Assigned Grade:', gradeName);
    drawCandField('Submission Date:', submittedDateStr);

    // Right Box: Official Mark Cage & Results
    const rightBoxX = marginLeft + colW + 4;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.4);
    doc.roundedRect(rightBoxX, currentY, colW, boxH, 1.5, 1.5, 'FD');

    // Header strip for Marks
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(rightBoxX, currentY, colW, 6.5, 1.5, 1.5, 'F');
    doc.rect(rightBoxX, currentY + 4, colW, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...textDark);
    doc.text('OFFICIAL EVALUATION & MARKS CAGE', rightBoxX + 3.5, currentY + 4.5);

    // Marks table grid inside cage
    let cageY = currentY + 8;
    const drawCageRow = (label, val, isHighlight = false, color = textDark) => {
      doc.setFillColor(isHighlight ? 248 : 255, isHighlight ? 250 : 255, isHighlight ? 252 : 255);
      doc.rect(rightBoxX + 2, cageY, colW - 4, 4.8, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(rightBoxX + 2, cageY + 4.8, rightBoxX + colW - 2, cageY + 4.8);

      doc.setFont('helvetica', isHighlight ? 'bold' : 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...textMuted);
      doc.text(label, rightBoxX + 4, cageY + 3.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...color);
      doc.text(String(val), rightBoxX + colW - 5, cageY + 3.4, { align: 'right' });
      cageY += 5.1;
    };

    drawCageRow('Total Paper Marks (Max):', `${totalMarks} Marks`);
    drawCageRow('Candidate Earned Marks:', `${earnedMarks} / ${totalMarks} Marks`, true, primaryBlue);
    drawCageRow('Final Score Percentage:', `${percentage}%`, false, primaryBlue);
    drawCageRow('Pass Threshold Mark:', `${passMark} Marks`);

    // Result Badge Strip
    const resultBadgeColor = isPassed ? [22, 101, 52] : [185, 28, 28];
    const resultBadgeBg = isPassed ? [220, 252, 231] : [254, 226, 226];
    doc.setFillColor(...resultBadgeBg);
    doc.roundedRect(rightBoxX + 3, currentY + boxH - 5.5, colW - 6, 4.2, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...resultBadgeColor);
    doc.text(
      isPassed ? 'FINAL RESULT: PASSED (QUALIFIED)' : 'FINAL RESULT: NOT PASSED',
      rightBoxX + colW / 2,
      currentY + boxH - 2.6,
      { align: 'center' }
    );

    currentY += boxH + 4;

    // 4. Instructions to Candidate Box
    doc.setFillColor(...bgSoft);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginLeft, currentY, contentWidth, 14, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...primaryBlue);
    doc.text('INSTRUCTIONS TO CANDIDATE / EXAM POLICIES:', marginLeft + 3.5, currentY + 3.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...textDark);
    const instr1 = '• Answer all questions in the allotted space. Questions indicate allotted marks in the right margin.';
    const instr2 = instructions
      ? `• Teacher Note: ${instructions}`
      : '• Candidate answers recorded during the digital exam session are officially captured and evaluated below.';
    const instr3 = '• This document serves as an authentic academic examination answer script and grade transcript.';
    doc.text(instr1, marginLeft + 3.5, currentY + 7);
    doc.text(instr2, marginLeft + 3.5, currentY + 10);
    doc.text(instr3, marginLeft + 3.5, currentY + 13);

    currentY += 17;

    // ══════════════════════════════════════════════════════════════════════════
    // QUESTIONS & CANDIDATE ANSWERS SECTION
    // ══════════════════════════════════════════════════════════════════════════

    doc.setFillColor(...primaryBlue);
    doc.roundedRect(marginLeft, currentY, contentWidth, 6, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('EXAMINATION QUESTIONS & CANDIDATE RECORDED RESPONSES', marginLeft + 4, currentY + 4.2);
    doc.text(`TOTAL QUESTIONS: ${combinedQuestions.length}`, pageWidth - marginRight - 4, currentY + 4.2, { align: 'right' });

    currentY += 9;

    // Iterate through questions
    combinedQuestions.forEach((q, idx) => {
      // 1. Calculate question text wrapped lines
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      const qTextLines = doc.splitTextToSize(q.questionText || '', contentWidth - 8);
      const qTextH = (qTextLines.length - 1) * 4.2 + 3.5;

      let optionsH = 0;
      if (q.options && q.options.length > 0) {
        optionsH = q.options.length * 5.2 + 2;
      }

      const ansBoxH = submission ? 18 : 12;
      const totalBlockH = 5.2 + 4.5 + qTextH + optionsH + ansBoxH + 6;

      ensureSpace(totalBlockH);

      // ── Question Header Pills (Height: 5.0mm) ──
      const pillH = 5.0;
      const pillY = currentY;

      // Badge: Question Number
      doc.setFillColor(15, 23, 42); // dark navy
      doc.roundedRect(marginLeft, pillY, 19, pillH, 1, 1, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text(`Q. ${q.number < 10 ? '0' + q.number : q.number}`, marginLeft + 9.5, pillY + 3.5, { align: 'center' });

      // Type Badge
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(...borderGray);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginLeft + 21, pillY, 30, pillH, 1, 1, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...textDark);
      doc.text(q.type || 'Question', marginLeft + 36, pillY + 3.5, { align: 'center' });

      // Marks Badge on Right
      doc.setFillColor(224, 242, 254);
      doc.setDrawColor(186, 230, 253);
      doc.setLineWidth(0.25);
      doc.roundedRect(pageWidth - marginRight - 22, pillY, 22, pillH, 1, 1, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...primaryBlue);
      doc.text(`[ ${q.marks} Mark${q.marks !== 1 ? 's' : ''} ]`, pageWidth - marginRight - 11, pillY + 3.5, { align: 'center' });

      // Advance safely below badges with comfortable breathing room (4.5mm)
      currentY = pillY + pillH + 4.5;

      // ── Question Text ──
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...textDark);
      doc.text(qTextLines, marginLeft + 2, currentY);

      // Advance below question text
      currentY += (qTextLines.length - 1) * 4.2 + 4.5;

      // ── MCQ Options List (if options exist) ──
      if (q.options && q.options.length > 0) {
        q.options.forEach((opt, optIdx) => {
          const optLetter = String.fromCharCode(65 + optIdx); // A, B, C, D
          const isSelected = q.studentAnswer && (
            String(q.studentAnswer).trim().toLowerCase() === String(opt).trim().toLowerCase() ||
            String(q.studentAnswer).trim().toLowerCase() === optLetter.toLowerCase()
          );

          const rowY = currentY;
          const rowH = 4.8;

          if (isSelected) {
            const optBg = q.isCorrect ? [240, 253, 244] : [254, 242, 242];
            const optBorder = q.isCorrect ? [187, 247, 208] : [254, 202, 202];
            doc.setFillColor(...optBg);
            doc.setDrawColor(...optBorder);
            doc.setLineWidth(0.25);
            doc.roundedRect(marginLeft + 2, rowY, contentWidth - 4, rowH, 0.8, 0.8, 'FD');
          }

          doc.setFont('helvetica', isSelected ? 'bold' : 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(...(isSelected ? (q.isCorrect ? greenPass : redFail) : textDark));
          doc.text(`(${optLetter})   ${opt}`, marginLeft + 5, rowY + 3.4);

          if (isSelected) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(...(q.isCorrect ? greenPass : redFail));
            doc.text(
              q.isCorrect ? '[ Candidate Choice: Correct ]' : '[ Candidate Choice: Incorrect ]',
              pageWidth - marginRight - 5,
              rowY + 3.4,
              { align: 'right' }
            );
          }

          currentY += rowH + 1.2;
        });
        currentY += 2;
      }

      // ── Candidate's Response Box ──
      const boxWidth = contentWidth - 4;
      const boxStartX = marginLeft + 2;

      // Prepare student answer display
      const rawStudentAns = q.studentAnswer != null ? String(q.studentAnswer).trim() : '';
      const hasAns = Boolean(rawStudentAns);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      const ansAvailableW = boxWidth - 48;
      const ansLines = hasAns ? doc.splitTextToSize(rawStudentAns, ansAvailableW) : ['[ No answer submitted by candidate ]'];
      const ansTextH = Math.max(5.0, ansLines.length * 4.0);

      // Height calculations
      const evalRowH = submission ? 7.5 : 0;
      const computedBoxH = 7.0 + ansTextH + (submission ? (evalRowH + 2) : 0);

      // Draw box background
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.35);
      doc.roundedRect(boxStartX, currentY, boxWidth, computedBoxH, 1.2, 1.2, 'FD');

      // Row 1: Candidate Response
      const row1Y = currentY + 4.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...textMuted);
      doc.text('CANDIDATE RESPONSE:', boxStartX + 4, row1Y);

      if (hasAns) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...textDark);
        doc.text(ansLines, boxStartX + 42, row1Y);
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text(ansLines, boxStartX + 42, row1Y);
      }

      // Row 2: Evaluation Score Pill & Model Answer
      if (submission) {
        const dividerY = currentY + 5.5 + ansTextH;
        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.25);
        doc.line(boxStartX + 3, dividerY, boxStartX + boxWidth - 3, dividerY);

        const row2Y = dividerY + 4.2;

        // Score Pill
        const scoreBadgeColor = q.isCorrect ? greenPass : redFail;
        const scoreBadgeBg = q.isCorrect ? [220, 252, 231] : [254, 226, 226];
        const scoreBadgeBorder = q.isCorrect ? [187, 247, 208] : [254, 202, 202];
        const scoreText = q.isCorrect
          ? `Awarded: ${q.earnedMarks} / ${q.marks} Mark${q.marks !== 1 ? 's' : ''} (Correct)`
          : `Earned: ${q.earnedMarks} / ${q.marks} Mark${q.marks !== 1 ? 's' : ''} (Incorrect)`;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        const scorePillW = doc.getTextWidth(scoreText) + 8;
        const scorePillX = boxStartX + 4;
        const scorePillH = 4.4;

        doc.setFillColor(...scoreBadgeBg);
        doc.setDrawColor(...scoreBadgeBorder);
        doc.setLineWidth(0.2);
        doc.roundedRect(scorePillX, row2Y - 3.2, scorePillW, scorePillH, 0.8, 0.8, 'FD');

        doc.setTextColor(...scoreBadgeColor);
        doc.text(scoreText, scorePillX + scorePillW / 2, row2Y - 0.2, { align: 'center' });

        // Model / Correct Answer (placed safely after score pill with generous gap)
        if (q.correctAnswer) {
          const keyLabelX = scorePillX + scorePillW + 6;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.8);
          doc.setTextColor(...textMuted);
          doc.text('Model / Key Answer:', keyLabelX, row2Y);

          const keyLabelWidth = doc.getTextWidth('Model / Key Answer:') + 2.5;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(...greenPass);
          doc.text(String(q.correctAnswer), keyLabelX + keyLabelWidth, row2Y);
        }
      }

      currentY += computedBoxH + 5;

      // Divider line between questions
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.25);
      doc.line(marginLeft, currentY - 2, pageWidth - marginRight, currentY - 2);
    });

    // ══════════════════════════════════════════════════════════════════════════
    // PERFORMANCE SUMMARY TABLE & EXAMINER SIGN-OFF
    // ══════════════════════════════════════════════════════════════════════════

    ensureSpace(45);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...primaryBlue);
    doc.text('ASSESSMENT SUMMARY & QUESTION SCORE BREAKDOWN', marginLeft, currentY + 3);
    currentY += 5;

    const tableRows = combinedQuestions.map((q) => [
      `Q${q.number < 10 ? '0' + q.number : q.number}`,
      q.questionText ? (q.questionText.length > 55 ? q.questionText.slice(0, 52) + '...' : q.questionText) : '—',
      q.type || 'Short Answer',
      `${q.marks} mk`,
      submission ? `${q.earnedMarks} mk` : '—',
      submission ? (q.isCorrect ? 'Correct' : 'Incorrect') : 'Pending'
    ]);

    autoTable(doc, {
      startY: currentY,
      margin: { left: marginLeft, right: marginRight },
      head: [['Q#', 'Question Description', 'Type', 'Max', 'Earned', 'Evaluation']],
      body: tableRows,
      foot: [
        [
          'TOTAL',
          `All ${combinedQuestions.length} Examination Questions`,
          '—',
          `${totalMarks} Marks`,
          `${earnedMarks} Marks`,
          `${percentage}% (${isPassed ? 'PASSED' : 'NOT PASSED'})`
        ]
      ],
      theme: 'grid',
      headStyles: {
        fillColor: primaryBlue,
        textColor: [255, 255, 255],
        fontSize: 7.2,
        fontStyle: 'bold',
        halign: 'center',
        cellPadding: 1.8
      },
      bodyStyles: {
        fontSize: 6.8,
        textColor: textDark,
        cellPadding: 1.6
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: textDark,
        fontSize: 7.2,
        fontStyle: 'bold',
        halign: 'center',
        cellPadding: 2
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 12 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 26 },
        3: { halign: 'center', cellWidth: 16 },
        4: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
        5: { halign: 'center', cellWidth: 24, fontStyle: 'bold' }
      },
      didDrawPage: (data) => {
        currentY = data.cursor.y;
      }
    });

    currentY += 8;

    // Examiner & Institutional Attestation Block
    ensureSpace(28);

    doc.setFillColor(...bgSoft);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.35);
    doc.roundedRect(marginLeft, currentY, contentWidth, 24, 1.5, 1.5, 'FD');

    // Left: Evaluator signature
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...textDark);
    doc.text('EVALUATED & CERTIFIED BY:', marginLeft + 6, currentY + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...primaryBlue);
    doc.text(`Teacher / Examiner: ${teacherName}`, marginLeft + 6, currentY + 10);

    doc.setDrawColor(148, 163, 184);
    doc.setLineDash([0.8, 0.8], 0);
    doc.line(marginLeft + 6, currentY + 18, marginLeft + 60, currentY + 18);
    doc.setLineDash([], 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...textMuted);
    doc.text('Authorized Examiner Signature & Date', marginLeft + 6, currentY + 21.5);

    // Center: Institutional Official Seal
    const sealX = marginLeft + contentWidth / 2;
    const sealY = currentY + 12;
    doc.setDrawColor(...primaryBlue);
    doc.setLineWidth(0.4);
    doc.circle(sealX, sealY, 8.5, 'D');
    doc.setLineWidth(0.2);
    doc.circle(sealX, sealY, 7.5, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.8);
    doc.setTextColor(...primaryBlue);
    doc.text(branding.shortName || 'EDVORA', sealX, sealY - 1.5, { align: 'center' });
    doc.setFontSize(3.8);
    doc.text('EXAM VERIFIED', sealX, sealY + 1, { align: 'center' });
    doc.setFontSize(3.2);
    doc.text('ACADEMIC AUDIT', sealX, sealY + 3.2, { align: 'center' });

    // Right: Registrar / Verification ID
    const rightAttestX = pageWidth - marginRight - 65;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...textDark);
    doc.text('EXAMINATION CONTROLLER SEAL:', rightAttestX, currentY + 5.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...textDark);
    const subIdStr = submission?._id ? String(submission._id).slice(-8).toUpperCase() : 'VERIFIED';
    doc.text(`REF: EXP-${subIdStr}-${studentId}`, rightAttestX, currentY + 10);

    doc.setDrawColor(148, 163, 184);
    doc.setLineDash([0.8, 0.8], 0);
    doc.line(rightAttestX, currentY + 18, pageWidth - marginRight - 6, currentY + 18);
    doc.setLineDash([], 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...textMuted);
    doc.text('Controller of Examinations / Directorate', rightAttestX, currentY + 21.5);

    // Add running footers with total page counts
    addAllPageFooters();

    // Filename
    const sanitizedTitle = paperTitle.replace(/[^a-zA-Z0-9-]/g, '_').slice(0, 30);
    const sanitizedStudentId = studentId.replace(/[^a-zA-Z0-9-]/g, '_');
    const filename = `Exam_Paper_${sanitizedTitle}_${sanitizedStudentId}.pdf`;

    doc.save(filename);
    return doc;
  } catch (error) {
    console.error('Error generating Exam Paper PDF:', error);
    if (typeof alert !== 'undefined') {
      alert('Failed to generate Exam Paper PDF: ' + error.message);
    }
    return false;
  }
};
