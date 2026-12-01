import React from 'react';
import { useStudent } from '../../context/StudentContext';
import { useSettings } from '../../context/SettingsContext';
import ResultsTable from '../../components/student/ResultsTable';
import { downloadTranscriptPdf } from '../../utils/transcriptGenerator';

export default function ResultsPage() {
  const { results, studentUser } = useStudent();
  const { instituteName, logoUrl } = useSettings();

  const handleDownloadPdf = () => {
    downloadTranscriptPdf({
      results: results || [],
      studentUser,
      instituteName,
      logoUrl,
    });
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-brand-border/60">
        <div>
          <h1 className="text-2xl font-bold text-brand-text tracking-tight flex items-center gap-2.5">
            <span>Academic Results & Transcripts</span>
            {results && results.length > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-brand-navy text-white">
                {results.length} {results.length === 1 ? 'Record' : 'Records'}
              </span>
            )}
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Review your grades, quiz scores, and academic progress across all enrolled subjects.
          </p>
        </div>

        {results && results.length > 0 && (
          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-lg bg-brand-navy hover:bg-brand-navyHover text-white transition-all shadow-sm"
              title="Download Official Academic Transcript & Results PDF"
            >
              <svg className="w-4 h-4 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Download Results (PDF)</span>
            </button>
          </div>
        )}
      </div>

      <ResultsTable results={results} onDownloadPdf={handleDownloadPdf} />
    </div>
  );
}
