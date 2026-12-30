import { checkNode } from "../frozen.ts";
import { report2Command } from "../report2.ts";

// Usage: npm run report2 -w @breadit/eval [-- --check]
// Reads the eleven test runs of round 2 (p11-test-*) in .docs/results/, checks each CSV file against its run manifest, and writes
// .docs/results/p11-report/: the final table and the figure data. `--check` writes nothing and compares.
checkNode();
try {
  process.stdout.write(report2Command(process.argv.slice(2)).join("\n") + "\n");
} catch (e) {
  process.stderr.write(`report2: ${(e as Error).message}\n`);
  process.exitCode = 1;
}
