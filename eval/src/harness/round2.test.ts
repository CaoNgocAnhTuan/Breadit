import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { round2Command } from "./round2.ts";
import { parseRunConfig } from "./config.ts";
import type { RunConfig } from "./config.ts";
import { TUNING_HEADER, gridFor } from "./tuning.ts";
import { SUMMARY_HEADER } from "./write.ts";
import { PAIRS_HEADER } from "./pairs.ts";
import { datasetIdsV2 } from "../generator/v2/generate.ts";
import { csvText } from "../results-csv.ts";
import { sha256Hex } from "../canonical/csv.ts";
import { tempDir } from "../checks/fixture.ts";

// TC15 (task p11-round2-dataset-v2, design "Approach" 2 and 8): round2 writes the configs, chooses the base and the
// weights by the rule, and checks every result file against its manifest. The result files here are made by hand.

const configDir = tempDir("round2-cfg-");
const resultsDir = tempDir("round2-res-");
cpSync(new URL("../../config/runs/p7-main.json", import.meta.url).pathname, join(configDir, "p7-main.json"));
const dirs = ["--config-dir", configDir, "--results-dir", resultsDir];

const UNITS = ["digg", "w2m", "bluesky", "N0", "B0", "S1", "S2", "C1", "C2"];
const WORLDS = ["N0", "B0", "S1", "S2", "C1", "C2"];
const WEIGHT_UNITS = UNITS.filter((u) => u !== "N0");

function datasetsOf(unit: string): string[] {
  if (unit === "digg") return ["digg2009"];
  if (unit === "w2m") return ["syn-W2M-M"];
  if (unit === "bluesky") return ["bluesky2023"];
  return datasetIdsV2().filter((id) => id.startsWith(`syn2-${unit}-`));
}

function text(runId: string): string {
  return readFileSync(join(configDir, `${runId}.json`), "utf8");
}
function config(runId: string): RunConfig {
  return parseRunConfig(text(runId));
}
/** A test config that has no approval yet does not parse, so it is read as plain JSON. */
function raw(runId: string): RunConfig {
  return JSON.parse(text(runId)) as RunConfig;
}

type Value = (dataset: string, method: string, value: string) => number;

/** The result folder of a tuning run: tuning.csv and summary.csv for its config, with a manifest. */
function fakeTuning(runId: string, value: Value, bl2: (dataset: string) => number = () => 0.01): void {
  const cfg = config(runId);
  const tuning: string[][] = [];
  const summary: string[][] = [];
  for (const d of cfg.datasets) {
    for (const m of cfg.methods) {
      const given = cfg.params[m] ?? {};
      const names = Object.keys(given).length === 0 ? [] : Object.keys(given).filter((p) => given[p] === "grid");
      const ordered = ["alpha", "beta", "divisor", "gravity", "gamma", "ws", "wc", "wt", "we"].filter((p) => names.includes(p));
      if (m === "TD") ordered.sort((a, b) => (a === "gamma" ? -1 : b === "gamma" ? 1 : 0));
      if (ordered.length === 0) continue;
      let tuples: number[][] = [[]];
      for (const p of ordered) tuples = tuples.flatMap((t) => gridFor(m, p).map((v) => [...t, v]));
      if (ordered.includes("we")) tuples = tuples.filter((t) => t.reduce((a, b) => a + b, 0) === 10);
      for (const t of tuples) tuning.push([d, m, ordered.join("/"), t.join("/"), value(d, m, t.join("/")).toFixed(6), "0"]);
    }
    if (cfg.methods.includes("BL2")) summary.push([d, "validation", "BL2", "10", "all", "100", "0.500000", bl2(d).toFixed(6)]);
  }
  writeRun(runId, { "tuning.csv": csvText(TUNING_HEADER, tuning), "summary.csv": csvText(SUMMARY_HEADER, summary) });
}

function writeRun(runId: string, files: Record<string, string>): void {
  const dir = join(resultsDir, runId);
  mkdirSync(dir, { recursive: true });
  const listed: Record<string, { rows: number; sha256: string }> = {};
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content, "utf8");
    listed[name] = { rows: content.split("\n").length - 2, sha256: sha256Hex(content) };
  }
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ runId, files: listed, source: { configSha256: sha256Hex(text(runId)) } }), "utf8");
}

test("round2 base --configs writes one validation config for each dataset and world", () => {
  round2Command(["base", "--configs", ...dirs]);
  assert.deepEqual(readdirSync(configDir).filter((n) => n.startsWith("p11-")).sort((a, b) => (a < b ? -1 : 1)), UNITS.map((u) => `p11-base-${u}.json`).sort((a, b) => (a < b ? -1 : 1)));
  for (const u of UNITS) {
    const c = config(`p11-base-${u}`);
    assert.equal(c.split, "validation");
    assert.deepEqual(c.datasets, datasetsOf(u), u);
    // H is tuned here only where P7 has no value: on digg2009 and syn-W2M-M its weights come from p7-main.
    const tuned = u === "digg" || u === "w2m" ? ["BL2", "BL4", "BL5", "TD"] : ["BL2", "BL4", "BL5", "H", "TD"];
    assert.deepEqual(c.methods, tuned, u);
    assert.deepEqual(c.params.TD, { gamma: "grid", gravity: "grid" });
    assert.deepEqual(c.params.BL4, { divisor: "grid" });
  }
});

// Per dataset: the val NDCG@10 of each grid point. Every point not named here is 0.01.
const BASE_VALUES: Value = (d, m, v) => {
  const k = `${m} ${v}`;
  if (m === "H") return v === "1024/0" ? 0.3 : 0.01;
  if (d === "digg2009") return k === "BL4 45000" ? 0.2 : k === "BL5 1.5" || k === "TD 0.5/1" ? 0.3 : 0.01;
  if (d === "syn-W2M-M") return k === "TD 1/1.5" || k === "TD 0.5/1.5" ? 0.4 : 0.01;
  if (d === "bluesky2023") return 0.4;
  // Worlds: divisor 45000 is best on the first seed, divisor 90000 is best on average.
  if (k === "BL4 45000") return d.endsWith("-r1") ? 0.5 : 0.1;
  return k === "BL4 90000" ? 0.2 : 0.1;
};
const BL2_VALUES = (d: string): number => (d === "digg2009" || d === "syn-W2M-M" ? 0.1 : d === "bluesky2023" ? 0.5 : 0.15);

test("round2 base chooses by the mean over the datasets of a run, ties go to the smaller value and the earlier method", () => {
  for (const u of UNITS) fakeTuning(`p11-base-${u}`, BASE_VALUES, BL2_VALUES);
  const lines = round2Command(["base", ...dirs]).join("\n");
  assert.match(lines, /^digg .*base BL5 \(gravity 1\.5\)$/m); // BL5 and TD are equal: the earlier one
  assert.match(lines, /^w2m .*base TD \(gamma 0\.5, gravity 1\.5\)$/m); // two equal points: the smaller tuple
  assert.match(lines, /^bluesky .*base BL2$/m);
  for (const w of WORLDS) assert.match(lines, new RegExp(`^${w} .*base BL4 \\(divisor 90000\\)$`, "m"));
  // Every chosen point at the end of its grid gets a warning.
  assert.match(lines, /warning: w2m TD gamma 0\.5 is at the edge of its grid/);
  assert.match(lines, /warning: S1 H alpha 1024 is at the edge of its grid/);
  assert.doesNotMatch(lines, /warning: digg BL5/);
});

test("round2 weights writes the weight configs on the chosen bases, and none for N0", () => {
  round2Command(["weights", ...dirs]);
  for (const u of WEIGHT_UNITS) assert.ok(existsSync(join(configDir, `p11-weights-${u}.json`)), u);
  assert.ok(!existsSync(join(configDir, "p11-weights-N0.json")));
  const grid = { ws: "grid", we: "grid" };
  const digg = config("p11-weights-digg");
  assert.equal(digg.split, "validation");
  assert.deepEqual(digg.methods, ["BL5", "B+trust", "B+boost", "HV2"]);
  assert.deepEqual(digg.params.BL5, { gravity: 1.5 });
  assert.deepEqual(digg.base, { digg2009: { method: "BL5", params: { gravity: 1.5 } } });
  assert.deepEqual(digg.params["B+boost"], grid);
  assert.deepEqual(digg.params.HV2, { ws: "grid", wc: 0, we: "grid" });
  const bluesky = config("p11-weights-bluesky");
  assert.deepEqual(bluesky.methods, ["BL2", "B+trust", "B+boost", "HV2"]);
  assert.deepEqual(bluesky.params.HV2, { ws: "grid", wc: 0, we: "grid" });
  const w2m = config("p11-weights-w2m");
  assert.deepEqual(w2m.methods, ["TD", "B+trust", "B+boost", "B+comm", "HV2"]);
  assert.deepEqual(w2m.params.TD, { gamma: 0.5, gravity: 1.5 });
  const s1 = config("p11-weights-S1");
  assert.deepEqual(s1.methods, ["BL4", "B+trust", "B+boost", "B+comm", "B+topic", "HV2"]);
  assert.deepEqual(s1.params.HV2, { ws: "grid", wc: "grid", we: "grid" });
  assert.deepEqual(Object.keys(s1.base ?? {}), datasetsOf("S1"));
  assert.match(round2Command(["weights", "--check", ...dirs]).join("\n"), /equal/);
});

const WEIGHT_VALUES: Value = (d, m, v) => {
  const best = (winner: string): number => (v === winner ? 0.3 : 0.1);
  if (d === "digg2009") return m === "B+boost" ? 0.2 : m === "B+trust" ? best("3/7") : best("2/8");
  if (m === "B+boost") return v === "4/6" ? 0.3 : v === "9/1" && d.endsWith("-r1") ? 0.9 : 0.1;
  if (m === "B+trust") return best("2/8");
  if (m === "B+comm") return best("1/9");
  if (m === "B+topic") return best("10/0");
  return d === "bluesky2023" ? best("5/5") : best("3/2/5");
};

const FOLLOW_AGE_RUNS = [["p11-test-bluesky-f1h", 3600], ["p11-test-bluesky-f1d", 86400]] as const;

test("round2 test writes test configs with the chosen weights and no approval", () => {
  for (const u of WEIGHT_UNITS) fakeTuning(`p11-weights-${u}`, WEIGHT_VALUES);
  const lines = round2Command(["test", ...dirs]).join("\n");
  assert.match(lines, /not approved/);
  for (const u of UNITS) {
    assert.throws(() => config(`p11-test-${u}`), /testApprovedBy/, u);
    assert.equal(raw(`p11-test-${u}`).split, "test", u);
  }

  const digg = raw("p11-test-digg");
  assert.deepEqual(digg.methods, ["BL0", "BL2", "BL4", "BL5", "H", "TD", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "HV2"]);
  assert.deepEqual(digg.params.BL5, { gravity: 1.5 });
  assert.deepEqual(digg.params.BL4, { divisor: 45000 });
  assert.deepEqual(digg.params.TD, { gamma: 0.5, gravity: 1 });
  assert.deepEqual(digg.params.H, { alpha: 1024, beta: 0, m: "frozen" }); // from p7-main
  assert.deepEqual(digg.params["B+trust"], { ws: 3, we: 7 });
  // Every weight gave the same value on digg: the smaller weight, 0 (F13), and the ablations take it too.
  for (const m of ["B+boost", "B+boost-noauthor", "B+boost-noengager"]) assert.deepEqual(digg.params[m], { ws: 0, we: 10 }, m);
  assert.deepEqual(digg.params.HV2, { ws: 2, wc: 0, we: 8 });

  // The mean over the seeds chooses 4/6, although the first seed alone would choose 9/1.
  const s1 = raw("p11-test-S1");
  assert.deepEqual(s1.params["B+boost"], { ws: 4, we: 6 });
  assert.deepEqual(s1.params.HV2, { ws: 3, wc: 2, we: 5 });
  assert.deepEqual(s1.params["B+comm"], { wc: 1, we: 9 });
  assert.deepEqual(s1.params["B+topic"], { wt: 10, we: 0 });
  assert.deepEqual(s1.params.H, { alpha: 1024, beta: 0, m: "frozen" }); // tuned in p11-base
  assert.deepEqual(s1.methods, ["BL0", "BL2", "BL4", "BL5", "H", "TD", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "B+comm", "B+topic", "HV2"]);

  const has = (u: string, method: string, ref: string, family?: string): boolean =>
    (raw(`p11-test-${u}`).pairs ?? []).some((p) => p.method === method && p.ref === ref && p.family === family);
  assert.ok(has("S1", "B+boost", "base", "F3"));
  assert.ok(has("bluesky", "B+boost", "base", "F3"));
  for (const u of ["digg", "w2m", "B0", "S2", "C1", "C2"]) assert.ok(has(u, "B+boost", "base", undefined), u);
  for (const [method, ref] of [["B+trust", "base"], ["HV2", "base"], ["HV2", "B+boost"], ["B+boost-noauthor", "B+boost"], ["B+boost-noengager", "B+boost"], ["TD", "base"], ["H", "BL2"], ["H", "base"]] as const) {
    assert.ok(has("S1", method, ref), `${method} ${ref}`);
  }
  // Amendment 2: BL0 is a reference in every run but the gate, and never in a family.
  for (const u of WEIGHT_UNITS) {
    assert.ok(has(u, "BL0", "base") && has(u, "B+boost", "BL0"), u);
    assert.equal(raw(`p11-test-${u}`).params.BL0, undefined, u);
  }
  // The base is not compared with itself.
  assert.ok(!has("S1", "BL4", "base") && !has("bluesky", "BL2", "base"));

  // N0: the base and the weight of S1, and the gate.
  const n0 = raw("p11-test-N0");
  assert.deepEqual(n0.datasets, datasetsOf("N0"));
  assert.deepEqual(n0.methods, ["BL4", "B+boost"]);
  assert.deepEqual(n0.params, { BL4: { divisor: 90000 }, "B+boost": { ws: 4, we: 6 } });
  assert.deepEqual(n0.pairs, [{ method: "B+boost", ref: "base", family: "gate" }]);

  // The two follow-age checks of Amendment 1: the base, B+trust and B+boost with the weights of the main run, and BL0 as a
  // reference (Amendment 2), no family.
  const main = raw("p11-test-bluesky");
  assert.equal(main.minFollowAgeSec, undefined);
  for (const [id, age] of FOLLOW_AGE_RUNS) {
    const c = raw(id);
    assert.equal(c.minFollowAgeSec, age, id);
    assert.equal(c.split, "test", id);
    assert.throws(() => config(id), /testApprovedBy/, id);
    assert.deepEqual(c.datasets, ["bluesky2023"], id);
    assert.deepEqual(c.methods, ["BL0", "BL2", "B+trust", "B+boost"], id);
    assert.deepEqual(c.params, { "B+trust": main.params["B+trust"], "B+boost": main.params["B+boost"] }, id);
    assert.deepEqual(c.base, main.base, id);
    assert.deepEqual(c.pairs, [
      { method: "B+boost", ref: "base" }, { method: "B+trust", ref: "base" }, { method: "B+trust", ref: "B+boost" },
      { method: "BL0", ref: "base" }, { method: "B+boost", ref: "BL0" },
    ], id);
  }
});

test("--approve writes the approval, --check compares the files, and every config is valid", () => {
  round2Command(["test", "--approve", "author", ...dirs]);
  for (const u of UNITS) assert.equal(config(`p11-test-${u}`).testApprovedBy, "author", u);
  for (const [id] of FOLLOW_AGE_RUNS) assert.equal(config(id).testApprovedBy, "author", id);
  round2Command(["--approve", "author", ...dirs]); // the same, without the word "test"
  assert.match(round2Command(["test", "--check", ...dirs]).join("\n"), /equal/);
  const path = join(configDir, "p11-test-S1.json");
  const before = readFileSync(path, "utf8");
  writeFileSync(path, before.replace('"ws": 4', '"ws": 5').replace('"we": 6', '"we": 5'), "utf8");
  assert.throws(() => round2Command(["test", "--check", ...dirs]), /p11-test-S1/);
  writeFileSync(path, before, "utf8");
  assert.throws(() => round2Command(["base", "--approve", "author", ...dirs]), /--approve/);
});

test("a changed result file, or a result of another config, is refused", () => {
  const path = join(resultsDir, "p11-weights-C1", "tuning.csv");
  const before = readFileSync(path, "utf8");
  appendFileSync(path, "syn2-C1-r1,B+boost,ws/we,1/9,0.990000,0\n", "utf8");
  assert.throws(() => round2Command(["test", ...dirs]), /p11-weights-C1.*SHA-256/);
  writeFileSync(path, before, "utf8");
  const cfg = join(configDir, "p11-base-digg.json");
  const made = readFileSync(cfg, "utf8");
  writeFileSync(cfg, made + " ", "utf8");
  assert.throws(() => round2Command(["weights", ...dirs]), /p11-base-digg.*another config/);
  writeFileSync(cfg, made, "utf8");
});

test("round2 gate stops after a failed N0 gate", () => {
  const rows = (ciLow: string): string =>
    csvText(PAIRS_HEADER, [["syn2-N0", "gate", "B+boost", "BL4", "1", "ndcg@10", "history", "all", "100", "0.100000", "0.100000", "0.000000", ciLow, "0.100000", "0.000000", "", "", "exploratory"]]);
  writeRun("p11-test-N0", { "pairs.csv": rows("0.000100") });
  assert.throws(() => round2Command(["gate", ...dirs]), /N0 gate failed/);
  writeRun("p11-test-N0", { "pairs.csv": rows("-0.000100") });
  assert.match(round2Command(["gate", ...dirs]).join("\n"), /N0 gate syn2-N0: pass/);
});
