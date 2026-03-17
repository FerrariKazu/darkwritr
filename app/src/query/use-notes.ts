import { DarkwriteAPIClient } from "@/api/api-client";
import { Rank } from "@/common/rank";
import { useLocalStore } from "@/context/local-state";
import { useQuery } from "@tanstack/react-query";

export const useNotes = () => {
  const workspaceId = useLocalStore((s) => s.workspaceId);
  console.log("useNotes - workspaceId:", workspaceId);

  const query = useQuery({
    queryKey: [workspaceId, "notes"],
    queryFn: async () => {
      const response = await DarkwriteAPIClient.note.getAllByWorkspaceId(workspaceId);
      const { notes } = response;
      const noteList = Object.values(notes);

      const favorites = Object.values(notes)
        ?.filter((n) => n.isFavorite && !n.isTrashed)
        .toSorted((a, b) => Rank.sorter(a.favoriteOrderHint, b.favoriteOrderHint));

      let nextFavoriteHint = "";
      if (!favorites || favorites?.length == 0) nextFavoriteHint = Rank.default().toString();
      else nextFavoriteHint = new Rank(favorites[favorites.length - 1].favoriteOrderHint).next().toString();

      let finalOrderHint: string = "";
      if (notes == null || noteList.length == 0) finalOrderHint = Rank.default().next().toString();
      else finalOrderHint = new Rank(noteList[noteList.length - 1].orderHint).next().toString();

      return { notes, nextFavoriteHint, finalOrderHint };
    },
    enabled: !!workspaceId && !!(typeof window !== "undefined" && (window as any).isElectron === true),
  });

  const { data, isFetching, refetch } = query;
  console.log("useNotes - data:", data);
  return {
    notes: data?.notes,
    nextFavoriteHint: data?.nextFavoriteHint,
    isFetching,
    refetch,
    finalOrderHint: data?.finalOrderHint
  };
};