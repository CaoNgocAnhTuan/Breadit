#!/usr/bin/env node
'use strict';
/**
 * UserPromptSubmit hook: records the author's approval.
 *
 * When the author types `/approve`, this hook sets the next status line of the active task to
 * "approved · <date>": Spec status (Spec + Impact in design.md), then Design status (the Design
 * section of design.md), then Status of plan.md. For a chapter of the report it is Outline status, then
 * Text status (both in outline.md); the text is refused while a review finding is open. Claude Code passes a typed command to this hook as
 * the author typed it, so Claude cannot trigger it: the Skill tool cannot run /approve
 * (disable-model-invocation), and the Edit and Bash hooks refuse any "approved" that Claude writes.
 * It then tells Claude what was approved, and commands/approve.md says what to do next.
 */
const fs = require('fs');
const h = require('./lib.cjs');

const input = h.readInput();
if (h.HARNESS_OFF) h.done();
// The VS Code extension puts the open file or the selection (<ide_...>...</ide_...>) before the typed text.
const typed = String(input.prompt || '').replace(/<(ide_\w+)>[\s\S]*?<\/\1>/g, '').trimStart();
const firstLine = typed.split('\n')[0];
const m = /^\s*\/approve(?:\s+(\S+))?\s*$/i.exec(firstLine);
if (!m) h.done();

const result = approve((m[1] || '').toLowerCase());
h.done({
  systemMessage: result.user,
  hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: result.context },
});

/** The stage /approve would approve now, or { problem } if there is none. */
function nextStage(task) {
  const s = task.status;
  if (task.type === 'chapter') {
    if (s.outline === 'draft') return { stage: 'outline' };
    if (s.text === 'pending') return { problem: 'the draft of this chapter is not ready yet. Ask Claude to write it from the approved outline.' };
    if (s.text !== 'draft') return { problem: `nothing left to approve (${h.statusLine(task)}).` };
    const open = h.openBoxes(task.outlineText);
    if (open.length) return { problem: `${open.length} review finding(s) are still open in outline.md: ${open.map((f) => f.slice(0, 80)).join('; ')}. Decide them first.` };
    return { stage: 'text' };
  }
  if (s.spec === 'draft') return { stage: 'spec' };
  if (s.design === 'pending') return { problem: 'the Design section is not written yet. Ask Claude to write it from the approved spec.' };
  if (s.design === 'draft') return { stage: 'design' };
  if (s.plan === 'none') return { problem: 'plan.md is not written yet. Ask Claude to write it from the approved design.' };
  if (s.plan === 'draft') return { stage: 'plan' };
  return { problem: `nothing left to approve (${h.statusLine(task)}).` };
}

/** /approve report: opens a report run. It does not look at the active task and approves no status line. */
function openReportRun() {
  const date = h.today();
  h.writeState(h.REPORT_RUN, `approved · ${date}`);
  return {
    user: `[harness] Report run open (${date}, at most ${h.REPORT_RUN_DAYS} days): Claude may edit the chapters, the drafts and the allow list with no question. Close it with \`node .claude/hooks/task.cjs report-done\`.`,
    context:
      `APPROVED: report. The author typed /approve report on ${date}: one approval for the refactor of the whole report. ` +
      'Chapters, drafts and scripts/thesis-check/allow-numbers.tsv can be edited now. Other code still needs its own approval, ' +
      'and no status line becomes "approved". See "APPROVED: report" in .claude/commands/approve.md.',
  };
}

function approve(arg) {
  if (arg === 'report') return openReportRun();
  const task = h.activeTask();
  if (!task) return fail('no active task. Choose one with `node .claude/hooks/task.cjs use <folder>`, then type /approve again.');
  const stages = task.type === 'chapter' ? h.CHAPTER_STAGES : h.STAGES;
  if (arg && !stages.includes(arg)) return fail(`unknown step "${arg}". Use /approve, or one of: ${stages.map((s) => `/approve ${s}`).join(', ')}.`);

  const next = nextStage(task);
  if (next.problem) return fail(next.problem);
  if (arg && arg !== next.stage) return fail(`the next step to approve is ${next.stage}, not ${arg}.`);

  const stage = next.stage;
  const kind = h.STATUS_FILE[stage]; // design, plan or outline
  const file = task[`${kind}File`];
  const text = task[`${kind}Text`];
  const date = h.today();
  const updated = h.setStatus(stage, text, 'approved', date);
  if (!updated) return fail(`${file} has no status line for ${stage}.`);
  fs.writeFileSync(file, updated);

  const what = {
    spec: 'Spec and Impact (design.md)',
    design: 'the Design section (design.md)',
    plan: 'plan.md',
    outline: 'the outline (outline.md)',
    text: 'the text of the chapter',
  }[stage];
  const nextStepText = {
    outline: 'Claude writes the draft with its fact table and gets the independent review',
    text: 'Claude moves the text to LaTeX and runs the thesis check',
    spec: 'Claude writes the Design section',
    design: 'Claude writes plan.md',
    plan: 'Claude has Sonnet implement the plan, then verifies',
  }[stage];
  return {
    user: `[harness] Approved ${what} of ${task.folder} (${date}). Next: ${nextStepText}.`,
    context:
      `APPROVED: ${stage}. The author approved ${what} of ${h.WORKS}/${task.folder} by typing /approve. ` +
      `The hook set the status line to "approved · ${date}". Next: ${nextStepText}.`,
  };
}

function fail(message) {
  return {
    user: `[harness] /approve did nothing: ${message}`,
    context: `The /approve hook approved nothing: ${message}`,
  };
}
