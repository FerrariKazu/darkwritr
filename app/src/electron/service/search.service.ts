import { ServiceContainer } from "../service-container";
import { Note } from "../entity";
import { SearchNotesDTO } from "@/common/dto/request/search.request";
import { SearchInNoteResponseDTO, SearchResultItem, SearchResultsDTO } from "@/common/dto/response/search.response";
import { NoteContent } from "@/common/note-content";

function extractTextFromContents(contents: any): string {
  let acc: string[] = [];
  const visit = (node: any) => {
    if (!node) return;
    if (typeof node === "string") {
      acc.push(node);
    } else if (Array.isArray(node)) {
      node.forEach(visit);
    } else if (typeof node === "object") {
      for (const key of Object.keys(node)) {
        visit(node[key]);
      }
    }
  };
  visit(contents);
  return acc.join(" \n ");
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export class SearchService {
  async searchNotes(dto: SearchNotesDTO): Promise<SearchResultsDTO> {
    const startIndex = performance.now();
    const notes = await ServiceContainer.noteService.getAllByWorkspaceId(dto.workspaceId);

    // Build corpus of note texts
    const corpus: { note: Note; text: string }[] = [];
    for (const note of notes) {
      const nc: NoteContent = await ServiceContainer.documentService.getNoteContent(note.id);
      const text = [note.title, extractTextFromContents(nc.contents)].join(" \n ");
      corpus.push({ note, text });
    }
    const indexingTimeMs = performance.now() - startIndex;

    const startQuery = performance.now();
    const queryTokens = tokenize(dto.query);

    // Compute document frequencies (DF)
    const df: Map<string, number> = new Map();
    corpus.forEach(({ text }) => {
      const uniq = new Set(tokenize(text));
      uniq.forEach((t) => df.set(t, (df.get(t) || 0) + 1));
    });
    const N = corpus.length || 1;

    const results: SearchResultItem[] = corpus.map(({ note, text }) => {
      const tokens = tokenize(text);
      const tf: Map<string, number> = new Map();
      tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
      let score = 0;
      for (const q of queryTokens) {
        const _tf = (tf.get(q) || 0) / Math.max(tokens.length, 1);
        const _idf = Math.log((N + 1) / ((df.get(q) || 0) + 1));
        score += _tf * _idf;
      }
      // Simple snippet around first occurrence
      const firstIdx = text.toLowerCase().indexOf(queryTokens[0]?.toLowerCase() || "");
      const snippet = firstIdx >= 0 ? text.substring(Math.max(0, firstIdx - 60), Math.min(text.length, firstIdx + 60)) : text.slice(0, 120);

      return {
        noteId: note.id,
        title: note.title,
        snippet,
        score,
        createdAt: note.createdAt,
        modifiedAt: note.modifiedAt,
      };
    })
      .filter(r => r.score > 0 || dto.query.trim().length > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, dto.limit ?? 50);

    const metrics = { indexingTimeMs, queryTimeMs: performance.now() - startQuery };
    return { results, metrics };
  }

  async searchInNote(noteId: string, query: string): Promise<SearchInNoteResponseDTO> {
    const startIndex = performance.now();
    const nc: NoteContent = await ServiceContainer.documentService.getNoteContent(noteId);
    const text = extractTextFromContents(nc.contents);
    const indexingTimeMs = performance.now() - startIndex;

    const startQuery = performance.now();
    const lower = text.toLowerCase();
    const q = query.toLowerCase();
    const matches: { start: number; end: number }[] = [];
    let idx = lower.indexOf(q);
    while (idx !== -1) {
      matches.push({ start: idx, end: idx + q.length });
      idx = lower.indexOf(q, idx + q.length);
    }
    const around = matches[0]?.start ?? 0;
    const snippet = text.substring(Math.max(0, around - 60), Math.min(text.length, around + 60));
    const metrics = { indexingTimeMs, queryTimeMs: performance.now() - startQuery };
    return { noteId, query, matches, snippet, metrics };
  }
}