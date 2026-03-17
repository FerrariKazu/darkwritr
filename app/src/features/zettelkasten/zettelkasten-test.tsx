import { useZettelkastenStore } from "./zettelkasten";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

/**
 * Test component to verify Zettelkasten functionality
 * Creates sample data and provides navigation to test routes
 */
export default function ZettelkastenTest() {
  const navigate = useNavigate();
  const { 
    notes, 
    plans, 
    createNote, 
    createPlan, 
    addNoteToPlan 
  } = useZettelkastenStore();

  // Create test data on component mount
  useEffect(() => {
    // Only create test data if none exists
    if (Object.keys(notes).length === 0) {
      const note1Id = createNote({
        title: "Research Ideas",
        content: "<p>Key research directions to explore in the coming months.</p>",
        tags: ["research", "planning"]
      });
      
      const note2Id = createNote({
        title: "Project Timeline",
        content: "<p>Timeline for the Q3 deliverables and milestones.</p>",
        tags: ["project", "timeline"]
      });
      
      const note3Id = createNote({
        title: "Meeting Notes",
        content: "<p>Notes from the stakeholder meeting on July 15th.</p>",
        tags: ["meeting", "notes"]
      });
      
      const planId = createPlan({
        title: "Q3 Research Plan",
        description: "Research plan for the third quarter"
      });
      
      // Add notes to plan
      addNoteToPlan(planId, note1Id);
      addNoteToPlan(planId, note2Id);
      addNoteToPlan(planId, note3Id);
    }
  }, [createNote, createPlan, addNoteToPlan, notes]);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Zettelkasten Test</h1>
      
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Test Data</h2>
        <p>Sample notes and plans have been created to test the Zettelkasten feature.</p>
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Plans</h2>
        {Object.values(plans).length > 0 ? (
          <div className="space-y-2">
            {Object.values(plans).map(plan => (
              <div key={plan.id} className="border p-4 rounded-md">
                <h3 className="font-medium">{plan.title}</h3>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
                <Button 
                  variant="outline" 
                  className="mt-2"
                  onClick={() => navigate(`/zettelkasten/plan/${plan.id}`)}
                >
                  View Plan
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p>No plans available. They should be created automatically.</p>
        )}
      </div>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Notes</h2>
        {Object.values(notes).length > 0 ? (
          <div className="space-y-2">
            {Object.values(notes).map(note => (
              <div key={note.id} className="border p-4 rounded-md">
                <h3 className="font-medium">{note.title}</h3>
                <div className="flex flex-wrap gap-1 mt-1">
                  {note.tags.map(tag => (
                    <span key={tag} className="bg-secondary/20 text-xs px-2 py-1 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
                <Button 
                  variant="outline" 
                  className="mt-2"
                  onClick={() => navigate(`/zettelkasten/note/${note.id}`)}
                >
                  View Note
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p>No notes available. They should be created automatically.</p>
        )}
      </div>
    </div>
  );
}