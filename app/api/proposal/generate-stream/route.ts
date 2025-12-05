import { NextRequest } from 'next/server';
import { parseFile } from '@/lib/parsers';
import { validateFiles } from '@/lib/utils/fileValidation';
import { summarizeDocuments } from '@/lib/gemini/summarizer';
import { retrieveContext } from '@/lib/gemini/ragRetriever';
import { generateProposal } from '@/lib/gemini/draftGenerator';
import { analyzeCritically, CriticalAnalysis, getAnalysisSummary } from '@/lib/gemini/criticalAnalyzer';
import { FileSummaryObject } from '@/types/proposal';
import { createProgressStream, ProgressEmitter } from '@/lib/utils/progressEmitter';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5 minutes for long operations

/**
 * Server-Sent Events (SSE) endpoint for proposal generation
 * Streams real-time progress updates to the client
 *
 * POST /api/proposal/generate-stream
 * Body: FormData with files[] and userPrompt
 * Returns: text/event-stream with progress events
 */
export async function POST(request: NextRequest) {
  const overallStartTime = Date.now();

  // Create SSE stream
  const { stream, emitter } = createProgressStream();

  // Start processing in background (don't await)
  processProposal(request, emitter, overallStartTime).catch(async (error) => {
    console.error('[Generate Stream] Fatal error:', error);
    await emitter.error(
      'generating',
      'Fatal error during proposal generation',
      error instanceof Error ? error.message : 'Unknown error'
    );
    await emitter.close();
  });

  // Return SSE stream immediately
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

/**
 * Process proposal generation with progress updates
 */
async function processProposal(
  request: NextRequest,
  emitter: ProgressEmitter,
  overallStartTime: number
): Promise<void> {
  try {
    // Parse form data
    await emitter.log('info', 'Parsing form data...');
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const userPrompt = formData.get('userPrompt') as string;

    // Validation
    if (!userPrompt || userPrompt.trim().length === 0) {
      await emitter.error('uploading', 'Validation failed', 'User prompt is required');
      await emitter.close();
      return;
    }

    if (!files || files.length === 0) {
      await emitter.error('uploading', 'Validation failed', 'At least one file is required');
      await emitter.close();
      return;
    }

    const validation = validateFiles(files);
    if (!validation.valid) {
      await emitter.error('uploading', 'Validation failed', validation.error || 'Invalid files');
      await emitter.close();
      return;
    }

    await emitter.log('success', `Processing ${files.length} file(s)`);
    await emitter.log('info', `Prompt: "${userPrompt.substring(0, 80)}${userPrompt.length > 80 ? '...' : ''}"`);

    // STEP 1: Parse files
    await emitter.stepStart('parsing', `Parsing ${files.length} document(s)...`);

    const parsedFiles = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const progress = ((i / files.length) * 100);

      await emitter.stepProgress(
        'parsing',
        progress,
        `Parsing ${file.name} (${i + 1}/${files.length})...`,
        { filename: file.name, size: file.size, index: i + 1, total: files.length }
      );

      await emitter.log('info', `Parsing: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);

      const parsed = await parseFile(file);
      parsedFiles.push(parsed);

      if (parsed.parsingMethod === 'vision') {
        await emitter.log('success', `Used Vision API - detected ${parsed.hasVisuals ? 'visual content' : 'text only'}`);
      }
    }

    const combinedText = parsedFiles
      .map(pf => `--- ${pf.filename} ---\n${pf.content}`)
      .join('\n\n');

    const usedVision = parsedFiles.some(pf => pf.parsingMethod === 'vision');
    const hasVisuals = parsedFiles.some(pf => pf.hasVisuals);

    await emitter.stepComplete(
      'parsing',
      `Parsed ${parsedFiles.length} document(s) successfully`,
      { filesProcessed: parsedFiles.length, usedVision, hasVisuals }
    );

    // STEP 2: Summarize documents
    await emitter.stepStart('summarizing', 'Analyzing and summarizing content...');
    await emitter.log('info', 'Extracting key information from documents...');

    let summary: FileSummaryObject;
    try {
      await emitter.stepProgress('summarizing', 50, 'Generating summary with Gemini...');
      summary = await summarizeDocuments(combinedText);

      // Safely access properties with fallbacks
      const scopeLength = summary?.scope?.length || 0;
      const requirementsCount = Array.isArray(summary?.requirements) ? summary.requirements.length : 0;
      const constraintsCount = Array.isArray(summary?.constraints) ? summary.constraints.length : 0;

      await emitter.log('success', `Summary generated - ${scopeLength} char scope, ${requirementsCount} requirements`);
      await emitter.stepComplete('summarizing', 'Content summarized successfully', {
        requirementsCount,
        constraintsCount
      });
    } catch (error) {
      console.error('[Generate Stream] Summarization error:', error);
      await emitter.error('summarizing', 'Summarization failed', error instanceof Error ? error.message : 'Unknown error');
      await emitter.close();
      return;
    }

    // STEP 3: Retrieve RAG context
    await emitter.stepStart('retrieving', 'Searching knowledge base for relevant best practices...');

    const scopePreview = summary?.scope ? summary.scope.substring(0, 60) : 'project requirements';
    await emitter.log('info', `Searching for context related to: ${scopePreview}...`);

    let ragContext: string[] = [];
    try {
      await emitter.stepProgress('retrieving', 30, 'Querying File Search Store...');
      ragContext = await retrieveContext(userPrompt, summary?.scope || '');

      await emitter.log('success', `Retrieved ${ragContext.length} relevant context item(s)`);

      if (ragContext.length === 0) {
        await emitter.log('warning', 'Knowledge base is empty - proceeding with document context only');
      }

      await emitter.stepComplete('retrieving', `Found ${ragContext.length} best practices (continuing with available context)`, {
        contextItemsRetrieved: ragContext.length
      });
    } catch (error) {
      await emitter.log('warning', 'RAG retrieval failed - proceeding with document context only');
      ragContext = [];
      await emitter.stepComplete('retrieving', 'Using document context only');
    }

    // STEP 4: Critical analysis
    await emitter.stepStart('analyzing', 'Performing critical analysis and enrichment...');
    await emitter.log('info', 'Analyzing gaps, recommendations, and value propositions...');

    let criticalAnalysis: CriticalAnalysis | undefined;
    try {
      await emitter.stepProgress('analyzing', 25, 'Identifying gaps and recommendations...');
      criticalAnalysis = await analyzeCritically(userPrompt, summary, ragContext);

      // Safely count insights
      const totalInsights =
        (criticalAnalysis?.gaps?.length || 0) +
        (criticalAnalysis?.recommendations?.length || 0) +
        (criticalAnalysis?.valuePropositions?.length || 0) +
        (criticalAnalysis?.riskMitigations?.length || 0) +
        (criticalAnalysis?.industryContext?.length || 0) +
        (criticalAnalysis?.competitiveAdvantages?.length || 0);

      await emitter.log('success', `Generated ${totalInsights} insights across 6 categories`);
      await emitter.log('info', `- ${criticalAnalysis?.gaps?.length || 0} gaps identified`);
      await emitter.log('info', `- ${criticalAnalysis?.recommendations?.length || 0} recommendations`);
      await emitter.log('info', `- ${criticalAnalysis?.valuePropositions?.length || 0} value propositions`);

      await emitter.stepComplete('analyzing', `Critical analysis complete - ${totalInsights} insights generated`, {
        enriched: true,
        insightsCount: totalInsights
      });
    } catch (error) {
      console.error('[Generate Stream] Critical analysis error:', error);
      await emitter.log('warning', 'Critical analysis failed - proceeding without enrichment');
      criticalAnalysis = undefined;
      await emitter.stepComplete('analyzing', 'Proceeding without enrichment');
    }

    // STEP 5: Generate proposal
    await emitter.stepStart('generating', 'Generating enhanced proposal...');
    await emitter.log('info', 'Creating comprehensive proposal document...');

    let proposalHtml: string;
    try {
      await emitter.stepProgress('generating', 40, 'Drafting proposal sections...');
      proposalHtml = await generateProposal(userPrompt, summary, ragContext, criticalAnalysis);

      await emitter.stepProgress('generating', 90, 'Finalizing document...');
      await emitter.log('success', `Proposal generated (${proposalHtml.length} characters)`);

      await emitter.stepComplete('generating', 'Proposal generation complete');
    } catch (error) {
      await emitter.error('generating', 'Proposal generation failed', error instanceof Error ? error.message : 'Unknown error');
      await emitter.close();
      return;
    }

    // COMPLETION
    const totalDuration = Date.now() - overallStartTime;

    await emitter.log('success', `Total processing time: ${(totalDuration / 1000).toFixed(1)}s`);

    await emitter.complete(totalDuration, {
      proposalHtml,
      summary,
      criticalAnalysis: criticalAnalysis ? {
        summary: getAnalysisSummary(criticalAnalysis),
        details: criticalAnalysis
      } : undefined,
      metadata: {
        filesProcessed: parsedFiles.length,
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
          total: totalDuration
        }
      }
    });

    await emitter.close();

  } catch (error) {
    console.error('[Process Proposal] Error:', error);
    await emitter.error(
      'generating',
      'Unexpected error occurred',
      error instanceof Error ? error.message : 'Unknown error'
    );
    await emitter.close();
  }
}
