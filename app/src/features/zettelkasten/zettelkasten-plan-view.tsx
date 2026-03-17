import { useZettelkastenStore } from "./zettelkasten";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Edit, Trash, Plus, FileText, Link } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function ZettelkastenPlanView() {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  
  const { 
    plans, 
    notes, 
    updatePlan, 
    deletePlan, 
    createNote, 
    addNoteToPlan, 
    removeNoteFromPlan 
  } = useZettelkastenStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [createNoteOpen, setCreateNoteOpen] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteTags, setNewNoteTags] = useState("");
  
  const plan = planId ? plans[planId] : null;
  
  useEffect(() => {
    if (plan) {
      setTitle(plan.title);
      setDescription(plan.description);
    }
  }, [plan]);
  
  if (!plan) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-xl font-bold mb-4">Plan not found</h2>
        <Button onClick={() => navigate("/")}>Go Home</Button>
      </div>
    );
  }
  
  const planNotes = plan.notes.map(noteId => notes[noteId]).filter(Boolean);
  
  const handleSave = () => {
    if (planId) {
      updatePlan(planId, { title, description });
      setIsEditing(false);
    }
  };
  
  const handleDelete = () => {
    if (planId) {
      deletePlan(planId);
      navigate("/");
    }
  };
  
  const handleCreateNote = () => {
    if (newNoteTitle.trim() && planId) {
      const tags = newNoteTags.split(",").map(tag => tag.trim()).filter(Boolean);
      const noteId = createNote(newNoteTitle, "", tags);
      addNoteToPlan(planId, noteId);
      setNewNoteTitle("");
      setNewNoteTags("");
      setCreateNoteOpen(false);
      
      // Navigate to the new note
      navigate(`/zettelkasten/note/${noteId}`);
    }
  };
  
  const handleRemoveNote = (noteId: string) => {
    if (planId) {
      removeNoteFromPlan(planId, noteId);
    }
  };
  
  const handleNoteClick = (noteId: string) => {
    navigate(`/zettelkasten/note/${noteId}`);
  };
  
  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex justify-between items-center mb-6">
        {isEditing ? (
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-2xl font-bold"
          />
        ) : (
          <h1 className="text-2xl font-bold">{plan.title}</h1>
        )}
        
        <div className="flex gap-2">
          {isEditing ? (
            <Button onClick={handleSave}>Save</Button>
          ) : (
            <Button variant="ghost" size="icon" onClick={() => setIsEditing(true)}>
              <Edit size={18} />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={handleDelete}>
            <Trash size={18} />
          </Button>
        </div>
      </div>
      
      {isEditing ? (
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mb-6"
          rows={4}
        />
      ) : (
        <p className="text-muted-foreground mb-6">{plan.description}</p>
      )}
      
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Notes</h2>
        <Button size="sm" onClick={() => setCreateNoteOpen(true)}>
          <Plus size={16} className="mr-2" />
          Add Note
        </Button>
      </div>
      
      <ScrollArea className="flex-grow">
        {planNotes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {planNotes.map(note => (
              <div 
                key={note.id} 
                className="border border-border rounded-lg p-4 cursor-pointer hover:bg-secondary/10"
                onClick={() => handleNoteClick(note.id)}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-medium">{note.title}</h3>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6" 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveNote(note.id);
                    }}
                  >
                    <Trash size={14} />
                  </Button>
                </div>
                {note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {note.tags.map(tag => (
                      <span key={tag} className="bg-secondary/20 text-xs px-2 py-0.5 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {note.connections.length > 0 && (
                  <div className="mt-2 text-xs text-muted-foreground flex items-center">
                    <Link size={12} className="mr-1" />
                    {note.connections.length} connection{note.connections.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <FileText size={32} className="mx-auto mb-2 opacity-50" />
            <p>No notes in this plan yet.</p>
            <p className="text-sm">Click "Add Note" to create your first note.</p>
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
    </div>
  );
}