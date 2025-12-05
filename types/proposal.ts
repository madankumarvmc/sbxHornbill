// Proposal Generator Type Definitions

export interface FileSummaryObject {
  clientName: string;
  scope: string;
  budgetConstraints: string;
  keyDeliverables: string[];
  visualElements?: string[]; // Descriptions of charts/images found
}

export interface ProposalGenerationRequest {
  files: File[];
  prompt: string;
  userId?: string;
  useVision?: boolean; // Force vision mode
}

export interface ProposalGenerationResponse {
  success: boolean;
  data?: {
    summary: FileSummaryObject;
    ragContext: string[];
    styledHtml: string;
    processingTime: number;
    parsingMethod?: 'vision' | 'library'; // Track which method was used
  };
  error?: string;
}

export type GenerationStep = 'uploading' | 'summarizing' | 'retrieving' | 'analyzing' | 'generating' | 'complete';

export interface ProgressState {
  step: 1 | 2 | 3 | 4 | 5 | 'complete' | 'error';
  message: string;
  progress: number; // 0-100
}

export interface KnowledgeBaseDocument {
  id: string;
  filename: string;
  uploadedAt: string;
  size: number;
  type: string;
  content?: string; // Parsed text content
}

export type FileType = 'pdf' | 'docx' | 'txt' | 'image';

export interface ParsedFile {
  filename: string;
  type: FileType;
  content: string;
  size: number;
  hasVisuals?: boolean; // Flag if images/charts detected
  parsingMethod?: 'vision' | 'library';
}
