import { ISearchAPI } from "@/common/contract";
import { SearchNotesDTO } from "@/common/dto/request/search.request";
import { SearchService } from "../service/search.service";

const service = new SearchService();

export const ElectronSearchAPI: ISearchAPI = {
  async searchNotes(dto: SearchNotesDTO) {
    return service.searchNotes(dto);
  },
  async searchInNote({ noteId, query }) {
    return service.searchInNote(noteId, query);
  }
};