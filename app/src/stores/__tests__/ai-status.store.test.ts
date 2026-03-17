import { describe, it, expect, beforeEach } from "vitest";

let useAIStatusStore: any;

describe("AI Status Store", () => {
  beforeEach(async () => {
    vi.unmock("zustand");
    const mod = await import("@/stores/ai-status.store");
    useAIStatusStore = mod.useAIStatusStore;
    useAIStatusStore.setState({ status: "idle", pulse: false, currentAction: undefined });
  });

  it("initializes to idle", () => {
    const { status, pulse, currentAction } = useAIStatusStore.getState();
    expect(status).toBe("idle");
    expect(pulse).toBe(false);
    expect(currentAction).toBeUndefined();
  });

  it("transitions to analyzing and back to idle", () => {
    useAIStatusStore.getState().startAnalyzing("Grammar");
    let { status, pulse, currentAction } = useAIStatusStore.getState();
    expect(status).toBe("analyzing");
    expect(pulse).toBe(true);
    expect(currentAction).toBe("Grammar");

    useAIStatusStore.getState().finish();
    ({ status, pulse, currentAction } = useAIStatusStore.getState());
    expect(status).toBe("idle");
    expect(pulse).toBe(false);
    expect(currentAction).toBeUndefined();
  });

  it("transitions to generating and resets", () => {
    useAIStatusStore.getState().startGenerating("Generate");
    let { status } = useAIStatusStore.getState();
    expect(status).toBe("generating");

    useAIStatusStore.getState().reset();
    ({ status } = useAIStatusStore.getState());
    expect(status).toBe("idle");
  });
});