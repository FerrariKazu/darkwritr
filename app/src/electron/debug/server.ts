import { is } from "@electron-toolkit/utils";
import { app, BrowserWindow } from "electron";
import http from "node:http";
import { createRequire } from 'node:module';

// we could utilize this server to test APIs without a frontend

let server: http.Server;

function getRuntimeInfo() {
  const electronVersion = process.versions.electron;
  const nodeVersion = process.versions.node;
  const isDev = is.dev;
  // Safely derive Electron-specific fields only if running inside Electron
  let commandLine: any = undefined;
  let isPackaged: boolean | undefined = undefined;
  let metrics: any = undefined;
  let windows: any[] = [];

  if (electronVersion) {
    try {
      const require = createRequire(import.meta.url);
      const electron = require('electron');
      const app = electron.app;
      const BrowserWindow = electron.BrowserWindow;
      commandLine = app.commandLine;
      isPackaged = app.isPackaged;
      metrics = app.getAppMetrics();
      windows = BrowserWindow.getAllWindows().map((w: any) => ({
        id: w.id,
        pageTitle: w.getTitle(),
        title: w.title,
        url: w.webContents.getURL(),
        userAgent: w.webContents.userAgent
      }));
    } catch {
      // ignore: not running inside Electron main process
    }
  }

  return {
    electronVersion,
    nodeVersion,
    commandLine,
    isPackaged,
    isDev,
    metrics,
    windows,
  };
}


function devtoolsHandler(req: http.IncomingMessage, res: http.ServerResponse<http.IncomingMessage>) {
  switch (req.url) {
    case "/": {
      const info = getRuntimeInfo();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(info));
      break; // Added break statement
    }
    default: {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    }
  }
}

export function initDevtools(port: number) {
  // Allow forcing devtools via env when running outside Electron
  const enabled = process.env.FORCE_DEVTOOLS === 'true' ? true : is.dev;
  if (!enabled) {
    return;
  }
  
  console.log(`[DEV] Starting devtools server...`);
  server = http.createServer((req, res) => {
    console.log(`[DEV] Handling devtools request: ${req.url}`);
    try {devtoolsHandler(req, res)}
    catch (error) {
      console.error('[DEV] Handler error:', error);
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Internal server error");
    }
  });
  
  // Handle port conflicts
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.log(`[DEV] Port ${port} is already in use, trying ${port + 1}...`);
      // Close the server before retrying
      server.close(() => {
        initDevtools(port + 1);
      });
    } else {
      console.error('[DEV] Server error:', error);
    }
  });
  
  server.listen(port, () => {
    console.log(`[DEV] Started devtools at http://localhost:${port}`);
  });
}