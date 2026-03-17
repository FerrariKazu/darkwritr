import { IDesktopAPI, IEmbedAPI, INoteAPI, ISettingsAPI, IThemeAPI, IWorkspaceAPI } from "@/common/contract";
import { EmbedLocalAdapter } from "./local/embed-local-adapter";
import { SettingsModel } from "@/common/settings";
import { DEFAULT_THEMES } from "@/common/themes";
import { getDefaultWorkspaceConfiguration } from "@/lib/workspace-config";
import { ISearchAPI } from "@/common/contract";

// Type definitions for mock APIs
type MockNoteAPIType = INoteAPI | null;
type MockWorkspaceAPIType = IWorkspaceAPI | null;
type MockEmbedAPIType = IEmbedAPI | null;
type MockSettingsAPIType = ISettingsAPI | null;
type MockThemeAPIType = IThemeAPI | null;
type MockDesktopAPIType = IDesktopAPI | null;
let mockNoteAPI: MockNoteAPIType = null;
let mockWorkspaceAPI: MockWorkspaceAPIType = null;
let mockEmbedAPI: MockEmbedAPIType = null;
let mockSettingsAPI: MockSettingsAPIType = null;
let mockThemeAPI: MockThemeAPIType = null;
let mockDesktopAPI: MockDesktopAPIType = null;

if (import.meta.env.DEV) {
  import("./mock/mock-api").then((module) => {
    console.log("Mock APIs loaded");
    mockNoteAPI = new module.MockNoteAPI();
    mockWorkspaceAPI = new module.MockWorkspaceAPI();
    mockEmbedAPI = new module.MockEmbedAPI();
    mockSettingsAPI = new module.MockSettingsAPI();
    mockThemeAPI = new module.MockThemeAPI();
    mockDesktopAPI = new module.MockDesktopAPI();
    console.log("Mock API instances created");
  });
}

export enum APIClientMode {
  LOCAL = "local",
  CLOUD = "cloud",
  MOCK = "mock"
}

export class DarkwriteAPIClient {
  public static note: INoteAPI;
  public static embed: IEmbedAPI;
  public static workspace: IWorkspaceAPI;
  public static settings: ISettingsAPI;
  public static theme: IThemeAPI;
  public static desktop: IDesktopAPI;
  public static search: ISearchAPI;

  private static initializeLocalAPIs() {
    console.log("Initializing local APIs");
    if (typeof window !== 'undefined' && (window as any).api) {
      const api = (window as any).api;
      this.note = api.note;
      this.workspace = api.workspace;
      this.settings = api.settings;
      this.embed = new EmbedLocalAdapter();
      this.theme = api.theme;
      this.desktop = api.desktop;
      this.search = api.search;
    } else {
      throw new Error("Local APIs are not available in this environment. Please run in Electron.");
    }
  }

  private static initializeCloudAPIs() {
    console.log("Initializing cloud APIs");
    this.initializeLocalAPIs();
  }

  private static async initializeMockAPIs() {
    console.log("Initializing mock APIs");
    const module = await import("./mock/mock-api");
    this.note = new module.MockNoteAPI();
    this.workspace = new module.MockWorkspaceAPI();
    this.settings = new module.MockSettingsAPI();
    this.embed = new module.MockEmbedAPI();
    this.theme = new module.MockThemeAPI();
    this.desktop = new module.MockDesktopAPI();
    this.search = new module.MockSearchAPI();
    console.log("Mock APIs initialized");
  }

  public static async initialize(mode: APIClientMode): Promise<void> {
    console.log("Initializing API client with mode:", mode);
    if (mode === APIClientMode.LOCAL) {
      this.initializeLocalAPIs();
    } else if (mode === APIClientMode.CLOUD) {
      this.initializeCloudAPIs();
    } else if (mode === APIClientMode.MOCK) {
      await this.initializeMockAPIs();
    }
  }
}