import { PDFParse } from 'pdf-parse';

/**
 * Parse PDF file and extract text content
 * Uses pdf-parse v2 API with proper memory management
 * @param file - PDF file to parse
 * @returns Extracted text content
 */
export async function parsePdf(file: File): Promise<string> {
  let parser: PDFParse | null = null;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Create parser instance (v2 API)
    parser = new PDFParse({ data: buffer });

    // Extract text
    const result = await parser.getText();

    return result.text;
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    // Always destroy parser to free memory
    if (parser) {
      try {
        await parser.destroy();
      } catch (err) {
        console.error('Error destroying PDF parser:', err);
      }
    }
  }
}
