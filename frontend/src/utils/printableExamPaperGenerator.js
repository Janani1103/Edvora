/**
 * Professional Printable A4 Exam Question Paper Generator
 * Strictly adheres to official exam paper layout standards:
 * - A4 Portrait, 16mm margins, Classic serif typography (Georgia / Times New Roman)
 * - Three-column header with 60px logo, large bold "EDUCO" center, double rule below
 * - Centered "<Subject> – <Grade>" heading & "Question paper" subtext (no repeated title)
 * - 2x3 Info Table (Subject, Grade, Date / Time, Teacher, Total marks) - no pass mark
 * - Candidate Details underline row (Name, Index no., Class)
 * - Instructions box with 3 bullet points
 * - "Questions" section bar with Total marks
 * - Numbered Q1, Q2 with aligned questions, plain bold numeric options (1. 2. / 3. 4.) & 4 ruled lines
 * - "END OF PAPER" separator
 * - On-screen preview mode with toolbar ("Print / Save as PDF"), hidden in printout
 */

// Official Educo Brand Logo Data URL (High-res PNG with transparent backing)
const DEFAULT_EDUCO_LOGO_DATA_URL =
  'data:image/png;base64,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';

const escapeHtml = (unsafe) => {
  if (unsafe == null) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const formatTimeDisplay = (timeStr) => {
  if (!timeStr) return '';
  const s = String(timeStr).trim();
  const match = s.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return s;
  let hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  const modifier = match[3] ? match[3].toUpperCase() : null;
  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const minsStr = minutes < 10 ? `0${minutes}` : minutes;
  return `${h12}:${minsStr} ${period}`;
};

const formatDuration = (minutes) => {
  const m = parseInt(minutes, 10);
  if (!m || isNaN(m) || m <= 0) return '—';
  if (m < 60) return `${m} min`;
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return `${hrs} hour${hrs > 1 ? 's' : ''}`;
  return `${hrs} hour${hrs > 1 ? 's' : ''} ${rem} min`;
};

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

const getExamYear = (dateVal) => {
  if (dateVal) {
    try {
      const d = new Date(dateVal);
      if (!isNaN(d.getTime())) return d.getFullYear();
    } catch {
      // ignore
    }
  }
  return new Date().getFullYear();
};

/**
 * Builds the complete HTML document string for previewing and printing on A4 paper.
 *
 * @param {Object} paper - The exam paper record
 * @param {Object} [options]
 * @param {string} [options.instituteName] - Optional school name (defaults to EDUCO)
 * @param {string} [options.logoUrl] - Optional school logo data URL or asset URL
 * @returns {string} Complete HTML document string
 */
export const buildPrintableExamPaperHTML = (paper = {}, options = {}) => {
  let schoolName = options.instituteName || paper.instituteName || 'Edvora';
  if (typeof schoolName === 'string' && (schoolName.toUpperCase() === 'EDUCO' || schoolName.toUpperCase() === 'EDVORA')) {
    schoolName = 'Edvora';
  }
  const logo = options.logoUrl || paper.logoUrl || DEFAULT_EDUCO_LOGO_DATA_URL;

  const subject = (typeof paper.subjectId === 'object' ? paper.subjectId?.name : paper.subject) || paper.subject || 'Subject';
  const grade = paper.grade || 'Grade';
  const examType = paper.examType || 'Term Test';
  const examYear = getExamYear(paper.date);

  const dateFormatted = formatDocDate(paper.date);

  // Time & Duration formatted (e.g. "10:00 AM – 12:00 PM (2 hours)")
  let timeStr = '';
  if (paper.startTime) {
    timeStr = formatTimeDisplay(paper.startTime);
    if (paper.endTime) {
      timeStr += ` – ${formatTimeDisplay(paper.endTime)}`;
    }
  } else if (paper.timeRange) {
    timeStr = paper.timeRange;
  }
  const durStr = formatDuration(paper.durationMinutes || paper.duration || 60);
  const timeCombined = timeStr ? (durStr !== '—' ? `${timeStr} (${durStr})` : timeStr) : durStr;

  const teacherName = paper.teacherName ||
    (typeof paper.subjectId === 'object' && paper.subjectId?.conductedBy?.name) ||
    '—';

  // Compute total marks strictly from questions or paper.totalMarks
  const computedTotal = (paper.questions || []).reduce(
    (sum, q) => sum + (parseFloat(q.marks) || 0),
    0
  ) || paper.totalMarks || 0;

  // Build Questions HTML
  const questionsList = Array.isArray(paper.questions) ? paper.questions : [];
  const questionsHTML = questionsList.map((q, idx) => {
    const qNum = q.number || idx + 1;
    const qMarks = q.marks != null ? q.marks : 20;
    const qText = escapeHtml(q.questionText || '');
    const qType = (q.type || 'Short Answer').trim();

    let answerAreaHTML = '';

    // Multiple Choice
    if (qType === 'MCQ') {
      const rawOptions = Array.isArray(q.options)
        ? q.options
        : typeof q.options === 'string'
        ? q.options.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
        : [];

      if (rawOptions.length > 0) {
        answerAreaHTML = `
          <div class="options-grid">
            ${rawOptions.map((opt, optIdx) => `
              <div class="option-item">
                <span class="opt-num">${optIdx + 1}.</span>
                <span class="opt-text">${escapeHtml(opt)}</span>
              </div>
            `).join('')}
          </div>
        `;
      }
    }
    // True/False
    else if (qType === 'True/False') {
      answerAreaHTML = `
        <div class="options-grid options-tf">
          <div class="option-item"><span class="opt-num">1.</span> True</div>
          <div class="option-item"><span class="opt-num">2.</span> False</div>
        </div>
      `;
    }
    // Written / Short Answer / Essay / Fill in the Blank
    else {
      const linesCount = qType === 'Essay' ? 8 : 4;
      const lines = Array(linesCount).fill('<div class="ruled-line"></div>').join('');
      answerAreaHTML = `
        <div class="ruled-lines-area">
          ${lines}
        </div>
      `;
    }

    return `
      <div class="question-block">
        <div class="question-header">
          <span class="q-num">Q${qNum}.</span>
          <span class="q-text">${qText}</span>
          <span class="q-marks">[${qMarks} mark${qMarks !== 1 ? 's' : ''}]</span>
        </div>
        ${answerAreaHTML}
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)} – ${escapeHtml(grade)} | Question Paper</title>
  <style>
    /* ── A4 Page Setup & Print Styles ────────────────────────── */
    @page {
      size: A4 portrait;
      margin: 16mm;
      @bottom-center {
        content: "Edvora | " "${escapeHtml(examType)}" " | Page " counter(page) " of " counter(pages);
        font-family: Georgia, 'Times New Roman', Times, serif;
        font-size: 9pt;
        color: #666666;
      }
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      margin: 0;
      padding: 0;
      background: #eceff1;
      color: #000000;
      font-family: Georgia, 'Times New Roman', Times, serif;
      font-size: 11.5pt;
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
    }

    /* ── Preview Mode On-Screen Toolbar ─────────────────────── */
    .preview-toolbar {
      position: sticky;
      top: 0;
      left: 0;
      right: 0;
      background: #0f172a;
      color: #ffffff;
      padding: 10px 20px;
      z-index: 10000;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }

    .toolbar-inner {
      max-width: 210mm;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .toolbar-title {
      font-size: 13.5px;
      font-weight: 600;
      color: #f1f5f9;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .btn-print {
      background: #0284c7;
      color: #ffffff;
      border: none;
      padding: 7px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.15s ease;
    }

    .btn-print:hover {
      background: #0369a1;
    }

    .btn-close {
      background: transparent;
      color: #94a3b8;
      border: 1px solid #334155;
      padding: 7px 14px;
      border-radius: 6px;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn-close:hover {
      background: #1e293b;
      color: #ffffff;
    }

    /* ── A4 Sheet Container ─────────────────────────────────── */
    .sheet-wrapper {
      padding: 24px 0 60px 0;
    }

    .a4-sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 16mm;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.14);
      position: relative;
    }

    /* ── HEADER (Three-column row: Logo, EDUCO, empty spacer) ── */
    .exam-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .header-col-logo {
      width: 60px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: flex-start;
    }

    .header-logo-img {
      width: 52px;
      height: 52px;
      object-fit: contain;
      display: block;
      border-radius: 10px;
    }

    .header-col-center {
      flex: 1;
      text-align: center;
      padding: 0 10px;
    }

    .school-name {
      font-size: 24pt;
      font-weight: bold;
      letter-spacing: 1.5px;
      line-height: 1.15;
      margin: 0;
      color: #000000;
    }

    .header-sub-line {
      font-size: 10.5pt;
      color: #222222;
      margin-top: 3px;
      letter-spacing: 0.5px;
    }

    .header-col-spacer {
      width: 60px;
      flex-shrink: 0;
    }

    /* ── Double-Rule Look Below Header ─────────────────────── */
    .header-double-rule {
      margin-top: 8px;
      margin-bottom: 12px;
    }

    .rule-thick {
      border-top: 2.5px solid #000000;
      margin-bottom: 2px;
    }

    .rule-thin {
      border-top: 0.75px solid #000000;
    }

    /* ── TITLE (<Subject> – <Grade> & "Question paper") ─────── */
    .exam-title-block {
      text-align: center;
      margin: 8px 0 14px 0;
    }

    .title-subject-grade {
      font-size: 15pt;
      font-weight: bold;
      margin: 0 0 2px 0;
      line-height: 1.25;
    }

    .title-subtext {
      font-size: 10.5pt;
      color: #333333;
      margin: 0;
      letter-spacing: 0.3px;
    }

    /* ── INFO TABLE (2 rows x 3 label/value pairs) ─────────── */
    .info-table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0 14px 0;
      font-size: 10pt;
      border: 0.75px solid #000000;
    }

    .info-table td {
      border: 0.75px solid #000000;
      padding: 4px 8px;
      vertical-align: middle;
    }

    .info-lbl {
      font-weight: bold;
      white-space: nowrap;
      background-color: #f2f2f2 !important;
      width: 1%;
      color: #000000;
    }

    .info-val {
      color: #000000;
    }

    /* ── CANDIDATE DETAILS (Name, Index no., Class) ─────────── */
    .candidate-details-row {
      display: flex;
      align-items: flex-end;
      gap: 16px;
      margin: 12px 0 14px 0;
      font-size: 10.5pt;
    }

    .candidate-field {
      display: flex;
      align-items: flex-end;
      gap: 5px;
    }

    .field-name {
      flex: 2.5;
    }

    .field-index {
      flex: 1.2;
    }

    .field-class {
      flex: 1;
    }

    .candidate-lbl {
      font-weight: bold;
      white-space: nowrap;
    }

    .candidate-line {
      flex: 1;
      border-bottom: 1px solid #000000;
      height: 16px;
      display: block;
    }

    /* ── INSTRUCTIONS BOX ───────────────────────────────────── */
    .instructions-box {
      border: 0.75px solid #000000;
      padding: 8px 12px;
      margin: 12px 0 16px 0;
      font-size: 10pt;
    }

    .instructions-heading {
      font-weight: bold;
      font-size: 10.5pt;
      margin-bottom: 3px;
    }

    .instructions-list {
      margin: 0;
      padding-left: 20px;
      line-height: 1.4;
    }

    .instructions-list li {
      margin-bottom: 2px;
    }

    /* ── QUESTIONS SECTION BAR ──────────────────────────────── */
    .questions-section-bar {
      border-top: 1px solid #000000;
      border-bottom: 1px solid #000000;
      padding: 4px 0;
      margin: 14px 0 18px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11pt;
    }

    .qs-left,
    .qs-right {
      font-weight: bold;
    }

    /* ── QUESTION ROWS & INDENTED OPTIONS / LINES ───────────── */
    .question-block {
      margin-bottom: 20px;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .question-header {
      display: flex;
      align-items: flex-start;
      gap: 6px;
    }

    .q-num {
      font-weight: bold;
      min-width: 34px;
      flex-shrink: 0;
    }

    .q-text {
      flex: 1;
      line-height: 1.45;
    }

    .q-marks {
      font-weight: bold;
      white-space: nowrap;
      margin-left: 10px;
      font-size: 10pt;
      flex-shrink: 0;
      color: #000000;
    }

    .options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 24px;
      row-gap: 6px;
      margin-top: 6px;
      margin-left: 34px;
    }

    .option-item {
      font-size: 11pt;
      line-height: 1.4;
    }

    .opt-num {
      font-weight: bold;
      margin-right: 4px;
    }

    @media (max-width: 600px) {
      .options-grid {
        grid-template-columns: 1fr;
      }
    }

    .ruled-lines-area {
      margin-top: 8px;
      margin-left: 34px;
    }

    .ruled-line {
      border-bottom: 1px solid #999999;
      height: 26px;
      box-sizing: border-box;
    }

    /* ── END OF PAPER ───────────────────────────────────────── */
    .end-of-paper-block {
      margin-top: 28px;
      margin-bottom: 16px;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .end-rule {
      border-top: 1px solid #000000;
      width: 100%;
      margin: 0 auto 8px auto;
    }

    .end-text {
      font-size: 10pt;
      font-weight: bold;
      letter-spacing: 3px;
      text-transform: uppercase;
    }

    /* ── FOOTER ON EVERY PRINTED PAGE ──────────────────────── */
    .print-page-footer {
      display: none;
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
      }

      .preview-toolbar {
        display: none !important;
      }

      .sheet-wrapper {
        padding: 0 !important;
      }

      .a4-sheet {
        width: 100% !important;
        min-height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }

      .print-page-footer {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        display: block;
        text-align: center;
        font-size: 9pt;
        color: #666666;
        font-family: Georgia, 'Times New Roman', Times, serif;
      }
    }
  </style>
</head>
<body>

  <!-- Preview Mode Toolbar (Hidden when printed) -->
  <div class="preview-toolbar no-print">
    <div class="toolbar-inner">
      <div class="toolbar-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10 9 9 9 8 9"></polyline>
        </svg>
        <span>Printable Exam Question Paper (A4 Portrait)</span>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="btn-print" onclick="window.print()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;">
            <polyline points="6 9 6 2 18 2 18 9"></polyline>
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
            <rect x="6" y="14" width="12" height="8"></rect>
          </svg>
          <span>Print / Save as PDF</span>
        </button>
        <button type="button" class="btn-close" onclick="window.close()">Close</button>
      </div>
    </div>
  </div>

  <div class="sheet-wrapper">
    <div class="a4-sheet">

      <!-- 1. HEADER (Three-column row: Logo, EDUCO, empty spacer) -->
      <div class="exam-header-row">
        <div class="header-col-logo">
          ${logo ? `<img src="${logo}" alt="Logo" class="header-logo-img" />` : ''}
        </div>
        <div class="header-col-center">
          <h1 class="school-name">${escapeHtml(schoolName)}</h1>
          <div class="header-sub-line">${escapeHtml(examType)} · ${escapeHtml(examYear)}</div>
        </div>
        <div class="header-col-spacer"></div>
      </div>

      <!-- Double-rule look below header -->
      <div class="header-double-rule">
        <div class="rule-thick"></div>
        <div class="rule-thin"></div>
      </div>

      <!-- 2. TITLE (<Subject> – <Grade> & "Question paper") -->
      <div class="exam-title-block">
        <div class="title-subject-grade">${escapeHtml(subject)} – ${escapeHtml(grade)}</div>
        <div class="title-subtext">Question paper</div>
      </div>

      <!-- 3. INFO TABLE (2 rows x 3 label/value pairs, no pass mark) -->
      <table class="info-table">
        <tr>
          <td class="info-lbl">Subject</td>
          <td class="info-val">${escapeHtml(subject)}</td>
          <td class="info-lbl">Grade</td>
          <td class="info-val">${escapeHtml(grade)}</td>
          <td class="info-lbl">Date</td>
          <td class="info-val">${escapeHtml(dateFormatted)}</td>
        </tr>
        <tr>
          <td class="info-lbl">Time</td>
          <td class="info-val">${escapeHtml(timeCombined)}</td>
          <td class="info-lbl">Teacher</td>
          <td class="info-val">${escapeHtml(teacherName)}</td>
          <td class="info-lbl">Total marks</td>
          <td class="info-val"><strong>${computedTotal}</strong></td>
        </tr>
      </table>

      <!-- 4. CANDIDATE DETAILS (Name, Index no., Class) -->
      <div class="candidate-details-row">
        <div class="candidate-field field-name">
          <span class="candidate-lbl">Name:</span>
          <span class="candidate-line"></span>
        </div>
        <div class="candidate-field field-index">
          <span class="candidate-lbl">Index no.:</span>
          <span class="candidate-line"></span>
        </div>
        <div class="candidate-field field-class">
          <span class="candidate-lbl">Class:</span>
          <span class="candidate-line"></span>
        </div>
      </div>

      <!-- 5. INSTRUCTIONS BOX -->
      <div class="instructions-box">
        <div class="instructions-heading">Instructions</div>
        <ul class="instructions-list">
          <li>Answer all questions.</li>
          <li>For multiple-choice questions, underline the correct answer.</li>
          <li>Write written answers on the lines provided.</li>
        </ul>
      </div>

      <!-- 6. QUESTIONS SECTION BAR -->
      <div class="questions-section-bar">
        <span class="qs-left">Questions</span>
        <span class="qs-right">Total: ${computedTotal} marks</span>
      </div>

      <!-- 7. QUESTIONS -->
      ${questionsHTML}

      <!-- 8. END OF PAPER -->
      <div class="end-of-paper-block">
        <div class="end-rule"></div>
        <div class="end-text">END OF PAPER</div>
      </div>

    </div>
  </div>

  <!-- Fallback printed footer for browsers that do not support CSS @page @bottom-center -->
  <div class="print-page-footer">
    Edvora | ${escapeHtml(examType)} | Page 1 of 1
  </div>

</body>
</html>`;
};

/**
 * Opens the printable exam question paper in a new browser tab/window ready to preview or print.
 *
 * @param {Object} paper - The exam paper object
 * @param {Object} [options] - Brand settings (instituteName, logoUrl)
 */
export const openPrintableExamPaper = (paper = {}, options = {}) => {
  try {
    const html = buildPrintableExamPaperHTML(paper, options);
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      return true;
    }
  } catch (err) {
    console.error('Failed to open printable exam paper:', err);
  }
  return false;
};

