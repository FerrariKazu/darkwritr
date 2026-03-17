import { useEffect } from "react";
import { useWritingModesStore } from "./writing-modes";

interface FocusModeProviderProps {
  children: React.ReactNode;
}

/**
 * Focus Mode Provider
 * Manages the UI elements visibility based on focus mode settings
 */
export default function FocusModeProvider({ children }: FocusModeProviderProps) {
  const { 
    focusModeEnabled, 
    hideSidebar, 
    hideToolbar, 
    hideStatusBar 
  } = useWritingModesStore();

  // Apply focus mode classes to body
  useEffect(() => {
    if (focusModeEnabled) {
      document.body.classList.add('focus-mode');
    } else {
      document.body.classList.remove('focus-mode');
    }
    
    return () => {
      document.body.classList.remove('focus-mode');
    };
  }, [focusModeEnabled]);

  // Apply UI hiding classes
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    if (hideSidebar) {
      root.classList.add('hide-sidebar');
    } else {
      root.classList.remove('hide-sidebar');
    }

    if (hideToolbar) {
      root.classList.add('hide-toolbar');
    } else {
      root.classList.remove('hide-toolbar');
    }

    if (hideStatusBar) {
      root.classList.add('hide-status-bar');
    } else {
      root.classList.remove('hide-status-bar');
    }
  }, [hideSidebar, hideToolbar, hideStatusBar]);

  return <>{children}</>;
}