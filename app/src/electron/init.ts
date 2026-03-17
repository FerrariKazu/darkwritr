import log from "electron-log/main.js";
import { Paths } from "./lib/paths";
import { app, BrowserWindow, protocol, shell, screen } from "electron";
import { ElectronPrefsModel } from "./prefs";
import { InitializeElectronAPI } from "./ipc/api";
import { constructWindow } from "./window";
import path, { join } from "path";
import { is } from "@electron-toolkit/utils";
import { webcontentsUrl } from "./metadata.json";
import { initAppMenu } from "./menu";
import { AppDataSource } from "./db";
import { fileURLToPath } from "url";
import { WorkspaceService } from "./service/workspace.service";
import { initDevtools } from "./debug/server";
import { embedProtocolHandler } from "./ipc/embed-protocol-handler";
import { HealthService } from "./service/health.service";

/**
 * Electron application initialization module
 * Sets up the main process, window management, and application services
 */

/** Current module filename and directory */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Development server URL for hot reloading */
const DEV_SERVER_URL =
  process.env["ELECTRON_RENDERER_URL"] ?? "http://localhost:5173";

/** Main application window reference */
let mainWindow: BrowserWindow | null;

/**
 * Create the main application window
 * Sets up IPC, window properties, and loads the application
 */
async function createMainWindow() {
  console.log("Creating main window");
  log.info("Creating main window");
  
  // Initialize Electron IPC APIs
  console.log("Initializing Electron IPC APIs");
  log.info("Initializing Electron IPC APIs");
  InitializeElectronAPI();
  
  // Create browser window with preferences
  console.log("Creating BrowserWindow");
  log.info("Creating BrowserWindow");
  const windowOptions = constructWindow(ElectronPrefsModel.get());
  console.log("Window options:", windowOptions);
  log.info("Window options:", windowOptions);
  
  mainWindow = new BrowserWindow(windowOptions);
  console.log("BrowserWindow created:", mainWindow);
  log.info("BrowserWindow created:", mainWindow);
  
  // Ensure window has proper dimensions and is on screen
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;
  
  // Set reasonable default size if not already set
  if (!windowOptions.width || windowOptions.width < 300) {
    windowOptions.width = Math.min(1200, width * 0.8);
  }
  if (!windowOptions.height || windowOptions.height < 200) {
    windowOptions.height = Math.min(800, height * 0.8);
  }
  
  // Center the window on the primary display
  const x = Math.round((width - windowOptions.width) / 2);
  const y = Math.round((height - windowOptions.height) / 2);
  
  mainWindow.setBounds({
    x: Math.max(0, x),
    y: Math.max(0, y),
    width: windowOptions.width,
    height: windowOptions.height
  });
  
  console.log("Window bounds set to:", mainWindow.getBounds());
  log.info("Window bounds set to:", mainWindow.getBounds());
  
  // Make sure the window is visible and focused
  console.log("Showing window");
  log.info("Showing window");
  mainWindow.show();
  mainWindow.focus();
  console.log("Window shown and focused");
  log.info("Window shown and focused");

  // Handle external link navigation
  console.log("Setting up window open handler");
  log.info("Setting up window open handler");
  mainWindow.webContents.setWindowOpenHandler(({ url }: { url: string }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  // Load application content
  const isDevMode = is.dev && process.env.NODE_ENV !== "production";
  console.log("isDevMode:", isDevMode);
  console.log("is.dev:", is.dev);
  console.log("process.env.NODE_ENV:", process.env.NODE_ENV);
  log.info("isDevMode:", isDevMode);
  log.info("is.dev:", is.dev);
  log.info("process.env.NODE_ENV:", process.env.NODE_ENV);
  
  if (isDevMode && DEV_SERVER_URL) {
    // Load from development server in development mode
    try {
      console.log("Loading development server URL:", DEV_SERVER_URL);
      log.info("Loading development server URL:", DEV_SERVER_URL);
      await mainWindow.loadURL(DEV_SERVER_URL);
      mainWindow.webContents.openDevTools({ mode: "detach" });
    } catch (error) {
      console.error("Failed to load development server URL:", error);
      log.error("Failed to load development server URL:", error);
    }
  } else {
    // Load from built files in production mode
    const filePath = join(__dirname, webcontentsUrl);
    console.log("Attempting to load file:", filePath);
    console.log("__dirname:", __dirname);
    console.log("webcontentsUrl:", webcontentsUrl);
    log.info("Attempting to load file:", filePath);
    log.info("__dirname:", __dirname);
    log.info("webcontentsUrl:", webcontentsUrl);
    
    // Check if file exists
    try {
      const fs = await import('fs');
      console.log("Checking if file exists:", filePath);
      log.info("Checking if file exists:", filePath);
      if (fs.existsSync(filePath)) {
        console.log("File exists, attempting to load");
        log.info("File exists, attempting to load");
        console.log("Loading file:", filePath);
        log.info("Loading file:", filePath);
        await mainWindow.loadFile(filePath);
        console.log("File loaded successfully");
        log.info("File loaded successfully");
        console.log("Window should now be visible");
        log.info("Window should now be visible");
      } else {
        console.log("File does not exist, trying alternative paths");
        log.info("File does not exist, trying alternative paths");
        
        // Try alternative paths
        const alternativePaths = [
          join(__dirname, "../dist/index.html"),
          join(__dirname, "../../dist/index.html"),
          join((process as any).resourcesPath || '', "app.asar.unpacked/dist/index.html"),
          join((process as any).resourcesPath || '', "app/dist/index.html"),
          "./dist/index.html"
        ];
        
        let fileLoaded = false;
        for (const altPath of alternativePaths) {
          console.log("Trying path:", altPath);
          log.info("Trying path:", altPath);
          try {
            if (fs.existsSync(altPath)) {
              console.log("Found file at alternative path, loading:", altPath);
              log.info("Found file at alternative path, loading:", altPath);
              await mainWindow.loadFile(altPath);
              fileLoaded = true;
              break;
            } else {
              console.log("File does not exist at path:", altPath);
              log.info("File does not exist at path:", altPath);
            }
          } catch (pathError) {
            console.log("Path check failed:", altPath, pathError);
            log.info("Path check failed:", altPath, pathError);
          }
        }
        
        if (!fileLoaded) {
          // If all paths fail, show an error
          console.error("Failed to find index.html file at any expected location");
          log.error("Failed to find index.html file at any expected location");
          mainWindow.webContents.executeJavaScript(`
            document.body.innerHTML = '<div style="color: white; font-family: sans-serif; padding: 20px;"><h1>Darkwrite Error</h1><p>Could not find the application files. Please check the installation.</p><p>Expected file locations:</p><ul>${alternativePaths.map(p => `<li>${p}</li>`).join('')}</ul></div>';
          `);
        }
      }
    } catch (error) {
      console.error("Failed to load file:", error);
      log.error("Failed to load file:", error);
    }
  }
  
  // Initialize application menu
  console.log("Initializing application menu");
  log.info("Initializing application menu");
  initAppMenu();
  console.log("Application menu initialized");
  log.info("Application menu initialized");
  
  // Log final window state
  console.log("Final window state - isVisible:", mainWindow.isVisible(), "isFocused:", mainWindow.isFocused());
  log.info("Final window state - isVisible:", mainWindow.isVisible(), "isFocused:", mainWindow.isFocused());
}

/**
 * Set up window event handlers
 * Manages application lifecycle events related to windows
 */
function setupWindowEventHandlers() {
  // Quit when all windows are closed (except on macOS)
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
      mainWindow = null;
    }
  });

  // Recreate window when activated (macOS)
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
}

/**
 * Initialize the Electron application
 * Sets up all services, databases, and creates the main window
 */
export async function initializeApplication() {
  console.log("Starting initializeApplication");
  log.info("Starting initializeApplication");
  
  // Initialize application paths
  console.log("Initializing paths");
  log.info("Initializing paths");
  await Paths.initialize();
  console.log("Paths initialized");
  log.info("Paths initialized");
  
  // Initialize user preferences
  console.log("Initializing user preferences");
  log.info("Initializing user preferences");
  const prefs = await ElectronPrefsModel.initialize();
  console.log("User preferences initialized");
  log.info("User preferences initialized");
  
  // Initialize logging
  console.log("Initializing logging");
  log.info("Initializing logging");
  log.initialize();
  console.log("Logging initialized");
  log.info("Logging initialized");
  
  // Set session data directory to avoid polluting user data
  console.log("Setting session data directory");
  log.info("Setting session data directory");
  app.setPath("sessionData", Paths.SESSION_DATA_DIR);
  console.log("Session data directory set");
  log.info("Session data directory set");
  
  // Set up window event handlers
  console.log("Setting up window event handlers");
  log.info("Setting up window event handlers");
  setupWindowEventHandlers();
  console.log("Window event handlers set up");
  log.info("Window event handlers set up");
  
  // Initialize database
  console.log("Initializing database");
  log.info("Initializing database");
  try {
    console.log("About to initialize AppDataSource");
    log.info("About to initialize AppDataSource");
    await AppDataSource.initialize();
    console.log("Database initialized successfully");
    log.info("Database initialized successfully");
  } catch (error) {
    console.error("Failed to initialize database:", error);
    log.error("Failed to initialize database:", error);
    throw error;
  }
  
  // Initialize default workspace
  console.log("Initializing default workspace");
  log.info("Initializing default workspace");
  try {
    await new WorkspaceService().initializeDefaultWorkspace();
    console.log("Default workspace initialized");
    log.info("Default workspace initialized");
  } catch (error) {
    console.error("Failed to initialize default workspace:", error);
    log.error("Failed to initialize default workspace:", error);
  }
  
  // Run health checks
  console.log("Running health checks");
  log.info("Running health checks");
  try {
    const healthService = new HealthService();
    await healthService.fixCollidingOrderKeys();
    console.log("Health checks completed");
    log.info("Health checks completed");
  } catch (error) {
    console.error("Health checks failed:", error);
    log.error("Health checks failed:", error);
  }
  
  // Set up embed protocol handler
  console.log("Setting up embed protocol handler");
  log.info("Setting up embed protocol handler");
  try {
    protocol.handle("embed", embedProtocolHandler);
    console.log("Embed protocol handler set up");
    log.info("Embed protocol handler set up");
  } catch (error) {
    console.error("Failed to set up embed protocol handler:", error);
    log.error("Failed to set up embed protocol handler:", error);
  }
  
  // Create main window
  console.log("Creating main window");
  log.info("Creating main window");
  createMainWindow();
  
  // Initialize development tools in development mode
  console.log("Initializing development tools");
  log.info("Initializing development tools");
  if (is.dev) initDevtools(1200);
  console.log("Finished initializeApplication");
  log.info("Finished initializeApplication");
}