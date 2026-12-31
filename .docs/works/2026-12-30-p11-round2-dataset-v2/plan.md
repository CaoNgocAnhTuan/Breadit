# Plan: Round 2 of the experiment, with dataset v2

Status: done · 2026-12-31
Design: [design.md](design.md) · Folder: `.docs/works/2026-12-30-p11-round2-dataset-v2/`

## How to read this plan

- **Who does what.** Sonnet does the steps marked (S), Claude the steps marked (C). There are three parts, with a stop for the author after Part 1 (Stop A) and after Part 2 (Stop B). Sonnet is started again for each part.
- **Files.** Only the files of design "Code files", this `plan.md` (ticks) and `run_output.txt` in this folder. Sonnet does not touch `apps/`, `docs/`, `.docs/super-plan.md`, `.docs/implementation-plan.md`, `.docs/Thesis-Report/`, `design.md`, `frozen-v1.json`, `synthetic-v1.json` or any P7 config or result.
- **Needs.** The pinned Node (`nvm use`), and `@breadit/ranking` built again after each change in it. No new dependency. Docker db and redis only for the final checks (Step 20).
- **Rules for every step.**
  - *Tests first.* Write the test, see it fail for the right reason, then write the code.
  - *Test split.* Until the approval commit of Step 13, nothing runs the test split of `bluesky2023` or of a `syn2-…` dataset, and no V2 method runs on any test split. Unit tests use small hand-made data. The audit of Step 2 (V1 only, on `digg2009` and `syn-W2M-M`) is the one exception.
  - *Lock 1.* After Step 9, `synthetic-v2.json` and the v2 values do not change.
  - *Determinism* (`.claude/rules/determinism.md`): no clock, no `Math.random`, every sort has a compare function.
  - *Ranking logic* stays in `@breadit/ranking`.
  - *When stuck:* stop and report. Do not work around it, and do not drop an experiment.
- **Runs.** Datasets that do not depend on each other run side by side, at most three at a time, and Digg only with small ones. Time the smallest dataset first and write the estimate for the others. `run_output.txt` gets the command, the printed lines, the time and the peak memory of every real run.
- **Commits** go on `test-app`, staged by path, never pushed. Never stage `eval/data/`, `eval/results/`, `datasets/` or `docs/Supervisor's Feedback/`. Approving this plan approves the commits below.

## Steps

### Part 1: why V1 fails, and the strong base (until Stop A)

- [x] 1. (C) **Safety net.** Check that `results:manifest` says equal, and that the ranking tests and the eval tests pass, before any code change. Commit: `docs: spec, design and plan of p11-round2-dataset-v2`
- [x] 2. (S) **E9.** TC1 first. Then `eval/src/audit.ts`, its command and the script `audit` (Design: Approach 5; F5). It reuses `prepareItem`, the as-of features and the V1 weights of `p7-main.json`. Commit: `feat(eval): audit of the V1 features by user group (E9)`. Then run it on `digg2009` and `syn-W2M-M`, twice each. Commit: `docs: E9 results on digg2009 and syn-W2M-M`
- [x] 3. (S) **Time-decay and `rankOf`.** TC2 and TC3 first. `types.ts`, `scorers.ts`, `rank.ts`, `index.ts` (Design: Approach 1 and 8). Export the two V1 terms; do not edit a V1 case. Commit: `feat(ranking): time-decay score and rank of one post`
- [x] 4. (S) **The pool scorer.** TC4 to TC6 first. `pool-scorer.ts`: percentiles, `poolParts`, `combine`, `poolScorer` (Design: Approach 1, the table of method ids). Commit: `feat(ranking): Hybrid V2, a score that sees the whole pool`
- [x] 5. (S) **Synthetic v2.** TC7 and TC8 first. `synthetic-v2.json`, `generator/v2/`, the community count in `interactions.ts`, the optional `post_topics.csv`, `checks/v2.ts` and the command `gen2` (Design: Approach 3; F1, F7). The v1 datasets, made again into a temporary folder, must have the same hashes. Commit: `feat(eval): synthetic data v2, topics apart from communities`
- [x] 6. (S) **Bluesky.** TC9 first, on a small hand-made file with invented accounts. Put the 135 public files in `datasets/raw/bluesky2023/` (download them again if needed), write `bluesky2023.json` with their SHA-256, then the adapter and the command `adapt:bluesky` (Design: Approach 4; F8, F9). Commit: `feat(eval): Bluesky adapter`
- [x] 7. (S) **Harness.** TC10 to TC12 first. `frozen.ts` and `frozen-v2.json` (grids, unit, seeds, sizes), `config.ts`, `run.ts`, `tuning.ts`, `metrics.ts` (Design: Approach 1, 2 and 8). Commit: `feat(eval): harness runs the round-2 methods`
- [x] 8. (S) **Statistics and the `round2` command.** TC13 to TC15 first. `pairs.ts` and `round2.ts` (Design: Approach 2, 6 and 7; F5, F11, F13, F14). Commit: `feat(eval): pairs.csv, the H3 rule and the round2 command`
- [x] 9. **Lock 1.** (S) Make the 30 synthetic datasets and `bluesky2023`, twice, and run `check` on all of them. Print T for each new dataset, with no ranking. (C) Read the check output, fix a chosen parameter only if a check fails, then write phase P11 and the new rows of super-plan section 7, contracts 2.2, 2.6 and 2.7, and `frozen2.test.ts` passes. Commit: `feat(eval): lock 1, the data and the grids of round 2`
- [x] 10. (S) **E10.** The `p11-base-*` configs and runs on the validation split, then `round2 base`. BL4 and BL5 on Digg and `syn-W2M-M` must give the values of `p7-tune-main/tuning.csv`. Commit: `docs: E10 results, the strong base of each dataset`
- [x] 11. (C) **Stop A.** Write the first half of the report for the supervisor: the table of V1 and the baselines, the charts of E9, the causes with their evidence, the chosen bases, the note on the two real datasets. Commit: `docs: round-2 report, why V1 fails`. **Stop. The author says go on, or changes the formula with a written reason.**

### Part 2: the weights (until Stop B)

- [x] 11b. (S) **Follow age** (Amendment 1 of the design). TC18 first: `minFollowAgeSec`. Commit: `feat(eval): a smallest follow age for the Bluesky check`
- [x] 12. (S) **E11 and E12 on validation.** `round2 weights` writes the configs. Run every `p11-weights-*`, then `round2 test` writes the test configs without an approval. On validation too: the N0 gate and the two follow ages. Commit: `docs: weights of round 2, chosen on validation`
- [x] 13. (C) **Stop B.** Write H3, family F3, the pass rule and the N0 gate into super-plan sections 1 and 7, and mark each planned result as confirmatory or exploratory in the report. **Stop. The author approves the test.** Then write the approval into the test configs with `round2 --approve`. Commit: `feat(eval): lock 2, H3 and the approved test configs`

### Part 3: the test, the report and the docs

- [x] 14. (S) **The gate.** Run `p11-test-N0`. If the gate fails, stop and report. Nothing else runs.
- [x] 15. (S) **E12 to E14.** Run every other `p11-test-*` once. Then run each one a second time into a temporary folder and compare the manifests. Commit: `docs: round-2 test results`
- [x] 16. (S) **Final table and figure data.** TC16 first. `report2.ts` and its command. Commit: `feat(eval): report of round 2`, with the files it writes
- [x] 17. (S) **Repro.** TC17 first. The round-2 steps and the check of the Bluesky files in `thesis-repro.mjs`. Then write the merged manifest again. Commit: `feat(eval): round 2 in thesis:repro`
- [x] 18. (C) **The report for the supervisor**, second half: the formula and its reason, the diagram of the code, the experiment plan, the final table, the answers to Why, How and When, the limits. Build the PDF and look at every page. Every number is checked against its CSV file. Commit: `docs: round-2 report for the supervisor`
- [x] 19. (C) **Project docs.** `System_Architecture.md`, Guidance Manual 03, 04, 05 and 11 (en, then vi), `datasets.md`, `CLAUDE.md`, the P11 status in super-plan and implementation-plan. Commit: `docs: round 2 in the architecture and the guides`
- [x] 20. (C) **Close.** `verify.sh`, the parity test, `results:manifest`, the Acceptance list and Result. Commit: `docs: close p11-round2-dataset-v2`

If time runs short, the cut order is the one of the Spec, and only the author cuts.

## Tests

Ranking tests are `packages/ranking/src/*.spec.ts`, eval tests are `eval/src/**/*.test.ts`. None needs Docker.

| ID | Covers | What it checks |
|---|---|---|
| TC1 | DW2, F5 | On a hand-made dataset, every column of the five E9 files equals the value worked out by hand. Two runs give the same bytes. The test split of a new dataset is refused while its config is not approved |
| TC2 | DW3 | `TD`: γ and g change the order as the formula says, a post with no interaction has a finite score, a missing param throws. `H` and BL0 to BL6 keep their golden scores |
| TC3 | F4 | `rankOf` equals the position in `rankPool` on random pools with many equal scores, for both tie-breaks |
| TC4 | DW3, F3 | Percentiles: equal scores get one value, a pool with one score gives one value, one post gives 0, and 4,000 different scores give 4,000 different values |
| TC5 | DW3 | Social Boost: follows and does not follow the author; n = 0; n = 100,000 stays below 1; a followee with several interactions counts once; A = 1 and n = 3 gives 0.875. The trust part is half of the V1 social term |
| TC6 | DW3 | All social, community and topic parts 0 gives the exact order of the base, also at `w_e` = 0. `HV2` with `wc` = 0 equals `B+boost`. Weights that do not add up to 10 throw |
| TC7 | DW1, DW4 | The eight v1 datasets keep their hashes after the generator change. `H` gives the same order as before on a sample of `syn-W2M-M` |
| TC8 | DW6, F7 | v2 on a small size: two communities for each main topic, a community has several topics, each world changes one influence only, N0 has none, follow groups match their shares, two runs give the same bytes. The check fails on a dataset where a community equals a topic |
| TC9 | DW7, F8, F9 | Each drop rule with its count; a reply counts only on a root post; the earliest interaction of a pair wins; a changed file stops the adapter; no output holds post text or `did:` |
| TC10 | DW5, F2 | Leakage: changing or deleting every event after `t_u` leaves the order of each new method unchanged, topics included. Fast mode equals reference mode |
| TC11 | DW8, F5 | A test config without approval is refused for every new method. A base or a weight outside the grid is refused. P7 configs are read as before |
| TC12 | DW9 | Tuning with the rank-only path gives the same table as tuning with full lists. Equal values go to the smaller weight |
| TC13 | DW10 | `pairs.csv`: means, difference, interval and `d_z` against values worked out by hand; the special groups; joined seeds keep each user once |
| TC14 | DW8 | H3 verdict: passes only when Holm p, the interval and (for S1) all five seeds agree. Holm uses three rows |
| TC15 | DW8, F6, F11, F13, F14 | `round2`: picks the base and the weights by the rule, warns at an edge, refuses a changed tuning file, stops after a failed N0 gate, accepts a weight of 0 |
| TC16 | DW10 | The final table has the eight methods, both groups and all columns, and each row has its label |
| TC17 | DW12 | The repro steps hold every round-2 dataset and run in a working order, and a missing Bluesky file is named before anything is deleted |
| TC18 | Amendment 1 | A follow younger than the limit counts neither for the author part nor for the engager part, one at the limit or older does; the users, pools and groups are the same as without the key; without the key every result is byte-identical |

## Acceptance

Claude does these.

- [x] A1 (DW1). `results:manifest` right after Step 8, before any new result is listed → no difference in a P7 folder or a v1 dataset. After Step 17 → "equal".
- [x] A2 (DW2). E9 → candidate recall equals `leftout.csv` of `p7-main` (Digg 64,573 of 68,120, W2M 541 of 590). Five users picked by hand have the same reach when counted straight from the CSV files.
- [x] A3 (DW3, DW4, DW5, DW11). All ranking and eval tests, `verify.sh` and the parity test → pass.
- [x] A4 (DW6). The check output of the 30 datasets → pass, with the size of each group read by Claude.
- [x] A5 (DW7). The counts of the Bluesky adapter against the table in the Spec → equal, or each difference is explained in Result. A search for post text and `did:` in every new committed file → nothing.
- [x] A6 (DW8). `git log` → lock 1 is older than the first base result, and lock 2 is older than the first test result.
- [x] A7 (DW9). The two runs of each test config → the same manifests. Every test config has `testApprovedBy`.
- [x] A8 (DW10). The final table → complete. One row for Bluesky and one for S1 computed again with a separate script from `per_user.csv` → the same to 6 decimals.
- [x] A9 (DW12). The step list of `thesis:repro` → complete. The full run is not done here: it is long, and it is offered to the author.
- [x] A10 (DW13). The report → answers Why, How and When, each number traces to a file, V2 on Digg and `syn-W2M-M` is called exploratory, the failed H1 and H2 are stated, and no sentence says that influence was proved.

## Result

Done on 2026-12-31. All 20 steps and 11b are done, and nothing is pushed.

**H3.** It passes on `bluesky2023`: group 0–4 goes from 0.1384 to 0.3903, +0.2519 [0.2021, 0.3029], Holm p 0.0003. It fails on S1: +0.0023 [0.0005, 0.0042], Holm p 0.0248, but seed 1 is below 0 (−0.0003), and the locked rule needs all five seeds above 0. The N0 gate passes.

**What must be said next to it.** On `bluesky2023` the plain following feed (BL0) is better than `B+boost` over all users: 0.4377 against 0.2420, −0.1957 [−0.2191, −0.1727]. `B+boost` makes group 20+ worse than its base (−0.0858). The gain comes from following the author; the part with the engaged followees hurts there. With follows of at least 1 day, the gain over all users is no longer clear (+0.0130 [−0.0092, 0.0354]). On `digg2009` the chosen social weight is 0.

**Delivered.** Hybrid V2 and Time-decay in `packages/ranking` (offline only, the live feed is unchanged), synthetic v2 (30 datasets), `bluesky2023`, the commands `gen2`, `adapt:bluesky`, `audit`, `round2` and `report2`, the results in `.docs/results/p11-*`, round 2 in `thesis:repro`, and the report for the supervisor `docs/Round-2/round2-report.pdf` (9 pages).

**Checks.** `verify.sh`: all nine checks pass (ranking 116, backend unit 246, integration 230, eval 524 tests). Parity test: 102 of 102. `results:manifest`: equal, 603 files in 48 folders and 40 datasets, and no file of round 1 changed. The two runs of the 11 test configs are equal. For A8, all ranks of the base, `B+boost` and BL0 on Bluesky and S1 (41,307) were computed again from the dataset files by a separate Python script: none is different. For A2, all users were counted again and not only five. The one hit of the `did:` search is an invented id in `bluesky.test.ts`.

**Commits.** `5ccf2cc` to `7ddfebf`, and the closing commit. Lock 1 (`88bba16`) is older than the first base result (`7c2a82a`), and lock 2 (`03d7e61`) is older than the first test result (`dddbe61`).

**Different from the plan.**
- Two amendments, both agreed by the author: the follow-age check (Stop A), and BL0 as a reference (Stop B).
- Coverage@10 was given for all users only, not for group 0–4 as DW10 asks. Added on 2026-12-31 after the author asked: [coverage-0-4.csv](coverage-0-4.csv), for Bluesky, Digg and `syn-W2M-M`. It is `runDataset` of the harness with its option `onlyUsers` and the approved test configs, so the pool is that of the group. All 232,879 ranks equal the committed runs, and the same script over all users of Bluesky gives the committed coverage. It was a one-off script outside the repo: a command that makes this file is needed before the numbers go into the thesis.
- Also added on 2026-12-31, after the report was compared with both feedback files line by line: the real For You on Bluesky ([foryou-bluesky.csv](foryou-bluesky.csv), exploratory, the same kind of one-off script: NDCG@10 over all 1,351 targets, 0 for a target that is not ranked), and in the report the percentiles of likes and age, the target's rank by time and by likes, the group with no history but with followees, the note that the two 0.5 factors are not tuned, and the two papers of Ji et al. All but the first come from files that were already committed.
- The check of the top user (`eval/src/checks/v2.ts`) was corrected at lock 1, before any V2 score existed: the rule did not fit the generator's own parameter.
- One comparison was made after the test was seen: the author part alone against BL0 (+0.0128 over all users, all of it from users with no followee post in the pool). The report calls it an idea for later.

**Added after the close (Amendment 3, agreed by the author on 2026-12-31, exploratory).** BL6 against the Social Boost, which the feedback asked for and the design had missed. NDCG@10, group 0–4, `B+boost` − BL6: Bluesky +0.1770 [0.1457, 0.2085]; S1 −0.0035 [−0.0050, −0.0021]; S2 −0.0022 [−0.0044, −0.0000]; no clear difference in B0, C1 and C2. The `B+boost` rows equal the main runs, two runs gave the same CSV files byte for byte, and the BL6 ranks of Bluesky, `syn2-S1-r1` and `syn2-S2-r3` were recomputed by a separate script with no difference. The report also got the percentiles of the engagement and social scores, the followee counts by history group, and the two papers the supervisor named (read as abstracts only).

**Added after the close (Amendment 4, agreed by the author on 2026-12-31, exploratory, validation only).** Other splits λ of the two halves of the Social Boost (`p11-boost-split`, rules committed in `ec88533` before any number was seen). Crossed gain in NDCG@10 over λ = 0.5, all users: Bluesky +0.1550 [0.1383, 0.1715] with λ = 1 on both halves; S1 +0.0024 [0.0017, 0.0032] with λ 0 to 0.1; S2 +0.0019 [0.0010, 0.0027] with λ 0.1 to 0.3; C1 +0.0004 [0.0001, 0.0006]; not clear on W2M, B0 and C2; 0 on Digg, where the social weight stays 0. On Bluesky at `ws` 1 every λ from 0.5 to 0.9 gives the same 0.3171, because the followee posts are above all others and stay ordered by n; only λ = 1 orders them by time, like BL0. Checks: at λ = 0.5 all 308 points equal the committed tuning, two runs gave equal files, eval 532 tests, `results:manifest` equal (630 files in 53 folders). V2 did not change.

**Docs updated.** super-plan 0.43, implementation-plan 1.35, `datasets.md` §10, `System_Architecture.md`, Guidance Manual 03, 04, 05 and 11 (en, vi), `CLAUDE.md`.

**Open.**
- `thesis:repro` with round 2 was not run as a whole (68 steps with the BL6 runs, more than 5 hours by our estimate).
- T6 (duplicate likes and follows) with its load test is a separate `/bugfix T6`.
- The text of Draft 3 waits for the supervisor.
