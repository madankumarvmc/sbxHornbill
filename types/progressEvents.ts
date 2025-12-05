/**
 * Progress Event Types for Real-Time Streaming
 *
 * These events are emitted by the backend during proposal generation
 * and streamed to the frontend via Server-Sent Events (SSE).
 */

export type ProgressStep =
  | 'uploading'
  | 'parsing'
  | 'summarizing'
  | 'retrieving'
  | 'analyzing'
  | 'generating'
  | 'complete';

export type LogLevel = 'info' | 'warning' | 'error' | 'success';

/**
 * Base event interface
 */
interface BaseProgressEvent {
  timestamp: number;
}

/**
 * Step started event
 */
export interface StepStartEvent extends BaseProgressEvent {
  type: 'step_start';
  step: ProgressStep;
  message: string;
}

/**
 * Step progress update event
 */
export interface StepProgressEvent extends BaseProgressEvent {
  type: 'step_progress';
  step: ProgressStep;
  progress: number; // 0-100
  message: string;
  details?: Record<string, any>;
}

/**
 * Step completed event
 */
export interface StepCompleteEvent extends BaseProgressEvent {
  type: 'step_complete';
  step: ProgressStep;
  duration: number; // milliseconds
  message: string;
  data?: any;
}

/**
 * Log event (for detailed view)
 */
export interface LogEvent extends BaseProgressEvent {
  type: 'log';
  level: LogLevel;
  message: string;
  details?: Record<string, any>;
}

/**
 * Error event
 */
export interface ErrorEvent extends BaseProgressEvent {
  type: 'error';
  step: ProgressStep;
  message: string;
  error: string;
}

/**
 * Final completion event
 */
export interface CompleteEvent extends BaseProgressEvent {
  type: 'complete';
  totalDuration: number;
  message: string;
  data: {
    proposalHtml: string;
    summary: any;
    criticalAnalysis?: any;
    metadata: any;
  };
}

/**
 * Union type of all progress events
 */
export type ProgressEvent =
  | StepStartEvent
  | StepProgressEvent
  | StepCompleteEvent
  | LogEvent
  | ErrorEvent
  | CompleteEvent;

/**
 * Progress state tracked by frontend
 */
export interface ProgressState {
  currentStep: ProgressStep | null;
  steps: {
    [key in ProgressStep]?: {
      status: 'pending' | 'active' | 'complete' | 'error';
      progress: number;
      message: string;
      duration?: number;
      startTime?: number;
    };
  };
  logs: Array<{
    timestamp: number;
    level: LogLevel;
    message: string;
    details?: Record<string, any>;
  }>;
  error: string | null;
  isComplete: boolean;
  totalDuration: number;
  result?: CompleteEvent['data'];
}
