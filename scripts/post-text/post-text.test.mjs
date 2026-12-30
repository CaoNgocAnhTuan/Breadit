// TC7 (task p10-compose-format): the stored format of a post, apps/frontend/src/lib/postText.ts.
// Run: node --test 'scripts/post-text/*.test.mjs' (Node 22 loads the .ts file directly).
import assert from 'node:assert/strict';
import test from 'node:test';
import { POST_MAX, formatPost, parsePost, plainText } from '../../apps/frontend/src/lib/postText.ts';

const run = (text, marks = '') => ({ text, bold: marks.includes('b'), italic: marks.includes('i') });
const block = (type, ...runs) => ({ type, runs });
// A block as short text: type, then each run with its marks.
const short = (blocks) =>
  blocks.map((b) => [b.type, ...b.runs.map((r) => `${r.bold ? 'b' : ''}${r.italic ? 'i' : ''}:${r.text}`)]);
const parsed = (text) => short(parsePost(text));
const again = (text) => formatPost(parsePost(text));

test('the limit is the size of the column', () => {
  assert.equal(POST_MAX, 255);
});

test('each block', () => {
  assert.deepEqual(parsed('# Exam week\n> Read more\n- milk\nplain'), [
    ['heading', ':Exam week'],
    ['quote', ':Read more'],
    ['item', ':milk'],
    ['text', ':plain'],
  ]);
  const text = '# Exam week\n> Read more\n> And more\n\n- milk\n- eggs\nplain';
  assert.equal(again(text), text);
});

test('bold and italic, on and off inside a line', () => {
  assert.deepEqual(parsed('**now** and *here*'), [['text', 'b:now', ':and', 'i:here'].map((v, i) => (i === 2 ? ': and ' : v))]);
  assert.deepEqual(parsed('***both*** x'), [['text', 'bi:both', ': x']]);
  assert.deepEqual(parsed('**a *b* c**'), [['text', 'b:a ', 'bi:b', 'b: c']]);
  assert.equal(formatPost([block('text', run('now', 'b'), run(' and '), run('here', 'i'))]), '**now** and *here*');
  // Bold off and italic on is one group of three stars, bold on again is two.
  assert.equal(formatPost([block('quote', run('ab', 'b'), run('cd', 'i'), run('ef', 'bi'))]), '> **ab***cd**ef***');
});

test('a mark touches a word: a space has only the marks of both its neighbours', () => {
  assert.equal(formatPost([block('text', run('one ', 'b'), run('two'))]), '**one** two');
  assert.equal(formatPost([block('text', run('one'), run(' two ', 'i'), run('three'))]), 'one *two* three');
  assert.equal(formatPost([block('text', run('a ', 'b'), run('b', 'b'))]), '**a b**');
  assert.equal(formatPost([block('text', run('   ', 'b'), run('x'))]), '   x');
});

test('a star or a backslash that was typed stays text', () => {
  for (const typed of ['2 * 3 * 4', 'a*b*c', '**not bold**', 'C:\\new\\*', '\\', '*', '***', 'f(*args, **kw)']) {
    const stored = formatPost([block('text', run(typed))]);
    assert.deepEqual(parsed(stored), [['text', `:${typed}`]], `${typed} stored as ${stored}`);
  }
  assert.equal(formatPost([block('text', run('2 * 3'))]), '2 \\* 3');
});

test('a sign of a block that was typed at the start of a line stays text', () => {
  for (const typed of ['# no heading', '> no quote', '- no list', '#', '>', '-']) {
    const stored = formatPost([block('text', run(typed))]);
    assert.equal(stored, `\\${typed}`);
    assert.deepEqual(parsed(stored), [['text', `:${typed}`]]);
  }
  // Without a space after it, it starts no block.
  for (const typed of ['#tag first', '#1', '>:)', '-5 degrees']) {
    assert.equal(formatPost([block('text', run(typed))]), typed);
    assert.deepEqual(parsed(typed), [['text', `:${typed}`]]);
  }
  // Inside a block it is text as well.
  assert.deepEqual(parsed(formatPost([block('quote', run('- x'))])), [['quote', ':- x']]);
});

test('an unpaired star is text', () => {
  assert.deepEqual(parsed('a *b'), [['text', ':a *b']]);
  // Only that one: the marks with a partner stay.
  assert.deepEqual(parsed('**a** *b* and *c'), [['text', 'b:a', ': ', 'i:b', ': and *c']]);
  assert.deepEqual(parsed('***x** y'), [['text', 'b:*x', ': y']]);
  assert.deepEqual(parsed('2 * 3'), [['text', ':2 * 3']]);
  assert.deepEqual(parsed('**** x'), [['text', ':**** x']]);
});

test('the underscore of names and hashtags has no meaning', () => {
  const text = '@user_name #tag_one __init__';
  assert.deepEqual(parsed(text), [['text', `:${text}`]]);
  assert.equal(again(text), text);
});

test('empty lines: several count as one, and none at the ends', () => {
  assert.deepEqual(parsed('\n\na\n\n\n\nb\n\n'), [['text', ':a'], ['text'], ['text', ':b']]);
  assert.equal(again('\n\na\n\n\n\nb\n\n'), 'a\n\nb');
  assert.equal(again('a\n   \n   \nb  '), 'a\n\nb');
  assert.equal(again('a\r\nb'), 'a\nb');
  assert.deepEqual(parsePost(''), []);
  assert.deepEqual(parsePost(' \n \n'), []);
});

test('an empty quote or list item at an end is left out, and one inside is kept', () => {
  assert.equal(formatPost([block('item', run('a')), block('item')]), '- a');
  assert.equal(formatPost([block('quote'), block('text', run('a')), block('heading', run('  '))]), 'a');
  const inside = '> a\n> \n> b';
  assert.deepEqual(parsed(inside), [['quote', ':a'], ['quote'], ['quote', ':b']]);
  assert.equal(again(inside), inside);
  // An empty line stays after an empty item.
  assert.equal(again('a\n- \n\nx'), 'a\n- \n\nx');
  assert.equal(again('- \n\nx'), 'x');
});

test('a line break inside a run starts a new line of the same kind', () => {
  assert.equal(formatPost([block('quote', run('a\nb', 'b'))]), '> **a**\n> **b**');
});

test('a text from before the formats is one plain line', () => {
  for (const old of [
    'Just a post.',
    'Hello @user_name, read #exam_week!',
    'https://example.com/a?b=c&d=e#top',
    '<b>not bold</b> <script>alert(1)</script>',
    'C:\\new',
    '100% - done > before',
    '  two  spaces  inside',
    'Tiếng Việt 😀',
    'x'.repeat(255),
  ]) {
    assert.deepEqual(parsed(old), [['text', `:${old}`]]);
    // Stored again as it was, unless it has a backslash: that one gets its "\" then, and reads the same.
    if (!old.includes('\\')) assert.equal(again(old), old);
    assert.deepEqual(parsed(again(old)), parsed(old));
  }
});

test('plainText has the words without the marks', () => {
  assert.equal(plainText('# Big\n> **a** quote\n- one\n- *two*\n\nend'), 'Big a quote one two end');
  assert.equal(plainText('2 \\* 3 and \\# x'), '2 * 3 and # x');
  assert.equal(plainText('2 * 3 * 4 and C:\\new'), '2 * 3 * 4 and C:\\new');
  assert.equal(plainText('a *b'), 'a *b');
  assert.equal(plainText('#tag first'), '#tag first');
  assert.equal(plainText(''), '');
});

// ---------- random texts ----------

// mulberry32: small, and the same numbers on every machine.
function generator(seed) {
  return (n) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) % n) | 0;
  };
}

const PIECES = ['a', 'b c', ' ', '  ', '*', '**', '\\', '\\*', '\\\\', '***', '#', '# ', '> ', '- ', '-', '>', '#tag', '@us_er', 'ế', '😀', '1 * 2', '_', '\u00a0', '\t'];
const TYPES = ['text', 'text', 'heading', 'quote', 'item'];

// What a text must be after it is stored and read: no empty block at an end, and one empty line at the most.
function expected(blocks) {
  const lines = blocks.map((b) => {
    const text = b.runs.map((r) => r.text).join('');
    return { type: b.type, text: text.trim() ? text : '', runs: b.runs };
  });
  while (lines.length && !lines[0].text) lines.shift();
  while (lines.length && !lines.at(-1).text) lines.pop();
  const out = lines.filter((l, i) => !(l.type === 'text' && !l.text && lines[i - 1]?.type === 'text' && !lines[i - 1].text));
  if (out.length) out[out.length - 1] = { ...out.at(-1), text: out.at(-1).text.trimEnd() };
  return out;
}
// Each sign that is not a space, with its marks.
const signs = (runs) =>
  runs.flatMap((r) => [...r.text].filter((c) => c.trim()).map((c) => `${c}${r.bold ? 'b' : ''}${r.italic ? 'i' : ''}`));

test('20,000 random texts: written, read and written again with 0 differences', () => {
  const rnd = generator(20261230);
  const seen = { types: new Set(), blocks: new Set(), runs: new Set(), marks: new Set() };
  for (let k = 0; k < 20000; k++) {
    const blocks = Array.from({ length: 1 + rnd(5) }, () => ({
      type: TYPES[rnd(TYPES.length)],
      runs: Array.from({ length: rnd(5) }, () => ({
        text: Array.from({ length: 1 + rnd(2) }, () => PIECES[rnd(PIECES.length)]).join(''),
        bold: rnd(3) === 0,
        italic: rnd(3) === 0,
      })),
    }));
    seen.blocks.add(blocks.length);
    for (const b of blocks) {
      seen.types.add(b.type);
      seen.runs.add(b.runs.length);
      for (const r of b.runs) seen.marks.add(`${r.bold}${r.italic}`);
    }

    const stored = formatPost(blocks);
    const read = parsePost(stored);
    const want = expected(blocks);
    const info = JSON.stringify({ blocks, stored });
    assert.deepEqual(read.map((b) => [b.type, b.runs.map((r) => r.text).join('')]), want.map((b) => [b.type, b.text]), info);
    assert.deepEqual(read.map((b) => signs(b.runs)), want.map((b) => signs(b.runs)), info);
    assert.equal(formatPost(read), stored, info);
  }
  // The generator must not collapse to one kind of case.
  assert.deepEqual([seen.types.size, seen.blocks.size, seen.runs.size, seen.marks.size], [4, 5, 5, 4]);
});

test('20,000 random stored texts: after one pass the text does not change any more', () => {
  const rnd = generator(7);
  const signs = ['a', 'b', ' ', ' ', '*', '*', '\\', '#', '>', '-', '\n', '\r\n', '@', '_'];
  for (let k = 0; k < 20000; k++) {
    const text = Array.from({ length: rnd(24) }, () => signs[rnd(signs.length)]).join('');
    const once = again(text);
    assert.equal(again(once), once, JSON.stringify({ text, once }));
  }
});
