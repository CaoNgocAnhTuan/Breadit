import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sha256Hex } from "../canonical/csv.ts";
import { loadDataset } from "../canonical/dataset.ts";
import { tempDir } from "../checks/fixture.ts";
import { loadFrozen } from "../frozen.ts";
import { poolSetting, prepare, prepareItem, scoreItem } from "../harness/run.ts";
import { positiveEvents } from "../harness/index-data.ts";
import { splitItems } from "../harness/split.ts";
import type { Event } from "../harness/split.ts";
import { datasetDir, datasetIds, generateDataset } from "./generate.ts";

// TC7 (task p11-round2-dataset-v2): round 2 changes shared code, and the v1 data and the V1 scores must not move.

const out = tempDir("eval-v1-");
const merged = JSON.parse(readFileSync(new URL("../../../.docs/results/manifest.json", import.meta.url), "utf8")) as {
  datasets: Record<string, { manifestSha256: string }>;
};

test("the eight v1 datasets keep the manifest hashes of the merged manifest", () => {
  for (const id of datasetIds()) {
    generateDataset(id, out);
    const sha = sha256Hex(readFileSync(join(datasetDir(out, id), "manifest.json")));
    assert.equal(sha, merged.datasets[id]?.manifestSha256, id);
  }
});

// The whole order of H on the validation item of every 20th user of syn-W2M-M, with alpha and beta of p7-main.
// The hash was taken from the code before round 2 changed it.
const H_SAMPLE_SHA256 = "3906ae5869cfd70e7ab8d73f6f2349ca9c28e06ad04ec53916dc9217bc0454bb";

test("H gives the same order as before on a sample of syn-W2M-M", () => {
  generateDataset("syn-W2M-M", out);
  const data = loadDataset(datasetDir(out, "syn-W2M-M"));
  const prep = prepare("syn-W2M-M", data, "fast");
  const items = splitItems(positiveEvents(data), loadFrozen().cutTimes["syn-W2M-M"] as number, "validation");
  const users = [...items.keys()].sort((a, b) => a - b).filter((_, i) => i % 20 === 0);
  const variant = { label: "H", method: "H" as const, params: { alpha: 1024, beta: 1024, m: 5 } };
  const lines = users.map((u) => {
    const pi = prepareItem(prep, items.get(u) as Event, poolSetting("normal"));
    return `${u}:${(scoreItem(prep, pi, [variant]).ranked.get("H") as number[]).join(",")}`;
  });
  assert.ok(users.length >= 40);
  assert.equal(sha256Hex(lines.join("\n")), H_SAMPLE_SHA256);
});
