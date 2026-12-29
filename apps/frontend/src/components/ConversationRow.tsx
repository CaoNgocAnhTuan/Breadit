import Avatar from "./Avatar";

export type OtherMember = {
  id: string;
  username: string;
  displayName: string | null;
  img: string | null;
};

// One person in a list of conversations: the list of Messages, the drawer and what their search finds.
export default function ConversationRow({
  user,
  time,
  preview,
  unread = 0,
  active = false,
  onClick,
}: {
  user: OtherMember;
  // How long ago the last message was.
  time?: string;
  preview?: string;
  unread?: number;
  // The conversation that is open beside the list.
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-2 border-b border-borderGray/50 px-4 py-3 text-left hover:bg-white/5 ${
        active ? "bg-white/10" : ""
      }`}
    >
      <Avatar img={user.img} size={40} />
      <div className="min-w-0 flex-1">
        {/* The user name is cut first, and the name only when it alone is too long. */}
        <div className="flex items-center gap-1 text-body">
          <span className="flex min-w-0 gap-1">
            <span className="max-w-full shrink-0 truncate font-bold">{user.displayName || user.username}</span>
            <span className="min-w-0 truncate text-textGray">@{user.username}</span>
          </span>
          {time && (
            <span className="shrink-0 text-textGray" suppressHydrationWarning>
              · {time}
            </span>
          )}
        </div>
        {preview && (
          <p className={`truncate text-body ${unread > 0 ? "font-bold text-white" : "text-textGray"}`}>{preview}</p>
        )}
      </div>
      {unread > 0 && (
        <div className="mt-1 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-iconBlue px-1 text-micro font-bold">
          {unread > 9 ? "9+" : unread}
        </div>
      )}
    </button>
  );
}
