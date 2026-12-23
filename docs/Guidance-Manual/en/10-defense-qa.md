# 10 · Defense question bank

[Guidance Manual](../Guidance-Manual.md) · English · [Tiếng Việt](../vi/10-defense-qa.md)

Questions a committee or a reviewer is likely to ask, each with a short answer and where the evidence is. Learn the short answer first. Open the evidence when you need detail.

Answers marked **(after P7)** depended on results that did not exist yet. Since task 10 (2026-11-12), no answer has this mark. Status: 2026-11-18, after task 11.

---

## A. The idea

**Q1. What is the contribution, in one sentence?**
A hybrid "For You" score that adds smoothed follow trust and community affinity to the production engagement score, built into a real app and measured with a leakage-free, reproducible offline protocol, mainly for users with little history.
*Evidence:* super-plan §1, §6; [03](03-hybrid-score.md).

**Q2. Why not a machine learning model (LightFM, matrix factorization, a graph neural network)?**
Three reasons. (1) The question is *which signal* helps; a hand-built score has terms we can switch off one by one (ablations), and a learned model would hide this. (2) Learned models need history, and the thesis targets users with almost none. (3) Time: there was too little time to build, tune and defend a learned model well. Learned social models (SoRec, SocialMF, DiffNet) are discussed as related work and future work.
*Evidence:* super-plan §9 (out of scope); `.docs/related-work.md`.

**Q3. Why is the hybrid "social-graph-aware" and not just "popularity plus friends"?**
Because trust is weighted by the user's own past behavior and smoothed. BL6 is exactly "popularity plus a count of friends", and it is a baseline. To see what the trust weights add, compare **H-follow** with BL6, **not H** with BL6: BL6 has no community term, and most of H's gain comes from that term. No interval was computed for this pair, and each side uses its own α (1024 for H-follow, taken from H, and 16 for BL6 on `syn-W2M-M`).
*Evidence:* [00 §4.4](00-core-in-one-file.md); E1 (`.docs/results/p7-main/summary.csv`) and E4 (`.docs/results/p7-e4-terms/summary.csv`), NDCG@10, all users. `syn-W2M-M`: H-follow 0.016, BL6 0.011 (H 0.054, H-comm 0.052). `digg2009`: H-follow 0.024, BL6 0.025.

**Q4. Why m-estimate smoothing? Why m = 5?**
Without smoothing, trust for a new user is 0/0. The m-estimate (Cestnik 1990) is a standard way to mix an observed rate with a prior. m = 5 means "the prior is worth five interactions": after 5 interactions the prior weighs one half. It was frozen before any test run, and E4 reports m = 0, 2, 5, 10 so the reader can see how sensitive the result is.
*Evidence:* super-plan §6, §7; E4 (`.docs/results/p7-e4-*/`): on `syn-W2M-M`, the gain of H over BL2 is +0.047, +0.051, +0.045 and +0.041 for m = 0, 2, 5 and 10. On `digg2009` it is 0.000 for every m.

**Q5. Why does the score need an author term?**
The Orientation formula only counts friends who engaged. A fresh post by a friend that nobody has liked yet would get zero. RealGraph at Twitter weights edges between users and is used to rank in-network tweets, which supports a direct author link. E4 (H-noauthor) measures what it adds.
*Evidence:* super-plan §6; references [5], [7].

## B. The data

**Q6. Isn't the result built into your synthetic data? You generated likes from follows.**
That is the main risk, and the design answers it four ways. (1) **W0**, a null world where follows carry no influence: H-follow must not beat BL2 there (the H0 gate). (2) **W1**, where similar people follow each other but still with no influence: this separates homophily from influence. (3) Three influence levels (W2L, W2M, W2H): the gain should grow with influence. (4) **Digg 2009**, real data where nobody set the influence. Synthetic results show that the mechanism works; Digg is outside evidence.
*Evidence:* super-plan §8; E5 (`.docs/results/p7-e5-worlds/`, `p7-h0/`, `p7-e5-shuffle/`): the gain of H over BL2 grows with influence across the three W2 cells (W2L +0.035, W2M +0.045, W2H +0.076). W0 (+0.012; the 95% interval contains 0, lower end −0.000146) and W1 (+0.029; interval above 0) have no influence. The H0 gate passed (H-follow − BL2 on W0 = 0.001, CI −0.004 to 0.006). The W0 and W1 gains come from the community term, which carries topic interest (super-plan 0.25). With the timestamps shuffled inside each post, the W2M gain stays at +0.042.

**Q7. Why Digg 2009? It is old.**
It is one of very few public datasets with both dated votes and a dated follow graph on the same clock, which a feed needs. The selection used fixed criteria, written down before the choice. Age does not matter for the question: does a friend's action predict yours?
*Evidence:* `.docs/datasets.md`.

**Q8. What are Digg's limits?**
3,553 stories, one month, only front-page stories (so all are already popular, which favors popularity baselines), about 41% of voters missing from the friend table, a follow graph crawled once, and no communities. All are stated as limitations.
*Evidence:* super-plan §8, P4.

**Q9. Digg has no communities. How is β tested?**
On synthetic data only. This is a stated limitation: no public dataset found has follows, item interactions and community membership together.
*Evidence:* super-plan §8.

**Q10. Is the synthetic data realistic?**
Its parameters are calibrated to Digg numbers: activity skew (top 20% of users make about 84% of votes on Digg), followees and followers per user, votes per user. Every calibrated value is within its tolerance on `syn-W2M-M`. But the calibration matched shares and means, not whole distributions. In `syn-W2M-M` no user has a follow list of 1–9 accounts, while on Digg 58.1% of the users with a list follow 1–4 and 17.4% follow 5–9 ([00 §2.3](00-core-in-one-file.md)).
*Evidence:* `eval/config/synthetic-v1.json`; the P3 task's `check_output.txt`.

## C. The protocol

**Q11. How do you prevent data leakage?**
Every feature is computed as of the test time: only events before it. A leakage test changes or deletes every later event and checks that the user's result does not change by one byte. It passes.
*Evidence:* [05 §5](05-evaluation-protocol.md); P5 status.

**Q12. Why a global cut time and not leave-last-out per user?**
With a global T, tuning never sees anything from the test period, for any user. Per-user splits let one user's future leak into another user's past.
*Evidence:* [05 §3](05-evaluation-protocol.md); Meng et al. 2020.

**Q13. Why only one test item per user?**
It gives one clean, comparable number per user, and paired statistics need exactly one value per user and method. With one item, Recall@K equals HitRate@K, and the thesis says so.

**Q14. Why not sample 100 negatives like many papers?**
Sampled metrics can change which method looks best (Krichene and Rendle 2020). We rank the full pool.

**Q15. Why NDCG@10 on users with 0–4 interactions as the primary test?**
RQ1 is about users with little history, and 10 is about one screen of a feed. Fixing one primary metric and group before the test run avoids picking the best-looking number afterwards.

**Q16. Why is BL2 the reference and not BL5, the strongest baseline?**
BL2 is the score of today's Explore feed, and it is also the engagement part of H. So H minus BL2 shows exactly what the social and community terms add. BL0 stands for today's For You, see Q44. H is also compared with every other baseline (family F2), so a reader sees how it does against BL5.
*Evidence:* implementation-plan §3.3; E1 (`.docs/results/p7-main/`): on `digg2009`, BL5 (0.199) and BL4 (0.197) are far above H (0.024); on `syn-W2M-M`, H (0.054) is far above every baseline.

**Q17. Are the baselines tuned as well as your method?**
Yes. BL2t, BL4, BL5 and BL6 each have a tuned parameter on a grid that includes the published value, with the same rule as H. This avoids the known problem of beating only weak baselines (Ferrari Dacrema et al. 2019).

**Q18. How do ties affect the result?**
Ties are broken by post id. E6 reruns the nine methods of E1 on `syn-W2M-M` and `digg2009` with the reversed tie-break (W0 and the other worlds are not rerun, and no new interval or p-value is computed). If the values change much, ties matter and the thesis says so.
*Evidence:* E6 (`.docs/results/p7-e6-ties/`): the reversed tie-break changes NDCG@10 by at most 0.001, so the conclusions do not change.

## D. Statistics

**Q19. Why both a bootstrap and a randomization test?**
The bootstrap gives the size of the gain with a confidence interval. The randomization test gives a p-value without assuming a normal distribution. The H1 rule needs both: Holm-adjusted p < 0.05 and CI lower end > 0.

**Q20. Why Holm correction?**
There are 15 confirmatory comparisons per dataset (3 values of K × 5 user groups). Without correction, some would look significant by luck. Holm controls this and stays valid when tests overlap (group 0–4 contains groups 0 and 1–4).

**Q21. What if H1 fails?**
The thesis reports it. A negative result with a clean protocol is a valid result. The "For You" default then stays as it is, and Chapter 7 discusses why.
*Evidence:* super-plan §1, P7 "Default feed rule".

**Q22. Did H1 pass?**
No, on neither test. On `syn-W2M-M` (174 cold-start users), H − BL2 = +0.023 (CI −0.002 to 0.051, Holm p 0.680). On `digg2009` (20,644 users), H − BL2 = +0.0001 (CI 0.00002 to 0.0002, Holm p 0.335). The H0 gate passed. So the "For You" default stays as it is (Q21). On `syn-W2M-M`, the gain is large for users with 20 or more earlier interactions (+0.078, Holm p 0.002), not for new users.
*Evidence:* `.docs/results/p7-main/compare.csv` (family F1), `.docs/results/p7-h0/compare.csv`; tables e2 and e5 in `.docs/results/p7-report/results.md`.

## E. The system

**Q23. How do you know the live app ranks the same way as your evaluation?**
Both call the same package, `@breadit/ranking`, so only data loading differs. A parity test compares the live endpoint and the harness for 100 sampled (user, time) pairs and requires identical orders. On `syn-W2M-M` it passes for all three `algo` values: 300 of 300 full orders at the feed module and 300 of 300 first two pages over HTTP.
*Evidence:* `docs/System_Architecture.md` §6.4; task 8 (`.docs/results/p6-parity/`, `npm run test:parity -w @breadit/backend`).

**Q24. Can someone reproduce your numbers?**
Yes. All randomness comes from one seed, scores are integers, ties are total, files are canonical, and each output has a SHA-256 in a manifest. A double-run test proves byte-identical output. `npm run thesis:repro` deletes and rebuilds every Class D result, in about 3 hours, and compares every hash with `.docs/results/manifest.json`. Latency is Class R, so it is repeatable but not byte-equal, and it is not compared.
*Evidence:* super-plan §2.

**Q25. What does the new feed cost?**
About the same for all three feeds. E7 ran k6 on `syn-W2M-M` with the page cache off on one machine: 5 runs, the first dropped, median with a CI, and a run counts only with zero failed requests. Page 1 takes a median of 35.8 ms for `social`, 35.9 ms for `chrono` and 35.9 ms for `engagement` (run with the tuned α and β), and a request sends about 19.6 to 19.7 Prisma queries for all three. The intervals overlap, so the formula adds little. The numbers compare the feeds on one machine; they are not absolute speed.
*Evidence:* E7 (task 10): `.docs/results/p7-e7/`, table e7 in `.docs/results/p7-report/`, `docs/System_Architecture.md` §6.5.

**Q26. Why is the score computed per request and not stored in a table?**
It is a cheap formula over counts the database already has. Computing it per request keeps the feed fresh and needs no batch job. E7 shows the cost: a median of 35.8 ms for page 1 with `social`, against 35.9 ms with `chrono`.

**Q27. Why put the ranking code in a separate package?**
So that the evaluation runs exactly the production code without starting the server, the database or the cache. The backend imports the package; nothing imports the evaluation.

## F. Limits and ethics

**Q28. What are the main limitations?**
No real-user test (offline only); Digg is small and old; community evidence is synthetic only; positives only (no dislikes or time spent); one held-out item per user. The tuned α and β often sit at the top of the grid (1,024). In the synthetic data no user has a follow list of 1–9 accounts, so low social density is not tested. On Digg, H equals BL2 at three decimals. We have two readings, both **not tested**. Scale: the social term is small next to the votes. This one is weak on its own, because with α = 1,024 the weighted term can reach 2,048 points, at the limit of both trust sums. Reach: many Digg test users follow nobody, and for them H equals BL2.

**Q29. Can a social feed create filter bubbles?**
Yes, a feed that favors friends can narrow what people see. Coverage@K is reported to show whether H shows fewer distinct posts than the baselines. Diversity controls are future work.
*Evidence:* E1 (`.docs/results/p7-main/coverage.csv`): Coverage@10 on `syn-W2M-M` is 0.210 for H and 0.250 for BL2; on `digg2009` it is 0.144 for both. BL0 and BL1 (newest first) cover the most posts.

**Q30. What would you do with more time?**
Learned social models (SoRec, SocialMF, a graph neural network) as baselines, a real-user pilot or A/B test, negative feedback, and diversity-aware ranking.
*Evidence:* super-plan §9.

## G. The results and the platform (added 2026-11-19)

**Q31. Your title says "real-time". Is the feed real-time?**
No. "Real-time" means push: the server sends notifications, direct messages, read receipts, typing signals and a forced logout over a WebSocket, and the page updates without a reload. The feed is ranked when the user opens or reloads it, and new posts are not pushed into an open feed. The thesis shows that the events arrive; it does not measure how fast.
*Evidence:* `apps/backend/src/notifications/notifications.gateway.ts`, the socket IT tests (`apps/backend/test/it/socket.it-spec.ts`); document 12 §3.

**Q32. How do you stop one user from reading another user's messages over the socket?**
The server, not the client, decides who a socket is. Before the connection exists, it checks the login cookie, the logout blacklist and the password version (a password reset ends every older session), then puts the socket in the room of that user's username. A socket joins a conversation room only if the database says it is a member, and typing events carry the username from the login. This fixed finding S1, where a client could pick any room.
*Evidence:* the gateway's `authenticate` and `handleJoinConversation`; `socket.it-spec.ts` ("alice claims to be bob … does NOT get bob's DM"); Bugs Report S1.

**Q33. On Digg the confidence interval of the gain is above zero. Why do you say H1 failed?**
The rule, fixed before the test split, needs both a Holm p below 0.05 and an interval above 0. The interval is 0.000015 to 0.000225, but the Holm p is 0.335: the raw p (0.030) is the 5th smallest of the 15 in the family, so Holm multiplies it by 11. And the gain is about 0.0001 NDCG, far too small to matter.
*Evidence:* `.docs/results/p7-main/compare.csv`, row `digg2009,F1,H,BL2,10,0-4`; implementation-plan §3.4; document 11 §6.

**Q34. Why does the hybrid help users with a long history more than new users?**
This is our reading: it fits the numbers, but no run isolated it (**not tested**). For a user with no history, the smoothing gives every followee the same trust and every joined community the same weight, so the score only says "by someone you follow" or "in a community you joined". As history grows, the user's own counts replace the prior and the score becomes personal. On `syn-W2M-M` the gain is 0.023 for 0–4 interactions and 0.078 for 20 or more.
*Evidence:* table e2; the formula in document 03; Chapter 7.

**Q35. If H1 failed, what does the thesis contribute?**
Three things. A hybrid score that the app runs and that was measured with a leak-free, reproducible protocol against tuned baselines. A clear negative answer: on these data the follow graph adds little for new users, and the gain comes from community history acting as a topic signal. And an app where offline numbers describe the live feed (the parity test) and one command rebuilds every number.
*Evidence:* super-plan §1 ("a negative result with a clean protocol is still a valid result"); documents 07 and 11.

## H. The hard questions (added 2026-11-28)

**Q36. What does H2 say, and why is it "not supported"?**
H2 has two parts. (a) The gain over BL2 grows with social density. (b) It is about zero for a user with no followee and no community. Part (a) is not supported: on `syn-W2M-M` the gain is 0.044 at 0 followees (280 users), 0.056 at 5–19 (159) and 0.030 at 20 or more (101), and on Digg it is 0.000 in every bin. Part (b) holds by construction: both terms are then 0, so H equals BL2. H2 has no numeric pass rule and no p-value, and friend engagement in the pool was not measured.
*Evidence:* table e3; [00 §8.3](00-core-in-one-file.md).

**Q37. Is H0 the null hypothesis of your test?**
No. H0 is our name for a **sanity gate**: in the null world W0, H-follow must not beat BL2. The null hypothesis of the H1 randomization test is that H and BL2 are equal. They are two different things.
*Evidence:* [06 §4 and §7](06-statistics.md).

**Q38. You changed the H0 gate. Was that because your method failed it?**
We did change it, so say so. At first the gate used the full H. On the **validation** items, the full H beat BL2 on W0, mostly through the community term. In the generator a community is a topic, so that term carries topic interest even with no influence. The gate is meant to test the follow signal, so it moved to H-follow on 2026-11-11, **before any test run**, with a dated line in the change log. We still report the full H on W0 with the W2M values: 0.011 (CI −0.001 to 0.023). It is still a choice made after seeing validation data, and Chapter 7 lists it as a limit.
*Evidence:* super-plan change log 0.25; table e5; Chapter 7 §7.5.

**Q39. On Digg, Reddit "hot" and Hacker News are about 8 times better than H. Why not use them?**
That is a real result, and we report it: NDCG@10 is 0.197 (BL4) and 0.199 (BL5) against 0.024 (H and BL2). Our question was whether the social signals add to the **current** score, so H is BL2 plus two terms, and H1 compares with BL2. The result says that on Digg, how fast a story gets old matters far more than who the user follows. On `syn-W2M-M` the two formulas are no better than BL2 (0.009 each), so it depends on the data. A stronger time decay for Explore is future work, and it needs a test on Breadit data. Social terms on top of a time-decay base were **not** tested.
*Evidence:* E1; Chapter 7 §7.1 and §7.4.

**Q40. What is new compared with the pre-thesis?**
Three things for the thesis: the pure ranking package, the offline evaluation (`eval/`), and the ranked For You options (`algo`) with a parity test. Around them: automatic tests (none were found at the tag `v1-prethesis`; Chapter 8 counts 1,074 now), bug and security fixes, and demo, repro and check scripts. The database got one new column (`User.passwordVersion`). The architecture, the Explore formula and the default For You order are the same. The pre-thesis report mentioned a LightFM pipeline that does not exist, and the thesis corrects it.
*Evidence:* `git diff v1-prethesis..HEAD`; [13](13-codebase-map.md); Chapter 9.

**Q41. In your synthetic data, who follows how many accounts? Can it test H2?**
In `syn-W2M-M`, 504 of 1,000 users follow nobody, and every other user has a list of **at least 10**. On Digg, 58.1% of the users with a list follow 1–4. So the synthetic data cannot test H2 at low follow counts. The cause is how the generator splits list lengths. The calibration matched the share of users with a list and the mean length, not the shape. Say this yourself before you are asked. Digg does have users in the low bins, and the gain there is 0.000 at three decimals.
*Evidence:* [00 §2.3](00-core-in-one-file.md); Chapter 3 (data) and Chapter 7 (limits of the study).

**Q42. H1 failed. What would you try next?**
A second round, offline only and clearly marked: (1) put the three terms on a common scale, (2) use a base with time decay and compare with **that same base**, (3) replace the flat prior with one from the behavior of all users. It has **not been run**. On Digg any result would be **post-hoc**, because the test split has been seen. A confirmatory test needs new data, for example a synthetic set from a new seed.
*Evidence:* `.docs/h1-negative-result-and-hybrid-v2.md`; Chapter 9.

**Q43. On the synthetic data H is far better over all users. Why is it not the default?**
The rule was fixed before the test: the default changes only if H1 passes on **both** datasets and H0 passes. H1 failed on both. Also, the synthetic gain comes mostly from the community term, which acts as a topic signal, and on Digg, H equals BL2. Changing the rule after seeing the results would make the test meaningless.
*Evidence:* super-plan §4 (default feed rule); E1, E4.

**Q44. Is the hybrid better than the For You feed that users have today?**
It was compared with BL0, which stands for that feed but is not the same: the live feed shows only your posts and those of your followees, and BL0 adds the rest of the pool after them. The answer depends on the data. On the synthetic data, yes over all users (+0.049 NDCG@10, Holm p 0.008); for users with 0–4 interactions the gain (+0.028) is not significant after Holm (p 0.315). On Digg it is better for users with 0–4 interactions (+0.007, Holm p 0.008), but worse for users with 20 or more (−0.016) and over all users (−0.003). On Digg H and BL2 score almost the same, so this gain comes from ranking by engagement, not from the follow graph. This is not H1, so it does not change the default feed.
*Evidence:* [11 §5](11-experiments-and-results.md); `.docs/results/p7-report/tables/for-you.tex` (family F2, planned before the test).
