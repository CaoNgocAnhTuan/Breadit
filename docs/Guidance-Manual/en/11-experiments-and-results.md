# 11 · The experiments and what the results mean

[Guidance Manual](../Guidance-Manual.md) · English · [Tiếng Việt](../vi/11-experiments-and-results.md)

**After reading this you can:** say what question each experiment asks and which run answers it; read every column of a results file and of a report table; give the main numbers and say what they mean; follow one number from one user's ranking to the macro in the thesis; and say what the thesis can claim and what it cannot. This is the background of thesis Chapters 6 and 7.

Sources: super-plan P7 (the experiment table and the status), `.docs/results/p7-report/results.md` (all tables), the run folders in `.docs/results/`, implementation-plan §2.7 (the results files) and §3.3–§3.5 (Holm families, the reading of H1, the H0 gate), and the P7 note for the supervisor (`.docs/works/2026-11-11-p7-offline-experiments/results-note.md`). How a number is made: [05](05-evaluation-protocol.md). When a gain is real: [06](06-statistics.md). Terms: [09 Glossary](09-glossary.md).

**Status.** The numbers are copied from `results.md` on 2026-11-19, after task `p9-report-macros`. They are typed here so you can read them; the thesis never types them and uses the macros. If a run changes, `results.md` is right and this file is fixed.

---

## 1. The experiments at a glance

| ID | Question | Data | What is compared | Run folder |
|---|---|---|---|---|
| Tuning | Which α and β (and the one parameter of each tuned baseline) are best? | validation items only | grid points | `p7-tune-main`, `p7-tune-worlds` |
| H0 gate | Do the follow terms win where follows are random? | `syn-W0-M` | H-follow against BL2 | `p7-h0` |
| E1 | How do all methods compare? | `syn-W2M-M`, `digg2009` | the nine methods | `p7-main` |
| E2 | Does the hybrid help users with little history? (RQ1, H1) | the same two | H against BL2, by history group | `p7-main` |
| E3 | Does the gain grow with social density? (RQ2, H2) | the three W2 cells, `digg2009` | H against BL2, by number of followees | `p7-main`, `p7-e5-worlds` |
| E4 | Which term matters? | `syn-W2M-M`, `digg2009` | the ablations and the prior strength `m` | `p7-e4-terms`, `p7-e4-m0`, `p7-e4-m2`, `p7-e4-m10` |
| E5 | Is the result built into the data? | the five worlds and a shuffled copy | H against BL2 in each world | `p7-e5-worlds`, `p7-e5-shuffle`, `p7-h0` |
| E6 | Do ties change the result? | the two main datasets | the reversed tie-break | `p7-e6-ties` |
| E7 | What does the new feed cost? (Class R) | `syn-W2M-M` loaded into Postgres | `chrono`, `engagement`, `social` in the live app | `p7-e7` |
| E8 | Does the pool size change the result? | `syn-W2M-M` | H, BL2 and BL6 with the larger pool | `p7-e8-pool` |

The order was fixed in advance: tune on the validation items, freeze the choices into ten test configs, let the author approve them, then run the test split **once**. E7 ran afterwards on the live backend. `p7-report` turns all of these into macros and tables.

## 2. How to read a results file

Each run folder holds a `manifest.json` (config, Node version, SHA-256 of each file) and the CSV files of implementation-plan §2.7. The two you will read most:

**`summary.csv`**: one row per method, K and history group.

```
dataset,split,method,k,bucket,n_users,recall,ndcg
```
`n_users` is the number of test users in the group after the left-out users are removed. `recall` and `ndcg` are the means over those users.

**`compare.csv`**: one row per comparison. A real row of `p7-main`:

```
dataset,family,method,ref,k,bucket,n,mean_diff,ci_low,ci_high,p_raw,p_holm
syn-W2M-M,F1,H,BL2,10,0-4,174,0.023061,-0.002358,0.051290,0.097190,0.680332
```

| Cell | Meaning |
|---|---|
| `F1` | the confirmatory family (H − BL2 for each K and group); `F2` is H against the other baselines; `none` has no p-value |
| `H`, `BL2`, `10`, `0-4` | H against BL2, NDCG@10, users with 0–4 earlier interactions |
| `174` | users in the comparison |
| `0.023061` | the **gain**: the mean over users of (NDCG of H − NDCG of BL2) |
| `-0.002358`, `0.051290` | the 95% paired bootstrap interval of the gain |
| `0.097190` | the p-value of the paired randomization test, alone |
| `0.680332` | the same p after Holm correction inside the family |

The other files: `coverage.csv` (Coverage@K per method), `leftout.csv` (test users and left-out users per group), `density.csv` (the gain per followee bin, for E3) and `tuning.csv` (one row per grid point, `chosen` = 1 for the choice).

**Report tables and macros** show 3 decimals. A macro whose name ends in `Full` keeps all 6 (for example the Digg row below). A tuning value is printed as written (`1024/1024`).

## 3. Before the test split

**Tuning.** Each tuned method gets the grid value with the highest validation NDCG@10; a tie goes to the smaller value (super-plan §5). The choices:

| Dataset | H (α/β) | BL2t (age weight) | BL4 (divisor, s) | BL5 (gravity) | BL6 (α) |
|---|---|---|---|---|---|
| `syn-W2M-M` | 1024/1024 | 0.125 | 720000 | 0.6 | 16 |
| `digg2009` | 1024/0 | 4 | 45000 | 1.5 | 1024 |

What it means:
- **H chose the top of the grid** on `syn-W2M-M`. The best value could be larger. But the curve is flat there: the validation NDCG@10 is 0.048086 at 512/512 and 0.048342 at 1024/1024. This is a limitation to state, not an error.
- **On Digg, β = 0** only because Digg has no communities: every β gives the same score, and the tie goes to the smaller value.
- **BL2t on Digg chose the largest age weight (4).** The data ask for much stronger time decay than production uses (0.25 per hour). Keep this in mind for E1.

**Two changes, made from validation results only** (super-plan change log 0.25):
- **The H0 gate moved to H-follow.** On W0 the full H beat BL2 on validation, almost only through the community term. In the generator a community is a topic, so that term carries topic interest even with no influence. H-follow has only the follow terms, and follows are random in W0, so it is the clean null test.
- **The grids were widened**, because the choices sat at the edge: the α and β grid from a top of 16 to 1,024, and each baseline grid past its edges (super-plan §7).

## 4. The H0 gate

**Result:** on W0, H-follow − BL2 = 0.001, interval −0.004 to 0.006. **The gate passes.**

**What it means:** when follows are random, the follow terms give no gain. So the follow features do not leak the answer, and the other results can be used. (Leakage is also tested directly in P5: changing every event after a user's test time leaves the user's rows unchanged.)

## 5. E1: all methods

NDCG@10, all users (Table e1):

| Method | `syn-W2M-M` | `digg2009` |
|---|---|---|
| BL0 (stands for the production For You) | 0.005 | 0.026 |
| BL2 (production Explore) | 0.009 | 0.024 |
| BL2t (BL2, tuned age weight) | 0.011 | 0.027 |
| BL4 (Reddit hot) | 0.009 | **0.197** |
| BL5 (Hacker News) | 0.009 | **0.199** |
| BL6 (plain follow count) | 0.011 | 0.025 |
| H (hybrid) | **0.054** | 0.024 |

**What it means:**
- **Synthetic:** H is about six times BL2 and far above every baseline. The data have influence and topic communities, and H uses both.
- **Digg:** H equals BL2, and the two "hot" formulas are about eight times better. Digg stories are all front-page stories with many votes; what predicts the next vote is how fresh a story is. BL4 and BL5 divide by a power of age; BL2 only subtracts a small linear age term.
- **Coverage@10:** on `syn-W2M-M`, H covers fewer distinct posts than BL2 (0.210 against 0.250); on Digg both are 0.144. A personal score concentrates on what each user already likes.

**Against BL0, which stands for today's For You.** H1 compares H with BL2. The For You feed of today is a time order, and BL0 stands for it: the live feed shows only your posts and those of your followees, and BL0 adds the rest of the pool after them. This comparison was planned (family F2) and is in the table `for-you`. H minus BL0, NDCG@10:

| Dataset | Group | Users | BL0 | H | Gain | 95% interval | p (Holm) |
|---|---|---|---|---|---|---|---|
| `syn-W2M-M` | 0–4 | 174 | 0.007 | 0.035 | 0.028 | 0.008 to 0.052 | 0.315 |
| `syn-W2M-M` | all | 541 | 0.005 | 0.054 | 0.049 | 0.034 to 0.066 | 0.008 |
| `digg2009` | 0–4 | 20,644 | 0.022 | 0.029 | 0.007 | 0.005 to 0.009 | 0.008 |
| `digg2009` | 20+ | 23,142 | 0.036 | 0.021 | −0.016 | −0.018 to −0.013 | 0.008 |
| `digg2009` | all | 64,573 | 0.026 | 0.024 | −0.003 | −0.004 to −0.001 | 0.008 |

On Digg, H and BL2 score almost the same, so these differences show engagement order against time order, not the social signals. New users do better with engagement order. Users with 20 or more interactions do better with newest first, also without follows (BL1 gives them 0.033).

**Why all values are small.** Each user has one test post, and the method ranks the whole pool (up to 2,000 posts). NDCG@10 is 0 unless that one post is in the top 10. Compare methods with each other, never with NDCG values from papers that sample 100 negatives (document 05).

## 6. E2: users with little history (H1)

H1 passes on a dataset only if, in the F1 row for NDCG@10 and group 0–4, **both** hold: the Holm p is below 0.05 **and** the interval's lower end is above 0 (implementation-plan §3.4).

| Dataset | Group | Users | BL2 | H | Gain | 95% interval | p (Holm) |
|---|---|---|---|---|---|---|---|
| `syn-W2M-M` | 0–4 | 174 | 0.012 | 0.035 | 0.023 | −0.002 to 0.051 | 0.680 |
| `syn-W2M-M` | 5–19 | 177 | 0.013 | 0.043 | 0.031 | 0.003 to 0.059 | 0.378 |
| `syn-W2M-M` | 20+ | 190 | 0.003 | 0.082 | 0.078 | 0.048 to 0.112 | 0.002 |
| `digg2009` | 0–4 | 20,644 | 0.029 | 0.029 | 0.000117 | 0.000015 to 0.000225 | 0.335 |

The figure data is `fig-e2-history.csv`: the F1 rows of H against BL2 at K = 10 for all five groups (0, 1–4, 0–4, 5–19, 20+) of both datasets, with the cells as written in `compare.csv`.

**Synthetic:** the interval contains 0 and the p is high, so **H1 fails**. The gain is positive, but with 174 users it cannot be told apart from 0.

**Digg:** the interval is above 0, but the Holm p is 0.335, so **H1 fails** on the p condition. Two lessons:
- **Holm can turn a small p into a large one.** The raw p is 0.030. Holm sorts the 15 p-values of the family; this one is the 5th smallest, so it is multiplied by 15 − 5 + 1 = 11: 0.030497 × 11 = 0.335. On `syn-W2M-M` the raw p 0.097190 is the 9th smallest and is multiplied by 7: 0.680. (Document 06 explains Holm.)
- **Significance is not size.** Even if the Digg gain were "real", it is about 0.0001 NDCG: nothing a user would notice (document 06, effect size).

**The surprise:** on `syn-W2M-M` the gain **grows with history**: 0.023 for 0–4, 0.031 for 5–19, 0.078 for 20+. The 20+ row is the only F1 row at K = 10 where both conditions hold. With little history the smoothing gives every followee and community the same weight, so the score cannot be personal yet; with more history the counts take over (Chapter 7).

**The groups of the Orientation (exploratory, added 2026-11-25).** The supervisor's Orientation asked for Recall@10 with other bounds: 5 or fewer earlier interactions against more than 20. `npm run orient -w @breadit/eval` computes it from the per-user ranks of `p7-main` (`.docs/results/p9-orient-groups/groups.csv`; Chapter 6, Table "E2 with the groups of the Orientation"). It has a bootstrap interval and no p-value, because the bounds were chosen after the test run. On `syn-W2M-M` the "5 or fewer" group (194 users, the 174 of group 0–4 plus the users with exactly 5) has a Recall@10 gain of 0.062 (0.015 to 0.108) and an NDCG@10 gain of 0.038 (0.011 to 0.068): both intervals are above 0. The lesson is not "H1 passes": it is that a small group makes the result depend on where the bound is drawn. On Digg the gain is about 0 with every bound.

## 7. E3: social density (H2)

The gain of H over BL2 by the number of followees at test time (Table e3; figure data `fig-e3-density.csv`):

| Followees | W2 low | W2 middle | W2 high | Digg |
|---|---|---|---|---|
| 0 | 0.032 | 0.044 | 0.076 | 0.000 |
| 5–19 | 0.051 | 0.056 | 0.079 | 0.000 |
| 20+ | 0.020 | 0.030 | 0.071 | 0.000 |

(The bin 1–4 holds only one user in each synthetic world, so it is not read.)

**What it means:** H2 has two parts.
- **Part (a),** the gain grows with density: **not supported**. The gain does not rise with more followees.
- **Part (b),** the gain is about 0 for a user who follows nobody **and has no community**: this table cannot test it. The bin 0 also holds users with a community, and their community term gives the gain. Part (b) holds by construction: with both terms at 0, H equals BL2 ([00 §8.3](00-core-in-one-file.md)).

So **H2 is not supported**, because of part (a). The text of Chapter 6 (E3) says the same since 2026-11-28. This experiment measures density by followees only; H2 also names friend engagement in the pool, which was not measured. Also, in the synthetic data no user has a follow list of 1–9 accounts ([00 §2.3](00-core-in-one-file.md)).

## 8. E4: which term matters

The gain over BL2, all users, `syn-W2M-M` (Table e4):

| Variant | Gain |
|---|---|
| H (all terms, `m` = 5) | 0.045 |
| H-comm (community term only, α = 0) | 0.043 |
| H-follow (follow terms only, β = 0) | 0.007 |
| H without the author term | 0.046 |
| H without the engager term | 0.042 |
| `m` = 0, 2, 10 | 0.047, 0.051, 0.041 |

On `digg2009` every variant gains 0.000 (no H-comm row: no communities).

**What it means:** almost all of the gain comes from the community term. The follow terms add little, and the author term is not needed on these data. `m` = 2 is a little better than the frozen 5, but `m` was fixed before the test split, so it stays (tuning `m` is future work).

## 9. E5: is the result built into the data?

| Run | Gain | 95% interval |
|---|---|---|
| W0 (no influence, no homophily), own tuning | 0.012 | −0.000146 (table e5 shows 0.000) to 0.024 |
| W1 (homophily only) | 0.029 | 0.017 to 0.041 |
| W2 low / middle / high influence | 0.035 / 0.045 / 0.076 | all above 0 |
| H0 gate: H-follow on W0 | 0.001 | −0.004 to 0.006 |
| H on W0 with the `syn-W2M-M` values (topic signal) | 0.011 | −0.001 to 0.023 |
| `syn-W2M-M` with the engagement times shuffled inside each post | 0.042 | 0.026 to 0.059 |

The figure data is `fig-e5-worlds.csv`: one row for each row of table e5 (eight rows, the five worlds one by one), with a short `variant` id (`own-tuning`, `h0-gate`, `topic-signal`, `shuffled`) in place of the long label.

**What it means:**
- **Across the three W2 cells, the gain grows with influence**, so when there is more influence in the data, H gains more.
- **W0 and W1 still show a positive gain** without any influence. In W1 the interval is above 0. In W0 it contains 0, so the W0 gain is not clearly above 0. What H gains there comes from the topic signal of the community term: users keep liking the topics they liked before. That is prediction, not influence.
- **Shuffling the engagement times keeps most of the gain** (0.042 of 0.045). So the gain does not depend on who engaged first. This points to correlation (same tastes) more than influence (copying followees). The test follows the shuffle test of Anagnostopoulos et al. (2008), section 3.2, reference [23] of super-plan §10 ([14](14-reference-cards.md)).

## 10. E6 and E8: robustness

- **E6, ties.** With the reversed tie-break, NDCG@10 changes by at most 0.001 (BL4: 0.009 → 0.008 on `syn-W2M-M` and 0.197 → 0.196 on `digg2009`; BL5 on `syn-W2M-M`: 0.009 → 0.010; all others equal at 3 decimals). Ties do not change any conclusion.
- **E8, a larger pool** (14 days, 4,000 posts instead of 7 days, 2,000). On `syn-W2M-M`: H 0.054 → 0.048, BL2 0.009 → 0.008, BL6 0.011 → 0.010. Every method drops a little, and the order stays the same. The two pools do not have the same users: with the larger pool no test user is left out.

## 11. E7: the cost of the three feeds

E7 measures the live backend, so it is **Class R**: repeatable, not identical (document 07). The setup is frozen (super-plan §7): one machine, one virtual user, 100 requests per run (page 1 for each of the 100 parity pairs), five rounds with the first dropped, page cache off. A run counts only if no request fails, and none failed.

| `algo` | Median page 1 (ms) | 95% interval | p95 (ms) | Prisma queries per request |
|---|---|---|---|---|
| `chrono` | 35.851 | 35.615 to 36.005 | 40.011 | 19.65 (17 to 21) |
| `engagement` | 35.879 | 34.634 to 36.289 | 40.447 | 19.63 (17 to 21) |
| `social` | 35.836 | 34.906 to 36.102 | 39.766 | 19.70 (17 to 21) |

**What it means:** the intervals overlap, so on this setup the three feeds cost the same. The social score adds little next to loading the pool. These numbers compare the feeds on one machine for one user; they are not the speed of the app under load.

## 12. One number from start to end

We follow the H1 number of `syn-W2M-M`, the gain 0.023, from one real user to the thesis text. Every value below was read from the files or computed again on 2026-11-19, after the `thesis:repro` run had rebuilt `p7-main`.

**Step 1. One user and the test post.** User **414** of `syn-W2M-M` has no positive before the test time (history 0, so group 0, part of 0–4), follows 16 users, and is a member of four communities. The test item is event 19076: a like on post **15846** at t = 21751197 (seconds from the base epoch), after the cut time T = 21412417. Source: `eval/data/syn-W2M-M/interactions.csv` and the row of user 414 in `eval/results/p7-main/per_user.csv` (git-ignored, its SHA-256 is in `.docs/results/p7-main/manifest.json`).

**Step 2. What the methods see at t.** Post 15846 was written by user 830 (not a followee) in community 1, about 89.8 hours before t, and has 4 likes before t. Two of the likes come from followees of user 414 (users 17 and 799). User 414 joined community 1 before t. The pool is the newest 2,000 posts of the 7 days before t (2,142 were written in that window).

**Step 3. The two ranks.**
- **BL2** scores 4 likes − 0.25 × 89.8 hours ≈ −18.5: an old post with few likes. It ranks the post **1,054th**.
- **H** adds the two social parts. User 414 has no history, so the smoothing gives each of the 16 followees the trust 1/16, and each of the 4 communities the weight 1/4 (document 03). Social term: two followee likes, 2 × 1/16 = 0.125, times α = 1024 → +128. Community term: 1/4, times β = 1024 → +256. So H ≈ −18.5 + 128 + 256 ≈ 365.5, and it ranks the post **1st**.

The code gives the same ranks: `npm run rank -w @breadit/eval -- --dataset syn-W2M-M --method H --user 414 --asof 21751197 --before-event 19076 --top 1100 --config p7-main` prints 15846 first; with `--method BL2` it is at line 1,054. (The two term values are the formula of document 03 applied by hand; the code checks the ranks.)

**Step 4. One user's NDCG@10 and the paired difference.** NDCG@10 = 1/log2(r + 1) if r ≤ 10, else 0. For H: 1/log2(2) = **1**. For BL2: rank 1,054 > 10, so **0**. The paired difference of user 414 is **+1**.

**Step 5. The mean over the group.** Group 0–4 of `syn-W2M-M` keeps 174 users. The mean NDCG@10 is 0.034826 for H and 0.011765 for BL2, so the gain is **0.023061**. Computed again from `per_user.csv`, it equals `mean_diff` in `compare.csv` to every digit. Of the 174 users, H is better for 11, BL2 is better for 4, and 159 are equal: for most users neither method puts the test post in the top 10, so both get 0. A few users like 414 carry the whole mean, which is why the interval is wide.

**Step 6. The interval.** Resample the 174 paired differences with replacement 10,000 times (stream `bootstrap`) and take the middle 95% of the means: **−0.002358 to 0.051290** (document 06 §3). It contains 0.

**Step 7. The p-value.** Flip the sign of each difference at random 10,000 times (stream `permutation`) and count the shuffles whose |mean| is at least 0.023061: 971 of them, so p = (1 + 971) / 10,001 = **0.097190** (document 06 §4).

**Step 8. Holm.** This p is the 9th smallest of the 15 p-values in family F1 of `syn-W2M-M`, so Holm multiplies it by 15 − 9 + 1 = 7: **0.680332** (document 06 §6). The row is now complete:

```
syn-W2M-M,F1,H,BL2,10,0-4,174,0.023061,-0.002358,0.051290,0.097190,0.680332
```

**Step 9. From the cell to the thesis.** The report turns the cell into a macro and records where it came from (`.docs/results/p7-report/macros.csv`):

```
eTwoWTwoMNdcgTenZeroFourGain,0.023,p7-main/compare.csv,syn-W2M-M|F1|H|BL2|10|0-4,mean_diff
```

`results-macros.tex` defines `\newcommand{\eTwoWTwoMNdcgTenZeroFourGain}{0.023}`, and the thesis writes `\eTwoWTwoMNdcgTenZeroFourGain`, never "0.023".

**Step 10. Why you can trust the chain.** `compare.csv` and `per_user.csv` have their SHA-256 in `p7-main/manifest.json`; that manifest has its own hash in `.docs/results/manifest.json`; `npm run thesis:repro` rebuilds every file from the raw data and checks every hash (document 07). The 2026-11-19 run rebuilt `compare.csv`, `summary.csv` and the manifest of `p7-main` byte for byte.

**What this example teaches.** For a user with no history, H can still win, but only through the prior: "a post in a community you joined, liked by two people you follow". For most new users that is not enough to lift the test post into the top 10, so the gain is small and uncertain (H1 fails, Section 6).

## 13. What the thesis can claim, and what it cannot

**It can claim:**
- On synthetic data with influence, the hybrid ranks far better than the production Explore score over all users, mostly through the user's history in communities, and across the three W2 cells the gain grows with the strength of influence.
- The protocol does not leak (H0 gate, leakage test), and every offline number is rebuilt byte for byte by one command (document 07).
- The `social` feed in the app runs the evaluated code (the parity test) and costs the same as the other feeds.

**It cannot claim:**
- That the hybrid helps users with little history (H1 failed on both datasets).
- That the follow graph helps on real data (Digg: about 0), or that the community term works on real data (no real data had dated memberships).
- That a better NDCG means happier users: the evaluation is offline, one test post per user.

**So the default feed stays as it is.** The rule was set before the test split: "For You" switches to `social` only if H1 passes on both tests and the H0 gate passes (super-plan P7). H1 failed, so `FEED_DEFAULT_ALGO` stays empty, and `social` is an option.

## 14. Round 2: E9 to E14 (P11)

The numbers are from `.docs/results/p11-report/` and the `p11-*` run folders, copied on 2026-12-31. NDCG@10, test split, unless stated. The report for the supervisor is `docs/Round-2/round2-report.pdf`.

**Why V1 failed on Digg (E9).** The top 10 of BL2 has a median age of 97.4 hours, but the posts people voted for have 17.9. Only 9.8% of the test posts have a social signal. The most V1 can add (2,048 points) does not reach the top 10.

**A strong base (E10, validation).** Changing only how age counts lifts Digg from 0.093 (BL2) to 0.249 (Time-decay).

**H3.** It passes on Bluesky and fails on S1.

| Group | Bluesky: base → `B+boost` | gain [95% interval] | S1: base → `B+boost` | gain [95% interval] |
|---|---|---|---|---|
| 0–4 | 0.138 → 0.390 | +0.252 [0.202, 0.303] | 0.0085 → 0.0108 | +0.0023 [0.0005, 0.0042] |
| 5–19 | 0.183 → 0.284 | +0.101 [0.053, 0.151] | 0.0107 → 0.0139 | +0.0032 [0.0014, 0.0052] |
| 20+ | 0.213 → 0.127 | −0.086 [−0.116, −0.054] | 0.0092 → 0.0088 | −0.0004 [−0.0022, 0.0013] |

On S1 the Holm p is 0.025 and the interval is above 0, but one of the five seeds is below 0 (−0.0003). The locked rule asks for all five, so it is a fail.

**The plain following feed is better than V2 on Bluesky.** Over all users BL0 has 0.438 and V2 0.242, a difference of −0.196 [−0.219, −0.173]. Say this every time you say that H3 passed.

**Which part helps?** On Bluesky the author part alone gives 0.451, and the part with the engaged followees alone gives 0.075. With `w_s` = 1, V2 sorts the posts of followed authors by how many followees liked them and not by time, and that costs a lot. In the worlds S1 and S2 it is the other way round, because the generator puts the influence in the engaged followees. The author part is a little above BL0 only because it falls back to Hacker News for the 88 users with no followee post in the pool. That comparison was made after the test was seen, so it is an idea for later.

**Against BL6** (added after the test was seen, so exploratory). BL6 adds α times the number of followees involved to the old engagement score. On Bluesky the Social Boost is clearly better: 0.390 against 0.213 in group 0–4. In S1 and S2 it is the other way round: BL6 has 0.0143 against 0.0108, and 0.0225 against 0.0204. So do not say that the Social Boost is better than BL6 in general. The runs are `p11-bl6-*`.

**Digg.** The best social weight on validation is 0, so V2 equals its base (0.199). The social signal adds nothing there.

**The worlds.** Social Boost adds 0.0108 in S2 (strong social influence). The community term adds 0.0118 in C1 and 0.0350 in C2. In N0, V2 does not beat its base, so the gate passes. In B0, with shared taste and no influence, V2 still gains 0.0014 in group 0–4: a small gain is not proof of influence.

**Follow age.** On Bluesky the gain of group 0–4 is 0.252. It is 0.155 when only follows of at least 1 hour count, and 0.122 for 1 day. Over all users the gain at 1 day is no longer clear: +0.013 [−0.009, 0.035].

**What round 2 lets the thesis say.** Follow data helps new users when it reaches the posts they like (Bluesky), and adds nothing when it does not (Digg). The Social Boost is not better than a plain following feed on Bluesky. H1 and H2 keep their failed results.

## 15. Check yourself

1. Which run folder and file hold the H1 numbers, and which row?
2. Read the row `syn-W2M-M,F1,H,BL2,10,0-4,174,0.023061,-0.002358,0.051290,0.097190,0.680332`: what is each cell?
3. On Digg the interval of the H1 gain is above 0. Why does H1 still fail?
4. Why can a raw p of 0.030 become 0.335 after Holm?
5. On `syn-W2M-M`, which users gain most from H, and why is that the opposite of what RQ1 hoped?
6. Why does a gain on W0 not mean a bug, while a gain of H-follow on W0 would?
7. What does the timestamp shuffle in E5 tell you?
8. Why are the Digg "hot" baselines so strong, and what does BL2t's tuned age weight tell you?
9. Can E7 say how fast Breadit is for 1,000 users at once? Why not?
