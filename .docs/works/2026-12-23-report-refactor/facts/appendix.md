# Facts of the Appendix

Text: `.docs/Thesis-Report-new/chapters/appendix.tex`. "Log" is the output of the test run of 2026-12-23 (one log per suite). "Calls" is the number of `it(` or `test(` lines of a file; a table (`it.each`) or a loop around `test(` adds its rows.

## 1. Appendix A: test counts

| Suite | Files | Tests | Source |
|---|---|---|---|
| Ranking package | 7 | 85 | Log: 7 suites, 85 tests. Calls: asof 5, determinism 3, explore 4, features 14, pool 13, rank 9, scorers 37 |
| Backend, unit | 22 | 239 | Log: 22 suites, 239 tests. Calls plus the rows below |
| Backend, integration | 15 | 182 | Log: 15 suites, 182 tests. Calls plus the rows below |
| Parity | 1 | 102 | Log: 1 suite, 102 tests. 2 calls and one test for each of the 100 pairs (`parity.parity-spec.ts:92, 104, 113`) |
| Evaluation code | 44 | 444 | Log: 444 tests; the test names are in the order of the files. Calls plus the rows below |
| Demo helpers | 1 | 22 | Log: 22 tests, `scripts/demo/lib.test.mjs` |
| All | 90 | 1,074 | The sum of the table in `appendix.tex`, added up from its rows |

Files where the calls are not the number of tests:

| File | Calls | Rows of a table or a loop | Tests |
|---|---|---|---|
| `all-exceptions.filter` | 5 | 4 Prisma codes (`:28`) | 9 |
| `auth/banned-guard-coverage` | 1 | 5 routes (`:17`) | 6 |
| `common/parse-cursor` | 3 | 9 bad and 3 good values (`:5`, `:17`) | 15 |
| `common/validators/image-ref` | 2 | 7 valid, 14 invalid, 2 DTOs (`:10`, `:20`, `:51`) | 25 |
| `feed/feed.config` | 8 | 3 algos (`:16`) | 11 |
| `feed/feed.cursor` | 15 | 13 bad cursors (`:47`) | 28 |
| `feed/feed.service` | 7 | 3 algos (`:183`) | 10 |
| `notifications/notifications.gateway` | 15 | 6 bad ids (`:135`) | 21 |
| `throttle/throttle.config` | 4 | 10 bad values (`:23`) | 14 |
| `users/users.service` | 12 | 2 viewers (`:180`) | 14 |
| `it/feed-algo` | 5 | 3 and 3 algos (`:143`, `:149`) | 11 |
| `it/input-errors` | 26 | 3 and 3 actions, 11 bad cursors, 10 routes with no cursor (`:43`, `:47`, `:106`, `:130`) | 53 |
| `it/quick-wins` | 13 | 5 bad and 4 good slugs (`:328`, `:341`) | 22 |
| `adapters/digg-parse` | 8 | 17 bad lines (loops at `:61`, `:85`); log, tests 1 to 25 | 25 |
| `harness/run` | 19 | loops of 2 splits (`:164`) and 2 datasets (`:358`); log, tests 251 to 271 | 21 |
| `harness/shuffle` | 5 | a loop of 2 datasets around 3 tests (`:31`); log, tests 272 to 279 | 8 |

## 2. Appendix A: words and settings

| Fact | Source |
|---|---|
| What each file checks | the test names (`describe`, `it`, `test`) of the file; for `eval` also the names in the log |
| 13 methods, hand values | `packages/ranking/src/scorers.spec.ts:6` ("worked out by hand"), the names `:89` to `:279` |
| Explore score equals the old backend code | `packages/ranking/src/explore.spec.ts:43-74` |
| Four write routes and all message routes have the ban check | `auth/banned-guard-coverage.spec.ts:17-23` (create post, comment, upload, community; the class `MessagesController`) |
| Email code of 6 digits; Redis fails at a password reset | `auth/auth.service.spec.ts` |
| Feed cursor limit of 24 hours | `feed/feed.cursor.spec.ts` (F10) |
| Social lift | `eval/src/checks/lift.ts:3-7` |
| Shuffle of E5: same engagers and same times in each post | `eval/src/harness/shuffle.ts:4-8` |
| Only one file uses the database client | `eval/src/imports.test.ts`: only `src/loader/db.ts` imports `@prisma/client` |
| The loader writes only to its own schemas | `eval/src/loader/target.ts:9-16` (names `eval_...`) |
| Most evaluation tests use small made-up data | the fixtures of the test files: tables made in the test, `harness/fixtures/golden` (9 users) and the small dataset `syn-W2M-S`. Tests that read the real thing: `frozen` (the frozen settings against the protocol), `generator/config` (the real settings), `adapters/digg` (3 tests on the recorded hashes), `forbidden` and `imports` (the source code), `checks/run` and `harness/run` (one test each on `syn-W2M-M`) |
| `report/macros`, `report/report`: small made-up results | `report/macros.test.ts:58-62` and `:419` (`writeResultsFixture`; a wrong cell or a missing row throws) |
| `harness/freeze`: made-up tuning | `harness/freeze.test.ts:21-29` (`H: "2/8"`) and `:96` |
| `checks/calibration`: 7 made-up users | `checks/calibration.test.ts:9-30` |
| `generator/generate`: two runs of `syn-W2M-S`; W1-S and W2M-S share all but `interactions.csv` | `generator/generate.test.ts:19-30`, `:56-71` |
| `generator/config`: the W2 worlds differ only in influence | `generator/config.test.ts:42` |
| `parity/*` in `eval`: a draw of 8 pairs on `syn-W2M-S`, not the 100 pairs | `parity/sample.test.ts:9-14`, `parity/expected.test.ts:15`, `parity/write.test.ts:20` |
| `harness/compare`: made-up ranks | `harness/compare.test.ts:15`, `:29` (`fake`) |
| `repro/merged`: a small made-up folder tree | `repro/merged.test.ts:10-11` |
| `stats`: compared with SciPy | `stats.test.ts:25`, `:56-71` |
| `determinism`, `forbidden`: a search for nine known patterns | `determinism.spec.ts:7-17`; `forbidden.test.ts:8-18` |
| Text limits 255 and 1,000 | `common/limits.spec.ts:4-7` (typed values; the test does not read the database) |
| Counts in several lists | `test/it/counts.it-spec.ts`: profile feed, profile tab, search, hashtag page, Explore |
| Three checks started by hand; the replay has 95 checks | `facts/test-counts.md`; `scripts/verify-bug-sweep.sh`; `2026-11-20-p10-demo-sweep/sweep.md:65` (95 passed, 0 failed) |
| Commands | root `CLAUDE.md` "Commands"; `package.json` of each package |

Not in the table, because they are not tests of the platform or of the evaluation: `apps/backend/test/bench/prepare.bench-spec.ts` (a step of the E7 benchmark) and `scripts/thesis-check/lib.test.mjs` (the checks of this report).

## 3. Appendix B

| Fact | Source |
|---|---|
| Thirteen tables in the report, twelve in Chapter 6 | 13 files in `.docs/results/p7-report/tables/`; `experiments-and-results.tex` inputs all but `recall-coverage` |
| F1: 15 comparisons for each dataset; F2: 84 | `p7-main/compare.csv`: 15 and 84 rows for each dataset |
| Smallest adjusted p: 15/10,001 = 0.0015, 84/10,001 = 0.0084 | 10,000 flips in `eval/config/frozen-v1.json` (`permutations`), plus the real mean. In the file: 0.001500 and 0.008399. It is in 4 of the 30 rows of F1 and 111 of the 168 rows of F2 (40 on W2M, 71 on Digg) |
| "all" is only in F2 | `eval/src/harness/compare.ts:18-19` |
| The interval is not corrected | Section 3 "Statistics" (`sec:method-stats`) |
| The H1 row fails on both datasets | `compare.csv`, F1, K = 10, 0-4: W2M 0.023061 (-0.002358 to 0.051290), Holm p 0.680332; Digg 0.000117 (0.000015 to 0.000225), Holm p 0.335466 |
| F1 on W2M: only 20+ is significant, at every K | `compare.csv`: Holm p 0.001500 at K = 5, 10, 20; every other row is 0.265173 or more |
| F1 on Digg: only groups 0 and 0-4 at K = 20 | `compare.csv`: Holm p 0.005599 and 0.001500, gains 0.000323 and 0.000221. Group 1-4 at K = 20: 0.050695 |
| F2 on W2M: every gain above 0; 20+ and all significant, 0-4 never | `compare.csv`: the 84 rows; the smallest Holm p in 0-4 is 0.094991 |
| F2 on Digg: BL2t, BL4, BL5 and BL6 better than H in every group | `compare.csv`: all 48 gains are negative, 47 are significant (not BL6, 0-4, K = 5: Holm p 0.472953) |
| F2 on Digg: BL0 and BL1 worse than H in 0-4, better in 20+ | `compare.csv`: all 12 rows, Holm p 0.009099 or less |
| F2 on Digg: BL0 also better over all users | `compare.csv`: -0.003896, -0.002754, -0.005058 at K = 5, 10, 20, each with Holm p 0.008399. BL1 over all users is significant only at K = 20 |
| The recall and coverage table has H and eight baselines, not the four ablations | `p7-report/tables/recall-coverage.tex`: 9 rows for each dataset |
| BL0 stands for today's For You feed | `report-map.md` section 2 |
| Highest recall: H on W2M, BL5 on Digg; highest coverage: BL0 on both; at every K | `p7-report/tables/recall-coverage.tex` |

## 4. Where the old text and the sources differ

| Old text | Source | New text |
|---|---|---|
| Evaluation: 434 tests in 43 files | log: 444 in 44. `orient` (6 tests) was missing; `report/macros` has 12, not 9; `report/report` has 14, not 13 | corrected |
| `BannedUserGuard` is on every write route | the test covers four routes and the message class | "four write routes and all message routes" |
| Chapter 6 shows eleven of twelve tables | twelve of thirteen | corrected |
| F2 has no table in Chapter 6 | `tab:results-foryou` shows H against BL0 at K = 10 | corrected |
| Finding IDs, dates, `.docs/` paths, single test names | `report-map.md` rule 5 | removed |
