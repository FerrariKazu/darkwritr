import colorString, { ColorString } from "color-string";

/**
 * List of allowed CSS variable keys for themes
 * Defines which CSS variables can be customized in themes
 */
const allowedKeys = [
  "--background",
  "--foreground",
  "--view-1",
  "--view-2",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--primary-text",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--destructive-foreground",
  "--disabled",
  "--border",
  "--input",
  "--radius",
  "--star",
  "--ring",
  "--editor-text-red",
  "--editor-text-orange",
  "--editor-text-yellow",
  "--editor-text-green",
  "--editor-text-cyan",
  "--editor-text-blue",
  "--editor-text-indigo",
  "--editor-text-purple",
  "--editor-text-pink",
  "--editor-highlight-red",
  "--editor-highlight-orange",
  "--editor-highlight-yellow",
  "--editor-highlight-green",
  "--editor-highlight-cyan",
  "--editor-highlight-blue",
  "--editor-highlight-indigo",
  "--editor-highlight-purple",
  "--editor-highlight-pink",
];

/**
 * Theme definition interface
 * Represents a complete theme with ID, name, mode, and color definitions
 */
export type Theme = {
  /** Unique identifier for the theme */
  id: string;
  /** Human-readable name for the theme */
  name: string;
  /** Color mode (light or dark) */
  mode: "light" | "dark";
  /** Color definitions using CSS variables */
  colors: {
    "--background"?: string;
    "--foreground"?: string;
    "--view-1"?: string;
    "--view-2"?: string;
    "--card"?: string;
    "--card-foreground"?: string;
    "--popover"?: string;
    "--popover-foreground"?: string;
    "--primary"?: string;
    "--primary-foreground"?: string;
    "--primary-text"?: string;
    "--secondary"?: string;
    "--secondary-foreground"?: string;
    "--muted"?: string;
    "--muted-foreground"?: string;
    "--accent"?: string;
    "--accent-foreground"?: string;
    "--destructive"?: string;
    "--destructive-foreground"?: string;
    "--disabled"?: string;
    "--border"?: string;
    "--input"?: string;
    "--star"?: string;
    "--ring"?: string;
    "--editor-text-red"?: string;
    "--editor-text-orange"?: string;
    "--editor-text-yellow"?: string;
    "--editor-text-green"?: string;
    "--editor-text-cyan"?: string;
    "--editor-text-blue"?: string;
    "--editor-text-indigo"?: string;
    "--editor-text-purple"?: string;
    "--editor-text-pink"?: string;
    "--editor-highlight-red"?: string;
    "--editor-highlight-orange"?: string;
    "--editor-highlight-yellow"?: string;
    "--editor-highlight-green"?: string;
    "--editor-highlight-cyan"?: string;
    "--editor-highlight-blue"?: string;
    "--editor-highlight-indigo"?: string;
    "--editor-highlight-purple"?: string;
    "--editor-highlight-pink"?: string;
  };
};

/**
 * Validate if a string is a valid CSS color
 * @param color - Color string to validate
 * @returns True if the string is a valid CSS color
 */
export function isValidCssColor(color: string): boolean {
  return colorString.get(color) != null;
}

/**
 * Type guard to check if an object is a valid Theme
 * @param maybeTheme - Object to check
 * @returns True if the object is a valid Theme
 */
export function isTheme(maybeTheme: unknown): maybeTheme is Theme {
  // Check if it's an object
  if (typeof maybeTheme !== "object" || maybeTheme == null) return false;
  
  // Check required string properties
  if (!("id" in maybeTheme && "name" in maybeTheme)) return false;
  if (typeof maybeTheme.id !== "string" || typeof maybeTheme.name !== "string")
    return false;
    
  // Check colors property
  if (!("colors" in maybeTheme)) return false;
  if (maybeTheme.colors == null || typeof maybeTheme.colors !== "object")
    return false;

  const colors = maybeTheme.colors as Record<string, string>;

  // Check invalid key definitions
  for (const key in colors) {
    if (!allowedKeys.includes(key)) return false;
    const value = colors[key as keyof typeof maybeTheme.colors];
    if (!isValidCssColor(value)) return false;
  }
  
  return true;
}

/**
 * CSS variables for editor text colors
 * Filtered list of variables that start with --editor-text-
 */
export const cssTextColorVariables = allowedKeys.filter((key) =>
  key.startsWith("--editor-text-"),
);

/**
 * CSS variables for editor highlight colors
 * Filtered list of variables that start with --editor-highlight-
 */
export const cssHighlightColorVariables = allowedKeys.filter((key) =>
  key.startsWith("--editor-highlight-"),
);

/**
 * Strip alpha channel from RGBA hex color
 * @param rgbaHexColor - RGBA hex color string
 * @returns RGB hex color string without alpha channel
 */
export function stripAlpha(rgbaHexColor: string): string {
  return rgbaHexColor.substring(0, 7); // Include # and 6 hex digits
}