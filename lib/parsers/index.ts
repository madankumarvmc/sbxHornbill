import { parsePdf } from './pdfParser';
import { parseDocx } from './docxParser';
import { parseTxt } from './textParser';
import { parseWithVision, hasVisualContent } from './visionParser';
import { ParsedFile, FileType } from '@/types/proposal';

const ENABLE_VISION = process.env.ENABLE_VISION_PARSING === 'true';

/**
 * Main file parser with intelligent routing between vision and library parsers
 * @param file - File to parse
 * @param forceVision - Force use of vision parser regardless of settings
 * @returns Parsed file with content and metadata
 */
export async function parseFile(file: File, forceVision = false): Promise<ParsedFile> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  let content: string;
  let parsingMethod: 'vision' | 'library' = 'library';

  try {
    // Decision logic: When to use Vision?
    const shouldUseVision = forceVision ||
                           (ENABLE_VISION && hasVisualContent(file)) ||
                           (ENABLE_VISION && extension === 'pdf');

    if (shouldUseVision) {
      console.log(`[Parser] Using Gemini Vision for ${file.name}`);
      content = await parseWithVision(file);
      parsingMethod = 'vision';
    } else {
      console.log(`[Parser] Using library parser for ${file.name}`);
      // Fall back to traditional parsing
      switch (extension) {
        case 'pdf':
          content = await parsePdf(file);
          break;
        case 'docx':
          content = await parseDocx(file);
          break;
        case 'txt':
          content = await parseTxt(file);
          break;
        case 'png':
        case 'jpg':
        case 'jpeg':
        case 'gif':
        case 'webp':
          // Images should always use vision
          console.log(`[Parser] Image file detected, switching to vision`);
          content = await parseWithVision(file);
          parsingMethod = 'vision';
          break;
        default:
          throw new Error(`Unsupported file type: ${extension}`);
      }
    }

    // Determine file type
    const fileType: FileType = ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension || '')
      ? 'image'
      : (extension as FileType);

    return {
      filename: file.name,
      type: fileType,
      content: content.trim(),
      size: file.size,
      hasVisuals: shouldUseVision || parsingMethod === 'vision',
      parsingMethod
    };
  } catch (error) {
    // If vision fails, try library parser as fallback (unless it was library that failed)
    if (parsingMethod === 'vision' && !forceVision) {
      console.warn('[Parser] Vision parsing failed, trying library parser as fallback...');
      try {
        return await parseFile(file, false); // Retry without vision
      } catch (fallbackError) {
        throw new Error(`Failed to parse ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    throw new Error(`Failed to parse ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Batch parse multiple files
 * @param files - Array of files to parse
 * @returns Array of parsed files
 */
export async function parseFiles(files: File[]): Promise<ParsedFile[]> {
  return await Promise.all(
    files.map(file => parseFile(file))
  );
}

/**
 * Get total combined content from multiple parsed files
 * @param parsedFiles - Array of parsed files
 * @returns Combined text content
 */
export function getCombinedContent(parsedFiles: ParsedFile[]): string {
  return parsedFiles
    .map(file => `=== ${file.filename} ===\n\n${file.content}`)
    .join('\n\n---\n\n');
}
