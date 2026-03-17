export interface SearchMatchPosition {
  start: number;
  end: number;
}

export interface SearchResultItem {
  noteId: string;
  title: string;
  snippet: string;
  score: number;
  createdAt?: Date;
  modifiedAt?: Date;
  matchPositions?: SearchMatchPosition[];
}

export interface SearchPerformanceMetrics {
  indexingTimeMs?: number;
  queryTimeMs: number;
}

export interface SearchResultsDTO {
  results: SearchResultItem[];
  metrics: SearchPerformanceMetrics;
}

export interface SearchInNoteResponseDTO {
  noteId: string;
  query: string;
  matches: SearchMatchPosition[];
  snippet?: string;
  metrics: SearchPerformanceMetrics;
}