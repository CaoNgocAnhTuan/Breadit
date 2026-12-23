---
description: The author approves the next part of the active task (Spec and Impact, then Design, then plan.md). Only the author can run this. Claude then does the next step.
disable-model-invocation: true
---

# /approve

The author typed /approve. The UserPromptSubmit hook (`.claude/hooks/on-prompt.cjs`) has already written the approval, or it said why it could not. Its message is in your context: "APPROVED: spec", "APPROVED: design", "APPROVED: plan", "APPROVED: outline", "APPROVED: text" (the last two for a chapter of the report), "APPROVED: report" (a refactor of the whole report), or "/approve did nothing".

If it did nothing, say why in one line and stop. Do not edit any status line yourself.

Otherwise do the branch that matches. Use the active task folder (`node .claude/hooks/task.cjs status`).

## APPROVED: spec → write the Design section

1. Read design.md (Spec and Impact) and the code it names.
2. Write section 3 "Design" of design.md: approach and rejected options, the workflow with Mermaid sequence diagrams, the failure modes with how each is resolved, every code file with its purpose, and the data, schema and cache changes. Reuse what exists (name the files and functions). Design what the Spec asks and nothing more. A problem in the Spec goes in Open questions.
3. Set the top line to `Design status: draft · <today>`. Delete the template comments. Keep the whole file under 800 lines.
4. Stop. Report the approach in 3 lines, the top failure modes, and: "Review the Design section, then type /approve. I will then write plan.md."

## APPROVED: design → write plan.md

1. Copy `.claude/templates/plan.md` to the task folder (replace `{{TITLE}}`, `{{DATE}}`, `{{FOLDER}}`).
2. Write the plan from design.md: sequential steps that follow the design's code files, tests first, with commit points. Every DW of the Spec is covered by a test or an acceptance item. Do not write exact commands. Keep plan.md under 600 lines.
3. Stop. Report the number of steps, the commits, what the tests need (Docker db and redis for IT, the backend for curl checks), and: "Review plan.md, then type /approve. Approving the plan also approves the commits it lists. I will then have Sonnet implement it."

## APPROVED: plan → implement and verify

1. If the plan has integration tests or curl checks, make sure Docker db and redis run (`docker compose up db redis -d`).
2. Start one agent with `subagent_type: "general-purpose"` and `model: "sonnet"`. Tell it the task folder and these rules (it cannot see this conversation):
   - read design.md and plan.md, then do the Steps in order, tests first (write each test and see it fail for the right reason, then write the code);
   - run the unit tests and the integration tests the plan names; tick each step's box in plan.md when it is done;
   - commit on `test-app` as the plan says; never push; never use `prisma db push`;
   - do not change design.md, plan.md (except ticking boxes) or any status line;
   - if a step cannot be done as written, stop and report what and why. Do not work around it.
3. When it returns, read its report and `git log` and `git diff` against the plan and the design. If it stopped, decide: a small fix you do yourself, or a change to the design or plan that the author must see (explain it and wait). Do not change an approved plan quietly.
4. Run `bash .claude/hooks/verify.sh`. Every check must pass. Fix failures (or send the agent back with a narrow task).
5. Do the Acceptance items of plan.md yourself (start the backend with `bash .claude/hooks/run-safe.sh start`, use curl or scripts, stop it after). Tick each item.
6. Fill in the Result section of plan.md: what was done, test counts, commits, and anything that differed from the plan. Then run `node .claude/hooks/task.cjs done`.
7. Report to the author: delivered (feature) or resolved (bug), the commits, the verify summary, open points. Nothing is pushed.

## APPROVED: outline → write the draft and get the review

Read `.claude/rules/thesis-report.md` first.

1. Write `.docs/Thesis-Report/drafts/<NN-name>.md` new from the outline (it replaces the old draft; git keeps that one). One section at a time: check every number and name of a section against its source before you start the next. Stay inside the outline. If a section needs a claim that is not in it, stop and ask.
2. End the draft with `## Fact table`: value or macro, where it is used, source.
3. Start one fresh agent for the review: `subagent_type: "general-purpose"`, never `"fork"` (a fork has seen the writing). It changes no file. Give it the paths of the draft, outline.md, `thesis-plan.md`, the rule file and the sources, and nothing about how the text was made. It reads as the thesis committee would and returns findings ranked BLOCKER, MAJOR or MINOR, each with the section, the sentence and the evidence. It must:
   - open the source of every row of the fact table and compare (wrong number: BLOCKER);
   - look for claims larger than their evidence, and for limits or negative results that are missing or hidden (BLOCKER);
   - look for copied wording and missing citations, against the pre-thesis and the paper extracts too (BLOCKER);
   - list what is unclear, repeated, or in conflict with another chapter, and what a committee would ask.
4. Write every finding as a box in section 3 of outline.md. For a BLOCKER, compute or look up the fact again from the raw source before you change the text. Fix and tick what is a plain error. A finding that changes the meaning (a claim, the structure, what is reported) stays unticked with your recommendation: the author decides.
5. Set the line to `Text status: draft · <today>`, and commit the outline and the draft.
6. Stop. Report the pages, the findings by level, the ones the author must decide (each with your recommendation), and: "Read the draft, decide the open findings, then type /approve. I will then move the text to LaTeX."

When the author decides a finding, change the text, write the decision next to the box and tick it. If the decision changes much of the text, run the review again.

## APPROVED: text → move it to LaTeX

1. Move the text to `chapters/<name>.tex`: the same sentences, with macros, `\input` tables, figures and `\refcite`. If a sentence must change, show the author. Put this first line in the draft: `> Moved to LaTeX on <today>. The .tex is the source now.`
2. Run `npm run thesis:check`. No FAIL. Rewrite every overlap it lists, except a quotation, a formula, a name or a title. Look at the pages of the PDF: each figure and table is readable at real A4 size.
3. Check what else the change touches: other chapters that repeat or point to it, `docs/System_Architecture.md`, the Guidance Manual (both languages). Fix the docs. List the changes other chapters need in Result; do not make them here.
4. Fill in section 4 (Result), run `node .claude/hooks/task.cjs done`, and commit.
5. Report the pages before and after, the thesis:check summary and the open points. Then ask the author three questions the committee could ask about this chapter, to answer without help. Nothing is pushed.

## APPROVED: report → refactor the whole report

The author typed `/approve report`: one approval for a refactor of every chapter, with no stop between the steps. It opens a report run (`.claude/state/report-run`, at most 3 days). Chapters, drafts and `scripts/thesis-check/allow-numbers.tsv` can be edited; other code still needs its own approval.

1. Use the newest folder `.docs/works/*-report-refactor/`: `report-map.md` (what each section says, its evidence, figures, labels and word limit), `facts/chN.md` (the fact table of a chapter), `reviews/chN.md`, `decisions.md`, `progress.md`. Update progress.md after every step, so the run can go on after a stop.
2. One agent writes one chapter, straight into `chapters/<name>.tex`, new from the sources. It edits only its chapter and its facts file. It does not build, and it does not use git.
3. One fresh agent reviews each chapter and changes no file (the review rules are under "APPROVED: outline", step 3). Check every BLOCKER in the raw source yourself. The agent that wrote the chapter makes the fixes. At most two rounds.
4. Only the main session builds, runs `npm run thesis:check` and commits, one commit for each chapter, on `test-app`. Never push.
5. A question only the author can answer: take the more careful wording and write it in decisions.md. Never change a result, a research question, a hypothesis or a claim of `thesis-plan.md`.
6. At the end run `node .claude/hooks/task.cjs report-done`. The report is "refactored, waits for the author's review". No status line says "approved".
