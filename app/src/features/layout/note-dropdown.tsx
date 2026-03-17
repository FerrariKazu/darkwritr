import { getAncestorNotes } from "@/common/note";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigateToNote } from "@/hooks/use-navigate-to-note";
import { getNoteIcon } from "@/lib/utils";
import { useNoteFromURL } from "@/query/use-note-from-url";
import { useNotes } from "@/query/use-notes";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function NoteDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const currentNoteId = useNoteFromURL();
  const { t } = useTranslation();
  const navigateToNote = useNavigateToNote();
  const { notes } = useNotes();
  
  if (!currentNoteId || !notes) return <></>;
  
  const currentNote = notes[currentNoteId];
  if (!currentNote) return <></>;
  
  const ancestorNotes = getAncestorNotes(currentNoteId, notes);
  
  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger className="h-fit justify-start px-2 py-2 hover:bg-secondary hover:text-secondary-foreground active:bg-secondary/80 opacity-80 hover:opacity-100 transition-[background,opacity] duration-100 max-w-64 overflow-hidden">
        <span>{getNoteIcon(currentNote.icon)}</span>
        <span className="overflow-hidden w-full text-ellipsis whitespace-nowrap break-words">{currentNote.title}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {ancestorNotes?.map((note) => (
          <Button
            variant={"ghost"}
            key={note.id}
            className="h-fit gap-2 w-full justify-start px-2"
            onClick={() => {
              setIsOpen(false);
              navigateToNote(note.id);
            }}
          >
            <span>{getNoteIcon(note.icon)}</span>
            <span>{note.title}</span>
          </Button>
        ))}
        {ancestorNotes.length == 0 && <span className="text-foreground/80 block px-4 py-2">{t("titlebar.noPagesAbove")}</span>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}