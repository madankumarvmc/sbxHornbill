import { NextRequest, NextResponse } from 'next/server';
import { parseFile } from '@/lib/parsers';
import { validateFiles } from '@/lib/utils/fileValidation';
import { summarizeDocuments } from '@/lib/gemini/summarizer';
import { retrieveContext } from '@/lib/gemini/ragRetriever';
import { generateProposal } from '@/lib/gemini/draftGenerator';
import { analyzeCritically, CriticalAnalysis, getAnalysisSummary } from '@/lib/gemini/criticalAnalyzer';
import { ProposalGenerationError, ErrorCodes, formatErrorMessage, logError } from '@/lib/utils/errorHandling';
import { FileSummaryObject } from '@/types/proposal';

export const runtime = 'nodejs';
export const maxDuration = 60; // 60 seconds max for entire process

/**
 * Main orchestration endpoint for proposal generation
 * Handles the complete 4-step LLM pipeline:
 * 1. Parse & Summarize uploaded documents
 * 2. Retrieve relevant context from knowledge base
 * 3. Critical analysis & enrichment
 * 4. Generate final HTML proposal
 *
 * POST /api/proposal/generate
 * Body: FormData with files[] and userPrompt
 * Returns: { proposalHtml, summary, criticalAnalysis, metadata }
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse form data
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const userPrompt = formData.get('userPrompt') as string;

    // Validation
    if (!userPrompt || userPrompt.trim().length === 0) {
      return NextResponse.json(
        { error: 'User prompt is required' },
        { status: 400 }
      );
    }

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'At least one file is required' },
        { status: 400 }
      );
    }

    // Validate files
    const validation = validateFiles(files);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    console.log(`[Generate API] Processing ${files.length} file(s) with prompt: "${userPrompt.substring(0, 50)}..."`);

    // STEP 1: Parse all files
    console.log('[Generate API] Step 1: Parsing files...');
    const parseStartTime = Date.now();

    const parsedFiles = await Promise.all(
      files.map(file => parseFile(file))
    );

    const parseTime = Date.now() - parseStartTime;
    console.log(`[Generate API] Parsed ${parsedFiles.length} files in ${parseTime}ms`);

    // Combine all text content
    const combinedText = parsedFiles
      .map(pf => `--- ${pf.filename} ---\n${pf.content}`)
      .join('\n\n');

    // Check if any files used vision parsing
    const usedVision = parsedFiles.some(pf => pf.parsingMethod === 'vision');
    const hasVisuals = parsedFiles.some(pf => pf.hasVisuals);

    // STEP 2: Summarize documents
    console.log('[Generate API] Step 2: Summarizing documents...');
    const summarizeStartTime = Date.now();

    let summary: FileSummaryObject;
    try {
      summary = await summarizeDocuments(combinedText);
    } catch (error) {
      logError(error, { step: 'summarization' });
      throw new ProposalGenerationError(
        'Failed to summarize documents',
        ErrorCodes.SUMMARIZATION_FAILED,
        error
      );
    }

    const summarizeTime = Date.now() - summarizeStartTime;
    console.log(`[Generate API] Summarized in ${summarizeTime}ms`);

    // STEP 3: Retrieve context from knowledge base
    console.log('[Generate API] Step 3: Retrieving knowledge base context...');
    const ragStartTime = Date.now();

    let ragContext: string[];
    try {
      ragContext = await retrieveContext(userPrompt, summary.scope);
    } catch (error) {
      logError(error, { step: 'rag_retrieval' });
      // Non-fatal: continue with empty context
      console.warn('[Generate API] RAG retrieval failed, continuing without context');
      ragContext = [];
    }

    const ragTime = Date.now() - ragStartTime;
    console.log(`[Generate API] Retrieved ${ragContext.length} context items in ${ragTime}ms`);

    // STEP 4: Critical analysis & enrichment
    console.log('[Generate API] Step 4: Performing critical analysis...');
    const analysisStartTime = Date.now();

    let criticalAnalysis: CriticalAnalysis | undefined;
    try {
      criticalAnalysis = await analyzeCritically(userPrompt, summary, ragContext);
    } catch (error) {
      logError(error, { step: 'critical_analysis' });
      // Non-fatal: continue without analysis
      console.warn('[Generate API] Critical analysis failed, continuing without enrichment');
      criticalAnalysis = undefined;
    }

    const analysisTime = Date.now() - analysisStartTime;
    console.log(`[Generate API] Analysis complete in ${analysisTime}ms`);
    if (criticalAnalysis) {
      console.log(`[Generate API] ${getAnalysisSummary(criticalAnalysis)}`);
    }

    // STEP 5: Generate proposal draft
    console.log('[Generate API] Step 5: Generating proposal...');
    const draftStartTime = Date.now();

    let proposalHtml: string;
    try {
      proposalHtml = await generateProposal(userPrompt, summary, ragContext, criticalAnalysis);
    } catch (error) {
      logError(error, { step: 'draft_generation' });
      throw new ProposalGenerationError(
        'Failed to generate proposal draft',
        ErrorCodes.DRAFT_GENERATION_FAILED,
        error
      );
    }

    const draftTime = Date.now() - draftStartTime;
    const totalTime = Date.now() - startTime;

    console.log(`[Generate API] Generated proposal in ${draftTime}ms`);
    console.log(`[Generate API] Total processing time: ${totalTime}ms`);

    // Return complete response
    return NextResponse.json({
      success: true,
      proposalHtml,
      summary,
      criticalAnalysis: criticalAnalysis ? {
        summary: getAnalysisSummary(criticalAnalysis),
        details: criticalAnalysis
      } : undefined,
      metadata: {
        filesProcessed: files.length,
        fileDetails: parsedFiles.map(pf => ({
          filename: pf.filename,
          type: pf.type,
          size: pf.size,
          parsingMethod: pf.parsingMethod,
          hasVisuals: pf.hasVisuals
        })),
        usedVision,
        hasVisuals,
        contextItemsRetrieved: ragContext.length,
        enriched: !!criticalAnalysis,
        processingTime: {
          parsing: parseTime,
          summarization: summarizeTime,
          ragRetrieval: ragTime,
          criticalAnalysis: analysisTime,
          draftGeneration: draftTime,
          total: totalTime
        }
      }
    });

  } catch (error) {
    logError(error, { endpoint: '/api/proposal/generate' });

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
        code: ErrorCodes.UNKNOWN_ERROR
      },
      { status: 500 }
    );
  }
}
