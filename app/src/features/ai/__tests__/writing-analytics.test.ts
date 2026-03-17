import { getWritingAnalytics } from "../writing-analytics";

describe("Writing Analytics", () => {
  test("should calculate basic metrics correctly", () => {
    const text = "This is a simple test. It has two sentences.";
    const analytics = getWritingAnalytics(text);
    
    expect(analytics.wordCount).toBe(9);
    expect(analytics.sentenceCount).toBe(2);
    expect(analytics.characterCount).toBe(36);
  });

  test("should handle empty text", () => {
    const text = "";
    const analytics = getWritingAnalytics(text);
    
    expect(analytics.wordCount).toBe(0);
    expect(analytics.sentenceCount).toBe(0);
    expect(analytics.characterCount).toBe(0);
  });

  test("should calculate readability scores", () => {
    const text = "The quick brown fox jumps over the lazy dog. This is a sample sentence for testing purposes.";
    const analytics = getWritingAnalytics(text);
    
    expect(analytics.fleschReadingEase).toBeGreaterThanOrEqual(0);
    expect(analytics.fleschReadingEase).toBeLessThanOrEqual(100);
    expect(analytics.fleschKincaidGrade).toBeGreaterThanOrEqual(0);
  });

  test("should calculate reading time", () => {
    // 200 words should take approximately 1 minute to read
    const words = Array(200).fill("word").join(" ");
    const analytics = getWritingAnalytics(words);
    
    expect(analytics.readingTimeMinutes).toBeCloseTo(1, 1);
  });
});