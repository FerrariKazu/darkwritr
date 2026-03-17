/* @refresh reset */
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { getWritingAnalytics, getWritingProgress, updateWritingProgress, type ReadabilityMetrics } from "./writing-analytics";

interface UseTextAnalyticsOptions {
  debounceMs?: number;
  enableRealTimeUpdates?: boolean;
  onError?: (error: Error) => void;
}

interface TextAnalyticsState {
  analytics: ReadabilityMetrics | null;
  progress: ReturnType<typeof getWritingProgress> | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

/**
 * Custom hook for real-time text analytics with performance optimization
 * Provides debounced updates, error handling, and loading states
 */
export function useTextAnalytics(
  text: string, 
  options: UseTextAnalyticsOptions = {}
): TextAnalyticsState {
  const {
    debounceMs = 300,
    enableRealTimeUpdates = true,
    onError
  } = options;

  const [state, setState] = useState<TextAnalyticsState>({
    analytics: null,
    progress: null,
    isLoading: false,
    error: null,
    lastUpdated: null
  });

  // Keep latest onError in a ref to avoid re-creating callbacks every render
  const onErrorRef = useRef<typeof onError>(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Debounced text processing
  const [debouncedText, setDebouncedText] = useState(text);

  useEffect(() => {
    if (!enableRealTimeUpdates) return;

    const timer = setTimeout(() => {
      setDebouncedText(text);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [text, debounceMs, enableRealTimeUpdates]);

  // Memoized analytics calculation to prevent unnecessary recalculations
  const calculateAnalytics = useCallback(async (inputText: string) => {
    if (!inputText.trim()) {
      setState(prev => ({
        ...prev,
        analytics: null,
        progress: null,
        isLoading: false,
        error: null,
        lastUpdated: new Date()
      }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Use requestIdleCallback for better performance if available
      const processAnalytics = () => {
        const analyticsResult = getWritingAnalytics(inputText);
        
        // Update writing progress with current word count
        updateWritingProgress(analyticsResult.wordCount);
        const progressResult = getWritingProgress();

        setState(prev => ({
          ...prev,
          analytics: analyticsResult,
          progress: progressResult,
          isLoading: false,
          error: null,
          lastUpdated: new Date()
        }));
      };

      if ('requestIdleCallback' in window) {
        requestIdleCallback(processAnalytics, { timeout: 1000 });
      } else {
        // Fallback for browsers without requestIdleCallback
        setTimeout(processAnalytics, 0);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Analytics calculation failed';
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
        lastUpdated: new Date()
      }));

      if (onErrorRef.current && error instanceof Error) {
        onErrorRef.current(error);
      }
    }
  // Make this callback stable across renders; use onErrorRef inside instead
  }, []);

  // Process analytics when debounced text changes
  useEffect(() => {
    calculateAnalytics(debouncedText);
  }, [debouncedText]);

  // Memoized return value to prevent unnecessary re-renders
  return useMemo(() => state, [state]);
}

/**
 * Lightweight hook for basic word count with minimal overhead
 * Useful for components that only need word count without full analytics
 */
export function useWordCount(text: string): {
  wordCount: number;
  characterCount: number;
  isLoading: boolean;
} {
  const [counts, setCounts] = useState({
    wordCount: 0,
    characterCount: 0,
    isLoading: false
  });

  useEffect(() => {
    setCounts(prev => ({ ...prev, isLoading: true }));

    const timer = setTimeout(() => {
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const characters = text.length;

      setCounts({
        wordCount: words,
        characterCount: characters,
        isLoading: false
      });
    }, 100); // Shorter debounce for basic counts

    return () => clearTimeout(timer);
  }, [text]);

  return counts;
}

/**
 * Hook for progress tracking with goal management
 */
export function useWritingProgress() {
  const [progress, setProgress] = useState(() => getWritingProgress());

  const updateProgress = useCallback((wordCount: number) => {
    updateWritingProgress(wordCount);
    setProgress(getWritingProgress());
  }, []);

  const refreshProgress = useCallback(() => {
    setProgress(getWritingProgress());
  }, []);

  return {
    progress,
    updateProgress,
    refreshProgress
  };
}

/**
 * Performance monitoring hook for analytics
 */
export function useAnalyticsPerformance() {
  const [metrics, setMetrics] = useState({
    averageCalculationTime: 0,
    totalCalculations: 0,
    lastCalculationTime: 0
  });

  const measurePerformance = useCallback((fn: () => void) => {
    const startTime = performance.now();
    fn();
    const endTime = performance.now();
    const calculationTime = endTime - startTime;

    setMetrics(prev => ({
      averageCalculationTime: (prev.averageCalculationTime * prev.totalCalculations + calculationTime) / (prev.totalCalculations + 1),
      totalCalculations: prev.totalCalculations + 1,
      lastCalculationTime: calculationTime
    }));
  }, []);

  return { metrics, measurePerformance };
}