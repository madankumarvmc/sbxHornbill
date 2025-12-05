import { useCallback } from 'react';
import { saveAs } from 'file-saver';

// @ts-ignore - html-docx-js has no type definitions
import htmlDocx from 'html-docx-js/dist/html-docx';

interface UseProposalExportReturn {
  exportAsHtml: (html: string, filename?: string) => void;
  exportAsDocx: (html: string, filename?: string) => void;
}

/**
 * Hook for exporting proposals
 * Handles HTML and DOCX export
 */
export function useProposalExport(): UseProposalExportReturn {
  const exportAsHtml = useCallback((html: string, filename: string = 'proposal.html') => {
    try {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      saveAs(blob, filename);
    } catch (error) {
      console.error('[useProposalExport] HTML export error:', error);
      throw new Error('Failed to export as HTML');
    }
  }, []);

  const exportAsDocx = useCallback((html: string, filename: string = 'proposal.docx') => {
    try {
      // Convert HTML to DOCX
      const docx = htmlDocx.asBlob(html);
      saveAs(docx, filename);
    } catch (error) {
      console.error('[useProposalExport] DOCX export error:', error);
      throw new Error('Failed to export as DOCX');
    }
  }, []);

  return {
    exportAsHtml,
    exportAsDocx
  };
}
