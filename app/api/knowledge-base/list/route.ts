import { NextResponse } from 'next/server';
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
 * List all documents in knowledge base
 *
 * GET /api/knowledge-base/list
 * Returns: { documents: KnowledgeBaseDocument[] }
 */
export async function GET() {
  try {
    // Ensure directory exists
    try {
      await fs.access(KNOWLEDGE_BASE_DIR);
    } catch {
      await fs.mkdir(KNOWLEDGE_BASE_DIR, { recursive: true });
      // Create empty metadata file
      await fs.writeFile(METADATA_FILE, JSON.stringify({ documents: [] }, null, 2));
    }

    // Read metadata file
    let metadata: { documents: KnowledgeBaseDocument[] };
    try {
      const metadataContent = await fs.readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(metadataContent);
    } catch {
      // If metadata file doesn't exist or is invalid, create it
      metadata = { documents: [] };
      await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));
    }

    console.log(`[KB List API] Returning ${metadata.documents.length} documents`);

    return NextResponse.json({
      success: true,
      documents: metadata.documents,
      count: metadata.documents.length
    });

  } catch (error) {
    console.error('[KB List API] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to list knowledge base documents',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
