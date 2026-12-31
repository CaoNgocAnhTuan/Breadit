import { boostSplitCommand } from "../boost-split.ts";
import { checkNode } from "../frozen.ts";

// Usage: npm run boost-split -w @breadit/eval [-- --unit <id>]
// Other splits of the two halves of the Social Boost, on validation only (exploratory, Amendment 4 of p11). Writes
// .docs/results/p11-boost-split/. Run it after the weight runs of round 2. With --unit it prints one unit and writes nothing.
checkNode();
try {
  process.stdout.write(boostSplitCommand(process.argv.slice(2)).join("\n") + "\n");
} catch (e) {
  process.stderr.write(`boost-split: ${(e as Error).message}\n`);
  process.exitCode = 1;
}
