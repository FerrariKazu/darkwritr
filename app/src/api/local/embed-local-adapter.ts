import { IEmbedAPI } from "@/common/contract";
import { CreateEmbedDTO } from "@/common/dto/request/embed.request";
import { EmbedResponseDTO } from "@/common/dto/response/embed.response";

/**
 * Local adapter for embedded resource management
 * Handles creation and retrieval of embedded resources in Electron environment
 */
export class EmbedLocalAdapter implements IEmbedAPI {
  /**
   * Create a new embedded resource
   * Handles both File objects and ArrayBuffer data
   * 
   * @param dto - Data for the new embedded resource
   * @returns Promise resolving to the created embed
   */
  async create(dto: CreateEmbedDTO): Promise<EmbedResponseDTO> {
    const { file, fileType, workspaceId } = dto;
    const filePath = window.webUtils.getPathForFile(file);
    console.log("Creating embed from file path:", filePath);

    // Handle ArrayBuffer data
    if (filePath === "") {
      const buffer = await file.arrayBuffer();
      const response = await window.api.embed.createFromArrayBuffer(
        buffer,
        fileType,
        workspaceId,
      );
      return response;
    }

    // Handle local file path
    const response = await window.api.embed.createFromLocalFile(filePath, workspaceId);
    return response;
  }

  /**
   * Get an embedded resource by ID
   * 
   * @param id - ID of the embed to retrieve
   * @returns Promise resolving to the requested embed
   */
  async getById(id: string): Promise<EmbedResponseDTO> {
    return window.api.embed.getById(id);
  }
}