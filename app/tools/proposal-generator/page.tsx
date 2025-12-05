'use client';

import { useState } from 'react';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useServerSentEvents } from '@/hooks/useServerSentEvents';
import { FileUploadSection } from '@/components/proposal/FileUploadSection';
import { FileList } from '@/components/proposal/FileList';
import { PromptSection } from '@/components/proposal/PromptSection';
import { ProgressModal } from '@/components/proposal/ProgressModal';
import { PreviewSection } from '@/components/proposal/PreviewSection';
import { ExportButtons } from '@/components/proposal/ExportButtons';
import { KnowledgeBaseManager } from '@/components/proposal/KnowledgeBaseManager';

export default function ProposalGeneratorPage() {
  const [showKnowledgeBase, setShowKnowledgeBase] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [proposalResult, setProposalResult] = useState<any>(null);

  // File upload management
  const {
    files,
    validationError,
    addFiles,
    removeFile,
    clearFiles
  } = useFileUpload();

  // SSE-based proposal generation with real-time progress
  const {
    progressState,
    isConnected,
    connect,
    reset: resetSSE
  } = useServerSentEvents({
    onComplete: (data) => {
      setProposalResult(data);
      // Keep modal open to show completion
    },
    onError: (error) => {
      console.error('Generation error:', error);
      // Modal will show error state
    }
  });

  const handleGenerate = async (prompt: string) => {
    if (files.length === 0) {
      alert('Please upload at least one file');
      return;
    }

    // Show progress modal
    setShowProgress(true);
    setProposalResult(null);

    // Start SSE connection
    await connect(files, prompt);
  };

  const handleCloseProgress = () => {
    setShowProgress(false);
  };

  const handleReset = () => {
    resetSSE();
    clearFiles();
    setProposalResult(null);
    setShowProgress(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Progress Modal */}
      <ProgressModal
        progressState={progressState}
        isOpen={showProgress}
        onClose={progressState.isComplete ? handleCloseProgress : undefined}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Proposal Generator</h1>
              <p className="text-gray-600 mt-2">
                AI-powered tool to create professional project proposals from your documents
              </p>
            </div>

            <button
              onClick={() => setShowKnowledgeBase(!showKnowledgeBase)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              {showKnowledgeBase ? 'Hide' : 'Show'} Knowledge Base
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Knowledge Base Manager (Collapsible) */}
        {showKnowledgeBase && (
          <div className="mb-8">
            <KnowledgeBaseManager />
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Input */}
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Step 1: Upload Documents
                </h2>

                <FileUploadSection
                  onFilesAdded={addFiles}
                  disabled={isConnected}
                />

                {validationError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-700">{validationError}</p>
                  </div>
                )}

                {files.length > 0 && (
                  <div className="mt-4">
                    <FileList
                      files={files}
                      onRemove={removeFile}
                      disabled={isConnected}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Step 2: Describe Your Proposal
              </h2>

              <PromptSection
                onGenerate={handleGenerate}
                disabled={isConnected || files.length === 0}
              />
            </div>

            {/* Reset Button */}
            {proposalResult && !isConnected && (
              <button
                onClick={handleReset}
                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              >
                Start New Proposal
              </button>
            )}
          </div>

          {/* Right Column - Preview & Export */}
          <div className="space-y-6">
            {proposalResult ? (
              <>
                {/* Export Buttons */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Step 3: Review & Export
                    </h2>
                    <ExportButtons
                      html={proposalResult.proposalHtml}
                      clientName={proposalResult.summary?.clientName}
                    />
                  </div>

                  {/* Summary Info */}
                  {proposalResult.summary && (
                    <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-xs font-medium text-gray-600">Client Name</p>
                        <p className="text-sm text-gray-900">{proposalResult.summary.clientName}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-600">Scope</p>
                        <p className="text-sm text-gray-900">{proposalResult.summary.scope}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-600">Budget</p>
                        <p className="text-sm text-gray-900">{proposalResult.summary.budgetConstraints}</p>
                      </div>
                      {proposalResult.summary.keyDeliverables.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-gray-600">Key Deliverables</p>
                          <ul className="text-sm text-gray-900 list-disc list-inside">
                            {proposalResult.summary.keyDeliverables.slice(0, 3).map((d: string, i: number) => (
                              <li key={i}>{d}</li>
                            ))}
                            {proposalResult.summary.keyDeliverables.length > 3 && (
                              <li className="text-gray-500">
                                +{proposalResult.summary.keyDeliverables.length - 3} more
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Preview */}
                <PreviewSection html={proposalResult.proposalHtml} metadata={proposalResult.metadata} />
              </>
            ) : (
              <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
                <svg
                  className="mx-auto h-16 w-16 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  No Proposal Yet
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Upload documents and generate a proposal to see the preview here
                </p>
              </div>
            )}
          </div>
        </div>

        {/* How It Works Section */}
        <div className="mt-12 bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
                1
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Upload</h4>
              <p className="text-sm text-gray-600">
                Upload RFPs, SOWs, client briefs, or reference materials
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
                2
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Analyze</h4>
              <p className="text-sm text-gray-600">
                AI extracts key information, including charts and visual content
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
                3
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Generate</h4>
              <p className="text-sm text-gray-600">
                Creates professional proposal with best practices from knowledge base
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
                4
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Export</h4>
              <p className="text-sm text-gray-600">
                Download as HTML or DOCX for further editing
              </p>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start space-x-3">
              <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="font-medium text-gray-900">AI Vision Analysis</h4>
                <p className="text-sm text-gray-600">Automatically extracts data from charts, diagrams, and images</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="font-medium text-gray-900">Knowledge Base Integration</h4>
                <p className="text-sm text-gray-600">Leverages your best practices and templates</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="font-medium text-gray-900">Multi-Format Support</h4>
                <p className="text-sm text-gray-600">Handles PDF, DOCX, TXT, and image files</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h4 className="font-medium text-gray-900">Professional Templates</h4>
                <p className="text-sm text-gray-600">Generates polished, branded proposals</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
