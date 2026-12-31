// TC17 of task p11-round2-dataset-v2 (DW12): the repro steps hold every round-2 dataset and run in a working order, and a
// missing or changed Bluesky raw file is named before anything is deleted. Run: node --test 'scripts/repro/*.test.mjs'
// (nvm use first). It deletes nothing and needs no Docker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blueskyProblems, checks, classDFolders, main, steps } from './thesis-repro.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const all = () => steps({ alpha: 1024, beta: 1024 });
const names = () => all().map((s) => s.name);
const at = (name) => {
  const i = names().indexOf(name);
  assert.ok(i >= 0, `no step ${name}`);
  return i;
};
const sha = (text) => createHash('sha256').update(text).digest('hex');
const ROUND2 = readdirSync(join(ROOT, 'eval', 'config', 'runs'))
  .filter((n) => /^p11-.*\.json$/.test(n))
  .map((n) => n.slice(0, -'.json'.length))
  .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

test('every round-2 run config is run exactly once, and the datasets are made before any of them', () => {
  assert.equal(ROUND2.length, 32, '9 base, 8 weight, 11 test and 4 BL6 configs');
  for (const id of ROUND2) assert.equal(names().filter((n) => n === `harness-${id}`).length, 1, id);
  for (const data of ['gen2', 'adapt-bluesky']) {
    assert.ok(at('clean') < at(data), `${data} runs after clean`);
    assert.ok(at(data) < at('check'), `${data} runs before check`);
  }
  const step = (name) => all()[at(name)].cmd.join(' ');
  assert.match(step('gen2'), /run gen2 -w @breadit\/eval$/);
  assert.match(step('adapt-bluesky'), /run adapt:bluesky -w @breadit\/eval$/);
  assert.match(step('audit-digg2009'), /run audit -w @breadit\/eval -- digg2009 --split test$/);
  assert.match(step('audit-syn-W2M-M'), /run audit -w @breadit\/eval -- syn-W2M-M --split test$/);
  assert.match(step('harness-p11-test-S1'), /run harness -w @breadit\/eval -- p11-test-S1$/);
});

test('the round-2 order works: base, the weight configs, weights, the test configs, the gate, the tests, the report', () => {
  const of = (stage) => ROUND2.filter((id) => id.startsWith(`p11-${stage}-`)).map((id) => at(`harness-${id}`));
  assert.ok(at('check') < at('round2-base-check'));
  assert.ok(at('round2-base-check') < Math.min(...of('base')));
  assert.ok(Math.max(...of('base')) < at('round2-weights-check'));
  assert.ok(at('round2-weights-check') < Math.min(...of('weights')));
  assert.ok(Math.max(...of('weights')) < at('round2-test-check'));
  assert.ok(at('round2-test-check') < at('harness-p11-test-N0'));
  assert.equal(at('round2-gate'), at('harness-p11-test-N0') + 1, 'the gate is checked right after the null world');
  for (const id of ROUND2.filter((x) => x.startsWith('p11-test-') && x !== 'p11-test-N0')) assert.ok(at('round2-gate') < at(`harness-${id}`), id);
  assert.ok(Math.max(...of('test')) < at('report2'));
  // BL6 (Amendment 3): its two tuning runs, then its two test runs, all after the gate.
  assert.ok(at('round2-gate') < at('harness-p11-bl6-test-bluesky'));
  assert.ok(Math.max(at('harness-p11-bl6-tune-bluesky'), at('harness-p11-bl6-tune-worlds')) < Math.min(at('harness-p11-bl6-test-bluesky'), at('harness-p11-bl6-test-worlds')));
  // The splits of the Social Boost (Amendment 4) are checked against the tuning of the weight runs.
  assert.ok(Math.max(...of('weights')) < at('boost-split') && at('boost-split') < at('compare'));
  assert.ok(at('audit-digg2009') < at('report2'));
  assert.equal(names().at(-1), 'compare');
  assert.ok(at('report2') < at('compare'));
  // The command never writes a config: it only compares.
  for (const n of ['round2-base-check', 'round2-weights-check', 'round2-test-check']) assert.match(all()[at(n)].cmd.join(' '), /--check$/);
  assert.ok(all().every((s) => s.cmd === undefined || !s.cmd.includes('--approve')));
});

test('a missing or changed Bluesky raw file is named', () => {
  const dir = mkdtempSync(join(tmpdir(), 'repro-bsky-'));
  writeFileSync(join(dir, '2022-11-17.jsonl'), 'a\n');
  writeFileSync(join(dir, '2022-11-18.jsonl'), 'changed\n');
  const files = [
    { name: '2022-11-17.jsonl', sha256: sha('a\n') },
    { name: '2022-11-18.jsonl', sha256: sha('b\n') },
    { name: '2022-11-19.jsonl', sha256: sha('c\n') },
  ];
  const problems = blueskyProblems(dir, files);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /2022-11-18\.jsonl has SHA-256/);
  assert.match(problems[1], /2022-11-19\.jsonl is missing/);
  assert.deepEqual(blueskyProblems(dir, files.slice(0, 1)), []);
  // Many bad files: the first ones are named, the rest are counted.
  const many = Array.from({ length: 9 }, (_, i) => ({ name: `d${i}.jsonl`, sha256: sha('x') }));
  const listed = blueskyProblems(dir, many);
  assert.equal(listed.length, 6);
  assert.match(listed[0], /d0\.jsonl is missing/);
  assert.match(listed[5], /4 more/);

  // The real checks name it too, from the file list of eval/config/bluesky2023.json.
  const found = checks({ blueskyDir: join(dir, 'empty') }).problems.join('\n');
  assert.match(found, /datasets\/raw\/bluesky2023\/2022-11-17\.jsonl is missing/);
  rmSync(dir, { recursive: true, force: true });
});

test('with a problem in the checks no step runs, so nothing is deleted', () => {
  const ran = [];
  const before = process.exitCode;
  main({
    checks: () => ({ problems: ['datasets/raw/bluesky2023/2022-11-17.jsonl is missing'], warnings: [] }),
    runStep: (step) => {
      ran.push(step.name);
      return { ok: true, code: 0, secs: '0.0' };
    },
    log: () => {},
  });
  assert.deepEqual(ran, []);
  assert.equal(process.exitCode, 1);
  process.exitCode = before ?? 0;
});

test('the clean step takes folder names with capitals, and refuses a path', () => {
  const merged = { results: { 'p11-test-S1': { class: 'D' }, 'p11-weights-B0': { class: 'D' }, 'p7-e7': { class: 'R' }, 'p7-main': { class: 'D' } } };
  assert.deepEqual(classDFolders(merged), ['p11-test-S1', 'p11-weights-B0', 'p7-main']);
  for (const bad of ['../x', 'a/b', '.', '..', '']) assert.throws(() => classDFolders({ results: { [bad]: { class: 'D' } } }), /bad name/);
});
