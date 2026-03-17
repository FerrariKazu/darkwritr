import { Briefcase, FlaskConical, Info, Keyboard, Sparkles, SwatchBook, Target } from "lucide-react";
import AppearanceSettings from "./appearance-settings";
import WorkspaceSettings from "./workspace-settings";
import AboutSettings from "./about-settings";
import AISettings from "./ai-settings";
import WritingModesSettings from "./writing-modes-settings";
import ExperimentsSettings from "./experiments-settings";
import ShortcutsSettings from "./shortcuts-settings";

export const TAB_TITLES = {
  "workspace": "Workspace",
  "appearance": "Appearance",
  "shortcuts": "Shortcuts",
  "ai": "AI Assistant",
  "writing": "Writing Modes",
  "experimental": "Experiments",
  "about": "About"
}

export type SETTINGS_PAGE = keyof typeof TAB_TITLES;

export const TAB_ICONS = {
  "workspace": Briefcase,
  "appearance": SwatchBook,
  "shortcuts": Keyboard,
  "ai": Sparkles,
  "writing": Target,
  "experimental": FlaskConical,
  "about": Info
}

export const SETTINGS_PAGES = {
  "workspace": WorkspaceSettings,
  "appearance": AppearanceSettings,
  "shortcuts": ShortcutsSettings,
  "ai": AISettings,
  "writing": WritingModesSettings,
  "experimental": ExperimentsSettings,
  "about": AboutSettings
}