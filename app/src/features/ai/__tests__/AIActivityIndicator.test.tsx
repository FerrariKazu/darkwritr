import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";

let useAIStatusStore: any;
let AIActivityIndicator: any;

// Helper wrapper to ensure store resets between tests
function IndicatorUnderTest() {
  return <AIActivityIndicator />;
}

describe("AIActivityIndicator", () => {
  beforeEach(async () => {
    vi.unmock("zustand");
    const storeMod = await import("@/stores/ai-status.store");
    useAIStatusStore = storeMod.useAIStatusStore;
    const compMod = await import("@/features/ai/AIActivityIndicator");
    AIActivityIndicator = compMod.default;
    useAIStatusStore.setState({ status: "idle", pulse: false, currentAction: undefined });
  });

  it("shows Idle by default", () => {
    render(<IndicatorUnderTest />);
    expect(screen.getByText(/Idle/i)).toBeInTheDocument();
    const badge = screen.getByLabelText(/AI status: Idle/i);
    expect(badge).toBeInTheDocument();
  });

  it("renders Analyzing when store is analyzing", () => {
    useAIStatusStore.getState().startAnalyzing("Readability");
    render(<IndicatorUnderTest />);
    expect(screen.getByText(/Analyzing/i)).toBeInTheDocument();
    const badge = screen.getByLabelText(/AI status: Analyzing/i);
    expect(badge).toBeInTheDocument();
  });

  it("renders Generating when store is generating", () => {
    useAIStatusStore.getState().startGenerating("Suggestions");
    render(<IndicatorUnderTest />);
    expect(screen.getByText(/Generating/i)).toBeInTheDocument();
    const badge = screen.getByLabelText(/AI status: Generating/i);
    expect(badge).toBeInTheDocument();
  });
});