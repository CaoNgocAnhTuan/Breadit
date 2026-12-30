import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { combine, percentiles } from "@breadit/ranking";
import { loadFrozen2 } from "../frozen.ts";
import { METHOD_ORDER, V1_METHOD_ORDER } from "../metrics.ts";
import { rankCommand } from "./commands.ts";
import { parseRunConfig, validateConfig } from "./config.ts";
import type { RunConfig } from "./config.ts";
import { gridFor } from "./tuning.ts";

// TC11 (task p11-round2-dataset-v2, F5): what a run config of round 2 may say. A bad one stops before any data is loaded.

const ROUND2 = ["TD", "B+trust", "B+boost", "B+boost-noauthor", "B+boost-noengager", "B+comm", "B+topic", "HV2"];

const PARAMS: RunConfig["params"] = {
  BL5: { gravity: 1.5 },
  TD: { gamma: 0.5, gravity: 1.0 },
  "B+trust": { ws: 3, we: 7 },
  "B+boost": { ws: 4, we: 6 },
  "B+boost-noauthor": { ws: 4, we: 6 },
  "B+boost-noengager": { ws: 4, we: 6 },
  "B+comm": { wc: 2, we: 8 },
  "B+topic": { wt: 10, we: 0 },
  HV2: { ws: 3, wc: 2, we: 5 },
};

function config(over: Partial<RunConfig> = {}): RunConfig {
  return {
    datasets: ["syn2-S1-r1", "syn2-S1-r2"],
    split: "validation",
    methods: ["BL5", ...ROUND2],
    params: PARAMS,
    base: { "syn2-S1-r1": { method: "BL5", params: { gravity: 1.5 } }, "syn2-S1-r2": { method: "BL5", params: { gravity: 1.5 } } },
    pool: "normal",
    mode: "fast",
    ...over,
  };
}

// A config file is JSON, so a method that cannot be a base gets past the type and must be refused when it is read.
const oneBase = (method: string, params: Record<string, number>): RunConfig["base"] => ({
  "syn2-S1-r1": { method: method as "BL2", params },
  "syn2-S1-r2": { method: method as "BL2", params },
});

test("the method order keeps the 13 methods of round 1 and appends the new ids", () => {
  assert.equal(V1_METHOD_ORDER.length, 13);
  assert.deepEqual(METHOD_ORDER, [...V1_METHOD_ORDER, ...ROUND2]);
});

test("a test config without an approval is refused for every new method", () => {
  validateConfig(config());
  for (const m of ROUND2) {
    const one = config({ split: "test", methods: ["BL5", m], params: { BL5: { gravity: 1.5 }, [m]: PARAMS[m] as Record<string, number> } });
    assert.throws(() => validateConfig(one), /testApprovedBy/, m);
    validateConfig({ ...one, testApprovedBy: "author" });
  }
});

test("a pool method needs a base for every dataset, and only BL2, BL4, BL5 or TD at a grid point can be one", () => {
  assert.throws(() => validateConfig(config({ base: undefined })), /base/);
  assert.throws(() => validateConfig(config({ base: { "syn2-S1-r1": { method: "BL2", params: {} } } })), /base.*syn2-S1-r2/);
  assert.throws(() => validateConfig(config({ base: { ...oneBase("BL2", {}), "syn2-S2-r1": { method: "BL2", params: {} } } })), /syn2-S2-r1/);
  validateConfig(config({ base: oneBase("BL2", {}) }));
  validateConfig(config({ methods: [...ROUND2], params: without("BL5"), base: oneBase("BL4", { divisor: 90000 }) }));
  assert.throws(() => validateConfig(config({ base: oneBase("BL3", {}) })), /base/);
  assert.throws(() => validateConfig(config({ base: oneBase("H", { alpha: 1, beta: 1, m: 5 }) })), /base/);
  assert.throws(() => validateConfig(config({ base: oneBase("BL5", { gravity: 0.7 }) })), /grid/);
  assert.throws(() => validateConfig(config({ base: oneBase("BL4", { divisor: 1000 }) })), /grid/);
  assert.throws(() => validateConfig(config({ base: oneBase("TD", { gamma: 0.7, gravity: 1.0 }) })), /grid/);
  assert.throws(() => validateConfig(config({ base: oneBase("BL5", {}) })), /gravity/);
  assert.throws(() => validateConfig(config({ base: oneBase("BL2", { gravity: 1.5 }) })), /gravity/);
});

function without(method: string): RunConfig["params"] {
  const out = { ...PARAMS };
  delete out[method];
  return out;
}

test("a base that is also in methods must have the same params there", () => {
  // methods has BL5 with gravity 1.5
  assert.throws(() => validateConfig(config({ base: oneBase("BL5", { gravity: 1.8 }) })), /base.*BL5/);
  validateConfig(config({ base: oneBase("BL5", { gravity: 1.8 }), datasetParams: { "syn2-S1-r1": { BL5: { gravity: 1.8 } }, "syn2-S1-r2": { BL5: { gravity: 1.8 } } } }));
});

test("a weight outside the grid, or weights that do not add up to 10, are refused", () => {
  const boost = (p: Record<string, number | "grid" | "frozen">): RunConfig => config({ methods: ["B+boost"], params: { "B+boost": p } });
  validateConfig(boost({ ws: 0, we: 10 }));
  assert.throws(() => validateConfig(boost({ ws: 11, we: -1 })), /weight/);
  assert.throws(() => validateConfig(boost({ ws: 0.5, we: 9.5 })), /weight/);
  assert.throws(() => validateConfig(boost({ ws: 3, we: 3 })), /add up to 10/);
  assert.throws(() => validateConfig(boost({ ws: 3 })), /we/);
  assert.throws(() => validateConfig(boost({ ws: 3, we: 7, m: 5 })), /m/);
  assert.throws(() => validateConfig(boost({ ws: 3, wc: 0, we: 7 })), /wc/);
  assert.throws(() => validateConfig(boost({ ws: "frozen", we: 7 })), /frozen/);
  validateConfig(boost({ ws: "grid", we: "grid" }));
  assert.throws(() => validateConfig({ ...boost({ ws: "grid", we: "grid" }), split: "test", testApprovedBy: "author" }), /grid/);
  validateConfig(config({ methods: ["HV2"], params: { HV2: { ws: "grid", wc: 0, we: "grid" } } }));
  assert.throws(() => validateConfig(config({ datasetParams: { "syn2-S1-r1": { "B+boost": { ws: 5 } } } })), /add up to 10/);
  validateConfig(config({ datasetParams: { "syn2-S1-r1": { "B+boost": { ws: 5, we: 5 } } } }));
});

test("pairs name methods of the run, or the base", () => {
  const pairs = (p: unknown): RunConfig => config({ pairs: p as RunConfig["pairs"] });
  validateConfig(pairs([{ method: "B+boost", ref: "base", family: "F3" }, { method: "HV2", ref: "B+boost" }, { method: "B+trust", ref: "base", family: "gate" }]));
  assert.throws(() => validateConfig(pairs({})), /pairs/);
  assert.throws(() => validateConfig(pairs([{ method: "H", ref: "base" }])), /pairs.*H/);
  assert.throws(() => validateConfig(pairs([{ method: "B+boost", ref: "H" }])), /pairs.*H/);
  assert.throws(() => validateConfig(pairs([{ method: "B+boost", ref: "B+boost" }])), /pairs/);
  assert.throws(() => validateConfig(pairs([{ method: "BL5", ref: "base" }])), /pairs/);
  assert.throws(() => validateConfig(pairs([{ method: "B+boost", ref: "base", family: "F4" }])), /family/);
  assert.throws(() => validateConfig(pairs([{ method: "B+boost", ref: "base" }, { method: "B+boost", ref: "base" }])), /twice/);
  assert.throws(() => validateConfig(pairs([{ method: "B+boost", ref: "base", extra: 1 }])), /extra/);
  // ref "base" needs the base method among the methods, and a base
  assert.throws(() => validateConfig(config({ base: oneBase("BL2", {}), pairs: [{ method: "B+boost", ref: "base" }] })), /BL2/);
  assert.throws(() => validateConfig(config({ base: undefined, methods: ["BL5", "TD"], params: { BL5: { gravity: 1.5 }, TD: { gamma: 1, gravity: 1.5 } }, pairs: [{ method: "TD", ref: "base" }] })), /base/);
});

test("the P5 and P7 configs are read as before", () => {
  const dir = new URL("../../config/runs/", import.meta.url);
  const names = readdirSync(dir).filter((n) => /^p[57]-.*\.json$/.test(n));
  assert.equal(names.length, 13);
  for (const n of names) {
    const c = parseRunConfig(readFileSync(new URL(n, dir), "utf8"));
    assert.equal(c.base, undefined, n);
    assert.equal(c.pairs, undefined, n);
  }
});

test("the frozen values of round 2 are the ones the ranking package uses", () => {
  const f = loadFrozen2();
  assert.equal(percentiles([1, 2])[1], f.scoreUnit);
  assert.deepEqual(f.weightGrid, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const zero = new Int32Array(1);
  const parts = { E: zero, S: zero, Sauthor: zero, Sengager: zero, T: zero, C: zero, K: zero };
  assert.doesNotThrow(() => combine("B+boost", parts, { ws: f.weightSum, we: 0 }));
  assert.deepEqual(gridFor("TD", "gamma"), f.timeDecayGrid.gamma);
  assert.deepEqual(gridFor("TD", "gravity"), f.timeDecayGrid.gravity);
  for (const [m, p] of [["B+trust", "ws"], ["B+boost", "ws"], ["B+boost", "we"], ["B+comm", "wc"], ["B+topic", "wt"], ["HV2", "wc"]] as const) {
    assert.deepEqual(gridFor(m, p), f.weightGrid, `${m} ${p}`);
  }
  // The ablations are not tuned: they take the weight of B+boost.
  assert.throws(() => gridFor("B+boost-noauthor", "ws"), /ws/);
  assert.throws(() => gridFor("B+boost", "wc"), /wc/);
});

test("the rank command does not run a pool method", () => {
  assert.throws(() => rankCommand(["--dataset", "x", "--method", "B+boost", "--user", "1", "--asof", "1", "--top", "1"]), /pool method/);
});
