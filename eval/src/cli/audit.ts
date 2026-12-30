import { auditCommand } from "../audit.ts";
import { checkNode } from "../frozen.ts";

// Usage: npm run audit -w @breadit/eval -- <datasetId> --split test|validation [--out <dir>] [--data-dir <dir>]
// E9, why V1 adds so little: the V1 signals by history group and followee group, on the items and pools of the harness, with
// the V1 weights of p7-main.json. Writes .docs/results/p11-e9-<name>/. The test split needs a run config that approved it.
checkNode();
try {
  process.stdout.write(auditCommand(process.argv.slice(2)).join("\n") + "\n");
} catch (e) {
  process.stderr.write(`audit: ${(e as Error).message}\n`);
  process.exitCode = 1;
}
