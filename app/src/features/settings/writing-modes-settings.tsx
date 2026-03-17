import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Eye, 
  Type,
  Focus,
  Timer,
  Target
} from "lucide-react";
import { useWritingModesStore } from "../ai/writing-modes";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

export default function WritingModesSettings() {
  const {
    focusModeEnabled,
    typewriterModeEnabled,
    workDuration,
    breakDuration,
    toggleFocusMode,
    toggleTypewriterMode,
    setWorkDuration,
    setBreakDuration
  } = useWritingModesStore();
  
  const [workMinutes, setWorkMinutes] = useState(workDuration);
  const [breakMinutes, setBreakMinutes] = useState(breakDuration);
  
  const { t } = useTranslation();

  const handleSave = () => {
    setWorkDuration(workMinutes);
    setBreakDuration(breakMinutes);
  };

  return (
    <div className="w-full flex flex-col items-center pt-3 gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="bg-primary/10 p-3 rounded-full">
          <Target className="text-primary" size={32} />
        </div>
        <h1 className="text-2xl font-bold">Writing Modes</h1>
        <p className="text-muted-foreground text-center max-w-md">
          Immersive writing environments to enhance focus and productivity
        </p>
      </div>
      
      <div className="w-full max-w-md flex flex-col gap-4">
        <div className="bg-view-2 p-4 rounded-lg">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Focus size={20} />
            Focus Mode
          </h3>
          
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-medium">Enable Focus Mode</p>
              <p className="text-sm text-muted-foreground">
                Minimize distractions for deep writing sessions
              </p>
            </div>
            <Switch
              checked={focusModeEnabled}
              onCheckedChange={toggleFocusMode}
            />
          </div>
          
          {focusModeEnabled && (
            <div className="flex flex-col gap-3 mt-3 pt-3 border-t border-border/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={16} />
                  <Label>Hide Sidebar</Label>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={16} />
                  <Label>Hide Toolbar</Label>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={16} />
                  <Label>Hide Status Bar</Label>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          )}
        </div>
        
        <div className="bg-view-2 p-4 rounded-lg">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Type size={20} />
            Typewriter Mode
          </h3>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable Typewriter Mode</p>
              <p className="text-sm text-muted-foreground">
                Keep the cursor centered during writing
              </p>
            </div>
            <Switch
              checked={typewriterModeEnabled}
              onCheckedChange={toggleTypewriterMode}
            />
          </div>
        </div>
        
        <div className="bg-view-2 p-4 rounded-lg">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Timer size={20} />
            Pomodoro Timer
          </h3>
          
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="work-duration">Work Session Duration (minutes)</Label>
              <Input
                id="work-duration"
                type="number"
                min="1"
                max="120"
                value={workMinutes}
                onChange={(e) => setWorkMinutes(parseInt(e.target.value) || 25)}
              />
            </div>
            
            <div className="flex flex-col gap-2">
              <Label htmlFor="break-duration">Break Duration (minutes)</Label>
              <Input
                id="break-duration"
                type="number"
                min="1"
                max="30"
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(parseInt(e.target.value) || 5)}
              />
            </div>
          </div>
        </div>
        
        <Button onClick={handleSave} className="w-full">
          Save Writing Mode Settings
        </Button>
      </div>
    </div>
  );
}