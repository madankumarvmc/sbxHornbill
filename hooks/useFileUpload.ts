import { useState, useCallback } from 'react';
import { ParsedFile } from '@/types/proposal';
import { validateFiles, ValidationResult } from '@/lib/utils/fileValidation';

interface UseFileUploadReturn {
  files: File[];
  parsedFiles: ParsedFile[];
  isValidating: boolean;
  validationError: string | null;
  addFiles: (newFiles: File[]) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  setParsedFiles: (files: ParsedFile[]) => void;
}

/**
 * Hook for managing file uploads
 * Handles file validation, addition, removal
 */
export function useFileUpload(): UseFileUploadReturn {
  const [files, setFiles] = useState<File[]>([]);
  const [parsedFiles, setParsedFiles] = useState<ParsedFile[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const addFiles = useCallback((newFiles: File[]) => {
    setIsValidating(true);
    setValidationError(null);

    try {
      // Combine with existing files
      const combined = [...files, ...newFiles];

      // Validate
      const validation: ValidationResult = validateFiles(combined);

      if (!validation.valid) {
        setValidationError(validation.error || 'Invalid files');
        setIsValidating(false);
        return;
      }

      // Update state
      setFiles(combined);
      setValidationError(null);
    } catch (error) {
      setValidationError(
        error instanceof Error ? error.message : 'Failed to add files'
      );
    } finally {
      setIsValidating(false);
    }
  }, [files]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setParsedFiles(prev => prev.filter((_, i) => i !== index));
    setValidationError(null);
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
    setParsedFiles([]);
    setValidationError(null);
  }, []);

  return {
    files,
    parsedFiles,
    isValidating,
    validationError,
    addFiles,
    removeFile,
    clearFiles,
    setParsedFiles
  };
}
