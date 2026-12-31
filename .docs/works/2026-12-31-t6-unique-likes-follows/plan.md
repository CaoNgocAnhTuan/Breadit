# Plan: Duplicate likes, saves, reposts and follows

Status: done · 2026-12-31
Design: [design.md](design.md) · Folder: `.docs/works/2026-12-31-t6-unique-likes-follows/`

The author approved the Design with its two suggestions: the migration also runs on the dev schema `public` at the end (A9), and the load test has two runs of 1 minute, page cache on and off.

## Steps

Steps 1 to 8 are for the implementer. The load test comes first, so it can be measured on the old code.

**Part 1: the load test**

- [x] 1. Write the k6 profile `scripts/load/mix.k6.js` with the values of the load profile table. `setup()` logs in the 10 accounts. Each request has a tag (feed, like or follow), so the summary has the count, the failures, the median and the p95 of each kind. (Design: Approach 3; Code files)
- [x] 2. Write the runner `scripts/load/run-load.mjs` and the root script `test:load`. (Design: Approach 3; F11; "New schema and Redis database")
  - The checks at the start follow `scripts/e7/run-e7.mjs`: Node version, k6, Docker, port 4000 free, no running backend. Do not change any E7 file.
  - The accounts are the users of the first 10 pairs of `.docs/results/p6-parity/pairs.csv`, each with the `asOf` of its pair. The targets (one post and one user per account) come from SQL with a fixed order, so every run uses the same ones.
  - It loads `syn-W2M-M` again before each of the two modes, so both start from the same data.
  - An option sets the seconds per mode, for trying the runner. The default is 60. Another option names the output files (`before`, `after`).
  - It writes the results also when the pass rule fails, then exits with 1. It always stops the backend it started, and only that one.
- [x] 3. Run it once on the old code with the default 60 s and save the result as "before" in `load-test/` of the task folder. It must fail its pass rule with 404 answers and duplicate rows. If it passes, stop and report. Commit: `test: load test with many requests at once (T6)`

**Part 2: the fix**

- [x] 4. Write the new tests and see them fail for the right reason: TC1 to TC9 below. The duplicate rows and the 404 answers must be in the failure output. (Design: Code files, the test rows)
- [x] 5. Write the migration and change `schema.prisma`, then generate the client. The SQL has the order of the second sequence diagram: explicit `BEGIN` and `COMMIT`, the lock, the deletes, the soft-delete of double plain reposts, the 4 unique indexes, the CHECK. Table names have no schema prefix. Name the migration `unique_interactions`, with a time after the last one. Never `db push`. Do not run it on the schema `public`: that is A9. (Design: Approach 1; F1, F2, F3, F7)
- [x] 6. Change the four toggles. Keep the first read, the signatures, the answers and the cache lines. A quote repost does not change. (Design: Approach 2; F4, F5)
- [x] 7. Change the two old integration tests that store a double follow. In `feed-algo.it-spec.ts` remove `v2` and the test "a follow stored twice counts once", and check that `features.spec.ts` in `packages/ranking` still covers it. In `feed-seen.it-spec.ts` remove the second follow row and its comment. No other test is made weaker. All unit and integration tests pass. Commit (steps 4 to 7 together, so every commit passes its tests): `fix(backend): one like, save, repost and follow per pair (T6)`

**Part 3: the docs**

- [x] 8. Update the docs. Simple words, and the Vietnamese files say the same as the English ones. (Design: Code files, "Docs") Commit: `docs: T6 is fixed`
  - `docs/System_Architecture.md`: the T6 line, the new schema `eval_loadtest`, Redis database 4, `scripts/load/`, and the new command next to E7.
  - Guidance Manual 13 (en, vi): the data model rule, the weak points, the quiz question and its answer. N3 stays open. Guidance Manual 08 (en, vi): the row on follows.
  - `docs/slides/demo-workflow.md`: after loading the dump, run the migrations on `eval_demo` (F10).
  - `CLAUDE.md`: `npm run test:load`, what it needs, what it writes, and that nothing else may run on port 4000, `eval_loadtest` or Redis database 4.
  - `.docs/Bugs Report.md`: T6 moves to "Resolved" (5.1), with the repost part. The counts become 41 resolved and 7 open, P1 = 0. The lines that say "T6 waits" are corrected.
  - `.docs/super-plan.md`: a new §7 row with the load profile, §9 (T6 is done; N3, N10 and the schema part of R4 stay cut), the version and a change log line. The E7 row does not change.

**Part 4: verify and close (Claude)**

- [x] 9. Review the diff against the design, run `verify.sh`, and do the acceptance items. Fill in Result and close the task. Commit: `docs: close t6-unique-likes-follows`

## Tests

Unit tests mock Prisma. The integration tests (IT) use the schema `it_test` and need the Docker db and redis.

| ID | Covers | Level | What it checks |
|---|---|---|---|
| TC1 | DW1 | unit, `interactions.service.spec.ts` | Like, save and plain repost with no row: one insert that skips duplicates, the answer is `true`, one notification for like and repost |
| TC2 | DW1, F5 | unit, same file | Lost race: the insert returns 0. The answer is still `true`, and no notification is sent |
| TC3 | DW1 | unit, same file | Unlike and unsave remove by the pair. When the row is already gone, the answer is `false` with no error |
| TC4 | DW1 | unit, same file | A quote repost still makes a row each time, with a notification |
| TC5 | DW1, F5 | unit, `users.service.spec.ts` | `toggleFollow`: follow, unfollow, lost race with no notification, and the cache lines still run |
| TC6 | DW1, DW2 | IT, `toggle-race.it-spec.ts` | For each of the four toggles, 20 rounds of 6 parallel requests: every answer is 200 and there is never more than one row. Then one click with a row stored leaves 0 rows |
| TC7 | DW2 | IT, same file | 6 parallel unlikes, and 6 parallel unfollows, with one row stored, 20 rounds: every answer is 200, 0 or 1 row |
| TC8 | DW6 | IT, same file | The database refuses a second like, save, follow and live plain repost, and a self-follow. It allows two quotes of one post, and a repost after an undo |
| TC9 | F6 | IT, same file | `POST /api/posts` with `rePostId` and no text answers 409 when the user already has a live plain repost, and no second row is made |

## Acceptance

Claude does these after step 8. A1 to A5 use temporary schemas, which are dropped at the end.

- [x] A1 (DW4). A temporary schema with the old migrations and a clean seed, then the new migration → exactly 54 likes, 3 saves and 48 follows are deleted, the lowest `id` of each pair stays, 0 duplicate pairs. A second deploy does nothing.
- [x] A2 (DW5). A temporary schema with all migrations, then the seed → no error, 1,946 likes, 497 saves, 440 follows, 0 duplicate pairs.
- [x] A3 (F7). Compare a migrated schema with `schema.prisma` → Prisma finds no difference.
- [x] A4 (DW8). Two copies of one seeded schema: one cleaned by hand with SQL, one with the migration. Read Explore, `engagement` and `social` for 8 users at one `asOf` → the orders are equal.
- [x] A5 (F10). The Windows dump loaded under a temporary schema name, then the migrations → they apply with no error and delete 0 rows.
- [x] A6 (DW7). The migration on `eval_load`, then the parity test → 0 rows deleted, all parity tests pass.
- [x] A7 (DW1). The reproduce steps of the Spec against the running backend: 6 parallel requests to each toggle → 0 or 1 row, every answer is 200. One unfollow ends the follow.
- [x] A8 (DW9). The load test on the new code, 60 s per mode, saved as "after" → 0 failed requests and 0 duplicate rows in both modes. If a request fails for another reason, report it and do not change the profile to make it pass.
- [x] A9. The dev schema `public`: first count the duplicates and save the rows that will go to a file outside the repo, then run the migration → 54 likes, 3 saves and 48 follows deleted, 0 duplicate pairs. If the numbers are different, stop and ask the author.
- [x] A10 (DW3). `verify.sh` → all checks PASS.
- [x] A11 (DW10). Every doc of step 8 → no line still says that T6 is open, except the thesis chapters. They are listed in Impact and wait for Draft 3.

## Result

**T6 is fixed.** The database now stores a like, save, follow and plain repost at most once, and the four toggles answer 200 when requests collide. Done on 2026-12-31. Steps 1 to 8 by the Sonnet agent, except the `CLAUDE.md` text, which Claude wrote. Review and A1 to A11 by Claude.

**Commits on `test-app`, not pushed:** `d184968` load test · `0ad6b82` fix · `fa43ef7` docs · and the commit that closes the task.

**Checks**

| Check | Result |
|---|---|
| New tests on the old code | 10 of the new unit tests and 12 of 13 integration tests failed, with duplicate rows and 404 answers |
| `verify.sh` (A10) | All PASS: ranking 116, backend unit 257, integration 242, eval |
| Migration on a clean seed (A1) | 54 likes, 3 saves and 48 follows deleted, the lowest `id` stays, a second deploy does nothing |
| New seed (A2), Prisma diff (A3) | 1,946 likes, 497 saves, 440 follows, 0 duplicates. No difference |
| Feed order after the migration (A4) | 24 of 24 lists equal to the copy cleaned by hand |
| Windows dump (A5) | The migration applies and deletes 0 rows. Checked on this Mac, not on Windows |
| `eval_load` (A6) | 0 rows deleted, parity 102 of 102, all 6 files equal the dataset manifest |
| 6 parallel requests to each toggle (A7) | Every answer is 200, 0 or 1 row, and one unfollow ends the follow |
| Dev schema `public` (A9) | 54, 3 and 48 rows deleted, all of seed users. Users, posts, comments and notifications have the same counts as before |

**Load test (A8), 60 s per mode**

| Run | Requests | Failed (404) | Duplicate rows | Feed median / p95, cache on | Feed median / p95, cache off |
|---|---|---|---|---|---|
| Before | 38,991 | 6,762 | 57 | 55 / 351 ms | 518 / 1,012 ms |
| After | 51,299 | 0 | 0 | 40 / 275 ms | 434 / 651 ms |

Each is one run on one machine, so the lower latency does not prove that the app became faster. What the test shows is the two columns with 0.

**Differences from the plan**
- Without `--name`, the load test writes to the git-ignored `eval/results/load/`, so later runs do not change this folder.
- `.docs/implementation-plan.md` also had a line that listed T6 as future work. It is corrected.

**Open points**
- The thesis sentences named in Impact still say that T6 is open. They change with Draft 3.
- `POST /api/posts` with `rePostId` and an empty text field stores an empty text, not "no text", so the index does not cover it. Found by reading the code, not tried. The web app never sends this.
- Closed after the task, with the author's OK: the old line about unique keys in `.claude/rules/task-docs.md`, and a section on this fix in `docs/Round-2/round2-report.tex`.
- The test counts in Guidance Manual 12 are dated 2026-12-30 and belong to the count in Chapter 8. They change with Draft 3.
