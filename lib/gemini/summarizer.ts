import { summarizationModel, isApiConfigured, checkApiConfig } from './client';
import { FileSummaryObject } from '@/types/proposal';

const SUMMARIZATION_PROMPT = `
You are an expert business analyst. Analyze the provided documents and extract key information.

The documents may include:
- Text content (paragraphs, lists, headings)
- Visual elements marked as [IMAGE:...], [CHART:...], [TABLE:...], [DIAGRAM:...]

Extract the following information:
1. Client Name (if mentioned, otherwise "Not specified")
2. Project Scope (brief description of the project, including insights from visuals)
3. Budget Constraints (any budget or cost information mentioned, including data from charts)
4. Key Deliverables (list of main deliverables or outcomes expected)
5. Visual Elements (list any important charts, diagrams, or images mentioned)

Provide your response in the following JSON format:
{
  "clientName": "string",
  "scope": "string",
  "budgetConstraints": "string",
  "keyDeliverables": ["string", "string", ...],
  "visualElements": ["description of important charts/images", ...]
}

Documents:
`;

/**
 * Summarize documents using Gemini API
 * Extracts key information including visual content
 * @param combinedText - Combined text from all uploaded documents
 * @returns Structured summary object
 */
export async function summarizeDocuments(combinedText: string): Promise<FileSummaryObject> {
  checkApiConfig();

  // Return mock data if using placeholder
  if (!isApiConfigured()) {
    console.warn('[Summarizer] Using placeholder API - returning mock summary');
    return getMockSummary(combinedText);
  }

  try {
    const prompt = SUMMARIZATION_PROMPT + combinedText;

    const result = await summarizationModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse JSON response
    const summary: FileSummaryObject = JSON.parse(text);

    // Validate required fields
    if (!summary.clientName || !summary.scope) {
      throw new Error('Incomplete summary generated - missing required fields');
    }

    // Ensure arrays exist
    if (!summary.keyDeliverables) {
      summary.keyDeliverables = [];
    }
    if (!summary.visualElements) {
      summary.visualElements = [];
    }

    console.log('[Summarizer] Successfully generated summary');
    return summary;
  } catch (error) {
    console.error('[Summarizer] Error:', error);

    // Return mock summary as fallback
    console.warn('[Summarizer] Returning mock summary due to error');
    return getMockSummary(combinedText);
  }
}

/**
 * Generate mock summary for placeholder/fallback mode
 * @param combinedText - Original text (used to extract some basic info)
 * @returns Mock summary object
 */
function getMockSummary(combinedText: string): FileSummaryObject {
  // Try to extract some basic info from the text
  const hasChart = combinedText.includes('[CHART:') || combinedText.includes('budget') || combinedText.includes('cost');
  const hasDiagram = combinedText.includes('[DIAGRAM:') || combinedText.includes('timeline') || combinedText.includes('schedule');

  const visualElements: string[] = [];
  if (hasChart) visualElements.push('Budget breakdown chart showing project costs');
  if (hasDiagram) visualElements.push('Project timeline diagram with key milestones');

  return {
    clientName: 'Sample Client Corp',
    scope: 'Technology implementation project including system integration, data migration, and user training. ' +
           'The project aims to modernize infrastructure and improve operational efficiency.',
    budgetConstraints: '$500,000 - $750,000 budget range with flexible payment terms over 12 months',
    keyDeliverables: [
      'Complete system architecture and design documentation',
      'Integrated platform with all required modules',
      'Data migration and validation completed',
      'User training program and documentation',
      'Post-launch support for 90 days'
    ],
    visualElements
  };
}
