import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { loadDataset } from "../canonical/dataset.ts";
import type { Dataset } from "../canonical/dataset.ts";
import { sha256Hex } from "../canonical/csv.ts";
import { loadFrozen } from "../frozen.ts";
import { configSha256, loadConfig, loadTargets } from "../generator/config.ts";
import { datasetIds } from "../generator/generate.ts";
import { WORLDS_V2, configV2Sha256 } from "../generator/v2/config.ts";
import { bucketReport, KEPT_THRESHOLD } from "./buckets.ts";
import type { BucketReport } from "./buckets.ts";
import { calibrate } from "./calibration.ts";
import type { CalibrationLimits } from "./calibration.ts";
import { checkFormat } from "./format.ts";
import { computeLift } from "./lift.ts";
import { f6, table } from "./text.ts";
import { checkV2, followeeTable, keptByGroups } from "./v2.ts";

const DAY = 86400;
/** One q for every dataset (blueprint section 3.1). */
const Q = "0.8";
/** The datasets that get the bucket table: size M world W2M, and the real sets digg2009 and bluesky2023. */
const BUCKET_TABLE_IDS: readonly string[] = ["syn-W2M-M", "digg2009", "bluesky2023"];

export interface CheckAllResult {
  pass: boolean;
  text: string;
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function folders(dataDir: string): string[] {
  if (!existsSync(dataDir)) return [];
  const names = readdirSync(dataDir).filter((n) => statSync(join(dataDir, n)).isDirectory());
  const known = datasetIds().filter((id) => names.includes(id)) as string[];
  const other = names.filter((n) => !known.includes(n)).sort(compare);
  return [...known, ...other];
}

function sizeM(data: Dataset): boolean {
  return data.manifest.source.kind === "synthetic" && data.manifest.source.size === "M";
}

/**
 * The lines and the verdict of the bucket table (DW6, amended): at least 100 kept test users in bucket 0-4
 * and at least one kept test user in bucket 0.
 */
export function bucketVerdict(b: BucketReport, epochSeconds: number): { pass: boolean; lines: string[] } {
  const iso = new Date((epochSeconds + b.cutTime) * 1000).toISOString();
  const lines: string[] = [];
  lines.push(`buckets (q ${b.q}): positives ${b.n}, T ${b.cutTime} (${iso}), test users ${b.testUsers}`);
  lines.push(`  pool at T: ${b.poolAtT} (window only: ${b.poolAtTWindow}), median pool over kept test users ${f6(b.poolMedian)}`);
  lines.push(
    ...table(
      ["bucket", "test_users", "kept", "left_out", "kept_with_followee"],
      b.rows.map((r) => [r.bucket, String(r.testUsers), String(r.kept), String(r.leftOut), String(r.keptWithFollowee)]),
    ),
  );
  lines.push(`  kept test users in bucket 0-4: ${b.kept04} (threshold ${KEPT_THRESHOLD}): ${b.meetsThreshold ? "pass" : "FAIL"}`);
  const zero = b.rows.find((r) => r.bucket === "0");
  const keptZero = zero ? zero.kept : 0;
  lines.push(`  kept test users in bucket 0: ${keptZero} (at least 1): ${keptZero >= 1 ? "pass" : "FAIL"}`);
  return { pass: b.meetsThreshold && keptZero >= 1, lines };
}

// The checks read only the canonical files of each dataset folder (design: "Checks read only the canonical files").
export function checkAll(dataDir: string): CheckAllResult {
  const frozen = loadFrozen();
  const windowSec = frozen.windowDays * DAY;
  const cfgSha = configSha256();
  const config = loadConfig();
  const targets = loadTargets(config);
  const lines: string[] = [];
  let pass = true;

  lines.push(`synthetic-v1.json sha256 ${cfgSha}`);
  lines.push(`window W ${frozen.windowDays} days, pool cap N_max ${frozen.poolCap}, q ${Q}`);

  const ids = folders(dataDir);
  if (ids.length === 0) {
    lines.push("", "no dataset folder found in " + dataDir);
    return { pass: false, text: lines.join("\n") + "\n" };
  }

  const lifts = new Map<string, number | null>();
  const liftsV2 = new Map<string, number[]>();
  let v2Sha: string | null = null;
  for (const id of ids) {
    const dir = join(dataDir, id);
    lines.push("", `== ${id} ==`);
    const fmt = checkFormat(dir);
    if (!fmt.pass) {
      pass = false;
      lines.push("format: FAIL");
      for (const p of fmt.problems) lines.push(`  - ${p.rule}: ${p.count} (first: ${p.example})`);
      continue;
    }
    const manifestSha = sha256Hex(readFileSync(join(dir, "manifest.json")));
    const data = loadDataset(dir);
    lines.push(`manifest sha256 ${manifestSha}`);
    lines.push(
      "rows " +
        Object.keys(data.manifest.files)
          .map((n) => `${n.replace(".csv", "")}=${(data.manifest.files[n] as { rows: number }).rows}`)
          .join(" "),
    );
    if (typeof data.manifest.source.skippedActions === "number") {
      lines.push(`skipped actions (no candidate): ${String(data.manifest.source.skippedActions)}`);
    }
    if (data.manifest.source.kind === "synthetic" && data.manifest.source.configSha256 !== cfgSha) {
      pass = false;
      lines.push("config: FAIL (the manifest was made with another synthetic-v1.json; generate again)");
    }
    lines.push("format: pass");

    if (data.manifest.source.kind === "synthetic-v2") {
      v2Sha ??= configV2Sha256();
      lines.push(`synthetic-v2.json sha256 ${v2Sha}`);
      if (data.manifest.source.configSha256 !== v2Sha) {
        pass = false;
        lines.push("config: FAIL (the manifest was made with another synthetic-v2.json; generate again)");
      }
      const v2 = checkV2(data);
      lines.push(...v2.lines);
      if (!v2.pass) pass = false;
      const world = String(data.manifest.source.world);
      if (v2.lift !== null) liftsV2.set(world, [...(liftsV2.get(world) ?? []), v2.lift]);
      continue;
    }

    const bucketTable = (): void => {
      if (!BUCKET_TABLE_IDS.includes(id)) return;
      const b = bucketReport(data, Q, windowSec, frozen.poolCap);
      const v = bucketVerdict(b, data.manifest.epoch.seconds);
      lines.push(...v.lines);
      if (!v.pass) pass = false;
      if (id === "bluesky2023") lines.push(...followeeTable(keptByGroups(data, windowSec, frozen.poolCap)));
    };

    // Calibration and lift are synthetic checks (targets, worlds). The real set gets the bucket table only.
    if (!sizeM(data)) {
      bucketTable();
      continue;
    }

    const maxShare = config.params.maxUserActionShare?.value;
    const cap = data.manifest.source.activityCap;
    const limits: CalibrationLimits | undefined =
      maxShare === undefined ? undefined : { maxUserActionShare: maxShare, ...(typeof cap === "number" ? { cap } : {}) };
    const cal = calibrate(data, targets, limits);
    if (!cal.pass) pass = false;
    lines.push(`calibration: ${cal.pass ? "pass" : "FAIL"}`);
    lines.push(
      ...table(
        ["value", "generated", "target", "tolerance", "result"],
        cal.rows.map((r) => [r.name, f6(r.generated), f6(r.target), r.tolerance, r.pass ? "pass" : "FAIL"]),
      ),
    );

    lines.push(
      `top user: ${cal.topUserActions} actions (${f6(cal.topUserShare)} of all)` +
        (cal.usersAtCap === null ? "" : `, users at the cap: ${cal.usersAtCap}`),
    );

    const lift = computeLift(data, windowSec);
    lifts.set(id, lift.lift);
    lines.push(
      `lift: ${f6(lift.lift)} (actions ${lift.actions}, on exposed posts ${lift.exposedActions}, expected exposed ${f6(lift.expectedExposed)})` +
        (lift.note ? ` ${lift.note}` : ""),
    );

    bucketTable();
  }

  const w = (world: string): number | null | undefined => lifts.get(`syn-${world}-M`);
  const worlds = ["W0", "W1", "W2L", "W2M", "W2H"];
  if (worlds.some((x) => w(x) !== undefined)) {
    lines.push("", "== lift per size M world ==");
    lines.push(...table(["world", "lift"], worlds.filter((x) => w(x) !== undefined).map((x) => [x, f6(w(x) as number | null)])));
    const [w0, w1, l, m, h] = worlds.map((x) => w(x));
    if ([w0, l, m, h].every((v) => typeof v === "number")) {
      const lo = Math.min(...[w1, l, m, h].filter((v): v is number => typeof v === "number"));
      const ok = (w0 as number) < lo && (l as number) < (m as number) && (m as number) < (h as number);
      lines.push(`lift order (W0 lowest, W2L < W2M < W2H): ${ok ? "pass" : "FAIL"}`);
      if (!ok) pass = false;
    } else {
      lines.push("lift order: not checked (needs W0, W2L, W2M and W2H of size M)");
    }
  }

  if (liftsV2.size > 0) {
    lines.push("", "== lift per v2 world (mean over the seeds found) ==");
    lines.push(
      ...table(
        ["world", "seeds", "lift"],
        WORLDS_V2.filter((w) => liftsV2.has(w)).map((w) => {
          const l = liftsV2.get(w) as number[];
          return [w, String(l.length), f6(l.reduce((a, b) => a + b, 0) / l.length)];
        }),
      ),
    );
  }

  lines.push("", `result: ${pass ? "pass" : "FAIL"}`);
  return { pass, text: lines.join("\n") + "\n" };
}
