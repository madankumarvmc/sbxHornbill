import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleGenAI } from '@google/genai';

// API Key configuration
const apiKey = process.env.GEMINI_API_KEY || 'PLACEHOLDER_API_KEY';

// Legacy SDK for content generation (still works)
export const genAI = new GoogleGenerativeAI(apiKey);

// New SDK for File Search operations
export const genAIClient = new GoogleGenAI({ apiKey });

// File Search Store configuration
export const fileSearchStoreName = process.env.GEMINI_FILE_SEARCH_STORE_NAME || 'PLACEHOLDER_STORE';
export const fileSearchStoreDisplayName = process.env.GEMINI_FILE_SEARCH_STORE_DISPLAY_NAME || 'hornbill-proposals-kb';

// Chunking configuration (for document splitting)
export const chunkingConfig = {
  maxTokensPerChunk: parseInt(process.env.FILE_SEARCH_MAX_TOKENS_PER_CHUNK || '500'),
  maxOverlapTokens: parseInt(process.env.FILE_SEARCH_MAX_OVERLAP_TOKENS || '50')
};

// Search configuration
export const searchConfig = {
  topK: parseInt(process.env.FILE_SEARCH_TOP_K || '5')
};

// Model for summarization with structured output - Gemini 3 Pro
export const summarizationModel = genAI.getGenerativeModel({
  model: "gemini-3-pro-preview", // Latest Gemini 3 model
  generationConfig: {
    responseMimeType: "application/json",
    temperature: 0.3, // Lower for more structured output
  },
});

// Model for drafting with creative output - Gemini 3 Pro
export const draftingModel = genAI.getGenerativeModel({
  model: "gemini-3-pro-preview", // Latest Gemini 3 model
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 8192, // Gemini 3 supports up to 64k output tokens
  },
});

// Model for File Search queries - Gemini 3 Pro
export const searchModel = genAI.getGenerativeModel({
  model: "gemini-3-pro-preview", // Latest Gemini 3 model
  generationConfig: {
    temperature: 0.2, // Lower for more precise retrieval
  },
});

/**
 * Check if API is configured with real credentials
 * @returns True if using real API key
 */
export function isApiConfigured(): boolean {
  return apiKey !== 'PLACEHOLDER_API_KEY' && apiKey.length > 20;
}

/**
 * Check if File Search Store is properly configured
 * @returns True if store name is configured
 */
export function isFileSearchStoreConfigured(): boolean {
  return (
    fileSearchStoreName !== 'PLACEHOLDER_STORE' &&
    fileSearchStoreName.startsWith('fileSearchStores/')
  );
}

/**
 * Check if system is ready for File Search operations
 * @returns True if both API key and store are configured
 */
export function isFileSearchReady(): boolean {
  return isApiConfigured() && isFileSearchStoreConfigured();
}

/**
 * Log API configuration warnings
 */
export function checkApiConfig(): void {
  if (!isApiConfigured()) {
    console.warn(
      '[Gemini API] Using placeholder API key. ' +
      'Configure GEMINI_API_KEY in .env.local for actual API calls.'
    );
  }

  if (!isFileSearchStoreConfigured()) {
    console.warn(
      '[File Search] File Search Store not configured. ' +
      'Run "npm run setup-store" to create a store.'
    );
  }
}

/**
 * Get store configuration summary
 * @returns Store configuration details
 */
export function getStoreConfig() {
  return {
    storeName: fileSearchStoreName,
    displayName: fileSearchStoreDisplayName,
    isConfigured: isFileSearchStoreConfigured(),
    chunking: chunkingConfig,
    search: searchConfig
  };
}
