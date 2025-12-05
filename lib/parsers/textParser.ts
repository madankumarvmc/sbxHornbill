/**
 * Parse plain text file
 * @param file - Text file to parse
 * @returns File content as string
 */
export async function parseTxt(file: File): Promise<string> {
  try {
    return await file.text();
  } catch (error) {
    console.error('Text parsing error:', error);
    throw new Error(`Failed to parse text file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
