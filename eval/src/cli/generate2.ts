import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { sha256Hex } from "../canonical/csv.ts";
import { checkNode } from "../frozen.ts";
import { datasetDir } from "../generator/generate.ts";
import { datasetIdsV2, generateDatasetV2 } from "../generator/v2/generate.ts";

// Usage: npm run gen2 -w @breadit/eval [outDir [datasetId ...]]
// Synthetic v2 (task p11-round2-dataset-v2). Default outDir: eval/data (a relative path is relative to eval/).
// Default: all thirty datasets syn2-<world>-r<1..5>.
checkNode();
const out = process.argv[2] ? resolve(process.argv[2]) : new URL("../../data", import.meta.url).pathname;
const ids = process.argv.length > 3 ? process.argv.slice(3) : datasetIdsV2();
for (const id of ids) {
  const m = generateDatasetV2(id, out);
  const rows = Object.keys(m.files)
    .map((n) => `${n.replace(".csv", "")}=${(m.files[n] as { rows: number }).rows}`)
    .join(" ");
  const sha = sha256Hex(readFileSync(join(datasetDir(out, id), "manifest.json")));
  process.stdout.write(`${id} ${rows} skipped=${String(m.source.skippedActions)} ${sha}\n`);
}
