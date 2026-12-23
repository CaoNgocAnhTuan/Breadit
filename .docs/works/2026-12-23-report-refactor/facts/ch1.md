# Facts of Chapter 1 (Introduction)

Text: `.docs/Thesis-Report-new/chapters/introduction.tex`. Not part of the report. `B/` is `apps/backend/src/`, `SP` is `.docs/super-plan.md`, `LIT` is `.docs/literature.md`, `txt/<key>` is `refs-manual/txt/<key>.txt`, `PRE/` is `docs/Pre-thesis/Latex/chapters/`, `[n]` is the number in SP §10. Paths of result files start at `.docs/results/`. "Section" is the end of the label `sec:intro-<name>`. All sources were opened on 2026-12-23 and 2026-12-24. Where a fact belongs to a later chapter, its facts file has the full source.

## 1. Claims in words and settings

| Fact | Section | Source |
|---|---|---|
| Reddit "hot" and Hacker News: a short formula of votes and time, the same for every reader | background | [11], [12]; Section 2.2 (`eq:lit-hot`, `eq:lit-hn`); `facts/ch2.md` |
| Twitter 2023: the most important part for ranking the posts of followed accounts estimates how likely two users are to interact | background | [7] `txt/twitter2023:34` |
| Breadit was started in the pre-thesis; follows, communities, comments, likes, reposts, direct messages | background | git tag `v1-prethesis`; FR8 to FR15 in `tab:design-fr` |
| For You: posts of the user and the followees, newest first, no community post | background, problem | `B/posts/posts.service.ts:275-285`; the same query in the tag `v1-prethesis` |
| Explore: recent posts of all users, no community post, ordered by the Explore score. Its limits (400 posts, 7 days, 3 per author) are left out here, they are in FR22 | background | `B/posts/posts.service.ts:240-246, 328-357` |
| Explore score: likes, comments, reposts up, age down | background | `packages/ranking/src/explore.ts`; `eq:method-engagement` |
| Before the thesis, no feed used follows or memberships to order posts | background | tag `v1-prethesis`, `B/posts/posts.service.ts:158-222`: they are only in the filter (`where`), the order is by time or by the Explore score |
| The Explore score is the same for every reader | problem | `eq:method-engagement` has no term with the user |
| A user who follows nobody sees only own posts in For You, also with communities | problem | `B/posts/posts.service.ts:275-285` (`userId in [self, ...followees]`, `communityId: null`) |
| Connected people are like each other and influence each other | problem | [4] `txt/sharma2024:64-70` |
| The pre-thesis measured speed (k6 response times, cache hits, delay of a notification) | problem | `PRE/test_cases.tex:1020`, `:1049`; `PRE/conclusion.tex:25`, `:34` |
| It compared the Explore order with an order by likes on ten posts, by eye | problem | `PRE/test_cases.tex:1056-1072` ("Qualitative Comparison", "a sample of 10 posts") |
| No number for the quality of a feed before the thesis | problem | same files: no ranking metric; `.docs/Thesis_Orientation.md:18` (Gap 4) |
| No real users, so an offline test | problem, scope | SP:69; SP:412 (no real-user pilot, no impression log, no A/B test) |
| Traps: data from the future; small random samples; weak baselines | problem | [14] `ji2023`, [15] `krichene2020`, [25] `ferraridacrema2019`; Section 2.3 and `facts/ch2.md` |
| Follow trust and community affinity: the share of a user's earlier positives per followee and per community (here without the prior) | problem | `eq:method-trust`, `eq:method-community` |
| Search: papers from 2022 or later, stopped at 12, abstracts read; no abstract adds both signals to engagement; no proof that none exists; Chapter 2 discusses the two nearest | problem | LIT:67 (claim 10), LIT:533-541; Section 2.4 |
| Title | title | `main.tex:175`, macro `\thesistitle` |
| Pushed events: notifications, messages, read marks, typing signals, ban | title, contrib | `tab:design-events`; `facts/ch4.md` |
| The delay of a push is not measured in this thesis | title | Section 8.1 ("Four things are not tested"). The pre-thesis reported one (23.62 ms, `PRE/conclusion.tex:25`); the thesis does not use it |
| A feed is ranked when the user opens or reloads it; new posts are not pushed | title | Section 4.5; `facts/ch4.md` |
| RQ1, RQ2, H1, H2, H0, same words as Chapter 3 | rq | SP:19, SP:21, SP:25-27; `sec:method-design`. H1 without its pass rule and H0 with its first sentence only, as in Chapter 3 |
| "Current heuristic" is the Explore score (BL2), because the hybrid is this score plus the two signals | rq | SP:25 (H1 is against BL2); `docs/Guidance-Manual/en/01-problem-and-questions.md`, "Why BL2 is the reference" |
| An interaction is a like, comment or repost; little history is 0 to 4 earlier ones | rq | `sec:method-hybrid`, `sec:method-protocol`; `frozen-v1.json` `historyBuckets` |
| NDCG@10: from 0 to 1, higher when the post stands nearer to the top, 0 below place 10; the gain is the mean over users of the paired difference with BL2 | rq | `sec:method-protocol`: 1/log2(r+1), which is 1 at rank 1 |
| A world is a synthetic dataset with its own rules; in W0 follows do not change what a user does; W2 has three strengths of influence | rq | `tab:method-worlds`; `eval/src/generator/interactions.ts:29-31` (g_s = 0 in W0); `eval/config/synthetic-v1.json` `worlds` |
| W0, W2 and its three cells; W2M is the middle one | rq | `tab:method-worlds` |
| Rule of H1: Holm-corrected p-value and 95% interval above 0, on each dataset alone | rq | `sec:method-stats`; SP:25 |
| Holm corrects for many comparisons | rq | [22] record only, cited for the name; Section 2.3 |
| Hypotheses and rules fixed before the test; H0 changed and the grids widened after validation results | rq | SP:23; SP change log 0.25; `sec:method-tuning` |
| H0 passes | rq | `p7-h0/compare.csv`; `sec:results-h0` |
| H1 fails on both datasets | rq | `p7-main/compare.csv` F1, `H,BL2,10,0-4`: W2M Holm p 0.680332 and interval from -0.002358; Digg Holm p 0.335466 |
| H2 not supported; no steady rise with followees; no minimum level; two parts not measured | rq | `sec:results-e3`; `p7-e5-worlds/density.csv` |
| Digg, all users: H significantly worse than five of the seven other baselines (BL0, BL2t, BL4, BL5, BL6) | rq | `p7-main/compare.csv`, `digg2009,F2,H,*,10,all`: negative differences with Holm p 0.008399 each; BL1 Holm p 0.472953; BL3 positive |
| Digg, 0 to 4 interactions: significantly worse than four (BL2t, BL4, BL5, BL6) | rq | same file, `0-4`: Holm p 0.008399 each; BL0, BL1, BL3 positive |
| BL0 stands for today's For You: posts of followees first, then the rest of the pool | rq | `packages/ranking/src/scorers.ts:9`, `:123`; `sec:method-baselines` |
| Against BL0 over all users: better on W2M, worse on Digg | rq | `p7-main/compare.csv` F2, `H,BL0,10,all`: W2M 0.049153 (Holm p 0.008399), Digg -0.002754 (0.008399) |
| Against BL0 with 0 to 4 interactions: significantly better on Digg only | rq | same file, F2, `H,BL0,10,0-4`: Digg 0.007006 (Holm p 0.008399), W2M 0.027916 (0.314969) |
| W2M, 0 to 4 interactions: H is significantly better than no baseline | rq | same file, `syn-W2M-M`, `0-4`: BL2 Holm p 0.680332 (F1); the other seven 0.282072 (BL1) to 0.615938 (BL2t, BL6) (F2) |
| Digg, all users: NDCG@10 of the Reddit and Hacker News formulas and of H | rq | `p7-main/summary.csv`, `digg2009,test,{BL4,BL5,H},10,all`: 0.196643, 0.198845, 0.023595 |
| W2M, all users: the interval of the gain over BL2 is above 0; no p-value (not in F1) | rq | `p7-e4-terms/compare.csv`: 0.028036 to 0.062322; report-map §7 |
| In the synthetic data a community is a topic | rq | `sec:method-data`; `eval/src/generator/posts.ts:59` |
| C1 and C3 from the pre-thesis, C2 new | contrib | report-map §3; `PRE/introduction.tex`, "Research Contributions" |
| The automatic tests are new | contrib | tag `v1-prethesis`: no `*.spec.ts` or `*.test.*` file and no Jest in its `package.json` files |
| Defects corrected, some still open | contrib | `sec:test-bugs`; `facts/ch8.md` |
| New requirements: FR21, NFR5, NFR6 | contrib | `tab:design-fr`, `tab:design-nfr`; `facts/ch4.md` |
| The Explore score is kept from the pre-thesis | contrib | tag `v1-prethesis`, `B/posts/posts.service.ts:54-56` (weights 1, 2, 3 and 0.25) |
| The prior lets follows and memberships count with no history | contrib | `sec:method-hybrid`: at N_u = 0, trust is 1/\|F_u\| and affinity is 1/\|M_u\| |
| Users can choose the hybrid in For You | contrib | `apps/frontend/src/app/(board)/page.tsx:16-23, 63-69` |
| Data before the test moment only; the whole pool, no sampling; tuned baselines; corrected statistics | contrib | `sec:method-protocol`, `sec:method-tuning`, `sec:method-stats` |
| Checks: worlds with no influence (W0, W1); a version of the shuffle test of Anagnostopoulos et al. | contrib | `sec:results-e5`; [23] `txt/anagnostopoulos2008:119-126, 315-339` |
| One package, parity test on synthetic data; on the same data, BL0, BL2 and H of Chapter 6 are the three `algo` orders; H runs with the W2M weights | contrib | Chapter 5, first paragraph (the test covers 100 pairs of one synthetic dataset; Digg is never loaded into the app); `sec:impl-ranking`; `B/feed/feed.constants.ts` |
| The default feed was not evaluated | contrib | `sec:method-baselines`; `sec:disc-foryou`. No default is set: `.env.example:20`, `docker-compose.yml:55` |
| One command rebuilds every offline result and compares | contrib | `sec:impl-repro` (Class D; E7 is left out) |
| No difference in time between the three orders, one user at a time | contrib | `sec:results-e7`; `p7-e7/latency.csv` |
| Default feed rule, fixed before the test; For You stays | contrib | `sec:method-stats`; `sec:disc-breadit` |
| Socket tests with real clients for notifications, direct messages, typing signals and the ban | contrib | `apps/backend/test/it/socket.it-spec.ts:45-147` |
| No test for the read marks | contrib | the event `messageRead` (`B/messages/messages.service.ts:349`) is in no file of `apps/backend/test/` or `scripts/`; `sec:test-strategy` |
| Several processes built, not tested | contrib | `sec:impl-realtime`, `sec:test-strategy` |
| Offline only, no A/B test, no learned model, one step in the follow graph, own generator that favours the hybrid by design, no communities on Digg, no load test | scope | SP:412; `sec:method-data`; `sec:disc-limits`; `sec:test-strategy` |

## 2. Result macros in the text

All are in the section `rq`, and all are also in Chapter 6.

| Macro | Value | Source cell |
|---|---|---|
| `\eTwoWTwoMNdcgTenZeroFourN` | 174 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `n` |
| `\eTwoWTwoMNdcgTenZeroFourGain` | 0.023 | same row, `mean_diff` = 0.023061 |
| `\eTwoWTwoMNdcgTenZeroFourCiLow` | -0.002 | same row, `ci_low` = -0.002358 |
| `\eTwoWTwoMNdcgTenZeroFourCiHigh` | 0.051 | same row, `ci_high` = 0.051290 |
| `\eTwoWTwoMNdcgTenZeroFourPHolm` | 0.680 | same row, `p_holm` = 0.680332 |
| `\eTwoDiggNdcgTenZeroFourGainFull` | 0.000117 | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `mean_diff` = 0.000117 |
| `\eTwoDiggNdcgTenZeroFourPHolm` | 0.335 | same row, `p_holm` = 0.335466 |
| `\eOneDiggNdcgBLFourTenAllValue` | 0.197 | `p7-main/summary.csv`, `digg2009/test/BL4/10/all`, `ndcg` = 0.196643 |
| `\eOneDiggNdcgBLFiveTenAllValue` | 0.199 | `p7-main/summary.csv`, `digg2009/test/BL5/10/all`, `ndcg` = 0.198845 |
| `\eOneDiggNdcgHTenAllValue` | 0.024 | `p7-main/summary.csv`, `digg2009/test/H/10/all`, `ndcg` = 0.023595 |
| `\eFourWTwoMNdcgHTenAllGain` | 0.045 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.044944 |
| `\eFourWTwoMNdcgHCommTenAllGain` | 0.043 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H-comm/BL2/10/all`, `mean_diff` = 0.043423 |

Typed numbers: 95\% (level of the interval, already in `allow-numbers.tsv`); 0 to 4, 0 to 1 (range of NDCG), place 10, 12 papers, ten posts, five of seven and four baselines (whole numbers, no allow line needed).

## 3. Where the old text and the sources differ

| Old text | Source | New text |
|---|---|---|
| The offline numbers "describe the feed that users get" | the default feed is not one of the three `algo` feeds (`B/posts/posts.service.ts:275-285`) | on the same data, BL0, BL2 and H are the three orders that a user can choose; the default feed was not evaluated |
| No word on the other baselines | on Digg, H is significantly worse than five of seven | said next to the result of H1 |
| No word on today's For You | F2, `H,BL0` | said, with "BL0 only stands for this feed" |
| Users "read the top of the feed and often stop there"; "every large platform has a rule" | no source | dropped |
| The pre-thesis had only speed measures | `PRE/test_cases.tex:1056-1072` also compares two orders of ten posts by eye | said |
| "Explore ranks the recent posts of all users" | no community posts (`communityId: null`) | said |
| H1 and H0 with their pass rules inside the quotation | Chapter 3 quotes the claim and gives the rule in Section 3.7 | same as Chapter 3 |
| "The hypotheses were frozen before any test result", with no word on H0 | SP change log 0.25 | H0 got its present form after validation results |
| "One command rebuilds every result" | E7 is not part of it | "every offline result" |
| The gain "comes mostly from the community term" on "these data" | true over all users of W2M only (report-map §7) | limited to all users of W2M |
| The shuffle test is not named | [23] | named and cited as the test of Anagnostopoulos et al. |
