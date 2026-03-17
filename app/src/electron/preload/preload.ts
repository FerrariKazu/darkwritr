import { deepAssignProperty, getRecursiveKeyPaths } from "@common/object";
import { contextBridge, ipcRenderer, webUtils } from "electron";
// import { DarkwriteElectronAPI } from "../ipc/api";
// import { DarkwriteAPI, IPCHandler } from "../ipc/handler";

/**
 * Wraps around ipcRenderer.invoke() to type APIs
 * @template T Expected return type of invocation. This method's return type will be a Promise of that type.
 * @param channel IPC channel which will be handled
 * @param args Every other parameter which will be passed into ipcRenderer.invoke()
 * @returns Promise resolving to the expected return type
 */
const invokeAPI = <T = void>(channel: string, ...args: unknown[]): Promise<T> =>
  <Promise<T>>ipcRenderer.invoke(channel, ...args);

/** Tracks whether the API has been initialized */
let isInitialized = false;

/**
 * Requests a list of API handlers from the main process, then builds a wrapper object around them.
 * This function should be awaited before the frontend is rendered.
 */
export const initializeAPI = async () => {
  // Prevent multiple initializations
  if (isInitialized) return;
  
  // Get a nested object in which all handler functions are equal to `true`
  const apiObject = await ipcRenderer.invoke(
    "$darkwrite.build-preload-api-object",
  );
  
  // Get the list of IPC channels, which are derived from the object's keys
  const handlerKeyPaths = getRecursiveKeyPaths(apiObject, (value) => value === true);
  const apiWrapper = {};
  
  // Create wrapper functions for each IPC channel
  for (const keyPath of handlerKeyPaths) {
    const channel = "api".concat(".").concat(keyPath.join("."));
    const handlerFunction = async (...args: unknown[]) => {
      const result = await invokeAPI<unknown>(channel, ...args);
      return result;
    };
    // Replace each `true` with a wrapper to ipcRenderer.invoke
    deepAssignProperty(apiWrapper, keyPath, handlerFunction);
  }
  
  // Expose the API to the renderer process
  contextBridge.exposeInMainWorld("api", apiWrapper);
  isInitialized = true;
};

contextBridge.exposeInMainWorld("webUtils", webUtils);
contextBridge.exposeInMainWorld("initPreload", initializeAPI);
contextBridge.exposeInMainWorld("isElectron", true);