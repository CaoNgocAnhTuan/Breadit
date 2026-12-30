"use client";

import type { PostMedia } from "@breadit/shared";
import Image from "./Image";
import FeedVideo from "./FeedVideo";

// The height a single picture or video stops at.
const MAX_HEIGHT = 510;

// Old rows and videos on the local disk have no size. A size of 0 counts as none.
const sizeOf = (m: PostMedia) => (m.width && m.height ? { w: m.width, h: m.height } : null);

// The pictures and videos of a post. One of them gets the box of its real shape before it loads,
// so nothing under it moves: the full width, or less when the height would pass 510 px.
const PostMediaGrid = ({
  media,
  blur,
  onOpen,
}: {
  media: PostMedia[];
  blur: boolean;
  // Opens the viewer on this file. A video also gives the second it is at.
  // eslint-disable-next-line no-unused-vars -- names in a type, not variables
  onOpen: (index: number, second?: number) => void;
}) => {
  const blurred = blur ? "blur-3xl" : "";
  const picture = (m: PostMedia, className: string) => {
    const size = sizeOf(m);
    return (
      <Image
        path={m.url}
        alt=""
        w={600}
        // The same shape as the file, so the browser keeps the room for it while it loads.
        h={size ? Math.round((600 * size.h) / size.w) : 600}
        className={`${className} object-cover ${blurred}`}
      />
    );
  };

  if (media.length === 1) {
    const [m] = media;
    const size = sizeOf(m);
    const image = m.type === "IMAGE";
    return (
      <div
        className={`relative cursor-pointer overflow-hidden rounded-2xl border border-borderGray ${size ? "" : "aspect-video"} ${
          image ? "transition-opacity hover:opacity-90" : ""
        }`}
        style={size ? { aspectRatio: `${size.w} / ${size.h}`, width: `min(100%, ${(MAX_HEIGHT * size.w) / size.h}px)` } : undefined}
        onClick={image ? () => onOpen(0) : undefined}
      >
        {image ? (
          picture(m, "absolute inset-0 h-full w-full")
        ) : (
          <FeedVideo
            path={m.url}
            auto={!blur}
            onOpen={(second) => onOpen(0, second)}
            className={`absolute inset-0 h-full w-full ${size ? "object-cover" : "bg-black object-contain"} ${blurred}`}
          />
        )}
      </div>
    );
  }

  // Two pictures are one row, so the picture stops at 510 px less the two lines of the border.
  const cap = media.length === 2 ? "max-h-[508px]" : "";

  return (
    <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-2xl border border-borderGray">
      {media.map((m, i) => (
        <div
          key={m.id}
          className={`relative cursor-pointer ${m.type === "IMAGE" ? "transition-opacity hover:opacity-90" : ""} ${
            media.length === 3 && i === 0 ? "row-span-2" : ""
          }`}
          onClick={m.type === "IMAGE" ? () => onOpen(i) : undefined}
        >
          {m.type === "IMAGE" ? (
            picture(m, `h-full w-full ${cap}`)
          ) : (
            <FeedVideo
              path={m.url}
              auto={!blur}
              onOpen={(second) => onOpen(i, second)}
              className={`h-full w-full object-cover ${cap} ${blurred}`}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export default PostMediaGrid;
