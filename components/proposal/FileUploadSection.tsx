'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';

interface FileUploadSectionProps {
  onFilesAdded: (files: File[]) => void;
  disabled?: boolean;
}

export function FileUploadSection({ onFilesAdded, disabled = false }: FileUploadSectionProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFilesAdded(acceptedFiles);
    }
  }, [onFilesAdded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/gif': ['.gif'],
      'image/webp': ['.webp']
    },
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024 // 10MB per file
  });

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Upload Documents
      </label>

      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-colors duration-200
          ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />

        <div className="flex flex-col items-center space-y-3">
          {/* Upload Icon */}
          <svg
            className="w-12 h-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>

          {isDragActive ? (
            <p className="text-blue-600 font-medium">Drop files here...</p>
          ) : (
            <>
              <p className="text-gray-700 font-medium">
                Drag & drop files here, or click to select
              </p>
              <p className="text-sm text-gray-500">
                PDF, DOCX, TXT, or images (PNG, JPG, GIF, WEBP)
              </p>
              <p className="text-xs text-gray-400">
                Max 5 files, 10MB each
              </p>
            </>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-2">
        Tip: Upload RFPs, SOWs, client briefs, or reference materials. Images and PDFs with charts will be analyzed using AI vision.
      </p>
    </div>
  );
}
