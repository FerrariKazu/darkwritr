import { app } from "electron";
import "reflect-metadata";
import { initializeApplication } from "./init";
import { setupDevReload } from "./dev-reload";

console.log("Starting Darkwrite Electron application");

// Set up development reload functionality
setupDevReload();

app.whenReady().then(() => initializeApplication());