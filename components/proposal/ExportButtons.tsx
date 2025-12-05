'use client';

import { useProposalExport } from '@/hooks/useProposalExport';

interface ExportButtonsProps {
  html: string;
  disabled?: boolean;
  clientName?: string;
}

export function ExportButtons({ html, disabled = false, clientName }: ExportButtonsProps) {
  const { exportAsHtml, exportAsDocx } = useProposalExport();

  const getFilename = (extension: string) => {
    const date = new Date().toISOString().split('T')[0];
    const name = clientName ? `${clientName}_proposal_${date}` : `proposal_${date}`;
    return `${name}.${extension}`;
  };

  const handleHtmlExport = () => {
    try {
      exportAsHtml(html, getFilename('html'));
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export as HTML. Please try again.');
    }
  };

  const handleDocxExport = () => {
    try {
      exportAsDocx(html, getFilename('docx'));
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export as DOCX. Please try again.');
    }
  };

  return (
    <div className="flex items-center space-x-3">
      <button
        onClick={handleHtmlExport}
        disabled={disabled}
        className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span>Download HTML</span>
      </button>

      <button
        onClick={handleDocxExport}
        disabled={disabled}
        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span>Download DOCX</span>
      </button>
    </div>
  );
}
