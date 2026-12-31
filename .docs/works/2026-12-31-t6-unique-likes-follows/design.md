# Duplicate likes, saves, reposts and follows

Spec status: approved · 2026-12-31
Design status: approved · 2026-12-31
Type: bug · Bug ID: T6 · Priority: P1 · Effort: M, plus the load test · Folder: `.docs/works/2026-12-31-t6-unique-likes-follows/`

## 1. Spec

### Problem

Requests that arrive at the same moment can store the same like, save, plain repost or follow more than once. `InteractionsService.toggleLike`, `toggleSave`, `toggleRepost` (`apps/backend/src/interactions/interactions.service.ts`) and `UsersService.toggleFollow` (`apps/backend/src/users/users.service.ts`) first look for the row, then write it, and the database has no rule against a second row. Counts become too high, one unfollow does not end the follow, and the feed order can change. The supervisor asks for this fix in section 7 of the feedback of 2026-12-29: remove the duplicates, add unique constraints, add a concurrency test, check the ranking after the fix, and add a load test.

The repost part is new. The T6 row in the Bugs Report names only likes, saves and follows.

### Reproduce

Done on 2026-12-31 on a temporary schema with all migrations and a clean seed (`user1` to `user50`). The schema was dropped after the check. The dev data in `public` was only read.

1. Start the backend with `bash .claude/hooks/run-safe.sh start` and log in as `user1`.
2. Send 6 requests at the same time to one toggle, for example `POST /api/posts/<id>/like`.
3. Count the rows of `user1` for that post or user.

**Expected:** never more than one row, and no error for the client.

**Actual (one run; the numbers change from run to run):**

| 6 parallel requests | Answers | Rows after | Notifications |
|---|---|---|---|
| Like | 4 × 200, 2 × 404 | 2 | 3 |
| Save | 6 × 200 | 6 | none by design |
| Plain repost | 6 × 200 | 6 | 6 |
| Follow | 6 × 200 | 6 | 6 |
| Unlike (one like stored before) | 1 × 200, 5 × 404 | 0 | none by design |

- **Unfollow does not work after this.** One unfollow answered `{"following":false}`, but 5 rows stayed, so the user still follows.
- **A removed like stays.** One more click on the like answered `{"liked":false,"count":1}`, and one row stayed.
- **The clean seed already has duplicates:** 53 like pairs (54 extra rows of 2,000), 45 follow pairs (48 of 488), 3 saved pairs (3 of 500), no double plain repost. The `public` schema has the same extra rows.
- **The places with a unique key have no duplicates.** Block, comment like and community join each stored one row, and the other 5 requests got 409.

**The feed order changes.** I read the first 50 posts of three feeds for 8 seed users at one fixed `asOf`, before and after deleting the duplicate likes and follows. Two reads of the same data were equal (24 of 24 lists), so the change comes from the duplicates.

| Feed | Users whose top 10 changed |
|---|---|
| Explore | 8 of 8 (2 of the 10 posts are different) |
| `algo=engagement` | 1 of 8 |
| `algo=social` | 1 of 8 |

Seed posts have few likes and almost the same age, so one extra like moves a post more than it would in a busy app.

### Root cause

- **Check, then write.** The `findFirst` and the `create` are two separate steps. Two requests can both find nothing, and both create a row.
- **No unique key.** `Like`, `SavedPosts` and `Follow` in `schema.prisma` have no `@@unique`. A plain repost is a `Post` row, and nothing stops a second live one. `Block`, `CommentLike` and `CommunityMember` have the key.
- **The seed relies on a key that does not exist.** `seed.ts` calls `createMany` with `skipDuplicates: true`, which only skips rows that break a unique key.
- **The 404.** Two requests find the same row and both delete it by `id`. The second one finds nothing (Prisma `P2025`), and `all-exceptions.filter.ts` turns that into 404.
- **Why the order changes.** `postFeaturesAsOf` (`packages/ranking/src/features.ts`) and Explore count like and repost rows. Followees and engagers are collected in a set, so a double follow counts once there.

A double click on one button should not cause this, because every button is disabled while its request runs (read in the code, not tried in a browser). Two tabs, two devices or direct API calls can.

### Scope

**In scope:**
- At most one row for each (user, post) like, each (user, post) save, each (follower, followee) follow, and each (user, post) live plain repost, enforced by the database.
- A migration that first deletes the existing duplicates (it keeps the lowest `id`), then adds the rules. It also makes the database refuse a self-follow, as super-plan §9 planned.
- The four toggles answer 200 when requests collide, and send a notification only when a row was really created.
- A concurrency test, a check of the ranking after the fix, and a load test with many requests at the same time.
- The docs that describe T6 as open.

**Out of scope:**
- N3 (double conversations), N10 (double reports), N9 (repeated follow notifications) and the schema part of R4. See Open question 1.
- The 409 on parallel block, comment like and community join. It stores no wrong data.
- A new API that sets a state ("like", "unlike") in place of the toggle.
- New indexes for speed (also in the super-plan §9 list), unless the load test shows a need.
- The thesis chapters. The sentences to change are listed in Impact.

### Done when

| # | Check | Expected result |
|---|---|---|
| DW1 | The reproduce steps above, for like, save, plain repost and follow | 0 or 1 row, every answer is 200, and no more notifications than rows created. With one row stored, one more click leaves 0 rows |
| DW2 | A concurrency test in the integration tests, many rounds for each of the four toggles, and parallel unlike and unfollow | Fails before the fix, passes after |
| DW3 | `bash .claude/hooks/verify.sh` | All checks PASS |
| DW4 | The migration on a clean seed made before the fix | It deletes exactly 54 likes, 3 saves and 48 follows, the row with the lowest `id` stays, and 0 duplicate pairs are left |
| DW5 | A new seed after the migration | No error, 1,946 likes, 497 saves, 440 follows, 0 duplicate pairs |
| DW6 | Insert a second like, save, follow or live plain repost, and a self-follow, by SQL | The database refuses each one. Two quotes of the same post, and a new repost after an undo, are still allowed |
| DW7 | Ranking: `npm run test:parity` on `eval_load` after the migration | All pass, and the migration deletes 0 rows there |
| DW8 | Ranking: the feed order on the seed after the migration | Equal to the order after deleting the duplicates by hand, for Explore, `engagement` and `social` |
| DW9 | The load test (numbers in Open question 2) | 0 failed requests and 0 duplicate rows. The latency is reported and is not a pass rule |
| DW10 | The docs named in Impact, and T6 in the Bugs Report | Updated, T6 moved to "Resolved" |

### Open questions

1. **Do N3, N10, N9 and R4 go into the same migration?** The super-plan once grouped N3, N10 and R4 with T6. I suggest no. The supervisor asks for the bugs that touch the ranking, and these four do not. T6 then stays small and easy to check.
2. **The load test numbers.** I suggest k6 with 50 virtual users for 1 minute, on a copy of `syn-W2M-M` in its own schema: mostly page 1 of `algo=social`, with some likes and follows on a few shared posts and users. E7 used one virtual user (median 35.8 ms for `social`), and its frozen load profile in super-plan §7 stays as it is. This would be a new row there, so I need your OK.
3. **Is the repost part OK in this task?** The supervisor names likes and follows. I suggest yes: a repost counts 3 in the engagement score and a like counts 1, so a double repost moves a post the most.

## 2. Impact

**Who sees it.** Users see wrong like and follower counts, a follow that does not end, and the same person twice in a follower list (seen in the demo sweep on `/user2/followers`).

**Thesis results: no change.** The offline numbers come from dataset files, not from the live app. The app copy of `syn-W2M-M` in `eval_load` has 0 duplicate likes, follows and reposts, so the parity test (P6) and the E7 benchmark also read clean data. No frozen value changes. Open question 2 would add one.

**If we do nothing.** The supervisor's section 7 stays open, and the live feed order depends on duplicate rows.

**Code it touches:**
- `schema.prisma` and one new migration, which also runs on `it_test`, `eval_load` and `eval_demo`.
- `interactions.service.ts`, `users.service.ts` and their unit tests.
- Two integration tests that store a double follow on purpose: `feed-algo.it-spec.ts` ("a follow stored twice counts once") and `feed-seen.it-spec.ts` (suggested communities). The new key will refuse that row, so they must change. `features.spec.ts` in `packages/ranking` keeps testing the double follow.

**Main risk.** Docker runs `prisma migrate deploy` when the backend starts. If the migration fails on a database with duplicates, the backend does not start. This is why DW4 runs on a seed that has them.

**Docs to update in this task:** `docs/System_Architecture.md`, Guidance Manual 08 and 13 (en, vi), `.docs/Bugs Report.md`, `.docs/super-plan.md` (§9 and the change log).

**Thesis sentences to change later, with Draft 3:** `system-analysis-and-design.tex` (no unique key on three tables), `test-cases-and-demonstration.tex` (Section "Defects found and still open", with the counts 40 fixed and 8 open, and the caption of the test levels table) and `conclusion.tex` (future work: unique keys, and the missing load test).

**Same code, other bugs.** N9 is in `toggleFollow`. N3 and N10 have the same cause in other tables: in the same run, 6 parallel requests made 6 conversations and 6 reports.

## 3. Design

Everything marked "tried" below ran on 2026-12-31 on temporary schemas, which were dropped after the check. No repo file was changed.

### Approach

**1. The database refuses the second row.** One new migration deletes the duplicates and then adds the rules. `Like`, `SavedPosts` and `Follow` get a unique key on their pair. A plain repost is a `Post` row, so it gets a partial unique index: one row per (`userId`, `rePostId`) among live reposts with no text. Quotes and undone reposts are outside the index. `Follow` also gets a CHECK against a self-follow.

**2. The toggles stop failing when requests collide.** Each toggle keeps its first read, and so its answer. Only the write changes:

- **Add:** `createMany` with `skipDuplicates: true`, which is `INSERT ... ON CONFLICT DO NOTHING`. It returns how many rows it made. A count of 0 means another request was first: the answer is still `liked: true`, and no notification is sent.
- **Remove:** `deleteMany` on the pair, not `delete` by `id`. A row that is already gone is not an error. The undo of a repost stays as it is, because it only sets `deletedAt`.

Tried with 12 parallel calls in 60 rounds for each of the four toggles (2,880 calls): 0 errors, and never more than one row.

**3. A load test, `npm run test:load`.** A runner loads `syn-W2M-M` into its own schema, starts the backend with `run-safe.sh`, runs k6 and counts duplicate rows with SQL. It follows `scripts/e7/run-e7.mjs`, but E7 itself is not touched.

| Load profile (new row in super-plan §7) | Value |
|---|---|
| Virtual users | 50: 10 accounts with 5 each, like one person with several tabs |
| Time | 60 s with the page cache on, then 60 s with it off |
| Mix of 10 steps | 8 × page 1 of `algo=social`, 1 × like, 1 × follow |
| Writes | each like and follow is sent twice at the same moment, on one post and one user per account |
| Pass rule | 0 failed requests and 0 duplicate rows. Latency is only reported |

The run with the cache on is the app as people use it. With the cache off every read ranks the pool, so it is the worst case.

I tried this profile for 20 s per mode on today's code, and it does find the bug:

| Today's code | Requests/s | Feed median / p95 | Failed likes and follows | Extra rows (likes, follows) |
|---|---|---|---|---|
| Cache on | 304 | 60 / 675 ms | 1,098 of 2,110 (404) | 14 and 16 |
| Cache off | 86 | 714 / 1,120 ms | 259 of 566 (404) | 11 and 13 |

No feed request failed. The row counts are the state at the end of each run, on the same schema.

**Rejected options:**

| Option | Why not |
|---|---|
| Unique keys only, and catch the error `P2002` | The error has to be caught in four places, and it breaks a transaction. `skipDuplicates` needs no error handling |
| A lock in Redis or a serializable transaction | More work per click, and the database would still accept a double row from another path |
| Delete first, and create only when nothing was deleted | Of two parallel unlikes, one would delete and the other would like again |
| A separate `Repost` table | Changes every feed query and the ranking input |
| A row count kept on `Post` | A new feature, and a second place that can be wrong |

### Workflow and sequence diagrams

Two likes from the same user at the same moment, after the fix:

```mermaid
sequenceDiagram
    participant A as Request A
    participant B as Request B
    participant S as InteractionsService
    participant D as Postgres
    A->>S: POST /api/posts/7/like
    B->>S: POST /api/posts/7/like
    S->>D: A: findFirst(user, 7)
    D-->>S: nothing
    S->>D: B: findFirst(user, 7)
    D-->>S: nothing
    S->>D: A: INSERT ... ON CONFLICT DO NOTHING
    D-->>S: 1 row
    S->>S: A: send the LIKE notification
    S->>D: B: INSERT ... ON CONFLICT DO NOTHING
    D-->>S: 0 rows (the key refused it)
    S-->>A: 200 liked: true, count: 1
    S-->>B: 200 liked: true, count: 1
```

The migration, in one transaction:

```mermaid
sequenceDiagram
    participant M as prisma migrate deploy
    participant D as Postgres
    M->>D: BEGIN, lock the four tables against writes
    M->>D: delete double likes, saves and follows (keep the lowest id)
    M->>D: delete self-follows, soft-delete double plain reposts
    M->>D: create the 4 unique indexes and the CHECK
    M->>D: COMMIT
    Note over M,D: any error rolls everything back
```

### Failure modes

| # | What can go wrong | How we notice | How we resolve it |
|---|---|---|---|
| F1 | The migration meets duplicates and fails, so the Docker backend does not start | DW4 on a seed with duplicates | It deletes them first, in the same transaction. Tried through `prisma migrate deploy`: 54, 3 and 48 rows deleted, and a second deploy does nothing |
| F2 | An old backend writes a new duplicate between the delete and the index | The index creation fails | `LOCK TABLE` at the start of the transaction. Reads still work |
| F3 | A double repost has its own likes or notifications, so a hard delete breaks a foreign key | The migration fails | The migration soft-deletes it, the same as an undo. No database here has such a row |
| F4 | Two requests collide: one adds while the other removes | Integration test with many rounds | The end state is 0 or 1 row, and both answers are 200. Which one wins is not fixed, as with any toggle |
| F5 | The notification is sent twice | Unit test: a count of 0 sends nothing | It is sent only when `createMany` returns 1 |
| F6 | `POST /api/posts` with `rePostId` and no text also makes a plain repost. The frontend never sends this | Integration test | The key refuses a second one, and the existing filter answers 409 "Already exists" |
| F7 | Prisma cannot describe a partial index or a CHECK in `schema.prisma`, so a later `migrate dev` could drop them | `prisma migrate diff` | Tried: the diff is empty with Prisma 6.2.1. A comment in the schema names both rules |
| F8 | A dataset breaks the new keys, and the loader stops | The loader fails | Checked all 38 synthetic datasets: no double like, repost or follow, and no self-follow |
| F9 | Of two follow rows, the deleted one had `notify = true` | Query on every schema | Accepted: `public`, `eval_load` and `eval_demo` have no such pair |
| F10 | The Windows demo loads `datasets/breadit-demo.sql`, which has the old schema, and never runs migrations | The app works, but without the protection | `docs/slides/demo-workflow.md` gets one step: run the migrations after loading. The dump stays as it is |
| F11 | The load test hits the rate limit or the wrong data | 429 answers, or port 4000 in use | The runner sets `THROTTLE_LIMIT`, uses its own schema and Redis database, and never reuses a running backend. 10 logins are exactly the login limit, so it empties its Redis database before each run |

### Code files

| File | New or changed | Purpose |
|---|---|---|
| `apps/backend/prisma/migrations/<time>_unique_interactions/migration.sql` | New | The transaction above |
| `apps/backend/prisma/schema.prisma` | Changed | `@@unique([userId, postId])` on `Like` and `SavedPosts`, `@@unique([followerId, followingId])` on `Follow`, and comments that name the repost index and the CHECK |
| `apps/backend/src/interactions/interactions.service.ts` | Changed | `toggleLike`, `toggleSave`, `toggleRepost`: the new writes. Signatures and answers stay the same |
| `apps/backend/src/users/users.service.ts` | Changed | `toggleFollow`: the same. The cache lines stay as they are |
| `apps/backend/src/interactions/interactions.service.spec.ts` | New | Unit tests: add, remove, lost race (count 0), one notification |
| `apps/backend/src/users/users.service.spec.ts` | Changed | The mocks and checks of `toggleFollow` use `createMany` and `deleteMany`, plus the lost race |
| `apps/backend/test/it/toggle-race.it-spec.ts` | New | The concurrency test (DW2), the rules of the database (DW6), and F6 |
| `apps/backend/test/it/feed-algo.it-spec.ts` | Changed | The test "a follow stored twice counts once" cannot store that row any more. `v2` and that test go. `features.spec.ts` in `packages/ranking` still tests it |
| `apps/backend/test/it/feed-seen.it-spec.ts` | Changed | Drops the second follow row and its comment |
| `scripts/load/run-load.mjs` | New | The runner: checks, load the data, targets by SQL, backend, k6 for both modes, count duplicates, write the results. Always stops the backend it started. Exit 1 when the pass rule fails |
| `scripts/load/mix.k6.js` | New | The k6 profile. It logs in the 10 accounts in `setup()` |
| `package.json` | Changed | The script `test:load` |

Docs: `docs/System_Architecture.md`, Guidance Manual 08 and 13 (en, vi), `docs/slides/demo-workflow.md` (F10), `CLAUDE.md` (the new command), `.docs/Bugs Report.md` (T6 to "Resolved", with the counts), `.docs/super-plan.md` (§7 row, §9, change log).

### Data, schema and cache changes

- **Migration:** one, described above. It runs by itself on `it_test` (test setup), `eval_load` and `eval_demo` (loader), and in Docker.
- **Rows deleted:** 54 likes, 3 saves and 48 follows on a seeded database; 0 in `eval_load` and `eval_demo`.
- **Indexes:** the unique keys also speed up "did this user like this post". No other index is added.
- **Cache:** no new key and no new version. Likes, saves and reposts do not bump `v:user` today, and that stays.
- **New schema and Redis database for the load test:** `eval_loadtest` and database 4. Neither is used by anything else.
- **Load test results:** `load-test/` in this task folder (`runs.csv`, `environment.json`), before and after the fix. They are Class R numbers. `.docs/results/` is not used, because every folder there is part of the merged manifest of `thesis:repro`.

### Open questions of the design

1. **Your dev database.** Run the migration on `public` at the end of the task? It deletes the 105 duplicate rows there (54 likes, 3 saves, 48 follows: the same numbers as in a clean seed). I suggest yes, because without it the race stays open on your machine. Docker would do the same at its next start.
2. **Two load runs in place of one.** You approved 50 users for 1 minute. I suggest 1 minute with the cache on and 1 minute with it off, because the two answer different questions.
