import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./i18n";
import "./globals.css";
import data from "@emoji-mart/data";
import { init } from "emoji-mart";
import { APIClientMode, DarkwriteAPIClient } from "./api/api-client";
import { useLocalStore } from "./context/local-state";

/**
 * Render the main application component
 * Initializes emoji mart with data and mounts the App component
 */
const renderApplication = () => {
  console.log("Rendering application");
  init({ data });
  const rootElement = document.getElementById("root");
  console.log("Root element:", rootElement);
  if (rootElement) {
    ReactDOM.createRoot(rootElement).render(
      <App />
    );
  } else {
    console.error("Root element not found!");
  }
};

/**
 * Initialize application services and dependencies
 * Sets up API clients, workspace state, and renders the application
 */
const initializeApplication = async () => {
  console.log("Initializing application");
  
  const isElectron = typeof window !== "undefined" && (window as any).isElectron === true;

  try {
    if (isElectron) {
      await (window as any).initPreload?.();
      await DarkwriteAPIClient.initialize(APIClientMode.LOCAL);

      const state = useLocalStore.getState();
      const { workspaces } = await DarkwriteAPIClient.workspace.getAll();

      if (!state.workspaceId || workspaces.findIndex(w => w.id === state.workspaceId) === -1) {
        useLocalStore.setState(() => ({ workspaceId: workspaces.at(0)?.id }));
      }
    } else {
      console.warn("Electron APIs not available. Backend disabled; UI will render only.");
    }
  } catch (error) {
    console.error("Initialization error:", error);
  }

  renderApplication();
};

// Start the application initialization process
console.log("Starting application initialization");
initializeApplication();