import { useEffect, useRef, useState, useCallback } from 'react';
import { ProgressEvent, ProgressState, ProgressStep } from '@/types/progressEvents';

interface UseServerSentEventsOptions {
  onComplete?: (data: any) => void;
  onError?: (error: string) => void;
}

/**
 * Hook for connecting to SSE endpoint and tracking progress
 */
export function useServerSentEvents(options: UseServerSentEventsOptions = {}) {
  const [progressState, setProgressState] = useState<ProgressState>({
    currentStep: null,
    steps: {},
    logs: [],
    error: null,
    isComplete: false,
    totalDuration: 0
  });

  const eventSourceRef = useRef<EventSource | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  /**
   * Handle incoming progress event
   */
  const handleEvent = useCallback((event: ProgressEvent) => {
    setProgressState(prevState => {
      const newState = { ...prevState };

      switch (event.type) {
        case 'step_start':
          newState.currentStep = event.step;
          newState.steps[event.step] = {
            status: 'active',
            progress: 0,
            message: event.message,
            startTime: event.timestamp
          };
          break;

        case 'step_progress':
          if (newState.steps[event.step]) {
            newState.steps[event.step] = {
              ...newState.steps[event.step],
              progress: event.progress,
              message: event.message
            };
          }
          break;

        case 'step_complete':
          if (newState.steps[event.step]) {
            newState.steps[event.step] = {
              ...newState.steps[event.step],
              status: 'complete',
              progress: 100,
              message: event.message,
              duration: event.duration
            };
          }
          break;

        case 'log':
          newState.logs.push({
            timestamp: event.timestamp,
            level: event.level,
            message: event.message,
            details: event.details
          });
          // Keep only last 100 logs
          if (newState.logs.length > 100) {
            newState.logs = newState.logs.slice(-100);
          }
          break;

        case 'error':
          newState.error = event.error;
          if (newState.steps[event.step]) {
            newState.steps[event.step].status = 'error';
          }
          if (options.onError) {
            options.onError(event.error);
          }
          break;

        case 'complete':
          newState.isComplete = true;
          newState.totalDuration = event.totalDuration;
          newState.result = event.data;
          newState.currentStep = 'complete';
          if (options.onComplete) {
            options.onComplete(event.data);
          }
          break;
      }

      return newState;
    });
  }, [options]);

  /**
   * Start SSE connection
   */
  const connect = useCallback(async (files: File[], userPrompt: string) => {
    // Prepare form data
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('userPrompt', userPrompt);

    try {
      // Send POST request to SSE endpoint
      const response = await fetch('/api/proposal/generate-stream', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to start generation');
      }

      // Create EventSource-like reader from response stream
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      setIsConnected(true);

      const decoder = new TextDecoder();
      let buffer = '';

      // Read stream
      const readStream = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              setIsConnected(false);
              break;
            }

            // Decode chunk and add to buffer
            buffer += decoder.decode(value, { stream: true });

            // Process complete messages (ending with \n\n)
            const messages = buffer.split('\n\n');
            buffer = messages.pop() || ''; // Keep incomplete message in buffer

            for (const message of messages) {
              if (message.trim().startsWith('data: ')) {
                try {
                  const eventData = JSON.parse(message.replace('data: ', ''));
                  handleEvent(eventData as ProgressEvent);
                } catch (e) {
                  console.error('[SSE] Failed to parse event:', e);
                }
              }
            }
          }
        } catch (error) {
          console.error('[SSE] Stream reading error:', error);
          setIsConnected(false);
          setProgressState(prev => ({
            ...prev,
            error: error instanceof Error ? error.message : 'Stream error'
          }));
        }
      };

      readStream();

    } catch (error) {
      console.error('[SSE] Connection error:', error);
      setIsConnected(false);
      setProgressState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Connection failed'
      }));
    }
  }, [handleEvent]);

  /**
   * Disconnect SSE
   */
  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    }
  }, []);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    disconnect();
    setProgressState({
      currentStep: null,
      steps: {},
      logs: [],
      error: null,
      isComplete: false,
      totalDuration: 0
    });
  }, [disconnect]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    progressState,
    isConnected,
    connect,
    disconnect,
    reset
  };
}
