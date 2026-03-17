import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Sparkles, 
  Target, 
  BarChart3, 
  Type,
  Eye,
  Timer,
  FileText,
  BookOpen
} from "lucide-react";
import PomodoroTimer from "./pomodoro-timer";
import WritingModesPanel from "./writing-modes-panel";
import WritingAnalyticsPanel from "./writing-analytics-panel";
import DarkwriteEditor from "../editor";
import { useSlashCommand } from "../editor/extensions";
import { ImageExtensionConfig } from "../editor/extensions";
import { setActiveEditorInstance, useEditorStore } from "@/context/editor-store";
import { aiWritingAssistant } from "./ai-writing-assistant";
import { showAIToast, AIToastMessages } from "./ai-toasts";
import { useSettings } from "@/query/use-settings";
import { useEffect } from "react";
import { useTextAnalytics } from "./use-text-analytics";

/**
 * Demo Dashboard Component
 * Showcases all AI writing features in a single view
 */
export default function AIDemoDashboard() {
  const [demoText, setDemoText] = useState("This is a sample text for demonstrating the AI writing features. There are alot of potential improvements we can make to this content. The quick brown fox jumps over the lazy dog. This is a simple sentence for testing purposes.");
  // Provide a minimal image upload config for slash command and editor
  const imageUploadConfig: ImageExtensionConfig = {
    saveArrayBuffer: async () => "",
    uploadFile: async () => "",
  };
  const { items } = useSlashCommand(imageUploadConfig);
  const editor = useEditorStore((s) => s.editor);
  const settingsQuery = useSettings();
  const aiEnabled = settingsQuery.data.ai?.enabled ?? true;

  // Track editor text for analytics
  const [editorText, setEditorText] = useState<string>("");
  useEffect(() => {
    if (!editor) return;
    // Initialize text
    setEditorText(editor.getText());
    const handler = () => setEditorText(editor.getText());
    editor.on("update", handler);
    return () => {
      editor.off("update", handler as any);
    };
  }, [editor]);

  const analyticsState = useTextAnalytics(editorText, {
    debounceMs: 200,
    enableRealTimeUpdates: true,
  });

  // Shared AI feature handler for demo buttons
  const handleAIFeature = async (
    feature: "grammar" | "paraphrase" | "summarize" | "expand",
    options?: any,
  ) => {
    if (!editor) return;
    if (!aiEnabled) {
      showAIToast("info", "AI is disabled. Enable it in Settings → AI.");
      return;
    }
    try {
      const text = editor.getText();
      switch (feature) {
        case "grammar": {
          showAIToast("info", AIToastMessages.grammarRunning);
          const suggestions = await aiWritingAssistant.getGrammarSuggestions(text);
          showAIToast("success", AIToastMessages.suggestionsReady, {
            details: `${suggestions.length} suggestion(s) found.`,
          });
          break;
        }
        case "paraphrase": {
          const paraphrased = await aiWritingAssistant.paraphraseText(text);
          editor.commands.setContent(paraphrased);
          showAIToast("success", AIToastMessages.paraphraseDone);
          break;
        }
        case "summarize": {
          const level = options?.level || "medium";
          const summary = await aiWritingAssistant.summarizeText(text, level);
          editor.commands.insertContent(summary);
          showAIToast("success", AIToastMessages.summaryInserted(level));
          break;
        }
        case "expand": {
          const expanded = await aiWritingAssistant.expandText(text);
          editor.commands.setContent(expanded);
          showAIToast("success", AIToastMessages.expandDone);
          break;
        }
      }
    } catch (error: any) {
      const message = error?.message || AIToastMessages.failure;
      showAIToast("error", `${message}`, {
        details: "Try again or check model settings.",
      });
      console.error(error);
    }
  };
  
  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">AI Writing Assistant Demo</h1>
        <p className="text-muted-foreground">
          Showcase of all AI-powered writing features integrated into Darkwrite
        </p>
      </div>
      
      {/* Live Tiptap editor with AI toolbar */}
      <div className="mb-6">
        <DarkwriteEditor
          codeBlockIndentSize={2}
          commandItems={items}
          content={{}}
          imageUploadConfig={imageUploadConfig}
          embedSourceResolver={async () => ""}
          onContentChange={() => {}}
          notes={[]}
          onInstanceChange={setActiveEditorInstance}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* AI Features Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              AI Writing Assistance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Sample Text</label>
              <textarea
                value={demoText}
                onChange={(e) => setDemoText(e.target.value)}
                className="w-full h-32 p-3 border rounded-md bg-background"
                placeholder="Enter text to analyze..."
              />
            </div>
            
            <div className="flex flex-wrap gap-2 mb-4">
              <Button variant="outline" size="sm" onClick={() => handleAIFeature('grammar')} disabled={!aiEnabled || !editor}>
                <Sparkles className="h-4 w-4 mr-2" />
                Grammar Check
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleAIFeature('paraphrase')} disabled={!aiEnabled || !editor}>
                <FileText className="h-4 w-4 mr-2" />
                Paraphrase
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleAIFeature('summarize', { level: 'medium' })} disabled={!aiEnabled || !editor}>
                <FileText className="h-4 w-4 mr-2" />
                Summarize
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleAIFeature('expand')} disabled={!aiEnabled || !editor}>
                <Target className="h-4 w-4 mr-2" />
                Expand
              </Button>
            </div>
            
            <div className="text-sm text-muted-foreground">
              <p>Try the AI features above to see how they can improve your writing.</p>
            </div>
          </CardContent>
        </Card>
        
        {/* Writing Modes Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Writing Modes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  <span>Focus Mode</span>
                </div>
                <Button variant="outline" size="sm">Enable</Button>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4" />
                  <span>Typewriter Mode</span>
                </div>
                <Button variant="outline" size="sm">Enable</Button>
              </div>
              
              <div className="pt-4">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Timer className="h-4 w-4" />
                  Pomodoro Timer
                </h4>
                <div className="bg-view-2 p-3 rounded-md">
                  <div className="text-center">
                    <div className="text-2xl font-mono">25:00</div>
                    <div className="text-sm text-muted-foreground">Work Session</div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analytics Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Writing Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-view-2 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-4 w-4" />
                  <span className="text-sm">Words</span>
                </div>
                <div className="text-2xl font-bold">{analyticsState.analytics?.wordCount ?? 0}</div>
              </div>
              
              <div className="bg-view-2 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen className="h-4 w-4" />
                  <span className="text-sm">Read Time</span>
                </div>
                <div className="text-2xl font-bold">
                  {(() => {
                    const a = analyticsState.analytics;
                    if (!a) return "0s";
                    const m = a.readingTimeMinutes;
                    const s = a.readingTimeSeconds;
                    if (m === 0 && s === 0) return "0s";
                    if (m === 0) return `${s}s`;
                    if (s === 0) return `${m}m`;
                    return `${m}m ${s}s`;
                  })()}
                </div>
              </div>
              
              <div className="bg-view-2 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <BarChart3 className="h-4 w-4" />
                  <span className="text-sm">Readability</span>
                </div>
                <div className="text-2xl font-bold">{analyticsState.analytics?.fleschReadingEase ?? 0}</div>
                <div className="text-xs text-muted-foreground">
                  {(() => {
                    const score = analyticsState.analytics?.fleschReadingEase ?? 0;
                    if (score >= 80) return "Very Easy";
                    if (score >= 60) return "Easy";
                    if (score >= 50) return "Fairly Difficult";
                    if (score >= 30) return "Difficult";
                    return "Very Difficult";
                  })()}
                </div>
              </div>
              
              <div className="bg-view-2 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4" />
                  <span className="text-sm">Grade Level</span>
                </div>
                <div className="text-2xl font-bold">{analyticsState.analytics?.gradeLevel.numerical?.toFixed(1) ?? "0.0"}</div>
                <div className="text-xs text-muted-foreground">{analyticsState.analytics?.gradeLevel.schoolYear ?? "N/A"}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Progress Card */}
        <Card>
          <CardHeader>
            <CardTitle>Writing Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Daily Goal (500 words)</span>
                  <span>450/500</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '90%' }}></div>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-view-2 p-3 rounded-lg">
                  <div className="text-xl font-bold">2,800</div>
                  <div className="text-xs text-muted-foreground">This Week</div>
                </div>
                <div className="bg-view-2 p-3 rounded-lg">
                  <div className="text-xl font-bold">12.5k</div>
                  <div className="text-xs text-muted-foreground">This Month</div>
                </div>
                <div className="bg-view-2 p-3 rounded-lg">
                  <div className="text-xl font-bold">24</div>
                  <div className="text-xs text-muted-foreground">Total Notes</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="mt-8 text-center text-sm text-muted-foreground">
        <p>All features are implemented with privacy-first principles - no data leaves your device.</p>
      </div>
    </div>
  );
}