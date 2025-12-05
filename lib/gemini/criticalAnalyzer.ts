/**
 * Critical Analyzer Module
 *
 * This module performs critical analysis of user requirements and RAG context
 * to identify gaps, suggest enhancements, and enrich proposal content.
 *
 * The analyzer acts as a "senior consultant" that reviews the inputs and
 * recommends additional information to strengthen the proposal.
 */

import { summarizationModel } from './client';
import { FileSummaryObject } from '@/types/proposal';

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface CriticalAnalysis {
  gaps: string[];                    // Missing information or unclear requirements
  recommendations: string[];          // Specific additions to include
  valuePropositions: string[];        // Key value props to emphasize
  riskMitigations: string[];          // Risks to address proactively
  industryContext: string[];          // Industry-specific insights
  competitiveAdvantages: string[];    // Unique differentiators to highlight
  clarificationQuestions: string[];   // Questions that should be addressed
}

// ============================================================================
// Critical Analysis Function
// ============================================================================

/**
 * Perform critical analysis of user requirements and RAG context
 *
 * This function uses an LLM to critically review all inputs and identify:
 * - Gaps in requirements or context
 * - Missing information that would strengthen the proposal
 * - Additional value propositions to highlight
 * - Risks that should be addressed
 * - Industry-specific context and trends
 *
 * @param userPrompt - User's original requirements
 * @param summary - Extracted summary from user's documents
 * @param ragContext - Retrieved best practices from knowledge base
 * @returns Structured critical analysis with recommendations
 */
export async function analyzeCritically(
  userPrompt: string,
  summary: FileSummaryObject,
  ragContext: string[]
): Promise<CriticalAnalysis> {

  console.log('[Critical Analyzer] Performing critical analysis...');

  try {
    const analysisPrompt = buildAnalysisPrompt(userPrompt, summary, ragContext);

    const result = await summarizationModel.generateContent(analysisPrompt);
    const responseText = result.response.text();

    // Parse JSON response
    const analysis: CriticalAnalysis = JSON.parse(responseText);

    console.log('[Critical Analyzer] ✓ Analysis complete');
    console.log(`  - Identified ${analysis.gaps.length} gaps`);
    console.log(`  - Generated ${analysis.recommendations.length} recommendations`);
    console.log(`  - Found ${analysis.valuePropositions.length} value propositions`);
    console.log(`  - Identified ${analysis.riskMitigations.length} risks to address`);

    return analysis;

  } catch (error) {
    console.error('[Critical Analyzer] Analysis error:', error);

    // Return empty analysis as fallback
    return {
      gaps: [],
      recommendations: [],
      valuePropositions: [],
      riskMitigations: [],
      industryContext: [],
      competitiveAdvantages: [],
      clarificationQuestions: []
    };
  }
}

/**
 * Build the critical analysis prompt
 */
function buildAnalysisPrompt(
  userPrompt: string,
  summary: FileSummaryObject,
  ragContext: string[]
): string {
  return `
You are a senior proposal consultant with 20+ years of experience reviewing and improving business proposals. Your role is to critically analyze the information provided and identify gaps, suggest enhancements, and recommend additional content that would make this proposal more compelling and comprehensive.

═══════════════════════════════════════════════════════════════════

USER'S REQUIREMENTS:
${userPrompt}

═══════════════════════════════════════════════════════════════════

EXTRACTED INFORMATION FROM CLIENT DOCUMENTS:

Client Name: ${summary.clientName}
Project Scope: ${summary.scope}
Budget Constraints: ${summary.budgetConstraints}
Key Deliverables: ${summary.keyDeliverables.join(', ')}
Timeline: ${summary.timeline || 'Not specified'}
Visual Elements Needed: ${summary.visualElements.join(', ') || 'None specified'}

Additional Context:
${summary.additionalContext || 'None provided'}

═══════════════════════════════════════════════════════════════════

RELEVANT BEST PRACTICES FROM KNOWLEDGE BASE:

${ragContext.join('\n\n---\n\n')}

═══════════════════════════════════════════════════════════════════

YOUR TASK:

Perform a critical analysis and identify:

1. **GAPS**: What important information is missing from the requirements or client documents? What assumptions are being made? What could cause confusion later?

2. **RECOMMENDATIONS**: What specific content or sections should be added to make this proposal stronger? Be concrete and actionable.

3. **VALUE PROPOSITIONS**: What key value propositions should be emphasized based on the client's needs and industry? What makes this solution compelling?

4. **RISK MITIGATIONS**: What risks, concerns, or objections might the client have? What should we proactively address in the proposal?

5. **INDUSTRY CONTEXT**: What industry-specific trends, standards, regulations, or competitive landscape information would be relevant? What does the client need to know about their market?

6. **COMPETITIVE ADVANTAGES**: What unique differentiators, capabilities, or approaches should we highlight? What sets this proposal apart?

7. **CLARIFICATION QUESTIONS**: What questions should be addressed in the proposal that the client might be thinking but hasn't explicitly asked?

═══════════════════════════════════════════════════════════════════

OUTPUT FORMAT:

Return your analysis as a JSON object with the following structure:

{
  "gaps": [
    "Specific gap or missing information",
    "Another gap or unclear requirement"
  ],
  "recommendations": [
    "Specific recommendation with concrete action",
    "Another actionable recommendation"
  ],
  "valuePropositions": [
    "Key value proposition to emphasize",
    "Another compelling value prop"
  ],
  "riskMitigations": [
    "Risk to address and how to mitigate",
    "Another risk and mitigation strategy"
  ],
  "industryContext": [
    "Relevant industry trend or standard",
    "Competitive landscape insight"
  ],
  "competitiveAdvantages": [
    "Unique differentiator to highlight",
    "Another competitive advantage"
  ],
  "clarificationQuestions": [
    "Question the client might have that should be addressed",
    "Another question to proactively answer"
  ]
}

═══════════════════════════════════════════════════════════════════

IMPORTANT GUIDELINES:

- Be specific and actionable. Don't just say "add more details" - say exactly what details to add.
- Focus on what will make the proposal MORE COMPELLING and MORE LIKELY TO WIN.
- Think from the client's perspective: What would they want to know? What concerns might they have?
- Consider the competitive landscape: What would make this proposal stand out?
- Be realistic: Only suggest additions that are relevant to this specific client and project.
- Aim for 3-7 items in each category (quality over quantity).

Generate your critical analysis now in the JSON format specified above.
`.trim();
}

/**
 * Format the critical analysis for inclusion in the final proposal prompt
 *
 * This converts the structured analysis into a narrative format that's
 * easier for the drafting LLM to incorporate into the proposal.
 *
 * @param analysis - Structured critical analysis
 * @returns Formatted text for inclusion in prompt
 */
export function formatAnalysisForPrompt(analysis: CriticalAnalysis): string {
  const sections: string[] = [];

  if (analysis.gaps.length > 0) {
    sections.push(`
**IDENTIFIED GAPS TO ADDRESS:**
${analysis.gaps.map((gap, i) => `${i + 1}. ${gap}`).join('\n')}
    `.trim());
  }

  if (analysis.recommendations.length > 0) {
    sections.push(`
**CRITICAL RECOMMENDATIONS TO INCLUDE:**
${analysis.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n')}
    `.trim());
  }

  if (analysis.valuePropositions.length > 0) {
    sections.push(`
**KEY VALUE PROPOSITIONS TO EMPHASIZE:**
${analysis.valuePropositions.map((vp, i) => `${i + 1}. ${vp}`).join('\n')}
    `.trim());
  }

  if (analysis.riskMitigations.length > 0) {
    sections.push(`
**RISKS TO PROACTIVELY ADDRESS:**
${analysis.riskMitigations.map((risk, i) => `${i + 1}. ${risk}`).join('\n')}
    `.trim());
  }

  if (analysis.industryContext.length > 0) {
    sections.push(`
**INDUSTRY CONTEXT TO INCORPORATE:**
${analysis.industryContext.map((ctx, i) => `${i + 1}. ${ctx}`).join('\n')}
    `.trim());
  }

  if (analysis.competitiveAdvantages.length > 0) {
    sections.push(`
**COMPETITIVE ADVANTAGES TO HIGHLIGHT:**
${analysis.competitiveAdvantages.map((adv, i) => `${i + 1}. ${adv}`).join('\n')}
    `.trim());
  }

  if (analysis.clarificationQuestions.length > 0) {
    sections.push(`
**QUESTIONS TO PROACTIVELY ANSWER:**
${analysis.clarificationQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}
    `.trim());
  }

  return sections.length > 0
    ? sections.join('\n\n')
    : 'No critical analysis recommendations generated.';
}

/**
 * Get a summary of the analysis for display to the user
 *
 * @param analysis - Structured critical analysis
 * @returns Human-readable summary
 */
export function getAnalysisSummary(analysis: CriticalAnalysis): string {
  const totalItems =
    analysis.gaps.length +
    analysis.recommendations.length +
    analysis.valuePropositions.length +
    analysis.riskMitigations.length +
    analysis.industryContext.length +
    analysis.competitiveAdvantages.length +
    analysis.clarificationQuestions.length;

  if (totalItems === 0) {
    return 'No additional insights generated';
  }

  const parts: string[] = [];

  if (analysis.gaps.length > 0) {
    parts.push(`${analysis.gaps.length} gap${analysis.gaps.length > 1 ? 's' : ''} identified`);
  }
  if (analysis.recommendations.length > 0) {
    parts.push(`${analysis.recommendations.length} recommendation${analysis.recommendations.length > 1 ? 's' : ''}`);
  }
  if (analysis.valuePropositions.length > 0) {
    parts.push(`${analysis.valuePropositions.length} value proposition${analysis.valuePropositions.length > 1 ? 's' : ''}`);
  }
  if (analysis.riskMitigations.length > 0) {
    parts.push(`${analysis.riskMitigations.length} risk${analysis.riskMitigations.length > 1 ? 's' : ''} to address`);
  }

  return `Enhanced with ${totalItems} insights: ${parts.join(', ')}`;
}
