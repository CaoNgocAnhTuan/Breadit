# Facts of Chapter 6 (Experiments and Results)

Text: `.docs/Thesis-Report-new/chapters/experiments-and-results.tex`. Paths of result files start at `.docs/results/`. `SP` is `.docs/super-plan.md`, `IP` is `.docs/implementation-plan.md`. "Section" is the end of the label `sec:results-<name>`. All rows were opened on 2026-12-23.

A script compared all 248 macros of `p7-report/macros.csv` with their source cell and with `results-macros.tex`: no difference.

## 1. Claims in words and settings

| Fact | Section | Source |
|---|---|---|
| Two co-primary tests: `syn-W2M-M` and `digg2009` | setup, e2 | SP §1 H1; SP §7 "Primary W2 cell for H1" |
| Tuning on validation items only, then frozen, then the test run | setup | SP §5 "Tuning"; SP §4 P7 status; `eval/config/runs/p7-*.json` (`split`, `testApprovedBy`) |
| The gate moved to H-follow after validation results, before the test | setup | SP change log 0.25; SP §1 H0 |
| Grids widened after validation results, before the test | setup | SP change log 0.25; reasons in Section 3.6 |
| The Orientation groups were computed after the test run, from the same rankings | setup, orient | SP change log 0.38; `p9-orient-groups/manifest.json` |
| The table against BL0 was singled out after the test run; its rows are F2 rows of the test run | setup, foryou | IP change log 1.31 and §3.3 (F2, 84 comparisons, planned before the test) |
| H takes the largest α on both main datasets; largest β on W2M | tuning | `p7-tune-main/tuning.csv`, column `chosen`; grid in SP §7 |
| Grid values 512 and 1,024 | tuning | SP §7 "α, β grid" |
| Digg: β changes nothing, the tie rule picks 0, so H = H-follow | tuning | `p7-e4-terms/compare.csv`: the Digg rows of H and H-follow are equal; SP §5 "Tuning" |
| BL4 (720000) and BL5 (0.6) on W2M, BL2t (4) and BL6 (1024) on Digg end at an edge | tuning | `p7-tune-main/tuning.csv`; grids in SP §7 |
| Left out = the test item is not in the user's pool | leftout | IP §3.2 |
| H0 gate uses the α chosen on W2M | h0 | `eval/config/runs/p7-h0.json` (H-follow, alpha 1024) |
| H against BL2 over all users is not in F1, so no p-value | e1 | IP §3.3 (F1 groups); `p7-e4-terms/compare.csv` W2M all: 0.044944, 0.028036 to 0.062322, no p |
| Digg: H and BL2 equal at three decimals | e1 | `p7-main/summary.csv`, Digg, K = 10, all, ndcg: BL0 0.026349, BL1 0.024622, BL2 0.023558, BL2t 0.027148, BL3 0.023409, BL6 0.025220, H 0.023595. H against BL1 is not significant (F2, Holm p 0.473) |
| The rule of H1 (both conditions), Holm level 0.05 | e2 | SP §1 H1; IP §3.4 |
| Digg, K = 20: groups 0 and 0-4 meet both conditions, and the gains round to 0.000 | e2 | `p7-main/compare.csv` F1: group 0 0.000323 (0.000138 to 0.000530, Holm p 0.005599); 0-4 0.000221 (0.000123 to 0.000328, 0.001500). Group 1-4 does not: Holm p 0.050695 |
| 20+ on W2M is the only F1 row at K = 10 that meets both conditions | e2 | `p7-main/compare.csv`, all 10 F1 rows at K = 10 |
| The Orientation asks for Recall@10, 5 or fewer against more than 20 | orient | `.docs/Thesis_Orientation.md:112`; "agreed with the supervisor": glossary, "Direction A" |
| The live For You shows only posts of the user and the followees, no community post | foryou | `apps/backend/src/posts/posts.service.ts:275-285` |
| BL0: posts of followees first, then the rest of the pool, each newest first | foryou | `packages/ranking/src/scorers.ts:9`, `:123`; `scorers.spec.ts:89` |
| W2M: groups 5-19 and 20+ also significant against BL0 | foryou | `p7-main/compare.csv` F2: Holm p 0.012299 and 0.008399 |
| Digg 5-19 against BL0: the interval is above 0, the Holm p is not below the level | foryou | `p7-main/compare.csv` F2: 0.000097 to 0.004254, Holm p 0.230977 |
| 0 followees: intervals above 0 in W2L, W2M, W2H | e3 | `p7-e5-worlds/density.csv`: lower ends 0.012595, 0.021031, 0.052245 |
| Largest gain at 5-19 followees, smallest at 20+, intervals overlap | e3 | `p7-e5-worlds/density.csv`: W2L 0.032 / 0.051 / 0.020, W2M 0.044 / 0.056 / 0.030, W2H 0.076 / 0.079 / 0.071 (bins 0, 5-19, 20+) |
| One user in the bin 1-4 of each W2 world | e3 | `p7-e5-worlds/density.csv`, column `n` |
| Digg: thousands of users in every bin; the interval of the bin 1-4 is just above 0, the others are not | e3 | `p7-main/density.csv`: n = 27824, 20292, 10563, 5894; bin 1-4 0.000012 to 0.000275 |
| H2 has no formal test, and two parts of it are not measured | e3, summary | Section 3.7; SP §1 H2 (it also names "amount of friend engagement in the pool"); E3 bins by followees only |
| The ablations keep the α and β of H | e4 | `eval/config/runs/p7-e4-terms.json` |
| H-follow over all users: the interval contains 0 | e4 | `p7-e4-terms/compare.csv` W2M all: 0.006540, -0.001261 to 0.014888 |
| Group 0-4 on W2M: neither term alone reaches H; all three intervals contain 0 | e4 | `p7-e4-terms/compare.csv` W2M 0-4: H 0.023061 (-0.002358 to 0.051290), H-comm 0.012106 (-0.008449 to 0.032481), H-follow 0.007186 (-0.005916 to 0.021956) |
| m = 5 fixed before the test; E4 tests 0, 2, 5, 10 | e4 | SP §7 "Prior strength m" |
| W0, own tuning: the interval contains 0 | e5 | `p7-e5-worlds/compare.csv` W0 all: -0.000146 to 0.024458 |
| Neighbouring worlds overlap, W2L and W2H do not | e5 | `p7-e5-worlds/compare.csv`, all, K = 10: W0 -0.000146 to 0.024458, W1 0.016977 to 0.041302, W2L 0.020691 to 0.050675, W2M 0.028036 to 0.062322, W2H 0.057479 to 0.094563 |
| Reversed ties: H and BL2 equal at three decimals, also in 0-4; the largest change is BL4 on W2M | e6 | `p7-main/summary.csv` against `p7-e6-ties/summary.csv`, K = 10: BL4 W2M -0.001206; next BL4 Digg -0.000866 |
| Larger pool: 14 days, 4,000 posts; no test user left out | e8 | SP §7 "Larger pool"; `p7-e8-pool/leftout.csv` (`n_left_out` = 0) |
| BL6 has the highest validation NDCG@10 of the baselines on W2M | e8 | `p7-tune-main/summary.csv`: 0.018159, next BL3 0.012013 |
| One machine, one virtual user, page cache off, no failed request | e7 | `p7-e7/manifest.json`; `p7-e7/runs.csv` (`failed` = 0 in 15 runs) |
| The machine was not idle | e7 | `p7-e7/manifest.json`, `loadAverageAtStart` 3.38 on 8 cores |
| E7 was run twice; in the first run (α = β = 1) H had the highest median and the intervals overlapped | e7 | SP §4 P7, "E7 rerun"; `.docs/works/2026-11-12-p7-cost-benchmark/plan.md:61-65`: 36.9 [35.4, 38.4], 36.3 [36.0, 36.8], 38.1 [36.4, 38.4] ms |
| The three medians differ by much less than the width of any interval | e7 | `p7-e7/latency.csv`: largest difference 0.042 ms, smallest width 0.390 ms (`chrono`) |
| Digg, F2, all users: H significantly worse than BL0, BL2t, BL4, BL5, BL6; no significant difference with BL1; better than BL3 | intro, e1, summary | `p7-main/compare.csv`, `digg2009,F2,H,*,10,all`: BL0 -0.002754, BL2t -0.003553, BL4 -0.173048, BL5 -0.175250, BL6 -0.001625, BL3 0.000186 (Holm p 0.008399 each); BL1 -0.001028 (Holm p 0.472953) |
| Digg, F2, group 0-4: H significantly worse than BL2t, BL4, BL5, BL6; better than BL0, BL1, BL3 | intro, e1, foryou, summary | same file, `0-4`: BL2t -0.002944, BL4 -0.178904, BL5 -0.176776, BL6 -0.000522, BL0 0.007006, BL1 0.008582, BL3 0.000203 (Holm p 0.008399 each) |
| W2M, F2: H significantly better than all seven over all users, than none in group 0-4 | e1, summary | same file, `syn-W2M-M,F2,H,*,10`: all: Holm p 0.008399 for each; 0-4: Holm p 0.282072 to 0.615938 |
| 0.008 is the smallest Holm p possible in F2, and 0.002 (0.0015) in F1 | e1, e2 | Section 3.7: 84 and 15 comparisons, 10,000 flips; 84/10001 = 0.008399, 15/10001 = 0.0015 |
| The upper end of the interval of W2M 0-4 is above the gain over all users | e2 | `p7-main/compare.csv` 0.051290; `p7-e4-terms/compare.csv` all 0.044944 |
| W2L and W2H, group 0-4: close to 0 with 0 in the interval; interval above 0 | e2 | `p7-e5-worlds/compare.csv`, K = 10, `0-4`: W2L 0.002203 (-0.018941 to 0.023881), W2H 0.048015 (0.022661 to 0.076528); "reported as a sweep": SP §1 H1 |
| W2M: the gain does not grow at every step of history | e2 | `p7-main/compare.csv` F1: 0.027498 (0), 0.020784 (1-4), 0.030517 (5-19), 0.078425 (20+) |
| Digg, 5 or fewer: only the NDCG@10 interval is above 0 | orient | `p9-orient-groups/groups.csv`: ndcg 0-5 0.000101 (0.000011 to 0.000198); recall 0-5 -0.000043 to 0.000518; 21+ recall -0.000223 to 0.000134, ndcg -0.000064 to 0.000056 |
| Users who follow nobody: more than half on W2M, more than two in five on Digg | foryou | `p7-main/density.csv`, bin 0: 280 of 541 and 27824 of 64573; the live feed for them: `posts.service.ts:275-285` |
| 20 or more followees: the interval contains 0 in W2L and W2M | e3 | `p7-e5-worlds/density.csv`: -0.013423 to 0.056803 and -0.001751 to 0.067027 |
| Digg: H-comm equals BL2 | e4 | `p7-e4-terms/compare.csv`, Digg, H-comm: all differences 0.000000 |
| W2M: the intervals of m = 0, 2, 5, 10 overlap | e4 | `p7-e4-m{0,2,10}/compare.csv` and `p7-e4-terms/compare.csv`, all: 0.031626 to 0.063190, 0.033208 to 0.069465, 0.028036 to 0.062322, 0.024963 to 0.058496 |
| The full hybrid on W0: the interval contains 0, only just | h0, e5 | `p7-e5-worlds/compare.csv` lower end -0.000146; `p7-h0/compare.csv` lower end -0.000822 |
| The shuffle test is the idea of Anagnostopoulos et al.; the test items differ after the shuffle | e5 | Section 3.5 (`sec:method-protocol`); report-map §7; `eval/src/harness/shuffle.ts:4-8` |
| Larger pool, group 0-4: the interval of H against BL2 contains 0 | e8 | `p7-e8-pool/compare.csv`: 0.021179 (-0.001928 to 0.046161) |
| The default feed rule | summary | SP §4 P7, "Default feed rule" |

## 2. Where the old text and the sources differ

| Old text | Source | New text |
|---|---|---|
| E1 names only BL4 and BL5 as better than H on Digg | BL0, BL1, BL2t and BL6 are above H too | said |
| E3 gives the bins 0 and 20+ only | the bin 5-19 has the largest gain in all three worlds | said |
| E3: on Digg "the gain is 0 in every bin" | not exactly 0 (bin 1-4: 0.000143, interval above 0) | "prints as zero", and the interval of the bin 1-4 |
| E4: "almost all of the gain comes from the community term" | true over all users; in group 0-4 it is less clear | limited to all users |
| E4: no interval for H-follow | the interval contains 0 | said |
| E4: BL6 against H-follow shows what the trust weights add | α is 16 and 1,024 on W2M | paragraph dropped |
| E8: H and BL2 "drop" with the larger pool | the larger pool adds the 49 left-out users, so the averages do not cover the same users | said |
| E7 does not say that it was measured twice | SP §4 P7 | said |

## 3. Result macros in the text

| Macro | Value | Section | Source cell |
|---|---|---|---|
| `\tuneWTwoMHChosen` | 1024/1024 | tuning | `p7-tune-main/tuning.csv`, `syn-W2M-M/H/alpha/beta/1024/1024`, `value` = 1024/1024 |
| `\tuneWTwoMHValNdcgTenFiveTwelveFull` | 0.048086 | tuning | `p7-tune-main/tuning.csv`, `syn-W2M-M/H/alpha/beta/512/512`, `val_ndcg10` = 0.048086 |
| `\tuneWTwoMHValNdcgTenTenTwentyFourFull` | 0.048342 | tuning | `p7-tune-main/tuning.csv`, `syn-W2M-M/H/alpha/beta/1024/1024`, `val_ndcg10` = 0.048342 |
| `\eOneWTwoMTestUsersAllN` | 590 | leftout | `p7-main/leftout.csv`, `syn-W2M-M/test/all`, `n_test_users` = 590 |
| `\eOneWTwoMLeftOutAllN` | 49 | leftout | `p7-main/leftout.csv`, `syn-W2M-M/test/all`, `n_left_out` = 49 |
| `\eOneDiggTestUsersAllN` | 68120 | leftout | `p7-main/leftout.csv`, `digg2009/test/all`, `n_test_users` = 68120 |
| `\eOneDiggLeftOutAllN` | 3547 | leftout | `p7-main/leftout.csv`, `digg2009/test/all`, `n_left_out` = 3547 |
| `\eTwoWTwoMNdcgTenZeroFourN` | 174 | leftout | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `n` = 174 |
| `\eTwoDiggNdcgTenZeroFourN` | 20644 | leftout | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `n` = 20644 |
| `\hZeroWZeroNdcgHFollowTenAllGain` | 0.001 | h0 | `p7-h0/compare.csv`, `syn-W0-M/none/H-follow/BL2/10/all`, `mean_diff` = 0.000770 |
| `\hZeroWZeroNdcgHFollowTenAllCiLow` | -0.004 | h0 | `p7-h0/compare.csv`, `syn-W0-M/none/H-follow/BL2/10/all`, `ci_low` = -0.004285 |
| `\hZeroWZeroNdcgHFollowTenAllCiHigh` | 0.006 | h0 | `p7-h0/compare.csv`, `syn-W0-M/none/H-follow/BL2/10/all`, `ci_high` = 0.006223 |
| `\eOneWTwoMNdcgHTenAllValue` | 0.054 | e1, e8 | `p7-main/summary.csv`, `syn-W2M-M/test/H/10/all`, `ndcg` = 0.054020 |
| `\eOneWTwoMNdcgBLTwoTenAllValue` | 0.009 | e1, e8 | `p7-main/summary.csv`, `syn-W2M-M/test/BL2/10/all`, `ndcg` = 0.009075 |
| `\eFiveWTwoMNdcgTenAllGain` | 0.045 | e1, e5 | `p7-e5-worlds/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.044944 |
| `\eFiveWTwoMNdcgTenAllCiLow` | 0.028 | e1 | `p7-e5-worlds/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `ci_low` = 0.028036 |
| `\eOneWTwoMNdcgBLTwoTTenAllValue` | 0.011 | e1 | `p7-main/summary.csv`, `syn-W2M-M/test/BL2t/10/all`, `ndcg` = 0.011367 |
| `\eOneWTwoMNdcgBLSixTenAllValue` | 0.011 | e1 | `p7-main/summary.csv`, `syn-W2M-M/test/BL6/10/all`, `ndcg` = 0.011376 |
| `\eOneWTwoMCovHTenAllValue` | 0.210 | e1 | `p7-main/coverage.csv`, `syn-W2M-M/test/H/10`, `coverage` = 0.210107 |
| `\eOneWTwoMCovBLTwoTenAllValue` | 0.250 | e1 | `p7-main/coverage.csv`, `syn-W2M-M/test/BL2/10`, `coverage` = 0.249756 |
| `\eOneDiggNdcgHTenAllValue` | 0.024 | e1 | `p7-main/summary.csv`, `digg2009/test/H/10/all`, `ndcg` = 0.023595 |
| `\eOneDiggCovHTenAllValue` | 0.144 | e1 | `p7-main/coverage.csv`, `digg2009/test/H/10`, `coverage` = 0.143763 |
| `\eOneDiggNdcgBLFourTenAllValue` | 0.197 | e1 | `p7-main/summary.csv`, `digg2009/test/BL4/10/all`, `ndcg` = 0.196643 |
| `\eOneDiggNdcgBLFiveTenAllValue` | 0.199 | e1 | `p7-main/summary.csv`, `digg2009/test/BL5/10/all`, `ndcg` = 0.198845 |
| `\eOneDiggNdcgHVsBLZeroTenAllPHolm` | 0.008 | e1, foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/all`, `p_holm` = 0.008399 |
| `\eTwoWTwoMNdcgTenZeroFourGain` | 0.023 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `mean_diff` = 0.023061 |
| `\eTwoWTwoMNdcgTenZeroFourCiLow` | -0.002 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `ci_low` = -0.002358 |
| `\eTwoWTwoMNdcgTenZeroFourCiHigh` | 0.051 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `ci_high` = 0.051290 |
| `\eTwoWTwoMNdcgTenZeroFourPHolm` | 0.680 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0-4`, `p_holm` = 0.680332 |
| `\eTwoWTwoMNdcgTenZeroGain` | 0.027 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/0`, `mean_diff` = 0.027498 |
| `\eTwoWTwoMNdcgTenOneFourGain` | 0.021 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/1-4`, `mean_diff` = 0.020784 |
| `\eTwoDiggNdcgTenZeroFourGainFull` | 0.000117 | e2 | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `mean_diff` = 0.000117 |
| `\eTwoDiggNdcgTenZeroFourCiLowFull` | 0.000015 | e2 | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `ci_low` = 0.000015 |
| `\eTwoDiggNdcgTenZeroFourCiHighFull` | 0.000225 | e2 | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `ci_high` = 0.000225 |
| `\eTwoDiggNdcgTenZeroFourPHolm` | 0.335 | e2 | `p7-main/compare.csv`, `digg2009/F1/H/BL2/10/0-4`, `p_holm` = 0.335466 |
| `\eTwoWTwoMNdcgTenTwentyPlusGain` | 0.078 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/20+`, `mean_diff` = 0.078425 |
| `\eTwoWTwoMNdcgTenTwentyPlusCiLow` | 0.048 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/20+`, `ci_low` = 0.047784 |
| `\eTwoWTwoMNdcgTenTwentyPlusCiHigh` | 0.112 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/20+`, `ci_high` = 0.112212 |
| `\eTwoWTwoMNdcgTenTwentyPlusPHolm` | 0.002 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/20+`, `p_holm` = 0.001500 |
| `\eTwoWTwoMNdcgTenFiveNineteenGain` | 0.031 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/5-19`, `mean_diff` = 0.030517 |
| `\eTwoWTwoMNdcgTenFiveNineteenPHolm` | 0.378 | e2 | `p7-main/compare.csv`, `syn-W2M-M/F1/H/BL2/10/5-19`, `p_holm` = 0.378362 |
| `\orientWTwoMRecallTenZeroFiveGain` | 0.062 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/recall/10`, `mean_diff` = 0.061856 |
| `\orientWTwoMRecallTenZeroFiveCiLow` | 0.015 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/recall/10`, `ci_low` = 0.015464 |
| `\orientWTwoMRecallTenZeroFiveCiHigh` | 0.108 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/recall/10`, `ci_high` = 0.108247 |
| `\orientWTwoMNdcgTenZeroFiveGain` | 0.038 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/ndcg/10`, `mean_diff` = 0.038312 |
| `\orientWTwoMNdcgTenZeroFiveCiLow` | 0.011 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/ndcg/10`, `ci_low` = 0.010798 |
| `\orientWTwoMNdcgTenZeroFiveCiHigh` | 0.068 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/0-5/ndcg/10`, `ci_high` = 0.068386 |
| `\orientWTwoMRecallTenTwentyOnePlusGain` | 0.141 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/21+/recall/10`, `mean_diff` = 0.141304 |
| `\orientWTwoMNdcgTenTwentyOnePlusGain` | 0.081 | orient | `p9-orient-groups/groups.csv`, `syn-W2M-M/21+/ndcg/10`, `mean_diff` = 0.080982 |
| `\eOneWTwoMNdcgHVsBLZeroTenAllGain` | 0.049 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/all`, `mean_diff` = 0.049153 |
| `\eOneWTwoMNdcgHVsBLZeroTenAllCiLow` | 0.034 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/all`, `ci_low` = 0.033716 |
| `\eOneWTwoMNdcgHVsBLZeroTenAllCiHigh` | 0.066 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/all`, `ci_high` = 0.065877 |
| `\eOneWTwoMNdcgHVsBLZeroTenAllPHolm` | 0.008 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/all`, `p_holm` = 0.008399 |
| `\eOneWTwoMNdcgHVsBLZeroTenZeroFourGain` | 0.028 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/0-4`, `mean_diff` = 0.027916 |
| `\eOneWTwoMNdcgHVsBLZeroTenZeroFourCiLow` | 0.008 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/0-4`, `ci_low` = 0.007664 |
| `\eOneWTwoMNdcgHVsBLZeroTenZeroFourCiHigh` | 0.052 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/0-4`, `ci_high` = 0.051882 |
| `\eOneWTwoMNdcgHVsBLZeroTenZeroFourPHolm` | 0.315 | foryou | `p7-main/compare.csv`, `syn-W2M-M/F2/H/BL0/10/0-4`, `p_holm` = 0.314969 |
| `\eOneDiggNdcgHVsBLZeroTenZeroFourGain` | 0.007 | foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/0-4`, `mean_diff` = 0.007006 |
| `\eOneDiggNdcgHVsBLZeroTenZeroFourPHolm` | 0.008 | foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/0-4`, `p_holm` = 0.008399 |
| `\eOneDiggNdcgHVsBLZeroTenFiveNineteenPHolm` | 0.231 | foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/5-19`, `p_holm` = 0.230977 |
| `\eOneDiggNdcgHVsBLZeroTenTwentyPlusGain` | -0.016 | foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/20+`, `mean_diff` = -0.015893 |
| `\eOneDiggNdcgHVsBLZeroTenAllGain` | -0.003 | foryou | `p7-main/compare.csv`, `digg2009/F2/H/BL0/10/all`, `mean_diff` = -0.002754 |
| `\eThreeWTwoLNdcgTenZeroGain` | 0.032 | e3 | `p7-e5-worlds/density.csv`, `syn-W2L-M/0/H/BL2`, `mean_diff` = 0.032305 |
| `\eThreeWTwoMNdcgTenZeroGain` | 0.044 | e3 | `p7-e5-worlds/density.csv`, `syn-W2M-M/0/H/BL2`, `mean_diff` = 0.044167 |
| `\eThreeWTwoHNdcgTenZeroGain` | 0.076 | e3 | `p7-e5-worlds/density.csv`, `syn-W2H-M/0/H/BL2`, `mean_diff` = 0.075542 |
| `\eThreeWTwoLNdcgTenTwentyPlusGain` | 0.020 | e3 | `p7-e5-worlds/density.csv`, `syn-W2L-M/20+/H/BL2`, `mean_diff` = 0.019513 |
| `\eThreeWTwoMNdcgTenTwentyPlusGain` | 0.030 | e3 | `p7-e5-worlds/density.csv`, `syn-W2M-M/20+/H/BL2`, `mean_diff` = 0.029859 |
| `\eThreeWTwoHNdcgTenTwentyPlusGain` | 0.071 | e3 | `p7-e5-worlds/density.csv`, `syn-W2H-M/20+/H/BL2`, `mean_diff` = 0.070889 |
| `\eThreeWTwoMNdcgTenOneFourN` | 1 | e3 | `p7-e5-worlds/density.csv`, `syn-W2M-M/1-4/H/BL2`, `n` = 1 |
| `\eFourWTwoMNdcgHTenAllGain` | 0.045 | e4 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.044944 |
| `\eFourWTwoMNdcgHCommTenAllGain` | 0.043 | e4 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H-comm/BL2/10/all`, `mean_diff` = 0.043423 |
| `\eFourWTwoMNdcgHFollowTenAllGain` | 0.007 | e4 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H-follow/BL2/10/all`, `mean_diff` = 0.006540 |
| `\eFourWTwoMNdcgHNoauthorTenAllGain` | 0.046 | e4 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H-noauthor/BL2/10/all`, `mean_diff` = 0.045859 |
| `\eFourWTwoMNdcgHNoengagerTenAllGain` | 0.042 | e4 | `p7-e4-terms/compare.csv`, `syn-W2M-M/none/H-noengager/BL2/10/all`, `mean_diff` = 0.041512 |
| `\eFourWTwoMNdcgHMZeroTenAllGain` | 0.047 | e4 | `p7-e4-m0/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.046901 |
| `\eFourWTwoMNdcgHMTwoTenAllGain` | 0.051 | e4 | `p7-e4-m2/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.050957 |
| `\eFourWTwoMNdcgHMTenTenAllGain` | 0.041 | e4 | `p7-e4-m10/compare.csv`, `syn-W2M-M/none/H/BL2/10/all`, `mean_diff` = 0.041360 |
| `\eFiveWZeroNdcgTenAllGain` | 0.012 | e5 | `p7-e5-worlds/compare.csv`, `syn-W0-M/none/H/BL2/10/all`, `mean_diff` = 0.011973 |
| `\eFiveWOneNdcgTenAllGain` | 0.029 | e5 | `p7-e5-worlds/compare.csv`, `syn-W1-M/none/H/BL2/10/all`, `mean_diff` = 0.028665 |
| `\eFiveWZeroNdcgTenAllCiLow` | 0.000 | e5 | `p7-e5-worlds/compare.csv`, `syn-W0-M/none/H/BL2/10/all`, `ci_low` = -0.000146 |
| `\eFiveWTwoLNdcgTenAllGain` | 0.035 | e5 | `p7-e5-worlds/compare.csv`, `syn-W2L-M/none/H/BL2/10/all`, `mean_diff` = 0.035394 |
| `\eFiveWTwoHNdcgTenAllGain` | 0.076 | e5 | `p7-e5-worlds/compare.csv`, `syn-W2H-M/none/H/BL2/10/all`, `mean_diff` = 0.075590 |
| `\eFiveWZeroTopicNdcgTenAllGain` | 0.011 | e5 | `p7-h0/compare.csv`, `syn-W0-M/none/H/BL2/10/all`, `mean_diff` = 0.011150 |
| `\eFiveWZeroTopicNdcgTenAllCiLow` | -0.001 | e5 | `p7-h0/compare.csv`, `syn-W0-M/none/H/BL2/10/all`, `ci_low` = -0.000822 |
| `\eFiveWZeroTopicNdcgTenAllCiHigh` | 0.023 | e5 | `p7-h0/compare.csv`, `syn-W0-M/none/H/BL2/10/all`, `ci_high` = 0.023427 |
| `\eFiveWTwoMShuffledNdcgTenAllGain` | 0.042 | e5 | `p7-e5-shuffle/compare.csv`, `syn-W2M-M-shuffled/none/H/BL2/10/all`, `mean_diff` = 0.042360 |
| `\eOneWTwoMNdcgBLFourTenAllValueFull` | 0.009075 | e6 | `p7-main/summary.csv`, `syn-W2M-M/test/BL4/10/all`, `ndcg` = 0.009075 |
| `\eSixWTwoMNdcgBLFourTenAllValueFull` | 0.007869 | e6 | `p7-e6-ties/summary.csv`, `syn-W2M-M/test/BL4/10/all`, `ndcg` = 0.007869 |
| `\eEightWTwoMNdcgHTenAllValue` | 0.048 | e8 | `p7-e8-pool/summary.csv`, `syn-W2M-M/test/H/10/all`, `ndcg` = 0.048385 |
| `\eEightWTwoMNdcgBLTwoTenAllValue` | 0.008 | e8 | `p7-e8-pool/summary.csv`, `syn-W2M-M/test/BL2/10/all`, `ndcg` = 0.008322 |

Added on 2026-12-24 after the review of Chapter 7: in group 0--4, the interval of H against BL2 contains 0 in W0 (-0.0086, -0.0211 to 0.0010) and in W1 (0.0062, -0.0092 to 0.0244). Source: `p7-e5-worlds/compare.csv`, bucket `0-4`, k 10. In the text in words, no macro.
