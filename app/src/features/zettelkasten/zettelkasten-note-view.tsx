import { useZettelkastenStore } from "./zettelkasten";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Edit, Trash, Link, GitBranch } from "lucide-react";
import { useState, useEffect } from "react";
import { Editor, EditorContent } from "@tiptap/react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export default function ZettelkastenNoteView() {
  const { noteId } = useParams<{ noteId: string }>();
  const navigate = useNavigate();
  
  const { 
    notes, 
    plans,
    updateNote, 
    deleteNote
  } = useZettelkastenStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  
  const note = noteId ? notes[noteId] : null;
  
  const editor = useEditor({
    extensions: [
      StarterKit,
    ],
    content: note?.content || "",
    editable: isEditing,
    onUpdate: ({ editor }) => {
      if (noteId) {
        updateNote(noteId, { content: editor.getHTML() });
      }
    },
  });
  
  useEffect(() => {
    if (note) {
      setTitle(note.title);
      editor?.commands.setContent(note.content || "");
    }
  }, [note, editor]);
  
  if (!note) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-xl font-bold mb-4">Note not found</h2>
        <Button onClick={() => navigate("/")}>Go Home</Button>
      </div>
    );
  }
  
  // Find plans that contain this note
  const relatedPlans = Object.values(plans).filter(plan => 
    plan.notes.includes(noteId || "")
  );
  
  // Find connected notes
  const connectedNotes = note.connections.map(id => notes[id]).filter(Boolean);
  
  const handleSave = () => {
    if (noteId) {
      updateNote(noteId, { 
        title,
        content: editor?.getHTML() || ""
      });
      setIsEditing(false);
    }
  };
  
  const handleDelete = () => {
    if (noteId) {
      deleteNote(noteId);
      navigate("/");
    }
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
          <h1 className="text-2xl font-bold">{note.title}</h1>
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
      
      {note.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {note.tags.map(tag => (
            <span key={tag} className="bg-secondary/20 text-xs px-2 py-1 rounded">
              {tag}
            </span>
          ))}
        </div>
      )}
      
      <div className="border border-border rounded-lg p-4 mb-6 min-h-[200px]">
        {editor && (
          <div className={isEditing ? "prose-editor" : "prose-view"}>
            <EditorContent editor={editor} />
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Related Plans */}
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center">
            <GitBranch size={16} className="mr-2" />
            Plans
          </h2>
          
          {relatedPlans.length > 0 ? (
            <div className="space-y-2">
              {relatedPlans.map(plan => (
                <div 
                  key={plan.id}
                  className="border border-border rounded-lg p-3 cursor-pointer hover:bg-secondary/10"
                  onClick={() => navigate(`/zettelkasten/plan/${plan.id}`)}
                >
                  <h3 className="font-medium">{plan.title}</h3>
                  {plan.description && (
                    <p className="text-sm text-muted-foreground truncate">{plan.description}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">This note is not part of any plan.</p>
          )}
        </div>
        
        {/* Connected Notes */}
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center">
            <Link size={16} className="mr-2" />
            Connected Notes
          </h2>
          
          {connectedNotes.length > 0 ? (
            <div className="space-y-2">
              {connectedNotes.map(connectedNote => (
                <div 
                  key={connectedNote.id}
                  className="border border-border rounded-lg p-3 cursor-pointer hover:bg-secondary/10"
                  onClick={() => navigate(`/zettelkasten/note/${connectedNote.id}`)}
                >
                  <h3 className="font-medium">{connectedNote.title}</h3>
                  {connectedNote.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {connectedNote.tags.map(tag => (
                        <span key={tag} className="bg-secondary/20 text-xs px-1.5 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">No connected notes.</p>
          )}
        </div>
      </div>
    </div>
  );
}