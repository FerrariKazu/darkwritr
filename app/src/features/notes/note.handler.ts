import { UpdateNoteDTO } from "@/common/dto/request/note.request";
import { useNoteStore } from '@/stores/note.store';
import { DarkwriteAPIClient } from '@/api/api-client';

export const NoteHandler = {
  async toggleFavorite(noteId: string, currentState: boolean) {
    const updateDto: UpdateNoteDTO = {
      isFavorite: !currentState,
      favoriteOrderHint: currentState ? undefined : new Date().toISOString()
    };

    try {
      const response = await window.api.note.update(noteId, updateDto);
      const noteStore = useNoteStore.getState();
      noteStore.updateNote(noteId, response);
      
      // Refresh notes to ensure proper order
      await DarkwriteAPIClient.note.getAll();
      return true;
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
      throw error;
    }
  }
};