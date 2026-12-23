# Facts of Chapter 7 (Discussion)

Text: `.docs/Thesis-Report-new/chapters/discussion.tex`. Paths of result files start at `.docs/results/`. `R/` is `packages/ranking/src/`, `E/` is `eval/src/`, `SP` is `.docs/super-plan.md`. "Section" is the end of the label `sec:disc-<name>`. The sources were opened on 2026-12-23.

Kind: **M** = measured, **F** = follows from a formula or a setting, **R** = a reading, not tested (the text says so).

## 1. Claims in words, settings and derived numbers

| Fact | Kind | Section | Source |
|---|---|---|---|
| H1 fails on both tests | M | rq1 | `p7-main/compare.csv` F1, K = 10, group 0-4; SP §4 P7 status |
| Over all users H is better than BL2 on W2M and level with it on Digg | M | rq1 | `p7-e4-terms/compare.csv` all: W2M 0.044944 (0.028036 to 0.062322), Digg 0.000037 (-0.000012 to 0.000085) |
| The W2M interval also holds the gain over all users | M | rq1 | upper end 0.051290 against 0.044944 |
| No power analysis | - | rq1, limits | `methodology.tex`, `sec:method-stats`; none in SP or `.docs/implementation-plan.md` |
| 0-5 adds only the users with exactly 5 interactions, interval above 0, exploratory | M | rq1 | `p9-orient-groups/groups.csv`, W2M 0-5 ndcg: 0.010798 to 0.068386 (recall too: 0.015464 to 0.108247) |
| At N_u = 0: equal trust for every followee, equal affinity for every joined community | F | rq1 | `R/scorers.ts:59`-`:76` |
| A new user with no followee and no community gets the BL2 order | F | rq1 | same; `methodology.tex`, `sec:method-hybrid` |
| Trust is an average of the prior and the user's own history; after 4 interactions the prior has 5/9 of the weight | F | rq1 | m / (N_u + m) = 5 / (4 + 5); m = 5 in SP §7 |
| E4 changes the strength of the prior, not its form; the intervals overlap | M | rq1 | W2M 0-4: `p7-e4-m0` 0.014987 (0.004698 to 0.026676), `p7-e4-m2` 0.030855 (0.003559 to 0.062056), m = 5 0.023061 (-0.002358 to 0.051290), `p7-e4-m10` 0.022316 (-0.002858 to 0.050426), each in `compare.csv`. No p-value |
| m = 5 was fixed before the test | - | rq1 | SP §7 |
| On Digg H is significantly worse than BL0, BL2t, BL4, BL5, BL6 over all users, and than the last four in group 0-4 | M | rq1 | `p7-main/compare.csv` F2, K = 10: Holm p 0.008399 each (the smallest possible value). BL1 `all`: -0.001028, Holm p 0.472953; BL3 `all`: 0.000186, H better |
| On W2M H beats all seven over all users, none significantly in group 0-4 | M | rq1 | same file: `all` Holm p 0.008399 each; `0-4` smallest Holm p 0.282072 (BL1) |
| Largest gain on W2M: 20 or more interactions | M | rq1 | `p7-main/compare.csv` F1: 0.027498 (0), 0.020784 (1-4), 0.030517 (5-19), 0.078425 (20+) |
| Digg, no followee: H and BL2 are the same score | F, M | rq1 | `R/scorers.ts:75`, `:88`; `p7-main/density.csv`, Digg bin 0: 0.000000 |
| More than half of group 0-4 on Digg follows nobody | M | rq1 | counted in `eval/results/p7-main/per_user.csv` (git-ignored; its hash is in the run manifest), column `n_followees`: 11,244 of 20,644 (54.5%). **No macro, so words only** |
| Only the users who follow someone: a little more than twice as large | F | rq1 | 20,644 / 9,400 = 2.2, because the others add exactly 0. Applied to the upper end it is an estimate, not a new interval |
| A typical Digg story collects hundreds of votes | M | rq1, breadit | `eval/data/digg2009/interactions.csv`: median 526 likes, mean 846; `.docs/datasets.md` §4 (median 528 votes). Over the whole file, not as of t_u |
| A new user: one vote of a followee adds about 341 points with 3 followees, about 51 with 20 | F | rq1 | α / number of followees = 1,024 / 3 = 341.3 and 1,024 / 20 = 51.2; `tuneDiggHChosen` |
| Three readings: scale, content, reach | R | rq1 | scale: `.docs/h1-negative-result-and-hybrid-v2.md` §5 cause 1 ("not tested"); content and reach are new here |
| Reach: the follow terms are above 0 only if a followee posted the story or voted for it | F | rq1 | `R/scorers.ts:83`-`:93`. How often: counted by the reviewer (reviews/ch7.md R7), **not in the text**, decision of the author |
| BL6: full weight for every followee, same α on Digg; significantly better than H there in every group | F, M | rq1 | `R/scorers.ts:156`-`:164`; `tuneDiggBLSixChosen` = 1024. `p7-main/compare.csv` F2 H - BL6: `0-4` -0.000522, `5-19` -0.001969, `20+` -0.002300, `all` -0.001625, Holm p 0.008399 each. BL6 0.025220 against BL2 0.023558 has no interval |
| BL1 and BL3 weak on Digg | M | rq1 | `p7-main/summary.csv`: 0.024622 and 0.023409 |
| BL2: the age part is at most 42 points | F | rq1 | 0.25 per hour x 168 hours; `R/scorers.ts:14`; SP §7 window |
| BL2 is close to BL3 on Digg | M | rq1 | 0.023558 and 0.023409 |
| BL2t is at the top of its grid on Digg, and its validation score still rises there | M | rq1, limits | `p7-tune-main/tuning.csv`, `digg2009,BL2t`: 0.093974 at 1, 0.095016 at 2, 0.097160 at 4; grid in SP §7 |
| Live For You: posts of the user and the followees only | - | foryou | `apps/backend/src/posts/posts.service.ts:275`-`:285` |
| BL0: posts of followees, then the rest of the pool, by time; no engagement, no community | F | foryou | `R/scorers.ts:123`-`:125` |
| BL0 is stronger than the live feed for a user who follows nobody | F | foryou | the live feed cannot show the test item to this user; BL0 ranks it |
| On W2M, over all users, the lead over BL0 is mostly the lead over BL2; in group 0-4 the lead over BL0 is not significant | F, M | foryou | same 541 users: 0.049153 = 0.044944 + (0.009075 - 0.004867); `0-4`: 0.027916, Holm p 0.314969 |
| Over all Digg users H is significantly worse than BL0 | M | foryou | `p7-main/compare.csv` F2: -0.002754, Holm p 0.008399 |
| On Digg H against BL0 is mostly engagement order against time order | M, F | foryou | H 0.023595, BL2 0.023558; with no followee H = BL2 and BL0 = BL1 exactly |
| **BL1 is better than H on Digg for 20 or more** | M | foryou | `p7-main/summary.csv`, `digg2009,test,...,10,20+`: BL1 0.033395, H 0.020527 (BL0 0.036420). `p7-main/compare.csv` F2: H - BL1 = -0.012868 (-0.015148 to -0.010563), Holm p 0.008399 (the smallest possible value). No macro; Appendix B lists the row |
| Active users act on new stories, less active users on stories with many votes | R | foryou | not tested |
| Gain at 0 followees comes from the community term | F | rq2 | `R/scorers.ts:88` (the follow terms are 0) |
| Users with 0 followees gain in W2L, W2M, W2H (not in W0: -0.005122 to 0.030475); no steady rise | M | rq2 | `p7-e5-worlds/density.csv`; facts/ch6.md |
| The trust in all followees adds up to at most 1 | F | rq2 | sum of trust = (positives on followees + m) / (N_u + m); `R/scorers.ts:59` |
| This is why the gain does not rise steadily | R | rq2 | not tested |
| Almost no W2M test user has 1 to 9 followees | M | rq2 | `per_user.csv`: 9 of 541; `p7-main/density.csv`: 1 user in the bin 1-4 |
| Digg: gain close to 0 in every bin, also 20 or more | M | rq2 | `p7-main/density.csv`: largest value 0.000143; 5,894 users in 20 or more. 27,010 users with 1 to 9 followees in `per_user.csv` (not in the text) |
| W2L, W2M and W2H raise both influences together, and each has its own weights | F | rq2 | `eval/config/synthetic-v1.json` `worlds`: 0.5/0.5, 2/2, 8/8; `p7-report/tables/tuning.tex`: 1024/512, 1024/1024, 1024/1024 |
| Of these worlds, single terms were removed only on W2M | - | rq2 | `eval/config/runs/p7-e4-terms.json` (W2M and Digg) |
| Group 0-4 of W2M: neither part alone reaches H, three intervals contain 0 | M | hybrid | `p7-e4-terms/compare.csv`: H 0.023061, H-comm 0.012106, H-follow 0.007186 |
| One community per topic; a user has one main topic | F | hybrid | `E/generator/communities.ts`, `interest.ts`, `posts.ts:59` |
| The term also counts communities that the user has not joined | F | hybrid | `R/scorers.ts:75` |
| A count of liked topics could do much of the same work | R | hybrid | not built |
| In W2M the community term can also pick up the community influence | F | hybrid | `E/generator/interactions.ts:29`: factor (1 + g_c) for members, g_c = 2 |
| W1: no influence, interval above 0 over all users | M | hybrid | `p7-e5-worlds/compare.csv` W1: 0.028665, lower end 0.017 |
| Group 0-4: only W2H of the five worlds has an interval above 0 | M | hybrid | same file, `0-4`: W0 -0.021073 to 0.000958, W1 -0.009191 to 0.024387, W2L -0.018941 to 0.023881, W2M -0.002358 to 0.051290, W2H 0.022661 to 0.076528. The shuffled copy of W2M (0.009514 to 0.063948) is not a sixth world and is not in this sentence |
| The gain of these users may depend on the strength of influence | R | hybrid | not tested |
| The shuffle exchanges the times of the users of one post | - | hybrid | `E/harness/shuffle.ts`; the test items change: `methodology.tex`, "Checks" |
| Shuffle test: without influence the timing should not matter | cited | hybrid | [23], `refs-manual/txt/anagnostopoulos2008.txt:119`-`:126`, `:315`-`:339` |
| Default feed rule | - | breadit | SP §4 P7; `methodology.tex`, `sec:method-stats` |
| The user can open the `social` feed | - | breadit | `apps/frontend/src/app/(board)/page.tsx:15`-`:69` |
| Three feeds, no visible difference for one user | M | breadit | `p7-e7/latency.csv` |
| BL4 and BL5 are level with BL2 on W2M; weakest decay of both grids chosen | M | breadit | `p7-main/summary.csv`: 0.009075, 0.009389, BL2 0.009075; `p7-tune-main/tuning.csv`: 720000 and 0.6 |
| A W2M post collects about one action | M | breadit | `eval/data/syn-W2M-M/interactions.csv`: mean 1.1 for each post |
| The number of votes makes the difference | R | breadit | not tested |
| The generator favours the hybrid in two ways | F | limits | `E/generator/interactions.ts:29`-`:31`, `:116`-`:128`; `R/scorers.ts:156`-`:164` |
| Influence values are our choice | - | limits | `eval/config/synthetic-v1.json` `kind: chosen` |
| Each world was drawn once; the intervals draw users | F | limits | one master seed (`eval/config/frozen-v1.json:34`); `E/stats.ts` `pairedBootstrap` |
| Hive: access refused; the paid service has no join dates | - | limits | `.docs/datasets.md` §9; SP §8 |
| Digg: 31 May to 5 July 2009, front page only, first voter = author by the page, one clock assumed, votes only | - | limits | `.docs/datasets.md` §1, §4; `eval/data/digg2009/interactions.csv` (every type is `like`) |
| Removed follows are missing | - | limits | `.docs/datasets.md` §4 (one crawl) |
| Follow lists: share and mean matched, shape not; nobody or at least ten; most Digg lists are shorter; found after the test run | - | limits | `eval/config/synthetic-v1.json` (`followListShare`, `followeesMean`); facts/ch3.md (shortest list 10 in all five worlds; 75.6% of the Digg lists have fewer than ten) |
| Values at an edge: H (α, β on W2M; α on Digg), BL4 and BL5 on W2M, BL2t and BL6 on Digg | M | limits | `p7-tune-main/tuning.csv`; SP §7 grids |
| m = 5 was set and not tuned; m = 2 has a higher gain, with overlapping intervals | M | limits | SP §7; `p7-e4-m2/compare.csv` `all`: 0.050957 against 0.044944 |
| The live `social` feed uses α = β = 1,024 | - | limits | `apps/backend/src/feed/feed.constants.ts` |
| Changes after validation results; groups added after the test; E7 run again with the tuned weights | - | limits | SP change log 0.25 and 0.38; SP §4 P7, "E7 rerun" |
| The H0 gate is a weak check | F, M | limits | `p7-e4-terms/compare.csv` W2M H-follow `all`: -0.001261 to 0.014888 |
| Users whose test item is not in the pool are not ranked | M | limits | `p7-main/leftout.csv`: 49 of 590 and 3,547 of 68,120 (not in the text) |
| A test on logs shaped by a recommender favours similar recommenders | cited | limits | [24], `refs-manual/txt/chaney2018.txt:71`-`:76` |
| Digg data favour time decay if the site showed new stories first | R | limits | not checked, the text says so |
| H2: friend engagement and the second half not measured | - | limits | SP §1 H2; `E/harness/compare.ts` `densityRows` |
| DiffNet works best with two layers | cited | limits | [3], `refs-manual/txt/wu2019.txt:855`-`:862` (Table 4), `:884` |
| RealGraph lets old interactions lose value | cited | limits | [5], `refs-manual/txt/kamath2014.txt:162`-`:166` |
| No learned model compared | - | limits | SP §9 |
| E7: one machine, not idle, one user at a time, page cache off | M | limits | `p7-e7/manifest.json` (`loadAverageAtStart` 3.38) |

## 2. Result macros in the text

| Macro | Value | Section | Source cell |
|---|---|---|---|
| `\eTwoWTwoMNdcgTenZeroFourN` | 174 | rq1 | `p7-main/compare.csv`, W2M F1 0-4, `n` |
| `\eTwoWTwoMNdcgTenZeroFourCiLow`, `CiHigh` | -0.002, 0.051 | rq1 | same row, `ci_low`, `ci_high` |
| `\eTwoWTwoMNdcgTenZeroGain` | 0.027 | rq1 | W2M F1 0 |
| `\eTwoWTwoMNdcgTenOneFourGain` | 0.021 | rq1 | W2M F1 1-4 |
| `\eTwoDiggNdcgTenZeroFourCiHighFull` | 0.000225 | rq1 | Digg F1 0-4, `ci_high` |
| `\eFiveWTwoMNdcgTenAllGain` | 0.045 | rq1, foryou | `p7-e5-worlds/compare.csv`, W2M all |
| `\eOneDiggNdcgBLSixTenAllValue` | 0.025 | rq1 | `p7-main/summary.csv`, Digg BL6 |
| `\eOneDiggNdcgBLTwoTenAllValue` | 0.024 | rq1 | Digg BL2 |
| `\eOneDiggNdcgBLTwoTTenAllValue` | 0.027 | rq1 | Digg BL2t |
| `\eOneDiggNdcgBLFourTenAllValue` | 0.197 | rq1 | Digg BL4 |
| `\eOneDiggNdcgBLFiveTenAllValue` | 0.199 | rq1 | Digg BL5 |
| `\eOneWTwoMNdcgHVsBLZeroTenAllGain` | 0.049 | foryou | `p7-main/compare.csv`, W2M F2 BL0 all |
| `\eOneDiggNdcgHVsBLZeroTenZeroFourGain` | 0.007 | foryou | Digg F2 BL0 0-4 |
| `\eOneDiggNdcgHVsBLZeroTenTwentyPlusGain` | -0.016 | foryou | Digg F2 BL0 20+ |
| `\eOneDiggNdcgHVsBLZeroTenAllGain` | -0.003 | foryou | Digg F2 BL0 all |
| `\eFourWTwoMNdcgHCommTenAllGain` | 0.043 | hybrid | `p7-e4-terms/compare.csv`, W2M H-comm all |
| `\eFourWTwoMNdcgHTenAllGain` | 0.045 | hybrid | W2M H all |
| `\eFourWTwoMNdcgHFollowTenAllGain` | 0.007 | hybrid | W2M H-follow all |
| `\eFiveWOneNdcgTenAllGain` | 0.029 | hybrid | `p7-e5-worlds/compare.csv`, W1 all |
| `\eFiveWTwoMShuffledNdcgTenAllGain` | 0.042 | hybrid | `p7-e5-shuffle/compare.csv`, all |

## 3. Where the old text went further than the data

| Old text | Source | New text |
|---|---|---|
| The gain is smallest for new users | group 0 (0.027) is above 1-4 (0.021) | "does not grow at every step" |
| Digg, second reading "reach": users who follow nobody | it follows from the formula, it is not a reading | said as a fact |
| Digg: scale is one of two readings | BL6 has full weights and the same α, is better than H, and still gains little over BL2 | three readings; BL6 speaks for scale, but weight alone does not explain it |
| Time decay is what works on Digg | newest first alone is weak too | votes and time joined |
| E5: when there is more influence, the hybrid gains more (in RQ2) | the W2 worlds raise both influences together | no evidence for the follow signal |
| Most of the gain comes from correlation and not from influence | the shuffle only shows that the order matters little; not true for group 0-4 | "Over all users, a gain does not need influence", and the opposite for users with little history |
| The W0, W1 and W2 worlds and the shuffle guard against a result that is built in | the generator favours H in two ways | both ways named first in the limits |
| Almost all of the gain comes from the community term | not true for group 0-4 | limited to all users |
| Edge of the grid: only α and β | also BL4 and BL5 on W2M, BL2t and BL6 on Digg | all named |
| The author term is not needed, but does no harm | true on W2M (0.046 against 0.045), one dataset, no test | dropped, Chapter 6 has the values |
| Influence and correlation is a research question of its own, cited for the topic only | the paper proposes the shuffle test | cited for the test |

Added on 2026-12-24: the shuffled copy of W2M in group 0-4, gain 0.0356, interval 0.0095 to 0.0639, no p-value (`p7-e5-shuffle/compare.csv`, bucket `0-4`, k 10). In Section 7.4 in words, because it does not fit the reading there.
