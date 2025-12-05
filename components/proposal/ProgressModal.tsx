'use client';

import { ProgressState, ProgressStep } from '@/types/progressEvents';
import { useState } from 'react';

interface ProgressModalProps {
  progressState: ProgressState;
  isOpen: boolean;
  onClose?: () => void;
}

const STEP_INFO: Record<ProgressStep, { label: string; icon: string }> = {
  uploading: { label: 'Uploading Files', icon: '📤' },
  parsing: { label: 'Parsing Documents', icon: '📄' },
  summarizing: { label: 'Analyzing Content', icon: '🔍' },
  retrieving: { label: 'Researching Best Practices', icon: '📚' },
  analyzing: { label: 'Critical Review', icon: '🧠' },
  generating: { label: 'Generating Proposal', icon: '✍️' },
  complete: { label: 'Complete', icon: '✅' }
};

export function ProgressModal({ progressState, isOpen, onClose }: ProgressModalProps) {
  const [showLogs, setShowLogs] = useState(false);

  if (!isOpen) return null;

  const steps: ProgressStep[] = ['parsing', 'summarizing', 'retrieving', 'analyzing', 'generating', 'complete'];

  // Calculate estimated time remaining
  const completedSteps = steps.filter(step => progressState.steps[step]?.status === 'complete');
  const totalSteps = steps.length;
  const overallProgress = (completedSteps.length / totalSteps) * 100;

  // Format duration
  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  // Format timestamp
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour12: false });
  };

  // Get log level color
  const getLogColor = (level: string) => {
    switch (level) {
      case 'success': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {progressState.isComplete ? '✨ Proposal Generated!' : '⚙️ Generating Your Proposal'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {progressState.isComplete
                ? `Completed in ${formatDuration(progressState.totalDuration)}`
                : 'Please wait while we create your proposal...'}
            </p>
          </div>
          {progressState.isComplete && onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Overall Progress Bar */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-gray-700">Overall Progress</span>
            <span className="text-gray-500">{Math.round(overallProgress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-600 h-full transition-all duration-500 ease-out"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {/* Error Message */}
        {progressState.error && (
          <div className="mx-6 mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <h4 className="text-sm font-medium text-red-900">Generation Failed</h4>
              <p className="text-sm text-red-700 mt-1">{progressState.error}</p>
            </div>
          </div>
        )}

        {/* Step List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {steps.map((step, index) => {
            const stepData = progressState.steps[step];
            const status = stepData?.status || 'pending';
            const isActive = status === 'active';
            const isComplete = status === 'complete';
            const isError = status === 'error';
            const isPending = status === 'pending';

            return (
              <div
                key={step}
                className={`
                  border rounded-lg p-4 transition-all duration-300
                  ${isActive ? 'border-blue-500 bg-blue-50 shadow-sm' : ''}
                  ${isComplete ? 'border-green-500 bg-green-50' : ''}
                  ${isError ? 'border-red-500 bg-red-50' : ''}
                  ${isPending ? 'border-gray-200 bg-gray-50' : ''}
                `}
              >
                <div className="flex items-start space-x-3">
                  {/* Icon */}
                  <div className={`
                    flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                    ${isComplete ? 'bg-green-500 text-white' : ''}
                    ${isActive ? 'bg-blue-500 text-white animate-pulse' : ''}
                    ${isError ? 'bg-red-500 text-white' : ''}
                    ${isPending ? 'bg-gray-300 text-gray-500' : ''}
                  `}>
                    {isComplete ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : isError ? '✕' : STEP_INFO[step].icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className={`text-sm font-medium ${isActive ? 'text-blue-900' : isComplete ? 'text-green-900' : 'text-gray-700'}`}>
                        {STEP_INFO[step].label}
                      </h3>
                      {stepData?.duration && (
                        <span className="text-xs text-gray-500">
                          {formatDuration(stepData.duration)}
                        </span>
                      )}
                    </div>

                    {/* Message */}
                    {stepData?.message && (
                      <p className="text-sm text-gray-600 mt-1">
                        {stepData.message}
                      </p>
                    )}

                    {/* Progress Bar for Active Step */}
                    {isActive && stepData && (
                      <div className="mt-2">
                        <div className="w-full bg-blue-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-full transition-all duration-300"
                            style={{ width: `${stepData.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Logs Section */}
        <div className="border-t border-gray-200">
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="w-full px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-medium text-gray-700">
              {showLogs ? '▼' : '▶'} Detailed Logs ({progressState.logs.length})
            </span>
          </button>

          {showLogs && (
            <div className="px-6 pb-4 max-h-64 overflow-y-auto">
              <div className="bg-gray-900 rounded-lg p-4 text-xs font-mono">
                {progressState.logs.length === 0 ? (
                  <p className="text-gray-400">No logs yet...</p>
                ) : (
                  <div className="space-y-1">
                    {progressState.logs.map((log, index) => (
                      <div key={index} className="flex items-start space-x-2">
                        <span className="text-gray-500">{formatTime(log.timestamp)}</span>
                        <span className={`uppercase ${getLogColor(log.level)}`}>
                          {log.level.padEnd(7)}
                        </span>
                        <span className="text-gray-300 flex-1">{log.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {progressState.isComplete && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Your proposal has been generated successfully!
              </p>
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  View Proposal
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
