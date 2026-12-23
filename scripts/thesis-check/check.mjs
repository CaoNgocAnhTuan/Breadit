#!/usr/bin/env node
// The final checks of the thesis (task p10-final-checks, design "Approach"). Run from the repo root with Node from
// .nvmrc (`nvm use`):
//
//   npm run thesis:check                 build the PDF with latexmk, then run the checks
//   npm run thesis:check -- --no-build   skip the build and read the last main.log and main.toc
//   npm run thesis:check -- --slides     check the slides too (numbers and citations)
//   npm run thesis:check -- --thesis=.docs/Thesis-Report-new   check another copy of the thesis folder
//
// Checks on the thesis: numbers (typed decimals and percentages, undefined result macros), citations (every key defined,
// every entry cited and "verified" in super-plan section 10), abstract (its macros are in Chapter 6), overlap (runs of
// 8 words shared with the pre-thesis text, the paper extracts and the full text of the cited papers in refs-manual/txt/),
// pages, limits (words of each chapter, number of references). With --slides: numbers and citations of the slides.
// One line per check, then the findings (`path:line: LEVEL [check] message`), then the PASS, WARN and FAIL counts.
// Exit code 1 when a check FAILs. The output has no clock and no absolute path, so one tree gives one output.
//
// It reads files only (docs/Pre-thesis/ too) and prints to stdout. It runs latexmk, whose build files are git-ignored,
// and texcount, which only reads. Save the output with shell redirection. The pure parts are in lib.mjs, with tests.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkAbstract,
  checkCitations,
  checkLimits,
  checkNumbers,
  checkOverlap,
  checkPages,
  cmp,
  formatReport,
  joinHyphens,
  macroUses,
  parseAllowList,
  parseMacros,
  parsePages,
  parseReferences,
  parseSection10,
  refKeys,
  statusOf,
  stripComments,
  stripTex,
} from './lib.mjs';

// The limits of checks 5 and 6 (author, 2026-12-23; super-plan section 11 item 2): the whole PDF, with the front matter,
// the references and the appendix, has 80-95 pages, and there are fewer than 30 references.
const TOTAL_PAGES_MAX = 95; // FAIL above this many pages in the whole PDF
const CHAPTER_PAGES_WARN = 73; // WARN above this many pages for Chapters 1-9 (the budget is 70)
const REFERENCES_MAX = 29;
// The most words of each chapter, as texcount counts them (the words of long tables too).
const WORD_LIMITS = {
  'abstract.tex': 250,
  'introduction.tex': 1900,
  'literature-review.tex': 2400,
  'methodology.tex': 2500,
  'system-analysis-and-design.tex': 3100,
  'implementation.tex': 3300,
  'experiments-and-results.tex': 2600,
  'discussion.tex': 2500,
  'test-cases-and-demonstration.tex': 1600,
  'conclusion.tex': 1100,
  'appendix.tex': 2600,
};
const OVERLAP_WORDS = 8; // the length of a shared run of words

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const THESIS_ARG = process.argv.find((a) => a.startsWith('--thesis='));
const THESIS = THESIS_ARG ? THESIS_ARG.slice('--thesis='.length) : '.docs/Thesis-Report';
const CHAPTERS = `${THESIS}/chapters`;
const SLIDES = 'docs/slides/Latex/progress-2026-11-30.tex';
const MACROS = '.docs/results/p7-report/results-macros.tex';
const SUPER_PLAN = '.docs/super-plan.md';
const ALLOW = 'scripts/thesis-check/allow-numbers.tsv';
const PRE_THESIS = 'docs/Pre-thesis';
const PRE_THESIS_TEX = `${PRE_THESIS}/Latex/chapters`;
const EXTRACTS = '.docs/works/2026-10-23-p1-literature/extracts';
const PAPERS = 'refs-manual/txt'; // the full text of cited papers, git-ignored: the check says how many it read
const REFERENCES = `${CHAPTERS}/references.tex`;
const ABSTRACT = `${CHAPTERS}/abstract.tex`;
const CHAPTER6 = `${CHAPTERS}/experiments-and-results.tex`;
const SLIDES_KEY = 'slides/progress-2026-11-30.tex'; // the name of the slides in the allow list

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/** The files of a folder with the given ending, sorted by name. */
function list(relDir, ending) {
  return readdirSync(join(ROOT, relDir))
    .filter((f) => f.endsWith(ending))
    .sort(cmp);
}

/** Every file under a folder (sorted), skipping the folders named in `skip`. */
function walk(relDir, skip) {
  const out = [];
  const entries = readdirSync(join(ROOT, relDir), { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name));
  for (const e of entries) {
    const rel = `${relDir}/${e.name}`;
    if (e.isDirectory()) {
      if (!skip.has(e.name)) out.push(...walk(rel, skip));
    } else {
      out.push(rel);
    }
  }
  return out;
}

function parseArgs(argv) {
  const opts = { build: true, slides: false };
  for (const a of argv) {
    if (a === '--no-build') opts.build = false;
    else if (a === '--slides') opts.slides = true;
    else if (a === THESIS_ARG) continue;
    else throw new Error(`unknown argument: ${a} (the options are --no-build, --slides and --thesis=<folder>)`);
  }
  return opts;
}

/** Runs latexmk in the thesis folder. Returns a FAIL finding when it does not exit with 0. */
function buildPdf() {
  const r = spawnSync('latexmk', ['-pdf', '-interaction=nonstopmode', 'main.tex'], {
    cwd: join(ROOT, THESIS),
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.error) return [{ check: 'pages', level: 'FAIL', path: `${THESIS}/main.tex`, line: 0, message: `latexmk did not run: ${r.error.message}` }];
  if (r.status !== 0) return [{ check: 'pages', level: 'FAIL', path: `${THESIS}/main.tex`, line: 0, message: `latexmk exited with ${r.status}; see ${THESIS}/main.log` }];
  return [];
}

/** The words of the text of a .tex file, counted by texcount, or null when it did not run. */
function countWords(rel) {
  const r = spawnSync('texcount', ['-1', '-sum=1,0,0,0,0,0,0', '-q', join(ROOT, rel)], { encoding: 'utf8' });
  const m = r.status === 0 ? /^\s*(\d+)/.exec(r.stdout) : null;
  return m ? Number(m[1]) : null;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  const defined = parseMacros(read(MACROS));
  const chapterFiles = list(CHAPTERS, '.tex');
  const chapters = chapterFiles.map((f) => {
    const raw = read(`${CHAPTERS}/${f}`);
    return { file: f, path: `${CHAPTERS}/${f}`, raw, commentFree: stripComments(raw), stripped: stripTex(raw) };
  });
  const slidesRaw = read(SLIDES);
  const slides = { file: SLIDES_KEY, path: SLIDES, commentFree: stripComments(slidesRaw), stripped: stripTex(slidesRaw) };

  const entries = parseAllowList(read(ALLOW));
  const isSlideEntry = (e) => e.file.startsWith('slides/');

  // check 1: numbers
  const numbersThesis = checkNumbers({
    files: chapters.map((c) => ({ file: c.file, path: c.path, lines: c.stripped })),
    entries: entries.filter((e) => !isSlideEntry(e)),
    defined,
    allowPath: ALLOW,
    name: 'numbers (thesis)',
  });
  const numbersSlides = checkNumbers({
    files: [{ file: slides.file, path: slides.path, lines: slides.stripped }],
    entries: entries.filter(isSlideEntry),
    defined,
    allowPath: ALLOW,
    name: 'numbers (slides)',
  });

  // check 2: citations
  const refs = parseReferences(read(REFERENCES));
  const section10 = parseSection10(read(SUPER_PLAN));
  const usesOf = (item) => refKeys(item.commentFree).map((k) => ({ ...k, path: item.path }));
  const citationsThesis = checkCitations({
    uses: chapters.flatMap(usesOf),
    refs,
    section10,
    refsPath: REFERENCES,
    name: 'citations (thesis)',
  });
  const citationsSlides = checkCitations({
    uses: usesOf(slides),
    refs,
    section10,
    refsPath: REFERENCES,
    scope: 'slides',
    name: 'citations (slides)',
  });

  // check 3: abstract against Chapter 6
  const abstractFile = chapters.find((c) => c.path === ABSTRACT);
  const chapter6 = chapters.find((c) => c.path === CHAPTER6);
  const abstract = checkAbstract(macroUses(abstractFile.stripped), new Set(macroUses(chapter6.stripped).map((u) => u.name)), ABSTRACT);

  // check 4: overlap with the pre-thesis text and the paper extracts (read only)
  const sources = [
    ...list(PRE_THESIS_TEX, '.tex').map((f) => ({ path: `${PRE_THESIS_TEX}/${f}`, group: 'pre-thesis', kind: 'tex', text: stripComments(read(`${PRE_THESIS_TEX}/${f}`)).join('\n') })),
    ...walk(PRE_THESIS, new Set(['Latex', 'output']))
      .filter((p) => p.endsWith('.md'))
      .map((p) => ({ path: p, group: 'pre-thesis', kind: 'md', text: read(p) })),
    ...list(EXTRACTS, '.md').map((f) => ({ path: `${EXTRACTS}/${f}`, group: 'extract', kind: 'md-quotes', text: read(`${EXTRACTS}/${f}`) })),
    ...(existsSync(join(ROOT, PAPERS)) ? list(PAPERS, '.txt') : []).map((f) => ({ path: `${PAPERS}/${f}`, group: 'paper', kind: 'md', text: joinHyphens(read(`${PAPERS}/${f}`)) })),
  ];
  const overlap = checkOverlap(
    chapters.filter((c) => c.path !== REFERENCES).map((c) => ({ path: c.path, text: c.commentFree.join('\n') })),
    sources,
    OVERLAP_WORDS,
  );

  // check 5: pages
  const buildFindings = opts.build ? buildPdf() : [];
  const log = existsSync(join(ROOT, THESIS, 'main.log')) ? read(`${THESIS}/main.log`) : '';
  const toc = existsSync(join(ROOT, THESIS, 'main.toc')) ? read(`${THESIS}/main.toc`) : '';
  const pagesBase = checkPages(parsePages(log, toc), { totalMax: TOTAL_PAGES_MAX, chaptersWarn: CHAPTER_PAGES_WARN }, `${THESIS}/main.pdf`);
  const pagesFindings = [...buildFindings, ...pagesBase.findings];
  const pages = {
    ...pagesBase,
    findings: pagesFindings,
    status: statusOf(pagesFindings),
    summary: `${pagesBase.summary} (${opts.build ? 'built now' : 'from the last build'})`,
  };

  // check 6: the words of each chapter and the number of references
  const limits = checkLimits({
    counts: chapters.filter((c) => c.file in WORD_LIMITS).map((c) => ({ file: c.file, path: c.path, count: countWords(c.path) })),
    limits: WORD_LIMITS,
    references: refs.length,
    referencesMax: REFERENCES_MAX,
    refsPath: REFERENCES,
  });

  const results = [numbersThesis, citationsThesis, abstract, overlap, pages, limits, ...(opts.slides ? [numbersSlides, citationsSlides] : [])];
  const header = `thesis:check (${opts.build ? 'builds the PDF' : '--no-build'}; overlap run of ${OVERLAP_WORDS} words)`;
  process.stdout.write(`${formatReport(results, { root: ROOT, header })}\n`);
  process.exitCode = results.some((r) => r.status === 'FAIL') ? 1 : 0;
}

try {
  main();
} catch (err) {
  process.stderr.write(`thesis:check: ${err.message}\n`);
  process.exitCode = 2;
}
