"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";

type Kind = "heading" | "quote" | "item";

// The buttons under the text of a post. A second press takes the format away again.
export default function FormatBar({ editor }: { editor: Editor | null }) {
  const on = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        heading: editor.isActive("heading"),
        quote: editor.isActive("blockquote"),
        item: editor.isActive("bulletList"),
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
      },
  });

  const block = (kind: Kind) => {
    // A line is one kind of block only, so the old kind goes first.
    const chain = editor!.chain().focus().clearNodes();
    if (!on![kind]) {
      if (kind === "heading") chain.setHeading({ level: 1 });
      else if (kind === "quote") chain.setBlockquote();
      else chain.toggleBulletList();
    }
    chain.run();
  };

  const button = (label: string, pressed: boolean | undefined, onClick: () => void, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={!!pressed}
      disabled={!editor}
      // The cursor and the selection stay in the text.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body ${
        pressed ? "bg-iconBlue text-white" : "text-textGrayLight hover:bg-white/10"
      }`}
    >
      {icon}
    </button>
  );

  return (
    <div role="group" aria-label="Text format" className="flex items-center gap-1">
      {button(
        "Normal",
        on ? !on.heading && !on.quote && !on.item && !on.bold && !on.italic : false,
        () => editor!.chain().focus().clearNodes().unsetAllMarks().run(),
        <span aria-hidden>Aa</span>,
      )}
      {button("Heading", on?.heading, () => block("heading"), <span aria-hidden className="text-read font-bold">H</span>)}
      {button(
        "Quote",
        on?.quote,
        () => block("quote"),
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 4h2v16H4zM9 7h11v2H9zM9 11h11v2H9zM9 15h7v2H9z" />
        </svg>,
      )}
      {button("Bold", on?.bold, () => editor!.chain().focus().toggleBold().run(), <span aria-hidden className="font-bold">B</span>)}
      {button(
        "Italic",
        on?.italic,
        () => editor!.chain().focus().toggleItalic().run(),
        <span aria-hidden className="font-serif text-read italic">I</span>,
      )}
      {button(
        "List",
        on?.item,
        () => block("item"),
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M5 5.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM5 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM5 15.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM9 6h11v2H9zM9 11h11v2H9zM9 16h11v2H9z" />
        </svg>,
      )}
    </div>
  );
}
