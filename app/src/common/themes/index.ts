import { Theme } from "../theme";
import {
  CatppuccinMocha,
  CatppuccinLatte,
  CatppuccinMacchiato,
  CatppuccinFrappe,
} from "./catppuccin";
import { DarkwriteDim } from "./darkwrite-black";
import { DarkwriteDefault } from "./darkwrite-default";

/**
 * Default theme list containing all built-in themes
 * Ordered from darkest to lightest themes
 */
export const DEFAULT_THEME_LIST: Theme[] = [
  DarkwriteDim,
  DarkwriteDefault,
  CatppuccinFrappe,
  CatppuccinMacchiato,
  CatppuccinLatte,
  CatppuccinMocha,
];

/**
 * Record of default themes indexed by theme ID
 * Provides O(1) lookup for themes by ID
 */
export const DEFAULT_THEMES: Record<string, Theme> = DEFAULT_THEME_LIST.reduce<
  Record<string, Theme>
>((themes: Record<string, Theme>, theme) => {
  themes[theme.id] = theme;
  return themes;
}, {});

export { DarkwriteDefault } from "./darkwrite-default";