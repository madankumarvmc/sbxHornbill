/**
 * Custom error class for proposal generation errors
 */
export class ProposalGenerationError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ProposalGenerationError';
  }
}

/**
 * Error codes for different failure scenarios
 */
export const ErrorCodes = {
  FILE_PARSING_FAILED: 'FILE_PARSING_FAILED',
  SUMMARIZATION_FAILED: 'SUMMARIZATION_FAILED',
  RAG_RETRIEVAL_FAILED: 'RAG_RETRIEVAL_FAILED',
  DRAFT_GENERATION_FAILED: 'DRAFT_GENERATION_FAILED',
  API_KEY_MISSING: 'API_KEY_MISSING',
  API_QUOTA_EXCEEDED: 'API_QUOTA_EXCEEDED',
  NETWORK_ERROR: 'NETWORK_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
} as const;

/**
 * Format error for user-friendly display
 * @param error - Error to format
 * @returns User-friendly error message
 */
export function formatErrorMessage(error: unknown): string {
  if (error instanceof ProposalGenerationError) {
    return error.message;
  }

  if (error instanceof Error) {
    // Check for common API errors
    if (error.message.includes('API key')) {
      return 'API key is not configured. Please check your environment variables.';
    }
    if (error.message.includes('quota') || error.message.includes('limit')) {
      return 'API quota exceeded. Please try again later or check your usage limits.';
    }
    if (error.message.includes('network') || error.message.includes('fetch')) {
      return 'Network error. Please check your internet connection and try again.';
    }
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
}

/**
 * Log error with context
 * @param error - Error to log
 * @param context - Additional context information
 */
export function logError(error: unknown, context?: Record<string, unknown>): void {
  console.error('[ProposalGenerator Error]', {
    error: error instanceof Error ? {
      name: error.name,
      message: error.message,
      stack: error.stack
    } : error,
    context,
    timestamp: new Date().toISOString()
  });
}

/**
 * Wrap async function with error handling
 * @param fn - Async function to wrap
 * @param errorCode - Error code to use if function fails
 * @returns Wrapped function with error handling
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  errorCode: string
): T {
  return (async (...args: Parameters<T>): Promise<ReturnType<T>> => {
    try {
      return await fn(...args);
    } catch (error) {
      logError(error, { function: fn.name, args });
      throw new ProposalGenerationError(
        formatErrorMessage(error),
        errorCode,
        error
      );
    }
  }) as T;
}
