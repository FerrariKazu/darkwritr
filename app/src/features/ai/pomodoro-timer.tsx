import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Timer, 
  Play, 
  Pause, 
  RotateCcw,
  Coffee,
  Briefcase
} from "lucide-react";
import { useWritingModesStore } from "./writing-modes";
import { toast } from "sonner";

/**
 * Pomodoro Timer Component
 * Implements the Pomodoro technique for focused writing sessions
 */
export default function PomodoroTimer() {
  const {
    workDuration,
    breakDuration,
    currentTime,
    timerStatus,
    isWorkSession,
    startTimer,
    pauseTimer,
    resetTimer,
    updateTimer
  } = useWritingModesStore();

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

  // Handle session completion
  useEffect(() => {
    if (timerStatus === 'completed') {
      if (isWorkSession) {
        toast.success("Work session completed! Time for a break.", {
          icon: <Coffee className="h-4 w-4" />,
        });
      } else {
        toast.success("Break time over! Ready for another work session?", {
          icon: <Briefcase className="h-4 w-4" />,
        });
      }
    }
  }, [timerStatus, isWorkSession]);

  // Format time for display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get session type label
  const getSessionLabel = (): string => {
    return isWorkSession ? "Work Session" : "Break Time";
  };

  // Get session duration
  const getSessionDuration = (): number => {
    return isWorkSession ? workDuration * 60 : breakDuration * 60;
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-view-2 rounded-lg">
      <div className="flex items-center gap-2">
        <Timer size={20} />
        <span className="font-medium">{getSessionLabel()}</span>
      </div>
      
      <div className="text-3xl font-mono font-bold">
        {formatTime(currentTime)}
      </div>
      
      <div className="w-full bg-secondary rounded-full h-2">
        <div 
          className="bg-primary h-2 rounded-full transition-all duration-1000"
          style={{ 
            width: `${((getSessionDuration() - currentTime) / getSessionDuration()) * 100}%` 
          }}
        />
      </div>
      
      <div className="flex gap-2">
        <Button 
          size="sm" 
          onClick={() => timerStatus === 'running' ? pauseTimer() : startTimer()}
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
  );
}