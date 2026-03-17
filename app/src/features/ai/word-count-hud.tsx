import { useTextAnalytics } from "./use-text-analytics";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, Progress } from "@/components/ui";
import { 
  FileText, 
  Clock, 
  BarChart3, 
  Target,
  TrendingUp,
  CheckCircle,
  Loader2,
  AlertCircle
} from "lucide-react";

interface WordCountHUDProps {
  text: string;
  enabled?: boolean;
}

export default function WordCountHUD({ text, enabled = true }: WordCountHUDProps) {
  const { analytics, progress, isLoading, error } = useTextAnalytics(text, {
    debounceMs: 200,
    enableRealTimeUpdates: true
  });

  if (!enabled || (!analytics && !isLoading)) {
    return null;
  }

  if (error) {
    return (
      <Card className="fixed bottom-4 right-4 z-50 bg-red-50 border-red-200 shadow-lg max-w-[280px] sm:max-w-xs">
        <CardContent className="p-2 sm:p-3">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle size={14} className="flex-shrink-0" />
            <span className="text-xs sm:text-sm truncate">Analytics error</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading && !analytics) {
    return (
      <Card className="fixed bottom-4 right-4 z-50 bg-background/95 backdrop-blur-sm border shadow-lg max-w-[280px] sm:max-w-xs">
        <CardContent className="p-2 sm:p-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 size={14} className="animate-spin flex-shrink-0" />
            <span className="text-xs sm:text-sm">Loading...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics || !progress) {
    return null;
  }

  const formatReadingTime = (minutes: number, seconds: number): string => {
    if (minutes === 0 && seconds === 0) return "0s";
    if (minutes === 0) return `${seconds}s`;
    if (seconds === 0) return `${minutes}m`;
    return `${minutes}m ${seconds}s`;
  };

  const getReadabilityColor = (score: number): string => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getGradeColor = (grade: number): string => {
    if (grade <= 8) return "text-green-600";
    if (grade <= 12) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <Card className={`fixed bottom-4 right-4 z-50 bg-background/95 backdrop-blur-sm border shadow-lg transition-all duration-300 max-w-[280px] sm:max-w-xs ${isLoading ? "opacity-75" : ""}`}>
      <CardContent className="p-2 sm:p-3">
        <div className="space-y-2 sm:space-y-3">
          {/* Header with loading indicator */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 sm:gap-2">
              <FileText size={14} className="text-muted-foreground flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">Writing Stats</span>
            </div>
            {isLoading && (
              <div className="flex items-center gap-1" aria-live="polite" aria-atomic="true">
                <Loader2 size={12} className="animate-spin text-muted-foreground" />
                <Badge variant="outline" className="text-[10px] sm:text-xs animate-pulse">
                  AI analyzing
                </Badge>
              </div>
            )}
          </div>

          {/* Primary Metrics - Always visible */}
          <div className="grid grid-cols-3 gap-1 sm:gap-2 text-center">
            <div className="flex flex-col">
              <div className="text-sm sm:text-lg font-bold text-foreground">
                {analytics.wordCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground">words</div>
            </div>
            
            <div className="flex flex-col">
              <div className="text-sm sm:text-lg font-bold text-foreground">
                {formatReadingTime(analytics.readingTimeMinutes, analytics.readingTimeSeconds)}
              </div>
              <div className="text-xs text-muted-foreground">read</div>
            </div>
            
            <div className="flex flex-col">
              <div className={`text-sm sm:text-lg font-bold ${getReadabilityColor(analytics.fleschReadingEase)}`}>
                {analytics.fleschReadingEase}
              </div>
              <div className="text-xs text-muted-foreground">ease</div>
            </div>
          </div>

          {/* Secondary Metrics - Collapsible on very small screens */}
          <div className="grid grid-cols-2 gap-1 sm:gap-2 text-xs border-t pt-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Characters</span>
              <span className="font-medium">{analytics.characterCount.toLocaleString()}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Sentences</span>
              <span className="font-medium">{analytics.sentenceCount}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Grade</span>
              <span className={`font-medium ${getGradeColor(analytics.fleschKincaidGrade)}`}>
                {analytics.fleschKincaidGrade}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Fog</span>
              <span className="font-medium">{analytics.gunningFogIndex}</span>
            </div>
          </div>

          {/* Progress Indicators */}
          <div className="space-y-2 border-t pt-2">
            {/* Daily Goal Progress */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1">
                  <Target size={12} className="text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground">Daily Goal</span>
                  {progress.goalCompleted && (
                    <CheckCircle size={10} className="text-green-600" />
                  )}
                </div>
                <span className={`font-medium ${progress.goalCompleted ? "text-green-600" : ""}`}>
                  {progress.dailyWordCount}/{progress.dailyGoal}
                </span>
              </div>
              <Progress 
                value={progress.goalProgress} 
                className={`h-1.5 transition-all duration-500 ${progress.goalCompleted ? "bg-green-100" : ""}`}
              />
            </div>

            {/* Weekly Progress - Compact */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1">
                <TrendingUp size={12} className="text-muted-foreground flex-shrink-0" />
                <span className="text-muted-foreground">This Week</span>
              </div>
              <span className="font-medium">{progress.weeklyWordCount.toLocaleString()}</span>
            </div>
          </div>

          {/* Goal completion badge */}
          {progress.goalCompleted && (
            <div className="flex justify-center pt-1">
              <Badge variant="default" className="text-xs px-2 py-1 bg-green-100 text-green-800 animate-pulse">
                🎉 Goal Complete!
              </Badge>
            </div>
          )}

          {/* Real-time indicator */}
          <div className="text-xs text-muted-foreground text-center opacity-75">
            📊 Live updates
          </div>
        </div>
      </CardContent>
    </Card>
  );
}