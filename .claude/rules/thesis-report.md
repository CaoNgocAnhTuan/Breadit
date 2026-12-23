---
paths:
  - ".docs/Thesis-Report/**"
---

# Writing the thesis report

The steps for one chapter are in `/chapter` (`.claude/commands/chapter.md`). These rules hold for every edit of the report. The author decides the claims, the structure and the content. Claude proposes, drafts, edits and looks for errors, and is never a source of facts.

The experiments are done and the results are final. A refactor changes the text and the figures, never a result. If a number looks wrong, stop and tell the author.

## Principles

- **Short, exact, easy to read.** The report never looks more complex than the work is.
- **Facts first.** Every number comes from a recorded run, a data file, the code or a cited source, never from memory. No source yet: write `[FACT?: what is missing]` in the draft. No such mark goes to LaTeX.
- **No claim larger than its evidence.** H1 failed on both co-primary tests: say it next to the main result, not only in the limits. Exploratory numbers are called exploratory.
- **The research and the system, not their history.** No task names, dates of work, plan versions, `.docs/` paths or "we first tried". One exception, which always stays: anything decided or added after a result was seen (the change of the H0 gate after the validation runs, the group comparison added after the test run). That is part of the method. State it without plan names.
- **The author can defend every part alone.** If a sentence needs Claude to explain it, make it simpler.

## Style

- The first sentence of a paragraph gives its point. The evidence follows.
- A number with its unit and condition, not an adjective ("fast", "clearly", "very").
- One name for each thing in the text, the figures, the tables and the code (`docs/Guidance-Manual/en/09-glossary.md`).
- A caption states the message of its figure or table.
- Chapter 3 defines, Chapter 6 reports, Chapter 7 explains. Chapter 4 designs, Chapter 5 describes what was built. Do not say a thing twice; point to it.

## Numbers

- A result is a macro of `\resultsdir/results-macros.tex`, never typed. Tables are `\input{\resultsdir/tables/<id>.tex}`. A missing macro is a code task (`/task`), not a typed number.
- The draft ends with a **fact table**: value or macro, where it is used, source (file and row, `file:line`, or `[n]` with the section). It is not part of the report and does not go to LaTeX. In a report run (`/approve report`) there is no Markdown draft, and the fact table is `facts/chN.md` in the task folder.
- The `.tex` files are newer than the Markdown drafts of November 2026. Read the old text from `chapters/*.tex`, and use it only to see which topics to cover.

## Sources and plagiarism

A source gives facts and ideas, never sentences.

- Another author's idea gets a citation. Another author's words get quotation marks and a citation. There is no third case. Changing a few words is still copying: write the sentence again from the idea.
- Standard formulas and definitions are cited too. The same rule covers the pre-thesis, because it was already submitted.
- Cite only "verified" items of super-plan §10. "Abstract only" supports the topic, never a finding. "Record only" supports the name. Mark preprints as preprints. Keep a source only if the text really uses it: fewer than 30 references (author, 2026-12-23).
- Three layers of checking: (a) `npm run thesis:check`, runs of 8 words shared with the pre-thesis, with the quotes in the paper extracts and with the full text of the open papers in `refs-manual/txt/` (it does not see paid papers, the web, or the Markdown drafts); (b) the reviewer of `/chapter`; (c) the school's similarity tool, run by the author in a mode that does not store the text. Never paste the text into another online checker.

## Length

The whole PDF has 80 to 95 pages, with the front matter, the references and the appendix. The word limit of each chapter is in `scripts/thesis-check/check.mjs`. It is a limit, not a target. Cut repeats, history and descriptions of code first. Never cut the result of H1, a limit of the study or a citation.

## Diagrams

- Pick the form by what it must say. Branches (if, else): an algorithm block in LaTeX. Who calls whom, in order: a sequence diagram. Structure: a component diagram or an ERD. A figure is not a second telling of the text: the text gives the reasons.
- Write the message first, as the caption. Two main messages: two figures.
- List the facts the figure must show, and check each label against the chapter, the code and `schema.prisma`.
- The `.drawio` file in `images/` is the only source that is edited. `scripts/diagrams/build.py` turns it into an SVG and a vector PDF next to it with the same name (`\thesisdiagram` picks up the PDF). Each figure has its entry in `diagrams.md`.
- Each colour has one meaning in every figure, from one palette that colour-blind readers can read. Arrows do not cross. A figure is at most about twice as wide as it is high. Sequence diagrams follow UML. Icons only when they save words.
- Check that the text is readable at real A4 size in the built PDF. The author checks every diagram.

## Charts

A chart of measured data is never drawn by hand. It is pgfplots reading a CSV of `\resultsdir`, so the same data always gives the same chart.

## AI use

If the school asks for a statement on AI use, it says only what is true, for the text, the code and the experiments.
