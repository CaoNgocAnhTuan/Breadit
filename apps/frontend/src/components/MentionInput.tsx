"use client";

import { useRef, useState, useCallback, forwardRef, useImperativeHandle } from "react";
import MentionList, { type MentionListHandle } from "./MentionList";

export type MentionInputHandle = {
  getValue: () => string;
  setValue: (_v: string) => void;
  focus: () => void;
};

type MentionInputProps = {
  placeholder?: string;
  className?: string;
  rows?: number;
  variant?: "input" | "textarea";
  autoFocus?: boolean;
};

const MentionInput = forwardRef<MentionInputHandle, MentionInputProps>(
  ({ placeholder, className, rows = 1, variant = "textarea", autoFocus }, ref) => {
    const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null);
    const listRef = useRef<MentionListHandle>(null);
    const [mention, setMention] = useState<{ query: string; startPos: number } | null>(null);

    useImperativeHandle(ref, () => ({
      getValue: () => inputRef.current?.value ?? "",
      setValue: (v: string) => {
        if (inputRef.current) inputRef.current.value = v;
      },
      focus: () => inputRef.current?.focus(),
    }));

    const findMentionQuery = useCallback(() => {
      const el = inputRef.current;
      if (!el) return null;

      const cursorPos = el.selectionStart ?? 0;
      const textBeforeCursor = el.value.slice(0, cursorPos);

      const atIdx = textBeforeCursor.lastIndexOf("@");
      if (atIdx === -1) return null;

      if (atIdx > 0 && /\S/.test(textBeforeCursor[atIdx - 1])) return null;

      const query = textBeforeCursor.slice(atIdx + 1);
      if (/\s/.test(query)) return null;

      return { query, startPos: atIdx };
    }, []);

    const handleInput = useCallback(() => setMention(findMentionQuery()), [findMentionQuery]);

    const insertMention = useCallback(
      (username: string) => {
        const el = inputRef.current;
        if (!el || !mention) return;

        const before = el.value.slice(0, mention.startPos);
        const after = el.value.slice(el.selectionStart ?? 0);
        el.value = `${before}@${username} ${after}`;

        const newCursorPos = mention.startPos + username.length + 2;
        el.setSelectionRange(newCursorPos, newCursorPos);
        el.focus();
        setMention(null);
      },
      [mention]
    );

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => listRef.current?.onKeyDown(e), []);

    const sharedProps = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref: inputRef as any,
      placeholder,
      className: className ?? "w-full bg-transparent outline-none",
      autoFocus,
      onInput: handleInput,
      onKeyDown: handleKeyDown,
      onClick: handleInput,
    };

    return (
      <div className="relative">
        {variant === "input" ? (
          <input type="text" {...sharedProps} />
        ) : (
          <textarea rows={rows} {...sharedProps} />
        )}
        <MentionList ref={listRef} mention={mention} anchor={inputRef} onPick={insertMention} />
      </div>
    );
  }
);

MentionInput.displayName = "MentionInput";

export default MentionInput;
