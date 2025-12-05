import { draftingModel, isApiConfigured, checkApiConfig } from './client';
import { FileSummaryObject } from '@/types/proposal';
import { CriticalAnalysis, formatAnalysisForPrompt } from './criticalAnalyzer';

const DRAFT_PROMPT_TEMPLATE = `
You are an expert proposal writer. Generate a comprehensive, professional project proposal in HTML format.

USER REQUIREMENT:
{userPrompt}

CLIENT INFORMATION:
- Client Name: {clientName}
- Project Scope: {scope}
- Budget Constraints: {budgetConstraints}
- Key Deliverables: {deliverables}
{visualContext}

KNOWLEDGE BASE CONTEXT (Best Practices):
{ragContext}

{criticalAnalysisSection}

REQUIREMENTS:
1. Structure the proposal with these sections:
   - Title and Date
   - Executive Summary (2-3 paragraphs)
   - Business Need / Problem Statement
   - Proposed Solution & Approach
   - Deliverables & Timeline
   - Pricing / Investment
   - Team & Expertise
   - Next Steps

2. Use professional HTML with Tailwind CSS classes for styling
3. Tone: Professional, persuasive, client-focused
4. Length: Comprehensive but concise (2-3 pages when rendered)
5. Include specific details from the client information
6. Reference the knowledge base best practices where applicable

Generate ONLY the HTML content (no markdown code blocks). Use Tailwind utility classes for styling.
The HTML should be ready to render in a browser.
`;

/**
 * Generate proposal draft using Gemini API
 * Creates styled HTML proposal based on all inputs
 * @param userPrompt - User's proposal requirements
 * @param summary - Extracted summary from documents
 * @param ragContext - Retrieved knowledge base context
 * @param criticalAnalysis - Optional critical analysis with enhancements
 * @returns Styled HTML string
 */
export async function generateProposal(
  userPrompt: string,
  summary: FileSummaryObject,
  ragContext: string[],
  criticalAnalysis?: CriticalAnalysis
): Promise<string> {
  checkApiConfig();

  // Use fallback if API not configured
  if (!isApiConfigured()) {
    console.warn('[DraftGenerator] Using placeholder API - returning fallback proposal');
    return generateFallbackProposal(userPrompt, summary, ragContext);
  }

  try {
    // Build visual context string
    const visualContext = summary.visualElements && summary.visualElements.length > 0
      ? `\n- Visual Elements Found: ${summary.visualElements.join(', ')}`
      : '';

    // Build critical analysis section if provided
    const criticalAnalysisSection = criticalAnalysis
      ? `
═══════════════════════════════════════════════════════════════════

CRITICAL ANALYSIS & ENHANCEMENT RECOMMENDATIONS:

${formatAnalysisForPrompt(criticalAnalysis)}

⚠️ IMPORTANT: You MUST incorporate ALL of the above recommendations into
the proposal. Address every gap, include every recommendation, emphasize
every value proposition, proactively address every risk, and incorporate
all industry context. This analysis was performed by a senior consultant
and must be fully integrated into your proposal.

═══════════════════════════════════════════════════════════════════
      `.trim()
      : '';

    // Build complete prompt
    const prompt = DRAFT_PROMPT_TEMPLATE
      .replace('{userPrompt}', userPrompt)
      .replace('{clientName}', summary.clientName)
      .replace('{scope}', summary.scope)
      .replace('{budgetConstraints}', summary.budgetConstraints)
      .replace('{deliverables}', summary.keyDeliverables.join(', '))
      .replace('{visualContext}', visualContext)
      .replace('{ragContext}', ragContext.join('\n\n'))
      .replace('{criticalAnalysisSection}', criticalAnalysisSection);

    const result = await draftingModel.generateContent(prompt);
    const response = await result.response;
    let html = response.text();

    // Clean up markdown code blocks if present
    html = html.replace(/```html\n?/g, '').replace(/```\n?/g, '');

    // Wrap in basic HTML structure if not already wrapped
    if (!html.includes('<html')) {
      html = wrapInHtmlStructure(html);
    }

    console.log('[DraftGenerator] Successfully generated proposal');
    return html;
  } catch (error) {
    console.error('[DraftGenerator] Error:', error);
    console.warn('[DraftGenerator] Returning fallback proposal due to error');
    return generateFallbackProposal(userPrompt, summary, ragContext);
  }
}

/**
 * Wrap content in complete HTML document structure
 * @param content - HTML content to wrap
 * @returns Complete HTML document
 */
function wrapInHtmlStructure(content: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Project Proposal</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 p-8">
  <div class="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-12">
    ${content}
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate fallback proposal when API is unavailable
 * Creates a basic but professional proposal template
 * @param userPrompt - User's requirements
 * @param summary - Document summary
 * @param ragContext - Knowledge base context
 * @returns HTML proposal
 */
function generateFallbackProposal(
  userPrompt: string,
  summary: FileSummaryObject,
  ragContext: string[]
): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const content = `
    <div class="space-y-6">
      <!-- Header -->
      <div class="border-b-2 border-blue-600 pb-4">
        <h1 class="text-4xl font-bold text-gray-900">Project Proposal</h1>
        <p class="text-gray-500 mt-2">${today}</p>
      </div>

      <!-- Executive Summary -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Executive Summary</h2>
        <p class="text-gray-700 leading-relaxed mb-3">
          This proposal outlines our approach to ${userPrompt.toLowerCase()}.
          We have carefully reviewed ${summary.clientName}'s requirements and developed a comprehensive
          solution that addresses the key objectives while staying within the specified constraints.
        </p>
        <p class="text-gray-700 leading-relaxed">
          Our team brings extensive experience in delivering similar projects, and we are confident
          in our ability to meet and exceed expectations. This proposal details our understanding
          of the project scope, our proposed approach, deliverables, timeline, and investment.
        </p>
      </section>

      <!-- Business Need -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Business Need</h2>
        <p class="text-gray-700 leading-relaxed mb-3">
          ${summary.scope}
        </p>
        <p class="text-gray-700 leading-relaxed">
          Addressing this need will enable ${summary.clientName} to improve operational efficiency,
          reduce costs, and position the organization for future growth and success.
        </p>
      </section>

      <!-- Proposed Solution -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Proposed Solution & Approach</h2>
        <p class="text-gray-700 leading-relaxed mb-4">
          Our solution is designed to deliver maximum value while minimizing risk and disruption.
          We will leverage industry best practices and proven methodologies to ensure project success.
        </p>
        <div class="bg-blue-50 border-l-4 border-blue-600 p-4 mb-4">
          <h3 class="font-semibold text-gray-800 mb-2">Key Approach Elements:</h3>
          <ul class="list-disc list-inside text-gray-700 space-y-1">
            <li>Phased implementation to manage risk and ensure quality</li>
            <li>Continuous stakeholder engagement and communication</li>
            <li>Agile methodology with regular feedback loops</li>
            <li>Comprehensive testing and validation at each stage</li>
            <li>Knowledge transfer and training throughout the project</li>
          </ul>
        </div>
        ${ragContext.length > 0 ? `
        <div class="bg-gray-50 p-4 rounded-lg">
          <h3 class="font-semibold text-gray-800 mb-2">Leveraging Best Practices:</h3>
          <p class="text-gray-700 text-sm leading-relaxed">
            ${ragContext[0].split('\n')[0]}
          </p>
        </div>
        ` : ''}
      </section>

      <!-- Deliverables -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Key Deliverables</h2>
        <ul class="space-y-2">
          ${summary.keyDeliverables.map(deliverable => `
            <li class="flex items-start">
              <svg class="w-6 h-6 text-blue-600 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <span class="text-gray-700">${deliverable}</span>
            </li>
          `).join('')}
        </ul>
      </section>

      <!-- Timeline -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Project Timeline</h2>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse">
            <thead>
              <tr class="bg-gray-100">
                <th class="border border-gray-300 px-4 py-2 text-left">Phase</th>
                <th class="border border-gray-300 px-4 py-2 text-left">Duration</th>
                <th class="border border-gray-300 px-4 py-2 text-left">Key Activities</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="border border-gray-300 px-4 py-2">Discovery & Planning</td>
                <td class="border border-gray-300 px-4 py-2">2-3 weeks</td>
                <td class="border border-gray-300 px-4 py-2">Requirements gathering, solution design</td>
              </tr>
              <tr class="bg-gray-50">
                <td class="border border-gray-300 px-4 py-2">Implementation</td>
                <td class="border border-gray-300 px-4 py-2">6-8 weeks</td>
                <td class="border border-gray-300 px-4 py-2">Development, configuration, integration</td>
              </tr>
              <tr>
                <td class="border border-gray-300 px-4 py-2">Testing & Training</td>
                <td class="border border-gray-300 px-4 py-2">2-3 weeks</td>
                <td class="border border-gray-300 px-4 py-2">UAT, training, documentation</td>
              </tr>
              <tr class="bg-gray-50">
                <td class="border border-gray-300 px-4 py-2">Go-Live & Support</td>
                <td class="border border-gray-300 px-4 py-2">1-2 weeks</td>
                <td class="border border-gray-300 px-4 py-2">Deployment, stabilization, handoff</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Investment -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Investment</h2>
        <p class="text-gray-700 leading-relaxed mb-4">
          Budget Range: ${summary.budgetConstraints}
        </p>
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 class="font-semibold text-gray-800 mb-3">Pricing includes:</h3>
          <ul class="list-disc list-inside text-gray-700 space-y-1">
            <li>All deliverables outlined in this proposal</li>
            <li>Project management and coordination</li>
            <li>Testing and quality assurance</li>
            <li>User training and documentation</li>
            <li>Post-launch support period</li>
          </ul>
        </div>
      </section>

      <!-- Next Steps -->
      <section>
        <h2 class="text-2xl font-semibold text-gray-800 mb-3">Next Steps</h2>
        <ol class="list-decimal list-inside text-gray-700 space-y-2">
          <li>Review this proposal and provide feedback</li>
          <li>Schedule a meeting to discuss details and answer questions</li>
          <li>Finalize scope, timeline, and pricing</li>
          <li>Execute statement of work and project agreement</li>
          <li>Kick off project with discovery phase</li>
        </ol>
      </section>

      <!-- Footer -->
      <div class="mt-12 pt-6 border-t border-gray-300">
        <p class="text-sm text-gray-500 text-center">
          Generated by Proposal Generator | ${today}
        </p>
        ${!isApiConfigured() ? `
        <p class="text-xs text-orange-600 text-center mt-2">
          Note: This is a template proposal. Configure GEMINI_API_KEY for AI-generated proposals.
        </p>
        ` : ''}
      </div>
    </div>
  `;

  return wrapInHtmlStructure(content);
}
