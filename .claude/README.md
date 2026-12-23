# Breadit harness

The Claude Code setup for the thesis. Four commands. Code: two files per task, three approvals by the author. A chapter of the report: one outline file and the draft, two approvals.

```
.claude/
  commands/   task, bugfix, chapter, approve
  hooks/      the hooks, task.cjs (task helper), verify.sh, run-safe.sh, test-hooks.cjs
  rules/      loaded only when Claude works on matching paths (see below)
  templates/  task.md and bug.md (the design.md of a task), plan.md, outline.md (a chapter)
  state/      local only: the active task and the run-safe pid and log
```

## Workflow for code

Each task is one folder `.docs/works/YYYY-MM-DD-<slug>/` with two files.

| Step | Who | What |
|---|---|---|
| `/task <item>` or `/bugfix <ID>` | Opus | Creates the folder, investigates, writes **Spec** and **Impact** in `design.md`, stops |
| `/approve` (1) | author, then Opus | Opus writes the **Design** section in the same `design.md`, stops |
| `/approve` (2) | author, then Opus | Opus writes `plan.md`, stops |
| `/approve` (3) | author, then Opus and Sonnet | Sonnet implements the plan (tests first, commits). Opus runs `verify.sh` and the Acceptance checks, fills Result, closes the task |

- `design.md` has at most 800 lines. It holds Spec, Impact and Design (approach, sequence diagrams, failure modes and how to resolve them, code files and their purpose).
- `plan.md` has at most 600 lines. It holds ordered Steps that point back to the design, Tests, Acceptance checks and Result. It does not list exact commands.
- Opus is the main model (`"model": "opus"` in `settings.json`). Sonnet is started by Opus only for the implement step.
- Code has no reviewer agent. The author's review is the gate.

## Workflow for a chapter of the report (decided 2026-12-23)

The one-page plan of the whole thesis is `.docs/Thesis-Report/thesis-plan.md`. Every chapter serves it.

| Step | Who | What |
|---|---|---|
| `/chapter <n>` | Opus | Collects the facts from their sources, writes the **outline** in `.docs/works/YYYY-MM-DD-<slug>/outline.md` (one message for each section, evidence, figures, length), stops |
| `/approve` (1) | author, then Opus and a reviewer | Opus writes the draft in `.docs/Thesis-Report/drafts/`, section by section, with a **fact table** at the end. A fresh agent that did not see the writing **reviews** it as the committee would. Opus fixes plain errors, the author decides every finding that changes the meaning |
| `/approve` (2) | author, then Opus | Opus moves the text to `chapters/*.tex`, runs `npm run thesis:check`, fills Result, closes the chapter |

- `/approve` refuses the text while a review finding is open in `outline.md` (at most 300 lines).
- The principles, the style, the rules on sources and plagiarism, diagrams and charts are in `rules/thesis-report.md`.
- **The whole report at once** (decided 2026-12-23): the author types `/approve report`. It opens a report run for at most 3 days: agents write the chapters, fresh agents review them, and Claude builds and commits, with no stop. The steps are in `commands/approve.md`. Claude cannot open a run, and no status line becomes "approved": the author reads the result at the end.
- **Other writing** (a README, a guide, a note): no task folder. Write it, check the facts, commit.

Task state lives in status lines: `Spec status:` and `Design status:` in `design.md`, `Status:` in `plan.md`, `Outline status:` and `Text status:` in `outline.md` (`draft`, `approved`, `done`). Only the author's `/approve` writes "approved". Folders in `.docs/works/` with no such line are old records and are ignored.

## Hooks (`hooks/`, wired in `settings.json`)

| Hook | When | What |
|---|---|---|
| `pre-edit.cjs` | before Edit or Write | Refuses `docs/Pre-thesis/`, `Latex/`, `.env`, committed migrations, `humans_v1.sql`, the results manifest. Refuses "approved" status lines written by Claude. Asks before code edits unless the active task's plan is approved. Asks before a chapter draft unless its outline is approved, and before `chapters/*.tex` unless the text is approved |
| `pre-bash.cjs` | before Bash | Refuses `db push`, `migrate reset`, `down -v`, reading `.env`, force push, commits off `test-app`. Asks for push, tags, branches, `main`, discarding work, `--no-verify`, the eval test split, and shell writes to code or chapters that are not approved |
| `on-prompt.cjs` | when the author sends a prompt | Writes the approval when the author types `/approve` |
| `post-edit.cjs` | after Edit or Write | Determinism check in `eval/` and ranking code (super-plan §2). Line limits of `design.md`, `plan.md` and `outline.md` |
| `session-start.cjs` | at start and after `/clear` | Branch, changes, Docker, active task and its next step |

`/approve` is for the author only because its command file has `disable-model-invocation: true`.

## Rules (`rules/`)

Each rule loads only when Claude works on files that match its `paths`.

| Rule | Paths | What it is for |
|---|---|---|
| `task-docs.md` | `.docs/works/**` | How to write `design.md` and `plan.md`: reuse existing code, the failure-mode checklist, tests first |
| `thesis-report.md` | `.docs/Thesis-Report/**` | The report: principles, style, numbers and the fact table, sources and plagiarism, diagrams, charts, AI use |
| `backend.md` | `apps/backend/**` | Fastify, guard order, DTOs, version-based cache, blocking, soft delete, migrations, tests |
| `determinism.md` | `eval/**`, `packages/ranking/**`, `apps/backend/src/ranking/**` | Super-plan §2: no wall clock, seeded randomness, integer scores, total sort order |
| `evaluation.md` | `eval/**`, `packages/ranking/**` | Super-plan §5: split, as-of features, pool, metrics, statistics, tuning |

## Scripts

- `node .claude/hooks/test-hooks.cjs`: tests for the hooks (a throwaway git repo in the temp folder; the real repo is not touched).
- `node .claude/hooks/task.cjs status | use <folder> | done | report-done`: task helper; `report-done` closes a report run (`new` is run by `/task`, `/bugfix` and `/chapter`).
- `bash .claude/hooks/verify.sh [--quick]`: shared build, frontend typecheck and lint, backend build, unit tests, integration tests (when db and redis run).
- `bash .claude/hooks/run-safe.sh start|stop|status`: backend on :4000 with email and Cloudinary off, for curl checks.

Turn every hook off: start Claude Code with `BREADIT_HARNESS=off claude`.

## Limits

Hooks see tool calls only. A shell command written to get around `pre-bash.cjs` can get around it, so the author's review still matters. The hooks fail open: if one crashes, the action goes ahead (the tests catch this before it happens).
