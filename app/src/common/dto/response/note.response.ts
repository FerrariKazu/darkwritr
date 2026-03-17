import { NoteContent } from "@/common/note-content";

/**
 * Data Transfer Object for Note entities
 * Represents a note in the system with all its properties
 */
export interface NoteDTO {
  /** Unique identifier for the note */
  id: string;
  /** Title of the note */
  title: string;
  /** Optional icon for the note */
  icon?: string | null;
  /** ID of the parent note (for hierarchical organization) */
  parentId?: string | null;
  /** Creation timestamp */
  createdAt: Date;
  /** Last modification timestamp */
  modifiedAt: Date;
  /** When the note was moved to trash (if applicable) */
  trashedAt?: Date | null;
  /** Position hint for ordering notes */
  orderHint: string;
  /** Position hint for ordering favorite notes */
  favoriteOrderHint: string;
  /** Whether the note is marked as favorite */
  isFavorite?: boolean | null;
  /** Whether the note is in the trash */
  isTrashed?: boolean | null;
  /** Custom property values for the note */
  propertyValues?: Record<string, string> | null;
  /** Owner of the note */
  userId?: string | null;
  /** ID of the database this note belongs to */
  databaseId?: string | null;
  /** ID of the workspace this note belongs to */
  workspaceId: string | null;
}

/**
 * Response DTO containing a collection of notes
 * Used when fetching multiple notes
 */
export interface NotesResponseDTO {
  /** Record of notes indexed by their IDs */
  notes: Record<string, NoteDTO>;
}

/**
 * Response DTO containing a single note
 * Used when fetching a specific note
 */
export interface NoteResponseDTO {
  /** The requested note or null if not found */
  note: NoteDTO | null;
}

/**
 * Response DTO containing note content
 * Used when fetching the document content of a note
 */
export interface NoteContentResponseDTO {
  /** The note's document content */
  document: NoteContent;
}