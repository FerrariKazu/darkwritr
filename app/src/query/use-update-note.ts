import { DarkwriteAPIClient } from "@/api/api-client"
import { UpdateNoteDTO } from "@/common/dto"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNotes } from "./use-notes";
import { toast } from "sonner";

export const useUpdateNote = () => {
  const notesQuery = useNotes();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (opts: {id: string, dto: UpdateNoteDTO}) => {
      if (!DarkwriteAPIClient.note?.update) {
        throw new Error("Note API unavailable in this environment");
      }
      return DarkwriteAPIClient.note.update(opts.id, opts.dto);
    },
    onSuccess(data, variables) {
      notesQuery.refetch();
      queryClient.setQueryData(["note", variables.id], { note: data.note });
    },
    onError() {
      toast.error("Failed to update note");
    }
  })
  const { isPending } = mutation;
  return {
    update: mutation.mutateAsync,
    isPending
  }
}