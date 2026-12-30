import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { adaptBluesky, countsTable, loadBlueskyConfig } from "../adapters/bluesky.ts";
import { sha256Hex } from "../canonical/csv.ts";
import { checkNode } from "../frozen.ts";

// Usage: npm run adapt:bluesky -w @breadit/eval [rawDir [outDir]]
// Defaults: rawDir datasets/raw/bluesky2023 (the daily .jsonl files), outDir eval/data. A relative path is relative to
// eval/. Checks the SHA-256 of every file first, then writes <outDir>/bluesky2023/. No text and no account id is written.
checkNode();
const raw = process.argv[2] ? resolve(process.argv[2]) : new URL("../../../datasets/raw/bluesky2023", import.meta.url).pathname;
const out = process.argv[3] ? resolve(process.argv[3]) : new URL("../../data", import.meta.url).pathname;
try {
  const config = loadBlueskyConfig();
  const { counts } = adaptBluesky(raw, out, config);
  const sha = sha256Hex(readFileSync(join(out, config.datasetId, "manifest.json")));
  process.stdout.write([`${config.datasetId} written to ${join(out, config.datasetId)}`, ...countsTable(counts), `manifest sha256 ${sha}`, ""].join("\n"));
} catch (e) {
  process.stderr.write(`error: ${(e as Error).message}\n`);
  process.exitCode = 1;
}
