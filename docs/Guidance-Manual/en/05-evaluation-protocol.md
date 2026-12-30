# 05 · The evaluation protocol

[Guidance Manual](../Guidance-Manual.md) · English · [Tiếng Việt](../vi/05-evaluation-protocol.md)

**After reading this you can:** explain how one number in the results table is produced, from raw events to the H1 verdict; compute Recall and NDCG by hand; and explain why the protocol cannot see the future.

Sources: super-plan §5 (protocol) and §7 (frozen values); implementation-plan §3 (cut time T, Holm families, H1 reading). Code: `eval/src/harness/`, `eval/src/metrics.ts`, `eval/src/stats.ts`. Terms: [09 Glossary](09-glossary.md).

---

## 1. The question the protocol answers

"If, at the moment just before a user acted, we had shown them a feed ranked by method X, how high would the post they actually chose have been?"

We cannot ask real users (no pilot, super-plan §9). So we **replay the past**: we go back to the moment before each user's action, rebuild what the app knew then, rank, and see where the real choice lands. A method that puts real choices near the top is better.

## 2. The pipeline at a glance

```
events ─▶ cut time T ─▶ one held-out item per user ─▶ pool at t_u ─▶ rank with each method
       ─▶ rank r of the held-out post ─▶ Recall@K, NDCG@K ─▶ paired difference per user
       ─▶ bootstrap CI + randomization p ─▶ Holm ─▶ verdict
```

## 3. Step 1: the cut time T

All positives (likes, comments, reposts) of a dataset are sorted by time. T is the time of the event at position `ceil(q · n)`, with n the number of positives and q = 0.8 (frozen). So 80% of the activity is before or at T, and 20% is after.

- **Validation items** are at or before T. They are used for tuning.
- **Test items** are after T. They are used once, at the end.

**Example.** 10 events at times 1, 2, 3, 5, 8, 9, 12, 13, 15, 20. `ceil(0.8 · 10)` = 8, so T = 13 (the 8th time). An event at 13 is validation; at 15 or 20 it is test.

**Why one global T, not "each user's last item"?** A global cut means tuning never sees anything from the test period, for any user. With a per-user split, user A's test period could be user B's training period, and information would leak across users (Meng et al. 2020 compare these splits).

Frozen values of T: 21393508 for the S datasets and 21412417 for the M datasets (seconds from 2026-01-01), and 1246068297 for `digg2009` (Unix seconds, 2009-06-27 02:04:57 UTC).

## 4. Step 2: one held-out item per user

For each user, the **test item** is their last positive after T **on a post they had not touched before**. Re-liking an old post is not a new discovery, so it does not count. A user with no such positive after T has no test item and is not in the count.

Its time is `t_u`. From now on, everything about user u is computed **as of t_u**.

**How the code keeps the "new post" rule.** `testItems` (`eval/src/checks/buckets.ts`) does not filter by post: it takes each user's last positive after T. This still follows the rule, because in the canonical datasets a user has at most one positive on a post:
- the generator only picks posts the user has not acted on yet (`eval/src/generator/interactions.ts`);
- the Digg adapter keeps only the earliest vote of a user on a story (`eval/src/adapters/digg.ts`);
- so "like a post, then comment on it later" does not exist in these datasets.

As a guard, if the item is on a post the user touched before, `prepareItem` (`eval/src/harness/run.ts`) stops the run with an error. It does not pick an older item. The format check (`eval/src/checks/format.ts`) has no rule for "one positive per user and post", so a new dataset must keep this property itself.

## 5. Step 3: the as-of rule (no peeking)

An event is visible at t_u if:
- its time is before t_u, or
- its time equals t_u and its event id is smaller than the test event's id.

Follows and memberships have no event id, so they count only if strictly before t_u.

This rule applies to **every** feature: like counts, comment counts, post age, who follows whom, community membership and trust. So a post's like count is the count at t_u, not the count today.

**Example.** u likes post 7 at t_u = 100. Post 7 had 5 likes before 100, and 20 more after. The ranking at t_u sees **5**. If it saw 25, post 7 would look more popular than it was, and the method would be rewarded for knowing the future. This is **leakage**, a known problem in recommender evaluation (Ji et al. 2023).

**How we know it works.** The leakage test changes or deletes every event after t_u, and u's results must not change by one byte. It passes (P5).

## 6. Step 4: the candidate pool

`buildPool` decides which posts can be ranked for u at t_u. A post is in the pool if it is:
- a root post (not a reply), approved, not deleted;
- created in the window `t_u − W ≤ created_at < t_u`, with W = 7 days;
- not by a user u blocked (synthetic and Digg data have no blocks);
- not u's own post, and not a post u already touched before t_u.

Then only the newest N_max = 2,000 are kept.

If the held-out post is **not** in the pool (too old, for example), the user is **left out**. Left-out users are counted per bucket in `leftout.csv`, so a reader can see who was dropped. E8 repeats the main comparison with a larger pool (14 days, 4,000 posts) to check that the pool size does not decide the result.

**Full ranking.** The method ranks the whole pool (hundreds of posts). Many papers rank the held-out item against only 100 random "negatives". That is faster, but it can change which method looks best (Krichene and Rendle 2020), so we do not do it.

The app uses the **same** `buildPool`. This matters: if the evaluation pool were different from the live pool, the numbers would describe a different system.

## 7. Step 5: rank and find r

Every method scores every post in the pool and sorts by `(scoreFixed desc, postId desc)`. r is the position of the held-out post, starting at 1.

## 8. Step 6: the metrics

With one held-out item at rank r:

| Metric | Formula | r = 1 | r = 3 | r = 7 | r = 15 |
|---|---|---|---|---|---|
| Recall@10 (= HitRate@10) | 1 if r ≤ 10 | 1 | 1 | 1 | 0 |
| NDCG@10 | 1 / log2(r + 1) if r ≤ 10 | 1 | 0.5 | 0.333 | 0 |

So NDCG gives full credit for the top spot, half credit for third place, and nothing past K. The table reports the **mean over users**.

**Example.** Four users with ranks 1, 3, 7, 15 → Recall@10 = 3/4 = 0.75, NDCG@10 = (1 + 0.5 + 0.333 + 0) / 4 = 0.458.

Recall@K equals HitRate@K here because there is exactly one relevant item per user. The thesis says this once.

**Coverage@K** = distinct posts that appear in any user's top K ÷ distinct posts in any pool. A popularity method shows the same few posts to everyone and gets a low coverage. A personal method should spread more.

K is 5, 10 and 20. The headline metric is **NDCG@10**.

## 9. Step 7: history buckets

Users are grouped by history (positives before t_u): **0**, **1–4**, **5–19**, **20+**. The cold-start group of H1 is **0–4**, the union of the first two. Buckets are only for reporting; the score itself has no phases (file 03).

Bucket sizes at q = 0.8 (kept test users): `syn-W2M-M` has 174 in 0–4 (59 in 0); `digg2009` has 20,644 in 0–4. The rule required at least 100, fixed before Digg was counted.

## 10. Step 8: tuning, then one test run

1. On validation items only, try every α, β in {0, 1, 2, 4, …, 1,024} (powers of 2) for H, and each baseline's grid.
2. Pick the value with the best NDCG@10. On a tie, pick the smaller value.
3. Freeze the choices.
4. Run the test items **once**. The test split runs only when the run config says `"testApprovedBy": "author"`.

Tuning on the test split would be like studying with the exam answers.

In task 9 (2026-11-11) the tuning ran on validation. Then the grids were widened once, because 16 was chosen at the top (super-plan 0.25), and the tuning ran again. `npm run freeze` wrote the test configs with the chosen numbers, the author approved them, and the test split ran once.

## 11. Step 9: statistics and the verdict

For every user i: `d_i = NDCG@10(H) − NDCG@10(BL2)`. Pairing by user removes the big differences between users.

- **Paired bootstrap** (10,000 resamples of users): gives a 95% confidence interval of the mean d.
- **Randomization test** (10,000 sign flips): gives a two-sided p-value. If H and BL2 were the same, flipping the sign of each d_i would not matter.
- **Holm correction** over family F1 (H − BL2 for 3 values of K × 5 groups = 15 tests per dataset), because many tests make lucky wins more likely.

**H1 passes on a dataset** when, for NDCG@10 and group 0–4, the Holm-adjusted p < 0.05 **and** the lower end of the CI > 0. It is tested on `syn-W2M-M` and on `digg2009`, each on its own.

**H0 gate first.** On the null world `syn-W0-M`, the CI of H-follow − BL2 (NDCG@10, all users) must **not** lie above 0. H-follow is the hybrid without the community term, at the α chosen on `syn-W2M-M`. In W0 follows are random and carry no influence, so if H-follow "wins" there, something is wrong (a bug or a leak). Then we stop and fix before trusting any other result. Until 2026-11-11 the gate used the full H. It changed before the test split, because the community term counts the user's earlier positives in a community, and in the generator a community is a topic, so the term carries topic interest even in W0 (super-plan 0.25).

The details, with worked examples, are in [06 Statistics](06-statistics.md).

## 12. Why you can trust the numbers

| Risk | Defense |
|---|---|
| seeing the future | as-of rule + leakage test |
| a different pool from the app | the same `buildPool` + the parity test (task 8) |
| sampled negatives | full ranking |
| weak baselines | tuned BL2t, BL4, BL5, BL6 |
| tuning on the test | global T, test split run once with the author's approval |
| lucky wins | paired tests + Holm |
| "the result is built into the data" | W0, W1, three W2 cells, timestamp shuffle (E5), and real Digg data |
| results that drift | Class D: byte-identical files and SHA-256 manifests, double-run test |

## 13. Round 2: two locks and H3 (P11)

The steps above stay the same in round 2: T, the pool, the groups, the metrics, the as-of rule. Four things are new.

1. **Two locks.** Lock 1 fixes the data, the seeds, the grids and T before any tuning. Lock 2 fixes the hypothesis, the base, the weights and the pass rule before any test split. Both are commits, so git shows the order.
2. **H3.** For users with 0–4 earlier interactions, the strong base with the Social Boost has higher NDCG@10 than the strong base alone. Two tests, each judged alone: `bluesky2023`, and world S1 with its five seeds joined. Family F3 has three rows (groups 0–4, 5–19 and 20+). H3 passes when the Holm p of group 0–4 is below 0.05 and its interval is above 0. On S1 the gain must also be above 0 in each of the five seeds.
3. **The gate.** N0 runs first. `B+boost` must not beat its base there, or everything stops.
4. **Confirmatory or exploratory.** Only the F3 rows are confirmatory. Everything else has an interval and no p-value. V2 on Digg and `syn-W2M-M` is exploratory, because their test splits were seen before V2 existed.

`pairs.csv` holds the comparisons: both means, the difference, its interval, the effect size `d_z` and the label. BL0 is in every test run except N0 as a reference, because on Bluesky it was the best simple method on validation. The runs `p11-test-bluesky-f1h` and `-f1d` count only follows that are at least 1 hour or 1 day old.

Commands, in order: `gen2`, `adapt:bluesky`, `check`, `audit` (E9), `round2 base --configs`, `round2 weights`, `round2 test`, `round2 gate`, `report2`. The harness runs each config.

## 14. Check yourself

1. T = day 80. A user has positives on four different posts, on days 30, 70, 85 and 92. Which is the validation item, which is the test item, and how long is the history at test time? *(Validation: day 70, the last one at or before T. Test: day 92, the last one after T. History: 3, so group 1–4. The day-85 positive is after T but before t_u, so it counts.)*
2. Ranks 2, 2, 11 at K = 10: what are Recall and NDCG? *(Recall 2/3 = 0.667; NDCG (0.631 + 0.631 + 0) / 3 = 0.421.)*
3. Why does the pool drop posts the user already touched?
4. What does it mean if H-follow beats BL2 in W0? If the full H beat BL2 there, why would that not mean the same?
5. Why is the test split run only once?
