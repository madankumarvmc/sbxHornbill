import { useState, useCallback, useEffect } from 'react';

interface KnowledgeBaseDocument {
  id: string;
  filename: string;
  uploadDate: string;
  size: number;
  type: string;
  description?: string;
}

interface UseKnowledgeBaseReturn {
  documents: KnowledgeBaseDocument[];
  isLoading: boolean;
  error: string | null;
  addDocument: (files: File[], description?: string) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  searchDocuments: (query: string) => Promise<any[]>;
  refreshDocuments: () => Promise<void>;
}

/**
 * Hook for managing knowledge base
 * Handles document listing, adding, deleting, searching
 */
export function useKnowledgeBase(): UseKnowledgeBaseReturn {
  const [documents, setDocuments] = useState<KnowledgeBaseDocument[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load documents on mount
  const refreshDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/knowledge-base/list');

      if (!response.ok) {
        throw new Error('Failed to load knowledge base documents');
      }

      const data = await response.json();
      setDocuments(data.documents || []);
    } catch (err) {
      console.error('[useKnowledgeBase] Load error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Auto-load on mount
  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  // Add document(s)
  const addDocument = useCallback(async (files: File[], description?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      files.forEach(file => formData.append('files', file));
      if (description) {
        formData.append('description', description);
      }

      const response = await fetch('/api/knowledge-base/add', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add document');
      }

      // Refresh list
      await refreshDocuments();
    } catch (err) {
      console.error('[useKnowledgeBase] Add error:', err);
      setError(err instanceof Error ? err.message : 'Failed to add document');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [refreshDocuments]);

  // Delete document
  const deleteDocument = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/knowledge-base/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete document');
      }

      // Refresh list
      await refreshDocuments();
    } catch (err) {
      console.error('[useKnowledgeBase] Delete error:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete document');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [refreshDocuments]);

  // Search documents
  const searchDocuments = useCallback(async (query: string): Promise<any[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/knowledge-base/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to search documents');
      }

      const data = await response.json();
      return data.results || [];
    } catch (err) {
      console.error('[useKnowledgeBase] Search error:', err);
      setError(err instanceof Error ? err.message : 'Failed to search documents');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    documents,
    isLoading,
    error,
    addDocument,
    deleteDocument,
    searchDocuments,
    refreshDocuments
  };
}
