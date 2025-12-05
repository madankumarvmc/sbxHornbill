import { searchFileSearchStore, SearchResult } from './fileSearchManager';
import { isFileSearchReady, checkApiConfig } from './client';

/**
 * Retrieves relevant context from knowledge base using Gemini File Search
 *
 * This function searches the File Search Store for relevant best practices,
 * templates, and guidance to help generate high-quality proposals.
 *
 * @param userPrompt - User's proposal requirements
 * @param scope - Project scope from summarization
 * @returns Array of relevant context strings from knowledge base
 */
export async function retrieveContext(
  userPrompt: string,
  scope: string
): Promise<string[]> {
  checkApiConfig();

  // Check if File Search is configured
  if (!isFileSearchReady()) {
    console.warn('[RAG] File Search not configured - returning mock context');
    console.warn('[RAG] Run "npm run setup-store" to enable real File Search');
    return getMockContext(userPrompt, scope);
  }

  try {
    // Build search query combining user prompt and scope
    const query = `
      User Requirements: ${userPrompt}

      Project Scope: ${scope}

      Find relevant best practices, templates, and guidance for creating a professional
      business proposal that addresses these requirements and scope. Include information
      about proposal structure, writing style, pricing strategies, risk mitigation,
      and success metrics.
    `.trim();

    console.log('[RAG] Querying File Search Store...');

    // Search the File Search Store
    const results: SearchResult[] = await searchFileSearchStore(query);

    if (!results || results.length === 0) {
      console.warn('[RAG] No results found - using mock context as fallback');
      return getMockContext(userPrompt, scope);
    }

    // Convert search results to context strings
    const context = results.map((result, index) => {
      const source = result.metadata?.fileName || 'Unknown source';
      const relevance = result.relevanceScore
        ? ` (relevance: ${(result.relevanceScore * 100).toFixed(1)}%)`
        : '';

      return `**Context ${index + 1}** (from: ${source}${relevance})\n${result.content}`;
    });

    console.log(`[RAG] ✓ Retrieved ${context.length} relevant chunks from File Search Store`);
    return context;

  } catch (error) {
    console.error('[RAG] Retrieval error:', error);
    console.warn('[RAG] Falling back to mock context');
    return getMockContext(userPrompt, scope);
  }
}

/**
 * Generate mock context for placeholder/fallback mode
 * Returns relevant best practices and templates
 * @param userPrompt - User's prompt (unused in mock)
 * @param scope - Project scope (unused in mock)
 * @returns Mock context array
 */
function getMockContext(userPrompt: string, scope: string): string[] {
  return [
    "**Best Practice: Proposal Structure**\nStart proposals with a clear executive summary that outlines the problem, solution, and expected outcomes in 2-3 paragraphs. Follow with detailed sections covering scope, approach, timeline, pricing, and next steps.",

    "**Template Section: Executive Summary**\nThe executive summary should address: (1) Client's business challenge, (2) Your proposed solution and unique approach, (3) Expected business impact and ROI, (4) Implementation timeline and key milestones. Keep it concise and focused on business value.",

    "**Pricing Strategy**\nPresent pricing in a tiered format (Good/Better/Best) to give clients options and demonstrate value at different investment levels. Include a clear breakdown of what's included at each tier and highlight the recommended option.",

    "**Risk Mitigation**\nAlways include a section on potential risks and how your team will address them proactively. Common risks include: scope creep, timeline delays, resource availability, technical challenges, and stakeholder alignment. Show your experience managing these.",

    "**Success Metrics & KPIs**\nDefine clear, measurable success criteria that align with the client's business objectives. Include both quantitative metrics (cost savings, time reduction, error rates) and qualitative measures (user satisfaction, process improvement).",

    "**Implementation Approach**\nOutline a phased implementation approach with clear milestones, deliverables, and decision points. Show how you'll minimize business disruption and ensure smooth transition. Include change management and training components.",

    "**Team & Expertise**\nHighlight relevant experience with similar projects, industries, or technologies. Include brief bios of key team members who will work on the project, emphasizing their qualifications and past successes."
  ];
}

/**
 * Check if RAG knowledge base is properly configured
 * @returns True if File Search Store is configured
 */
export function isKnowledgeBaseConfigured(): boolean {
  return isFileSearchReady();
}
