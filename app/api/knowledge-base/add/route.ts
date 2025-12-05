import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { parseFile } from '@/lib/parsers';
import { validateFiles } from '@/lib/utils/fileValidation';

export const runtime = 'nodejs';
export const maxDuration = 30;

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
 * Add document(s) to knowledge base
 *
 * POST /api/knowledge-base/add
 * Body: FormData with files[] and optional description
 * Returns: { added: KnowledgeBaseDocument[] }
 */
export async function POST(request: NextRequest) {
  try {
    // Parse form data
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const description = formData.get('description') as string | null;

    // Validation
    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'At least one file is required' },
        { status: 400 }
      );
    }

    const validation = validateFiles(files);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    console.log(`[KB Add API] Adding ${files.length} file(s) to knowledge base`);

    // Ensure directory exists
    try {
      await fs.access(KNOWLEDGE_BASE_DIR);
    } catch {
      await fs.mkdir(KNOWLEDGE_BASE_DIR, { recursive: true });
      await fs.writeFile(METADATA_FILE, JSON.stringify({ documents: [] }, null, 2));
    }

    // Read existing metadata
    let metadata: { documents: KnowledgeBaseDocument[] };
    try {
      const metadataContent = await fs.readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(metadataContent);
    } catch {
      metadata = { documents: [] };
    }

    // Process each file
    const addedDocuments: KnowledgeBaseDocument[] = [];

    for (const file of files) {
      const id = randomUUID();
      const uploadDate = new Date().toISOString();

      // Parse file to extract content (for future search indexing)
      const parsedFile = await parseFile(file);

      // Save file content
      const contentPath = path.join(KNOWLEDGE_BASE_DIR, `${id}.txt`);
      await fs.writeFile(contentPath, parsedFile.content, 'utf-8');

      // Save original file
      const originalPath = path.join(KNOWLEDGE_BASE_DIR, `${id}_${file.name}`);
      const arrayBuffer = await file.arrayBuffer();
      await fs.writeFile(originalPath, Buffer.from(arrayBuffer));

      // Add to metadata
      const document: KnowledgeBaseDocument = {
        id,
        filename: file.name,
        uploadDate,
        size: file.size,
        type: parsedFile.type,
        description: description || undefined
      };

      metadata.documents.push(document);
      addedDocuments.push(document);

      console.log(`[KB Add API] Added document: ${file.name} (${id})`);
    }

    // Save updated metadata
    await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));

    console.log(`[KB Add API] Successfully added ${addedDocuments.length} documents`);

    return NextResponse.json({
      success: true,
      added: addedDocuments,
      count: addedDocuments.length
    });

  } catch (error) {
    console.error('[KB Add API] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to add documents to knowledge base',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
