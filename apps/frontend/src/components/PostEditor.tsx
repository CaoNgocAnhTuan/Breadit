"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Extension, Node, type Editor, type JSONContent } from "@tiptap/core";
import Blockquote from "@tiptap/extension-blockquote";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import { BulletList, ListItem } from "@tiptap/extension-list";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import { Fragment, Slice } from "@tiptap/pm/model";
import { EditorContent, useEditor, type UseEditorOptions } from "@tiptap/react";
import MentionList, { type MentionListHandle } from "./MentionList";
import type { Anchor } from "./Popover";
import { formatPost, parsePost, type Block, type Run } from "@/lib/postText";

// The editor of a post (task p10-compose-format). It has our formats only (lib/postText.ts) and drops what
// it does not know, from a paste too. It comes with the window that holds it, never with a page.

export type PostEditorHandle = {
  // The text with its marks, as it is stored.
  getText: () => string;
  isEmpty: () => boolean;
};

// A <br> of a pasted web page. You cannot type one. It is stored as the start of a new line.
const HardBreak = Node.create({
  name: "hardBreak",
  group: "inline",
  inline: true,
  // Chrome ends some copies with a <br> of its own.
  parseHTML: () => [{ tag: "br:not(.Apple-interchange-newline)" }],
  renderHTML: () => ["br"],
});

const EXTENSIONS = [
  Document,
  Paragraph,
  Text,
  HardBreak,
  Bold,
  Italic,
  // One size of heading. A heading of any size from a web page, or from a post on this site, becomes it.
  Heading.extend({
    parseHTML: () => [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level: 1 } })),
  }).configure({ levels: [1] }),
  // Only lines of text in a quote and in a list item: a list in one of them cannot be stored.
  Blockquote.extend({ content: "paragraph+" }),
  BulletList,
  // Only Enter. Tab moves the focus and does not make a list in a list.
  ListItem.extend({
    content: "paragraph",
    addKeyboardShortcuts() {
      return { Enter: () => this.editor.commands.splitListItem(this.name) };
    },
  }),
  Placeholder.configure({ placeholder: "What is happening?!" }),
  UndoRedo,
  // There is no line break inside a line, so Shift+Enter does what Enter does.
  Extension.create({
    name: "shiftEnter",
    addKeyboardShortcuts() {
      return { "Shift-Enter": () => this.editor.commands.enter() };
    },
  }),
];

// The same look as PostText on the page of a post.
const CONTENT_CLASS =
  "post-editor min-h-[120px] break-words text-read outline-none [&_h1]:text-title [&_h1]:font-bold " +
  "[&_blockquote]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-textGray [&_blockquote]:pl-3 " +
  "[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5";

/** The document of a stored text. */
function toDoc(text: string): JSONContent {
  const content: JSONContent[] = [];
  for (const block of parsePost(text)) {
    const inline = block.runs.map((run) => ({
      type: "text",
      text: run.text,
      marks: [...(run.bold ? [{ type: "bold" }] : []), ...(run.italic ? [{ type: "italic" }] : [])],
    }));
    const paragraph = { type: "paragraph", content: inline };
    const last = content.at(-1);
    if (block.type === "heading") {
      content.push({ type: "heading", attrs: { level: 1 }, content: inline });
    } else if (block.type === "quote") {
      if (last?.type === "blockquote") last.content!.push(paragraph);
      else content.push({ type: "blockquote", content: [paragraph] });
    } else if (block.type === "item") {
      const item = { type: "listItem", content: [paragraph] };
      if (last?.type === "bulletList") last.content!.push(item);
      else content.push({ type: "bulletList", content: [item] });
    } else {
      content.push(paragraph);
    }
  }
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/** The stored text of the document. */
function textOf(editor: Editor): string {
  const runs = (node: JSONContent): Run[] =>
    (node.content ?? []).map((part) => ({
      text: part.type === "hardBreak" ? "\n" : (part.text ?? ""),
      bold: part.marks?.some((mark) => mark.type === "bold"),
      italic: part.marks?.some((mark) => mark.type === "italic"),
    }));
  const blocks = ((editor.getJSON() as JSONContent).content ?? []).flatMap((node): Block[] => {
    if (node.type === "blockquote") return node.content!.map((line) => ({ type: "quote", runs: runs(line) }));
    if (node.type === "bulletList") return node.content!.map((li) => ({ type: "item", runs: runs(li.content![0]) }));
    return [{ type: node.type === "heading" ? "heading" : "text", runs: runs(node) }];
  });
  return formatPost(blocks);
}

/** The name that is being typed: "@" at the start of the line or after a space, and no space after it. */
function nameAt(editor: Editor) {
  const { $from, empty } = editor.state.selection;
  if (!empty) return null;
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "\n");
  const at = before.lastIndexOf("@");
  if (at === -1 || (at > 0 && /\S/.test(before[at - 1]))) return null;
  const query = before.slice(at + 1);
  return /\s/.test(query) ? null : { query, from: $from.start() + at };
}

export default function PostEditor({
  ref,
  initialText = "",
  onChange,
  onSend,
  onEditor,
}: {
  ref?: React.Ref<PostEditorHandle>;
  // The stored text to start with.
  initialText?: string;
  // The stored text, after every change.
  onChange?: React.Dispatch<string>;
  // ⌘/Ctrl + Enter.
  onSend?: () => void;
  // The editor, for the buttons of FormatBar.
  onEditor?: React.Dispatch<Editor | null>;
}) {
  const [name, setName] = useState<{ query: string; from: number } | null>(null);
  const list = useRef<MentionListHandle>(null);
  const line = useRef<Anchor | null>(null);
  // The editor keeps the functions that it got at the start, so they read the latest props from here.
  const latest = useRef({ onChange, onSend });
  useEffect(() => {
    latest.current = { onChange, onSend };
  });

  const [options] = useState<UseEditorOptions>(() => {
    // A new object opens the list again, also one that was closed with Esc. So there is one only when a
    // name is typed, or when the cursor goes into another name, and not when it moves inside one.
    const follow = (editor: Editor, typed: boolean) => {
      const now = nameAt(editor);
      setName((was) =>
        was && now && was.from === now.from && (!typed || was.query === now.query) ? was : now,
      );
    };
    return {
      extensions: EXTENSIONS,
      content: toDoc(initialText),
      immediatelyRender: false,
      // A typed "# " or "**" stays text: a format is chosen with a button or a key.
      enableInputRules: false,
      enablePasteRules: false,
      autofocus: "end",
      editorProps: {
        attributes: { class: CONTENT_CLASS, "aria-label": "Post text", "aria-multiline": "true" },
        // A paste of plain text keeps its empty lines. ProseMirror would drop them.
        clipboardTextParser: (text, $context, _plain, view) => {
          const { schema } = view.state;
          const lines = text.split(/\r\n?|\n/).map((line) =>
            schema.nodes.paragraph.create(null, line ? schema.text(line, $context.marks()) : null),
          );
          return new Slice(Fragment.from(lines), 1, 1);
        },
        handleDOMEvents: {
          // ProseMirror would keep Esc for itself. The list of names takes it first, else the window gets it.
          keydown: (_view, event) => {
            if (event.key !== "Escape") return false;
            list.current?.onKeyDown(event);
            return true;
          },
        },
        handleKeyDown: (_view, event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            latest.current.onSend?.();
            return true;
          }
          list.current?.onKeyDown(event);
          return event.defaultPrevented;
        },
      },
      onSelectionUpdate: ({ editor }) => follow(editor, false),
      onUpdate: ({ editor }) => {
        follow(editor, true);
        latest.current.onChange?.(textOf(editor));
      },
    };
  });
  const editor = useEditor(options);

  useEffect(() => {
    onEditor?.(editor);
    if (!editor) return;
    // The list of names stands under the line of the cursor, as wide as the text.
    line.current = {
      getBoundingClientRect() {
        const text = editor.view.dom.getBoundingClientRect();
        const cursor = editor.view.coordsAtPos(editor.state.selection.from);
        return new DOMRect(text.left, cursor.top, text.width, cursor.bottom - cursor.top);
      },
    };
  }, [editor, onEditor]);

  useImperativeHandle(
    ref,
    () => ({
      getText: () => (editor ? textOf(editor) : initialText),
      isEmpty: () => !(editor ? textOf(editor) : initialText),
    }),
    [editor, initialText],
  );

  const pick = (username: string) => {
    if (!editor || !name) return;
    editor
      .chain()
      .focus()
      // insertText keeps the marks of the name that it replaces.
      .command(({ tr }) => {
        tr.insertText(`@${username} `, name.from, tr.selection.from);
        return true;
      })
      .run();
  };

  return (
    <>
      <EditorContent editor={editor} />
      <MentionList ref={list} mention={name} anchor={line} onPick={pick} />
    </>
  );
}
