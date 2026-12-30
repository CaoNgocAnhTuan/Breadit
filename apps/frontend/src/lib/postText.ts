// The format of a post (task p10-compose-format). A post is stored as plain text with a few marks, never HTML.
// Each line is a block: "# " a heading, "> " a quote, "- " a list item, else plain text. Inside a line "**"
// switches bold on and off, and "*" italic. A typed "\" or "*" is stored with "\" before it.
// This is the only file that knows the marks. It has no import, so Node runs its test on it.

// The size of the column Post.desc. The marks count too (POST_DESC_MAX in the backend).
export const POST_MAX = 255;

export type Run = { text: string; bold?: boolean; italic?: boolean };
export type Block = { type: "text" | "heading" | "quote" | "item"; runs: Run[] };

const PREFIX = { heading: "# ", quote: "> ", item: "- " } as const;
// A line with only spaces counts as an empty line.
const blank = (runs: Run[]) => runs.every((r) => !r.text.trim());

/** The runs of one line, without the prefix of its block. */
function parseLine(line: string): Run[] {
  // First the signs and the marks apart. A mark is a group of 1 to 3 stars that touches a word: with a
  // space or nothing on both sides, stars were typed as text.
  const signs: { text: string; stars?: number }[] = [];
  for (let i = 0; i < line.length; ) {
    if (line[i] === "\\" && "\\*#>-".includes(line[i + 1] ?? " ")) {
      signs.push({ text: line[i + 1] });
      i += 2;
      continue;
    }
    if (line[i] !== "*") {
      signs.push({ text: line[i] });
      i += 1;
      continue;
    }
    let stars = 1;
    while (line[i + stars] === "*") stars += 1;
    const touches = /\S/.test(line[i + stars] ?? "") || /\S/.test(line[i - 1] ?? "");
    signs.push({ text: "*".repeat(stars), stars: stars <= 3 && touches ? stars : undefined });
    i += stars;
  }

  // The marks that switch a format. With an odd number of them, the last one has no partner.
  const switches = (sizes: number[]) => {
    const at = signs.flatMap((sign, i) => (sizes.includes(sign.stars ?? 0) ? [i] : []));
    if (at.length % 2) at.pop();
    return new Set(at);
  };
  // "**" switches bold, "*" italic, and "***" both.
  const bolds = switches([2, 3]);
  const italics = switches([1, 3]);

  const runs: Run[] = [];
  let bold = false;
  let italic = false;
  signs.forEach(({ text, stars }, i) => {
    if (bolds.has(i)) bold = !bold;
    if (italics.has(i)) italic = !italic;
    // The stars of a mark that switched nothing are text.
    const shown = stars
      ? "*".repeat((stars >= 2 && !bolds.has(i) ? 2 : 0) + (stars !== 2 && !italics.has(i) ? 1 : 0))
      : text;
    if (!shown) return;
    const last = runs.at(-1);
    if (last && last.bold === bold && last.italic === italic) last.text += shown;
    else runs.push({ text: shown, bold, italic });
  });
  return runs;
}

/** The blocks of a stored text. Several empty lines are one, and there is none at the start or the end. */
export function parsePost(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split(/\r\n?|\n/)) {
    const type = line.startsWith("# ")
      ? "heading"
      : line.startsWith("> ")
        ? "quote"
        : line.startsWith("- ")
          ? "item"
          : "text";
    let runs = parseLine(type === "text" ? line : line.slice(PREFIX[type].length));
    if (blank(runs)) runs = [];
    const last = blocks.at(-1);
    if (type === "text" && !runs.length && (!last || (last.type === "text" && !last.runs.length))) continue;
    blocks.push({ type, runs });
  }
  while (blocks.length && !blocks[blocks.length - 1].runs.length) blocks.pop();
  return blocks;
}

/** One block as a line of the stored text. */
function formatLine({ type, runs }: Block): string {
  if (blank(runs)) return type === "text" ? "" : PREFIX[type];
  // Words and spaces apart, because a mark must touch a word.
  const parts = runs.flatMap((r) =>
    (r.text.match(/\s+|\S+/g) ?? []).map((text) => ({
      text,
      space: /\s/.test(text),
      bold: !!r.bold,
      italic: !!r.italic,
    })),
  );
  const word = (from: number, step: 1 | -1) => {
    for (let i = from + step; parts[i]; i += step) if (!parts[i].space) return parts[i];
  };

  let line = "";
  let bold = false;
  let italic = false;
  const mark = (toBold: boolean, toItalic: boolean) => {
    if (toBold !== bold) line += "**";
    if (toItalic !== italic) line += "*";
    bold = toBold;
    italic = toItalic;
  };
  parts.forEach((part, i) => {
    // A space has only the marks that the words on both its sides have.
    const sides = part.space ? [word(i, -1), word(i, 1)] : [part];
    mark(
      sides.every((s) => s?.bold),
      sides.every((s) => s?.italic),
    );
    line += part.text.replace(/[\\*]/g, "\\$&");
  });
  mark(false, false);

  // A plain line that starts like a block gets "\" before its sign. So does a sign alone, also when only
  // spaces follow it, because trimEnd takes them away.
  return type === "text" ? line.replace(/^([#>-])(?= |\s*$)/, "\\$1") : PREFIX[type] + line;
}

/** The text to store. parsePost reads the same blocks from it, and storing those gives the same text. */
export function formatPost(blocks: Block[]): string {
  // A line break inside a run (from a paste) starts a new line of the same kind.
  const lines = blocks.flatMap(({ type, runs }) => {
    const out: Block[] = [{ type, runs: [] }];
    for (const run of runs) {
      run.text.split(/\r\n?|\n/).forEach((text, i) => {
        if (i > 0) out.push({ type, runs: [] });
        out[out.length - 1].runs.push({ ...run, text });
      });
    }
    return out;
  });
  // An empty quote or list item at an end would lose the space of its sign, and be read as text.
  while (lines.length && blank(lines[0].runs)) lines.shift();
  while (lines.length && blank(lines[lines.length - 1].runs)) lines.pop();
  return lines
    .map(formatLine)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

/** The words without the marks, on one line: for the places that show a post in one or two lines. */
export const plainText = (text: string) =>
  parsePost(text)
    .map((block) => block.runs.map((r) => r.text).join(""))
    .filter(Boolean)
    .join(" ");
