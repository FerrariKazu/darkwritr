import { DarkwriteAPIClient } from "@/api/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: DarkwriteAPIClient.workspace.create,
    onSuccess() {
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

