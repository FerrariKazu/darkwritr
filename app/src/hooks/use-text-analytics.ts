import { useState, useEffect, useMemo } from "react";
import { getWritingAnalytics, ReadabilityMetrics } from "@/features/ai/writing-analytics";
import { useDebounce } from "use-debounce";

/**
 * Hook for real-time text analytics
 * Provides debounced analytics calculations to avoid performance issues
 */
export function useTextAnalytics(text: string, delay: number = 500) {
  const [analytics, setAnalytics] = useState<ReadabilityMetrics | null>(null);
  const [debouncedText] = useDebounce(text, delay);

  useEffect(() => {
    if (debouncedText !== undefined) {
      const metrics = getWritingAnalytics(debouncedText);
      setAnalytics(metrics);
    }
  }, [debouncedText]);

  // Calculate writing pace (words per minute)
  const writingPace = useMemo(() => {
    if (!analytics) return 0;
    
    // In a real implementation, this would track actual writing speed over time
    // For now, we'll just return a mock value based on word count
    return Math.min(200, Math.max(50, analytics.wordCount / 5));
  }, [analytics]);

  // Get writing difficulty level
  const difficultyLevel = useMemo(() => {
    if (!analytics) return "beginner";
    
    if (analytics.fleschReadingEase >= 70) return "beginner";
    if (analytics.fleschReadingEase >= 50) return "intermediate";
    if (analytics.fleschReadingEase >= 30) return "advanced";
    return "expert";
  }, [analytics]);

  return {
    analytics,
    writingPace,
    difficultyLevel,
    isLoading: debouncedText !== text
  };
}

export default useTextAnalytics;