import * as XLSX from 'xlsx';
import { getInstituteBranding } from './instituteBranding';

/**
 * Universal High-Quality Excel (.xlsx) Report Generator
 * Generates structured, professional spreadsheets with institution metadata,
 * summary metrics, applied filters, and formatted data tables with auto-fitted column widths.
 */
export const generateExcelReport = ({
  title = 'LMS Report',
  subtitle = '',
  filename = 'report',
  headers = [],
  rows = [],
  filterInfo = [],
  summaryCards = [],
  generatedBy = 'Administrator',
  instituteName: customInstName
}) => {
  try {
    const branding = getInstituteBranding();
    const instName = (customInstName || branding.name || 'EDVORA INSTITUTE').toUpperCase();

    const wsData = [];

    // 1. Institution Masthead Header
    wsData.push([instName]);
    wsData.push([title]);
    if (subtitle) {
      wsData.push([subtitle]);
    }
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    const formattedTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    wsData.push([`Generated: ${formattedDate} at ${formattedTime}`, `Issuer: ${generatedBy}`, 'Official Institutional Record']);
    wsData.push([]); // blank row separator

    // 2. Summary KPI Metrics (if provided)
    if (summaryCards && summaryCards.length > 0) {
      wsData.push(['--- SUMMARY METRICS ---']);
      summaryCards.forEach((c) => {
        wsData.push([String(c.label || '').toUpperCase(), c.value !== undefined && c.value !== null ? String(c.value) : '-']);
      });
      wsData.push([]); // blank row separator
    }

    // 3. Applied Filters (if provided)
    if (filterInfo && filterInfo.length > 0) {
      const filterStrings = filterInfo.map((f) =>
        typeof f === 'string' ? f : `${f.label}: ${f.value}`
      );
      wsData.push(['Applied Filters', filterStrings.join('  •  ')]);
      wsData.push([]); // blank row separator
    }

    // 4. Data Table Headers
    if (headers && headers.length > 0) {
      wsData.push(headers);
    }

    // 5. Data Rows
    rows.forEach((row) => {
      wsData.push(
        row.map((cell) => {
          if (cell === null || cell === undefined) return '-';
          return cell;
        })
      );
    });

    // 6. Create Sheet
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // 7. Auto-calculate column widths based on maximum content length
    const colWidths = [];
    wsData.forEach((row) => {
      row.forEach((cell, colIndex) => {
        const textLen = cell ? String(cell).length : 0;
        // Keep header rows and multiline cells within sane boundaries
        const effectiveLen = Math.min(textLen, 60);
        colWidths[colIndex] = Math.max(colWidths[colIndex] || 12, effectiveLen + 3);
      });
    });
    ws['!cols'] = colWidths.map((w) => ({ wch: Math.min(w, 55) }));

    // 8. Create Workbook & Append Sheet
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Report');

    // 9. Download File (.xlsx)
    const baseName = filename.replace(/\.pdf$/i, '').replace(/\.xlsx$/i, '');
    const safeFilename = `${baseName}.xlsx`;
    XLSX.writeFile(wb, safeFilename);

    return true;
  } catch (error) {
    console.error('Error generating Excel report:', error);
    throw error;
  }
};

export default generateExcelReport;
