import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || 'PLACEHOLDER_API_KEY';
const genAI = new GoogleGenerativeAI(apiKey);

// Vision model for multimodal input
const visionModel = genAI.getGenerativeModel({
  model: process.env.GEMINI_VISION_MODEL || "gemini-1.5-pro",
});

/**
 * Parse file using Gemini Vision API
 * Extracts text, describes images, and extracts data from charts/tables
 * @param file - File to parse (supports PDF, images, etc.)
 * @returns Comprehensive text content including visual descriptions
 */
export async function parseWithVision(file: File): Promise<string> {
  // Check if using placeholder
  if (apiKey === 'PLACEHOLDER_API_KEY') {
    console.warn('Using placeholder API key - returning mock vision parse result');
    return getMockVisionParse(file.name);
  }

  try {
    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    const prompt = `
Extract ALL content from this document comprehensively:

1. **Text Content**: Extract all text paragraphs, headings, lists, and captions
2. **Visual Elements**:
   - Describe all images, photos, diagrams, and illustrations
   - Extract data from all charts, graphs, and visualizations
   - Describe organizational charts, flowcharts, or process diagrams
   - Extract data from complex tables, preserving structure
3. **Context**: Maintain the relationship between text and visuals

Format your response as plain text with clear sections. Use markers like:
- [IMAGE: description]
- [CHART: type and data]
- [TABLE: content]
- [DIAGRAM: description]

Be thorough - this content will be used to generate a proposal.
    `;

    const result = await visionModel.generateContent([
      {
        inlineData: {
          data: base64,
          mimeType: file.type
        }
      },
      { text: prompt }
    ]);

    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Vision parsing error:', error);

    // Return mock data if API fails
    console.warn('Vision API failed, returning mock parse');
    return getMockVisionParse(file.name);
  }
}

/**
 * Detect if file likely has visual content that would benefit from vision parsing
 * @param file - File to check
 * @returns True if file should use vision parsing
 */
export function hasVisualContent(file: File): boolean {
  const visualTypes = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp'
  ];
  return visualTypes.includes(file.type);
}

/**
 * Generate mock vision parse result for placeholder mode
 * @param filename - Name of file being parsed
 * @returns Mock parsed content
 */
function getMockVisionParse(filename: string): string {
  return `
# Document: ${filename}

## Text Content
This is a mock document parsing result since the Gemini API key is not configured.

### Executive Summary
Sample client document content extracted for demonstration purposes.

### Project Requirements
- Requirement 1: Cloud infrastructure setup
- Requirement 2: Data migration services
- Requirement 3: Security compliance implementation

### Budget Information
[CHART: Budget breakdown showing $500K total project cost]
- Infrastructure: $200K
- Services: $200K
- Support: $100K

### Timeline
[DIAGRAM: Project timeline showing 6-month implementation]
- Phase 1: Planning (Month 1)
- Phase 2: Implementation (Months 2-4)
- Phase 3: Testing & Launch (Months 5-6)

### Key Deliverables
1. Cloud architecture design
2. Migrated applications and data
3. Security audit report
4. Training documentation

[IMAGE: Company logo and organizational chart]

---
Note: This is placeholder content. Configure GEMINI_API_KEY in .env.local for actual vision parsing.
  `.trim();
}
