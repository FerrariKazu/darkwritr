import { useEffect, useMemo, useState } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  ControlledDialogProps,
  Input,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ScrollArea
} from "@/components/ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DarkwriteAPIClient } from "@/api/api-client";
import { useCurrentWorkspace } from "@/query/use-workspace";
import { Search } from "lucide-react";
import { SearchNotesDTO } from "@/common/dto/request/search.request";
import { SearchResultsDTO } from "@/common/dto/response/search.response";

function highlight(text: string, query: string) {
  if (!query) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "gi");
  const parts = text.split(regex);
  const matches = text.match(regex);
  if (!matches) return text;
  const out: React.ReactNode[] = [];
  parts.forEach((part, idx) => {
    out.push(part);
    if (idx < parts.length - 1) {
      out.push(
        <mark key={`hl-${idx}`} className="bg-yellow-300/30 rounded px-0.5">
          {matches[idx]}
        </mark>
      );
    }
  });
  return <>{out}</>;
}

export default function SearchPanel(props: ControlledDialogProps) {
  const currentWorkspace = useCurrentWorkspace();
  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [tags, setTags] = useState<string>("");
  const [contentType, setContentType] = useState<string>("all");
  const [results, setResults] = useState<SearchResultsDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workspaceId = useMemo(() => {
    return currentWorkspace?.id ?? "browser-mock-workspace";
  }, [currentWorkspace]);

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const dto: SearchNotesDTO = {
        workspaceId,
        query,
        filters: {
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          tags: tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : undefined,
          contentTypes: contentType === "all" ? undefined : [contentType]
        },
        limit: 50
      };
      const res = await DarkwriteAPIClient.search.searchNotes(dto);
      setResults(res);
    } catch (e: any) {
      setError(e?.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!props.open) return;
    // Clear previous state when opened
    setResults(null);
    setError(null);
    setLoading(false);
  }, [props.open]);

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="min-w-[80vw] lg:min-w-[70vw] h-[80vh] p-3 bg-background outline-none flex flex-col gap-3">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Notes
          </DialogTitle>
          <DialogDescription>
            Full-text and contextual search with filters and highlighting.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-6 gap-2 items-end">
          <div className="lg:col-span-2">
            <label className="text-sm mb-1 block">Query</label>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              onKeyDown={(e) => {
                if (e.key === "Enter") runSearch();
              }}
            />
          </div>
          <div>
            <label className="text-sm mb-1 block">Start date</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm mb-1 block">End date</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="lg:col-span-2">
            <label className="text-sm mb-1 block">Tags</label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tag1, tag2" />
          </div>
          <div>
            <label className="text-sm mb-1 block">Content type</label>
            <Select value={contentType} onValueChange={setContentType}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="code">Code</SelectItem>
                <SelectItem value="image">Image</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 lg:col-span-1">
            <Button onClick={runSearch} disabled={loading || !query} className="w-full">
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="text-red-400 text-sm">{error}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 h-full">
          <div className="lg:col-span-2 bg-view-2 rounded-lg p-2 h-full">
            <Command className="h-full">
              <CommandInput placeholder="Filter results..." />
              <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Results">
                  {results?.results.map((item) => (
                    <CommandItem key={item.noteId} className="flex flex-col items-start gap-1 py-2">
                      <div className="text-sm font-medium truncate w-full">
                        {highlight(item.title, query)}
                      </div>
                      {item.snippet && (
                        <div className="text-xs text-muted-foreground line-clamp-3">
                          {highlight(item.snippet, query)}
                        </div>
                      )}
                      <div className="text-[10px] text-muted-foreground mt-1">
                        Score: {item.score.toFixed(3)} • Updated: {item.modifiedAt ? new Date(item.modifiedAt).toLocaleString() : "-"}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </div>
          <div className="bg-view-2 rounded-lg p-3 h-full">
            <div className="text-sm font-medium mb-2">Performance</div>
            <div className="text-xs text-muted-foreground flex flex-col gap-1">
              <div>Indexing: {results?.metrics?.indexingTimeMs ? `${results?.metrics?.indexingTimeMs} ms` : "-"}</div>
              <div>Query: {results?.metrics?.queryTimeMs ? `${results?.metrics?.queryTimeMs} ms` : "-"}</div>
              <div>Total results: {results?.results.length ?? 0}</div>
            </div>
            <div className="text-sm font-medium mt-3 mb-2">Tips</div>
            <ul className="text-xs text-muted-foreground list-disc ml-4 flex flex-col gap-1">
              <li>Use quotes for exact phrase matches.</li>
              <li>Add date range to narrow results.</li>
              <li>Tag notes and filter by tags.</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}