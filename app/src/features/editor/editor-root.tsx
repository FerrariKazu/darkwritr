import { use, useEffect } from "react";
import { DarkwriteEditorContext } from "./context";
import { EditorProvider, useCurrentEditor } from "@tiptap/react";
import { DefaultEditorExtensions } from "./extensions/default";
import Bubble from "./extensions/bubble-menu";
import { SlashCommandRenderer } from "./extensions/slash-command/slash-command-renderer";
import slashCommandExtension from "./extensions/slash-command/slash-command-extension";
import { CodeBlockExtension } from "./extensions/code-block";
import { ImageExtension } from "./extensions/image/image-extension";
import { Padder } from "./extensions/padder";
import { BubbleMenu } from "@tiptap/react/menus";
import { EditorContent } from "./types";
import AIWritingToolbar from "../ai/ai-writing-toolbar";
import TypewriterModeExtension from "../ai/typewriter-mode-extension";
import { useWritingModesStore } from "../ai/writing-modes";

function InstanceHandler() {
  const context = use(DarkwriteEditorContext);
  const editor = useCurrentEditor();
  useEffect(() => {
    if (!editor.editor) return;
    console.log(context.onInstanceChange);
    context.onInstanceChange?.call(undefined, editor.editor);
  }, [editor, context.onInstanceChange]);
  return <></>;
}

export function EditorRoot(props: { content: EditorContent }) {
  const context = use(DarkwriteEditorContext);
  const command = slashCommandExtension.configure({
    suggestion: {
      items: () => context.commandItems,
    },
  });
  const codeblock = CodeBlockExtension(context.codeBlockIndentSize);
  const imagePlugin = ImageExtension(context.imageUploadConfig);
  
  // Get typewriter mode state
  const { typewriterModeEnabled } = useWritingModesStore();
  
  // Get current editor instance
  const { editor } = useCurrentEditor();
  
  // Normalize incoming content to avoid TipTap invalid content errors
  const normalizedContent: EditorContent = (() => {
    const c = { ...(props.content ?? {}) } as EditorContent;
    // TipTap expects a ProseMirror doc-like JSON
    // Ensure minimal valid structure if empty
    c.type ??= "doc";
    // Provide a minimal valid document with an empty paragraph
    c.content ??= [{ type: "paragraph" }];
    return c;
  })();
  
  return (
    <EditorProvider
      content={normalizedContent}
      onUpdate={({ editor }) => {
        const updatedContent = editor.getJSON();
        context.onContentChange(updatedContent);
      }}
      slotAfter={<Padder />}
      editorProps={{
        attributes: {
          class: `prose prose-lg dark:prose-invert prose-headings:font-title font-default focus:outline-hidden text-(--dw-editor-foreground) max-w-(--editor-max-width)`,
        },
      }}
      extensions={[...DefaultEditorExtensions, command, codeblock, imagePlugin, TypewriterModeExtension.configure({ enabled: typewriterModeEnabled })]}
    >
      <Bubble />
      <InstanceHandler />
      {editor && <AIWritingToolbar editor={editor} />}
    </EditorProvider>
  );
}
