---
description: Write or refactor one chapter of the thesis report. Collects the facts, writes the outline in outline.md, then stops for the author's review. After /approve Claude drafts, a fresh agent reviews, and after a second /approve the text goes to LaTeX.
argument-hint: "<chapter number or name, like 3 or methodology>"
---

# /chapter: outline one chapter of the report

Workflow: this command writes the outline only. The author reviews and types `/approve`. Then `/approve` (`.claude/commands/approve.md`) tells you how to write the draft, get the review and move the text to LaTeX. Do not write chapter text here.

Chapter: $ARGUMENTS

Read `.claude/rules/thesis-report.md` first.

## Steps

1. **Check the one-page plan.** `.docs/Thesis-Report/thesis-plan.md` holds the claim, RQ1 and RQ2 (exact words of super-plan §1), the key messages, the limits, and one line for each chapter. Every chapter must serve it. If it does not exist, write it (one page), stop, and ask the author to confirm it. Do not start a chapter without it.

2. **Create the folder** from the repo root, with a slug like `ch3-methodology`:
   `node .claude/hooks/task.cjs new <slug> --type chapter --title "<Chapter N. Title>"`
   It copies `.claude/templates/outline.md` to `.docs/works/<date>-<slug>/outline.md` and makes this the active task.

3. **Collect the facts from their sources**, not from the old text: `.docs/results/` (macros, tables, summaries), the code and `schema.prisma`, `eval/config/`, super-plan §5 to §7, `.docs/literature.md` with the extracts, and super-plan §10 for citations. Use the old `chapters/*.tex` only to see which topics to cover. When the old text and the source differ, the source wins: list the difference under "Cut or moved".

4. **Fill in sections 1 and 2 of outline.md.** One message for each section, its evidence, its figures and its length. A section with no message of its own is cut. Leave sections 3 and 4 as they are. Delete the template comments of sections 1 and 2.

5. **Stop and report**: the path, the message of the chapter, pages now and target, what is cut, the open questions, and: "Review the outline, then type /approve. I will then write the draft."
