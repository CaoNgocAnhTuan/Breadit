import Image from "./Image";

// The round picture of a person. object-cover: a picture of any shape fills the circle.
const Avatar = ({
  img,
  size,
  alt = "",
  className = "",
}: {
  img?: string | null;
  size: number;
  alt?: string;
  className?: string;
}) => (
  <div className={`shrink-0 rounded-full overflow-hidden ${className}`} style={{ width: size, height: size }}>
    <Image
      path={img || "general/noAvatar.png"}
      alt={alt}
      w={size}
      h={size}
      className="w-full h-full object-cover object-center"
      tr
    />
  </div>
);

export default Avatar;
