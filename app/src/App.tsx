import { Layout } from "@/features/layout";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { useState, lazy, Suspense } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { EditorViewRouteHandler } from "./features/editor/editor-view";
import HomePage from "./features/home/home-page";
import { noteLoader } from "./lib/note-loader";
import FocusModeProvider from "./features/ai/focus-mode-provider";
import AIDemoDashboard from "./features/ai/demo-dashboard";
import ZettelkastenRoutes from "./features/zettelkasten/zettelkasten-routes";
import ZettelkastenTest from "./features/zettelkasten/zettelkasten-test";

/**
 * Main application component
 * Sets up routing, state management, and global providers
 */
function App() {
  console.log("Rendering App component");
  
  /**
   * Initialize QueryClient for data fetching and caching
   * Using useState with initializer function to ensure singleton instance
   */
  const [queryClient] = useState<QueryClient>(() => {
    console.log("Creating QueryClient");
    return new QueryClient();
  });

  return (
    <div className="w-full h-full overflow-hidden">
      <QueryClientProvider client={queryClient}>
        <FocusModeProvider>
          <HashRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />}></Route>
              <Route
                path="/page/:pageId"
                loader={noteLoader}
                element={<EditorViewRouteHandler />}
              ></Route>
              <Route path="/demo" element={<AIDemoDashboard />}></Route>
              <Route path="settings" element={<></>}></Route>
              <Route path="/zettelkasten/*" element={<ZettelkastenRoutes />}></Route>
              <Route path="/zettelkasten-test" element={
                <Suspense fallback={<div>Loading...</div>}>
                  <ZettelkastenTest />
                </Suspense>
              }></Route>
            </Route>
          </Routes>
        </HashRouter>
        </FocusModeProvider>
        <Toaster duration={5000} />
        {/* <ReactQueryDevtools initialIsOpen={false} /> */}
      </QueryClientProvider>
    </div>
  );
}

export default App;