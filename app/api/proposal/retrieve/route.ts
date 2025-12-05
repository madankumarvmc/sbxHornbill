import { NextRequest, NextResponse } from 'next/server';
import { retrieveContext } from '@/lib/gemini/ragRetriever';
import { ProposalGenerationError, ErrorCodes, formatErrorMessage, logError } from '@/lib/utils/errorHandling';

export const runtime = 'nodejs';
export const maxDuration = 15;

/**
 * RAG retrieval endpoint - Step 2 of pipeline
 * Retrieves relevant context from knowledge base
 *
 * POST /api/proposal/retrieve
 * Body: { userPrompt, scope }
 * Returns: { context }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userPrompt, scope } = body;

    // Validation
    if (!userPrompt || typeof userPrompt !== 'string') {
      return NextResponse.json(
        { error: 'userPrompt is required and must be a string' },
        { status: 400 }
      );
    }

    if (!scope || typeof scope !== 'string') {
      return NextResponse.json(
        { error: 'scope is required and must be a string' },
        { status: 400 }
      );
    }

    console.log(`[Retrieve API] Retrieving context for prompt: "${userPrompt.substring(0, 50)}..."`);

    // Retrieve context
    const context = await retrieveContext(userPrompt, scope);

    console.log(`[Retrieve API] Retrieved ${context.length} context items`);

    return NextResponse.json({
      success: true,
      context,
      count: context.length
    });

  } catch (error) {
    logError(error, { endpoint: '/api/proposal/retrieve' });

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
        code: ErrorCodes.RAG_RETRIEVAL_FAILED
      },
      { status: 500 }
    );
  }
}
