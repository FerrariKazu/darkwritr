import { toast } from "sonner";
import { Info, CheckCircle, AlertCircle } from "lucide-react";
import { ReactNode } from "react";

export type AIToastKind = "info" | "success" | "error";

export interface AIToastOptions {
  duration?: number; // ms
  details?: ReactNode;
}

function renderContent(message: string, details?: ReactNode) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm font-medium">{message}</div>
      {details && (
        <details className="text-xs opacity-80">
          <summary className="cursor-pointer">Details</summary>
          <div className="mt-1 break-words">{details}</div>
        </details>
      )}
    </div>
  );
}

export function showAIToast(kind: AIToastKind, message: string, opts?: AIToastOptions) {
  const icon = kind === "success" ? <CheckCircle className="h-4 w-4" /> : kind === "error" ? <AlertCircle className="h-4 w-4" /> : <Info className="h-4 w-4" />;
  const duration = opts?.duration ?? 5000;
  const node = renderContent(message, opts?.details);
  switch (kind) {
    case "success":
      return toast.success(node, { duration, icon });
    case "error":
      return toast.error(node, { duration, icon });
    default:
      return toast(node, { duration, icon });
  }
}

export const AIToastMessages = {
  analyzingReadability: "Analyzing readability...",
  grammarRunning: "Grammar check running...",
  suggestionsReady: "Suggestions ready",
  paraphraseDone: "Text paraphrased",
  summaryInserted: (level: string) => `Text summarized (${level})`,
  expandDone: "Text expanded",
  generateDone: "Generated text inserted",
  failure: "Failed to process AI request",
};