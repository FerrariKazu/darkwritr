import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Local state management using Zustand
 * Persists unimportant UI state in localStorage
 */

/** Minimum and maximum sidebar width constraints */
const [MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH] = [180, 300];

/**
 * Calculate new sidebar width with constraints
 * @param currentWidth - Current sidebar width
 * @param widthChange - Amount to change width by
 * @returns New width within constraints
 */
const calculateSidebarWidth = (currentWidth: number, widthChange: number): number =>
  currentWidth + widthChange > MAX_SIDEBAR_WIDTH || currentWidth + widthChange < MIN_SIDEBAR_WIDTH
    ? currentWidth + widthChange > MAX_SIDEBAR_WIDTH
      ? MAX_SIDEBAR_WIDTH
      : MIN_SIDEBAR_WIDTH
    : currentWidth + widthChange;

/**
 * Local store state interface
 * Defines all the persisted UI state properties
 */
type LocalStoreState = {
  /** Whether the sidebar is collapsed */
  isSidebarCollapsed: boolean;
  /** Current sidebar width in pixels */
  sidebarWidth: number;
  /** Current route path */
  route: string;
  /** Whether spellcheck is enabled */
  useSpellcheck: boolean;
  /** Whether all notes section is collapsed */
  allNotesCollapsed: boolean;
  /** Whether favorites section is collapsed */
  favoritesCollapsed: boolean;
  /** Whether to always show word count */
  alwaysShowWordCount: boolean;
  /** Timestamp of last update check */
  lastUpdateCheck: string;
  /** Current workspace ID */
  workspaceId: string;
};

/**
 * Local store action interface
 * Defines all the methods to update the store state
 */
type LocalStoreActions = {
  /** Set sidebar collapsed state */
  setSidebarCollapsed: (collapsed: boolean) => void;
  /** Set sidebar width */
  setSidebarWidth: (width: number) => void;
  /** Set current route */
  setRoute: (route: string) => void;
  /** Set sidebar width with calculation */
  setCalculatedWidth: (widthChange: number) => void;
  /** Set spellcheck enabled state */
  setSpellcheck: (isEnabled: boolean) => void;
  /** Set all notes collapsed state */
  setAllNotesCollapsed: (isCollapsed: boolean) => void;
  /** Set favorites collapsed state */
  setFavoritesCollapsed: (isCollapsed: boolean) => void;
  /** Set always show word count state */
  setAlwaysShowWordCount: (isEnabled: boolean) => void;
  /** Set last update check timestamp */
  setLastUpdateCheckTimestamp: (timestamp: Date) => void;
  /** Set current workspace ID */
  setWorkspaceId: (workspaceId: string) => void;
};

/**
 * Combined type for local store state and actions
 */
type LocalStore = LocalStoreState & LocalStoreActions;

/**
 * Zustand store for local UI state
 * Persists state in localStorage with the key "local-state"
 */
export const useLocalStore = create<LocalStore>()(
  persist<LocalStore>(
    (set) => ({
      // Initial state
      isSidebarCollapsed: false,
      sidebarWidth: 240,
      route: "/",
      useSpellcheck: true,
      allNotesCollapsed: false,
      favoritesCollapsed: false,
      alwaysShowWordCount: false,
      lastUpdateCheck: "1970-01-01T00:00:00.000Z",
      workspaceId: "",
      
      // Action implementations
      setFavoritesCollapsed: (isCollapsed: boolean) => set({ favoritesCollapsed: isCollapsed }),
      setAllNotesCollapsed: (isCollapsed: boolean) => set({ allNotesCollapsed: isCollapsed }),
      setSidebarCollapsed: (collapsed: boolean) => set({ isSidebarCollapsed: collapsed }),
      setSidebarWidth: (width: number) => set({ sidebarWidth: width }),
      setRoute: (route: string) => set({ route }),
      setCalculatedWidth: (widthChange: number) =>
        set((state) => ({
          sidebarWidth: calculateSidebarWidth(state.sidebarWidth, widthChange),
        })),
      setSpellcheck: (isEnabled: boolean) => set({ useSpellcheck: isEnabled }),
      setAlwaysShowWordCount: (isEnabled: boolean) => set({ alwaysShowWordCount: isEnabled }),
      setLastUpdateCheckTimestamp: (timestamp: Date) =>
        set({ lastUpdateCheck: timestamp.toISOString() }),
      setWorkspaceId: (workspaceId: string) => set({ workspaceId }),
    }),
    {
      name: "local-state",
    },
  ),
);

/**
 * Set the current workspace ID
 * @param workspaceId - ID of the workspace to set
 */
export const setWorkspaceId = (workspaceId: string) => {
  console.trace("Setting workspace ID:", workspaceId);
  useLocalStore.setState({ workspaceId });
};