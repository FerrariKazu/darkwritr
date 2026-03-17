/**
 * This file contains the common interfaces for frontend API clients.
 * Electron-side handlers should implement these directly and expose them via the API bridge.
 * Clients talking to a cloud instance shall make the appropriate network requests instead.
 * Cloud-specific code should be kept separate from Electron to ensure browser portability.
 */
import { CreateNoteDTO, NoteContentResponseDTO, NoteResponseDTO, NotesResponseDTO, UpdateNoteDTO } from "./dto";
import { CreateEmbedDTO } from "./dto/request/embed.request";
import { CreateWorkspaceDTO, UpdateWorkspaceDTO } from "./dto/request/workspace.request";
import { EmbedResponseDTO } from "./dto/response/embed.response";
import { ThemesResponseDTO } from "./dto/response/theme.response";
import { WorkspaceResponseDTO, WorkspacesResponseDTO } from "./dto/response/workspace.response";
import { Font } from "./font";
import { DarkwriteUserSettings } from "./settings";
import { SearchInNoteDTO, SearchNotesDTO } from "./dto/request/search.request";
import { SearchInNoteResponseDTO, SearchResultsDTO } from "./dto/response/search.response";

/**
 * Interface for Note API operations
 * Provides CRUD operations for notes and document management
 */
export interface INoteAPI {
  /**
   * Create a new note
   * @param dto - Data for the new note
   * @returns Promise resolving to the created note
   */
  create: (dto: CreateNoteDTO) => Promise<NoteResponseDTO>;
  
  /**
   * Update an existing note
   * @param id - ID of the note to update
   * @param dto - Updated data for the note
   * @returns Promise resolving to the updated note
   */
  update: (id: string, dto: UpdateNoteDTO) => Promise<NoteResponseDTO>;
  
  /**
   * Delete a note
   * @param id - ID of the note to delete
   * @returns Promise resolving when deletion is complete
   */
  delete: (id: string) => Promise<void>;
  
  /**
   * Get all notes for a workspace
   * @param workspaceId - ID of the workspace
   * @returns Promise resolving to a collection of notes
   */
  getAllByWorkspaceId: (workspaceId: string) => Promise<NotesResponseDTO>;
  
  /**
   * Get a specific note by ID
   * @param id - ID of the note to retrieve
   * @returns Promise resolving to the requested note
   */
  getById: (id: string) => Promise<NoteResponseDTO>;
  
  /**
   * Get the document content of a note
   * @param id - ID of the note
   * @returns Promise resolving to the note's document content
   */
  getDocument: (id: string) => Promise<NoteContentResponseDTO>;
  
  /**
   * Set the document content of a note
   * @param id - ID of the note
   * @param serializedDocument - Stringified document content
   * @returns Promise resolving when the document is saved
   */
  setDocument: (id: string, serializedDocument: string) => Promise<void>;
  
  /**
   * Duplicate a note
   * @param id - ID of the note to duplicate
   * @returns Promise resolving to the duplicated note
   */
  duplicate: (id: string) => Promise<NoteResponseDTO>;
}

/**
 * Interface for Workspace API operations
 * Provides CRUD operations for workspaces
 */
export interface IWorkspaceAPI {
  /**
   * Create a new workspace
   * @param dto - Data for the new workspace
   * @returns Promise resolving to the created workspace
   */
  create: (dto: CreateWorkspaceDTO) => Promise<WorkspaceResponseDTO>;
  
  /**
   * Update an existing workspace
   * @param id - ID of the workspace to update
   * @param dto - Updated data for the workspace
   * @returns Promise resolving to the updated workspace
   */
  update: (id: string, dto: UpdateWorkspaceDTO) => Promise<WorkspaceResponseDTO>;
  
  /**
   * Get all workspaces
   * @returns Promise resolving to a collection of workspaces
   */
  getAll: () => Promise<WorkspacesResponseDTO>;
  
  /**
   * Delete a workspace
   * @param id - ID of the workspace to delete
   * @returns Promise resolving when deletion is complete
   */
  delete: (id: string) => Promise<void>;
}

/**
 * Interface for Embed API operations
 * Manages embedded resources like images
 */
export interface IEmbedAPI {
  /**
   * Create a new embedded resource
   * HTTP clients should build a multipart request using this DTO for compatibility
   * @param dto - Data for the new embedded resource
   * @returns Promise resolving to the created embed
   */
  create: (dto: CreateEmbedDTO) => Promise<EmbedResponseDTO>;
  
  /**
   * Get an embedded resource by ID
   * @param id - ID of the embed to retrieve
   * @returns Promise resolving to the requested embed
   */
  getById: (id: string) => Promise<EmbedResponseDTO>;
}

/**
 * Interface for Settings API operations
 * Manages user settings and preferences
 */
export interface ISettingsAPI {
  /**
   * Get user settings
   * @returns Promise resolving to the user's settings
   */
  getUserSettings: () => Promise<DarkwriteUserSettings>;
  
  /**
   * Save user settings
   * @param settings - Updated settings to save
   * @returns Promise resolving when settings are saved
   */
  saveUserSettings: (settings: DarkwriteUserSettings) => Promise<void>;
}

/**
 * Interface for Theme API operations
 * Manages application themes
 */
export interface IThemeAPI {
  /**
   * Get available themes
   * @returns Promise resolving to a collection of themes
   */
  getThemes: () => Promise<ThemesResponseDTO>;
}

/**
 * Interface for Desktop API operations
 * Provides desktop-specific functionality
 */
export interface IDesktopAPI {
  /**
   * Get list of available fonts on the system
   * @returns Promise resolving to an array of available fonts
   */
  getFontList: () => Promise<Font[]>;
}

export interface ISearchAPI {
  /**
   * Full-text search across notes with relevance ranking and filters
   */
  searchNotes: (dto: SearchNotesDTO) => Promise<SearchResultsDTO>;
  /**
   * Contextual search within a single note, returning match positions
   */
  searchInNote: (dto: SearchInNoteDTO) => Promise<SearchInNoteResponseDTO>;
}