import { NextRequest, NextResponse } from 'next/server';
import { generateProposal } from '@/lib/gemini/draftGenerator';
import { FileSummaryObject } from '@/types/proposal';
import { ProposalGenerationError, ErrorCodes, formatErrorMessage, logError } from '@/lib/utils/errorHandling';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Draft generation endpoint - Step 3 of pipeline
 * Generates final HTML proposal from summary and context
 *
 * POST /api/proposal/draft
 * Body: { userPrompt, summary, ragContext }
 * Returns: { proposalHtml }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userPrompt, summary, ragContext } = body;

    // Validation
    if (!userPrompt || typeof userPrompt !== 'string') {
      return NextResponse.json(
        { error: 'userPrompt is required and must be a string' },
        { status: 400 }
      );
    }

    if (!summary || typeof summary !== 'object') {
      return NextResponse.json(
        { error: 'summary is required and must be an object' },
        { status: 400 }
      );
    }

    // Validate summary structure
    const typedSummary = summary as FileSummaryObject;
    if (!typedSummary.clientName || !typedSummary.scope) {
      return NextResponse.json(
        { error: 'summary must include clientName and scope' },
        { status: 400 }
      );
    }

    // ragContext is optional, default to empty array
    const context = Array.isArray(ragContext) ? ragContext : [];

    console.log(`[Draft API] Generating proposal for "${typedSummary.clientName}"`);

    // Generate proposal
    const proposalHtml = await generateProposal(userPrompt, typedSummary, context);

    console.log('[Draft API] Successfully generated proposal HTML');

    return NextResponse.json({
      success: true,
      proposalHtml,
      metadata: {
        clientName: typedSummary.clientName,
        contextItemsUsed: context.length,
        htmlLength: proposalHtml.length
      }
    });

  } catch (error) {
    logError(error, { endpoint: '/api/proposal/draft' });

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
        code: ErrorCodes.DRAFT_GENERATION_FAILED
      },
      { status: 500 }
    );
  }
}
