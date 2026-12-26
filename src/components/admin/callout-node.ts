import { mergeAttributes, Node } from '@tiptap/core';

export type CalloutTone = 'key' | 'warning' | 'tip';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      /** Wraps the selection, changes the tone of the box it is in, or takes it out again. */
      toggleCallout: (tone: CalloutTone) => ReturnType;
    };
  }
}

/** A highlighted box: a key point, a warning or a tip. */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return { tone: { default: 'key', parseHTML: (element) => element.getAttribute('data-tone') ?? 'key', renderHTML: ({ tone }) => ({ 'data-tone': tone }) } };
  },
  parseHTML() {
    return [{ tag: 'aside[data-tone]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['aside', mergeAttributes(HTMLAttributes, { class: `app-callout is-${node.attrs.tone}` }), 0];
  },
  addCommands() {
    return {
      toggleCallout:
        (tone) =>
        ({ editor, commands }) => {
          if (editor.isActive(this.name, { tone })) return commands.lift(this.name);
          if (editor.isActive(this.name)) return commands.updateAttributes(this.name, { tone });
          return commands.wrapIn(this.name, { tone });
        },
    };
  },
});
