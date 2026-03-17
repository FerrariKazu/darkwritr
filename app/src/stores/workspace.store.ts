import { create } from 'zustand';
import { WorkspaceDTO } from '@/common/dto/response/workspace.response';

type WorkspaceState = {
  workspaces: WorkspaceDTO[];
  currentWorkspaceId: string | null;
  addWorkspace: (workspace: WorkspaceDTO) => void;
  updateWorkspace: (id: string, workspace: WorkspaceDTO) => void;
  removeWorkspace: (id: string) => void;
  setWorkspaces: (workspaces: WorkspaceDTO[]) => void;
  setCurrentWorkspace: (id: string) => void;
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  workspaces: [],
  currentWorkspaceId: null,
  addWorkspace: (workspace) =>
    set((state) => ({
      workspaces: [...state.workspaces, workspace],
    })),
  updateWorkspace: (id, workspace) =>
    set((state) => ({
      workspaces: state.workspaces.map((w) => (w.id === id ? workspace : w)),
    })),
  removeWorkspace: (id) =>
    set((state) => ({
      workspaces: state.workspaces.filter((w) => w.id !== id),
    })),
  setWorkspaces: (workspaces) =>
    set(() => ({
      workspaces,
    })),
  setCurrentWorkspace: (id) =>
    set(() => ({
      currentWorkspaceId: id,
    })),
}));