# Facts of Chapter 3 (Methodology)

Text: `.docs/Thesis-Report-new/chapters/methodology.tex`. `R/` is `packages/ranking/src/`, `E/` is `eval/src/`, `SP` is `.docs/super-plan.md`, `IP` is `.docs/implementation-plan.md`, `LIT` is `.docs/literature.md`. The chapter has no result number and uses no result macro. The code, config and plan files below were opened on 2026-12-23. For a paper, the source that was opened is our note in LIT (or the extract), and the paper text only where a `refs-manual/txt/` line is given.

## 1. Facts

| Fact | Section | Source |
|---|---|---|
| RQ1, RQ2, H1, H2, H0 in the exact words (H1 without its pass rule, H0 first sentence only) | 3.1 | `SP:19`, `:21`, `:25`-`:27` |
| H1 has two co-primary tests, each reported alone | 3.1 | `SP:25`; IP §3.3 |
| H0 is checked first; follows are random in W0; a win means a bug or a leak | 3.1 | `SP:27`; `eval/config/synthetic-v1.json` W0 (h = 0, influence 0); `E/generator/follows.ts` (weight = popularity when h = 0) |
| The live feed and the evaluation use the same code for the pool, the scores and the order | 3.1 | `apps/backend/src/feed/feed.service.ts` and `E/harness/run.ts` both call `buildPool`, `scorer`, `rankPool` and `userFeaturesAsOf` of `@breadit/ranking`. Not the same: the counts of a post, `E/harness/post-features.ts` (fast index), tested against `postFeaturesAsOf` in `post-features.test.ts:45`, `:67` and `run.test.ts:324`. The text leaves this to Chapter 5 |
| Formula of H, engagement weights 1, 2, 3 and 0.25 | 3.2 | `R/scorers.ts:14`, `:29`, `:106`-`:118`; `R/explore.ts` |
| trust, social (author and engager term), community | 3.2 | `R/scorers.ts:59`-`:93`; SP §6 |
| A post outside a community gets 0 | 3.2 | `R/scorers.ts` `communityTerm` |
| A fraction with a zero denominator counts as 0 (no joined community; m = 0 with no history) | 3.2 | `R/scorers.ts:61`-`:62` (trust), `:73`-`:74` (community); `p7-e4-m0.json` runs m = 0 |
| A new user who follows nobody and has joined nothing gets the BL2 order | 3.2 | `R/scorers.ts:59`-`:93`: both signals are 0 when F_u, M_u and the history are empty |
| m = 5 | 3.2 | `frozen-v1.json` `priorStrength`; SP §7 |
| m-estimate: (count + m × prior) / (total + m), in the naive Bayes classifier | 3.2 | [29] §2.4 eq. 19 (LIT, entry [29], full text read). The use for trust, the even prior and m = 5 are ours (LIT D2: [29] gives no recommended m) |
| Score = floor(100 × score) for H and BL2 to BL6 (BL2t included); equal scores by post id, larger first | 3.2, Algorithm | `R/scorers.ts:17`-`:20` and the cases that call `fixed`; `R/explore.ts`; `R/rank.ts:15` |
| Algorithm lines 1-2 | Algorithm | `R/features.ts` `userFeaturesAsOf` (`:52`, `:56`, `:62`) |
| Algorithm lines 3-5: root, approved, not deleted, 7 days, not own, not blocked, not touched, newest 2,000 | Algorithm | `R/pool.ts:23`-`:36`; root posts only: contract in the comment of `R/pool.ts`, `feed.service.ts` query (`parentPostId: null`, no repost rows); `frozen-v1.json` `windowDays` 7, `poolCap` 2000 |
| Algorithm lines 7-13 | Algorithm | `R/features.ts` `postFeaturesAsOf` (engagers sorted by id); `R/scorers.ts` `socialTerm`, `communityTerm`, `hybrid` |
| Algorithm line 15 | Algorithm | `R/rank.ts:15` |
| BL0 to BL6, BL2t, H | 3.3, table | `R/scorers.ts:121`-`:175`; SP §5 |
| The live For You shows only posts of the user and the followees, and none from communities | 3.3 | `apps/backend/src/posts/posts.service.ts:275`-`:285` (`communityId: null`) |
| The author limit of Explore is not applied to any method | 3.3 | `posts.service.ts:357` (cap 3, page level); SP §5; no cap in `R/rank.ts` |
| BL5 is computed as a logarithm (same order up to the rounding) | 3.3 | `R/scorers.ts:149`-`:154` |
| Hot formula and Hacker News formula | 3.3 | [11] line 59 of `_sorts.pyx`; [12] (LIT, both full text) |
| BL2t, BL4, BL5, BL6 are tuned like H | 3.3 (table), 3.6 | `eval/config/runs/p7-tune-main.json`; `E/harness/tuning.ts` |
| Ablations keep α and β of H; m = 0, 2, 10 | 3.3 | `p7-e4-terms.json`, `p7-e4-m0.json`, `-m2`, `-m10` (α = β = 1024 on W2M; α = 1024, β = 0 on Digg) |
| Generator: order of the stages, 20 topics = communities, a community post has the topic of its community | 3.4 | `E/generator/generate.ts`; `synthetic-v1.json` `topics`; `E/generator/posts.ts:59` |
| Equation 3.6: interest · 1/(1 + age/24 h) · (1 + n_p) · (1 + g_s S) · (1 + g_c [member]), posts of 7 days | 3.4 | `E/generator/interactions.ts:29`-`:31`, `:112`-`:128`; `synthetic-v1.json` `freshnessTauHours` 24, `popularityPi` 1, `candidateWindowDays` 7 |
| Interest: 0.7 on the main topic plus 0.3 spread over all topics | 3.4 | `E/generator/interest.ts:3`-`:13`; `synthetic-v1.json` `interestSpread` 0.3 |
| S is the count that BL6 uses and that the follow terms weigh | 3.4 | `E/generator/interactions.ts:31`, `:116`-`:124`; `R/scorers.ts:156`-`:164`, `:83`-`:93` |
| A community is a topic, so the community term finds interest without influence | 3.4, 3.6 | `E/generator/posts.ts:59`; SP change log 0.25 |
| Same random streams for all worlds; h 0 or 0.7; g 0, 0.5, 2, 8 | 3.4, table | `E/generator/generate.ts` (comment); `synthetic-v1.json` `worlds` |
| 1,000 users, 20,000 posts, 80 days | 3.4 | `frozen-v1.json` `sizes.M`; `synthetic-v1.json` `spanDays` |
| Calibrated values: number of actions per user (4 shares, mean, tail), share of users with a follow list, mean number of followees | 3.4 | `synthetic-v1.json`, the 8 params with `kind: calibrated` (`activityTailAlpha` is the tail) |
| A full synthetic list is empty or has at least ten accounts; most Digg lists are shorter; seen after the test run | 3.4 | Counted in `eval/data/syn-*-M/follows.csv`: the shortest list has 10 in each of the 5 worlds; 496 of 1,000 users of `syn-W2M-M` have a list. Digg: 53,857 of 71,269 lists (75.6%) have fewer than ten. At the test time 9 of the 541 kept users of W2M have 1 to 9 followees (`eval/results/p7-main/per_user.csv`). Found on 2026-11-28 (`docs/Guidance-Manual/en/04-data.md` §10) |
| Digg: votes 31 May to 5 July 2009, front-page stories, dated links of the voters | 3.4 | [49]; [50] is cited because the page asks for it (`eval/config/digg2009.json` `page.citation`); `.docs/datasets.md` §1, §4 (vote dates 2009-05-31 to 2009-07-05 UTC) |
| Rules written before the Digg files were opened; only Digg passes both; one clock is an assumption | 3.4 | `.docs/datasets.md` §2 (rules, three more on 2026-10-27 before any Digg file was opened), §3, §4 ("The files alone cannot prove that the two clocks are the same; this is our reading") |
| Conversion rules; the first vote gives the author and the creation time; the page says that it is the vote of the submitter | 3.4 | `E/adapters/digg.ts` `toCanonical` (`:118`-`:121`), `RULES`; `eval/data/digg2009/manifest.json`; `.docs/datasets.md` §3, §4 |
| 336,047 users, of whom 139,409 voted; 3,553 stories; 3,007,345 likes; 1,729,983 follows | 3.4 | `eval/data/digg2009/manifest.json`, `source.counts`; voters: `.docs/datasets.md` §4, table "Counts" |
| No communities on Digg; a user who follows nobody gets the same order from H and BL2 | 3.4 | same manifest: `communities.csv` 0 rows; `R/scorers.ts:70`-`:93`; IP §3.7 |
| T = time of positive number ceil(0.8 n); validation at or before T, test after | 3.5 | `E/checks/buckets.ts:42`-`:49`, `:52`-`:60`; `E/harness/split.ts`; `cutQuantile` 0.8. Values: 21,412,417 s after 2026-01-01 (M worlds), 1,246,068,297 Unix s (Digg); not in the text |
| As-of rule: positives by (t, id), follows and memberships strictly before | 3.5 | `R/asof.ts`; `R/features.ts:52`, `:56` |
| Test that changes and deletes later events | 3.5 | `E/harness/run.test.ts:219`, `:285`, `:300` |
| Left-out users are counted | 3.5 | `E/harness/run.ts` `runDataset`, `leftout.csv` |
| Sampled metrics can reverse two methods | 3.5 | [15] §4.2 (LIT, full text) |
| E8: 14 days, 4,000 posts; H, BL2 and BL6 on W2M, with the weights of the main run | 3.5 | `frozen-v1.json` `poolLarge`; `p7-e8-pool.json`; `p7-main.json` |
| Recall, NDCG, Coverage; K 5, 10, 20 | 3.5 | `E/metrics.ts:17`-`:26`, `:144`; `frozen-v1.json` `k` |
| Catalogue coverage | 3.5 | [17] §2 (`refs-manual/txt/ge2010.txt:115`-`:125`) |
| Groups 0, 1-4, 5-19, 20+; the same bounds for followees (E3) | 3.5 | `frozen-v1.json` `historyBuckets`; `E/harness/compare.ts` `densityRows` |
| 5 or fewer and more than 20: added after the test run, interval, no p-value | 3.5 | `E/orient.ts` (header comment, `ORIENT_GROUPS`) |
| Shuffled copy of W2M: users of a post exchange their times at random; the test items change too; same weights as the main run | 3.5 | `E/harness/shuffle.ts`; `E/harness/run.ts` `runConfig` (the shuffle comes before the split); `p7-e5-shuffle.json` |
| Shuffle test: permute the times of the users who acted, and compare the correlation | 3.5 | [23] §1 and §3.2 (`refs-manual/txt/anagnostopoulos2008.txt:119`-`:125`, `:315`-`:350`). They shuffle over the whole period; inside each post is our version |
| Ties can change a metric | 3.5 | [18] §1 (LIT, full text); E6: `p7-e6-ties.json` `tieBreak: id-asc` |
| Grids 0 to 1,024; 0.0625 to 4 and 11,250 to 720,000 (doubled at each step); 0.6 to 2.4 in steps of 0.3 | 3.6 | `frozen-v1.json` `alphaBetaGrid`, `baselineGrids` (seven values each) |
| Best NDCG@10 over all users, tie to the smaller pair (α first) | 3.6 | `E/harness/tuning.ts:43`-`:49`, `:122`. The values are compared with 6 decimals |
| Changes after validation, before the test: H0 gate to H-follow, wider grids | 3.6 | SP change log 0.25 (2026-11-11); git `3e272a3` (α, β grid to 16) and `92e8d6d` (to 1,024) |
| Several chosen values are at an edge of the wider grids | 3.6 | `.docs/results/p7-tune-main/tuning.csv`: W2M: H 1024/1024, BL4 720000, BL5 0.6; Digg: H α 1024, BL6 1024, BL2t 4 |
| The test was run once after the freeze | 3.6 | SP P7 status ("The test split ran once"); `testApprovedBy` in the test configs |
| On W0 (validation) H scored above BL2, nearly all from β | 3.6 | SP change log 0.25 |
| Bootstrap (percentile interval) and randomization: 10,000 each, 95%, p = (1 + count) / 10,001 | 3.7 | `E/stats.ts:82`-`:119`; `frozen-v1.json` |
| Smallest possible adjusted p-value: 0.0015 in F1, 0.0084 in F2 | 3.7 | 15 / 10,001 = 0.0015 and 84 / 10,001 = 0.0084, from `E/stats.ts:119` and `:145`-`:160` (the smallest p is multiplied by the size of the family) |
| Holm | 3.7 | [22] (record only: name and topic) |
| F1 has 15 and F2 has 84 comparisons per dataset; both planned before the test | 3.7 | IP §3.3; `E/harness/compare.ts:19`-`:20`, `:90`-`:92`; `E/harness/config.ts:138` |
| H against BL2 over all users has no p-value | 3.7 | F1 leaves out "all" (`compare.ts:19`) |
| H1 rule: Holm p < 0.05 and lower end > 0 | 3.7 | `E/stats.ts:231`-`:235`; IP §3.4 (2026-11-02) |
| At least 100 kept test users in group 0-4, set before the Digg count | 3.7 | IP §3 (first line), §3.1, §3.2 "Threshold" |
| No power analysis | 3.7 | None in SP, IP or the task folders (searched for "power analysis", "statistical power" and "underpowered" in SP, IP and every design.md and plan.md on 2026-12-23) |
| H0 gate: H-follow, W0, NDCG@10, all users, lower end ≤ 0; α of W2M | 3.7 | `E/stats.ts:241`-`:244`; `compare.ts:192`; `p7-h0.json` (α = 1024); IP §3.5 |
| H2: intervals only; friend engagement and the users with no followee and no community are not measured; n_uc counts communities that u has not joined | 3.7 | IP §3.3 (density bins); `E/harness/compare.ts` `densityRows`; `R/scorers.ts:70`-`:76`; `R/features.ts:67` |
| Default feed rule | 3.7 | SP P7 "Default feed rule", change log 0.15 (2026-11-02) |
| Class D and Class R; master seed 20261014; one stream per step; fixed versions | 3.8 | SP §2; `E/rng.ts`; `.nvmrc`; `scripts/repro/thesis-repro.mjs` |
| E7: W2M, cache off, 1 virtual user, 100 pairs, 5 rounds, first dropped, a failed request stops it | 3.9 | `scripts/e7/run-e7.mjs:1`-`:47`; `scripts/e7/feed.k6.js`; `.docs/results/p7-e7/manifest.json` |
| Median of four run medians, bootstrap interval; queries counted in a separate pass | 3.9 | `E/bench/e7.ts` (header comment, `bootstrapMedian`); step 1 of `run-e7.mjs` |
| E7 was done twice: placeholder weights (α = β = 1), then the tuned ones; the second is reported | 3.9 | SP P7 status, "E7 rerun (2026-11-18)" |

## 2. Where the old text or the plan differs from the code (the code is used)

1. **Today's For You is not all of BL0.** The live default feed shows only posts of the user and the followees, no community posts. BL0 (`algo=chrono`) adds the rest of the pool after them. The old text and the plan call BL0 "the production For You". The new text says the difference.
2. **As-of rule.** The old text gave the event-id rule for every event. In the code it holds for positives only; a follow or membership at exactly t_u does not count.
3. **Integer score.** The old text said every score is floor(100 × score). BL0 and BL1 use the post time in seconds, and BL5 gives a post with no like one lowest value. The new text says it for H only.
4. **BL5** is scored as 0.8 ln(likes) − gravity × ln(age + 2). Same order as the published form, up to the integer step.
5. **BL4** uses t and not Reddit's fixed date as the zero of time. This adds one constant to each post, so the order is the same, up to the integer step.
6. **p-value.** The old text said "the share of flips". The code counts the real mean too: (1 + count) / 10,001.
7. **H2.** Its words name two measures of density. The code measures only the number of followees, and it has no group for users with no followee and no community. The new text says so.
8. **Test item.** The code takes the last positive after T and has no filter for "not touched before". The condition holds because a user has at most one positive on a post in these datasets (0 repeated pairs in `syn-W2M-M` and `syn-W0-M`; the Digg adapter drops repeats), and `prepareItem` stops the run otherwise.
9. **BL6 against H-follow.** BL6 has its own tuned α (16 on W2M, H-follow has 1024), so their difference is not only the effect of trust. The old table said it shows "what the trust weights add"; the new one does not.
10. **Digg follow lists.** 75.6% of the lists have fewer than ten accounts (53,857 of 71,269 in `follows.csv`). The text says "most" and gives no number; Chapter 7 can use it.
11. **One ranking code.** The evaluation counts the engagement of a post with its own faster index, not with `postFeaturesAsOf`. The old text said that the same code runs on both sides. The new text says it for the pool, the scores and the order.
12. **Shuffle.** The old text and the plan called it our own test. It follows [23].
