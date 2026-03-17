import { IWorkspaceAPI } from "@/common/contract";
import { CreateWorkspaceDTO, UpdateWorkspaceDTO } from "@/common/dto/request/workspace.request";
import { WorkspaceResponseDTO, WorkspacesResponseDTO } from "@/common/dto/response/workspace.response";
import { useWorkspaceStore } from '@/stores/workspace.store';

export const WorkspaceHandler: IWorkspaceAPI = {
  async create(dto: CreateWorkspaceDTO) {
    try {
      const response = await window.api.workspace.create(dto);
      const workspaceStore = useWorkspaceStore.getState();
      workspaceStore.addWorkspace(response);
      return response;
    } catch (error) {
      console.error("Failed to create workspace:", error);
      throw error;
    }
  },

  async update(id: string, dto: UpdateWorkspaceDTO) {
    const response = await window.api.workspace.update(id, dto);
    const workspaceStore = useWorkspaceStore.getState();
    workspaceStore.updateWorkspace(id, response);
    return response;
  },

  async getAll() {
    const response = await window.api.workspace.getAll();
    const workspaceStore = useWorkspaceStore.getState();
    workspaceStore.setWorkspaces(response.workspaces);
    return response;
  },

  async delete(id: string) {
    await window.api.workspace.delete(id);
    const workspaceStore = useWorkspaceStore.getState();
    workspaceStore.removeWorkspace(id);
  }
};