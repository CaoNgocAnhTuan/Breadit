# Thesis plan (one page)

Draft of 2026-12-23. The author confirms it before the first chapter. Every chapter serves this page. Working file, not part of the report. Numbers are NDCG@10 on the test split, from `.docs/results/p7-report/` and `.docs/results/p7-main/compare.csv`; the report uses macros.

**Title.** Breadit: A real-time hybrid social networking platform with social-graph-aware personalized feed ranking

## Claim

We added the follow graph and the community memberships to Breadit's feed ranking and tested it offline. We could not show that this helps users with little history more than the current Explore score. On synthetic data the new score helps users overall, but most of that gain comes from the communities a user joined and liked posts in, not from the accounts the user follows. The answer can be checked: the rules were frozen before the test, the live feed and the evaluation run the same ranking code, and one command rebuilds every offline result.

## Questions

- **RQ1.** Does adding social-graph signals (follow trust and community affinity) to the ranking improve the "For You" feed over the current heuristic, especially for users with little history?
- **RQ2.** How does the level of social interaction between users change the ranking quality? What is the minimum level where the social signal starts to help?

## Key messages

1. **The platform works.** Breadit joins follows, communities and real-time delivery in one tested system (C1, C3), and For You can be ranked in three ways.
2. **H1 fails on both tests.** Users with 0–4 earlier interactions, hybrid (H) minus Explore score (BL2): +0.023 on synthetic data (95% interval −0.002 to 0.051, Holm p 0.680, 174 users) and +0.0001 on Digg 2009 (Holm p 0.335, 20,644 users). A small gain is still possible on the synthetic data. On Digg the gain is close to 0.
3. **Against today's For You (BL0: posts of followees first, then the rest, each newest first), the answer depends on the data.** On synthetic data H is better over all users (+0.049, Holm p 0.008), but +0.028 for 0–4 interactions is not significant after Holm (p 0.315). On Digg H is better for 0–4 interactions (+0.007, Holm p 0.008), and worse for 20 or more (−0.016) and over all users (−0.003), both Holm p 0.008. On Digg H and BL2 score almost the same, so this is the effect of ranking by engagement and not by time, not of the social signals. The comparison was planned (family F2, table `for-you`) and is not part of H1.
4. **The gain is mostly topic interest, not follows.** Over all synthetic users H reaches 0.054 against 0.009 for BL2 (+0.045). The community term alone gives +0.043, the follow terms alone +0.007. The gain is largest for users with 20 or more interactions (+0.078).
5. **No minimum level was found (RQ2).** The gain is already +0.044 for users who follow nobody, and it does not rise with followees. The data barely test 1 to 9 followees.
6. **On Digg, time matters more than the social terms.** The Reddit and Hacker News formulas reach 0.197 and 0.199, H and BL2 0.024.
7. **The numbers describe the live feed.** One ranking package, a parity test between the live order and the evaluated order, and the same cost for one user (about 36 ms median for page 1 of each feed).

## Limits that stay next to the results

- We wrote the generator, and in it a community is a topic. The community term has no test on real data.
- Digg is one month of front-page stories, with no communities.
- Only 174 synthetic users have 0–4 interactions. The chosen α and β are at the edge of the grid.
- The test is offline: one next action per user, not satisfaction. No learned baseline, one hop of follows.
- Chosen after seeing validation results: the H0 gate and the wider grids. Added after the test: the groups "5 or fewer" and "more than 20".

## Chapters

The whole PDF has 80–95 pages (target 92) and 28 references. Word limits: `scripts/thesis-check/check.mjs`. Pages: now (build of 2026-11-30) → target. Order of work: 3, 6, 7, 4, 5, 8, 2, 1, 9, abstract.

| # | Chapter | Its one message | Serves | Pages |
|---|---|---|---|---|
| 1 | Introduction | For You ignores what the platform already knows about a new user; we ask if using it helps | all | 5 → 5 |
| 2 | Literature Review | Social signals and offline tests are well studied; our search found no recent paper whose abstract adds both signals to an engagement score | 2, 4 | 9 → 7 |
| 3 | Methodology | A simple score, and a test that was fixed before the results | 2–6 | 6 → 8 |
| 4 | System Analysis and Design | What the platform must do, and how its parts fit together | 1, 7 | 19 → 13 |
| 5 | Implementation | How it is built, and why the evaluated feed is the live feed | 1, 7 | 12 → 9 |
| 6 | Experiments and Results | What was measured, also against today's For You, with no explanation | 2–7 | 11 → 12 |
| 7 | Discussion | Why the follow signal added little, and what this does not prove | 2–6 | 5 → 6 |
| 8 | Test Cases and Demonstration | The system does what Chapters 4 and 5 say | 1 | 9 → 7 |
| 9 | Conclusion and Future Works | The two answers, and the next test worth doing | all | 4 → 3 |
| | **Total** | | | **80 → 70** |
