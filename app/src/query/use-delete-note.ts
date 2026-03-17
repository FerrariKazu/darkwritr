import { DarkwriteAPIClient } from "@/api/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentWorkspace } from "./use-workspace";
import { toast } from "sonner";

export default function useDeleteNote() {
  const qc = useQueryClient();
  const workspace = useCurrentWorkspace();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!DarkwriteAPIClient.note?.delete) {
        throw new Error("Note API unavailable in this environment");
      }
      await DarkwriteAPIClient.note.delete(id);
    },
    onSuccess() {
      qc.invalidateQueries({queryKey: [workspace?.id, "notes"]})
    },
    onError() {
      toast.error("Failed to delete page");
    }
  });
}