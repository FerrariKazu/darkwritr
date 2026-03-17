export interface SearchFilters {
  startDate?: Date;
  endDate?: Date;
  tags?: string[]; // matched against note propertyValues if available
  contentTypes?: string[]; // optional future use
}

export interface SearchNotesDTO {
  workspaceId: string;
  query: string;
  filters?: SearchFilters;
  limit?: number;
}

export interface SearchInNoteDTO {
  noteId: string;
  query: string;
  limit?: number;
}