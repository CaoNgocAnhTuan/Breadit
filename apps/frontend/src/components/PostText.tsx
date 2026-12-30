import type { MentionEntity } from "@breadit/shared";
import RichText from "./RichText";
import { parsePost, type Block, type Run } from "@/lib/postText";

// The text of a post with its format (lib/postText.ts). All of it is React elements, never HTML from the
// text. A text of one plain line is a <p> around RichText, as before the formats.
export default function PostText({
  text,
  mentions,
  large = false,
}: {
  text: string;
  mentions?: MentionEntity[];
  // On the page of the post the text is larger, and so is a heading.
  large?: boolean;
}) {
  const line = (runs: Run[]) => {
    // An empty line has the height of a line.
    if (!runs.length) return <br />;
    return runs.map((run, i) => {
      let node = <RichText key={i} text={run.text} mentions={mentions} />;
      if (run.italic) node = <em key={i}>{node}</em>;
      if (run.bold) node = <strong key={i}>{node}</strong>;
      return node;
    });
  };

  // Lines of a quote, and of a list, that follow each other are one quote and one list.
  const groups: Block[][] = [];
  for (const block of parsePost(text)) {
    const last = groups.at(-1);
    if (last && last[0].type === block.type && (block.type === "quote" || block.type === "item")) last.push(block);
    else groups.push([block]);
  }

  return groups.map((group, i) => {
    const [first] = group;
    switch (first.type) {
      case "heading":
        return (
          <h3 key={i} className={`font-bold ${large ? "text-title" : "text-read"}`}>
            {line(first.runs)}
          </h3>
        );
      case "quote":
        return (
          <blockquote key={i} className="my-1 border-l-2 border-textGray pl-3">
            {group.map((block, j) => (
              <p key={j}>{line(block.runs)}</p>
            ))}
          </blockquote>
        );
      case "item":
        return (
          <ul key={i} className="my-1 list-disc pl-5">
            {group.map((block, j) => (
              <li key={j}>{line(block.runs)}</li>
            ))}
          </ul>
        );
      default:
        return <p key={i}>{line(first.runs)}</p>;
    }
  });
}
