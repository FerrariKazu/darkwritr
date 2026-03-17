import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Sparkles, 
  Database,
  Cpu,
  Zap
} from "lucide-react";
import { aiWritingAssistant } from "../ai/ai-writing-assistant";
import { useState, useEffect } from "react";
import { useSettings, useUpdateSettings } from "@/query/use-settings";
import { produce } from "immer";
import { useTranslation } from "react-i18next";

export default function AISettings() {
  const { t } = useTranslation();
  const settings = useSettings().data;
  const mutation = useUpdateSettings();

  const [aiEnabled, setAiEnabled] = useState<boolean>(settings.ai.enabled);
  const [modelPath, setModelPath] = useState<string>(settings.ai.modelPath);
  const [maxTokens, setMaxTokens] = useState<number>(settings.ai.maxTokens);
  const [temperature, setTemperature] = useState<number>(settings.ai.temperature);

  // Keep local UI state in sync with settings changes
  useEffect(() => {
    setAiEnabled(settings.ai.enabled);
    setModelPath(settings.ai.modelPath);
    setMaxTokens(settings.ai.maxTokens);
    setTemperature(settings.ai.temperature);
  }, [settings]);

  // Reflect enable/disable in runtime assistant
  useEffect(() => {
    aiWritingAssistant.setEnabled(aiEnabled);
  }, [aiEnabled]);

  const handleSave = async () => {
    const updated = produce(settings, (draft) => {
      draft.ai.enabled = aiEnabled;
      draft.ai.modelPath = modelPath;
      draft.ai.maxTokens = maxTokens;
      draft.ai.temperature = temperature;
    });
    await mutation.mutateAsync(updated);
  };

  return (
    <div className="w-full flex flex-col items-center pt-3 gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="bg-primary/10 p-3 rounded-full">
          <Sparkles className="text-primary" size={32} />
        </div>
        <h1 className="text-2xl font-bold">AI Writing Assistant</h1>
        <p className="text-muted-foreground text-center max-w-md">
          Offline, privacy-focused AI tools for grammar, phrasing, and content enhancement
        </p>
      </div>
      
      <div className="w-full max-w-md flex flex-col gap-4">
        <div className="bg-view-2 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap size={20} />
              <Label htmlFor="ai-toggle" className="font-medium">
                Enable AI Features
              </Label>
            </div>
            <Switch
              id="ai-toggle"
              checked={aiEnabled}
              onCheckedChange={setAiEnabled}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Toggle AI writing assistance features on or off
          </p>
        </div>
        
        {aiEnabled && (
          <>
            <div className="bg-view-2 p-4 rounded-lg">
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <Database size={20} />
                Model Configuration
              </h3>
              
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="model-path">Model Path</Label>
                  <Input
                    id="model-path"
                    value={modelPath}
                    onChange={(e) => setModelPath(e.target.value)}
                    placeholder="Path to ONNX model"
                  />
                </div>
                
                <div className="flex flex-col gap-2">
                  <Label htmlFor="max-tokens">Max Tokens</Label>
                  <Input
                    id="max-tokens"
                    type="number"
                    min="1"
                    max="2048"
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value) || 512)}
                  />
                </div>
                
                <div className="flex flex-col gap-2">
                  <Label htmlFor="temperature">Temperature</Label>
                  <Input
                    id="temperature"
                    type="number"
                    min="0"
                    max="1"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value) || 0.7)}
                  />
                </div>
              </div>
            </div>
            
            <div className="bg-view-2 p-4 rounded-lg">
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <Cpu size={20} />
                Features
              </h3>
              
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Grammar Check</p>
                    <p className="text-sm text-muted-foreground">
                      Identify and correct grammatical errors
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Paraphrasing</p>
                    <p className="text-sm text-muted-foreground">
                      Rewrite text for better clarity and flow
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Summarization</p>
                    <p className="text-sm text-muted-foreground">
                      Create concise summaries of your content
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Content Expansion</p>
                    <p className="text-sm text-muted-foreground">
                      Expand brief ideas into detailed explanations
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </div>
            
            <Button onClick={handleSave} className="w-full">
              Save AI Settings
            </Button>
          </>
        )}
      </div>
    </div>
  );
}