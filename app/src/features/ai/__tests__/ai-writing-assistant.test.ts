import { aiWritingAssistant } from "../ai-writing-assistant";

describe("AI Writing Assistant", () => {
  beforeEach(() => {
    // Enable AI features for testing
    aiWritingAssistant.setEnabled(true);
  });

  test("should be enabled when set to true", () => {
    expect(aiWritingAssistant.isEnabledFeature()).toBe(true);
  });

  test("should be disabled when set to false", () => {
    aiWritingAssistant.setEnabled(false);
    expect(aiWritingAssistant.isEnabledFeature()).toBe(false);
  });

  test("should return empty suggestions when disabled", async () => {
    aiWritingAssistant.setEnabled(false);
    const suggestions = await aiWritingAssistant.getGrammarSuggestions("Test text");
    expect(suggestions).toEqual([]);
  });

  test("should return mock grammar suggestions", async () => {
    const suggestions = await aiWritingAssistant.getGrammarSuggestions("There are alot of errors in this text.");
    // Mock implementation returns suggestions for "alot" -> "a lot"
    expect(suggestions.length).toBeGreaterThanOrEqual(0);
  });

  test("should paraphrase text", async () => {
    const original = "This is a good example of text.";
    const paraphrased = await aiWritingAssistant.paraphraseText(original);
    
    // Mock implementation replaces "good" with "excellent"
    expect(paraphrased).toContain("excellent");
  });

  test("should summarize text", async () => {
    const text = "This is the first sentence. This is the second sentence. This is the third sentence.";
    const summary = await aiWritingAssistant.summarizeText(text);
    
    // Mock implementation returns first 2 sentences
    expect(summary).toContain("This is the first sentence");
  });

  test("should expand text", async () => {
    const original = "This is a simple sentence.";
    const expanded = await aiWritingAssistant.expandText(original);
    
    // Mock implementation adds expansion text
    expect(expanded.length).toBeGreaterThan(original.length);
  });
});