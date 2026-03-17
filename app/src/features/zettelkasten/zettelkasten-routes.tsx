import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";

// Lazy load components for better performance
const ZettelkastenPlanView = lazy(() => import("./zettelkasten-plan-view"));
const ZettelkastenNoteView = lazy(() => import("./zettelkasten-note-view"));

export default function ZettelkastenRoutes() {
  return (
    <Routes>
      <Route path="/plan/:planId" element={
        <Suspense fallback={<div className="p-4">Loading plan...</div>}>
          <ZettelkastenPlanView />
        </Suspense>
      } />
      <Route path="/note/:noteId" element={
        <Suspense fallback={<div className="p-4">Loading note...</div>}>
          <ZettelkastenNoteView />
        </Suspense>
      } />
    </Routes>
  );
}