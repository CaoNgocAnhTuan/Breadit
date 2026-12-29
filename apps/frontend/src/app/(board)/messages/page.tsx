import Image from "@/components/Image";
import NewMessageButton from "@/components/NewMessageButton";

// Beside the list from 988 px, when no conversation is open.
export default function MessagesPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#16181c]">
        <Image path="icons/message.svg" alt="" w={36} h={36} />
      </span>
      <p className="text-title font-bold">Start a conversation</p>
      <p className="max-w-[260px] text-body text-textGray">
        Choose from your existing conversations, or start a new one.
      </p>
      <NewMessageButton />
    </div>
  );
}
