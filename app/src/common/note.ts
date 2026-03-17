import { NoteDTO } from "./dto";

/**
 * Resolves the ancestor tree for a given note ID
 * Traverses up the note hierarchy to find all parent notes
 * 
 * @param noteId - The ID of the note to resolve ancestors for
 * @param notes - Record of all notes indexed by ID
 * @returns Array of ancestor notes, ordered from immediate parent to root
 */
export function getAncestorNotes(noteId: string, notes: Record<string, NoteDTO>): NoteDTO[] {
  const ancestorNotes: NoteDTO[] = [];
  
  // Return empty array if note doesn't exist or has no parent
  if (!notes[noteId] || !("parentId" in notes[noteId])) {
    return [];
  }
  
  // Traverse up the note hierarchy
  let currentNoteId = notes[noteId].parentId;
  
  while (currentNoteId != null) {
    const parentNote = notes[currentNoteId];
    
    // Break if parent note doesn't exist
    if (!parentNote) {
      break;
    }
    
    // Add parent to ancestor list
    ancestorNotes.push(parentNote);
    
    // Move to the parent's parent
    currentNoteId = parentNote.parentId;
  }
  
  return ancestorNotes;
}