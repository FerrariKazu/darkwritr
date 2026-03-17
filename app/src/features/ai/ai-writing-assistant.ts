import { Editor } from "@tiptap/core";

/**
 * AI Writing Assistant Module
 * Provides offline, privacy-focused AI tools for grammar, phrasing, and content enhancement
 */

// Types for AI suggestions
export type AIFeature = 'grammar' | 'paraphrase' | 'summarize' | 'expand' | 'generate';
export type AISuggestion = {
  originalText: string;
  suggestedText: string;
  feature: AIFeature;
  confidence: number; // 0-1 scale
  position: { from: number; to: number };
  /** Optional explanation to aid user understanding */
  explanation?: string;
};

export type AIModelConfig = {
  modelPath: string;
  maxTokens: number;
  temperature: number;
};

export type GenerationOptions = {
  tone?: "neutral" | "friendly" | "formal" | "academic" | "playful";
  style?: "concise" | "balanced" | "elaborate";
  formality?: "low" | "medium" | "high";
};

export type SummarizeLevel = "short" | "medium" | "long";

/**
 * Mock AI Writing Assistant class
 * In a real implementation, this would interface with ONNX runtime or similar
 */
export class AIWritingAssistant {
  private isEnabled: boolean = true; // Enable by default for development
  private config: AIModelConfig;

  constructor(config?: Partial<AIModelConfig>) {
    this.config = {
      modelPath: config?.modelPath || './models/ai-model.onnx',
      maxTokens: config?.maxTokens || 512,
      temperature: config?.temperature || 0.7
    };
  }

  /**
   * Small artificial delay to better surface UI status transitions in development.
   * Real model calls will naturally take longer; this prevents instantaneous toggling.
   */
  private async simulateLatency(ms: number = 300): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Enable or disable AI features
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Check if AI features are enabled
   */
  public isEnabledFeature(): boolean {
    return this.isEnabled;
  }

  /**
   * Get grammar suggestions for text
   */
  public async getGrammarSuggestions(text: string): Promise<AISuggestion[]> {
    if (!this.isEnabled) return [];
    await this.simulateLatency(900);
    
    // Enhanced mock implementation with more comprehensive grammar checks
    const suggestions: AISuggestion[] = [];
    
    // Common grammar and spelling errors to check
    const grammarChecks = [
      {
        pattern: /\balot\b/gi,
        replacement: 'a lot',
        explanation: "'Alot' is nonstandard; use 'a lot' for correct spelling."
      },
      {
        pattern: /\btheir are\b/gi,
        replacement: 'there are',
        explanation: "Use 'there' (location/existence) instead of possessive 'their' in this phrase."
      },
      {
        pattern: /\byour (welcome|invited)/gi,
        replacement: (match: string) => match.replace('your', "you're"),
        explanation: "Use the contraction 'you're' (you are) instead of the possessive 'your'."
      },
      {
        pattern: /\bit's (arm|leg|paw|tail|body|head)/gi,
        replacement: (match: string) => match.replace("it's", "its"),
        explanation: "Use the possessive 'its' instead of the contraction 'it's' (it is)."
      },
      {
        pattern: /\bcould of\b|\bshould of\b|\bwould of\b|\bmust of\b/gi,
        replacement: (match: string) => match.replace(' of', ' have'),
        explanation: "Use 'have' instead of 'of' after modal verbs (could, should, would, must)."
      },
      {
        pattern: /\bi (is|are|am not|was|were)\b/gi,
        replacement: (match: string) => {
          if (match.toLowerCase() === 'i am not') return 'I am not';
          return match.replace(/i (is|are|was|were)/i, (m) => 
            m.replace(/i/i, 'I').replace(/(is|are|was|were)/i, m === 'i is' || m === 'I is' ? 'am' : m === 'i were' || m === 'I were' ? 'was' : m.split(' ')[1])
          );
        },
        explanation: "Correct subject-verb agreement with 'I'."
      },
      {
        pattern: /\b(me|him|her|them|us) and I\b/gi,
        replacement: (match: string) => {
          const parts = match.split(' and ');
          return `I and ${parts[0]}`;
        },
        explanation: "In formal writing, place 'I' before other pronouns in a compound subject."
      },
      {
        pattern: /\b(dont|cant|wont|shouldnt|couldnt|wouldnt|mustnt|isnt|arent|wasnt|werent|hasnt|havent|hadnt)\b/gi,
        replacement: (match: string) => match.replace(/([a-z]+)([a-z])t\b/i, '$1\'$2\'t'),
        explanation: "Add apostrophe to contractions."
      }
    ];
    
    // Check for each grammar issue
    grammarChecks.forEach(check => {
      let match;
      while ((match = check.pattern.exec(text)) !== null) {
        const originalText = match[0];
        const suggestedText = typeof check.replacement === 'function' 
          ? check.replacement(originalText) 
          : check.replacement;
        
        if (originalText.toLowerCase() !== suggestedText.toLowerCase()) {
          suggestions.push({
            originalText,
            suggestedText,
            feature: 'grammar',
            confidence: 0.9,
            position: { from: match.index, to: match.index + originalText.length },
            explanation: check.explanation
          });
        }
      }
    });
    
    return suggestions;
  }

  /**
   * Paraphrase text (single best)
   */
  public async paraphraseText(text: string): Promise<string> {
    if (!this.isEnabled) return text;
    await this.simulateLatency(800);
    
    // Enhanced mock implementation with more sophisticated replacements
    let result = text;
    
    // Common word replacements
    const replacements: Record<string, string> = {
      'important': 'significant',
      'good': 'excellent',
      'bad': 'poor',
      'very': 'extremely',
      'really': 'truly',
      'big': 'substantial',
      'small': 'minimal',
      'great': 'exceptional',
      'nice': 'pleasant',
      'happy': 'delighted',
      'sad': 'melancholy',
      'angry': 'furious',
      'fast': 'rapid',
      'slow': 'gradual',
      'easy': 'straightforward',
      'hard': 'challenging'
    };
    
    // Apply all replacements
    Object.entries(replacements).forEach(([word, replacement]) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      result = result.replace(regex, replacement);
    });
    
    // Restructure some common phrases
    result = result.replace(/in order to/gi, 'to');
    result = result.replace(/due to the fact that/gi, 'because');
    result = result.replace(/in spite of/gi, 'despite');
    
    return result;
  }

  /**
   * Paraphrase alternatives (multiple suggestions)
   */
  public async paraphraseAlternatives(text: string, count: number = 3): Promise<string[]> {
    if (!this.isEnabled) return [text];
    await this.simulateLatency();
    const base = await this.paraphraseText(text);
    const variants: string[] = [base];
    // Simple variety for mock
    variants.push(base.replace(/significant/gi, 'notable'));
    variants.push(base.replace(/excellent/gi, 'superb'));
    variants.push(base.replace(/poor/gi, 'suboptimal'));
    return variants.slice(0, Math.max(1, count));
  }

  /**
   * Summarize text with level control
   */
  public async summarizeText(text: string, level: SummarizeLevel = "medium"): Promise<string> {
    if (!this.isEnabled) return '';
    await this.simulateLatency(1000);
    
    // Enhanced mock implementation with better sentence handling
    if (!text.trim()) return '';
    
    // Split text into sentences more accurately
    const sentences = text.split(/(?<=[.!?])\s+/);
    
    // Determine how many sentences to include based on level
    const take = level === 'short' ? 1 : level === 'medium' ? 2 : 4;
    
    // For longer texts, try to extract key sentences rather than just the first ones
    let selectedSentences: string[] = [];
    
    if (sentences.length <= take) {
      // If we have fewer sentences than needed, use all of them
      selectedSentences = sentences;
    } else {
      // Take first sentence
      selectedSentences.push(sentences[0]);
      
      // For medium and long summaries, add sentences from the middle and end
      if (take >= 2) {
        const middleIndex = Math.floor(sentences.length / 2);
        selectedSentences.push(sentences[middleIndex]);
      }
      
      if (take >= 3) {
        // Add one more from the first third
        const firstThirdIndex = Math.floor(sentences.length / 3);
        selectedSentences.push(sentences[firstThirdIndex]);
      }
      
      if (take >= 4) {
        // Add the last sentence for context closure
        selectedSentences.push(sentences[sentences.length - 1]);
      }
    }
    
    // Join sentences and ensure proper punctuation
    const summary = selectedSentences.join(' ');
    return summary + (summary && !/[.!?]$/.test(summary) ? '.' : '');
  }

  /**
   * Expand text with simple illustrative facts/examples (mock)
   */
  public async expandText(text: string): Promise<string> {
    if (!this.isEnabled) return text;
    await this.simulateLatency(1200);
    
    // Enhanced mock implementation with context-aware expansion
    if (!text.trim()) return text;
    
    // Detect potential topics in the text to provide relevant expansions
    const topics = {
      writing: /writ(e|ing|er|ten)/i.test(text),
      technology: /tech|software|computer|digital|code|program/i.test(text),
      business: /business|company|market|strategy|customer/i.test(text),
      education: /education|learn|student|teach|school|university/i.test(text),
      health: /health|medical|wellness|fitness|exercise/i.test(text)
    };
    
    let expansion = '';
    
    // Add topic-specific expansions
    if (topics.writing) {
      expansion += " Effective writing requires clarity, concision, and an understanding of audience needs. Professional writers often revise their work multiple times, focusing on structure, flow, and word choice. Regular practice and seeking feedback are essential for improvement.";
    } else if (topics.technology) {
      expansion += " Technological innovation continues to accelerate, with advancements in artificial intelligence and machine learning transforming industries. Companies that embrace digital transformation often gain competitive advantages through increased efficiency and new capabilities. However, ethical considerations around privacy and security remain important challenges.";
    } else if (topics.business) {
      expansion += " Successful businesses typically combine strategic vision with operational excellence. Market research helps identify customer needs, while agile methodologies enable rapid adaptation to changing conditions. Building strong organizational culture and investing in employee development are increasingly recognized as critical success factors.";
    } else if (topics.education) {
      expansion += " Modern educational approaches emphasize active learning and critical thinking over rote memorization. Personalized learning paths and technology integration can help address diverse student needs. Continuous assessment and feedback loops create opportunities for improvement in both teaching methods and learning outcomes.";
    } else if (topics.health) {
      expansion += " Holistic approaches to health consider physical, mental, and social well-being as interconnected factors. Preventative measures like regular exercise, balanced nutrition, and stress management can significantly impact long-term health outcomes. Community support systems and access to information play important roles in maintaining healthy lifestyles.";
    } else {
      // Generic expansion for undetected topics
      expansion += " This concept can be further developed by considering multiple perspectives and examining real-world applications. Research in this area continues to evolve, with new findings enhancing our understanding. Practical implementation often requires adapting general principles to specific contexts and needs.";
    }
    
    return text + expansion;
  }

  /**
   * Generate text with tone/style options (mock)
   */
  public async generateText(prompt: string, options: GenerationOptions = {}): Promise<string> {
    if (!this.isEnabled) return '';
    await this.simulateLatency();
    const tone = options.tone || 'neutral';
    const style = options.style || 'balanced';
    const formality = options.formality || 'medium';
    return `[${tone}/${style}/${formality}] ` +
      `Here is a response to your prompt: "${prompt}". ` +
      `This mock output demonstrates configurable tone and style.`;
  }

  /**
   * Get all suggestions for editor content
   */
  public async getEditorSuggestions(editor: Editor): Promise<AISuggestion[]> {
    if (!this.isEnabled) return [];
    
    const content = editor.getText();
    return this.getGrammarSuggestions(content);
  }

  /**
   * Apply suggestion to editor
   */
  public applySuggestion(editor: Editor, suggestion: AISuggestion): void {
    if (!this.isEnabled) return;
    
    editor.commands.insertContentAt(
      suggestion.position,
      suggestion.suggestedText
    );
  }
}

// Singleton instance
export const aiWritingAssistant = new AIWritingAssistant();

export default aiWritingAssistant;