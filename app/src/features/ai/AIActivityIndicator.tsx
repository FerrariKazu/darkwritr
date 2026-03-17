import { useAIStatusStore } from "@/stores/ai-status.store";
import { Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AIActivityIndicator() {
  const { status, pulse, currentAction } = useAIStatusStore();

  const label = status === "idle" ? "Idle" : status === "analyzing" ? "Analyzing" : "Generating";

  const styles = {
    idle: "bg-muted text-muted-foreground border-muted-foreground/30",
    analyzing: "bg-blue-500/15 text-blue-700 border-blue-500/30",
    generating: "bg-green-500/15 text-green-700 border-green-500/30",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full border",
        styles[status]
      )}
      role="status"
      aria-live="polite"
      aria-label={`AI status: ${label}${currentAction ? ` (${currentAction})` : ""}`}
      title={`AI ${label}${currentAction ? ` • ${currentAction}` : ""}`}
    >
      {status === "idle" && <span className="inline-block w-1.5 h-1.5 rounded-full bg-foreground/40" />}
      {status === "analyzing" && <Loader2 size={12} className={cn("", pulse && "animate-spin")} />}
      {status === "generating" && <Sparkles size={12} className={cn(pulse && "animate-pulse")} />}
      <span className="truncate">
        {label}
        {currentAction ? `: ${currentAction}` : ""}
      </span>
    </span>
  );
}