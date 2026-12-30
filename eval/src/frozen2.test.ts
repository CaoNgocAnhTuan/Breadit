import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadFrozen2 } from "./frozen.ts";
import { datasetIdsV2 } from "./generator/v2/generate.ts";
import { WORLDS_V2, configV2Sha256 } from "./generator/v2/config.ts";

// frozen-v2.json equals the rows of round 2 in super-plan section 7 (task p11-round2-dataset-v2, design "Data").

const superPlan = readFileSync(new URL("../../.docs/super-plan.md", import.meta.url), "utf8");

/** Value cell of one row of the table in super-plan section 7. */
function row(name: string): string {
  const start = superPlan.indexOf("## 7. Frozen values");
  assert.ok(start >= 0, "section 7 not found");
  const end = superPlan.indexOf("\n## 8.", start);
  for (const line of superPlan.slice(start, end).split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length >= 4 && cells[1] === name) return cells[2] as string;
  }
  throw new Error(`row "${name}" not found in super-plan section 7`);
}

function num(text: string): number {
  return Number(text.replace(/,/g, ""));
}

function list(text: string): number[] {
  return text.trim().split(/,\s+/).map(num);
}

test("the score unit of the new methods", () => {
  const m = /1\/([\d,]+)/.exec(row("Score unit of the new methods"));
  assert.ok(m);
  assert.equal(loadFrozen2().scoreUnit, num(m[1] as string));
});

test("the time-decay grid", () => {
  const cell = row("Time-decay grid");
  const m = /γ ([\d., ]+?)\s*·\s*g ([\d., ]+\d)/.exec(cell);
  assert.ok(m, `cannot read the grid from "${cell}"`);
  assert.deepEqual(loadFrozen2().timeDecayGrid, { gamma: list(m[1] as string), gravity: list(m[2] as string) });
});

test("the weight grid", () => {
  const cell = row("Weight grid");
  const m = /0 to 1 in steps of ([\d.]+), sum 1/.exec(cell);
  assert.ok(m, `cannot read the grid from "${cell}"`);
  const step = Number(m[1]);
  const n = Math.round(1 / step);
  const f = loadFrozen2();
  assert.equal(f.weightSum, n);
  assert.deepEqual(f.weightGrid, Array.from({ length: n + 1 }, (_, i) => i));
});

test("seeds and size of synthetic v2", () => {
  const cell = row("Seeds and size of synthetic v2");
  const m = /(\d+) to (\d+)\s*·\s*([\d,]+) users,\s*([\d,]+) posts/.exec(cell);
  assert.ok(m, `cannot read seeds and size from "${cell}"`);
  const [first, last] = [Number(m[1]), Number(m[2])];
  const f = loadFrozen2();
  assert.deepEqual(f.seeds, Array.from({ length: last - first + 1 }, (_, i) => first + i));
  assert.deepEqual(f.size, { users: num(m[3] as string), posts: num(m[4] as string) });
});

test("world parameters of v2: the file and its SHA-256", () => {
  const cell = row("World parameters of v2");
  assert.ok(cell.includes("`eval/config/synthetic-v2.json`"), cell);
  const m = /SHA-256 `([0-9a-f]{64})`/.exec(cell);
  assert.ok(m, `no SHA-256 in "${cell}"`);
  assert.equal(m[1], configV2Sha256());
});

// The cell lists each T after its dataset id in backticks: `bluesky2023` 1679446798, `syn2-*-r1` 123. A `*` stands for
// the six worlds. Every new dataset appears exactly once.
test("cut times T of the new datasets", () => {
  const cell = row("T of the new datasets");
  assert.ok(cell.includes("`q` = 0.8"), cell);
  const found = new Map<string, number>();
  for (const m of cell.matchAll(/`(bluesky2023|syn2-(?:\*|[A-Z]\d)-r\d)`\s+(\d+)/g)) {
    const id = m[1] as string;
    for (const one of id.includes("*") ? WORLDS_V2.map((w) => id.replace("*", w)) : [id]) {
      assert.ok(!found.has(one), `${one} appears twice`);
      found.set(one, Number(m[2]));
    }
  }
  const ids = [...datasetIdsV2(), "bluesky2023"];
  const cutTimes = loadFrozen2().cutTimes;
  const sorted = (a: readonly string[]): string[] => [...a].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
  assert.deepEqual(sorted(Object.keys(cutTimes)), sorted(ids), "frozen-v2.json cutTimes");
  assert.deepEqual(sorted([...found.keys()]), sorted(ids), "the cell of super-plan");
  for (const id of ids) assert.equal(cutTimes[id], found.get(id), id);
});
