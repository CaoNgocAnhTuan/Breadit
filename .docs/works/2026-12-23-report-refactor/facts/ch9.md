# Facts of Chapter 9 (Conclusion and Future Works) and of the abstract

Texts: `.docs/Thesis-Report-new/chapters/conclusion.tex` and `abstract.tex`. Paths of result files start at `.docs/results/`. `SP` is `.docs/super-plan.md`, `BR` is `.docs/Bugs Report.md`. "Place" is the end of the label `sec:concl-<name>`, or `abstract`. The sources were opened on 2026-12-23 and 2026-12-24. Corrected on 2026-12-24 after the review `reviews/ch1-ch9.md`.

Neither text brings a new result. Each result sentence agrees with a sentence or a table of Chapter 6 (section 2), and each limit with Chapter 7.

## 1. Claims in words, settings and counts

| Fact | Place | Source |
|---|---|---|
| H1 fails on both datasets | intro, answers, abstract | `p7-main/compare.csv` F1, K = 10, group 0-4: Holm p 0.680332 (W2M) and 0.335466 (Digg); `sec:results-e2` |
| A failed test does not prove that there is no effect | answers | `sec:method-stats` (no power analysis); `sec:results-e2` |
| The W2M interval contains 0 and also the gain over all users | answers | `p7-main/compare.csv`: -0.002358 to 0.051290; `p7-e4-terms/compare.csv`, W2M, H, all: 0.044944 |
| H against BL2 over all users has no p-value | answers | not in F1 (`sec:method-stats`, `sec:results-e1`) |
| W2M, all users: H significantly better than the seven other baselines | answers | `p7-main/compare.csv` F2, K = 10, all: Holm p 0.008399 for each |
| W2M, group 0-4: H significantly better than none of the seven | answers | same file, `syn-W2M-M,F2,H,*,10,0-4`: Holm p 0.314969 (BL0), 0.282072 (BL1), 0.615938 (BL2t), 0.610239 (BL3), 0.592141 (BL4), 0.610239 (BL5), 0.615938 (BL6); `sec:results-e1`, `sec:disc-rq1` |
| Almost all of the gain comes from the community term, over all users of W2M only | answers, abstract | `p7-e4-terms/compare.csv`, all: H 0.044944, H-comm 0.043423, H-follow 0.006540; group 0-4: 0.023061, 0.012106, 0.007186, and all three intervals contain 0 |
| In the generator a community is a topic; the term measures topic interest and has no test on real data | answers, limits, abstract | `sec:method-data`; `sec:disc-hybrid`; `sec:disc-limits`; facts/ch7.md |
| NDCG@10 goes from 0 to 1, higher is better | abstract | `sec:method-protocol`: 1/log2(r + 1) if r is at most K, else 0 |
| Digg: H and BL2 are equal at three decimals | answers, abstract | `p7-main/summary.csv`, all: 0.023595 and 0.023558 |
| Digg, all users: H significantly worse than BL0, BL2t, BL4, BL5, BL6 | answers | `p7-main/compare.csv` F2, K = 10, all: -0.002754, -0.003553, -0.173048, -0.175250, -0.001625 (Holm p 0.008399 each); BL1 not significant (0.472953), BL3 lower than H |
| Digg, group 0-4: worse than BL2t, BL4, BL5, BL6 | answers | same file, `0-4`: -0.002944, -0.178904, -0.176776, -0.000522 (Holm p 0.008399 each) |
| BL0 only stands for today's For You feed | answers, abstract | `apps/backend/src/posts/posts.service.ts:275-285`; `sec:results-foryou` |
| H against BL0, all users: better on W2M, worse on Digg | answers, abstract | F2, all: 0.049153 and -0.002754 (Holm p 0.008399 each) |
| H against BL0, group 0-4: significant only on Digg | answers | F2, 0-4: Digg 0.007006 (Holm p 0.008399), W2M 0.027916 (0.314969) |
| H2 has no formal test; two parts were never measured: the engagement of followees, and users with no followee and no community | answers | `sec:method-stats`; `sec:results-e3`; `sec:disc-limits`; SP §1 H2 |
| H0 passed; its present form and the wider grids were chosen after validation results and before the test | answers | `p7-h0/compare.csv`, W0, H-follow, all: 0.000770 (-0.004285 to 0.006223); `sec:method-tuning`; SP change log 0.25 |
| The gain is higher in the worlds with more influence; the community term alone may explain it | answers | `p7-e5-worlds/compare.csv`, all: W2L 0.035394, W2M 0.044944, W2H 0.075590; the second half is a reading of `sec:disc-rq2` (both influences rise together, own tuning in each world, single terms removed only in W2M) |
| The gain does not rise steadily with the number of followees | answers | `p7-e5-worlds/density.csv`, W2M: 0.044167 (0), 0.056179 (5-19), 0.029859 (20+) |
| No minimum level (number of followees) was found | answers, abstract | users with 0 followees gain in W2L, W2M and W2H: `p7-e5-worlds/density.csv`; `sec:results-e3` |
| Almost no synthetic test user has a low number of followees | answers, abstract | `p7-e5-worlds/density.csv`, bin 1-4: n = 1 in each W2 world; facts/ch7.md: 9 of 541 test users of W2M follow 1 to 9 accounts |
| Digg: the gain is close to zero at every number of followees | answers | `p7-main/density.csv`: 0.000000, 0.000143, -0.000097, 0.000089 |
| C1 and C3 come from the pre-thesis, C2 is new | contrib | `sec:intro-contrib` |
| All automatic tests pass | contrib | facts/test-counts.md; `tab:test-levels` |
| 48 counted problems: 40 fixed (one of them only in part), 8 open | contrib | BR §3 and §5; `sec:test-bugs`; facts/ch8.md |
| Five more problems are known outside this count | contrib | `sec:test-bugs`: the four gaps of `sec:design-architecture`, and the unread message in an open conversation |
| The rule for H1 was fixed before the test | contrib, abstract | `sec:method-stats`; SP §1. The abstract says this only of the main hypothesis: the H0 gate and the grids changed after validation results (`sec:method-tuning`) |
| Parity: same order for 100 pairs of a synthetic user and a time | contrib | `apps/backend/test/parity/parity.parity-spec.ts`; `sec:impl-ranking`; facts/test-counts.md (102 pass) |
| One command rebuilds every result except the time measurements | contrib, end, abstract | `scripts/repro/thesis-repro.mjs`; `sec:impl-repro` |
| The default stays, the hybrid is an option | contrib, abstract | the rule in `sec:method-stats`; `apps/frontend/src/app/(board)/page.tsx:15` |
| No difference in time, one request at a time | contrib | `p7-e7/latency.csv`; `scripts/e7/feed.k6.js:39` (`vus: 1`); `sec:results-e7` |
| Real-time: events arrive, the delay is not measured, one backend process | contrib | `sec:test-strategy`; `tab:design-nfr` (NFR4) |
| The generator favours the hybrid by design | limits | `sec:method-data`; `sec:disc-limits` |
| Digg: about one month, front-page stories, no communities | limits | `.docs/datasets.md` §1 and §4; `sec:method-data` |
| Weights at the edge of the grid, also of baselines | limits | `p7-tune-main/tuning.csv`; `sec:results-tuning` |
| One action per user, not satisfaction; no learned model | limits | `sec:disc-limits`; SP §9 |
| The test data have been used | future | the test ran once on frozen settings, `sec:method-tuning` |
| No usable public dataset with follows, dated actions and dated memberships | future | `.docs/datasets.md` §9; SP §8; `sec:disc-limits` |
| Breadit does not record which posts a user was shown | future | `apps/backend/prisma/schema.prisma`: no model or field for views; SP §9 (no impression log) |
| A plain count of liked topics was not built | future | `sec:disc-hybrid` |
| No power analysis; each world drawn once; follow lists have the wrong shape | future | `sec:method-stats`; `sec:disc-limits`; facts/ch3.md |
| Votes that fade with age: BL4 and BL5 are far above BL2 on Digg and level with it on W2M. BL2t, with a larger age weight, is not far above | future | `p7-main/summary.csv`, all: Digg 0.196643, 0.198845 against 0.023558 (BL2t 0.027148); W2M 0.009075, 0.009389 against 0.009075; `sec:disc-rq1`, `sec:disc-breadit` |
| The lead on Digg may partly come from how Digg showed its stories | future | a reading, not checked: `sec:disc-breadit`, `sec:disc-limits` |
| m was not tuned | future | `sec:disc-limits`; SP §7 |
| RealGraph lets old interactions lose value | future | [5], `refs-manual/txt/kamath2014.txt:162-166` |
| DiffNet works best with two layers (its Table 4) | future | [3], `refs-manual/txt/wu2019.txt:855-862`, `:884` |
| SoRec is a learned model with the social network (abstract only, so it is only named) | future | [2], `.docs/works/2026-10-23-p1-literature/extracts/02.md` |
| The pre-thesis report names a LightFM pipeline for For You; Breadit has no learned model | future | `docs/Pre-thesis/Latex/chapters/conclusion.tex:88`; BR §7 item 1; no match for LightFM or matrix factorization in the source of `apps/`, `packages/` and `eval/` |
| Likes, saves and follows have no unique key | future | `schema.prisma:159-222`; `sec:test-bugs`; `sec:design-database` |
| Lists do not yet treat blocked users and deleted posts in the same way | future | the four gaps in `sec:design-architecture` |
| 30 known security issues in the packages at the last check, one critical; the fix needs new major versions | future | BR §5.6, R3 (3 low, 12 moderate, 14 high, 1 critical, `npm audit` of 2026-11-25) and "What is left of R3"; `sec:test-bugs` |
| No browser tests, no load test, no test with several processes | future | `sec:test-strategy` |

## 2. Result macros

| Macro | Value | Place | Source cell | Same in Chapter 6 |
|---|---|---|---|---|
| `\eTwoWTwoMNdcgTenZeroFourGain` | 0.023 | answers, abstract | `p7-main/compare.csv`, W2M F1 0-4, `mean_diff` | `sec:results-e2` |
| `\eTwoWTwoMNdcgTenZeroFourCiLow`, `CiHigh` | -0.002, 0.051 | answers, abstract | same row, `ci_low`, `ci_high` | `sec:results-e2` |
| `\eTwoWTwoMNdcgTenZeroFourPHolm` | 0.680 | answers, abstract | same row, `p_holm` | `sec:results-e2` |
| `\eTwoWTwoMNdcgTenZeroFourN` | 174 | answers | same row, `n` | `sec:results-leftout` |
| `\eTwoDiggNdcgTenZeroFourGainFull` | 0.000117 | answers, abstract | `p7-main/compare.csv`, Digg F1 0-4, `mean_diff` | `sec:results-e2` |
| `\eTwoDiggNdcgTenZeroFourPHolm` | 0.335 | answers, abstract | same row, `p_holm` | `sec:results-e2` |
| `\eOneWTwoMNdcgHTenAllValue` | 0.054 | answers, abstract | `p7-main/summary.csv`, W2M H all, `ndcg` | `sec:results-e1` |
| `\eOneWTwoMNdcgBLTwoTenAllValue` | 0.009 | answers, abstract | W2M BL2 all | `sec:results-e1` |
| `\eOneDiggNdcgHTenAllValue` | 0.024 | answers, abstract | Digg H all | `sec:results-e1` |
| `\eOneDiggNdcgBLFourTenAllValue` | 0.197 | answers, abstract | Digg BL4 all | `sec:results-e1` |
| `\eOneDiggNdcgBLFiveTenAllValue` | 0.199 | answers, abstract | Digg BL5 all | `sec:results-e1` |
| `\eFourWTwoMNdcgHCommTenAllGain` | 0.043 | answers | `p7-e4-terms/compare.csv`, W2M H-comm all | `sec:results-e4` |
| `\eFourWTwoMNdcgHFollowTenAllGain` | 0.007 | answers | W2M H-follow all | `sec:results-e4` |
| `\eThreeWTwoMNdcgTenZeroGain` | 0.044 | answers | `p7-e5-worlds/density.csv`, W2M bin 0 | `sec:results-e3` |

## 3. Typed numbers

| Number | File | Source |
|---|---|---|
| 95\% (interval) | both | setting, Chapter 3; both files already have an allow line |
| 0 to 4 earlier interactions | both | the group of H1, SP §1 |
| 48, 8, 100, 30 | conclusion | counts, section 1 |

## 4. Where the old text and the sources differ

| Old text | Source | New text |
|---|---|---|
| The synthetic interval contains 0, "so a small gain cannot be ruled out" | the upper end (0.051) is above the gain over all users (0.045) | the interval also contains a gain as large as the one over all users |
| On Digg only BL4 and BL5 are named as better | five of the seven other baselines are significantly better | all five named, and the four for group 0-4 |
| No comparison with BL0 | family F2 | one paragraph, and one sentence in the abstract |
| The gain "does not rise" or "does not grow" with followees | it is highest at 5 to 19 followees | "does not rise steadily" |
| Almost all of the gain is the community term, with no scope | true only over all users of W2M | scope named |
| H2 not supported, with no word on what was not measured | no formal test; second half not measured | said |
| The abstract: hypotheses "and settings" frozen before the test | true for the test run, but the gate and the grids changed after validation | only the main hypothesis is named |
| The hybrid costs "the same time", with two medians | E7 sees no difference; one machine, one request at a time | said without the medians |
| The abstract: today's For You shows "the posts of followed accounts newest first" | it also shows the user's own posts | "orders posts by time only" |
| "a method that anyone can rebuild" | needs the two Digg archives, downloaded by hand | "One command can rebuild it" |
| LightFM: a section of its own, with matrix factorization as the next step | the map asks for one sentence | one sentence |
| Future work: finding IDs, eleven items | the map: at most five, no IDs | five items |
