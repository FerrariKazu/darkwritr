import { create } from 'zustand';
import { Note } from '@/common/types/note';

interface NoteStore {
  notes: Record<string, Note>;
  updateNote: (noteId: string, note: Partial<Note>) => void;
}

export const useNoteStore = create<NoteStore>((set) => ({
  notes: {},
  updateNote: (noteId, note) =>
    set((state) => ({
      notes: {
        ...state.notes,
        [noteId]: { ...state.notes[noteId], ...note },
      },
    })),
}));