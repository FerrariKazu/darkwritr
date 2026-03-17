import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui";
import { 
  Sparkles, 
  Wand2, 
  FileText, 
  Expand, 
  Check, 
  X,
  BadgeCheck,
} from "lucide-react";
import { useEditor } from "@tiptap/react";
import { aiWritingAssistant, AIFeature, AISuggestion } from "./ai-writing-assistant";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useEditorStore, updateEditorCustomizations } from "@/context/editor-store";
import { produce } from "immer";
import { WritingModeName } from "@/common/note-customization";
import { useSettings } from "@/query/use-settings";
import { useAIStatusStore } from "@/stores/ai-status.store";
import { AIToastMessages, showAIToast } from "./ai-toasts";

interface AIWritingToolbarProps {
  editor: ReturnType<typeof useEditor>;
}

function matchesShortcut(evt: KeyboardEvent, shortcut: string) {
  // Shortcut like "Alt+Shift+S" or "Ctrl+E"
  const parts = shortcut.split("+");
  const key = parts[parts.length - 1].toLowerCase();
  const ctrl = parts.some((p) => p.toLowerCase() === "ctrl" || p.toLowerCase() === "mod");
  const alt = parts.some((p) => p.toLowerCase() === "alt");
  const shift = parts.some((p) => p.toLowerCase() === "shift");
  const meta = parts.some((p) => p.toLowerCase() === "cmd" || p.toLowerCase() === "meta");
  return (
    evt.key.toLowerCase() === key &&
    (!!ctrl === (evt.ctrlKey || false)) &&
    (!!alt === (evt.altKey || false)) &&
    (!!shift === (evt.shiftKey || false)) &&
    (!!meta === (evt.metaKey || false))
  );
}

export default function AIWritingToolbar({ editor }: AIWritingToolbarProps) {
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const customizations = useEditorStore((s) => s.customizations);
  const settingsQuery = useSettings();
  const shortcuts = useMemo(() => settingsQuery.data.shortcuts, [settingsQuery.data]);
  const aiEnabled = useMemo(() => settingsQuery.data.ai?.enabled ?? true, [settingsQuery.data]);
  const status = useAIStatusStore((s) => s.status);
  const startAnalyzing = useAIStatusStore((s) => s.startAnalyzing);
  const startGenerating = useAIStatusStore((s) => s.startGenerating);
  const finishStatus = useAIStatusStore((s) => s.finish);
  const setPulse = useAIStatusStore((s) => s.setPulse);

  if (!editor) return null;

  const handleAIFeature = async (feature: AIFeature, options?: any) => {
    if (!editor) return;
    if (!aiEnabled) {
      showAIToast('info', 'AI is disabled. Enable it in Settings → AI.');
      return;
    }
    setIsLoading(true);

    try {
      const text = editor.getText();

      switch (feature) {
        case 'grammar':
          startAnalyzing('Grammar');
          showAIToast('info', AIToastMessages.grammarRunning);
          const grammarSuggestions = await aiWritingAssistant.getGrammarSuggestions(text);
          setSuggestions(grammarSuggestions);
          showAIToast('success', AIToastMessages.suggestionsReady, { details: `${grammarSuggestions.length} suggestion(s) found.` });
          break;

        case 'paraphrase':
          startAnalyzing('Paraphrase');
          const paraphrased = await aiWritingAssistant.paraphraseText(text);
          editor.commands.setContent(paraphrased);
          showAIToast('success', AIToastMessages.paraphraseDone);
          break;

        case 'summarize':
          startAnalyzing('Summarize');
          const summary = await aiWritingAssistant.summarizeText(text, options?.level || "medium");
          editor.commands.insertContent(summary);
          showAIToast('success', AIToastMessages.summaryInserted(options?.level || 'medium'));
          break;

        case 'expand':
          startAnalyzing('Expand');
          const expanded = await aiWritingAssistant.expandText(text);
          editor.commands.setContent(expanded);
          showAIToast('success', AIToastMessages.expandDone);
          break;

        case 'generate':
          startGenerating('Generate');
          const selection = editor.state.doc.textBetween(
            editor.state.selection.from,
            editor.state.selection.to,
            "\n",
          );
          const prompt = selection || "Write an introduction for this note.";
          const generated = await aiWritingAssistant.generateText(prompt, options?.generation);
          editor.commands.insertContent(generated);
          showAIToast('success', AIToastMessages.generateDone);
          break;
      }
    } catch (error: any) {
      const message = error?.message || AIToastMessages.failure;
      const suggestion = "Try again, adjust selection, or check model settings.";
      showAIToast('error', `${message}`, { details: suggestion });
      console.error(error);
    } finally {
      setIsLoading(false);
      setPulse(false);
      finishStatus();
    }
  };

  const applySuggestion = (suggestion: AISuggestion) => {
    if (!editor) return;
    aiWritingAssistant.applySuggestion(editor, suggestion);
    setSuggestions(suggestions.filter(s => s !== suggestion));
    toast.success("Suggestion applied");
  };

  const rejectSuggestion = (suggestion: AISuggestion) => {
    setSuggestions(suggestions.filter(s => s !== suggestion));
  };

  // Keep runtime assistant enablement in sync with settings
  useEffect(() => {
    aiWritingAssistant.setEnabled(aiEnabled);
  }, [aiEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (evt: KeyboardEvent) => {
      // Only when editor is focused
      if (!editor?.isFocused) return;
      if (!aiEnabled) return;
      if (matchesShortcut(evt, shortcuts.aiGrammar)) {
        evt.preventDefault();
        handleAIFeature('grammar');
      } else if (matchesShortcut(evt, shortcuts.aiParaphrase)) {
        evt.preventDefault();
        handleAIFeature('paraphrase');
      } else if (matchesShortcut(evt, shortcuts.aiSummarize)) {
        evt.preventDefault();
        handleAIFeature('summarize', { level: 'medium' });
      } else if (matchesShortcut(evt, shortcuts.aiSummarizeShort)) {
        evt.preventDefault();
        handleAIFeature('summarize', { level: 'short' });
      } else if (matchesShortcut(evt, shortcuts.aiSummarizeLong)) {
        evt.preventDefault();
        handleAIFeature('summarize', { level: 'long' });
      } else if (matchesShortcut(evt, shortcuts.aiExpand)) {
        evt.preventDefault();
        handleAIFeature('expand');
      } else if (matchesShortcut(evt, shortcuts.aiGenerate)) {
        evt.preventDefault();
        handleAIFeature('generate', { generation: { tone: 'neutral', style: 'balanced' } });
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [editor, shortcuts]);

  // Always render toolbar but disable actions when AI is disabled

  const activeMode = customizations?.writingMode?.name || WritingModeName.DEFAULT;

  const setMode = (mode: WritingModeName) => {
    const updated = produce(customizations || {}, (draft) => {
      draft.writingMode = { name: mode };
    });
    updateEditorCustomizations(updated);
    toast.success(`Mode set to ${mode}`);
  };

  return (
    <div className="flex items-center gap-1">
      {/* Status badge */}
      <span
        className="text-xs px-2 py-1 rounded border border-muted-foreground/30 text-muted-foreground"
        aria-label={`Active mode: ${activeMode}`}
        title={`Active mode: ${activeMode}`}
      >
        <span className="inline-flex items-center gap-1">
          <BadgeCheck size={12} /> {activeMode}
        </span>
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <div className="relative">
            <Button 
              variant="ghost" 
              size="sm"
              disabled={isLoading || !aiEnabled}
              className="flex items-center gap-2"
              aria-label="AI Tools"
              title={`AI Tools (Grammar ${shortcuts.aiGrammar}, Paraphrase ${shortcuts.aiParaphrase})`}
            >
              <Sparkles size={16} />
              {isLoading ? "Processing..." : (aiEnabled ? "AI Tools" : "AI Disabled")}
            </Button>
            {(status !== 'idle') && (
              <div className="pointer-events-none absolute left-0 right-0 -bottom-[3px] h-[2px] overflow-hidden">
                <div className="ai-progress-bar ai-progress-pulse"></div>
              </div>
            )}
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleAIFeature('grammar')} title={`Shortcut: ${shortcuts.aiGrammar}`}>
            <Wand2 size={16} className="mr-2" />
            Grammar Check
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAIFeature('paraphrase')} title={`Shortcut: ${shortcuts.aiParaphrase}`}>
            <FileText size={16} className="mr-2" />
            Paraphrase
          </DropdownMenuItem>

          {/* Summarize levels */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FileText size={16} className="mr-2" /> Summarize
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => handleAIFeature('summarize', { level: 'short' })} title={`Shortcut: ${shortcuts.aiSummarizeShort}`}>
                Short (1 sentence)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIFeature('summarize', { level: 'medium' })} title={`Shortcut: ${shortcuts.aiSummarize}`}>
                Medium (2 sentences)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIFeature('summarize', { level: 'long' })} title={`Shortcut: ${shortcuts.aiSummarizeLong}`}>
                Long (up to 4 sentences)
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuItem onClick={() => handleAIFeature('expand')} title={`Shortcut: ${shortcuts.aiExpand}`}>
            <Expand size={16} className="mr-2" />
            Expand
          </DropdownMenuItem>

          {/* Generate with tone presets */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Sparkles size={16} className="mr-2" /> Generate
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => handleAIFeature('generate', { generation: { tone: 'neutral', style: 'balanced' } })}>
                Neutral • Balanced
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIFeature('generate', { generation: { tone: 'formal', style: 'concise', formality: 'high' } })}>
                Formal • Concise
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIFeature('generate', { generation: { tone: 'playful', style: 'elaborate' } })}>
                Creative • Elaborate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIFeature('generate', { generation: { tone: 'academic', style: 'balanced', formality: 'high' } })}>
                Technical/Academic • Balanced
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>

      {suggestions.length > 0 && (
        <div className="flex items-center gap-1">
          {suggestions.map((suggestion, index) => (
            <div 
              key={index} 
              className="flex items-center gap-1 bg-yellow-500/20 rounded px-2 py-1"
              title={suggestion.explanation || "Grammar suggestion"}
              aria-label={suggestion.explanation || "Grammar suggestion"}
            >
              <span className="text-xs">
                "{suggestion.originalText}" → "{suggestion.suggestedText}"
              </span>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-4 w-4"
                onClick={() => applySuggestion(suggestion)}
                aria-label="Apply suggestion"
                title="Apply suggestion"
              >
                <Check size={12} />
              </Button>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-4 w-4"
                onClick={() => rejectSuggestion(suggestion)}
                aria-label="Dismiss suggestion"
                title="Dismiss suggestion"
              >
                <X size={12} />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Mode quick switcher */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" aria-label="Writing mode" title="Writing mode">
            Mode
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setMode(WritingModeName.DEFAULT)}>Default</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setMode(WritingModeName.CREATIVE)}>Creative</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setMode(WritingModeName.TECHNICAL)}>Technical</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setMode(WritingModeName.FORMAL)}>Formal</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}