import type { DarkwriteUserSettings } from "../common/settings";
import { is } from "@electron-toolkit/utils";
import { type BrowserWindowConstructorOptions } from "electron";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import metadata from "./metadata.json";

/**
 * Electron window configuration module
 * Constructs BrowserWindow options based on user preferences and platform
 */

/** Current module filename and directory */
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Determine the appropriate titlebar style based on preferences and platform
 * @param preferences - User settings for appearance
 * @returns Titlebar style ("default" or "hidden")
 */
function getTitlebarStyle(preferences: DarkwriteUserSettings): "default" | "hidden" {
  // Use hidden titlebar if WCO is enabled for platform and system frame is not used
  if (
    metadata.windowDefaults.wcoEnabledPlatforms.includes(process.platform) &&
    !preferences.appearance.useSystemWindowFrame
  ) {
    return "hidden";
  }
  
  // Use hidden titlebar for custom macOS titlebar if enabled and system frame is not used
  if (
    preferences.appearance.experimental.darwinCustomTitlebarEnabled &&
    process.platform === "darwin" &&
    !preferences.appearance.useSystemWindowFrame
  ) {
    return "hidden";
  }
  
  // Default titlebar style
  return "default";
}

/**
 * Construct BrowserWindow options based on user preferences
 * @param preferences - User settings for appearance and behavior
 * @returns BrowserWindow constructor options
 */
export function constructWindow(
  preferences: DarkwriteUserSettings,
): BrowserWindowConstructorOptions {
  const titleBarStyle: "default" | "hidden" = getTitlebarStyle(preferences);
  
  return {
    webPreferences: {
      preload: join(__dirname, metadata.preloadScriptPath),
      devTools: true,
    },
    icon: is.dev ? join(__dirname, metadata.icons.development) : undefined,
    titleBarStyle,
    titleBarOverlay:
      titleBarStyle == "hidden"
        ? metadata.windowDefaults.titleBarOverlay
        : false,
    autoHideMenuBar: true,
    // Ensure window has proper defaults
    width: metadata.windowDefaults.width || 1000,
    height: metadata.windowDefaults.height || 700,
    minWidth: 300,
    minHeight: 200,
    show: false, // We'll show it manually after positioning
    backgroundColor: '#131313', // Set background color to avoid white flash
    // Ensure window is visible on screen
    x: undefined,
    y: undefined,
  };
}