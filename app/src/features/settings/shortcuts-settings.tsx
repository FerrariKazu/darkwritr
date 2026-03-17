import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useSettings, useUpdateSettings } from "@/query/use-settings";
import { produce } from "immer";
import { useEffect, useMemo, useState } from "react";
import { DEFAULT_SHORTCUTS, type ShortcutSettings } from "@/common/settings";

type ShortcutKey = keyof ShortcutSettings;

const SHORTCUT_ITEMS: { key: ShortcutKey; label: string; description: string }[] = [
  { key: "aiGrammar", label: "Grammar Check", description: "Run grammar analysis and suggestions" },
  { key: "aiParaphrase", label: "Paraphrase", description: "Rewrite selected text for clarity" },
  { key: "aiSummarize", label: "Summarize (medium)", description: "Summarize content into 2 sentences" },
  { key: "aiSummarizeShort", label: "Summarize (short)", description: "One-sentence summary" },
  { key: "aiSummarizeLong", label: "Summarize (long)", description: "Detailed summary up to 4 sentences" },
  { key: "aiExpand", label: "Expand", description: "Expand brief ideas into fuller text" },
  { key: "aiGenerate", label: "Generate", description: "Generate new text from selection or prompt" },
];

// Use app defaults for initial shortcuts when user settings are unavailable

export default function ShortcutsSettings() {
  const settings = useSettings().data;
  const mutation = useUpdateSettings();

  const [shortcuts, setShortcuts] = useState<ShortcutSettings>(settings?.shortcuts ?? DEFAULT_SHORTCUTS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setShortcuts(settings?.shortcuts ?? DEFAULT_SHORTCUTS);
  }, [settings]);

  const conflicts = useMemo(() => {
    const values = Object.values(shortcuts);
    const seen = new Map<string, number>();
    const duplicates: string[] = [];
    for (const v of values) {
      const key = v.trim().toLowerCase();
      if (!key) continue;
      const count = seen.get(key) || 0;
      seen.set(key, count + 1);
      if (count + 1 > 1) duplicates.push(v);
    }
    return Array.from(new Set(duplicates));
  }, [shortcuts]);

  const setShortcut = (key: ShortcutKey, value: string) => {
    setShortcuts((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = produce(settings!, (draft) => {
        draft.shortcuts = shortcuts;
      });
      await mutation.mutateAsync(updated);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center pt-3 gap-6">
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl font-bold">Keyboard Shortcuts</h1>
        <p className="text-muted-foreground text-center max-w-md">
          Customize the key combinations for AI toolbar actions. Use formats like
          <code className="mx-1">Alt+S</code>, <code className="mx-1">Ctrl+Shift+P</code>, or <code className="mx-1">Cmd+E</code>.
        </p>
      </div>

      <div className="w-full max-w-xl flex flex-col gap-4">
        {SHORTCUT_ITEMS.map(({ key, label, description }) => (
          <Card key={key} className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <Label className="font-medium">{label}</Label>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  aria-label={`${label} shortcut`}
                  title={`Shortcut for ${label}`}
                  value={shortcuts[key]}
                  onChange={(e) => setShortcut(key, e.target.value)}
                  className="w-40"
                  placeholder="e.g. Alt+G"
                />
              </div>
            </div>
          </Card>
        ))}

        {conflicts.length > 0 && (
          <div className="text-sm text-destructive">
            Conflicting shortcuts detected: {conflicts.join(", ")}. Please resolve conflicts before saving.
          </div>
        )}

        <Button className="w-full" onClick={handleSave} disabled={saving || conflicts.length > 0}>
          {saving ? "Saving..." : "Save Shortcuts"}
        </Button>
      </div>
    </div>
  );
}