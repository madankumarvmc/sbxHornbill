'use client';

interface PreviewSectionProps {
  html: string;
  metadata?: {
    filesProcessed: number;
    usedVision: boolean;
    hasVisuals: boolean;
    contextItemsRetrieved: number;
    processingTime?: {
      total: number;
    };
  } | null;
}

export function PreviewSection({ html, metadata }: PreviewSectionProps) {
  return (
    <div className="space-y-4">
      {/* Metadata Banner */}
      {metadata && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Files Processed</p>
              <p className="font-semibold text-gray-900">{metadata.filesProcessed}</p>
            </div>
            <div>
              <p className="text-gray-600">AI Vision Used</p>
              <p className="font-semibold text-gray-900">{metadata.usedVision ? 'Yes' : 'No'}</p>
            </div>
            <div>
              <p className="text-gray-600">Visual Content</p>
              <p className="font-semibold text-gray-900">{metadata.hasVisuals ? 'Detected' : 'None'}</p>
            </div>
            <div>
              <p className="text-gray-600">Processing Time</p>
              <p className="font-semibold text-gray-900">
                {metadata.processingTime ? `${(metadata.processingTime.total / 1000).toFixed(1)}s` : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Preview Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Preview</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          <span>Live Preview</span>
        </div>
      </div>

      {/* HTML Preview in iframe */}
      <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
        <iframe
          srcDoc={html}
          title="Proposal Preview"
          className="w-full h-[800px]"
          sandbox="allow-same-origin"
        />
      </div>

      {/* Tips */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          <strong>Tip:</strong> Review the proposal carefully. You can download it as HTML or DOCX for further editing in Microsoft Word or Google Docs.
        </p>
      </div>
    </div>
  );
}
