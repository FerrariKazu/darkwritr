import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

/**
 * Typewriter Mode Extension for TipTap
 * Keeps the cursor centered on the screen during typing
 */
export const TypewriterModeExtension = Extension.create({
  name: 'typewriterMode',

  addOptions() {
    return {
      enabled: false,
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('typewriterMode'),
        props: {
          decorations: ({ doc, selection }) => {
            if (!this.options.enabled) {
              return null;
            }

            const { from, to } = selection;
            const decorations: Decoration[] = [];

            // Highlight the current line
            doc.nodesBetween(from, to, (node, pos) => {
              if (node.isTextblock) {
                decorations.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    class: 'typewriter-current-line',
                  })
                );
              }
            });

            return DecorationSet.create(doc, decorations);
          },
        },
        view: () => {
          return {
            update: (view) => {
              if (!this.options.enabled) {
                return;
              }

              // Scroll to keep cursor centered
              const { from } = view.state.selection;
              const coords = view.coordsAtPos(from);
              const editorElement = view.dom.parentElement;
              
              if (editorElement) {
                const rect = editorElement.getBoundingClientRect();
                const centerY = rect.top + rect.height / 2;
                const scrollY = coords.top - centerY;
                
                editorElement.scrollBy({
                  top: scrollY,
                  behavior: 'smooth'
                });
              }
            },
          };
        },
      }),
    ];
  },
});

export default TypewriterModeExtension;