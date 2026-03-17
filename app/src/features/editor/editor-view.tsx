import { DarkwriteAPIClient } from "@/api/api-client";
import {
  initializeEditor,
  setActiveEditorInstance,
  updateEditorContent,
  useEditorStore,
} from "@/context/editor-store";
import useEditorCover from "@/hooks/editor/use-editor-cover";
import { useEditorConfiguration } from "@/hooks/editor/use-editor-options";
import { useNoteById } from "@/query/use-note-by-id";
import { useNoteFromURL } from "@/query/use-note-from-url";
import { useNotes } from "@/query/use-notes";
import { useEffect, useState } from "react";
import DarkwriteEditor from ".";
import ConstrainedWidth from "./constrained-width";
import { useSlashCommand } from "./extensions";
import EditorHeader from "./header";
import WordCountHUD from "../ai/word-count-hud";
import AnalyticsPanel from "./analytics-panel";
import { useCurrentEditor } from "@tiptap/react";
import { produce } from "immer";
import { WritingModeName } from "@/common/note-customization";

export function EditorViewRouteHandler() {
  const noteId = useNoteFromURL();
  const { note } = useNoteById(noteId ?? "");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!noteId) return;
    setLoaded(false);
    (async () => {
      const val = await DarkwriteAPIClient.note.getDocument(noteId);
      let doc = val.document;
      // Inherit writing mode from parent if missing
      if (!doc?.customizations?.writingMode && note?.parentId) {
        try {
          const parentVal = await DarkwriteAPIClient.note.getDocument(note.parentId);
          const parentMode = parentVal.document?.customizations?.writingMode;
          doc = produce(doc, (draft) => {
            draft.customizations = draft.customizations || {} as any;
            draft.customizations.writingMode = parentMode || { name: WritingModeName.DEFAULT };
          });
        } catch (e) {
          doc = produce(doc, (draft) => {
            draft.customizations = draft.customizations || {} as any;
            draft.customizations.writingMode = { name: WritingModeName.DEFAULT };
          });
        }
      }
      initializeEditor(noteId, doc);
      setLoaded(true);
    })();
  }, [noteId, note?.parentId]);
  if (!noteId) return "Not found";
  if (!note) return null;
  if (!loaded) return null;
  return <EditorView key={`editor-root-${noteId}`} noteId={noteId} />;
}

export function EditorView({ noteId }: { noteId: string }) {
  const { note } = useNoteById(noteId);
  const notes = useNotes().notes;
  const options = useEditorConfiguration();
  const contents = useEditorStore((s) => s.content);
  const customizations = useEditorStore((s) => s.customizations);
  const content = { contents, customizations };
  const initialContent = useEditorStore.getState().content;

  const cover = useEditorCover(noteId);
  const { items } = useSlashCommand(options.imageUploadConfiguration);
  
  // Get editor text content for analytics
  const { editor } = useCurrentEditor();
  const editorText = editor?.getText() || "";
  
  return (
    <div
      data-editor-boundary="true"
      className="flex items-center flex-col px-24 editor-fade-in min-h-full relative"
      style={options.editorStyles}
    >
      {note && (
        <EditorHeader
          icon={note.icon}
          title={note.title}
          onTitleChange={cover.updateTitle}
          onIconChange={cover.updateIcon}
          coverImageSource={content?.customizations.coverImageSource}
          onCoverSourceChange={cover.onCoverImageSourceChange}
          wide={content?.customizations.widePage}
          onAddCover={cover.addCover}
        />
      )}
      <ConstrainedWidth fill={content?.customizations.widePage}>
        {content && (
          <DarkwriteEditor
            content={initialContent}
            commandItems={items}
            onContentChange={(val) => updateEditorContent(val)}
            imageUploadConfig={options.imageUploadConfiguration}
            codeBlockIndentSize={options.indentSize}
            embedSourceResolver={async (id) =>
              (await DarkwriteAPIClient.embed.getById(id)).embed?.url ?? ""
            }
            notes={Object.values(notes ?? {})}
            key={noteId}
            onInstanceChange={setActiveEditorInstance}
          />
        )}
      </ConstrainedWidth>
      <WordCountHUD text={editorText} />
      <AnalyticsPanel />
    </div>
  );
}