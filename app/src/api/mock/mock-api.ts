import { IDesktopAPI, IEmbedAPI, INoteAPI, ISettingsAPI, IThemeAPI, IWorkspaceAPI } from "@/common/contract";
import { CreateNoteDTO, NoteContentResponseDTO, NoteResponseDTO, NotesResponseDTO, UpdateNoteDTO } from "@/common/dto";
import { CreateEmbedDTO } from "@/common/dto/request/embed.request";
import { CreateWorkspaceDTO, UpdateWorkspaceDTO } from "@/common/dto/request/workspace.request";
import { EmbedResponseDTO } from "@/common/dto/response/embed.response";
import { ThemesResponseDTO } from "@/common/dto/response/theme.response";
import { WorkspaceResponseDTO, WorkspacesResponseDTO } from "@/common/dto/response/workspace.response";
import { Font } from "@/common/font";
import { DarkwriteUserSettings, SettingsModel } from "@/common/settings";
import { DEFAULT_THEMES } from "@/common/themes";
import { getDefaultWorkspaceConfiguration } from "@/lib/workspace-config";
import { ISearchAPI } from "@/common/contract";
import { SearchNotesDTO, SearchInNoteDTO } from "@/common/dto/request/search.request";
import { SearchResultsDTO, SearchInNoteResponseDTO } from "@/common/dto/response/search.response";

/**
 * Mock implementation of the Note API for browser development
 */
export class MockNoteAPI implements INoteAPI {
  async create(dto: CreateNoteDTO): Promise<NoteResponseDTO> {
    console.log("MockNoteAPI: create", dto);
    return {
      note: {
        id: "mock-note-id",
        title: dto.title,
        createdAt: new Date(),
        modifiedAt: new Date(),
        orderHint: "a1",
        favoriteOrderHint: "a1",
        workspaceId: dto.workspaceId,
      }
    };
  }

  async update(id: string, dto: UpdateNoteDTO): Promise<NoteResponseDTO> {
    console.log("MockNoteAPI: update", id, dto);
    return {
      note: {
        id: id,
        title: dto.title || "Updated Mock Note",
        createdAt: new Date(),
        modifiedAt: new Date(),
        orderHint: "a1",
        favoriteOrderHint: "a1",
        workspaceId: "browser-mock-workspace",
      }
    };
  }

  async delete(id: string): Promise<void> {
    console.log("MockNoteAPI: delete", id);
    return Promise.resolve();
  }

  async getAllByWorkspaceId(workspaceId: string): Promise<NotesResponseDTO> {
    console.log("MockNoteAPI: getAllByWorkspaceId", workspaceId);
    // Return some mock notes to make the UI show content
    return {
      notes: {
        "mock-note-1": {
          id: "mock-note-1",
          title: "Welcome to Darkwrite",
          createdAt: new Date(Date.now() - 86400000), // 1 day ago
          modifiedAt: new Date(),
          orderHint: "a1",
          favoriteOrderHint: "a1",
          workspaceId: workspaceId,
        },
        "mock-note-2": {
          id: "mock-note-2",
          title: "Getting Started",
          createdAt: new Date(Date.now() - 43200000), // 12 hours ago
          modifiedAt: new Date(Date.now() - 3600000), // 1 hour ago
          orderHint: "a2",
          favoriteOrderHint: "a2",
          workspaceId: workspaceId,
        }
      }
    };
  }

  async getById(id: string): Promise<NoteResponseDTO> {
    console.log("MockNoteAPI: getById", id);
    return {
      note: {
        id: id,
        title: "Mock Note",
        createdAt: new Date(),
        modifiedAt: new Date(),
        orderHint: "a1",
        favoriteOrderHint: "a1",
        workspaceId: "browser-mock-workspace",
      }
    };
  }

  async getDocument(id: string): Promise<NoteContentResponseDTO> {
    console.log("MockNoteAPI: getDocument", id);
    return {
      document: {
        contents: {},
        customizations: {}
      }
    };
  }

  async setDocument(id: string, serializedDocument: string): Promise<void> {
    console.log("MockNoteAPI: setDocument", id, serializedDocument);
    return Promise.resolve();
  }

  async duplicate(id: string): Promise<NoteResponseDTO> {
    console.log("MockNoteAPI: duplicate", id);
    return {
      note: {
        id: "mock-note-duplicated",
        title: "Copy of Mock Note",
        createdAt: new Date(),
        modifiedAt: new Date(),
        orderHint: "a3",
        favoriteOrderHint: "a3",
        workspaceId: "browser-mock-workspace",
      }
    };
  }
}

/**
 * Mock implementation of the Workspace API for browser development
 */
export class MockWorkspaceAPI implements IWorkspaceAPI {
  async create(dto: CreateWorkspaceDTO): Promise<WorkspaceResponseDTO> {
    console.log("MockWorkspaceAPI: create", dto);
    return {
      workspace: {
        id: "mock-workspace-id",
        name: dto.name || "Default Workspace",
        created_at: new Date(),
        config: getDefaultWorkspaceConfiguration()
      }
    };
  }

  async update(id: string, dto: UpdateWorkspaceDTO): Promise<WorkspaceResponseDTO> {
    console.log("MockWorkspaceAPI: update", id, dto);
    return {
      workspace: {
        id: id,
        name: dto.name || "Updated Workspace",
        created_at: new Date(),
        config: getDefaultWorkspaceConfiguration()
      }
    };
  }

  async getAll(): Promise<WorkspacesResponseDTO> {
    console.log("MockWorkspaceAPI: getAll");
    return {
      workspaces: [{
        id: "browser-mock-workspace",
        name: "Mock Workspace",
        created_at: new Date(),
        config: getDefaultWorkspaceConfiguration()
      }]
    };
  }

  async delete(id: string): Promise<void> {
    console.log("MockWorkspaceAPI: delete", id);
    return Promise.resolve();
  }
}

/**
 * Mock implementation of the Embed API for browser development
 */
export class MockEmbedAPI implements IEmbedAPI {
  async create(dto: CreateEmbedDTO): Promise<EmbedResponseDTO> {
    console.log("MockEmbedAPI: create", dto);
    return {
      embed: {
        id: "mock-embed-id",
        fileType: dto.fileType,
        fileSize: 0,
        uploadedAt: new Date(),
        workspaceId: dto.workspaceId,
        url: "mock-url",
      }
    };
  }

  async getById(id: string): Promise<EmbedResponseDTO> {
    console.log("MockEmbedAPI: getById", id);
    return {
      embed: {
        id: id,
        fileType: "image/png",
        fileSize: 0,
        uploadedAt: new Date(),
        workspaceId: "browser-mock-workspace",
        url: "mock-url",
      }
    };
  }
}

/**
 * Mock implementation of the Settings API for browser development
 */
export class MockSettingsAPI implements ISettingsAPI {
  async getUserSettings(): Promise<DarkwriteUserSettings> {
    console.log("MockSettingsAPI: getUserSettings");
    return SettingsModel.getDefaults();
  }

  async saveUserSettings(settings: DarkwriteUserSettings): Promise<void> {
    console.log("MockSettingsAPI: saveUserSettings", settings);
    return Promise.resolve();
  }
}

/**
 * Mock implementation of the Theme API for browser development
 */
export class MockThemeAPI implements IThemeAPI {
  async getThemes(): Promise<ThemesResponseDTO> {
    console.log("MockThemeAPI: getThemes");
    return {
      themes: DEFAULT_THEMES
    };
  }
}

/**
 * Mock implementation of the Desktop API for browser development
 */
export class MockDesktopAPI implements IDesktopAPI {
  async getFontList(): Promise<Font[]> {
    console.log("MockDesktopAPI: getFontList");
    return [
      { family: "Arial", monospace: false },
      { family: "Courier New", monospace: true },
      { family: "Georgia", monospace: false },
      { family: "Times New Roman", monospace: false },
      { family: "Verdana", monospace: false },
    ];
  }
}

export class MockSearchAPI implements ISearchAPI {
  async searchNotes(dto: SearchNotesDTO): Promise<SearchResultsDTO> {
    // Very simple mock: return two fake results
    const q = dto.query.trim();
    const baseSnippet = `This is a mock snippet for query: ${q}`;
    return {
      results: [
        { noteId: "mock-note-1", title: "Welcome to Darkwrite", snippet: baseSnippet, score: 0.5 },
        { noteId: "mock-note-2", title: "Getting Started", snippet: baseSnippet, score: 0.4 },
      ],
      metrics: { queryTimeMs: 1 }
    };
  }

  async searchInNote(dto: SearchInNoteDTO): Promise<SearchInNoteResponseDTO> {
    const q = dto.query.trim();
    const snippet = `This is a mock snippet around '${q}'`;
    return { noteId: dto.noteId, query: q, matches: [{ start: 10, end: 10 + q.length }], snippet, metrics: { queryTimeMs: 1 } };
  }
}