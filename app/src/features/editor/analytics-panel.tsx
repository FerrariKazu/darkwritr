import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  BarChart3, 
  BookOpen, 
  FileText, 
  TrendingUp,
  Target,
  X
} from "lucide-react";
import WritingAnalyticsPanel from "../ai/writing-analytics-panel";
import { useCurrentEditor } from "@tiptap/react";
import { cn } from "@/lib/utils";

interface AnalyticsPanelProps {
  className?: string;
}

export default function AnalyticsPanel({ className }: AnalyticsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { editor } = useCurrentEditor();
  const editorText = editor?.getText() || "";

  // Interpret Flesch Reading Ease score
  const getReadingEaseLabel = (score: number): string => {
    if (score >= 90) return "Very Easy";
    if (score >= 80) return "Easy";
    if (score >= 70) return "Fairly Easy";
    if (score >= 60) return "Standard";
    if (score >= 50) return "Fairly Difficult";
    if (score >= 30) return "Difficult";
    return "Very Difficult";
  };

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        className={cn("fixed bottom-4 left-4 z-10 flex items-center gap-2", className)}
        onClick={() => setIsOpen(true)}
      >
        <BarChart3 size={16} />
        Analytics
      </Button>
    );
  }

  return (
    <div className={cn("fixed bottom-4 left-4 z-50 w-80 bg-background border border-border rounded-lg shadow-lg", className)}>
      <div className="flex items-center justify-between p-3 border-b border-border">
        <h3 className="font-medium flex items-center gap-2">
          <BarChart3 size={16} />
          Writing Analytics
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
        >
          <X size={16} />
        </Button>
      </div>
      
      <div className="max-h-96 overflow-y-auto">
        <WritingAnalyticsPanel text={editorText} />
      </div>
    </div>
  );
}