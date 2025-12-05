import { NextRequest, NextResponse } from 'next/server';
import { parseFile } from '@/lib/parsers';
import { validateFiles } from '@/lib/utils/fileValidation';
import { summarizeDocuments } from '@/lib/gemini/summarizer';
import { ProposalGenerationError, ErrorCodes, formatErrorMessage, logError } from '@/lib/utils/errorHandling';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Summarization endpoint - Step 1 of pipeline
 * Parses uploaded files and extracts key information
 *
 * POST /api/proposal/summarize
 * Body: FormData with files[]
 * Returns: { summary, parsedFiles }
 */
export async function POST(request: NextRequest) {
  try {
    // Parse form data
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    // Validation
    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'At least one file is required' },
        { status: 400 }
      );
    }

    const validation = validateFiles(files);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    console.log(`[Summarize API] Processing ${files.length} file(s)`);

    // Parse all files
    const parsedFiles = await Promise.all(
      files.map(file => parseFile(file))
    );

    // Combine text content
    const combinedText = parsedFiles
      .map(pf => `--- ${pf.filename} ---\n${pf.content}`)
      .join('\n\n');

    // Summarize
    const summary = await summarizeDocuments(combinedText);

    console.log('[Summarize API] Successfully generated summary');

    return NextResponse.json({
      success: true,
      summary,
      parsedFiles: parsedFiles.map(pf => ({
        filename: pf.filename,
        type: pf.type,
        size: pf.size,
        parsingMethod: pf.parsingMethod,
        hasVisuals: pf.hasVisuals
      }))
    });

  } catch (error) {
    logError(error, { endpoint: '/api/proposal/summarize' });

    if (error instanceof ProposalGenerationError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: formatErrorMessage(error),
        code: ErrorCodes.SUMMARIZATION_FAILED
      },
      { status: 500 }
    );
  }
}
