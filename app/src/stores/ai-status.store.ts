import { create } from "zustand";

export type AIStatus = "idle" | "analyzing" | "generating";

export interface AIStatusState {
  status: AIStatus;
  // True when waiting for server/network; used for pulse animation
  pulse: boolean;
  // Optional short label for current operation (e.g., "Grammar", "Summarize")
  currentAction?: string;

  // Actions
  setStatus: (status: AIStatus) => void;
  setPulse: (pulse: boolean) => void;
  startAnalyzing: (action?: string) => void;
  startGenerating: (action?: string) => void;
  finish: () => void;
  reset: () => void;
}

export const useAIStatusStore = create<AIStatusState>((set) => ({
  status: "idle",
  pulse: false,
  currentAction: undefined,

  setStatus: (status) => set({ status }),
  setPulse: (pulse) => set({ pulse }),
  startAnalyzing: (action) => set({ status: "analyzing", pulse: true, currentAction: action }),
  startGenerating: (action) => set({ status: "generating", pulse: true, currentAction: action }),
  finish: () => set({ status: "idle", pulse: false, currentAction: undefined }),
  reset: () => set({ status: "idle", pulse: false, currentAction: undefined }),
}));