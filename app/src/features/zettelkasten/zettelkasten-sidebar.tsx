import { Button } from "@/components/ui/button";
import { PlusCircle, FileText, GitBranch, Tag } from "lucide-react";
import { useState } from "react";
import { useZettelkastenStore } from "./zettelkasten";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNavigate } from "react-router-dom";

export function ZettelkastenSidebar() {
  const [createNoteOpen, setCreateNoteOpen] = useState(false);
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteTags, setNewNoteTags] = useState("");
  const [newPlanTitle, setNewPlanTitle] = useState("");
  const [newPlanDescription, setNewPlanDescription] = useState("");
  
  const { 
    notes, 
    plans, 
    activePlanId, 
    createNote, 
    createPlan, 
    setActivePlan 
  } = useZettelkastenStore();
  
  const navigate = useNavigate();
  
  const handleCreateNote = () => {
    if (newNoteTitle.trim()) {
      const tags = newNoteTags.split(",").map(tag => tag.trim()).filter(Boolean);
      const noteId = createNote(newNoteTitle, "", tags);
      setNewNoteTitle("");
      setNewNoteTags("");
      setCreateNoteOpen(false);
      
      // If there's an active plan, add the note to it
      if (activePlanId) {
        useZettelkastenStore.getState().addNoteToPlan(activePlanId, noteId);
      }
      
      // Navigate to the new note
      navigate(`/zettelkasten/note/${noteId}`);
    }
  };
  
  const handleCreatePlan = () => {
    if (newPlanTitle.trim()) {
      const planId = createPlan(newPlanTitle, newPlanDescription);
      setNewPlanTitle("");
      setNewPlanDescription("");
      setCreatePlanOpen(false);
      setActivePlan(planId);
      
      // Navigate to the new plan
      navigate(`/zettelkasten/plan/${planId}`);
    }
  };
  
  const handlePlanClick = (planId: string) => {
    setActivePlan(planId);
    navigate(`/zettelkasten/plan/${planId}`);
  };
  
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium">Plan Mode</h3>
        <div className="flex gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={() => setCreateNoteOpen(true)}
            title="Create new note"
          >
            <FileText size={14} />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={() => setCreatePlanOpen(true)}
            title="Create new plan"
          >
            <GitBranch size={14} />
          </Button>
        </div>
      </div>
      
      <ScrollArea className="h-[200px]">
        {Object.values(plans).length > 0 ? (
          <div className="flex flex-col gap-1">
            {Object.values(plans).map(plan => (
              <Button
                key={plan.id}
                variant="ghost"
                size="sm"
                className={`justify-start h-7 ${plan.id === activePlanId ? 'bg-secondary/50' : ''}`}
                onClick={() => handlePlanClick(plan.id)}
              >
                <GitBranch size={14} className="mr-2" />
                <span className="truncate">{plan.title}</span>
              </Button>
            ))}
          </div>
        ) : (
          <div className="text-xs text-muted-foreground p-2 text-center">
            No plans yet. Create your first Zettelkasten plan.
          </div>
        )}
      </ScrollArea>
      
      {/* Create Note Dialog */}
      <Dialog open={createNoteOpen} onOpenChange={setCreateNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Note</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="note-title">Title</Label>
              <Input
                id="note-title"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Note title"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="note-tags">Tags (comma separated)</Label>
              <Input
                id="note-tags"
                value={newNoteTags}
                onChange={(e) => setNewNoteTags(e.target.value)}
                placeholder="tag1, tag2, tag3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateNoteOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateNote}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Create Plan Dialog */}
      <Dialog open={createPlanOpen} onOpenChange={setCreatePlanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Zettelkasten Plan</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-title">Title</Label>
              <Input
                id="plan-title"
                value={newPlanTitle}
                onChange={(e) => setNewPlanTitle(e.target.value)}
                placeholder="Plan title"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-description">Description</Label>
              <Textarea
                id="plan-description"
                value={newPlanDescription}
                onChange={(e) => setNewPlanDescription(e.target.value)}
                placeholder="Plan description"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreatePlanOpen(false)}>Cancel</Button>
            <Button onClick={handleCreatePlan}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}