import { useState, useCallback } from 'react';
import { FileSummaryObject, GenerationStep } from '@/types/proposal';

interface GenerationMetadata {
  filesProcessed: number;
  fileDetails: Array<{
    filename: string;
    type: string;
    size: number;
    parsingMethod?: string;
    hasVisuals?: boolean;
  }>;
  usedVision: boolean;
  hasVisuals: boolean;
  contextItemsRetrieved: number;
  enriched?: boolean;
  processingTime: {
    parsing: number;
    summarization: number;
    ragRetrieval: number;
    criticalAnalysis?: number;
    draftGeneration: number;
    total: number;
  };
}

interface UseProposalGeneratorReturn {
  isGenerating: boolean;
  currentStep: GenerationStep | null;
  progress: number;
  error: string | null;
  summary: FileSummaryObject | null;
  proposalHtml: string | null;
  metadata: GenerationMetadata | null;
  generateProposal: (files: File[], userPrompt: string) => Promise<void>;
  reset: () => void;
}

/**
 * Hook for managing proposal generation process
 * Handles API calls, progress tracking, error handling
 */
export function useProposalGenerator(): UseProposalGeneratorReturn {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState<GenerationStep | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<FileSummaryObject | null>(null);
  const [proposalHtml, setProposalHtml] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<GenerationMetadata | null>(null);

  const generateProposal = useCallback(async (files: File[], userPrompt: string) => {
    setIsGenerating(true);
    setError(null);
    setProgress(0);

    try {
      // Prepare form data
      const formData = new FormData();
      files.forEach(file => formData.append('files', file));
      formData.append('userPrompt', userPrompt);

      // Step 1: Upload & Parse
      setCurrentStep('uploading');
      setProgress(10);

      // Step 2: Summarizing
      setCurrentStep('summarizing');
      setProgress(25);

      // Step 3: Retrieving context
      setCurrentStep('retrieving');
      setProgress(45);

      // Step 4: Critical analysis
      setCurrentStep('analyzing');
      setProgress(65);

      // Step 5: Generating draft
      setCurrentStep('generating');
      setProgress(80);

      // Call main API endpoint
      const response = await fetch('/api/proposal/generate', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate proposal');
      }

      const data = await response.json();

      // Update state with results
      setSummary(data.summary);
      setProposalHtml(data.proposalHtml);
      setMetadata(data.metadata);

      // Complete
      setCurrentStep('complete');
      setProgress(100);

    } catch (err) {
      console.error('[useProposalGenerator] Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate proposal');
      setCurrentStep(null);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const reset = useCallback(() => {
    setIsGenerating(false);
    setCurrentStep(null);
    setProgress(0);
    setError(null);
    setSummary(null);
    setProposalHtml(null);
    setMetadata(null);
  }, []);

  return {
    isGenerating,
    currentStep,
    progress,
    error,
    summary,
    proposalHtml,
    metadata,
    generateProposal,
    reset
  };
}
