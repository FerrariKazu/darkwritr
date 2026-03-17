import { DarkwriteAPIClient } from "@/api/api-client";
import { CreateNoteDTO } from "@/common/dto";
import { useLocalStore } from "@/context/local-state";
import { useMutation } from "@tanstack/react-query";
import { useNotes } from "./use-notes";
import { useNavigateToNote } from "@/hooks/use-navigate-to-note";
import { toast } from "@/components/ui";

export const useCreateNoteMutation = (navigateAfter = false) => {
  const workspaceId = useLocalStore((s) => s.workspaceId);
  const nav = useNavigateToNote();
  const notesQuery = useNotes();

  const mutation = useMutation({
    mutationFn: async (dto: CreateNoteDTO) => {
      if (!DarkwriteAPIClient.note?.create) {
        throw new Error("Note API unavailable in this environment");
      }
      return DarkwriteAPIClient.note.create(dto);
    },
    onSuccess(data) {
      notesQuery.refetch().then(() => {
        if (navigateAfter && data.note) nav(data.note.id);
        toast.success("Page created");
      });
    },
    onError() {
      toast.error("Failed to create page");
    },
  });

  const create = async (opts: {
    title?: string;
    icon?: string;
    parentId?: string;
    orderHint?: string;
  }) => {
    if (!workspaceId) {
      toast.error("No workspace selected");
      return;
    }
    const title = (opts.title ?? "Untitled").trim() || "Untitled";
    const dto: CreateNoteDTO = {
      workspaceId,
      title,
      favoriteOrderHint: "",
      ...opts,
    };
    try {
      await mutation.mutateAsync(dto);
    } catch (e) {
      // onError handles toast; ensure console visibility for debugging
      console.error(e);
    }
  };
  const { isPending } = mutation;
  return { create, isPending };
};
