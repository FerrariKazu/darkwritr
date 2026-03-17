import { DarkwriteAPIClient } from "@/api/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalStore } from "@/context/local-state";
import { useNavigateToNote } from "@/hooks/use-navigate-to-note";

export default function useDuplicateNote(navigateAfter = false) {
  const workspaceId = useLocalStore((s) => s.workspaceId);
  const nav = useNavigateToNote();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: DarkwriteAPIClient.note.duplicate,
    onSuccess(data) {
      qc.invalidateQueries({ queryKey: [workspaceId, "notes"] });
      if (data.note && navigateAfter) nav(data.note.id);
    },
  });
}

