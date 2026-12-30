import Window from "./Window";
import { buttonClass } from "@/lib/ui";

// The question before a text or a file is lost. It opens over the window that holds them.
export default function DiscardWindow({
  title,
  onKeep,
  onDiscard,
}: {
  title: string;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <Window title={title} size="sm" onClose={onKeep} closeOnBackdrop>
      <div className="flex justify-end gap-2 px-4 pb-4">
        <button type="button" data-autofocus onClick={onKeep} className={buttonClass("border", 36)}>
          Keep editing
        </button>
        <button type="button" onClick={onDiscard} className={buttonClass("white", 36)}>
          Discard
        </button>
      </div>
    </Window>
  );
}
