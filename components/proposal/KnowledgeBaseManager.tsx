'use client';

import { useState } from 'react';
import { useKnowledgeBase } from '@/hooks/useKnowledgeBase';
import { FileUploadSection } from './FileUploadSection';

export function KnowledgeBaseManager() {
  const { documents, isLoading, error, addDocument, deleteDocument } = useKnowledgeBase();
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');

  const handleFilesAdded = (files: File[]) => {
    setSelectedFiles(files);
  };

  const handleAdd = async () => {
    if (selectedFiles.length === 0) return;

    try {
      await addDocument(selectedFiles, description);
      setSelectedFiles([]);
      setDescription('');
      setIsAddingMode(false);
    } catch (error) {
      console.error('Add error:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document from the knowledge base?')) {
      return;
    }

    try {
      await deleteDocument(id);
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Knowledge Base</h3>
          <p className="text-sm text-gray-600 mt-1">
            Manage documents used for proposal best practices and templates
          </p>
        </div>

        <button
          onClick={() => setIsAddingMode(!isAddingMode)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          {isAddingMode ? 'Cancel' : 'Add Document'}
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Add Mode */}
      {isAddingMode && (
        <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <FileUploadSection
            onFilesAdded={handleFilesAdded}
            disabled={isLoading}
          />

          {selectedFiles.length > 0 && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., 'Best practices for technical proposals'"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleAdd}
                disabled={isLoading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isLoading ? 'Adding...' : `Add ${selectedFiles.length} File(s)`}
              </button>
            </>
          )}
        </div>
      )}

      {/* Documents List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-700">
            Documents ({documents.length})
          </h4>
        </div>

        {isLoading && !isAddingMode && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-200 border-t-blue-600"></div>
            <p className="text-sm text-gray-500 mt-2">Loading documents...</p>
          </div>
        )}

        {!isLoading && documents.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm text-gray-600 mt-2">No documents in knowledge base</p>
            <p className="text-xs text-gray-500 mt-1">Add your first document to get started</p>
          </div>
        )}

        {documents.length > 0 && (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <h5 className="text-sm font-medium text-gray-900 truncate">
                    {doc.filename}
                  </h5>
                  {doc.description && (
                    <p className="text-xs text-gray-600 mt-1">{doc.description}</p>
                  )}
                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                    <span>{formatFileSize(doc.size)}</span>
                    <span>•</span>
                    <span>{doc.type.toUpperCase()}</span>
                    <span>•</span>
                    <span>Added {formatDate(doc.uploadDate)}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(doc.id)}
                  disabled={isLoading}
                  className="ml-4 p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                  title="Delete document"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
