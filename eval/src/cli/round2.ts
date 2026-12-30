import { checkNode } from "../frozen.ts";
import { round2Command } from "../harness/round2.ts";

// Usage: npm run round2 -w @breadit/eval -- base --configs | base | weights | test | gate [--approve <name>] [--check]
// Writes the p11-* run configs in eval/config/runs/ from the results in .docs/results/. No number is copied by hand.
checkNode();
try {
  process.stdout.write(round2Command(process.argv.slice(2)).join("\n") + "\n");
} catch (e) {
  process.stderr.write(`round2: ${(e as Error).message}\n`);
  process.exitCode = 1;
}
