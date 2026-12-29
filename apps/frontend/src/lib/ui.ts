// A round button. It is a class and not a component, so a link can look like a button too.
const KIND = {
  white: "bg-white text-black hover:bg-white/90",
  border: "border border-white/30 text-textGrayLight hover:bg-white/10",
};
const SIZE = {
  32: "h-8 px-4 text-body",
  36: "h-9 px-4 text-body",
  52: "h-[52px] px-8 text-read",
};

export function buttonClass(kind: keyof typeof KIND = "white", size: keyof typeof SIZE = 36) {
  return `inline-flex shrink-0 items-center justify-center rounded-full font-bold disabled:opacity-50 ${KIND[kind]} ${SIZE[size]}`;
}
