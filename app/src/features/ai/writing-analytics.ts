/**
 * Writing Analytics Module
 * Provides real-time readability metrics and writing statistics
 */

export type ReadabilityMetrics = {
  fleschKincaidGrade: number;
  fleschReadingEase: number;
  gunningFogIndex: number;
  wordCount: number;
  characterCount: number;
  sentenceCount: number;
  paragraphCount: number;
  averageWordsPerSentence: number;
  readingTimeMinutes: number;
  readingTimeSeconds: number;
  complexWords: number;
  gradeLevel: {
    numerical: number;
    schoolYear: string;
  };
  readabilityExplanation: {
    fleschReadingEase: string;
    fleschKincaidGrade: string;
    gunningFogIndex: string;
  };
};

/**
 * Calculate Flesch-Kincaid Grade Level
 */
function calculateFleschKincaidGrade(words: number, sentences: number, syllables: number): number {
  if (words === 0 || sentences === 0) return 0;
  return parseFloat((0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59).toFixed(1));
}

/**
 * Calculate Flesch Reading Ease Score
 */
function calculateFleschReadingEase(words: number, sentences: number, syllables: number): number {
  if (words === 0 || sentences === 0) return 0;
  return parseFloat((206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)).toFixed(1));
}

/**
 * Calculate Gunning Fog Index
 */
function calculateGunningFogIndex(words: number, sentences: number, complexWords: number): number {
  if (words === 0 || sentences === 0) return 0;
  return parseFloat((0.4 * ((words / sentences) + 100 * (complexWords / words))).toFixed(1));
}

/**
 * Count syllables in a word with improved accuracy
 */
function countSyllables(word: string): number {
  if (!word || word.length === 0) return 0;
  
  // Clean the word: remove punctuation and convert to lowercase
  const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '');
  if (cleanWord.length === 0) return 0;
  
  // Handle special cases
  if (cleanWord.length <= 3) return 1;
  
  // Count vowel groups
  let syllables = 0;
  let previousWasVowel = false;
  const vowels = 'aeiouy';
  
  for (let i = 0; i < cleanWord.length; i++) {
    const isVowel = vowels.includes(cleanWord[i]);
    if (isVowel && !previousWasVowel) {
      syllables++;
    }
    previousWasVowel = isVowel;
  }
  
  // Handle silent 'e' at the end
  if (cleanWord.endsWith('e') && syllables > 1) {
    syllables--;
  }
  
  // Handle special endings
  if (cleanWord.endsWith('le') && cleanWord.length > 2 && !vowels.includes(cleanWord[cleanWord.length - 3])) {
    syllables++;
  }
  
  return Math.max(1, syllables);
}

/**
 * Count syllables in text
 */
function countSyllablesInText(text: string): number {
  const words = extractWords(text);
  return words.reduce((total, word) => total + countSyllables(word), 0);
}

/**
 * Extract words with proper handling of hyphenated words, contractions, and special characters
 */
function extractWords(text: string): string[] {
  if (!text || text.trim().length === 0) return [];
  
  // Handle contractions and hyphenated words properly
  // Split on whitespace and filter out empty strings
  const words = text
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0)
    .map(word => {
      // Remove leading/trailing punctuation but keep internal punctuation (contractions, hyphens)
      return word.replace(/^[^\w'-]+|[^\w'-]+$/g, '');
    })
    .filter(word => word.length > 0 && /[a-zA-Z]/.test(word));
  
  return words;
}

/**
 * Count complex words (3+ syllables)
 */
function countComplexWords(text: string): number {
  const words = extractWords(text);
  return words.filter(word => countSyllables(word) >= 3).length;
}

/**
 * Calculate reading time with configurable WPM (200-250 range)
 */
function calculateReadingTime(wordCount: number, wpm: number = 225): { minutes: number; seconds: number } {
  if (wordCount === 0) return { minutes: 0, seconds: 0 };
  
  const totalMinutes = wordCount / wpm;
  const minutes = Math.floor(totalMinutes);
  const seconds = Math.round((totalMinutes - minutes) * 60);
  
  return { minutes, seconds };
}

/**
 * Calculate average words per sentence
 */
function calculateAverageWordsPerSentence(wordCount: number, sentenceCount: number): number {
  if (sentenceCount === 0) return 0;
  return parseFloat((wordCount / sentenceCount).toFixed(1));
}

/**
 * Get grade level description from numerical grade
 */
function getGradeLevelDescription(grade: number): string {
  if (grade <= 1) return "Kindergarten";
  if (grade <= 6) return `${Math.round(grade)} Grade`;
  if (grade <= 8) return `${Math.round(grade)} Grade (Middle School)`;
  if (grade <= 12) return `${Math.round(grade)} Grade (High School)`;
  if (grade <= 16) return "College Level";
  return "Graduate Level";
}

/**
 * Get readability explanations
 */
function getReadabilityExplanations(fleschReadingEase: number, fleschKincaidGrade: number, gunningFogIndex: number) {
  let fleschExplanation = "";
  if (fleschReadingEase >= 90) fleschExplanation = "Very Easy - 5th grade level";
  else if (fleschReadingEase >= 80) fleschExplanation = "Easy - 6th grade level";
  else if (fleschReadingEase >= 70) fleschExplanation = "Fairly Easy - 7th grade level";
  else if (fleschReadingEase >= 60) fleschExplanation = "Standard - 8th-9th grade level";
  else if (fleschReadingEase >= 50) fleschExplanation = "Fairly Difficult - 10th-12th grade level";
  else if (fleschReadingEase >= 30) fleschExplanation = "Difficult - College level";
  else fleschExplanation = "Very Difficult - Graduate level";

  const kincaidExplanation = `Grade ${Math.round(fleschKincaidGrade)} reading level`;
  const fogExplanation = `${Math.round(gunningFogIndex)} years of education needed`;

  return {
    fleschReadingEase: fleschExplanation,
    fleschKincaidGrade: kincaidExplanation,
    gunningFogIndex: fogExplanation
  };
}

/**
 * Get writing analytics for text
 */
export function getWritingAnalytics(text: string): ReadabilityMetrics {
  if (!text || text.trim().length === 0) {
    return {
      fleschKincaidGrade: 0,
      fleschReadingEase: 0,
      gunningFogIndex: 0,
      wordCount: 0,
      characterCount: 0,
      sentenceCount: 0,
      paragraphCount: 0,
      averageWordsPerSentence: 0,
      readingTimeMinutes: 0,
      readingTimeSeconds: 0,
      complexWords: 0,
      gradeLevel: { numerical: 0, schoolYear: "N/A" },
      readabilityExplanation: {
        fleschReadingEase: "No text to analyze",
        fleschKincaidGrade: "No text to analyze",
        gunningFogIndex: "No text to analyze"
      }
    };
  }

  // Extract words with improved handling
  const words = extractWords(text);
  const wordCount = words.length;
  
  // Count sentences with improved detection
  const sentences = text
    .split(/[.!?]+/)
    .filter(sentence => sentence.trim().length > 0 && /[a-zA-Z]/.test(sentence));
  const sentenceCount = sentences.length;
  
  // Count paragraphs
  const paragraphs = text
    .split(/\n\s*\n/)
    .filter(p => p.trim().length > 0 && /[a-zA-Z]/.test(p));
  const paragraphCount = Math.max(1, paragraphs.length);
  
  // Count characters (excluding spaces)
  const characterCount = text.replace(/\s/g, '').length;
  
  // Count syllables and complex words
  const syllableCount = countSyllablesInText(text);
  const complexWords = countComplexWords(text);
  
  // Calculate metrics
  const fleschKincaidGrade = calculateFleschKincaidGrade(wordCount, sentenceCount, syllableCount);
  const fleschReadingEase = calculateFleschReadingEase(wordCount, sentenceCount, syllableCount);
  const gunningFogIndex = calculateGunningFogIndex(wordCount, sentenceCount, complexWords);
  const averageWordsPerSentence = calculateAverageWordsPerSentence(wordCount, sentenceCount);
  const readingTime = calculateReadingTime(wordCount);
  
  // Grade level assessment
  const gradeLevel = {
    numerical: fleschKincaidGrade,
    schoolYear: getGradeLevelDescription(fleschKincaidGrade)
  };
  
  // Readability explanations
  const readabilityExplanation = getReadabilityExplanations(fleschReadingEase, fleschKincaidGrade, gunningFogIndex);
  
  return {
    fleschKincaidGrade,
    fleschReadingEase,
    gunningFogIndex,
    wordCount,
    characterCount,
    sentenceCount,
    paragraphCount,
    averageWordsPerSentence,
    readingTimeMinutes: readingTime.minutes,
    readingTimeSeconds: readingTime.seconds,
    complexWords,
    gradeLevel,
    readabilityExplanation
  };
}

/**
 * Get writing progress statistics
 */
export type WritingProgress = {
  dailyWordCount: number;
  weeklyWordCount: number;
  monthlyWordCount: number;
  totalNotes: number;
  lastWritingSession: Date | null;
  dailyGoal: number;
  goalProgress: number;
  goalCompleted: boolean;
};

// Simple in-memory storage for writing progress (in a real app, this would be persisted)
let writingProgressData: WritingProgress = {
  dailyWordCount: 0,
  weeklyWordCount: 0,
  monthlyWordCount: 0,
  totalNotes: 0,
  lastWritingSession: null,
  dailyGoal: 500,
  goalProgress: 0,
  goalCompleted: false
};

// Track the last reset dates to know when to reset counters
let lastDailyReset = new Date().toDateString();
let lastWeeklyReset = getWeekStart(new Date()).toDateString();
let lastMonthlyReset = getMonthStart(new Date()).toDateString();

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
}

function getMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function updateWritingProgress(currentWordCount: number): void {
  const now = new Date();
  const today = now.toDateString();
  const thisWeek = getWeekStart(now).toDateString();
  const thisMonth = getMonthStart(now).toDateString();
  
  // Reset counters if needed
  if (lastDailyReset !== today) {
    writingProgressData.dailyWordCount = 0;
    lastDailyReset = today;
  }
  
  if (lastWeeklyReset !== thisWeek) {
    writingProgressData.weeklyWordCount = 0;
    lastWeeklyReset = thisWeek;
  }
  
  if (lastMonthlyReset !== thisMonth) {
    writingProgressData.monthlyWordCount = 0;
    lastMonthlyReset = thisMonth;
  }
  
  // Update with current word count (this represents total words in current document)
  writingProgressData.dailyWordCount = Math.max(writingProgressData.dailyWordCount, currentWordCount);
  writingProgressData.weeklyWordCount = Math.max(writingProgressData.weeklyWordCount, currentWordCount);
  writingProgressData.monthlyWordCount = Math.max(writingProgressData.monthlyWordCount, currentWordCount);
  writingProgressData.lastWritingSession = now;
  
  // Update goal progress
  writingProgressData.goalProgress = Math.min(100, (writingProgressData.dailyWordCount / writingProgressData.dailyGoal) * 100);
  writingProgressData.goalCompleted = writingProgressData.dailyWordCount >= writingProgressData.dailyGoal;
}

export function getWritingProgress(): WritingProgress {
  return { ...writingProgressData };
}

export function setDailyGoal(goal: number): void {
  writingProgressData.dailyGoal = goal;
  writingProgressData.goalProgress = Math.min(100, (writingProgressData.dailyWordCount / goal) * 100);
  writingProgressData.goalCompleted = writingProgressData.dailyWordCount >= goal;
}

export default {
  getWritingAnalytics,
  getWritingProgress,
  updateWritingProgress,
  setDailyGoal
};