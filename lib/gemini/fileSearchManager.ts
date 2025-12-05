/**
 * Gemini File Search Store Manager
 *
 * This module handles all interactions with Gemini's File Search API:
 * - Uploading documents to the File Search Store
 * - Searching the store with semantic queries
 * - Deleting documents from the store
 *
 * File Search provides semantic search capabilities over your knowledge base,
 * allowing the RAG system to retrieve relevant context for proposal generation.
 */

import {
  genAIClient,
  fileSearchStoreName,
  chunkingConfig,
  searchConfig,
  searchModel,
  isFileSearchReady
} from './client';

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface UploadResult {
  success: boolean;
  fileSearchStoreFileId?: string;  // Gemini's internal file ID
  fileName?: string;                // Gemini's resource name
  displayName: string;
  error?: string;
}

export interface SearchResult {
  content: string;
  relevanceScore?: number;
  metadata?: {
    fileName: string;
    chunkIndex?: number;
    [key: string]: any;
  };
}

export interface DeleteResult {
  success: boolean;
  error?: string;
}

// ============================================================================
// Upload Operations
// ============================================================================

/**
 * Upload document to File Search Store using Direct Upload method
 *
 * This uploads and indexes a document in a single operation.
 * The document will be chunked according to the chunking configuration
 * and made searchable via semantic search.
 *
 * @param fileContent - File content as Buffer or file path string
 * @param displayName - Display name for the document
 * @param metadata - Optional custom metadata for filtering
 * @returns Upload result with Gemini file reference
 *
 * @example
 * const result = await uploadToFileSearchStore(
 *   Buffer.from(content),
 *   'best-practices.pdf',
 *   { type: 'template', category: 'proposals' }
 * );
 */
export async function uploadToFileSearchStore(
  fileContent: Buffer | string,
  displayName: string,
  metadata?: Record<string, string | number>
): Promise<UploadResult> {

  if (!isFileSearchReady()) {
    return {
      success: false,
      displayName,
      error: 'File Search Store not configured. Run setup-store script.'
    };
  }

  try {
    console.log(`[File Search] Uploading document: ${displayName}`);

    // Configure upload with chunking strategy
    const config: any = {
      displayName,
      chunkingConfig: {
        whiteSpaceConfig: {
          maxTokensPerChunk: chunkingConfig.maxTokensPerChunk,
          maxOverlapTokens: chunkingConfig.maxOverlapTokens
        }
      }
    };

    // Add custom metadata if provided
    if (metadata) {
      config.customMetadata = convertToMetadataArray(metadata);
    }

    // Upload to File Search Store (direct method)
    const operation = await genAIClient.fileSearchStores.uploadToFileSearchStore({
      file: fileContent,
      fileSearchStoreName,
      config
    });

    // Wait for operation to complete
    console.log(`[File Search] Waiting for indexing to complete...`);
    let currentOp = operation;

    while (!currentOp.done) {
      await sleep(2000); // Poll every 2 seconds
      currentOp = await genAIClient.operations.get(currentOp.name);
    }

    if (currentOp.error) {
      console.error('[File Search] Upload failed:', currentOp.error);
      return {
        success: false,
        displayName,
        error: currentOp.error.message || 'Upload operation failed'
      };
    }

    console.log(`[File Search] ✓ Upload complete: ${displayName}`);

    return {
      success: true,
      fileSearchStoreFileId: currentOp.response?.name,
      fileName: currentOp.response?.name,
      displayName
    };

  } catch (error) {
    console.error('[File Search] Upload error:', error);
    return {
      success: false,
      displayName,
      error: error instanceof Error ? error.message : 'Unknown upload error'
    };
  }
}

/**
 * Alternative: Import method (upload file first, then import)
 *
 * Use this if you want to upload to Files API first for other purposes,
 * then import the file into the File Search Store.
 *
 * Note: Files uploaded via Files API are temporary (48 hours),
 * but imported data persists indefinitely in the File Search Store.
 *
 * @param filePath - Path to the file to import
 * @param displayName - Display name for the document
 * @returns Upload result with Gemini file reference
 */
export async function importFileToStore(
  filePath: string,
  displayName: string
): Promise<UploadResult> {

  if (!isFileSearchReady()) {
    return {
      success: false,
      displayName,
      error: 'File Search Store not configured'
    };
  }

  try {
    // Step 1: Upload to Files API
    console.log(`[File Search] Uploading file: ${displayName}`);
    const uploadedFile = await genAIClient.files.upload({
      file: filePath,
      config: { name: displayName }
    });

    // Step 2: Import to File Search Store
    console.log(`[File Search] Importing to store: ${displayName}`);
    const operation = await genAIClient.fileSearchStores.importFile({
      fileSearchStoreName,
      fileName: uploadedFile.name,
      config: {
        chunkingConfig: {
          whiteSpaceConfig: {
            maxTokensPerChunk: chunkingConfig.maxTokensPerChunk,
            maxOverlapTokens: chunkingConfig.maxOverlapTokens
          }
        }
      }
    });

    // Wait for completion
    let currentOp = operation;
    while (!currentOp.done) {
      await sleep(2000);
      currentOp = await genAIClient.operations.get(currentOp.name);
    }

    if (currentOp.error) {
      return {
        success: false,
        displayName,
        error: currentOp.error.message || 'Import failed'
      };
    }

    console.log(`[File Search] ✓ Import complete: ${displayName}`);

    return {
      success: true,
      fileSearchStoreFileId: currentOp.response?.name,
      fileName: uploadedFile.name,
      displayName
    };

  } catch (error) {
    console.error('[File Search] Import error:', error);
    return {
      success: false,
      displayName,
      error: error instanceof Error ? error.message : 'Unknown import error'
    };
  }
}

// ============================================================================
// Search Operations
// ============================================================================

/**
 * Search File Search Store using semantic search
 *
 * This performs semantic search across all documents in the File Search Store,
 * returning the most relevant chunks based on meaning and context.
 *
 * The search uses Gemini's FileSearch tool, which automatically:
 * - Generates embeddings for the query
 * - Searches across all indexed chunks
 * - Returns grounded results with relevance scores
 *
 * @param query - Search query (natural language)
 * @param filters - Optional metadata filters (e.g., 'type="template" AND category="proposals"')
 * @returns Array of relevant chunks with content and metadata
 *
 * @example
 * const results = await searchFileSearchStore(
 *   'How do I write an executive summary for a cloud migration proposal?',
 *   'type="best-practice"'
 * );
 */
export async function searchFileSearchStore(
  query: string,
  filters?: string
): Promise<SearchResult[]> {

  if (!isFileSearchReady()) {
    console.warn('[File Search] Store not configured - returning empty results');
    return [];
  }

  try {
    console.log(`[File Search] Searching for: "${query.substring(0, 50)}..."`);

    // Build FileSearch tool configuration
    const tools: any[] = [{
      fileSearch: {
        fileSearchStoreNames: [fileSearchStoreName]
      }
    }];

    // Add metadata filter if provided
    if (filters) {
      tools[0].fileSearch.metadataFilter = filters;
    }

    // Execute search using generate_content with FileSearch tool
    const response = await searchModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: query }] }],
      tools
    });

    // Parse grounding metadata to extract search results
    const groundingMetadata = response.response.candidates?.[0]?.groundingMetadata;

    if (!groundingMetadata || !groundingMetadata.groundingChunks) {
      console.log('[File Search] No results found');
      return [];
    }

    // Extract chunks from grounding metadata
    const results: SearchResult[] = groundingMetadata.groundingChunks.map((chunk: any) => ({
      content: chunk.content || '',
      relevanceScore: chunk.relevanceScore,
      metadata: {
        fileName: chunk.metadata?.fileName || 'unknown',
        chunkIndex: chunk.metadata?.chunkIndex,
        ...chunk.metadata
      }
    }));

    console.log(`[File Search] Found ${results.length} relevant chunks`);

    // Limit to topK results
    return results.slice(0, searchConfig.topK);

  } catch (error) {
    console.error('[File Search] Search error:', error);
    return [];
  }
}

// ============================================================================
// Delete Operations
// ============================================================================

/**
 * Delete document from File Search Store
 *
 * This removes a document and all its chunks from the File Search Store.
 * The document will no longer be searchable.
 *
 * @param fileName - Gemini file resource name (from upload result)
 * @returns Delete result
 *
 * @example
 * const result = await deleteFromFileSearchStore('files/abc123xyz');
 */
export async function deleteFromFileSearchStore(
  fileName: string
): Promise<DeleteResult> {

  if (!isFileSearchReady()) {
    return {
      success: false,
      error: 'File Search Store not configured'
    };
  }

  try {
    console.log(`[File Search] Deleting file: ${fileName}`);

    // Delete file from store
    await genAIClient.fileSearchStores.deleteFile({
      fileSearchStoreName,
      fileName
    });

    console.log(`[File Search] ✓ File deleted: ${fileName}`);

    return { success: true };

  } catch (error) {
    console.error('[File Search] Delete error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown delete error'
    };
  }
}

/**
 * Delete entire File Search Store (DANGEROUS - use with caution)
 *
 * This permanently deletes the entire File Search Store and all its documents.
 * This operation cannot be undone.
 *
 * @returns Delete result
 */
export async function deleteFileSearchStore(): Promise<DeleteResult> {
  if (!isFileSearchReady()) {
    return {
      success: false,
      error: 'File Search Store not configured'
    };
  }

  try {
    console.warn('[File Search] ⚠️  Deleting entire store...');

    await genAIClient.fileSearchStores.delete({
      name: fileSearchStoreName,
      config: { force: true } // Force delete even with documents
    });

    console.log('[File Search] ✓ Store deleted');
    return { success: true };

  } catch (error) {
    console.error('[File Search] Delete store error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert metadata object to Gemini metadata format
 *
 * Gemini requires metadata as an array of key-value pairs with explicit types.
 *
 * @param metadata - Simple key-value object
 * @returns Array of typed metadata entries
 */
function convertToMetadataArray(metadata: Record<string, string | number>) {
  return Object.entries(metadata).map(([key, value]) => {
    if (typeof value === 'string') {
      return { key, stringValue: value };
    } else {
      return { key, numericValue: value };
    }
  });
}

/**
 * Sleep utility for polling operations
 *
 * @param ms - Milliseconds to sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check file status in the store
 *
 * @param fileName - Gemini file resource name
 * @returns File status: ready, processing, or failed
 */
export async function checkFileStatus(fileName: string): Promise<'ready' | 'processing' | 'failed'> {
  try {
    const file = await genAIClient.files.get(fileName);
    return file.state === 'ACTIVE' ? 'ready' : 'processing';
  } catch {
    return 'failed';
  }
}
