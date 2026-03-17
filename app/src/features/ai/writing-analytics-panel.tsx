import { useTextAnalytics } from "./use-text-analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Progress } from "@/components/ui";
import { 
  BarChart3, 
  BookOpen, 
  Clock, 
  FileText, 
  TrendingUp,
  Target,
  CheckCircle,
  AlertCircle,
  Info,
  Loader2
} from "lucide-react";

// Writing analytics panel properties
interface WritingAnalyticsPanelProps {
  // The text content to analyze
  text: string;
}

export default function WritingAnalyticsPanel({ text }: WritingAnalyticsPanelProps) {
  const { analytics, progress, isLoading, error, lastUpdated } = useTextAnalytics(text, {
    debounceMs: 300,
    enableRealTimeUpdates: true,
    onError: (error) => {
      console.error('Analytics error:', error);
    }
  });

  if (isLoading && !analytics) {
    return (
      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="animate-pulse flex items-center gap-2">
          <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
          <span className="text-sm sm:text-base">Analyzing text...</span>
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="flex items-center justify-center p-4 sm:p-8 text-red-500">
        <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 mr-2 flex-shrink-0" />
        <span className="text-sm sm:text-base">Error: {error}</span>
      </div>
    );
  }

  if (!analytics || !progress) {
    return (
      <div className="flex items-center justify-center p-4 sm:p-8 text-muted-foreground">
        <Info className="h-4 w-4 sm:h-5 sm:w-5 mr-2 flex-shrink-0" />
        <span className="text-sm sm:text-base">Start typing to see analytics...</span>
      </div>
    );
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
    <div className="space-y-3 sm:space-y-4 p-3 sm:p-4 max-w-full overflow-hidden">
      {/* Real-time indicator */}
      {lastUpdated && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            📊 <span className="hidden sm:inline">Real-time analytics</span>
            <span className="sm:hidden">Live analytics</span>
          </span>
          <div className="flex items-center gap-1">
            {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
            <span className="text-xs">Updated {lastUpdated.toLocaleTimeString()}</span>
          </div>
        </div>
      )}

      {/* Basic Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <FileText size={14} className="flex-shrink-0" />
              <span className="truncate">Words</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold truncate">{analytics.wordCount.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground truncate">{analytics.characterCount} characters</div>
          </CardContent>
        </Card>
        
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <Clock size={14} className="flex-shrink-0" />
              <span className="truncate">Read Time</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold truncate">
              {formatReadingTime(analytics.readingTimeMinutes, analytics.readingTimeSeconds)}
            </div>
            <div className="text-xs text-muted-foreground">@ 225 WPM</div>
          </CardContent>
        </Card>
        
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <BarChart3 size={14} className="flex-shrink-0" />
              <span className="truncate">Sentences</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold">{analytics.sentenceCount}</div>
            <div className="text-xs text-muted-foreground truncate">{analytics.averageWordsPerSentence} avg words</div>
          </CardContent>
        </Card>
        
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <BookOpen size={14} className="flex-shrink-0" />
              <span className="truncate">Paragraphs</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold">{analytics.paragraphCount}</div>
            <div className="text-xs text-muted-foreground truncate">{analytics.complexWords} complex words</div>
          </CardContent>
        </Card>
      </div>

      {/* Readability Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <BarChart3 size={14} className="flex-shrink-0" />
              <span className="truncate">Reading Ease</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className={`text-lg sm:text-2xl font-bold ${getReadabilityColor(analytics.fleschReadingEase)}`}>
              {analytics.fleschReadingEase}
            </div>
            <div className="text-xs text-muted-foreground line-clamp-2">
              {analytics.readabilityExplanation.fleschReadingEase}
            </div>
          </CardContent>
        </Card>
        
        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <Target size={14} className="flex-shrink-0" />
              <span className="truncate">Grade Level</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className={`text-lg sm:text-2xl font-bold ${getGradeColor(analytics.fleschKincaidGrade)}`}>
              {analytics.fleschKincaidGrade}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {analytics.gradeLevel.schoolYear}
            </div>
          </CardContent>
        </Card>

        <Card className={`${isLoading ? "opacity-75" : ""} min-w-0 sm:col-span-2 lg:col-span-1`}>
          <CardHeader className="p-2 sm:p-3">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2">
              <AlertCircle size={14} className="flex-shrink-0" />
              <span className="truncate">Fog Index</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-3 pt-0">
            <div className="text-lg sm:text-2xl font-bold">{analytics.gunningFogIndex}</div>
            <div className="text-xs text-muted-foreground line-clamp-2">
              {analytics.readabilityExplanation.gunningFogIndex}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Writing Progress */}
      <Card className={`${isLoading ? "opacity-75" : ""} min-w-0`}>
        <CardHeader className="p-2 sm:p-3">
          <CardTitle className="text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <div className="flex items-center gap-1 sm:gap-2">
              <TrendingUp size={14} className="flex-shrink-0" />
              <span>Writing Progress</span>
            </div>
            {progress.goalCompleted && (
              <Badge variant="default" className="text-xs px-2 py-1 bg-green-100 text-green-800 animate-pulse self-start sm:self-auto">
                <CheckCircle size={10} className="mr-1" />
                Goal Complete!
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-2 sm:p-3 pt-0">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs sm:text-sm">
                <span className="font-medium">Daily Goal ({progress.dailyGoal} words)</span>
                <span className={`${progress.goalCompleted ? "text-green-600 font-semibold" : ""} text-right`}>
                  {progress.dailyWordCount}/{progress.dailyGoal}
                </span>
              </div>
              <Progress 
                value={progress.goalProgress} 
                className={`h-2 transition-all duration-500 ${progress.goalCompleted ? "bg-green-100" : ""}`}
              />
              <div className="text-xs text-muted-foreground">
                {progress.goalProgress.toFixed(1)}% complete
                {progress.goalCompleted && " 🎉"}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2 sm:gap-4 text-xs sm:text-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="text-muted-foreground">This Week</span>
                <span className="font-medium">{progress.weeklyWordCount.toLocaleString()}</span>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="text-muted-foreground">This Month</span>
                <span className="font-medium">{progress.monthlyWordCount.toLocaleString()}</span>
              </div>
            </div>
            
            {progress.lastWritingSession && (
              <div className="text-xs text-muted-foreground">
                Last session: {progress.lastWritingSession.toLocaleString()}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      <div className="text-xs text-muted-foreground space-y-1 px-1">
        <p>📊 All metrics update in real-time as you write</p>
        <p>📖 Reading time based on 225 words per minute average</p>
        <p>🎯 Grade level uses Flesch-Kincaid formula</p>
        <p>⚡ Optimized for performance with smart debouncing</p>
      </div>
    </div>
  );
}