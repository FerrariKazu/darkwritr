/**
 * Font style options for note customization
 * String enums maintain compatibility with previous iterations
 */
export enum FontStyle {
  /** Sans-serif font family */
  SANS = "sans",
  /** Serif font family */
  SERIF = "serif",
  /** Monospace font family */
  MONO = "mono",
  /** Custom font family specified by user */
  CUSTOM = "custom"
}

/**
 * CSS variable names for each font style
 * Maps font styles to their corresponding CSS variables
 */
export const FONT_CSS_VARIABLES: Record<FontStyle, string> = {
  [FontStyle.SANS]: "--darkwrite-sans",
  [FontStyle.SERIF]: "--darkwrite-serif",
  [FontStyle.MONO]: "--darkwrite-mono",
  [FontStyle.CUSTOM]: "--darkwrite-sans"
}

/**
 * Supported writing mode names
 */
export enum WritingModeName {
  DEFAULT = "default",
  CREATIVE = "creative",
  TECHNICAL = "technical",
  FORMAL = "formal",
  CUSTOM = "custom"
}

/**
 * Per-note writing mode configuration for AI-assisted features
 */
export interface WritingModeConfig {
  /** Mode name used for status badges and inheritance */
  name: WritingModeName;
  /** Tone preference for generation and suggestions */
  tone?: "neutral" | "friendly" | "formal" | "academic" | "playful";
  /** Style density for output */
  style?: "concise" | "balanced" | "elaborate";
  /** Formality level for grammar and style */
  formality?: "low" | "medium" | "high";
  /** Default summarization level for summarize actions */
  summarization?: "short" | "medium" | "long";
  /** Free-form parameters for custom modes */
  customParams?: Record<string, string | number | boolean>;
}

/**
 * Customization options for individual notes
 * Allows users to personalize the appearance of their notes
 */
export interface NoteCustomization {
  /** Font family for the note content */
  font?: FontStyle;
  /** Custom font name when using FontStyle.CUSTOM */
  customFont?: string;
  /** Enable larger text size */
  largeText?: boolean;
  /** Background color in hex format */
  backgroundColor?: string;
  /** Text color in hex format */
  textColor?: string;
  /** 
   * Cover image source
   * This can be an embed ID (format //TODO),  
   * a base64 encoded image (discouraged) or any image that is accessible via a URL. 
   * Replaces the `coverEmbedId` field from the previous iteration.
   */
  coverImageSource?: string;
  /** Enable wide page layout */
  widePage?: boolean;
  /** Per-note preferred writing mode for AI toolbar */
  writingMode?: WritingModeConfig;
}

/**
 * Get default note customization settings
 * Provides sensible defaults for new notes
 * @returns Default note customization object
 */
export function getDefaultNoteCustomization(): NoteCustomization {
  return {
    font: FontStyle.SANS,
    largeText: false,
    writingMode: { name: WritingModeName.DEFAULT }
  }
}