# Breadit Thesis Super Plan

Version 0.46 · 2026-12-31 · Direction: Hướng A, Social-Graph-Aware Hybrid "For You" feed

This is the blueprint for the whole thesis phase: code, datasets, benchmarks, statistics and writing. It is organized by phase, in the order the work depends on. The supervisor checks progress on **2026-11-30** (2026-11-20 was only the author's own target); the submission and defense dates are not known yet. If time runs short, §8 says what to drop first. The main rule is simple: **every number in the thesis must come from a command that gives the same result every time.**

Four decisions are already made:
- **Data:** two main sources. One is a seeded synthetic generator. The other is real data: Digg 2009, chosen in P1 against fixed criteria (`.docs/datasets.md`). Both are co-primary for RQ1 and the follow term, because Digg follows and votes are dated on one clock. Synthetic data alone keeps the null world W0, the influence sweep W2 and the community term, because Digg has no groups. Digg is small (3,553 stories, one month, only front-page stories). No real-user pilot.
- **Method:** the heuristic hybrid score (Option A) plus ablations. No DiffNet, no learned baseline.
- **Determinism:** two classes. Quality results are byte-identical. Latency is repeatable, not identical (section 2).
- **Workflow:** each phase is done as one or more task folders in `.docs/works/`: spec, design and plan, each approved by the author, then code (`.claude/README.md`).

---

## 1. Goal, questions and hypotheses

**Goal.** Make the "For You" feed personal by using the follow graph and community membership. Show by measurement that it helps, mostly for new users.

**RQ1.** Does adding social-graph signals (follow trust and community affinity) to the ranking improve the "For You" feed over the current heuristic, especially for users with little history?

**RQ2.** How does the level of social interaction between users change the ranking quality? What is the minimum level where the social signal starts to help?

Hypotheses are frozen before the first test-split run (section 7). If one changes later, add a dated line to the change log at the end.

- **H1 (RQ1).** For users with 0–4 earlier interactions, the hybrid has higher NDCG@10 than BL2. It passes if the paired 95% confidence interval of the difference is above 0 after Holm correction. Two co-primary tests, each with this pass rule and each reported on its own. Test 1 is on synthetic data: the middle cell of world W2 (section 7), size M. The other two W2 cells are reported as a sweep. Test 2 is on real data: Digg 2009 (P4), if its pool at the cut time T keeps enough users with 0–4 earlier interactions (P2 checks this).
- **H2 (RQ2).** The gain over BL2 grows with social density (number of followees, amount of friend engagement in the pool). It is about zero when the user follows nobody and has no community.
- **H0 (sanity).** In the null world W0 (no social influence), H-follow (the hybrid with β = 0, at the α chosen on the middle W2 cell) must not beat BL2. Follows are random in W0, so a win means a bug or a leak. Stop and fix before any other result is used. The full hybrid is not the gate. Its community term counts the user's earlier positives in a community, and in the generator a community is a topic, so the term carries topic interest even in W0. This was found on the validation split on 2026-11-11, before any test-split run. E5 reports H − BL2 on W0 as this topic signal.

- **H3 (RQ1, round 2, phase P11).** For users with 0–4 earlier interactions, the strong base with the Social Boost (`B+boost`) has higher NDCG@10 than the strong base alone. The strong base is the best of BL2, BL4, BL5 and Time-decay on the validation split; none of the four uses the follow graph. Two tests, each judged on its own: `bluesky2023`, and world S1 of synthetic v2 with its five seeds joined. H3 passes on a test when the Holm-adjusted p is below 0.05 and the 95% paired interval is above 0; on S1 the gain must also be above 0 in each of the five seeds. The formulas were fixed by the supervisor's feedback before the reach on Bluesky was counted, but that count was seen before H3 was written.

If H1, H2 or H3 fails, the thesis reports it as it is. A negative result with a clean protocol is still a valid result.

---

## 2. Determinism contract

**Class D: byte-identical.** Datasets, features, rankings, metrics, statistics and the data behind every table and figure. Each output file has a SHA-256 hash in one `manifest.json`. A re-run must give the same hashes.

**Class R: repeatable.** Latency, throughput and similar timing numbers. They depend on the clock and the machine, so they cannot be identical. We fix the data, the load and the environment, run N times, and report the median with a 95% confidence interval. The thesis says "repeatable", never "identical", for these numbers.

Rules for Class D:
- **No wall clock.** Every scorer takes `asOf` as an argument. `Date.now()` and `Math.random()` are not allowed in `packages/ranking/` or `eval/` (a grep test checks this, and the harness hook reports it after each edit).
- **One seeded PRNG.** `rng(masterSeed, stageName)` returns an sfc32 generator seeded from `sha256("<masterSeed>:<stageName>")`. Each stage has its own stream, so adding a stage never changes the others. We do not reuse `mulberry32` from `seed.ts`: it has only 32 bits of state, and its author recommends other generators [26].
- **Integer scores.** Scores are fixed-point integers, like the current `Math.floor(score * 100)` in `computeExploreScoreFixed` (`posts.service.ts`). Sums run in a fixed order (sorted by id).
- **Total tie-break.** Sort by `(scoreFixed desc, postId desc)`. No ranking depends on database row order.

More rules for Class D:
- **Explicit data.** Generated data has explicit IDs (including user IDs, not `cuid()`) and integer timestamps counted from a fixed base epoch.
- **Canonical files.** CSV, UTF-8, LF line endings, sorted rows, fixed column order, metrics printed with 6 decimals.
- **Pinned environment.** Docker images by digest, `npm ci`, `.nvmrc` and `engines`. The Node version goes into the manifest, because `Math.log2` and `Math.pow` can differ between engines.
- **No cache, no HTTP.** The evaluation reads data directly. It never goes through Redis, the throttler or the API.

These rules follow common advice for reproducible computing: record seeds and exact versions, and script every step [27].

---

## 3. Where we start

These facts were checked in the code on 2026-10-22, after the bug sweep (Bugs Report §5: 14 findings fixed). Line numbers moved during the sweep, so this plan names functions instead.

**Feed code**
- The "For You" feed (no `feed` param, logged in) shows posts from you and your followees, newest first, with no community posts (`findAll` in `posts.service.ts`). It is not the same for everyone, and a new user with no follows sees only their own posts. `Thesis_Orientation.md` describes it as the same for everyone; that is not exact.
- Explore uses `Date.now()` for its 7-day window and for post age (Bugs Report T4). The same query gives different results tomorrow, so it cannot be replayed at a past time.
- Community posts are excluded from both home and Explore (`communityId: null`). Community affinity cannot work until they enter the candidate pool.

**Data**
- Every event table has a `createdAt` column (`Like`, `Follow`, `CommunityMember`, `Comment`, `Post`, `SavedPosts`), so features can be computed as of a past time. But unlike, unfollow and leaving a community are hard deletes, so the live database loses history. Only generated data has the full history.
- `Like`, `Follow` and `SavedPosts` had no unique constraint, and the clean seed had duplicates (T6, fixed on 2026-12-31, §9). Generated data has none.
- `seed.ts` is not deterministic (the admin id is a `cuid()`, bcrypt salts are random, a batch shares one timestamp, no `orderBy` before the PRNG picks). `humans_v1` has 0 follows and 0 likes. Neither can be used for evaluation.
- `User.followers` in the Prisma schema counts the accounts a user **follows**, not their followers. Always query the `Follow` table directly.
- `Thesis_Orientation.md` (step 1 of Hướng A) says: with no real users, simulate the interactions with a Pareto distribution (20% of users make 80% of the actions). The generator in P3 does exactly that, so the data choice follows the Orientation.

**Tooling**
- The root `workspaces` list is `apps/*` and `packages/*`. A new top-level `eval/` folder is not a workspace until it is added there. The backend does not depend on any workspace package yet. *(Done 2026-11-02: `eval` was added to the workspaces in P3.)*
- Node is v22.14.0 on the author's Mac and `node:20-alpine` in Docker. There is no `.nvmrc`. *(Fixed 2026-10-28 in P0: Node v22.23.4 is pinned in `.nvmrc` and in both Dockerfiles.)*
- `docs/planning/k6_results.json` did not come from the current k6 script. Its 71% failed requests match the old limit of 120 requests per minute, which was raised to 1000 in commit `6f7b884` (`app.module.ts:28`). The limit is counted per route per IP (N6). The file does not store status codes, so this is the likely cause, not a proven one. Pre-thesis chapter 5 reports under 1% errors, which contradicts that file.

---

## 4. Phase plan

The phases are in dependency order. Each phase becomes one or more tasks (column "Tasks", started with `/task` or `/bugfix`). A phase is done when its "Done when" passes. ★ marks a supervisor checkpoint: send the result and wait for the answer before the next phase depends on it.

**Status marks.** ✅ done (its "Done when" passes). 🟡 every output is written, but the "Done when" waits for someone else. ⬜ not started. ▶ next to start. "Late" means the planned end date in `.docs/implementation-plan.md` §5 has passed. A ✅ next to a task name means that task folder is closed. Last updated: 2026-11-19.

| Status | Phase | Output | Done when | Tasks |
|---|---|---|---|---|
| ✅ 10-28 | P0 Baseline freeze | Node pinned, image digests | A clean clone passes install, migrate, seed, typecheck | `p0-baseline-freeze` ✅ |
| 🟡 waits for the supervisor | P1 Literature, RQ and data lock ★ | `literature.md`, `datasets.md`, one-page note, Chapter 2 survey | The supervisor confirms the RQs, the data and the design decisions | `p1-literature` ✅, `p1-dataset-selection` ✅, `p1-supervisor-note` ✅, `p1-related-work` ✅ |
| ✅ 10-28 | P2 Implementation blueprint | `implementation-plan.md` | The author approves it, and it names every later task | `p2-implementation-blueprint` ✅ |
| ✅ 11-10 | P3 Synthetic generator | `eval/` workspace, worlds W0–W2, loader | Two runs give the same hashes | `p3-synthetic-generator` ✅, `p3-postgres-loader` ✅ |
| ✅ 11-02 | P4 Public dataset adapter (Digg 2009) | The P1 dataset in the canonical format | The adapter output hash is stable | `p4-digg-adapter` ✅ |
| ✅ 11-02 (★ note ready to send) | P5 Ranking package and harness ★ | `packages/ranking`, harness, baseline table | Golden, leakage and double-run tests pass | `p5-ranking-package` ✅, `p5-eval-harness` ✅ |
| ✅ 11-10 | P6 Social feed in the app | `algo` param, `asOf` flag, feed toggle | Live order equals harness order | `p6-social-feed` ✅ |
| ✅ 11-12 (★ note ready to send) | P7 Experiments ★ | E1–E8 tables and figure data | Hash check against the manifest | `p7-offline-experiments` ✅, `p7-cost-benchmark` ✅, `p7-hive-check` ✅ (gate failed) |
| ✅ 11-19 (tag proposed) | P8 Repro package and freeze | `npm run thesis:repro`, tag | One command rebuilds everything | `p8-repro` ✅ |
| ▶ next | P9 Writing ★ | Thesis chapters | Every number comes from a CSV | `p9-report-macros` ✅, `p9-figure-data` ✅, `p9-bug-quick-wins`; the diagrams are drawn by hand (no task); the chapters are drafted outside tasks (`.docs/implementation-plan.md` §5, rows 12–27) |
| ⬜ | P10 Defense package | Slides, demo script, final checks | Slides and demo are ready, checks are clean | `p10-demo-sweep`, `p10-demo-script`, `p10-final-checks`, `p10-security-fixes` (shared server only), `p10-defense-package` (rows 21–31) |
| ✅ | P11 Round 2 ★ | Why V1 fails (E9), a strong base (E10), Hybrid V2 (E11, E12), when it helps (E13), a fresh test (E14) | The confirmatory test runs once after lock 2, two runs give the same hashes, the supervisor has the report | `p11-round2-dataset-v2` |

The Tasks column comes from the P2 blueprint. Its task list (`.docs/implementation-plan.md` §5) gives the order, the dependencies, a day budget per task and a trigger date for each cut of §8.

### P0: Baseline freeze

**Already done.** The tag `v1-prethesis` on `6f7b884`. `CLAUDE.md` and `.docs/` are committed on `test-app`, the single working branch.

**Do.** Pin Node 22, the same as the Docker image, with `.nvmrc` and `engines`. Node 22, not Node 20: Node 20 reached end of life on 2026-04-30, and Node 22 is supported until 2027-04-30. A clean clone runs the Docker image, and the manifest records the Node version, so local runs must use the same version. Run the backend tests and the harness tests on Node 22. Pin `postgres:16-alpine`, `redis:7-alpine` and `node:22-alpine` (both Dockerfiles) by digest. The four pre-thesis text corrections stay listed in Bugs Report §7 and are fixed in the new thesis text (open item 5). Fast-forwarding `main` to `test-app` needs the author's approval.

**Done when.** A clean clone passes `npm ci`, `prisma migrate deploy`, the seed and `npm run typecheck` on Node 22.

**Status (2026-10-28, done).** Task `p0-baseline-freeze`. Node v22.23.4 (npm 10.9.9) in `.nvmrc`, `engines.node` `>=22 <23` in the root `package.json`, and `.npmrc` with `engine-strict=true` (a Node 24 `npm ci` stops with `EBADENGINE`). Digests taken 2026-10-28, all multi-platform indexes: `node:22-alpine@sha256:fe4f6d74…9914`, `docker/dockerfile:1.7@sha256:a57df69d…a33e`, `postgres:16-alpine@sha256:721873c3…80ea`, `redis:7-alpine@sha256:858f009f…3499`. The clean clone passed with 18 migrations (not 19), and the full Docker stack serves. The checks are `check_pins.sh` and `check_clean_clone.sh` in the task folder.

### P1: Literature, RQ and data lock ★

P1 does more than collect citations: every paper either decides something in our design or is cited in Chapter 2. It has five steps.

**Step 1: map the field** (task `p1-literature`). Skim every reference in §10: the abstract, the method, and how it was evaluated. Search for recent work (2022 or later) on social recommendation, cold start and feed ranking (done on 2026-10-24: §10 now has 12 recent references, [31] to [42]; the closest work and the search log are in `.docs/literature.md` §7). Write a few lines per paper in `.docs/literature.md`: what it says, what it means for us, and where Chapter 2 cites it. Correct the DiffNet title: the paper is "A Neural Influence Diffusion Model for Social Recommendation" [3]; DiffNet is the model name.

**Step 2: dataset selection** (task `p1-dataset-selection`). Choose the public dataset before P3 and P4 depend on it. Score each candidate against four criteria, which come from what the method needs (sections 5 and 6):
- **Social graph:** directed follows between users, ideally with timestamps. Without them, future follows leak into the past.
- **Interactions:** positive actions (like, vote, favorite) with timestamps, on items authored by users in the same graph. The author term needs `author(p)`.
- **Communities:** group membership, for the community term.
- **Practical:** terms of use that allow thesis use, the data still downloadable, and a size that runs on a laptop.

Candidates to check: Digg 2009 [20], Epinions and Ciao [19], the Flickr favorites data, and a Weibo retweet dataset. They were checked on 2026-10-26 and 2026-10-27: Digg 2009 is the main real set and Flickr WWW 2009 is the second one (`.docs/datasets.md`). The output is `.docs/datasets.md`: the candidate table, the decision, what each dataset can and cannot test, and calibration targets for the generator (activity skew, follower and followee distributions, interactions per user), each with its source. If no candidate meets the first two criteria, P4 is dropped and the thesis uses synthetic data only (§8).

**Step 3: answer the design questions** (task `p1-literature`). Each question gets a decision in `.docs/literature.md`: the question, the options, the evidence, and our choice. They include the three choices in §6, so P5 starts from decisions, not open questions.

| Design question | Papers | What it decides |
|---|---|---|
| How much should a follow count (trust), and should it fade over time? | RealGraph [5], Twitter [6][7], SoRec [2], SocialMF [8] | The trust formula (§6) |
| How do we help users with no history yet? | Sedhain [9], Tang [1] | The prior `m` and its form (§6) |
| Is community membership a useful signal, and in what form? | Orkut communities [10] | The community term (§6) |
| Should influence reach friends of friends (2 hops)? | DiffNet [3], SocialMF [8], Sharma [4] | 1 hop or 2, and the Chapter 2 argument for the choice |
| Are the baselines strong enough? | Ferrari Dacrema [25], Reddit [11], Hacker News [12] | BL4, BL5 and BL6 (§5) |
| How do we split and measure without bias? | Meng [13], Ji [14], Krichene [15], Cañamares [16], Ge [17], McSherry [18] | The protocol (§5) |
| How do we show the result is not built into the data? | Anagnostopoulos [23], Chaney [24] | Worlds W0 and W1, the shuffle test (P3, E5) |

**Step 4: lock the decisions ★** (task `p1-supervisor-note`). Write the one-page note from the Orientation's week-0 checklist: direction A and why, the new contribution C2, the metrics. Add the data choice from `.docs/datasets.md` (synthetic worlds, as the Orientation allows when there are no real users, plus Digg 2009 (P4, last in the cut order of §8)), the design decisions from Step 3, and the scope cuts in §9. The supervisor confirms them all at once.

**Step 5: write the survey** (task `p1-related-work`). The Orientation asks for a 3–4 page survey. It becomes the core of Chapter 2.

**Status (2026-10-27).** The task `p1-literature` is done: Steps 1 and 3, in `.docs/literature.md` (44 references, decisions D1 to D7, 10 claims, and proposed changes PC1 to PC10). Step 2 is done: the tasks `p1-dataset-selection` (2026-10-26) and `p1-digg-archive-check` (2026-10-27) are in `.docs/datasets.md`. The two Digg zips were opened from the Internet Archive and read in full. Digg 2009 is the main real set and Flickr WWW 2009 is the second one. On 2026-10-27 the author applied P-B, P-D and the P4 sentence, and did not apply P-C (version 0.9). Step 4 is written (the note is `.docs/supervisor-note.md`, with a Vietnamese copy at the end) and waits for the supervisor. Step 5 is written (`.docs/related-work.md`, task `p1-related-work`, 2026-10-27). The author decided the proposed changes PC2 to PC10 on 2026-10-24 (version 0.7). The open points are in §11, item 6.

**Who reads what.** The author deep-reads the core papers, because the committee will ask the author about them: Tang [1], SoRec [2], RealGraph [5], Sedhain [9], and Krichene and Rendle [15]. Claude prepares the notes on the others, searches for recent work, and checks every reference. RealGraph [5] and the Twitter blog [7] are now verified in full text (task `p1-literature`, notes in `.docs/literature.md`). The blog [7] was read through an Internet Archive copy. The full texts of [1], [2], [8], [9], [16], [21], [23] and [28] are still missing. Until they are read, cite [21] (the test comparison) and [23] (the timestamp shuffle) by name only, and do not describe what they found.

**Done when.** The supervisor confirms RQ1, RQ2, the data choice and the design decisions. Every design question has an answer with evidence. Every reference cited in Chapter 2 is marked "verified" in §10.

### P2: Implementation blueprint

The super plan says what we build and in what order. The blueprint says how the pieces fit together in the code. It comes after P1 because it needs the P1 decisions (the dataset, the trust formula, `m`). It is one file, `.docs/implementation-plan.md`, written as the task `p2-implementation-blueprint` and approved by the author like any task. Every later task's spec links to the part of the blueprint it implements.

**Do.** The blueprint has four parts:
- **Module map.** The folders and packages: `eval/` (generator, adapter, loader, harness, report), `packages/ranking` (scorers, `buildPool`, baselines), the backend module and the frontend toggle. It says which may import which: `eval` and the backend import `packages/ranking`, and nothing imports `eval`.
- **Data contracts.** Everything two or more tasks share: the canonical CSV files (users, follows, communities, memberships, posts, interactions) with their columns, types, ID rules and sort order; the `manifest.json` format; the signatures of `buildPool`, the as-of feature functions and the scorers; the results CSVs; the macro names.
- **Measurement plan.** For each experiment E1–E7: the input data, the methods, the metrics, the output file, and the thesis table or figure it feeds. One table links RQ → hypothesis → experiment → table → chapter.
- **Task list.** Every task folder for P3–P10, with its scope, its order and what it depends on. Each later `/task` starts from its row.

**Rule.** If two tasks touch something, it goes in the blueprint. If only one task touches it, it stays in that task's `design.md`. This keeps the blueprint short.

**Done when.** The author approves the blueprint. Every hand-off has a contract: generator → loader, generator and adapter → harness, `packages/ranking` → backend, harness → report → macros. Every later task has a row in the task list.

**Status (2026-10-28).** Written as `.docs/implementation-plan.md` version 1.0 (task `p2-implementation-blueprint`). It also sets the rule for the cut time T and the Holm families (open item 6). The T rule was checked on the Digg files: at the chosen share, 20,644 test users in the history bucket 0–4 keep their test post in the pool, above the threshold of 100 that was fixed before the count. The reading of H1 in its §3.4 waits for the author's confirmation.

### P3: Synthetic generator

**Do.** Decide D1 first (Bugs Report §4), because it decides who can post into a community. Create the `eval/` workspace (`@breadit/eval`) and add `eval` to the root `workspaces`. Write a versioned config `eval/config/synthetic-v1.json`. The generator is one of two main sources (see "Data" at the top). It is the only source for W0, the influence sweep W2 and the community term. Calibrate its parameters to the targets in `.docs/datasets.md` where they exist, and say in the config which values are calibrated and which are chosen. The targets are: followees per user, followers per user, activity skew (the share of actions made by the top 20% of users), and votes per user. They are computed from the Digg files (`.docs/datasets.md` section 6a). The numbers stay in that file and are not copied here. The generator has five stages, each with its own PRNG stream: users (with hidden interests and Pareto activity, about 20% of users make 80% of actions), follow graph, communities and memberships, posts, interactions. It writes canonical CSV and a `manifest.json`. The generator does not run the feed, so interactions never depend on a ranking and there is no feedback loop in the data [24].

Three worlds, so a reader can see the result is not built into the data:
- **W0, null.** Interactions depend on interests only. Follows and memberships carry no influence.
- **W1, latent homophily.** Follows and interactions both come from shared interests. Still no influence.
- **W2, influence sweep.** Three cells: low, middle and high social influence, at the middle homophily strength (section 7).

Two sizes: S and M (section 7).

A loader writes the same data into Postgres with explicit IDs, so the live app can run on it (P6 parity test, P10 demo). The loader has a demo-only `--rebase-to` option that shifts timestamps to today. Experiments never use it.

**Done when.** Generating twice gives identical manifests. Loading twice gives identical canonical table hashes.

**Status (2026-11-02).** Task `p3-synthetic-generator` is done (`.docs/works/2026-11-02-p3-synthetic-generator/`). The `eval/` workspace builds the eight datasets that `.docs/implementation-plan.md` §4 uses, and two runs give identical manifests. `synthetic-v1.json` is frozen (§7). For `syn-W2M-M`, every calibrated value is within its tolerance of the Digg targets, the social lift rises from W0 to W2H, and at `q` = 0.8 the history bucket 0–4 keeps 174 test users (59 of them in bucket 0). The numbers are in the task's `check_output.txt`. Task `p3-postgres-loader` is still open, so P3 is not done.

**Status (2026-11-10, done).** Task `p3-postgres-loader` (`.docs/works/2026-11-10-p3-postgres-loader/`). `npm run load -w @breadit/eval -- <datasetId>` writes a synthetic dataset into its own Postgres schema `eval_load` (never `public`) with explicit ids, in one transaction, in about 3 s for `syn-W2M-M`. `npm run load:check` reads it back. For `syn-W2M-M` the six files have the same SHA-256 as the dataset manifest, in two loads and after a `--rebase-to` load, so loading twice gives identical canonical table hashes. The `public` row counts did not change. A loaded user can sign in, and the app creates new posts after a load. Repost events become `Post` rows with `rePostId`, so the P6 candidate query must leave them out (`.docs/implementation-plan.md` §2.5). P3 is done.

### P4: Public dataset adapter (Digg 2009)

**Do.** Convert Digg 2009 [20], the dataset chosen in P1 (`.docs/datasets.md`). It has dated votes and a directed follower graph, so it looks like a feed. P4 is a planned phase, not an optional extra: Digg is co-primary with the synthetic data for RQ1 and the follow term. Raw files are downloaded by hand, stay out of git, and are recorded with source URL and SHA-256. The original Digg host is dead, so the two zips come from the Internet Archive copy of 2013-08-26. They are password protected, and the Digg page gives the password. Check the terms of use before download. The page states a use rule, not a license text: the data is "made available to the community for research purposes only", and users are asked to cite Hogg and Lerman (2012) [50]. The license question goes to the supervisor note. The adapter converts the data to the same CSV format as P3. Digg has no community membership, so the community term is tested on synthetic data only. The Digg limits are: 3,553 stories, one month, only front-page stories, and only about 59% of the voters are in the friend table. The Digg follower graph has dates (checked on the full file, `.docs/datasets.md` section 4). Each link has a Unix `friend_date` on the same clock as `vote_date`. Only 1,670 of the 1,731,658 links have the value 0, which means unknown. The adapter keeps every dated link with its date, and a link counts for a test item only when it is dated before that item's test time (`AsOf`, `.docs/implementation-plan.md` §2.6), so no later follow leaks into the past. Report these limits: the graph is one crawl from July 2009 (a follow removed before the crawl is missing), about 41% of the voters are not in the friend table and have no follows, and the 1,670 undated links are dropped (decided in P4).

**Gate.** Digg must be converted before the P5 baseline table is made. If the conversion fails, drop this phase and state "no public dataset" as a limitation (§8).

**Done when.** The adapter output hash is stable and a table of users, items and edges is printed.

**Status (2026-11-02, done).** Task `p4-digg-adapter` (`.docs/works/2026-11-02-p4-digg-adapter/`). `npm run adapt:digg -w @breadit/eval` reads the two zips in memory (SHA-256 checked first, nothing extracted) and writes `eval/data/digg2009/`. Choices, the same as the P2 count: a repeated vote keeps the earliest, a story's author is its first voter, links with date 0 and self-links are dropped, no reverse link for `mutual`, Digg's own ids. Output: 336,047 users, 3,553 stories, 3,007,345 likes, 1,729,983 follows. Two runs give the same files. At `q` = 0.8 the bucket table equals `.docs/implementation-plan.md` §3.7 in every number (T = 1246068297, 20,644 kept test users in bucket 0–4). Details in the task's `check_output.txt`.

### P5: Ranking package and evaluation harness ★

**Do, part 1: `packages/ranking` (`@breadit/ranking`).** Pure code: no Nest, Prisma or Redis imports. Move `computeExploreScoreFixed` from `posts.service.ts` into it and make the backend import it, so BL2 in the evaluation is the production code. Add the baselines BL0–BL6, with a grid for BL2t, BL4 and BL5 (section 5), the hybrid (section 6) and the shared `buildPool` (section 5). The author cap `applyExploreDiversity` is a page-level filter and stays in Explore. The harness determinism check and rule (`.claude/hooks/lib.cjs`, `.claude/rules/determinism.md`) already cover `packages/ranking/`.

**Do, part 2: the harness.** Build the protocol in section 5 in `eval/src/` (`harness`, `metrics`, `stats`, `report`). Baselines are pure functions that take the same pool. Statistics are written in TypeScript, then cross-checked once against scipy on a small fixture. The fixture result is committed.

**Status (2026-11-02, part 1 done).** Task `p5-ranking-package` (`.docs/works/2026-11-02-p5-ranking-package/`). `@breadit/ranking` holds the `AsOf` rule, the feature builders, `buildPool`, the 13 method ids (BL0–BL6, BL2t, H and four ablations) and `rankPool`, with 82 unit tests. Each method is checked against scores computed by hand, and `buildPool` agrees with the P3 pool rule on random fixtures. BL5 is the log of the HN score, so the frozen score unit stays. The backend's Explore imports `computeExploreScoreFixed` from the package, so BL2 is the production code; Explore's results are unchanged. The grids, W_L/N_L and T are frozen in `p5-eval-harness`.

**First output ★.** A baseline table (BL0–BL5, validation split, W0, W1 and W2 at size S) goes to the supervisor before tuning starts.

**Status (2026-11-02, part 2 done, P5 done).** Task `p5-eval-harness` (`.docs/works/2026-11-02-p5-eval-harness/`). The harness (`npm run harness -w @breadit/eval -- <runId>`) runs a committed run config through the split, `@breadit/ranking`, the metrics and the statistics. The three P5 tests pass: golden (a hand-checked dataset gives the committed CSV files), leakage (changing or deleting every later event leaves a user's rows unchanged) and double run (byte-identical files). The statistics match scipy 1.16.3 (exact permutation p equal; bootstrap CI within tolerance). T for all nine datasets equals §7, and the test-split item counts equal the P3 and P4 bucket tables. The baseline table ★ is `.docs/results/p5-baseline/`, with the note for the supervisor in the task folder (`baseline-note.md`). A validation run of BL2 and H on `digg2009` takes 78 s and 1.2 GB. The test split was not run.

**Done when.** Three tests pass. (1) Golden: a tiny committed dataset gives a committed CSV. (2) Leakage: change or delete every event after `t_u` for a user, and that user's ranking must not change. (3) Double run: two full runs give equal hashes.

### P6: Social feed in the app

**Do.** Add a thin Nest service and module that load data (reusing `BlockService.getAllBlockedPeerIds`, and reading follows and memberships with their times, because the cached `getFolloweesIds` and `getCommunityIds` hold no times; decided in task `p6-social-feed`) and call `packages/ranking`. The live pool uses the shared `buildPool`: it lets approved community posts in (`isApproved = true`, Bugs Report R2) and counts distinct followees (T6 was still open then; fixed on 2026-12-31, §9). A community ban must clear the cached community list (B6), because the Communities feed reads `getCommunityIds`.

Add a feed option `algo` with values `chrono`, `engagement` and `social`. It goes through `posts.controller.ts` into `findAll` and into the cache key. The default behavior of "For You" stays unchanged until the experiments are done. The default `algo` comes from an env variable; when it is not set, "For You" behaves as today. So the default feed rule (P7) changes only configuration, not code. The frontend changes are in `app/(board)/page.tsx` (whitelist), `Feed.tsx` and `InfiniteFeed.tsx` (query key). A test-only `asOf` query parameter is enabled by an env flag and never in production (T4).

The `reasons` list per post is cut in v0.2. The score's three terms are still interpretable, but the thesis does not claim explanations shown to users.

**Done when.** A parity test passes. For 100 sampled (user, `asOf`) pairs on the P3 dataset loaded into Postgres, the live endpoint returns the same order as the harness. The test runs with `REDIS_HTTP_CACHE_ENABLED=false`.

**Status (2026-11-10, done).** Task `p6-social-feed` (`.docs/works/2026-11-10-p6-social-feed/`).
- **Feed.** `apps/backend/src/feed/` (`FeedService.rank`) loads plain arrays and calls the package. `GET /api/posts?algo=` takes `chrono` (BL0), `engagement` (BL2) or `social` (H) on the logged-in For You. The cursor `t:score:id` ranks every page at the same time.
- **Config.** `FEED_DEFAULT_ALGO` sets the default; unset keeps today's For You. The test-only `asOf` needs `FEED_ASOF_ENABLED=true`, and the backend refuses that flag in production. α and β of `social` are placeholders (1 and 1) in `feed/feed.constants.ts` until P7; P8 writes the tuned values there. Done on 2026-11-18 (task `p8-repro`): α = β = 1024, see the P8 status.
- **Bugs.** Explore uses one time per request (T4). B6, T3 and the D1 rule are fixed, and pending posts stay out of the pool (R2).
- **Parity.** `npm run parity -w @breadit/eval` drew 100 pairs of `syn-W2M-M` (25 per history bucket) and committed the harness orders in `.docs/results/p6-parity/`. Two runs were byte-identical. `npm run test:parity -w @breadit/backend` on `eval_load` gives 300 of 300 full orders at the feed module and 300 of 300 first two pages over HTTP, in about 34 s.
- **Toggle.** The frontend toggle was checked in Chrome.

P6 is done.

### P7: Experiments ★

Run each experiment once on the frozen config. Do not look at test results while tuning.

| ID | Question | Output |
|---|---|---|
| E1 | How do all methods compare? | Methods × datasets × K × metrics |
| E2 | Does the hybrid help cold-start users? (RQ1) | Results by history bucket |
| E3 | Where does the social signal start to help? (RQ2) | Gain against social density and against own history |
| E4 | Which term matters? | Ablations: follow-only, community-only, author term, engager term, `m` |
| E5 | Is the result built into the data? | W0 null world, the three W2 cells, timestamp shuffle (it follows the shuffle test of [23], here inside each post) |
| E6 | Do ties change the result? | Rerun with reversed tie-break |
| E7 | What does the new feed cost? (Class R) | Latency and query count for `chrono`, `engagement`, `social` |
| E8 | Does the pool size change the result? | Main comparison again with the larger pool (W_L, N_L): H, BL2 and the baseline with the highest validation NDCG@10; world M, K = 10 |

E7 uses k6 with a fixed seed and a fixed load profile, on size M. Run 5 times, drop the first run as warm-up, and report the median with a bootstrap confidence interval. The throttle limit in `app.module.ts:28` must become an env variable so the benchmark can raise it (N6). A run counts only if `http_req_failed` is 0. This gate would have caught the 71% failures in the pre-thesis data. Also count the Prisma queries per request. That number is deterministic.

**Default feed rule.** The thesis starts from the Orientation's Gap 1: "For You" is not personalized. After P7, the default "For You" becomes `social` if H1 passes on both co-primary tests and the H0 gate passes. Otherwise the default stays as today, and Chapter 7 says why. P8 applies the result. The supervisor confirms this rule with the P7 results (§11, item 7).

**Hive side check (optional, gated, added 2026-11-10).** Digg has no communities, so the community term and its prior for cold users are tested only on synthetic data. Hive is the only real candidate found that has the three things this needs: posts tagged with a community, votes with a time, and memberships with a join date (checked on the public API). SoChainDB publishes Hive data from 2020-03-27 to 2022-07-04 on BigQuery under CC BY-SA 4.0 (https://github.com/SOCHAINDB/hive-db). The other candidates fail: the Flickr photo file has no group column, and we found no membership list for Reddit votes or Farcaster. Meetup was not checked, because Kaggle returned 403.

- **Role.** Side evidence only. It is not in family F1, and it does not change H1, the H0 gate or the default feed rule. A bad result is reported too.
- **Method.** H-comm against BL2 only. So real data still does not test the follow and community terms together.
- **Gate.** At most half a day, and only if `p7-offline-experiments` closes on time (11-13). It passes only if BigQuery runs and bucket 0–4 keeps at least 100 test users with a membership (the threshold of `.docs/implementation-plan.md` §3.2). If it fails, stop: Hive goes to future work, with what was checked.
- **If the gate passes.** This changes decision Q2 of 2026-10-26 (`.docs/datasets.md` §7: the community term on synthetic data only). Add a line to the change log here and tell the supervisor (§11, item 8).
- **Status (2026-11-12): gate failed.** Task `p7-hive-check` (`.docs/works/2026-11-12-p7-hive-check/gate.md`). BigQuery did not run: from a sandbox project, both the table list and a data table of `steemit-307308.hive_zurich` gave `Access Denied` (`bigquery.tables.getData`), so the dataset is no longer readable from outside. HiveSQL, the other source, is paid (registration 1 HBD, then 5 HBD a day) and keeps follows and community subscriptions only as current state, with no join time, so the as-of rule cannot use them. Hive goes to future work. Decision Q2 stays: the community term is tested on synthetic data only.

**Status (2026-11-12, tasks 9 and 10 done).** Task `p7-offline-experiments` (`.docs/works/2026-11-11-p7-offline-experiments/`).
- **Before the test split** (0.25): the H0 gate moved to H-follow and the grids were widened. The tuning ran twice on validation, `freeze` wrote the ten test configs, and the author approved them. The test split ran once.
- **H0 gate:** passes. H-follow − BL2 on W0 is 0.001 (NDCG@10, CI −0.004 to 0.006).
- **H1:** fails on both co-primary tests: `syn-W2M-M` +0.023 (Holm p 0.680) and `digg2009` +0.0001 (Holm p 0.335). By the default feed rule, "For You" stays as it is today; P8 applies this.
- **Other results.** On `syn-W2M-M`, H is about 6 times BL2 over all users, mostly from the community term and for users with a long history. On `digg2009` the social terms change almost nothing, and BL4 and BL5 are about 8 times BL2. The tables are in `.docs/results/p7-report/results.md`, and the note for the supervisor is `results-note.md` in the task folder.
- **Double run:** every P7 run and the report, made again from empty folders, gave byte-identical files and manifests (`run_output.txt` of the task, Step 11). So the P7 "Done when" (hash check against the manifest) passes for task 9.
- **E7 (task 10, `p7-cost-benchmark`):** done. Page 1 takes a median of 36.9 ms (`chrono`), 36.3 ms (`engagement`) and 38.1 ms (`social`), with about 19.6 to 19.7 Prisma queries per request, on one machine with the page cache off. The intervals overlap. N6 is fixed (`THROTTLE_LIMIT`). The files are in `.docs/results/p7-e7/` and the macros `eSeven*` in `.docs/results/p7-report/`.
- **E7 rerun (2026-11-18, task `p8-repro`).** The first E7 measured the placeholder weights (α = β = 1). It was run again, once, with the tuned weights the app now uses. Medians: 35.9 ms (`chrono`), 35.9 ms (`engagement`) and 35.8 ms (`social`); queries per request 19.65, 19.63 and 19.70; 15 runs, 0 failed requests. The intervals still overlap. The machine was not quiet (load average 3.4 at the start). The files and the `eSeven*` macros above now hold these numbers; only the E7 lines of the report changed.

### P8: Repro package and freeze

**Do.** Set the default `algo` by the default feed rule (P7). Add `npm run thesis:repro`. It needs `npm ci` and Docker db and redis. It generates the datasets, runs the Digg adapter (P4, unless the cut order of §8 dropped it), runs all experiments, writes the tables and macros, and compares every hash with `.docs/results/manifest.json`. It fails on any difference. Tag the result `v2-thesis-experiments` (the author approves the tag).

**Status (2026-11-19, done).** Task `p8-repro` (`.docs/works/2026-11-18-p8-repro/`), closed on 2026-11-19. Every step and acceptance item passes; `verify.sh` passes.
- **Default feed.** H1 failed (P7 status), so by the default feed rule "For You" stays as it is today. `FEED_DEFAULT_ALGO` stays empty; no code changed.
- **α and β in the app.** `SOCIAL_PARAMS` is now α = 1024, β = 1024, the `syn-W2M-M` values of the approved config `eval/config/runs/p7-main.json` (Digg got β = 0 only because β has no effect there). A unit test ties the app to that file. 1024 is the top of the §7 grid, so the tuning hit its edge: a point for Chapter 7. The parity sample was drawn again with these values (`pairs.csv` unchanged), and the parity test gives 300 of 300 at the feed module and 300 of 300 over HTTP. E7 was run again (P7 status).
- **`npm run thesis:repro`** (`scripts/repro/thesis-repro.mjs`). It checks first (Node, the Digg zips with their SHA-256, Docker, no uncommitted results) and stops within a second when one is missing. Then it deletes every Class D result and `eval/data/`, rebuilds them (datasets, the 13 harness runs, the parity sample, the live parity test, the report) and compares every hash with the merged manifest. E7 is not rebuilt (Class R). About 3 hours.
- **Merged manifest.** `.docs/results/manifest.json` holds the SHA-256 of the 16 results manifests (`p7-e7` marked Class R, not compared) and of the 9 dataset manifests. `npm run results:manifest -w @breadit/eval` compares the tree with it: today 160 files are equal.
- **The two full runs.** On this machine, `npm run thesis:repro` gave exit 0 in 8,988 s (about 2 h 30 min): 26 of 26 steps ok, and every hash equal (160 files in 16 folders and 9 datasets). After it, `.docs/results/` and `eval/config/runs/` had no change. On a clean clone of `test-app` at `701a1ab` (`npm ci`, then the command), it gave the same result in 8,779 s, and `git status --short` in the clone was empty. The outputs are `repro_output.txt` and `clean_clone_output.txt` in the task folder.
- **Tag.** `v2-thesis-experiments` is proposed on the closing commit of the task (§11, item 4). The author makes it.

**Done when.** The command passes on a clean clone.

### P9: Writing ★

**Do.** Chapter 2 starts in P1. The rest follows the chapter map below. A report script turns the CSVs into LaTeX tables and a `results-macros.tex` file with named numbers (for example `\recallGain`). The text uses the macros and never typed numbers. This removes the pre-thesis problem where the abstract and chapter 5 disagreed. The thesis is written in `.docs/Thesis-Report/`: the school format of the pre-thesis LaTeX (now `docs/Pre-thesis/Latex/`, frozen) with the pre-thesis content removed, the Markdown drafts in `drafts/`, and the macros and tables read from `.docs/results/p7-report/` (set up 2026-11-19). The supervisor reads the full draft (★).

**Chapter map.** The order follows the pre-thesis report (`docs/Pre-thesis/Latex/main_docx.tex`). Check it against the university rules (open item 2).

| # | Chapter | Reused from the pre-thesis | New in the thesis | From |
|---|---|---|---|---|
| 1 | Introduction | Background, problem statement | RQ1, RQ2, contributions C1–C3 | §1, Orientation |
| 2 | Literature Review | Platform architecture (shorter) | Social recommendation, feed ranking heuristics, offline evaluation | P1, §10 |
| 3 | Methodology | Development process (shorter) | The hybrid score, the cold-start curve, the evaluation design (data, protocol, metrics, statistics) | §5, §6, P3 |
| 4 | System Analysis and Design | Use case, activity, sequence and class diagrams, the ERD (checked against the current code and schema) | The sequence of the `algo=social` feed, the ranking package boundary | P6, `docs/System_Architecture.md` |
| 5 | Implementation | Backend, frontend, real-time layer (C1, C3) | `packages/ranking`, the `algo` option, `eval/`, the repro command | P5, P6, P8 |
| 6 | Experiments and Results | — | E1–E8 tables and figures, macros only | P7 |
| 7 | Discussion | — | What the results mean, limitations | P7, §8 |
| 8 | Test Cases and Demonstration | Both chapters, cut to a summary table | The social feed in the demo | P6, P10 |
| 9 | Conclusion and Future Works | Structure | The corrected LightFM sentence, future work from §9 | Bugs Report §7 |

Nine chapters, decided by the author on 2026-11-19: the system analysis and design gets its own chapter. The page budget per chapter (about 95 pages, the limit is 120) is in `.docs/Thesis-Report/drafts/Report Architecture.md`.

**Done when.** Every number in the thesis comes from a CSV.

**Status (2026-11-19).** Task `p9-report-macros` (`.docs/works/2026-11-19-p9-report-macros/`) closed: the report writes 153 macros (85 before), among them the full E1 and E2 rows, the tuning choices, the E5 topic row and three `Full` macros with 6 decimals for the Digg H1 row (gain 0.000117, interval 0.000015 to 0.000225). No result number changed. A full `npm run thesis:repro` run passed again (exit 0, every hash equal, 9,057 s). During that run, commit `17e784f` deleted 81 committed result files by mistake; `eb45165` restores them byte for byte. The tag `v2-thesis-experiments` is proposed on the task's closing commit (§11 item 4). The chapters are drafted in `.docs/Thesis-Report/` (Chapters 1, 3, 6 and 7 have first drafts, Chapter 4 an outline). Task `p9-figure-data` closed the same day: the report also writes `fig-e2-history.csv` and `fig-e5-worlds.csv` (162 files in the merged manifest), so Chapter 6 can draw E2, E3 and E5 from tested files; no result changed.

### P10: Defense package

**Do.** Slides built from the same figures and macros. A demo script on generated data loaded with `--rebase-to`, showing the three `algo` options side by side. Final checks over the thesis and the slides: every number has a macro, every citation is marked "verified" in §10, the abstract matches Chapter 6, a local overlap check against the pre-thesis text and the saved paper extracts, and at most 100 pages. The checks are scripts of task `p10-final-checks` (no new agents). Before the demo: the open bugs a demo shows are fixed (`p9-bug-quick-wins`), and the demo path is swept again (`p10-demo-sweep`). The order of all remaining work, with no dates, is `.docs/implementation-plan.md` §5 rows 12–31 (approved 2026-11-19); the progress check on 2026-11-30 needs Chapters 3 to 7 in PDF and the demo.

**Done when.** The slides and the demo are ready, and the final checks are clean.

### P11: Round 2 ★

Added on 2026-12-30, after the supervisor's feedback of 2026-12-29 on Report Draft 2. The question is: when do social signals add something to a base that is strong enough? Design: `.docs/works/2026-12-30-p11-round2-dataset-v2/design.md`.

**What stays.** The results of round 1, H1, H2 and every frozen value of section 7 above the round-2 rows. Hybrid V2 on `digg2009` and `syn-W2M-M` is exploratory, because their test splits were seen before V2 was designed.

| ID | Question | Data |
|---|---|---|
| E9 | Why does V1 fail? Age, likes, reach of the social signal, candidate recall | `digg2009`, `syn-W2M-M` |
| E10 | Which base is strong? BL2, BL4, BL5, Time-decay, chosen on validation | all |
| E11 | What does the trust of V1 add to that base? | all |
| E12 | What do the Social Boost and Hybrid V2 add to that base? | all |
| E13 | When do they help? Ablations, history groups, followee groups, Topic-only | all |
| E14 | Does it hold on data that was never ranked? | `bluesky2023`, synthetic v2 |

**Data.** `bluesky2023` (real, 2022-11-17 to 2023-03-31, `.docs/datasets.md`) and synthetic v2: six worlds with five seeds each, where a community is not a topic and only one influence changes at a time.

**Status (2026-12-31, done).** Task `p11-round2-dataset-v2`; the report for the supervisor is `docs/Round-2/round2-report.pdf`, the tables are in `.docs/results/p11-report/`. The N0 gate passes. **H3 passes on `bluesky2023`** (group 0–4: 0.138 → 0.390, gain +0.252, 95% interval 0.202 to 0.303, Holm p 0.0003) **and fails on S1** (gain +0.0023, interval 0.0005 to 0.0042, Holm p 0.025, but only four of the five seeds are above 0). On `bluesky2023` the plain following feed BL0 is better than `B+boost` over all users (0.438 against 0.242), and `B+boost` is worse than its base in group 20+ (−0.086). The gain comes from following the author, not from the followees who engaged. On `digg2009` the chosen social weight is 0. The test splits are used now, so a later change to V2 is exploratory. The text of Draft 3 waits for the supervisor.

**Two locks.** Lock 1, before any base or weight is tuned: the data, the seeds, the grids and T. Lock 2, before any test split of the new data: the hypothesis, the groups, the weights and the pass rule.

---

## 5. Evaluation protocol

This protocol is frozen with the config.

**Split.** As-of temporal leave-last-out with full ranking. There are no sampled negatives, because sampled metrics can change which method looks best [15][16]. A user's *test item* is their last positive interaction (like, comment or repost) on a post they had not touched before. A user's *validation item* is their last such positive before the cut time T. One global cut time T separates tuning from testing, as in the global temporal split of [13]: every validation item is before T, and a test item must be after T. A user with no such positive after T has no test item and is left out. The rule that sets T is decided in P2, and its value is frozen in P5 (section 7).

**As-of features.** Every feature for user `u` uses only events strictly before the test time `t_u` (ties broken by event id). This includes engagement counts, post age (`t_u` minus `createdAt`), follows, memberships and trust. This rule is our own design. [14] shows that training on interactions after the test time is a source of leakage.

**Candidate pool.** One shared function `buildPool` (in `packages/ranking`) is used by both the live feed and the harness. The pool holds root posts that are not deleted, are approved, were created before `t_u`, are inside the window W, and are not blocked. It keeps the newest N_max posts. It removes the user's own posts and the user's earlier positives. If the test post is not in the pool, the user is left out. The number of left-out users is reported in total and for each history bucket. Public datasets can override W. E8 runs the main comparison again with a larger pool (W_L and N_L, section 7).

**History buckets.** History is the number of positive events before `t_u`. Buckets: 0, 1–4, 5–19, 20 or more. The Orientation uses "≤5 vs >20" and phases at 0/5/20. Those overlap at 5 and drop users with 6–20 events.

**Metrics.** With one test item at rank `r`: Recall@K equals HitRate@K, so write that in the thesis. NDCG@K is `1/log2(r+1)` if `r ≤ K`, else 0. Coverage@K is the number of distinct posts in any top-K list divided by the number of distinct posts in any pool [17]. K is 5, 10 and 20.

**Methods.** All methods rank the same pool. BL0 is the production "For You": followee posts first, newest first, then the rest newest first. BL1 is plain newest first. BL2 is the production Explore score, as of `t_u`. BL3 is global popularity (likes as of `t_u`).

BL4 and BL5 are two cheap, well-known "hot" formulas, added so the baselines are not weak [25]. BL4 is Reddit "hot" [11] with likes as upvotes and no downvotes. BL5 is Hacker News ranking [12], `(P-1)^0.8 / (T+2)^1.8`, with penalties ignored. BL6 is H-follow with every trust weight set to 1: `engagement + α · ([u follows author(p)] + the number of followees who engaged with p before t)`. It shows what the trust weights add over a plain count. H is the hybrid. H-follow (β = 0) and H-comm (α = 0) are ablations.

**Tuned baselines.** BL4 and BL5 each have one tuned parameter: the time divisor of BL4 (45,000 seconds as published) and the gravity of BL5 (1.8 as published). BL2 stays as the production score. BL2t is BL2 with its age weight tuned (0.25 per hour in production). Each grid contains the published or production value. This is so that the hybrid is not the only tuned method [25].

The Orientation names three baselines. They map like this: its BL1 "Chronological (For You hiện tại)" is our BL0 (production For You) and BL1 (plain newest first); its BL2 "Engagement heuristic" is our BL2; its BL3 "Popularity global" is our BL3.

The author cap in production Explore is a page-level filter. It is not applied in the evaluation, for any method.

**Ties.** Ties are broken by `(scoreFixed desc, postId desc)`. E6 repeats the run with the reversed tie-break. Many ties (BL3 especially) can change metrics [18].

**Statistics.** For each user, take the paired difference against the reference method. Use a paired bootstrap 95% confidence interval (10,000 resamples) and a paired randomization test (10,000 permutations), both with seeded PRNG streams. Correct all p-values with Holm [22] across the family method × K × bucket. Smucker et al. compare significance tests for information retrieval evaluation [21].

**Tuning.** Tune α and β on the validation items only (all before T), using the grid in section 7. Choose by NDCG@10, and break ties by the smaller (α, β) pair. The same rule tunes the one parameter of BL2t, BL4 and BL5 on their grids (section 7), and the α of BL6 on the α grid; ties go to the smaller value. Freeze the choice. Then run the test item once.

---

## 6. The hybrid score

```
H(p, u, t) = engagement(p, t) + α · social(p, u, t) + β · community(p, u, t)

engagement(p, t) = likes + 2·comments + 3·reposts − 0.25·ageHours        (as of t; same code as BL2)

trust(u, f, t)   = (n_uf + m / |F_u|) / (N_u + m)
social(p, u, t)  = [u follows author(p)] · trust(u, author(p), t)
                 + Σ trust(u, f, t)  over followees f who engaged with p before t

community(p, u, t) = (c_u,c(p) + m · [u is member of c(p)] / |M_u|) / (N_u + m)
```

Symbols: `n_uf` is u's earlier positives on f's posts. `N_u` is u's total earlier positives. `F_u` is u's followees at time t (distinct). `c_u,c` is u's earlier positives in community c. `M_u` is u's communities at time t. `m` is the prior strength.

Three design choices, confirmed in P1 (Step 3) with the evidence in `.docs/literature.md`:
- **Smoothing with `m`.** Without it, `trust = n_uf / N_u` is 0/0 for a user with no history, and the follow signal cannot help exactly the users RQ1 is about. The form is the m-estimate [28][29]. Using it for trust and community, and the value of `m`, are my own design. At `N_u = 0` the prior spreads trust equally over followees and communities.
- **Author term.** The Orientation formula sums trust over friends who engaged with the post. A post by a followee that nobody has engaged with yet would get nothing. The author term fixes this. RealGraph gives each directed edge between users a weight that is the predicted probability of a future interaction, learned from past interaction data [5]. Twitter's engineering blog says that Real Graph is the most important component in ranking in-network tweets [7]. In the 2023 open-source release, these scores are inputs (features) for in-network tweets [6]; the code does not show how the ranker weights them. E4 shows what each term adds.
- **Phases become a curve.** With smoothing, the weight of the prior is `m / (N_u + m)`. It falls smoothly as history grows. The three cold-start phases in the Orientation doc become this one curve. Buckets are used only for reporting.

---

## 7. Frozen values

One source of truth. A change needs a new config version and a line in the change log (the author runs `/freeze`). Values marked "freeze at P3/P5" are set before the first test-split run.

| Item | Value | Freeze at |
|---|---|---|
| Master seed | 20261014 | now |
| Base epoch | 2026-01-01T00:00:00Z, timestamps in integer seconds | now |
| Score unit | integer, `floor(score × 100)` | now |
| K | 5, 10, 20 | now |
| History buckets | 0, 1–4, 5–19, ≥20 | now |
| Bootstrap resamples / permutations | 10,000 / 10,000 | now |
| Confidence level / Holm level | 95% / 0.05 | now |
| Prior strength `m` | 5 (E4 tests 0, 2, 5, 10) | P5 |
| α, β grid | 0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1,024 (engagement points per unit); widened 2026-11-11, before any test-split run | P5 |
| Window W / pool cap N_max | 7 days / 2,000 | P5 |
| Cut time T | `q` = 0.8 (rule: `.docs/implementation-plan.md` §3.1). The three S datasets 21393508 and the five M datasets 21412417 (seconds from the base epoch); `digg2009` 1246068297 (Unix seconds). Computed with `cutTime` of `eval/src/checks/buckets.ts`; frozen 2026-11-02 | P5 |
| Larger pool (W_L, N_L) for E8 | 14 days / 4,000; frozen 2026-11-02 | P5 |
| Baseline grids | BL2t age weight 0.0625, 0.125, 0.25, 0.5, 1, 2, 4 per hour (production 0.25); BL4 time divisor 11,250, 22,500, 45,000, 90,000, 180,000, 360,000, 720,000 s (published 45,000); BL5 gravity 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4 (published 1.8); frozen 2026-11-02, widened 2026-11-11 before any test-split run | P5 |
| Dataset sizes | S 200 users, 4k posts · M 1,000 users, 20k posts (E7 uses M) | P3 |
| Synthetic world parameters | in `eval/config/synthetic-v1.json` (SHA-256 `70341fd94eb40d549e8217fb8c39bcb105277afd25cd39d6b178273e5ff48007`, frozen 2026-11-02), calibrated to `.docs/datasets.md` where possible; W2 has three cells: low, middle and high influence at the middle homophily | P3 |
| Primary W2 cell for H1 | the middle cell | P3 |
| k6 runs / load profile | 5 runs, first dropped / one virtual user, 100 requests per run (page 1 of one `algo` for the 100 pairs of `.docs/results/p6-parity/pairs.csv`, in file order, no sleep), page cache off, seed 20261014 (the parity sample's); set 2026-11-12 (task `p7-cost-benchmark`) | P7 |
| Load test profile (`npm run test:load`) | 50 virtual users on 10 accounts (the users of the first 10 pairs of `.docs/results/p6-parity/pairs.csv`), 5 on each; 60 s with the page cache on, then 60 s with it off, and `syn-W2M-M` loaded again before each; of 10 steps 8 × page 1 of `algo=social`, 1 × like and 1 × follow, each like and follow sent twice at the same moment on one post and one user per account; no sleep. It passes with 0 failed requests and 0 duplicate like or follow rows; latency is only reported. Set 2026-12-31 (task `t6-unique-likes-follows`) | now |
| Score unit of the new methods | integer, 1/1,000,000 | P11 |
| Time-decay grid | γ 0.5, 1.0 · g 0.6, 1.0, 1.5, 1.8, 2.4 | P11 |
| Weight grid | 0 to 1 in steps of 0.1, sum 1 | P11 |
| Seeds and size of synthetic v2 | 20270101 to 20270105 · 5,000 users, 20,000 posts | P11 |
| World parameters of v2 | in `eval/config/synthetic-v2.json` (SHA-256 `d083d9b88b096dedb9784677f1c31db469ed968db7778afba92118ee32bee3fc`) | P11 |
| T of the new datasets | `q` = 0.8. `syn2-*-r1` 21423654, `syn2-*-r2` 21462843, `syn2-*-r3` 21394121, `syn2-*-r4` 21446498, `syn2-*-r5` 21419593 (seconds from the base epoch); `bluesky2023` 1679446798 (Unix seconds) | P11 |
| Strong bases of round 2 | `digg2009` TD γ 1, g 1.8 · `syn-W2M-M` BL4 720,000 s · `bluesky2023` BL5 g 0.9 · N0 BL2 · B0 BL4 720,000 s · S1 BL2 · S2 TD γ 1, g 0.6 · C1 TD γ 1, g 0.6 · C2 BL5 g 0.6 (best NDCG@10 over all users on validation) | P11 |
| Weights of round 2 | in `eval/config/runs/p11-test-*.json`, written by `round2 test` from `p11-weights-*/tuning.csv`. For H3: `bluesky2023` ws 1.0, we 0; S1 ws 0.6, we 0.4 | P11 |
| Family F3 (H3) | `B+boost` − its base, NDCG@10, groups 0–4, 5–19 and 20+; Holm inside the three rows, one family for each test. Every other row of round 2 is exploratory: an interval and no p-value | P11 |
| Reference in the test runs of round 2 | BL0 in every run except N0, with BL0 − base and `B+boost` − BL0; exploratory. If the interval of `B+boost` − BL0 over all users of `bluesky2023` lies below 0, the report says so next to the result of H3 and in the summary | P11 |
| Gate of round 2 | on N0, `B+boost` with the base and weight of S1 must not beat its base: the interval over all users must not lie above 0. It runs first | P11 |
| Smallest follow age (check on `bluesky2023`) | 3,600 s and 86,400 s, exploratory | P11 |

---

## 8. Risks and cut order

- **The result is built into the data.** If interactions are made from follows, the social signal wins by construction. Defense: the W0 null world, W1, the timestamp shuffle in E5 (it follows the shuffle test of [23], here inside each post), three W2 cells instead of one setting, and the real Digg data (P4). Present synthetic results as a check that the mechanism works, and Digg as outside evidence, where nobody set the influence.
- **No public dataset.** This is now a fallback risk. It applies only if the Digg conversion fails (the gate in P4). Then all results are synthetic. Say so plainly in chapters 3 and 7, and lean on W0 and W1 to show the result is not built in.
- **Digg is small and special.** It has 3,553 stories in one month, and only stories that reached the front page, so every story is already popular and a popularity baseline may look strong. Only about 59% of the voters are in the friend table. The zips come from the Internet Archive copy of 2013-08-26 and have a password that the page gives. The terms say "research purposes only" and ask to cite Hogg and Lerman (2012) [50]. The license question goes to the supervisor note. State all of these as limits.
- **Leakage.** Defense: as-of features and the mutation test in P5.
- **Weak community evidence.** No public dataset I found has a follow graph, item interactions and explicit community membership together. State it as a limitation. Hive has dated votes and memberships, and is only an optional side check (P7).
- **Hive side check (P7, gate failed on 2026-11-12).** SoChainDB on BigQuery refused access, and HiveSQL is paid with no join times (P7 status). What we know comes from about 100 minutes of blocks in October 2026, so it says nothing sure about 2020–2022. Data access: crawling the public API is too slow (1,000 blocks are 14–70 MB, 4 of 6 requests timed out after 90 seconds, and a month is about 12–60 GB), so only BigQuery is left. It needs a Google Cloud account with billing and was not tried. Bot votes: Hive pays tokens for votes, and 27.4% of the sampled votes came in the first 5 minutes after the post (15 posts, 2,267 votes); this is a sign, not a proof. Cold users: the sample showed only 2 subscribes, so there may be too few cold users with a membership; the gate checks this. Exposure bias: users see more posts from communities they joined, so they vote on them more, and the gain can look larger than it is.

**Cut order.** Written when the deadline was 2026-11-20 (the author's target; the experiments are done, so items 1 to 6 no longer apply). If time runs short, drop in this order:
1. The timestamp shuffle in E5.
2. E8, the larger-pool run.
3. The finer parts of E4 (author term, engager term, the `m` sweep). Keep H-follow and H-comm.
4. E7 down to `chrono` against `social`.
5. The frontend toggle in P6. Keep the backend `algo` option and the parity test.
6. P4, the Digg adapter, only as a last resort. It is co-primary evidence for RQ1, so it is no longer the first cut. Cut it only if the conversion fails at its gate.

Never cut: the W0 null world (H0), the leakage and double-run tests, the repro command, and the supervisor checkpoints.

The Hive side check (P7) is not in this order. It is optional, and its gate already drops it when the plan is late.

---

## 9. Out of scope

DiffNet or other graph neural networks, a learned social baseline (SoRec, SocialMF), a real-user pilot, impression logging, online A/B tests, and Python in the main pipeline (Python is used only for the one-time scipy cross-check).

Cut in v0.2: the Epinions dataset, the schema migration (T6, N3, N10, the schema part of R4), the `reasons` field, dataset size L, and the full W2 grid. These can go into future work.

**T6 is done** (2026-12-31, task `t6-unique-likes-follows`): the supervisor asked for it (feedback of 2026-12-29, section 7). N3, N10 and the schema part of R4 stay cut.

The thesis results did not need that migration: generated data has no duplicate rows, and the live social feed counts distinct followees (P6). The migration removes the duplicates (keeps the lowest `id`), adds unique keys on `Like(userId, postId)`, `SavedPosts(userId, postId)` and `Follow(followerId, followingId)`, a partial unique index for one live plain repost per user and post, and a CHECK against self-follow. The other indexes of the old plan (`Like(postId)`, `Like(userId, createdAt)`, `Follow(followerId)`, `Follow(followingId)`, `Post(createdAt, id)` and `Post(communityId, createdAt)`) are not added.

---

## 10. Appendix: references

"Verified" means I opened the source or a trusted index and the details match. "Search only" means only a search excerpt or secondary source was seen. Cite only verified items in the thesis, or check the others first. "Do not cite" means the source could not be opened or its details do not match, so a replacement is named.

1. Tang, Hu, Liu (2013). Social recommendation: a review. *Social Network Analysis and Mining* 3(4). https://doi.org/10.1007/s13278-013-0141-9 · verified
2. Ma, Yang, Lyu, King (2008). SoRec: Social recommendation using probabilistic matrix factorization. *CIKM*. https://doi.org/10.1145/1458082.1458205 · verified
3. Wu et al. (2019). A neural influence diffusion model for social recommendation (DiffNet). *SIGIR*. https://arxiv.org/abs/1904.10322 · verified
4. Sharma et al. (2024). A survey of graph neural networks for social recommender systems. *ACM Computing Surveys* 56(10). https://doi.org/10.1145/3661821 · verified
5. Kamath, Sharma, Wang, Yin (2014). RealGraph: User interaction prediction at Twitter. *UEO '14 workshop, New York*. https://www.ueo-workshop.com/wp-content/uploads/2014/04/sig-alternate.pdf · verified
6. Twitter (2023). the-algorithm (source code). https://github.com/twitter/the-algorithm · verified
7. Twitter Engineering (2023). Twitter's recommendation algorithm (blog). https://blog.twitter.com/engineering/en_us/topics/open-source/2023/twitter-recommendation-algorithm · verified (read in full through an Internet Archive copy, snapshot 20240508043115)
8. Jamali, Ester (2010). A matrix factorization technique with trust propagation (SocialMF). *RecSys*. https://doi.org/10.1145/1864708.1864736 · verified
9. Sedhain, Sanner, Braziunas, Xie, Christensen (2014). Social collaborative filtering for cold-start recommendations. *RecSys*. https://researchportalplus.anu.edu.au/en/publications/social-collaborative-filtering-for-cold-start-recommendations/ · verified
10. Chen et al. (2009). Collaborative filtering for Orkut communities. *WWW*. https://doi.org/10.1145/1526709.1526801 · verified
11. Reddit (archived). `_sorts.pyx`, the "hot" function. https://github.com/reddit-archive/reddit/blob/master/r2/r2/lib/db/_sorts.pyx · verified
12. Shirriff (2013). How Hacker News ranking really works. https://www.righto.com/2013/11/how-hacker-news-ranking-really-works.html · verified
13. Meng, McCreadie, Macdonald, Ounis (2020). Exploring data splitting strategies for the evaluation of recommendation models. *RecSys*. https://arxiv.org/abs/2007.13237 · verified
14. Ji, Sun, Zhang, Li (2023). A critical study on data leakage in recommender system offline evaluation. *ACM TOIS* 41(3). https://doi.org/10.1145/3569930 · verified
15. Krichene, Rendle (2020). On sampled metrics for item recommendation. *KDD*. https://doi.org/10.1145/3394486.3403226 · verified
16. Cañamares, Castells (2020). On target item sampling in offline recommender system evaluation. *RecSys*. https://doi.org/10.1145/3383313.3412259 · verified (record and abstract; the code repository is https://github.com/ir-uam/RecSys2020)
17. Ge, Delgado-Battenfeld, Jannach (2010). Beyond accuracy: evaluating recommender systems by coverage and serendipity. *RecSys*. https://doi.org/10.1145/1864708.1864761 · verified
18. McSherry, Najork (2008). Computing information retrieval performance measures efficiently in the presence of tied scores. *ECIR*. https://doi.org/10.1007/978-3-540-78646-7_38 · verified
19. Tang. Epinions and Ciao datasets. https://www.cse.msu.edu/~tangjili/datasetcode/truststudy.htm · verified
20. Lerman. Digg 2009 data. https://www.isi.edu/people-lerman/research/downloads/ · verified
21. Smucker, Allan, Carterette (2007). A comparison of statistical significance tests for information retrieval evaluation. *CIKM*. https://doi.org/10.1145/1321440.1321528 · verified
22. Holm (1979). A simple sequentially rejective multiple test procedure. *Scandinavian Journal of Statistics* 6(2). https://www.jstor.org/stable/4615733 · verified
23. Anagnostopoulos, Kumar, Mahdian (2008). Influence and correlation in social networks. *KDD*. https://doi.org/10.1145/1401890.1401897 · verified (Crossref record; an open copy was found on 2026-12-23: the introduction, §3.2 and §5.3 were read, for the shuffle test)
24. Chaney, Stewart, Engelhardt (2018). How algorithmic confounding in recommendation systems increases homogeneity and decreases utility. *RecSys*. https://arxiv.org/abs/1710.11214 · verified
25. Ferrari Dacrema, Cremonesi, Jannach (2019). Are we really making much progress? *RecSys*. https://arxiv.org/abs/1907.06902 · verified
26. bryc. PRNGs (notes on mulberry32, sfc32). https://github.com/bryc/code/blob/master/jshash/PRNGs.md · verified
27. Sandve et al. (2013). Ten simple rules for reproducible computational research. *PLoS Computational Biology*. https://doi.org/10.1371/journal.pcbi.1003285 · verified
28. Cestnik (1990). Estimating probabilities: a crucial task in machine learning. *ECAI 1990*, pp. 147–149. https://openalex.org/W203696055 · verified (record only; no full text found)
29. Castellano, Moral-García, Mantas, Abellán (2020). On the use of m-probability-estimation and imprecise probabilities in the naïve Bayes classifier. *International Journal of Uncertainty, Fuzziness and Knowledge-Based Systems* 28(4). https://doi.org/10.1142/S0218488520500282 · verified
30. xai-org (2026). x-algorithm (source code of the For You feed on X). https://github.com/xai-org/x-algorithm · verified (README read, commit 6258a1549ef808be88fba83d3b2d58364b587ee0)
31. Jaspal, Dalwani, Ramineni (2025). SocRipple: A two-stage framework for cold-start video recommendations. *arXiv preprint*. https://arxiv.org/abs/2508.07241 · verified (abstract only; do not cite a finding from it)
32. Weyl et al. (2025). Community by design. *arXiv preprint*. https://arxiv.org/abs/2502.10834 · verified (abstract only; do not cite a finding from it)
33. Zhou, Li, Jiang, Zhang (2024). Improving social recommendation algorithm via incorporating interaction strength. *Application Research of Computers* 41(1). https://doi.org/10.19734/j.issn.1001-3695.2023.05.0280 · verified (journal page, abstract only; do not cite a finding from it)
34. Jiang, Yang, Lin (2025). Community-aware social community recommendation. *CIKM*. https://doi.org/10.1145/3746252.3761373 · verified (abstract only; do not cite a finding from it)
35. Dadgar, Hamzeh (2022). How to boost the performance of recommender systems by social trust? Studying the challenges and proposing a solution. *IEEE Access*. https://doi.org/10.1109/ACCESS.2022.3147955 · verified (abstract only; do not cite a finding from it)
36. Akpinar, Fazelpour (2025). Authenticity and exclusion: a simulation study of how social media algorithms shape visibility in epistemic communities. *Synthese*. https://doi.org/10.1007/s11229-025-05293-z · verified (abstract only; do not cite a finding from it)
37. Stefanopoulos, Chatterjee, Zehmakan (2025). A first principles approach to trust-based recommendation systems in social networks. *Online Social Networks and Media*. https://doi.org/10.1016/j.osnem.2025.100315 · verified (abstract only; do not cite a finding from it)
38. Lee, Zhou, Yang, Du, Pan (2022). Personalized recommendation system based on social relationships and historical behaviors. *arXiv preprint*. https://arxiv.org/abs/2206.13072 · verified (abstract only; do not cite a finding from it)
39. Cinus, Gionis, Bonchi (2023). Rebalancing social feed to minimize polarization and disagreement. *CIKM*. https://doi.org/10.1145/3583780.3615025 · verified (abstract only; do not cite a finding from it)
40. Chen et al. (2026). Baseline and incremental: user, item, and request debiasing in Instagram feed ranking. *arXiv preprint*. https://arxiv.org/abs/2610.27423 · verified (abstract only; do not cite a finding from it)
41. Milli, Carroll, Wang, Pandey, Zhao, Dragan (2025). Engagement, user satisfaction, and the amplification of divisive content on social media. *PNAS Nexus*. https://doi.org/10.1093/pnasnexus/pgaf062 · verified (abstract only; do not cite a finding from it)
42. Gauthier, Hodler, Widmer, Zhuravskaya (2026). The political effects of X's feed algorithm. *Nature*. https://doi.org/10.1038/s41586-026-10098-2 · verified (abstract only; do not cite a finding from it)
43. Satuluri et al. (2020). SimClusters: community-based representations for heterogeneous recommendations at Twitter. *KDD*. https://doi.org/10.1145/3394486.3403370 · verified (abstract only; do not cite a finding from it)
44. El-Kishky et al. (2022). TwHIN: embedding the Twitter heterogeneous information network for personalized recommendation. *KDD*. https://doi.org/10.1145/3534678.3539080 · verified (abstract only; do not cite a finding from it)
45. Cha, Mislove, Gummadi (2009). A measurement-driven analysis of information propagation in the Flickr social network. *WWW*. https://people.mpi-sws.org/~gummadi/papers/www09-cha.pdf · verified (first 10 pages read as text; used for the dataset numbers in `.docs/datasets.md` only; do not cite a finding from it)
46. Flickr WWW 2009 data set (links, photos, favorite markings). https://socialnetworks.mpi-sws.org/data-www2009.html · verified (page opened 2026-10-26; file headers and the first 50,000 lines of each file read; see `.docs/datasets.md`)
47. Mislove, Marcon, Gummadi, Druschel, Bhattacharjee (2007). Measurement and analysis of online social networks. *IMC*. https://socialnetworks.mpi-sws.org/data-imc2007.html · search only (the paper was not opened; the citation was read on the data page [48]; do not cite)
48. Flickr IMC 2007 data set (links, users, groups, group memberships). https://socialnetworks.mpi-sws.org/data-imc2007.html · verified (page opened 2026-10-26; file headers and the first 50,000 lines of each file read; see `.docs/datasets.md`)
49. Lerman. Digg 2009 data set page (Internet Archive snapshot 20221130205157). http://web.archive.org/web/20221130205157id_/https://www.isi.edu/~lerman/downloads/digg2009.html · verified (archive copy opened 2026-10-26 and read again that day at 18:39 UTC; the live download links were dead). The two zips were then opened in full from Internet Archive captures of 2013-08-26 (2026-10-26 UTC): http://web.archive.org/web/20130826053517id_/http://www.isi.edu/~lerman/downloads/digg_votes.zip and http://web.archive.org/web/20130826053527id_/http://www.isi.edu/~lerman/downloads/digg_friends.zip. The SHA-256 of both zips is in `.docs/datasets.md` section 4
50. Hogg, Lerman (2012). Social dynamics of Digg. *EPJ Data Science* 1(5). https://doi.org/10.1140/epjds5 · verified (Crossref record read 2026-11-23: Tad Hogg, Kristina Lerman, *EPJ Data Science* volume 1, issue 1, article 5, published online 2012-06-18; the article page needs a login, so no full text; cited only as the source of the Digg data, as the Digg page [49] asks; do not cite a finding from it)

---

## 11. Open items

1. **What happens on 2026-11-20.** The written submission or the defense? It decides when P10 must be done.
2. **The university's thesis rules.** Format, length and required chapters. Check the chapter map in P9 against them. Format answered on 2026-11-19: the pre-thesis LaTeX is the school's standard format, and `.docs/Thesis-Report/` uses it. Length: 80–95 pages for the whole PDF, with the front matter, the references and the appendix, and fewer than 30 references (author, 2026-12-23; before: at most 120 pages, target 80–100). The required chapters are still open.
3. ✅ **D1.** Can a non-member post into a community (Bugs Report §4)? Decided on 2026-10-28: no, a community post needs membership. The generator follows it (P3); the backend rule is in task `p6-social-feed`.
4. **Git actions.** The tag `v2-thesis-experiments`, fast-forwarding `main`, and each push need the author's approval. The tag was proposed on 2026-11-19, when task `p8-repro` closed: on its closing commit `docs: p8-repro runs and status`. The clean-clone run passed on `701a1ab`, and the closing commit changes only docs (nothing in code, `.docs/results/` or `eval/config/`). Moved on 2026-11-19: the tag is now proposed on the closing commit of task `p9-report-macros` (`docs: p9-report-macros runs and status`), whose results the second full repro run rebuilt and compared; no code changed since the P8 run.
5. **Pre-thesis corrections.** The proposal is to fix them only in the new thesis text. Editing `docs/Pre-thesis/` (with its LaTeX) needs the author's request.
6. **P1 decisions, 2026-10-24** (`.docs/literature.md` §9). Status 2026-11-02: (a) ✅ set in P2 and checked in P3 and P4; (b) still open, for P5; (c) ✅ set in P2. The author decided PC2 to PC10, and version 0.7 applies them. Open points: (a) the rule that sets the cut time T belongs to the P2 design. It must check that the history bucket 0–4 keeps enough test users, and P3 must make enough users with a positive after T. Set in P2: `.docs/implementation-plan.md` §3.1 and §3.2, checked on Digg in its §3.7; the P3 check is in its §3.6. (b) P5 sets the baseline grids and the larger pool (W_L, N_L), and freezes them before the first test-split run. (c) The Holm family is method × K × bucket, and BL6, BL2t, BL4 and BL5 make it larger. P2 fixes which comparisons are in the family. Set in P2: `.docs/implementation-plan.md` §3.3 (families F1 and F2 per dataset).
7. **Default feed rule** (P7). Does the supervisor agree that "For You" switches to `social` only when H1 passes on both co-primary tests and the H0 gate passes? Ask with the P7 results. Asked on 2026-11-12 with the P7 results (`results-note.md` of task `p7-offline-experiments`): H1 failed on both tests, so the default stays as it is today unless the supervisor says otherwise. P8 applied this on 2026-11-18: `FEED_DEFAULT_ALGO` stays empty. If the supervisor wants another default, it is one env variable.
8. ✅ **Hive side check** (P7). Closed on 2026-11-12: the author opened a BigQuery sandbox project, and the SoChainDB dataset refused access, so the gate failed. Nothing to tell the supervisor beyond the limit already in Chapter 7: the community term has synthetic evidence only, and Hive is future work.

---

## Change log

- 0.1 · 2026-10-14 · First version.
- 0.2 · 2026-10-22 · Organized by phase, with no week numbers. Deadline 2026-11-20. Cut: P2 (schema migration), Epinions, the `reasons` field, size L, the full W2 grid (now three cells), k6 runs from 10 to 5. Added: `packages/ranking` as the home of the shared scorer, `eval` as a workspace, the Tasks column, supervisor checkpoints (★), the chapter map (P9), P10 defense package, the cut order (§8), the Orientation baseline mapping (§5). §3 rechecked after the bug sweep; line numbers replaced by function names. H1's primary cell is now the middle of the three W2 cells (no test-split run has happened). LaTeX location decided: `.docs/latex/`.
- 0.3 · 2026-10-22 · Added dataset selection to P1 (task `p1-dataset-selection`, output `.docs/datasets.md`): four criteria, candidates, calibration targets for the generator. P4 is now the adapter for the dataset chosen there (Digg 2009 is the first candidate).
- 0.4 · 2026-10-22 · P1 rewritten as five steps (map the field, dataset selection, design questions, lock the decisions, survey), with `.docs/literature.md`; the three §6 design choices are now confirmed in P1. P2 is now the implementation blueprint (`.docs/implementation-plan.md`: module map, data contracts, measurement plan, task list). The cut schema migration moved to §9. The Tasks column for P3–P10 is a first guess until P2.
- 0.5 · 2026-10-24 · Task `p1-literature`: the marks of [5] (verified, full text; the venue "at KDD" removed because the paper does not say it), [7] (verified in full text through an Internet Archive copy), [16] (verified; the URL is now the paper DOI, not the code repository) and [23] (verified through Crossref; the URL is now the DOI); new references [28] to [44]; one sentence in the §10 intro that defines "do not cite"; line 136 and the §6 author-term bullet (RealGraph is a predicted probability of a future interaction, and the Twitter code shows scores as features) rewritten with the P1 result; the marks of [31] to [44] say "do not cite a finding from it" where only the abstract was read. The other proposed changes are in `.docs/literature.md` §9.
- 0.6 · 2026-10-24 · After the P1 literature task: the P1 text (line 110 and a status paragraph), the smoothing bullet in §6 (the form is the m-estimate [28][29]), "Who reads what" (which full texts are missing, and that [21] and [23] are cited by name only), and open item 6 (the proposed changes that wait for the author). No frozen value and no part of §5 or §7 changed.
- 0.7 · 2026-10-24 · The author decided the proposed changes PC2 to PC10 of P1 (`.docs/literature.md` §9). §5: the global cut time T, BL6, tuned BL2t, BL4 and BL5, left-out users per history bucket, the larger-pool run E8, and two wording fixes ([14] and [21]). §7: three new rows with no numbers yet (cut time T, larger pool, baseline grids), to be set in P5. §4 and §8: E8, the cut order, and [23] cited by name. No existing frozen value changed.
- 0.8 · 2026-10-27 · Task `p1-dataset-selection`: new references [45] to [50] in §10, the datasets checked in `.docs/datasets.md` (Flickr WWW 2009 and IMC 2007, and the Digg 2009 page). No phase text, §1, §5 or §7 changed. The proposed changes (P-A to P-D) are in `.docs/datasets.md` §7 and wait for the author. The header version stays 0.7 until the author applies them.
- 0.9 · 2026-10-27 · Task `p1-digg-archive-check`. The two Digg zips were opened from the Internet Archive and read in full (`.docs/datasets.md`), and the author chose Digg 2009 as the main real set. Applied: **P-B**, real data co-primary for RQ1 and the follow term (the Data decision at the top; the candidate sentence in P1 Step 2; the P4 row in the phase table and the P4 heading, which are no longer "stretch"; P3; P4 text and gate; §8: the first risk, "No public dataset" as a fallback risk, a new risk with the Digg limits, and the cut order, where P4 moves from first to last). **P-D**, the names of the generator targets (P3, no number copied). **The P4 sentence** (Digg dates are real; the page states a use rule, not "no license"). Also: references [49] and [50] in §10 (marks), the P1 status paragraph and the header version. Not applied: **P-C** (window W and the age term, §5 and two notes in §7), by the author's decision, because Digg has real Unix dates; P2 checks that the pool at time T is not too small. No frozen value changed, no row of §7 was edited, and §5 is unchanged.
- 0.10 · 2026-10-27 · P1 Step 5: the related-work survey is written (`.docs/related-work.md`). Stale P4 text fixed in P1 Step 4 and P8. H1 now names Digg 2009 as a second test. The primary cell of H1 is unchanged (§7).
- 0.11 · 2026-10-27 · H1 text: Digg 2009 is a co-primary test next to the W2 middle cell, no longer a "second test". This matches the Data decision (0.9). The primary W2 cell is unchanged (§7). No frozen value changed.
- 0.12 · 2026-10-28 · Task `p2-implementation-blueprint`: `.docs/implementation-plan.md` 1.0 is written. §4: the Tasks column comes from its task list (P4 task renamed `p4-digg-adapter`, P9 written by the author outside tasks), "E1–E7" corrected to "E1–E8", a P2 status paragraph, and the P5 sentence no longer names the removed agents. §11 item 6: (a) and (c) point to the blueprint. §5, §6 and §7 are byte-identical; no frozen value changed.
- 0.13 · 2026-10-28 · Task `p0-baseline-freeze`: P0 now pins Node 22, not Node 20 (Node 20 end of life 2026-04-30), in "Do" and "Done when", and a P0 status paragraph with the versions and the digest date. §5, §6 and §7 are byte-identical; no frozen value changed.
- 0.14 · 2026-11-02 · §4: a Status column in the phase table, with a legend (✅ done, 🟡 waits for someone else, ⬜ not started, "late"), and a ✅ after each closed task. P0 and P2 are ✅. P1 is 🟡 because the supervisor has not answered the note. P3 is late (planned end 11-01). No other text changed; §5, §6 and §7 are byte-identical; no frozen value changed.
- 0.15 · 2026-11-02 · The default feed rule, so the thesis answers the Orientation's Gap 1. P6: the default `algo` comes from an env variable. P7: a "Default feed rule" paragraph (`social` becomes the default only if H1 passes on both co-primary tests and the H0 gate passes). P8: applies the rule. §11: item 7, the rule waits for the supervisor. `.docs/implementation-plan.md` 1.1: rows 8 and 11 name these parts, and its status line says approved. §5, §6 and §7 are byte-identical; no frozen value changed.
- 0.16 · 2026-11-02 · Task `p3-synthetic-generator`: §7 row "Synthetic world parameters" names the frozen `eval/config/synthetic-v1.json` and its SHA-256 (the plan approval froze it; there is no `/freeze` command). P3 status paragraph. §4: the task gets ✅, P3 shows 1 of 2 tasks done. The other §7 values are unchanged; §5 and §6 are byte-identical.
- 0.17 · 2026-11-02 · Task `p4-digg-adapter`: P4 text, the follow rule now matches the blueprint `AsOf` contract (a link counts when dated before the item's test time, not "at or before T"), and the undated links are dropped (decided). P4 status paragraph. §4: P4 ✅. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.18 · 2026-11-02 · Status marks only: §3 "Tooling" notes the two facts fixed since (the `eval` workspace in P3, the Node pin in P0); §11 item 3 (D1) ✅ decided; §11 item 6 gets a status line ((a) and (c) done, (b) open for P5); §4: ▶ marks P5 as next. `.docs/implementation-plan.md` 1.2 marks tasks 1–4 done. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.19 · 2026-11-02 · Task `p5-ranking-package`: P5 status paragraph (part 1 done), §4 row (1 of 2 tasks). No frozen value changed: BL5 keeps the frozen score unit through its log form (task 5 Open question 1); §5, §6 and §7 are byte-identical.
- 0.20 · 2026-11-02 · Task `p5-eval-harness`, Step 0: §7 rows "Cut time T" (the nine values from the rule with `q` = 0.8), "Larger pool (W_L, N_L) for E8" (14 days / 4,000) and "Baseline grids" (five values each, with the published value) are set and frozen, as the author decided in the task's Spec (Open questions 1–3). No other frozen value changed; §5 and §6 are byte-identical.
- 0.21 · 2026-11-02 · Task `p5-eval-harness`: P5 status paragraph (P5 done), §4 row P5 ✅ with the ★ note ready to send, P3 marked ▶ next (the loader). No frozen value changed beyond 0.20; §5 and §6 are byte-identical.
- 0.22 · 2026-11-10 · An optional, gated Hive side check for the community term (author's request). P7: a "Hive side check" paragraph (role, method, gate, what happens if it passes) and the task `p7-hive-check` in the §4 Tasks column. §8: the Hive risks, one sentence in "Weak community evidence", and a line that Hive is outside the cut order. §11: item 8. Decision Q2 of 2026-10-26 stays until the gate passes. `.docs/implementation-plan.md` 1.5 adds task 9b. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.23 · 2026-11-10 · Task `p3-postgres-loader`: P3 status paragraph (P3 done); §4 rows P3 ✅ with `p3-postgres-loader` ✅ and P6 ▶ next; the status date. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.24 · 2026-11-10 · Task `p6-social-feed`: P6 status paragraph (P6 done); the P6 "Do" sentence no longer says the feed reuses `getFolloweesIds` and `getCommunityIds` (they hold no times, so the feed reads follows and memberships with their times), and the B6 reason now names the Communities feed; §4 rows P6 ✅ and P7 ▶ next. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.25 · 2026-11-11 · Task `p7-offline-experiments`, Stop A, by the author's decision, after the validation tuning and before any test-split run. **H0 (§1):** the gate is now H-follow against BL2 on W0, not the full hybrid. On W0 validation, H at α = β = 16 scored NDCG@10 0.0202 against 0.0148 for BL2, nearly all from β, because the community term counts the user's earlier positives in a community, and a community is a topic in the generator. **§7:** the α, β grid now runs from 0 to 1,024 in powers of 2, because α = β = 16 (the top) was chosen on all five synthetic worlds and α = 16 on Digg. The baseline grids get two steps past each edge where a tuned value sat: BL2t 2 and 4, BL4 360,000 and 720,000, BL5 0.6 and 0.9. Each grid still holds the published or production value. The tuning runs again. §5 and §6 are byte-identical.
- 0.26 · 2026-11-12 · Task `p7-offline-experiments` closed: P7 status paragraph (the H0 gate passes, H1 fails on both co-primary tests, the main results, the double run); §4 row P7 (1 of 2 tasks done, ★ note ready to send); §11 item 7 (asked with the results). No frozen value changed beyond 0.25; §5, §6 and §7 are byte-identical.
- 0.27 · 2026-11-12 · Task `p7-hive-check` closed, gate failed (`.docs/works/2026-11-12-p7-hive-check/gate.md`): SoChainDB on BigQuery gives `Access Denied` to an outside project; HiveSQL is paid and has no join or follow times. P7: a Hive status line; §4 row P7 (`p7-hive-check` ✅, gate failed); §8 the Hive risk; §11 item 8 closed. Decision Q2 stays. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.28 · 2026-11-12 · Task `p7-cost-benchmark` (E7). **§7:** the row "k6 runs / load profile" is set, as the author confirmed at the Design approval: one virtual user, 100 requests per run (page 1 of one `algo` for the 100 parity pairs in file order, no sleep), page cache off, the seed of the parity sample (20261014). P7 status paragraph (E7 result); §4 row P7 ✅ (2 of 2 tasks). No other frozen value changed; §5 and §6 are byte-identical.
- 0.29 · 2026-11-18 · Task `p8-repro` started (code and data steps done, the two full runs going): P8 status paragraph; §4 row P8 ▶ (late); P6 Config line (α and β written); a P7 bullet on the E7 rerun with the tuned weights (the `eSeven*` numbers changed); §11 items 4 (when the tag is proposed) and 7 (P8 applied the rule). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.30 · 2026-11-19 · Task `p8-repro` closed: P8 status paragraph (done; the two full runs pass, on this machine and on a clean clone); §4 rows P8 ✅ (tag proposed) and P9 ▶ next; §11 item 4 (the tag proposed on the closing commit). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.31 · 2026-11-19 · Thesis folder: the pre-thesis LaTeX moves to `docs/Pre-thesis/Latex/` (frozen), and the thesis LaTeX is `.docs/Thesis-Report/` in the same school format, not `.docs/latex/` (P9 "Do", the chapter map source, §11 items 2 and 5). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.32 · 2026-11-19 · Nine chapters: P9 chapter map gets Chapter 4 System Analysis and Design (use case, activity, sequence, architecture, ERD), and the later chapters move up by one (Discussion is now Chapter 7; the Experiments row now says E1–E8); "Chapter 6" references become "Chapter 7" (P7 default feed rule, P8 status, §8, §11 item 8); §11 item 2 gets the page limit (120, target 80–100). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.33 · 2026-11-19 · The order of the remaining work (approved by the author, no dates): §4 rows P9 and P10 name their tasks; P10 "Do" gets the checks as scripts of `p10-final-checks` (not new agents), the bug fixes and the sweep before the demo, and a pointer to `.docs/implementation-plan.md` §5 rows 12–31. The header and §8 no longer call 2026-11-20 the deadline: the supervisor checks progress on 2026-11-30. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.34 · 2026-11-19 · Task `p9-report-macros` closed: a P9 status paragraph; §4 row P9 (`p9-report-macros` ✅); §11 item 4 (the tag proposal moves to the task's closing commit). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.35 · 2026-11-19 · Task `p9-figure-data` closed: the P9 status paragraph and the §4 row P9. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.36 · 2026-11-19 · §4 row P9: task `p9-diagrams` dropped by the author; the diagrams are drawn by hand (draw.io, and the Mermaid web editor for sequence diagrams). No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.37 · 2026-11-23 · §10 [50] Hogg and Lerman (2012): "search only" → verified from its Crossref record, so the thesis cites it as the source of the Digg data (Chapter 3), as the Digg page asks. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.38 · 2026-11-25 · An exploratory analysis is added to P7/P9: the group comparison of the supervisor's Orientation (step 5: Recall@10 for 5 or fewer against more than 20 earlier interactions, with NDCG@10), H against BL2 with a paired bootstrap interval and no p-value (`npm run orient`, `.docs/results/p9-orient-groups/`; Chapter 6, Table "E2 with the groups of the Orientation"), and Recall@K and Coverage@K at every K in Appendix B. The bounds are not the frozen history buckets (§7), which stay as they are; H1 and its decision are unchanged.
- 0.39 · 2026-12-23 · §11 item 2: the whole report has 80–95 pages and fewer than 30 references (author's decision); `npm run thesis:check` checks both, and a word limit for each chapter. §10 stays the full record of the sources. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.40 · 2026-12-23 · §10 [23], §4 (E5) and §8: the timestamp shuffle is no longer called "our own test". Anagnostopoulos, Kumar and Mahdian (2008) propose the shuffle test (their §3.2); ours shuffles inside each post. The experiment and its result do not change. No frozen value changed; §5, §6 and §7 are byte-identical.
- 0.41 · 2026-12-30 · New phase P11 (round 2), after the supervisor's feedback of 2026-12-29, approved by the author in task `p11-round2-dataset-v2`. §7 gets six new rows (score unit, Time-decay grid, weight grid, seeds and size, world parameters, T of the new datasets): lock 1. They are in `eval/config/frozen-v2.json`. No old row changed, and H1, H2 and the results of round 1 stay. The hypothesis of round 2 is written at lock 2.
- 0.42 · 2026-12-31 · Lock 2 of round 2 (task `p11-round2-dataset-v2`, Step 13): H3 in §1, and six new §7 rows (strong bases, weights, family F3, BL0 as a reference, the gate, the follow age), approved by the author. All were chosen on validation, before any test split of `bluesky2023` or synthetic v2 was run. Seen on validation before this lock: S1 will probably fail (gain of group 0–4 +0.0003, interval from −0.0007 to +0.0014), and on `bluesky2023` BL0 is above `B+boost`. H3 was not changed because of either. No old row changed.
- 0.43 · 2026-12-31 · P11 done: the status paragraph in §4 with the result of H3 (passes on `bluesky2023`, fails on S1). No frozen value changed.
- 0.44 · 2026-12-31 · P11: BL6 against the Social Boost, asked for by the supervisor and added after the test was seen, so exploratory (`p11-bl6-*`). It is worse than the Social Boost on `bluesky2023` and better in S1 and S2. H3 and every frozen value are unchanged.
- 0.45 · 2026-12-31 · Task `t6-unique-likes-follows` (bug T6, section 7 of the supervisor's feedback of 2026-12-29): one like, save, plain repost and follow per pair (migration `unique_interactions` and new writes in the four toggles), and a load test (`npm run test:load`). §3 and §9: T6 is done; N3, N10 and the schema part of R4 stay cut. **§7:** one new row, the profile of the load test, approved by the author with the task. No old row and no thesis result changed.
- 0.46 · 2026-12-31 · P11, Amendment 4 (agreed by the author after the test was seen, so exploratory): other splits of the two halves of the Social Boost, on validation only (`p11-boost-split`). No split is best everywhere: `bluesky2023` takes the author half alone (which orders followee posts by time, like BL0), S1 and S2 take mostly the other half. V2, H3 and every frozen value are unchanged, and no test split was run.
