# Facts of Chapter 8

Each row was read in its source on 2026-12-23. Paths: `B/` = `apps/backend/src/`, `IT/` = `apps/backend/test/it/`, `R/` = `packages/ranking/src/`, `E/` = `eval/src/`, `BR` = `.docs/Bugs Report.md`, `LOG/` = the logs of the test run of 2026-12-23 (scratch folder, not kept). The chapter has no experiment result, no macro and no citation.

## Test strategy (`sec:test-strategy`, `tab:test-levels`)

| What the chapter says | Source |
|---|---|
| 85, 239, 182, 102, 444, 22 tests, all pass | `facts/test-counts.md`; the last lines of `LOG/ranking.log`, `unit.log`, `it.log`, `parity.log`, `eval.log`, `demo.log` |
| 1,074 automatic tests | 85 + 239 + 182 + 102 + 444 + 22 |
| 13 methods | `METHOD_ORDER` in `E/metrics.ts`; `E/harness/run.test.ts` (tables `USER4`, `USER1`, `USER7` have 13 entries) |
| Request replay: 95 checks, all pass (11 on sockets) | `sweep.md` section 2 (`95 passed, 0 failed`); `scripts/verify-bug-sweep.sh`, `scripts/verify-socket.cjs` |
| Walk-through: 28 pages, 15 flows; all flows pass; 4 pages logged an error, 2 of them fixed | `sweep.md` sections 3 and 4: P10, P11 (T6, open), P20, P21 (V1, fixed); `BR` §5.5 (V1) |
| Rehearsal: 9 steps, all pass | `rehearsal.md`: 0, 1, 2, 3, 4, 5, 6a, 6b, 7 |
| Automatic tests on the final code | `facts/test-counts.md` (commit 78707f8) |
| The manual checks were made before the last security fixes | `sweep.md` 2026-11-20, `rehearsal.md` 2026-11-22; the fixes: `BR` §5.6, 2026-11-25 |
| After the fixes only the demo was played again, without the typing signal and the clicks in the admin console | `.docs/works/2026-11-25-p10-security-fixes/plan.md:100` (A6) |
| No browser test suite | no `*.test.*` or `*.spec.*` file in `apps/frontend/src` |
| E7: one user at a time | `scripts/e7/feed.k6.js:39` (`vus: 1`) |
| Socket tests check that an event arrives, not how fast | `IT/socket.it-spec.ts` (fixed waits of 200 to 500 ms, then a count of events) |
| Several backend processes: built, not tested | `B/notifications/notifications.gateway.ts:59` (Redis adapter); no test starts two gateways; Chapter 5, `sec:impl-realtime` |

## Test cases (`sec:test-cases`, `tab:test-cases`)

All eight are in the logs of 2026-12-23 as passed.

| Case | File and test | Details checked |
|---|---|---|
| TC1 | `R/determinism.spec.ts`, "has no forbidden pattern and no import outside node: modules and ./ files" | nine entries in `PATTERNS`; spec files are not searched; a line may opt out with `harness-allow` |
| TC2 | `E/harness/run.test.ts`, "golden: ranks of users 4, 1 and 7 equal the hand work", "golden: the validation (test) CSV files equal the committed expected files byte for byte" | `E/harness/fixtures/golden/`: 9 users, 12 posts, 33 interactions (line counts minus the header) |
| TC3 | `E/harness/run.test.ts`, "leakage, golden", "leakage, syn-W2M-S: 30 users" | `mutate`: delete, change, add; golden: all users with an item in the validation and the test split; `syn-W2M-S`: validation split, at least 15 of the 30 must be ranked |
| TC4 | `E/harness/commands.test.ts`, "harness runs a config into --out ... and runs twice to the same bytes" | five files, the manifest included |
| TC5 | `B/feed/feed.constants.spec.ts`, three tests | window, cap and `m` against `eval/config/frozen-v1.json`; α and β against `eval/config/runs/p7-main.json` |
| TC6 | `apps/backend/test/parity/parity.parity-spec.ts` | 100 pairs x 3 `algo` (300 rows); (a) size and SHA-256 of the whole order, (b) the first two pages over HTTP; the other 2 of the 102 tests check the sample itself |
| TC7 | `IT/feed-algo.it-spec.ts`, "DW7: paging" (2 tests) | 27 posts, 3 pages, each `algo`, at a fixed time; then `social` with no fixed time, page 2 asked 2.1 s after page 1 (25 posts) |
| TC8 | `IT/socket.it-spec.ts`, "S1: alice claims to be bob with newUser and still does NOT get bob's DM" | Bob's log has 1 message, Alice's 0 |

| Limit in the text | Source |
|---|---|
| Synthetic data has no blocked users, deleted posts or waiting posts | Chapter 5, `sec:impl-ranking`; the six CSV files have no such table or column |
| Integration tests check these rules on small examples | `IT/feed-algo.it-spec.ts`, "DW5: the fixture rules" |

## Defects (`sec:test-bugs`)

| What | Source |
|---|---|
| 48 found | `BR` §1 and the tables, counted: T1 to T10, S1 to S6, B1 to B10, N1 to N10 (36), R1 to R7 (7), V1 to V5 (5) |
| 40 fixed | rows of `BR` §5: T1 to T5, T7 to T10 (9); S1 to S6 (6); B1 to B7, B9, B10 (9); N1, N2, N4, N5, N6, N8 (6); R1, R2, R3, R6, R7 (5); V1 to V5 (5) |
| 8 open | rows of `BR` §3: T6, N3, B8, N7, N9, N10, R4, R5 |
| Replay: 42 of 95 passed before the first fixes, 95 after | `.docs/works/2026-10-21-bugs-sweep/sweep-before.txt`, `sweep-after.txt` |
| No unique key on `Like`, `SavedPosts`, `Follow` | `apps/backend/prisma/schema.prisma:159-222` |
| Six likes at the same moment made six rows; a list of followers shows a user twice | `BR` §3.1, T6; `sweep.md` P10 |
| No dataset has a duplicate row | counted on 2026-12-23 in `follows.csv` (follower, followee) and `interactions.csv` (user, post) of the nine datasets in `eval/data/`: 0 |
| A follow stored twice counts once in `social`; a test checks it | `R/features.ts` (`followees` is a set); `IT/feed-algo.it-spec.ts`, "T6: a follow stored twice counts once (social)" |
| A duplicate like still raises the engagement score | `R/features.ts`, `postFeaturesAsOf` (`likes++` for each row) |
| The fix: delete the duplicates, add the keys | `BR` §3.1, T6 |
| Two conversations between the same users; many reports of one post | `BR` N3, N10 |
| A like on a comment is announced as a like on the post | `BR` B8 |
| Packages with known security problems that need new major versions | `BR` §5.6, "What is left of R3" (30 issues of `npm audit` on 2026-11-25; not measured again) |

## Demonstration (`sec:test-demo`)

| What | Source |
|---|---|
| W2M, 1,000 users, own schema, one command, times moved to the start | `scripts/demo/demo.mjs` (`DATASET`, `SCHEMA`, `rebaseIso`); `tryout.md` step 4 |
| The user (`u0000000064`): follows 426, 28 earlier interactions | `rehearsal.md`, header; counted in `eval/data/syn-W2M-M` |
| The user joined no community | no row with `user_id` 64 in `eval/data/syn-W2M-M/memberships.csv` |
| Four interactions in community c6, three with posts of User 4 | `interactions.csv` joined with `posts.csv`: posts 2142, 15105, 15761, 17039 in c6; User 4: 3 |
| None of the first ten posts of `social` is in the first ten of the other two | `tryout.md` step 4 (the ids and "shares 0 of 10") |
| The order of Figure 3 comes from both signals | recomputed from the CSV files with the formula of Chapter 3 (α = β = 1,024, m = 5): the same first ten ids; first post: author 93.5 + community 31.0, second post: community 124.1 |
| `chrono`: the first posts are by followees, not the newest of all | authors 811, 4, 563 and 690 are in `follows.csv` of user 64; post 20000 is newer, by User 835, who is not a followee |
| The browser loaded no new page when the message and the notification arrived | `rehearsal.md` steps 4 and 5 ("1 navigation entry") |
| A script played the second user | `rehearsal.md` ("How it was played"); `.docs/works/2026-11-22-p9-ch8-tests-demo/design.md:86` |
| The list counts the message as unread although the conversation is open | visible in `fig8-5`; `apps/frontend/src/components/ConversationList.tsx:72` adds 1, `MessageThread.tsx:97-100` marks as read only when the conversation is opened. Not in `BR` |

## Screenshots

All eight are 1440 x 727 pixels. Shown whole at half the text width, normal text of the app (16 px) is about 2.4 pt high, so it cannot be read; at the full width it is about 4.9 pt. The chapter crops them with `\demoshot` (the files are not changed), which gives about 4 to 6 pt in a pair.

| Figure | What it shows | Crop (left, bottom, right, top) |
|---|---|---|
| `fig8-1` | For You, Chronological: posts 19994, 19992, 19991 (17, 22, 29 minutes old), no reactions | 375 116 466 0 |
| `fig8-2` | For You, Engagement: posts 19981, 19957, 19821 (1, 2, 11 hours old), each with a comment, or a repost and a like | 375 116 466 0 |
| `fig8-3` | For You, Social: posts 19479 (c5, 1 day), 19445 (c6, 1 day), 19168 (c6, 2 days) | 375 32 466 0 |
| `fig8-4` | Explore: posts 19981, 19957, 19821, 19975 | 375 32 466 0 |
| `fig8-5` | Messages: two messages of User 787 in the open conversation, unread count 1 in the list | 375 527 340 0 |
| `fig8-6` | Notifications: "User 787 liked your post", just now | 375 561 466 0 |
| `fig8-7` | Admin console, Manage Users: User 787, BANNED, button Unban | 320 417 66 20 |
| `fig8-8` | Sign-in page: "Your account has been suspended. Please contact support." | 700 240 230 100 |

## Where the old chapter was wrong or out of date

- Evaluation code: 434 tests in 43 files, 1,064 in all. Now 444 in 44 files, 1,074 in all.
- "The first posts are the newest ones" (`chrono`): they are the newest posts of followees. Newer posts by other users exist.
- "older posts from followees and joined communities" (`social`): the user joined no community. The community term is above 0 because of earlier interactions in c5 and c6. Of the three posts in the crop, the authors of the first two are followees, the third is not.
- "The rehearsal of 2026-11-22 ... The screenshots below come from the same demo": the same script and data, but another start of the demo (rebase time 09:02:45Z, the rehearsal 07:16:50Z).
- "None of its first 10 posts is in the first 10 of Chronological": true, and it also holds for Engagement.
