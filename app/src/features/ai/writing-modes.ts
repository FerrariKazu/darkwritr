import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Immersive Writing Modes Module
 * Provides focus mode, typewriter mode, and Pomodoro timer features
 */

export type WritingMode = 'default' | 'focus' | 'typewriter';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface WritingModesState {
  // Writing modes
  currentMode: WritingMode;
  focusModeEnabled: boolean;
  typewriterModeEnabled: boolean;
  
  // UI elements to hide/show
  hideSidebar: boolean;
  hideToolbar: boolean;
  hideStatusBar: boolean;
  
  // Pomodoro timer
  workDuration: number; // in minutes
  breakDuration: number; // in minutes
  currentTime: number; // current time in seconds
  timerStatus: TimerStatus;
  isWorkSession: boolean; // true = work, false = break
  
  // Actions
  setMode: (mode: WritingMode) => void;
  toggleFocusMode: () => void;
  toggleTypewriterMode: () => void;
  setHideUIElements: (sidebar: boolean, toolbar: boolean, statusBar: boolean) => void;
  
  // Timer actions
  setWorkDuration: (minutes: number) => void;
  setBreakDuration: (minutes: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  updateTimer: () => void;
  toggleTimer: () => void;
}

export const useWritingModesStore = create<WritingModesState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentMode: 'default',
      focusModeEnabled: false,
      typewriterModeEnabled: false,
      hideSidebar: false,
      hideToolbar: false,
      hideStatusBar: false,
      workDuration: 25, // 25 minutes
      breakDuration: 5, // 5 minutes
      currentTime: 0,
      timerStatus: 'idle',
      isWorkSession: true,
      
      // Actions
      setMode: (mode: WritingMode) => set({ currentMode: mode }),
      
      toggleFocusMode: () => {
        const { focusModeEnabled } = get();
        set({ 
          focusModeEnabled: !focusModeEnabled,
          hideSidebar: !focusModeEnabled,
          hideToolbar: !focusModeEnabled
        });
      },
      
      toggleTypewriterMode: () => {
        const { typewriterModeEnabled } = get();
        set({ typewriterModeEnabled: !typewriterModeEnabled });
      },
      
      setHideUIElements: (sidebar: boolean, toolbar: boolean, statusBar: boolean) => 
        set({ hideSidebar: sidebar, hideToolbar: toolbar, hideStatusBar: statusBar }),
      
      // Timer actions
      setWorkDuration: (minutes: number) => set({ workDuration: minutes }),
      setBreakDuration: (minutes: number) => set({ breakDuration: minutes }),
      
      startTimer: () => {
        const { workDuration, breakDuration, isWorkSession } = get();
        const duration = isWorkSession ? workDuration * 60 : breakDuration * 60;
        set({ 
          timerStatus: 'running',
          currentTime: duration
        });
      },
      
      pauseTimer: () => set({ timerStatus: 'paused' }),
      
      resetTimer: () => {
        const { isWorkSession, workDuration, breakDuration } = get();
        const duration = isWorkSession ? workDuration * 60 : breakDuration * 60;
        set({ 
          timerStatus: 'idle',
          currentTime: duration
        });
      },
      
      updateTimer: () => {
        const { currentTime, timerStatus, isWorkSession, workDuration, breakDuration } = get();
        
        if (timerStatus !== 'running') return;
        
        if (currentTime <= 0) {
          // Timer completed
          set({ 
            timerStatus: 'completed',
            isWorkSession: !isWorkSession // Switch between work and break
          });
          return;
        }
        
        set({ currentTime: currentTime - 1 });
      },
      
      toggleTimer: () => {
        const { timerStatus } = get();
        if (timerStatus === 'running') {
          get().pauseTimer();
        } else {
          get().startTimer();
        }
      }
    }),
    {
      name: 'darkwrite-writing-modes',
      partialize: (state) => ({
        focusModeEnabled: state.focusModeEnabled,
        typewriterModeEnabled: state.typewriterModeEnabled,
        workDuration: state.workDuration,
        breakDuration: state.breakDuration
      })
    }
  )
);

export default useWritingModesStore;