import { DarkwriteAPIClient } from "@/api/api-client";
import { NoteContent } from "@/common/note-content";
import { NoteCustomization } from "@/common/note-customization";
import { Editor, EditorContent } from "@/features/editor/types";
import { persistContentDebounced } from "@/query/use-note-content";
import { produce } from "immer";
import { create } from "zustand";

/**
 * Interface for the editor store state
 * Manages the current editor instance, content, and customizations
 */
export interface EditorStore {
  /** Current editor instance */
  editor?: Editor;
  /** Editor content data */
  content: EditorContent;
  /** Note customization settings */
  customizations: NoteCustomization;
  /** ID of the current note */
  noteId: string;
}

/**
 * Zustand store for managing editor state
 * Provides reactive state management for the note editor
 */
export const useEditorStore = create<EditorStore>()(() => ({
  content: {},
  customizations: {},
  noteId: "",
}));

/**
 * Set the active editor instance in the store
 * @param editor - Editor instance to set, or undefined to clear
 */
export const setActiveEditorInstance = (editor?: Editor) => {
  useEditorStore.setState({ editor });
};

/**
 * Initialize the editor with note content and customizations
 * @param noteId - ID of the note being edited
 * @param document - Note content and customization data
 */
export function initializeEditor(noteId: string, document: NoteContent) {
  useEditorStore.setState({
    content: document.contents,
    customizations: document.customizations,
    noteId,
  });
}

/**
 * Save editor contents to the backend
 * Can debounce the save operation for performance
 * @param shouldDebounce - Whether to debounce the save operation
 */
function persistEditorContent(shouldDebounce = true) {
  const state = useEditorStore.getState();
  const document: NoteContent = {
    contents: state.content,
    customizations: state.customizations,
  };
  
  if (shouldDebounce) {
    persistContentDebounced(state.noteId, JSON.stringify(document));
  } else {
    DarkwriteAPIClient.note.setDocument(state.noteId, JSON.stringify(document));
  }
}

/**
 * Update editor content in the store and persist to backend
 * @param content - New editor content
 */
export function updateEditorContent(content: EditorContent) {
  useEditorStore.setState({ content });
  persistEditorContent();
}

/**
 * Update editor customizations in the store and persist to backend
 * @param customizations - New customization settings
 * @param shouldDebounce - Whether to debounce the save operation
 */
export function updateEditorCustomizations(
  customizations: NoteCustomization,
  shouldDebounce = false,
) {
  useEditorStore.setState({ customizations });
  persistEditorContent(shouldDebounce);
}