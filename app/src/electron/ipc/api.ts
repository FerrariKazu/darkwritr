import { deepAssignProperty, findNestedValue, getRecursiveKeyPaths } from "@common/object";
import { showAppMenu } from "@main/menu";
import {
  DarkwriteAPI,
  InferPreloadAPI,
  IPCHandler,
  IPCMainListenerUnion,
  IPCMainListenerWithoutEvent,
} from "@main/types";
import { ipcMain } from "electron";
import { ElectronNoteAPI } from "./note.handler";
import { ElectronEmbedAPI } from "./embed.handler";
import { ElectronWorkspaceAPI } from "./workspace.handler";
import { ElectronSettingsAPI } from "./settings.handler";
import { ElectronThemeAPI } from "./theme.handler";
import { DesktopIntegration } from "../lib/desktop-integration";
import { ElectronSearchAPI } from "./search.handler";


export const DarkwriteElectronAPI = {
  note: {
    create: new IPCHandler(false, ElectronNoteAPI.create),
    delete: new IPCHandler(false, ElectronNoteAPI.delete),
    getAllByWorkspaceId: new IPCHandler(false, ElectronNoteAPI.getAllByWorkspaceId),
    getById: new IPCHandler(false, ElectronNoteAPI.getById),
    update: new IPCHandler(false, ElectronNoteAPI.update),
    getDocument: new IPCHandler(false, ElectronNoteAPI.getDocument),
    setDocument: new IPCHandler(false, ElectronNoteAPI.setDocument),
    duplicate: new IPCHandler(false, ElectronNoteAPI.duplicate)
  },
  embed: {
    createFromLocalFile: new IPCHandler(false, ElectronEmbedAPI.createFromLocalFile),
    createFromArrayBuffer: new IPCHandler(false, ElectronEmbedAPI.createFromArrayBuffer),
    getById: new IPCHandler(false, ElectronEmbedAPI.getById)
  },
  workspace: {
    create: new IPCHandler(false, ElectronWorkspaceAPI.create),
    update: new IPCHandler(false, ElectronWorkspaceAPI.update),
    getAll: new IPCHandler(false, ElectronWorkspaceAPI.getAll),
    delete: new IPCHandler(false, ElectronWorkspaceAPI.delete),
  },
  settings: {
    getUserSettings: new IPCHandler(false, ElectronSettingsAPI.getUserSettings),
    saveUserSettings: new IPCHandler(false, ElectronSettingsAPI.saveUserSettings)
  },
  theme: {
    getThemes: new IPCHandler(false, ElectronThemeAPI.getThemes)
  },
  search: {
    searchNotes: new IPCHandler(false, ElectronSearchAPI.searchNotes),
    searchInNote: new IPCHandler(false, ElectronSearchAPI.searchInNote)
  },
  showAppMenu: new IPCHandler(false, showAppMenu),
  desktop: {
    getFontList: new IPCHandler(false, DesktopIntegration.getAvailableFonts)
  }
} satisfies DarkwriteAPI;
export type DarkwritePreloadAPI = InferPreloadAPI<typeof DarkwriteElectronAPI>;

/**
 * Register an IPC handler with error handling
 * @param channel - IPC channel name
 * @param withEvent - Whether to pass the event object to the handler
 * @param listener - The handler function
 * @param _ipcMain - IPC main instance (for testing)
 */
const registerIPCChannel = (
  channel: string,
  withEvent: boolean,
  listener: IPCMainListenerUnion,
  _ipcMain = ipcMain,
) => {
  try {
    if (withEvent) {
      _ipcMain.handle(channel, listener);
    } else {
      _ipcMain.handle(channel, (_event, ...args) => {
        return (<IPCMainListenerWithoutEvent>listener)(...args);
      });
    }
  } catch {
    console.log("Failed to register IPC channel:", channel);
  }
};

/**
 * Register all API handlers with the specified prefix
 * @param channelPrefix - Prefix for all IPC channels
 * @param api - API object containing handlers
 */
const registerAPIHandlers = (
  channelPrefix: string,
  api: DarkwriteAPI = DarkwriteElectronAPI,
) => {
  const handlerKeyPaths = getRecursiveKeyPaths(api, (value) => value instanceof IPCHandler);
  for (const keyPath of handlerKeyPaths) {
    const handler = findNestedValue(api, keyPath) as IPCHandler<boolean>;
    const channel = channelPrefix.concat(".").concat(keyPath.join("."));
    registerIPCChannel(channel, handler.withEvent, handler.listener);
  }
};

/**
 * Build a preload object for exposing APIs to the renderer process
 * @param api - API object to build preload object from
 * @returns Object with true values for all handler paths
 */
export const buildPreloadObject = (
  api: DarkwriteAPI = DarkwriteElectronAPI,
) => {
  const handlerKeyPaths = getRecursiveKeyPaths(api, (value) => value instanceof IPCHandler);
  const preloadObject = {};
  // Replace all handler paths with true values for the preload script
  for (const keyPath of handlerKeyPaths) {
    deepAssignProperty(preloadObject, keyPath, true);
  }
  return preloadObject;
};

/**
 * Initialize the Electron API by registering all handlers
 * Sets up IPC communication between main and renderer processes
 */
export const InitializeElectronAPI = () => {
  ipcMain.handle("$darkwrite.build-preload-api-object", async () => {
    return buildPreloadObject();
  });
  registerAPIHandlers("api");
}