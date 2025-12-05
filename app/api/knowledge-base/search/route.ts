import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export const runtime = 'nodejs';

const KNOWLEDGE_BASE_DIR = path.join(process.cwd(), 'data', 'knowledge-base');
const METADATA_FILE = path.join(KNOWLEDGE_BASE_DIR, 'metadata.json');

interface KnowledgeBaseDocument {
  id: string;
  filename: string;
  uploadDate: string;
  size: number;
  type: string;
  description?: string;
}

/**
 * Search knowledge base documents
 * Simple text-based search for now (can be enhanced with vector search later)
 *
 * POST /api/knowledge-base/search
 * Body: { query: string }
 * Returns: { results: Array<{document, relevance, snippet}> }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;

    // Validation
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    console.log(`[KB Search API] Searching for: "${query}"`);

    // Read metadata
    let metadata: { documents: KnowledgeBaseDocument[] };
    try {
      const metadataContent = await fs.readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(metadataContent);
    } catch {
      return NextResponse.json({
        success: true,
        results: [],
        count: 0
      });
    }

    // Search through document contents
    const searchResults = [];
    const queryLower = query.toLowerCase();

    for (const document of metadata.documents) {
      try {
        // Read document content
        const contentPath = path.join(KNOWLEDGE_BASE_DIR, `${document.id}.txt`);
        const content = await fs.readFile(contentPath, 'utf-8');
        const contentLower = content.toLowerCase();

        // Simple relevance: count occurrences
        const occurrences = (contentLower.match(new RegExp(queryLower, 'g')) || []).length;

        if (occurrences > 0) {
          // Find snippet around first occurrence
          const firstIndex = contentLower.indexOf(queryLower);
          const snippetStart = Math.max(0, firstIndex - 100);
          const snippetEnd = Math.min(content.length, firstIndex + queryLower.length + 100);
          let snippet = content.substring(snippetStart, snippetEnd);

          // Add ellipsis
          if (snippetStart > 0) snippet = '...' + snippet;
          if (snippetEnd < content.length) snippet = snippet + '...';

          searchResults.push({
            document,
            relevance: occurrences,
            snippet
          });
        }
      } catch (error) {
        console.error(`[KB Search API] Error reading document ${document.id}:`, error);
        // Continue with other documents
      }
    }

    // Sort by relevance (descending)
    searchResults.sort((a, b) => b.relevance - a.relevance);

    console.log(`[KB Search API] Found ${searchResults.length} results`);

    return NextResponse.json({
      success: true,
      results: searchResults,
      count: searchResults.length
    });

  } catch (error) {
    console.error('[KB Search API] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to search knowledge base',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
