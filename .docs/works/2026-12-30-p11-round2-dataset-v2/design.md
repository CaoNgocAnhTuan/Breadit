# Round 2 of the experiment, with dataset v2

Spec status: approved · 2026-12-30
Design status: approved · 2026-12-30
Type: feature · Folder: `.docs/works/2026-12-30-p11-round2-dataset-v2/`

## 1. Spec

### Problem

The supervisor read Report Draft 2 and sent feedback dated 2026-12-29 (a letter of 6 pages and 16 slides with notes; both files stay on the author's computer, outside git). The feedback accepts the platform and the protocol, but says that the research part is not strong enough yet. It asks for three answers:

- **Why** does Hybrid V1 (our `H`) not work well?
- **How** can engagement and the social signals be combined better?
- **When** do social signals help, compared with a baseline that is strong enough?

It does not ask for a positive result. It says that a negative result has value when it is explained and tested, that H1 must not change, and that the old test results must stay.

What is wrong or missing today, with the evidence:

1. **The base of H is weak on Digg.** NDCG@10 over all users is 0.024 for BL2 and H, 0.197 for BL4 and 0.199 for BL5 (`.docs/results/p7-report/results.md`, E1). H was never compared with a strong base plus the same social term, so round 1 cannot say what the social term is worth.
2. **Nobody measured the reach of the social signal.** The results do not say how often the test post has a followee behind it. A reviewer counted it once by hand on Digg: 1,275 of 9,400 users (14%) in group 0–4 who follow someone (`.docs/works/2026-12-23-report-refactor/decisions.md`, section 3). No command of the project gives this number.
3. **In the synthetic data a community is a topic.** `genCommunities` makes one community per topic (`eval/src/generator/communities.ts`), and a community post takes the topic of its community (`posts.ts`). H-comm alone gains 0.043 of the 0.045 of H on `syn-W2M-M`. So we cannot tell a community signal from a topic signal.
4. **Social and community influence always move together.** W2L, W2M and W2H set both to 0.5, 2 and 8 (`eval/config/synthetic-v1.json`).
5. **The synthetic data is thin where the question is.** `syn-W2M-M` has 174 ranked users in group 0–4, and one user with 1–4 followees (`p7-main/density.csv`). It has about one interaction per post; Digg has about 846 (3,007,345 likes on 3,553 stories).
6. **There is no fresh test data.** The test splits of `syn-W2M-M` and `digg2009` were already seen. Anything designed now and run on them is exploratory.

### What we checked before writing this Spec (2026-12-30)

These are counts only. No feed was ranked and no score of V2 was computed.

**Bluesky User Events Stream** (`hallofstairs/bluesky` on Hugging Face, license Apache-2.0, 135 daily files, 178.0 MB). All files were downloaded and counted with a scratch script. The card says "to July 2023", but the files stop at 2023-03-31.

| Item | Count |
|---|---:|
| Posts / root posts | 108,423 / 53,756 |
| Likes, reposts, replies | 212,616 · 14,877 · 54,666 |
| Follow pairs, with a time | 137,082 |
| Likes, reposts and replies whose post is in the set | 84.1% |
| Users with at least one positive on another user's root post | 2,872 |
| Test users after T (`q` = 0.8) | 1,351 |
| Test users with 0 / 1–4 / 5–19 / 20+ earlier interactions | 117 / 271 / 377 / 586 |
| Group 0–4 kept in the normal pool (7 days, 2,000 posts) | 337 of 388 |
| Test users with 0 / 1–4 / 5–19 / 20+ followees | 52 / 245 / 468 / 586 |
| Test posts with a followee behind them, group 0 / group 1–4 | 64.1% / 73.8% |

On the criteria of `.docs/datasets.md` section 2, Bluesky passes 1 (dated follows on the same clock) and 2 (dated positives, known author), and fails 3 (no communities). It keeps more than the 100 users in group 0–4 that `.docs/implementation-plan.md` section 3.2 asks for. The counts come from our own quick reading of the rules, so the harness may give slightly different numbers.

Three limits are known already: deleted posts and accounts are probably missing (not checked); the times are written by the client (196 positives are dated before their post); and the app showed people the posts of the accounts they follow, so a high reach also measures what people could see. A gain on Bluesky is a better prediction, not proof of influence.

**BlueTempNet** (`ujeong1/BlueTempNet-IEEE-DATA-2024`). Its README lists user-to-user and user-to-feed networks with times, and user and feed tables. It lists no posts and no likes on posts, and the user ids are anonymous. It fails criterion 2, so it cannot be used here. The two zips (221 MB and 25 MB) were not opened.

**Size of a synthetic v2.** The present generator was run in memory with a throwaway seed, world W2M, 20,000 posts:

| Users | Time | Interactions per post | Group 0–4 (test users) | Pool posts with a social signal |
|---:|---:|---:|---:|---:|
| 1,000 (today) | 1.2 s | 0.9 | 197 | 3.0% |
| 5,000 | 8.7 s | 5.9 | 853 | 2.6% |
| 10,000 | 21.1 s | 13.2 | 1,826 | 1.9% |

More users give a narrower interval, but the follow signal gets thinner. Size alone does not fix point 5.

**Digg, validation split** (`p7-tune-main/tuning.csv`): BL5 0.249 (gravity 1.5), BL4 0.244 (divisor 45,000), BL2t 0.097, BL6 0.094, H 0.093.

**The score unit is too coarse for V2.** Every score today is `floor(score × 100)` (super-plan section 7). A V2 score is between 0 and 1, so it would have only 101 different values for a pool of up to 2,000 posts, and the tie-break would decide most of the order. V2 needs its own, finer unit.

### Scope

**In scope.** The names E9 to E14 are the supervisor's.

- **E9, why V1 fails** (exploratory, on `digg2009` and `syn-W2M-M`). By history group and by followee group, with the number of users: the share of users with a followee; the share of pool posts and of test posts with a social signal; candidate recall (kept test posts / all valid test posts); percentiles 10, 50, 90 and 99 of likes, age, engagement and social score, for the test post and for the pool; the rank of the test post before and after the social term is added. Data checks: direction and time of the follow edges, repeated interactions, left-out test posts. One row for the real For You: how often the test post is from a followee at all. Output: CSV files, at least two charts, and at least two causes, each with evidence or a way to test it.
- **E10, a strong base.** A new method, Time-decay: `(1 + L + 2C + 3R)^γ / (ageHours + 2)^g`, with γ in {0.5, 1.0} and g in {0.6, 1.0, 1.5, 1.8, 2.4}. The strong base of a dataset is the one of BL2, BL4, BL5 and Time-decay with the highest validation NDCG@10 over all users.
- **E11 and E12, the social signal on that base.** Two new parts: the Social Boost `S = 0.5·A + 0.5·n/(n + 1)` (A: the user follows the author; n: the number of different followees who engaged before t), and `HV2 = w_e·E_norm + w_s·S + w_c·C_norm`. E_norm is the percentile of the base score in the user's pool, and equal scores get the same percentile. The weights go in steps of 0.1, are not negative and add up to 1; `w_c` = 0 on Digg and Bluesky. Compared, each with its own base: base alone, base + the trust of V1, base + Social Boost, HV2. When a user has no social and no community signal, the order is the order of the base.
- **Dataset v2, synthetic.** Topics and communities are separate (several communities per topic, and a community with several topics). Social influence and community influence have their own levels, and only one of them changes at a time. Every followee group (0, 1–4, 5–19, 20+) has enough users. New seeds, several of them. A null world with no influence stays. Its parameters are set from Digg and from written reasons, and are locked before any V2 score is computed on it.
- **A Topic-only baseline**, on synthetic data only: it uses the topics of the user's earlier interactions, and no follow and no membership.
- **Bluesky adapter.** From the public files to the canonical dataset. It keeps ids and times, and drops the text of the posts. The raw files stay out of git, recorded by SHA-256.
- **E13, when it helps** (exploratory): ablations on the same base and pool, by history group and by followee group, and for users with no followee and no community.
- **E14, the fresh test** (confirmatory): the locked methods on data that was never ranked: Bluesky and the new synthetic seeds.
- **Metrics:** NDCG@10, Recall@10, Coverage@10, candidate recall, users per group, paired bootstrap interval, an effect size, and a test with Holm where the plan says so.
- **For the supervisor's next meeting:** one short report with the table of V1 and the baselines, the charts of E9, the formula with its reason, a diagram of where V2 sits in `packages/ranking`, the experiment plan with "exploratory" or "confirmatory" on each part, the note on the two real datasets, and the final table (BL2, H, BL4, BL5, Time-decay, base + trust, base + Social Boost, HV2; all users and group 0–4).
- **The project docs:** super-plan (a new phase P11, new rows in section 7, change log), implementation-plan contracts, `.docs/datasets.md`, `docs/System_Architecture.md`, and Guidance Manual topics 03, 04, 05 and 11 (en and vi).

**Out of scope:**
- Any change to `H`, BL0 to BL6, `synthetic-v1.json`, the eight v1 datasets, H1, H2 or a file of a P7 run.
- The live app: the feed, `SOCIAL_PARAMS`, the demo and the E7 benchmark stay on V1.
- The missing unique keys on likes, saves and follows (T6), its concurrency test and the load test: a separate task (Open question 4).
- The text of the thesis: Draft 3 comes after the supervisor has seen the results (Open question 5).
- Deep learning, new app features, two-hop follows.

### Order and stops

The supervisor asks for E9 first, then the base, then V2, then the fresh test. The work keeps this order and stops twice for the author:

- **Stop A, after E9 and E10:** the causes, and the strong base chosen on validation. The V2 formula may change here, with a written reason, and not later.
- **Stop B, before any test split:** the hypothesis, the groups, the weights, the seeds and the pass rule are locked and committed. The author approves the test configs, as in P7.

The supervisor proposes three weeks and says that this can change. The author wants two days. If time runs short, cut in this order: (1) more than two levels of each influence, (2) five seeds down to three, (3) the Vietnamese guide files, which then follow later. Never cut: E9, the lock before the test, the Bluesky test, the Topic-only baseline.

### Done when

| # | Check | Expected result |
|---|---|---|
| DW1 | `npm run results:manifest -w @breadit/eval` before the merged manifest is written again | every P7 results folder and every v1 dataset is unchanged |
| DW2 | Run the E9 command twice | identical bytes; the CSV files hold every figure listed under E9, by group, with user counts; candidate recall on `p7-main` equals `leftout.csv` (Digg 64,573 of 68,120, W2M 541 of 590) |
| DW3 | Unit tests of `packages/ranking` | pass; they cover: follows and does not follow the author, n = 0, n very large, a repeated engager counts once, all social scores 0 gives the order of the base (also at `w_e` = 0), equal base scores get one percentile, a whole pool with one score, an event after t changes nothing, S = 0.875 for A = 1 and n = 3 |
| DW4 | `H` and BL0 to BL6 on the golden data and on `syn-W2M-M` | the same orders as before the change |
| DW5 | Leakage test on the new methods: change or delete every event after `t_u` | the user's ranking does not change |
| DW6 | `npm run check -w @breadit/eval` on the v2 datasets | pass; no community equals a topic; each followee group has at least 100 kept test users per seed; the null world has no influence |
| DW7 | The Bluesky adapter, run twice | identical bytes; the counts agree with the table above, or the difference is explained; no post text in any output |
| DW8 | `git log` of the round-2 configs | the lock commit (hypothesis, weights, groups, seeds, pass rule) is older than the first test result |
| DW9 | Each test run, made twice | identical manifests; every config has `testApprovedBy` |
| DW10 | The final table | the eight methods named above, all users and group 0–4, each with NDCG@10, Recall@10, Coverage@10, n, interval and effect size; each row marked exploratory or confirmatory |
| DW11 | `npm run verify -w @breadit/eval`, the ranking tests, `bash .claude/hooks/verify.sh`, `npm run test:parity -w @breadit/backend` | all pass |
| DW12 | The step list of `thesis:repro` | holds the round-2 datasets and runs, and asks for the Bluesky files by SHA-256 |
| DW13 | The report for the supervisor | answers Why, How and When, each with a number from a results file; Digg and `syn-W2M-M` results of V2 are called exploratory |

### Open questions

1. **What is the confirmatory test?** I suggest one new hypothesis, H3: *for users with 0–4 earlier interactions, the strong base + Social Boost has a higher NDCG@10 than the strong base alone.* It has two tests, each judged on its own with the pass rule of H1 (Holm p below 0.05 and the interval above 0): Bluesky for real data, and the new seeds for synthetic data. H1 and H2 stay as they are, with their failed results. Note: we already counted the reach on Bluesky's test posts (table above). The formulas were fixed by the supervisor before that count, and the report must say so.
2. **New frozen values and contracts.** I suggest adding, and changing nothing old: a finer score unit for the new methods, the grids of γ, g and the weights, the new seeds, the sizes and world parameters of v2, and the T of each new dataset (super-plan section 7); a table for the hidden topics, a scorer that sees the whole pool, and the new method ids (implementation-plan 2.2 and 2.6). Do you agree?
3. **Size of synthetic v2.** I suggest 5,000 users, 20,000 posts and 5 seeds. That gives about 850 test users in group 0–4 per seed, against 174 today. 10,000 users give more, but a thinner follow signal and longer runs.
4. **T6 and the load test.** The supervisor wants them, in the third week. I suggest `/bugfix T6` as its own task right after this one, because it changes the database and the demo data and does not change any offline number. Or before the next meeting?
5. **Draft 3.** The supervisor wants to agree on the changes of the Methodology, Results, Discussion and Conclusion chapters after seeing the results. So I suggest no thesis text in this task. Is that right, or do your two days include the chapters?

## 2. Impact

**Who and what it affects.**
- **The thesis.** Round 1 stays as it is. Round 2 adds the answer that round 1 could not give: what the social signal is worth on a strong base, on real data that was never used. Chapters 1, 2, 3, 6, 7 and 9, the abstract and Appendix B change later, in Draft 3. The feedback names papers that are not cited yet, and the report has 28 references with a limit of fewer than 30, so that limit has to be discussed with Draft 3.
- **If we do nothing,** the main contribution stays below what the supervisor expects, and the committee can ask why the strong baselines of E1 were never used as the base.
- **App users:** nothing changes.

**Code areas.**
- `packages/ranking/src/`: `types.ts`, `scorers.ts` and `features.ts`, and a new part that sees the whole pool. Today a scorer sees one post at a time, and a percentile needs all of them. The backend uses this package, so its build and the parity test must stay green.
- `eval/src/generator/`, `canonical/`, `checks/`: v2 next to v1. The dataset ids are fixed lists in the code (`generate.ts`, `checks/run.ts`).
- `eval/src/adapters/`: a Bluesky adapter next to the Digg one.
- `eval/src/harness/`: `config.ts` (required params, `FAMILY_DATASETS`), `tuning.ts` (one grid per param today; the weights need a grid whose sum is 1), `freeze.ts` (the ten P7 configs are a fixed table), `compare.ts` (the families are H against BL2).
- `eval/src/report/`: new tables, charts and macros. The macros of today keep their names and values.
- `scripts/repro/thesis-repro.mjs` and `.docs/results/manifest.json`.

**Run time.** The last full `thesis:repro` took 2 h 31 min (logs of 2026-11-19), and almost all of it was Digg: 68 min for its tuning and 36 min for `p7-main`. The time of the new runs is not measured. The datasets do not depend on each other, so they can run at the same time, within the 16 GB of memory.

**Risks.**
- **The result is built into the synthetic data.** Influence is put in by the generator, so a gain there shows that the method can find a signal that exists. Only Bluesky can show that the signal exists outside. Defense: the null world, Topic-only, and one influence at a time.
- **Tuning until it wins.** Defense: Stop B, one test run, and the lock commit before it.
- **HV2 can lose or tie again.** Then the report says so, with the reach numbers of E9 as the reason or as a counter-argument. The supervisor accepts this result.
- **Personal data.** Bluesky posts are public, but they come from real people. We store no text, turn the account ids into numbers, and commit only totals.
- **Two days are tight.** The work waits for the author at the approvals and at Stops A and B.

**Thesis link.** A new phase, P11, after P10. RQ1 and RQ2 stay; H3 is new (Open question 1). Frozen values: only new rows (Open question 2). No number in the present report changes.

**Other tasks on the same code.** T6 (Open question 4). Task `2026-11-25-p9-orientation-metrics` still says "spec draft", but its work was committed on 2026-11-25 (`fec679f`), so only its status is wrong.

## 3. Design

### Approach

Round 2 is added next to round 1. Nothing of round 1 is edited in place: new method ids, a new config version (`frozen-v2.json`), new dataset ids, new run ids (`p11-…`) and new result files. The P7 files stay byte-identical, and `results:manifest` proves it.

**1. The scores (`packages/ranking`).** Time-decay looks at one post, so it is a normal method id, `TD`, in `scorer()`. As BL5 does, it uses the logarithm, which gives the same order: `γ·ln(1 + L + 2C + 3R) − g·ln(ageHours + 2)`.

The other new methods need the whole pool, because of the percentile. They get their own function, `poolScorer(method)`, in a new file. It takes the pool, the features and the base, and returns one integer for each post. `scorer`, `rankPool` and `buildPool` keep their signatures, so the backend does not change.

All parts are integers in units of 1/1,000,000:

```
E(p) = floor(below(p) · 10^6 / (N − 1))          below = pool posts with a strictly lower base score; N = 1 gives 0
S(p) = floor((A·(n + 1) + n) · 10^6 / (2(n + 1)))        the Social Boost
T(p) = floor(social_V1(p) / 2 · 10^6)            the trust of V1; its largest value is 2
C(p) = floor(community_V1(p) · 10^6)             already between 0 and 1
K(p) = floor(n_topic(p) / N_u · 10^6)            share of the user's earlier positives on the topic of p; 0 with no history

score(p) = w_e·E + w_s·(S or T) + w_c·C + w_t·K          weights are whole tenths, and their sum is 10
```

If every S, T, C and K of the pool is 0, the score is E alone. Without this rule, `w_e` = 0 would give every post the same score.

| Method id | Parts | Tuned | Data |
|---|---|---|---|
| `TD` | base score | γ, g | all |
| `B+trust` | E, T | `ws` | all |
| `B+boost` | E, S | `ws` | all |
| `B+boost-noauthor`, `B+boost-noengager` | E and one half of S | the `ws` of `B+boost` | all |
| `B+comm` | E, C | `wc` | synthetic v2, `syn-W2M-M` |
| `B+topic` (the Topic-only baseline) | E, K | `wt` | synthetic v2 |
| `HV2` | E, S, C | `ws`, `wc` | all; `wc` = 0 on Digg and Bluesky, where it equals `B+boost` |

`B+topic` can choose `wt` = 10, which is topic only. It reads the true hidden topic of each post, so it is a strong opponent. The prior strength `m` stays 5.

**2. The strong base.** For each real dataset, and for each synthetic world, it is the method of BL2, BL4, BL5 and TD, at its best grid point, with the highest validation NDCG@10 over all users. A tie goes to the earlier method. For a synthetic world the value is the mean over its five seeds, so one world has one base and one set of weights.

**3. Synthetic v2.** Five master seeds, 20270101 to 20270105, 5,000 users and 20,000 posts. Six worlds, and only one influence changes at a time:

| World | Homophily | Social influence | Community influence | Role |
|---|---:|---:|---:|---|
| N0 | 0 | 0 | 0 | null world, gate |
| B0 | 0.7 | 0 | 0 | shared interests only |
| S1, S2 | 0.7 | 2, 8 | 0 | social influence; S1 is the confirmatory world |
| C1, C2 | 0.7 | 0 | 2, 8 | community influence |

- *Topics and communities.* 20 topics and 40 communities. Each community has one main topic (share 0.6) and two side topics (0.2 each), so two communities share each main topic. A community post draws its topic from these shares. The hidden topic goes to a seventh file, `post_topics.csv`.
- *Followees.* The group of a user (0, 1–4, 5–19, 20+) is drawn with the shares of Digg's ranked test users: 43.1%, 31.4%, 16.4% and 9.1% (`p7-main/density.csv`). The tail of the last group is set so that the mean list is near Digg's 24.26. v1 also returned half of the links. v2 does not, because it would move users out of their group and no score reads mutual links.
- *Activity.* Unchanged from v1 (calibrated to Digg).

**4. Bluesky (`bluesky2023`).** Only root posts are items. A like, a repost or a direct reply is a positive. The rules, each with a count of dropped rows: one positive for each user and post (the earliest); no positive on an own post; no positive at or before the time of its post; no event outside the dates of the files; the earliest follow of a pair; no self-follow. Users and posts get whole numbers in the order they first appear. The text is never kept. Blocks exist in the files and are not used; this is a stated limit.

**5. E9.** A new command, `audit`, uses the same `prepareItem` and features as the harness, so its groups and pools are those of P7. It reads the V1 weights from `p7-main.json`. It writes:

| File | Content |
|---|---|
| `reach.csv` | by history group and by followee group: users, candidate recall, share with a followee, share of pool posts and of test posts with a social signal (author part, engager part, both) |
| `dist.csv` | percentiles 10, 50, 90, 99, the mean and the non-zero share of likes, age, engagement, V1 social score and trust, for the test post, the pool, and the top 10 of BL2 and of BL5 |
| `rank_shift.csv` | rank of the test post under BL1, BL3, BL2 and H, and how it moves from BL2 to H |
| `checks.csv` | repeated interactions, follows dated after t, left-out test posts, and the reach again with every follow edge turned around |
| `foryou.csv` | the real For You: share of valid test posts written by a followee, with no window (its candidate recall) |

The causes tested: *(1) age counts too little* — the age of the top 10 of BL2 against the test posts, and then E10, where BL2 and TD at γ = 1 have the same counts and only the time part differs; *(2) the signal does not reach the test post* — `reach.csv`; *(3) trust gets thin with many followees* — the trust behind the test post by followee group, and `B+trust` against `B+boost`.

**6. Statistics.** A new file, `pairs.csv`, so that `compare.csv` keeps its columns. One row for each pair (method, reference), metric (NDCG@10, Recall@10) and group: both means, the mean difference, the 95% paired bootstrap interval, the effect size `d_z` (mean difference / standard deviation of the differences), n, and the label "confirmatory" or "exploratory". Groups: the history groups, the followee groups, and three special ones: no history but at least one followee; at least one pool post with a social signal; no followee and no community. The second one looks at the pool and not at the test post, because a group chosen by the test post would favour the method.

The five seeds of a world are joined into one test with all their users, and the gain of each seed is reported too.

**7. The confirmatory plan (H3), to be locked at Stop B.**
- Comparison: `B+boost` − its base, NDCG@10. Family F3 has three rows: groups 0–4, 5–19 and 20+. Holm runs inside the family. Everything else has an interval and no p-value.
- H3 passes on a dataset when, for group 0–4, the Holm p is below 0.05 and the interval is above 0. On world S1 the gain must also be above 0 in each of the five seeds.
- Two tests, each judged alone: `bluesky2023`, and S1.
- Gate: on N0, `B+boost` with the base and weight of S1 must not beat its base (the interval over all users must not lie above 0). If it does, stop and look for a bug.

**8. Running it.** One run for each real dataset and one for each world, so they can run side by side, at most three at a time because of memory. Digg runs with small ones only. Tuning needs only the rank of the test post and not a sorted list: the rank is 1 + the number of posts that come before it. The parts E, S, T, C and K are computed once per user, and each weight only adds them up again. Both are new code for round 2; the P7 path is not touched.

**Rejected options:**

| Option | Why not |
|---|---|
| Change `H` or `scorer()` to see the pool | It risks the P7 results, the parity test and the live feed |
| Put the new values into `frozen-v1.json` | A test ties it to nine datasets, and section 7 asks for a new version |
| Min-max instead of the percentile for E | One post with very many likes would push all others near 0. The supervisor also asks for the percentile |
| Our older Hv2 (BL4 base + α·social, `h1-negative-result-and-hybrid-v2.md`) | Same idea, but the supervisor's form has weights that are easier to read. Two formulas would mean more tests |
| Tune the weights for each seed | Five different V2s for one world, hard to explain |
| A larger F3 family (every K and group, 15 rows as in F1) | It makes the one question that matters harder to answer. The other rows are still reported, with intervals |
| Leave the test out and tune on Bluesky's test users | It would make the only fresh real data exploratory |

### Workflow and sequence diagrams

The order of the work, with the two stops:

```mermaid
sequenceDiagram
    participant A as Author
    participant D as Datasets
    participant H as Harness
    participant R as round2 command
    H->>H: audit digg2009 and syn-W2M-M (E9)
    D->>D: gen2 (30 datasets), adapt:bluesky, check
    D->>H: record T, commit synthetic-v2.json and frozen-v2.json (lock 1)
    H->>R: p11-base-* on validation (E10)
    R->>R: choose the strong base of each dataset and world
    R->>A: Stop A: causes, bases
    A-->>R: go on, or change the formula with a reason
    R->>H: weight configs
    H->>R: p11-weights-* on validation (E11, E12)
    R->>A: Stop B: H3, weights, groups, seeds, pass rule
    A-->>R: approve (testApprovedBy), commit (lock 2)
    R->>H: test configs
    H->>H: N0 gate first, then every p11-test-* once (E13, E14)
    H->>R: report2: final table, figures data
```

One user in one run:

```mermaid
sequenceDiagram
    participant H as run.ts
    participant P as @breadit/ranking
    H->>P: userFeaturesAsOf, buildPool (as in P7)
    H->>P: scorer(base) for every pool post
    H->>P: poolParts(ctx, pool, features, base, topics)
    P-->>H: E, S, T, C, K as whole numbers
    loop each method and weight
        H->>P: combine(parts, weights)
        P-->>H: one whole number per post
        H->>H: rankPool (test) or rankOf (tuning)
    end
```

### Failure modes

| # | What can go wrong | How we notice | How we resolve it |
|---|---|---|---|
| F1 | A change for v2 moves a v1 result | `results:manifest` after the code change, before new results are added; golden tests | Undo it. v2 gets its own file instead of a new branch in v1 code |
| F2 | V2 sees the future | The leakage test runs on every new method, and on the topics of the user's history | Every part is built only from `UserFeatures`, `PostFeatures` and counts made with the `AsOf` rule |
| F3 | Rounding makes ties that decide the order | Test: a pool of 4,000 posts with different base scores gives 4,000 different E | Unit 10^6: the step between two percentiles is at least 250 |
| F4 | `rankOf` differs from the sorted list | Test on random pools with many ties: `rankOf` equals the position in `rankPool`, for both tie-breaks | Fix `rankOf`; the test path uses `rankPool` anyway |
| F5 | The test split of new data runs before the lock | `validateConfig` refuses it without `testApprovedBy`; `round2 --approve` needs both tuning stages with correct hashes; `audit` refuses the test split of a new dataset while its test config is not approved | Nothing runs. If it did run, the dataset becomes exploratory and the report says so |
| F6 | The generator is adjusted after seeing a V2 score | Lock 1 is older than the first `p11-base` result; every manifest holds the SHA-256 of the config | A later change needs new seeds and a line in the change log |
| F7 | A followee group is still too small, or a community still equals a topic | `check` on the v2 datasets: at least 100 kept test users in each followee group and in 0–4; the largest topic share of a community is below 0.8 | Change a chosen parameter before lock 1 |
| F8 | Bluesky files change or are cut off | SHA-256 of all 135 files in `bluesky2023.json`; the adapter stops on the first difference | Download again. If upstream changed, keep our copy and say so |
| F9 | Post text or account ids get into git | A test looks at every output of the adapter for text and for `did:`; raw files and `eval/data/` are git-ignored; committed files hold only numbers | Stop, remove the file before any commit |
| F10 | The pool cap hides many Bluesky test posts (a week has about 6,300 root posts, the cap is 2,000) | `leftout.csv`, candidate recall in the final table | Keep the frozen pool. Our count kept 337 of 388 in group 0–4 |
| F11 | The best weight or grid point is at the edge | `round2` prints a warning for every chosen edge | Weights: 0 and 10 are natural ends. γ and g: report it at Stop A, and the author decides |
| F12 | The run is out of memory or too slow | Digg took about 3 GB in P7; time the smallest world first and tell the author the estimate | Fewer runs at a time; then the cut order of the Spec |
| F13 | The chosen `ws` is 0, so `B+boost` equals its base | The gain is exactly 0 | A valid result: on validation the social signal added nothing. H3 fails there |
| F14 | The N0 gate fails | `round2` stops after the N0 run | No other test result is used until the bug is found |

### Code files

| File | New or changed | Purpose |
|---|---|---|
| `packages/ranking/src/types.ts`, `index.ts` | changed | `'TD'` in `MethodId`; `PoolMethodId`, `BaseSpec { method, params }`, `PoolParts`, `TopicInfo` |
| `packages/ranking/src/scorers.ts` | changed | `case 'TD'`; exports `socialTerm` and `communityTerm` for the pool scorer. The v1 cases are not edited |
| `packages/ranking/src/pool-scorer.ts` | new | `poolParts(ctx, pool, feats, base, topics?)`, `combine(method, parts, weights)`, `poolScorer(method)`, `percentiles(scores)` |
| `packages/ranking/src/rank.ts` | changed | `rankOf(pool, scores, target, tieBreak)` |
| `packages/ranking/src/pool-scorer.spec.ts`, `scorers.spec.ts`, `rank.spec.ts` | new, changed | The unit tests of DW3, F3 and F4 |
| `eval/config/synthetic-v2.json` | new | Parameters and worlds of v2, each "calibrated" with its source or "chosen" with its reason |
| `eval/config/frozen-v2.json`, `eval/src/frozen.ts`, `frozen2.test.ts` | new, changed | The new frozen values, `loadFrozen2()`, `allCutTimes()`; the test compares them with super-plan section 7 |
| `eval/src/generator/v2/` (`config`, `follows`, `communities`, `posts`, `generate`) | new | The stages that differ from v1. Users and interactions are the v1 code |
| `eval/src/generator/interactions.ts` | changed | The size of the membership array comes from the number of communities; v1 output is the same |
| `eval/src/canonical/schema.ts`, `dataset.ts` | changed | The optional table `post_topics.csv` (`post_id, topic`) and `Dataset.postTopics` |
| `eval/config/bluesky2023.json`, `eval/src/adapters/bluesky.ts` | new | The file list with SHA-256, the rules, the adapter and its counts |
| `eval/src/checks/format.ts`, `run.ts`, `v2.ts` | changed, new | The optional table; the v2 checks of F7; the bucket table for Bluesky and v2 |
| `eval/src/harness/config.ts` | changed | New methods and params; config keys `base` (per dataset) and `pairs`; "a sum of 10" for the weights |
| `eval/src/harness/run.ts` | changed | Pool methods in `scoreItem`; the in-memory fields for the special groups; the rank-only path for tuning |
| `eval/src/harness/tuning.ts` | changed | The grids of γ, g and the weights |
| `eval/src/harness/round2.ts` | new | `round2 base`, `weights`, `test` and `--check`, `--approve`: reads the tuning files (hash-checked), chooses, and writes the next configs. The P7 `freeze.ts` is not touched |
| `eval/src/harness/pairs.ts` | new | `pairs.csv`, family F3, `d_z`, the joined seeds, the H3 and N0 verdict lines |
| `eval/src/metrics.ts` | changed | New ids at the end of `METHOD_ORDER` |
| `eval/src/audit.ts`, `eval/src/report2.ts` | new | E9; the final table and the figure data in `.docs/results/p11-report/` |
| `eval/src/cli/` (`generate2`, `adapt-bluesky`, `round2`, `audit`, `report2`), `eval/package.json` | new, changed | The commands `gen2`, `adapt:bluesky`, `round2`, `audit`, `report2` |
| `eval/config/runs/p11-*.json` | new | Written by `round2`, never by hand |
| `scripts/repro/thesis-repro.mjs` | changed | The round-2 steps, and the check of the Bluesky files |
| `docs/Round-2/round2-report.tex`, `.pdf` | new | The report for the supervisor, in Vietnamese, with pgfplots charts that read the CSV files |
| `.docs/super-plan.md`, `.docs/implementation-plan.md`, `.docs/datasets.md`, `docs/System_Architecture.md`, `docs/Guidance-Manual/{en,vi}/03, 04, 05, 11`, `CLAUDE.md` | changed | Phase P11, H3, section 7 rows, contracts 2.2, 2.6 and 2.7, the two datasets, the new commands |

LaTeX macros for round 2 are not made here. They come with Draft 3, when it is clear which numbers the text needs.

### Data, schema and cache changes

- **Prisma, Redis, the live app:** none.
- **New datasets** in `eval/data/` (git-ignored): `syn2-<N0|B0|S1|S2|C1|C2>-r<1..5>` and `bluesky2023`. Raw Bluesky files in `datasets/raw/bluesky2023/` (git-ignored, 178 MB).
- **New results:** `.docs/results/p11-e9-digg`, `p11-e9-w2m`, `p11-base-*`, `p11-weights-*`, `p11-test-*`, `p11-report`. All are Class D and go into the merged manifest.
- **New frozen values** (new rows of super-plan section 7; no old row changes):

| Item | Value |
|---|---|
| Score unit of the new methods | integer, 1/1,000,000 |
| Time-decay grid | γ 0.5, 1.0 · g 0.6, 1.0, 1.5, 1.8, 2.4 |
| Weight grid | 0 to 1 in steps of 0.1, sum 1 |
| Seeds and size of synthetic v2 | 20270101 to 20270105 · 5,000 users, 20,000 posts |
| World parameters of v2 | `eval/config/synthetic-v2.json` and its SHA-256, at lock 1 |
| T of the new datasets | the rule `q` = 0.8; values at lock 1 |
| H3, family F3, the N0 gate | part 7 above, at Stop B |

- The master seed 20261014 stays the seed of the bootstrap and of the randomization test. K, the buckets, `m`, the window and the pool cap do not change.

### Amendment 1 (Stop A, 2026-12-31, agreed by the author)

**The V2 formula stays as designed.** E9 and E10 gave no reason to change it. From here on it does not change.

**New check: how old must a follow be to count? (Bluesky, exploratory)** On the validation split, 81.1% of the test posts of group 0–4 have a social signal. When only follows older than 1 hour count, it is 57.1%, and for 1 day 41.6% (`run_output.txt`, Step 11). A user may see a post, follow its author and like it in one visit. The as-of rule allows this, but then the follow does not predict the like.

- H3 is tested as designed, with the as-of rule.
- Two more test runs on `bluesky2023`: `p11-test-bluesky-f1h` and `p11-test-bluesky-f1d`. They use the same users, pool, base and weight, and ignore every follow younger than 1 hour (3,600 s) or 1 day (86,400 s) at the test time, for the author part and for the engager part. Methods: the base, `B+trust`, `B+boost`. The groups stay those of the main run. They have intervals and no p-value.
- Rule for the text, fixed now: if the interval of `B+boost` − base in group 0–4 is not above 0 at 1 hour, the report says that the gain comes mostly from follows made just before the like.
- Code: an optional config key `minFollowAgeSec`, applied where the harness builds the followees for the scores (`run.ts`). Without the key, nothing changes. `round2 test` writes the two configs.

**Two checks on the validation split before Stop B,** so that a bug is found before the test: the N0 gate (`B+boost` with the base and weight of S1 on N0), and the two follow ages on Bluesky.

### Amendment 2 (Stop B, 2026-12-31, agreed by the author)

**Add BL0 as a reference.** BL0 is the production "For You": posts of followed authors first, newest first. It was not a candidate for the strong base, because it already uses the follow graph. On the validation split of `bluesky2023` it is far above V2 (NDCG@10, all users: BL0 0.463, `B+boost` 0.317, base 0.152; group 0–4: 0.487, 0.422, 0.156). Leaving it out of the test table would hide the best simple method.

- BL0 runs in every `p11-test-*` config except N0, with the pairs BL0 − base and `B+boost` − BL0. Intervals, no p-value, not in F3. H3 stays as designed.
- Rule for the text, fixed now: when the interval of `B+boost` − BL0 over all users of `bluesky2023` lies below 0, the report says next to the result of H3, and in the summary, that the plain following feed is better than V2 there.
- Why BL0 is strong there (validation): 74.2% of the test posts are by a followed author, and the median pool holds only 19 posts of followed authors. The Following tab of Bluesky's beta app was a timeline by time (PopSci review of the beta), so users probably saw these posts first. The data has no record of what was seen, so this is a reading and not a result.
- With BL0 as the base of the unchanged V2 formula, the best `ws` on validation is 0 and every other weight is lower, in all three groups (`run_output.txt`, Step 13). So the count of followees who liked a post adds nothing to "followed and new" on this data.

### Amendment 3 (after the close, 2026-12-31, agreed by the author)

**Compare the Social Boost with BL6.** The supervisor's feedback asks for it (section 3.2 and the E12 slide), and this design left it out by mistake. BL6 is the engagement score of V1 plus α times the number of followees involved, with no trust weights.

- **Exploratory only.** The test splits of round 2 were already used when this was planned. Nothing of H3 changes.
- α from the frozen grid, chosen on validation: NDCG@10 over all users, the mean of the five seeds for a world, a tie goes to the smaller value. Chosen: `bluesky2023` 256, B0 8, S1 32, S2 512, C1 16, C2 8. On `bluesky2023` the values from 256 up are equal.
- Runs: `p11-bl6-tune-bluesky`, `p11-bl6-tune-worlds` (validation), `p11-bl6-test-bluesky`, `p11-bl6-test-worlds` (test). The base and the weights of `B+trust` and `B+boost` are those of the main runs, so their numbers must be the same again.
- The report also gets what the feedback asks for and it did not have: the percentiles of the engagement and the social score, the number of followees by history group, and the two papers the supervisor named (Hodas and Lerman 2014; Shalizi and Thomas 2011).

### Amendment 4 (after the close, 2026-12-31, agreed by the author)

**Try other splits of the two halves of the Social Boost, on validation only.** The feedback says that the two 0.5 factors are a first guess and need validation (section 3.2 and the E12 slide). This design kept them fixed, and the ablations only tried the two ends. The rules below were written before any number was seen.

- **Formula.** S = λ A + (1 − λ) n / (n + 1), with λ from 0 to 1 in steps of 0.1. λ = 0.5 is the Social Boost of round 2. The weight `ws` runs over the same frozen grid, so there are 110 points and the base alone.
- **Choice.** The rule of round 2: the best NDCG@10 over all validation users, for a world the mean of its five seeds. On a tie the smaller `ws` wins, then the λ closest to 0.5, then the smaller λ.
- **An honest gain.** The best of 110 points looks better than it is on the users who chose it. So the users are split in two halves by the parity of their id: each half is scored with the point chosen on the other half, for λ free and for λ = 0.5. The difference has a paired bootstrap interval. This number is the one to report, not the best cell of the grid.
- **What it can show.** The gain is called clear only when that interval is above 0. Group 0–4 is reported next to it, and nothing is chosen on it.
- **Validation only.** No test split is run. V2, H3, the frozen values and every result of round 2 stay as they are. A new λ would need new data to be confirmed.
- **Checks.** At λ = 0.5 every point must equal the committed `tuning.csv` of the weight runs, or the command stops.
- **Code.** `eval/src/boost-split.ts` with its test and `src/cli/boost-split.ts` (`npm run boost-split -w @breadit/eval`). It uses the parts that `poolParts` already gives, so `packages/ranking` does not change. Output: `.docs/results/p11-boost-split/`. One more step of `thesis:repro`.
