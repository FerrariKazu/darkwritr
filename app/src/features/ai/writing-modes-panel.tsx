import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Eye, 
  EyeOff, 
  Timer, 
  Play, 
  Pause, 
  RotateCcw,
  Type,
  Focus
} from "lucide-react";
import { useWritingModesStore } from "./writing-modes";
import { useState, useEffect } from "react";

export default function WritingModesPanel() {
  const {
    focusModeEnabled,
    typewriterModeEnabled,
    hideSidebar,
    hideToolbar,
    hideStatusBar,
    workDuration,
    breakDuration,
    currentTime,
    timerStatus,
    isWorkSession,
    toggleFocusMode,
    toggleTypewriterMode,
    setHideUIElements,
    setWorkDuration,
    setBreakDuration,
    startTimer,
    pauseTimer,
    resetTimer,
    toggleTimer,
    updateTimer
  } = useWritingModesStore();

  const [workMinutes, setWorkMinutes] = useState(workDuration);
  const [breakMinutes, setBreakMinutes] = useState(breakDuration);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (timerStatus === 'running') {
      interval = setInterval(() => {
        updateTimer();
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerStatus, updateTimer]);

  // Format time for display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle timer duration changes
  const handleWorkDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    setWorkMinutes(value);
  };

  const handleBreakDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    setBreakMinutes(value);
  };

  const saveDurations = () => {
    setWorkDuration(workMinutes);
    setBreakDuration(breakMinutes);
  };

  return (
    <div className="w-full flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-3">
        <h3 className="font-medium">Immersive Writing Modes</h3>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Focus size={16} />
            <Label htmlFor="focus-mode">Focus Mode</Label>
          </div>
          <Switch
            id="focus-mode"
            checked={focusModeEnabled}
            onCheckedChange={toggleFocusMode}
          />
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type size={16} />
            <Label htmlFor="typewriter-mode">Typewriter Mode</Label>
          </div>
          <Switch
            id="typewriter-mode"
            checked={typewriterModeEnabled}
            onCheckedChange={toggleTypewriterMode}
          />
        </div>
      </div>
      
      <div className="flex flex-col gap-3">
        <h3 className="font-medium">UI Elements</h3>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="hide-sidebar">Hide Sidebar</Label>
          <Switch
            id="hide-sidebar"
            checked={hideSidebar}
            onCheckedChange={(checked) => setHideUIElements(checked, hideToolbar, hideStatusBar)}
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="hide-toolbar">Hide Toolbar</Label>
          <Switch
            id="hide-toolbar"
            checked={hideToolbar}
            onCheckedChange={(checked) => setHideUIElements(hideSidebar, checked, hideStatusBar)}
          />
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="hide-status">Hide Status Bar</Label>
          <Switch
            id="hide-status"
            checked={hideStatusBar}
            onCheckedChange={(checked) => setHideUIElements(hideSidebar, hideToolbar, checked)}
          />
        </div>
      </div>
      
      <div className="flex flex-col gap-3">
        <h3 className="font-medium">Pomodoro Timer</h3>
        
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Timer size={16} />
            <span className="text-sm">
              {isWorkSession ? "Work Session" : "Break Time"}
            </span>
          </div>
          
          <div className="text-2xl font-mono text-center py-2">
            {formatTime(currentTime)}
          </div>
          
          <div className="flex gap-2">
            <Button 
              size="sm" 
              onClick={toggleTimer}
              className="flex-1"
            >
              {timerStatus === 'running' ? <Pause size={16} /> : <Play size={16} />}
              {timerStatus === 'running' ? "Pause" : "Start"}
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={resetTimer}
            >
              <RotateCcw size={16} />
            </Button>
          </div>
        </div>
        
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="work-duration" className="text-sm">Work (min)</Label>
            <Input
              id="work-duration"
              type="number"
              min="1"
              max="120"
              value={workMinutes}
              onChange={handleWorkDurationChange}
              className="w-20"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Label htmlFor="break-duration" className="text-sm">Break (min)</Label>
            <Input
              id="break-duration"
              type="number"
              min="1"
              max="30"
              value={breakMinutes}
              onChange={handleBreakDurationChange}
              className="w-20"
            />
          </div>
          
          <Button 
            size="sm" 
            variant="outline"
            onClick={saveDurations}
          >
            Save Durations
          </Button>
        </div>
      </div>
    </div>
  );
}