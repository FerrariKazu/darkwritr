import _ from "lodash";

/**
 * Theme mode options
 * Controls whether to use light, dark, or system preference for themes
 */
export type ThemeMode = "light" | "dark" | "system";

/**
 * Default theme settings
 * Provides sensible defaults for application appearance
 */
export const DEFAULT_THEME_SETTINGS = {
  /** Theme mode preference */
  themeMode: "dark" as ThemeMode,
  /** Light color scheme to use */
  lightColorScheme: "darkwrite-catppuccin-latte" as string,
  /** Dark color scheme to use */
  darkColorScheme: "darkwrite-default" as string,
  /** Custom accent color */
  accentColor: "#302e70" as string,
  /** Whether to use system window frame */
  useSystemWindowFrame: false as boolean,
  /** Whether to use system accent color */
  useSystemAccentColor: false as boolean,
  /** Font settings for different text types */
  fonts: {
    /** Sans-serif font stack */
    sans: "Inter, Helvetica, Arial, sans-serif" as string,
    /** Serif font stack */
    serif: "Times New Roman, serif" as string,
    /** Monospace font stack for code */
    code: "JetBrains Mono, Cascadia Code, Noto Mono, monospace" as string,
    /** UI font stack */
    ui: "SF Pro Display, Inter, Segoe UI, Noto Sans, Cantarell, system-ui" as string
  },
  /** Experimental features */
  experimental: {
    /** Enable custom titlebar on macOS */
    darwinCustomTitlebarEnabled: false as boolean
  },
  /** Custom CSS to inject */
  customCSS: "" as string
};

/**
 * Default editor settings
 * Provides sensible defaults for the note editor
 */
export const DEFAULT_EDITOR_SETTINGS = {
  /** Enable spell checker */
  spellcheckerEnabled: true as boolean,
  /** Number of spaces for code indentation */
  codeIndentSize: 4 as number,
  /** Show word count in HUD */
  wordCountHudEnabled: false as boolean,
  /** List of disabled command items */
  disabledCommandItems: [] as string[]
};

/**
 * Default client settings
 * Provides sensible defaults for application behavior
 */
export const DEFAULT_CLIENT_SETTINGS = {
  /** Automatically check for updates */
  autoUpdateCheck: false as boolean,
  /** Application language */
  language: "en" as string
}

/**
 * Default AI assistant settings
 * Controls availability and model configuration
 */
export const DEFAULT_AI_SETTINGS = {
  /** Globally enable or disable AI tools */
  enabled: true as boolean,
  /** Local model configuration (mock/defaults) */
  modelPath: "./models/ai-model.onnx" as string,
  /** Generation limit */
  maxTokens: 512 as number,
  /** Output randomness */
  temperature: 0.7 as number,
} as const;

/**
 * Default shortcut mappings for major functions
 */
export const DEFAULT_SHORTCUTS = {
  /** AI grammar check */
  aiGrammar: "Alt+G",
  /** AI paraphrase */
  aiParaphrase: "Alt+P",
  /** AI summarize (medium) */
  aiSummarize: "Alt+S",
  /** AI summarize (short) */
  aiSummarizeShort: "Alt+Shift+S",
  /** AI summarize (long) */
  aiSummarizeLong: "Alt+Ctrl+S",
  /** AI expand */
  aiExpand: "Alt+E",
  /** AI generate */
  aiGenerate: "Alt+N",
} as const;

/**
 * Type definition for theme settings
 */
export type ThemeSettings = typeof DEFAULT_THEME_SETTINGS;

/**
 * Type definition for editor settings
 */
export type EditorSettings = typeof DEFAULT_EDITOR_SETTINGS;

/**
 * Type definition for client settings
 */
export type ClientSettings = typeof DEFAULT_CLIENT_SETTINGS;

/** Shortcut settings type */
export type ShortcutSettings = typeof DEFAULT_SHORTCUTS;

/** AI settings type */
export type AISettings = typeof DEFAULT_AI_SETTINGS;

/**
 * Complete user settings structure
 * Combines all setting categories with version information
 */
export type DarkwriteUserSettings = {
  /** Appearance-related settings */
  appearance: ThemeSettings,
  /** Editor-related settings */
  editor: EditorSettings,
  /** Client-related settings */
  client: ClientSettings,
  /** AI assistant settings */
  ai: AISettings,
  /** Shortcut mappings */
  shortcuts: ShortcutSettings,
  /** Settings version for migration purposes */
  version: 2
}

/**
 * Settings model for managing user preferences
 * Provides utilities for working with settings
 */
export class SettingsModel {
  /**
   * Get default settings
   * @returns Deep clone of default settings
   */
  public static getDefaults(): DarkwriteUserSettings {
    return _.cloneDeep({
      appearance: DEFAULT_THEME_SETTINGS,
      client: DEFAULT_CLIENT_SETTINGS,
      editor: DEFAULT_EDITOR_SETTINGS,
      ai: DEFAULT_AI_SETTINGS,
      shortcuts: DEFAULT_SHORTCUTS,
      version: 2
    });
  }

  /**
   * Merge partial settings with defaults
   * @param settings - Partial settings to merge
   * @returns Complete settings object with defaults filled in
   */
  public static mergeWith(settings: Partial<DarkwriteUserSettings>) {
    const defaults = this.getDefaults();
    const partial = _.cloneDeep(settings);
    _.merge(partial, defaults);
    return partial as DarkwriteUserSettings;
  }
}