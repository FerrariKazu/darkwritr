import { WorkspaceHandler } from './workspace.handler';
import { NoteHandler } from '../notes/note.handler';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { useNoteStore } from '@/stores/note.store';

export const handleCreateWorkspace = async (name: string) => {
  try {
    const response = await WorkspaceHandler.create({
      name,
      config: {
        syncMode: "offline",
        defaultCodeLanguage: "plaintext"
      }
    });
    
    const workspaceStore = useWorkspaceStore.getState();
    workspaceStore.setCurrentWorkspace(response.workspace.id);
    return response.workspace;
  } catch (error) {
    console.error("Workspace creation failed:", error);
    throw error;
  }
};

export const handleToggleFavorite = async (noteId: string, isFavorite: boolean) => {
  try {
    const noteStore = useNoteStore.getState();
    const currentNote = noteStore.notes[noteId];
    
    if (!currentNote) {
      throw new Error('Note not found');
    }

    await NoteHandler.toggleFavorite(noteId, isFavorite);
    noteStore.updateNote(noteId, { ...currentNote, isFavorite: !isFavorite });
  } catch (error) {
    console.error("Favorite toggle failed:", error);
    throw error;
  }
};