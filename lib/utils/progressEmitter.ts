/**
 * Progress Emitter Utility
 *
 * Provides a type-safe way to emit progress events during proposal generation.
 * Events are sent to a TransformStream that can be consumed by SSE endpoint.
 */

import {
  ProgressEvent,
  ProgressStep,
  LogLevel,
  StepStartEvent,
  StepProgressEvent,
  StepCompleteEvent,
  LogEvent,
  ErrorEvent,
  CompleteEvent
} from '@/types/progressEvents';

export class ProgressEmitter {
  private encoder = new TextEncoder();
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private stepStartTimes: Map<ProgressStep, number> = new Map();

  constructor(writer: WritableStreamDefaultWriter<Uint8Array>) {
    this.writer = writer;
  }

  /**
   * Emit a progress event to the stream
   */
  private async emit(event: ProgressEvent): Promise<void> {
    try {
      const message = `data: ${JSON.stringify(event)}\n\n`;
      await this.writer.write(this.encoder.encode(message));
    } catch (error) {
      console.error('[ProgressEmitter] Failed to emit event:', error);
    }
  }

  /**
   * Emit step start event
   */
  async stepStart(step: ProgressStep, message: string): Promise<void> {
    this.stepStartTimes.set(step, Date.now());

    const event: StepStartEvent = {
      type: 'step_start',
      step,
      message,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Emit step progress event
   */
  async stepProgress(
    step: ProgressStep,
    progress: number,
    message: string,
    details?: Record<string, any>
  ): Promise<void> {
    const event: StepProgressEvent = {
      type: 'step_progress',
      step,
      progress: Math.min(100, Math.max(0, progress)),
      message,
      details,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Emit step complete event
   */
  async stepComplete(step: ProgressStep, message: string, data?: any): Promise<void> {
    const startTime = this.stepStartTimes.get(step);
    const duration = startTime ? Date.now() - startTime : 0;

    const event: StepCompleteEvent = {
      type: 'step_complete',
      step,
      duration,
      message,
      data,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Emit log event
   */
  async log(level: LogLevel, message: string, details?: Record<string, any>): Promise<void> {
    const event: LogEvent = {
      type: 'log',
      level,
      message,
      details,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Emit error event
   */
  async error(step: ProgressStep, message: string, error: string): Promise<void> {
    const event: ErrorEvent = {
      type: 'error',
      step,
      message,
      error,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Emit completion event with final results
   */
  async complete(
    totalDuration: number,
    data: CompleteEvent['data']
  ): Promise<void> {
    const event: CompleteEvent = {
      type: 'complete',
      totalDuration,
      message: 'Proposal generation complete!',
      data,
      timestamp: Date.now()
    };

    await this.emit(event);
  }

  /**
   * Close the stream
   */
  async close(): Promise<void> {
    try {
      await this.writer.close();
    } catch (error) {
      // Stream might already be closed
      console.error('[ProgressEmitter] Error closing stream:', error);
    }
  }
}

/**
 * Create a TransformStream for SSE
 */
export function createProgressStream(): {
  stream: ReadableStream<Uint8Array>;
  emitter: ProgressEmitter;
} {
  const { readable, writable } = new TransformStream<Uint8Array>();
  const writer = writable.getWriter();
  const emitter = new ProgressEmitter(writer);

  return { stream: readable, emitter };
}
