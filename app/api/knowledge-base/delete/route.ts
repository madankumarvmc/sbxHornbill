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
 * Delete document from knowledge base
 *
 * DELETE /api/knowledge-base/delete
 * Body: { id: string }
 * Returns: { deleted: boolean }
 */
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    // Validation
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    console.log(`[KB Delete API] Deleting document: ${id}`);

    // Read metadata
    let metadata: { documents: KnowledgeBaseDocument[] };
    try {
      const metadataContent = await fs.readFile(METADATA_FILE, 'utf-8');
      metadata = JSON.parse(metadataContent);
    } catch {
      return NextResponse.json(
        { error: 'Knowledge base not found' },
        { status: 404 }
      );
    }

    // Find document
    const documentIndex = metadata.documents.findIndex(doc => doc.id === id);
    if (documentIndex === -1) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    const document = metadata.documents[documentIndex];

    // Delete files
    try {
      // Delete content file
      const contentPath = path.join(KNOWLEDGE_BASE_DIR, `${id}.txt`);
      await fs.unlink(contentPath).catch(() => {}); // Ignore if doesn't exist

      // Delete original file - find file with this ID prefix
      const files = await fs.readdir(KNOWLEDGE_BASE_DIR);
      const originalFile = files.find(f => f.startsWith(`${id}_`));
      if (originalFile) {
        const originalPath = path.join(KNOWLEDGE_BASE_DIR, originalFile);
        await fs.unlink(originalPath).catch(() => {});
      }
    } catch (error) {
      console.error('[KB Delete API] Error deleting files:', error);
      // Continue anyway to remove from metadata
    }

    // Remove from metadata
    metadata.documents.splice(documentIndex, 1);
    await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2));

    console.log(`[KB Delete API] Successfully deleted: ${document.filename}`);

    return NextResponse.json({
      success: true,
      deleted: true,
      document: {
        id: document.id,
        filename: document.filename
      }
    });

  } catch (error) {
    console.error('[KB Delete API] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete document',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
