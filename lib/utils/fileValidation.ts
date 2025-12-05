const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp'
];

const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt', 'png', 'jpg', 'jpeg', 'gif', 'webp'];

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate a single file
 * @param file - File to validate
 * @returns Validation result with error message if invalid
 */
export function validateFile(file: File): ValidationResult {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds 10MB limit (${(file.size / 1024 / 1024).toFixed(1)}MB)`
    };
  }

  // Check file type
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      valid: false,
      error: `File type ".${extension}" not supported. Allowed types: PDF, DOCX, TXT, PNG, JPG`
    };
  }

  // Optional: Check MIME type (browser-provided, can be spoofed)
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    console.warn(`File ${file.name} has unexpected MIME type: ${file.type}`);
  }

  return { valid: true };
}

/**
 * Validate multiple files
 * @param files - Array of files to validate
 * @returns Validation result for the entire batch
 */
export function validateFiles(files: File[]): ValidationResult {
  if (files.length === 0) {
    return { valid: false, error: 'Please upload at least one file' };
  }

  if (files.length > 5) {
    return { valid: false, error: 'Maximum 5 files allowed' };
  }

  // Validate each file
  for (const file of files) {
    const result = validateFile(file);
    if (!result.valid) {
      return result;
    }
  }

  // Check total size
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const maxTotalSize = 50 * 1024 * 1024; // 50MB total
  if (totalSize > maxTotalSize) {
    return {
      valid: false,
      error: `Total file size exceeds 50MB limit (${(totalSize / 1024 / 1024).toFixed(1)}MB)`
    };
  }

  return { valid: true };
}

/**
 * Get human-readable file size
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g., "1.5 MB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Check if file is an image
 * @param file - File to check
 * @returns True if file is an image
 */
export function isImageFile(file: File): boolean {
  const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
  const extension = file.name.split('.').pop()?.toLowerCase();
  return extension ? imageExtensions.includes(extension) : false;
}
