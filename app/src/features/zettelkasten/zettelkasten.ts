import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuidv4 } from 'uuid';

/**
 * Zettelkasten Plans Module
 * Provides functionality for creating and managing Zettelkasten notes and plans
 */

export interface ZettelNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  connections: string[]; // IDs of connected notes
}

export interface ZettelPlan {
  id: string;
  title: string;
  description: string;
  notes: string[]; // IDs of notes in this plan
  createdAt: number;
  updatedAt: number;
}

export interface ZettelkastenState {
  // Data
  notes: Record<string, ZettelNote>;
  plans: Record<string, ZettelPlan>;
  activePlanId: string | null;
  activeNoteId: string | null;
  
  // Actions
  createNote: (title: string, content?: string, tags?: string[]) => string;
  updateNote: (id: string, updates: Partial<Omit<ZettelNote, 'id' | 'createdAt'>>) => void;
  deleteNote: (id: string) => void;
  connectNotes: (sourceId: string, targetId: string) => void;
  disconnectNotes: (sourceId: string, targetId: string) => void;
  
  createPlan: (title: string, description?: string) => string;
  updatePlan: (id: string, updates: Partial<Omit<ZettelPlan, 'id' | 'createdAt'>>) => void;
  deletePlan: (id: string) => void;
  addNoteToPlan: (planId: string, noteId: string) => void;
  removeNoteFromPlan: (planId: string, noteId: string) => void;
  
  setActivePlan: (id: string | null) => void;
  setActiveNote: (id: string | null) => void;
}

export const useZettelkastenStore = create<ZettelkastenState>()(
  persist(
    (set, get) => ({
      // Initial state
      notes: {},
      plans: {},
      activePlanId: null,
      activeNoteId: null,
      
      // Note actions
      createNote: (title, content = '', tags = []) => {
        const id = uuidv4();
        const now = Date.now();
        
        set((state) => ({
          notes: {
            ...state.notes,
            [id]: {
              id,
              title,
              content,
              tags,
              createdAt: now,
              updatedAt: now,
              connections: []
            }
          }
        }));
        
        return id;
      },
      
      updateNote: (id, updates) => {
        set((state) => {
          if (!state.notes[id]) return state;
          
          return {
            notes: {
              ...state.notes,
              [id]: {
                ...state.notes[id],
                ...updates,
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      deleteNote: (id) => {
        set((state) => {
          const { [id]: _, ...remainingNotes } = state.notes;
          
          // Remove note from all plans
          const updatedPlans = { ...state.plans };
          Object.keys(updatedPlans).forEach(planId => {
            if (updatedPlans[planId].notes.includes(id)) {
              updatedPlans[planId] = {
                ...updatedPlans[planId],
                notes: updatedPlans[planId].notes.filter(noteId => noteId !== id),
                updatedAt: Date.now()
              };
            }
          });
          
          // Remove connections to this note from other notes
          const notesWithUpdatedConnections = { ...remainingNotes };
          Object.keys(notesWithUpdatedConnections).forEach(noteId => {
            if (notesWithUpdatedConnections[noteId].connections.includes(id)) {
              notesWithUpdatedConnections[noteId] = {
                ...notesWithUpdatedConnections[noteId],
                connections: notesWithUpdatedConnections[noteId].connections.filter(connId => connId !== id),
                updatedAt: Date.now()
              };
            }
          });
          
          return {
            notes: notesWithUpdatedConnections,
            plans: updatedPlans,
            activeNoteId: state.activeNoteId === id ? null : state.activeNoteId
          };
        });
      },
      
      connectNotes: (sourceId, targetId) => {
        set((state) => {
          if (!state.notes[sourceId] || !state.notes[targetId] || sourceId === targetId) {
            return state;
          }
          
          if (state.notes[sourceId].connections.includes(targetId)) {
            return state;
          }
          
          return {
            notes: {
              ...state.notes,
              [sourceId]: {
                ...state.notes[sourceId],
                connections: [...state.notes[sourceId].connections, targetId],
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      disconnectNotes: (sourceId, targetId) => {
        set((state) => {
          if (!state.notes[sourceId] || !state.notes[targetId]) {
            return state;
          }
          
          return {
            notes: {
              ...state.notes,
              [sourceId]: {
                ...state.notes[sourceId],
                connections: state.notes[sourceId].connections.filter(id => id !== targetId),
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      // Plan actions
      createPlan: (title, description = '') => {
        const id = uuidv4();
        const now = Date.now();
        
        set((state) => ({
          plans: {
            ...state.plans,
            [id]: {
              id,
              title,
              description,
              notes: [],
              createdAt: now,
              updatedAt: now
            }
          }
        }));
        
        return id;
      },
      
      updatePlan: (id, updates) => {
        set((state) => {
          if (!state.plans[id]) return state;
          
          return {
            plans: {
              ...state.plans,
              [id]: {
                ...state.plans[id],
                ...updates,
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      deletePlan: (id) => {
        set((state) => {
          const { [id]: _, ...remainingPlans } = state.plans;
          
          return {
            plans: remainingPlans,
            activePlanId: state.activePlanId === id ? null : state.activePlanId
          };
        });
      },
      
      addNoteToPlan: (planId, noteId) => {
        set((state) => {
          if (!state.plans[planId] || !state.notes[noteId]) {
            return state;
          }
          
          if (state.plans[planId].notes.includes(noteId)) {
            return state;
          }
          
          return {
            plans: {
              ...state.plans,
              [planId]: {
                ...state.plans[planId],
                notes: [...state.plans[planId].notes, noteId],
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      removeNoteFromPlan: (planId, noteId) => {
        set((state) => {
          if (!state.plans[planId]) {
            return state;
          }
          
          return {
            plans: {
              ...state.plans,
              [planId]: {
                ...state.plans[planId],
                notes: state.plans[planId].notes.filter(id => id !== noteId),
                updatedAt: Date.now()
              }
            }
          };
        });
      },
      
      setActivePlan: (id) => set({ activePlanId: id }),
      setActiveNote: (id) => set({ activeNoteId: id })
    }),
    {
      name: 'darkwrite-zettelkasten',
      partialize: (state) => ({
        notes: state.notes,
        plans: state.plans
      })
    }
  )
);

export default useZettelkastenStore;