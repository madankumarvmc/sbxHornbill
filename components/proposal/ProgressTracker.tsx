'use client';

import { GenerationStep } from '@/types/proposal';

interface ProgressTrackerProps {
  currentStep: GenerationStep | null;
  progress: number;
  error: string | null;
}

const steps: { key: GenerationStep; label: string; description: string }[] = [
  { key: 'uploading', label: 'Uploading', description: 'Processing your files...' },
  { key: 'summarizing', label: 'Analyzing', description: 'Extracting key information...' },
  { key: 'retrieving', label: 'Researching', description: 'Finding relevant best practices...' },
  { key: 'analyzing', label: 'Reviewing', description: 'Performing critical analysis...' },
  { key: 'generating', label: 'Drafting', description: 'Generating enhanced proposal...' },
  { key: 'complete', label: 'Complete', description: 'Your proposal is ready!' }
];

export function ProgressTracker({ currentStep, progress, error }: ProgressTrackerProps) {
  if (!currentStep && !error) {
    return null;
  }

  const currentStepIndex = steps.findIndex(s => s.key === currentStep);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
      {/* Error State */}
      {error && (
        <div className="flex items-start space-x-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div className="flex-1">
            <h4 className="text-sm font-medium text-red-900">Generation Failed</h4>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {!error && (
        <>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-gray-700">
                {steps[currentStepIndex]?.label || 'Processing'}
              </span>
              <span className="text-gray-500">{progress}%</span>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="text-xs text-gray-500">
              {steps[currentStepIndex]?.description}
            </p>
          </div>

          {/* Step Indicators */}
          <div className="flex items-center justify-between pt-2">
            {steps.map((step, index) => {
              const isCompleted = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;
              const isPending = index > currentStepIndex;

              return (
                <div key={step.key} className="flex flex-col items-center flex-1">
                  <div
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium
                      transition-colors duration-300
                      ${isCompleted ? 'bg-green-500 text-white' : ''}
                      ${isCurrent ? 'bg-blue-600 text-white animate-pulse' : ''}
                      ${isPending ? 'bg-gray-200 text-gray-400' : ''}
                    `}
                  >
                    {isCompleted ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      index + 1
                    )}
                  </div>
                  <p className={`text-xs mt-2 text-center ${isCurrent ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
