# Facts of Chapter 5 (Implementation)

Every number, name, route and setting in `chapters/implementation.tex`, with its source in the code as it was on 2026-12-23. The chapter has no result number and no cited claim. "IT" is the folder of the integration tests, `apps/backend/test/it/`.

| # | Fact in the text | Section | Source |
|---|---|---|---|
| 1 | Node.js 22; npm refuses another major version | stack | `.nvmrc` (v22.23.4); `package.json` `engines` `>=22 <23`; `.npmrc` `engine-strict=true` |
| 2 | TypeScript 5, Next.js 15, React 19, TanStack Query 5, Tailwind CSS 3 | `tab:impl-stack` | installed versions in `package-lock.json`: typescript 5.7.2, next 15.5.29, react 19.0.0, @tanstack/react-query 5.64.2, tailwindcss 3.4.16 |
| 3 | NestJS 10, Fastify 4, Prisma 6, Socket.IO 4, jose 5, bcryptjs 3, Jest 29 | `tab:impl-stack` | `package-lock.json`: @nestjs/core 10.4.22, fastify 4.29.1 (4.28.1 under platform-fastify), prisma 6.2.1, socket.io 4.8.3, socket.io-client 4.8.4, jose 5.10.0, bcryptjs 3.0.3, jest 29.7.0 |
| 4 | PostgreSQL 16, Redis 7, images pinned by digest | stack | `docker-compose.yml` (`postgres:16-alpine@sha256`, `redis:7-alpine@sha256`), both Dockerfiles (`node:22-alpine@sha256`) |
| 5 | What Redis is used for | `tab:impl-stack` | `cache/cache.service.ts`; `auth/auth.service.ts:47`; `app.module.ts:28-33`; `notifications/notifications.gateway.ts:55-59` |
| 6 | Node.js test runner; k6 for the cost benchmark | `tab:impl-stack` | `eval/package.json` (`node --test`); `scripts/e7/run-e7.mjs:120-125` |
| 7 | Cut from the text after the review: WebSocket packages 11, core 10, `--legacy-peer-deps` | none | `package-lock.json`: @nestjs/websockets 11.1.19, core 10.4.22 |
| 8 | Four Docker services; migrations run first | stack | `docker-compose.yml`; `apps/backend/Dockerfile` `CMD` (`prisma migrate deploy && node dist/main.js`) |
| 9 | 19 migrations | stack | `ls -d apps/backend/prisma/migrations/*/` = 19 (the last is `20261125041656_user_password_version`) |
| 10 | Five packages and what each uses | `tab:impl-workspaces` | root `package.json` `workspaces`; the `dependencies` of each package; `@breadit/shared` is imported by 9 files of `apps/frontend/src/components` (it is not listed in the frontend `package.json`) and by no backend file |
| 11 | No package imports `eval`; only tests of the backend read its configuration files | monorepo | grep for imports of `@breadit/eval` in `apps`, `packages`, `scripts`: none. `feed/feed.constants.spec.ts:9, 34` reads two JSON files of `eval/config`; the parity test reads the parity sample. No test checks the rule |
| 12 | A test on the imports of the ranking package | monorepo, ranking | `packages/ranking/src/determinism.spec.ts:33-35, 83-90` |
| 13 | Cut from the text after the review: the Prisma client in one file of `eval` | none | `eval/src/imports.test.ts:47-63`; `eval/src/loader/db.ts:2` |
| 14 | 18 modules (15 and 3), one root module | backend | 19 files with `@Module(` in `apps/backend/src`, one is `app.module.ts`; infrastructure: `prisma`, `redis`, `cache` |
| 15 | 13 controllers, 72 routes under `/api` | backend | 13 `@Controller('api...')`; 72 `@Get/@Post/@Patch/@Delete` in the `*.controller.ts` files |
| 16 | `setupApp`: cookies, uploads, origin, validation, error shape; the integration tests call it | backend | `apps/backend/src/app.setup.ts:17-47`; `test/it/helpers/app.ts` |
| 17 | The global rate limit counts in Redis (the value is NFR3 of Chapter 4) | backend | `throttle/throttle.config.ts:5-6`; `app.module.ts:28-33` |
| 18 | A wrong setting stops the backend | backend | `auth/auth.config.ts:14-22` (32 characters in production); `feed/feed.config.ts:21-43`; `throttle.config.ts` |
| 19 | bcrypt, signed token, cookie not readable by scripts, 30 days | backend | `auth/auth.service.ts:34-37, 60-62, 224` |
| 20 | The blacklist of ended tokens (the reason is in Chapter 4) | backend | `auth/auth.service.ts:257-262`; `auth/session.ts:65-70` |
| 21 | The password version (the reason is in Chapter 4) | backend | `auth/session.ts:72-83`; `auth/auth.service.ts:234, 353-361` |
| 22 | `readSession` is used by both guards and the socket | backend, realtime | `auth/jwt.guard.ts:28`; `auth/optional-jwt.guard.ts:27`; `notifications.gateway.ts:80` |
| 23 | `BannedUserGuard` reads the database | backend | `auth/banned-user.guard.ts:12-16` |
| 24 | `EmailVerifiedGuard` asks for a confirmed email on the actions of FR2 | backend | `auth/email-verified.guard.ts`; the `@UseGuards` lines of the posts, interactions, comments, messages, uploads and communities controllers. Not on follow, block, join, profile edit |
| 25 | `RolesGuard` on the admin routes | backend | `admin/admin.controller.ts:24` |
| 26 | `v:user` in the key, raised by writes (the list of writes is in Chapter 4) | backend | `posts.service.ts:205, 216, 530`; `users.service.ts:318-372`; `communities.service.ts:161`; `notifications.service.ts:94, 103` |
| 27 | Lists with a known key are deleted | backend | `users.service.ts:316, 327`; `communities.service.ts:160`; `block.service.ts:82` |
| 28 | Cut from the text after the review: the lock on a rebuild. It exists only in `getOrSetJson`, which three reads use: the followee list, the community list and the trending hashtags. Feed pages, notifications, search and the block list have no lock | none | `cache/cache.service.ts:117-157`; `posts.service.ts:110, 125`; `hashtags.service.ts:35`; without a lock: `posts.service.ts:217-223`, `notifications.service.ts:51, 85` |
| 29 | Cache off in the parity test and in E7 | backend | `test/parity/env.ts:23`; `scripts/e7/run-e7.mjs:219` with `.claude/hooks/run-safe.sh:75` |
| 30 | Seven services use `getAllBlockedPeerIds`; the hashtag page and the saved posts do not filter blocked users | backend | comments, feed, messages, notifications, posts, search, users (`*.service.ts`); without the filter: `hashtags.service.ts:58-84` (`getPostsByTag`), `users.service.ts:404-420` (`getSavedPosts`) |
| 31 | `engagementSelect`, `canSeePost` | backend | `posts/engagement.ts`; used in posts, search, users, hashtags; `posts/visibility.ts:10` |
| 32 | One gateway, same process | realtime | `notifications/notifications.gateway.ts:37-43`; `app.setup.ts:44` |
| 33 | Session checked before the connection; the socket goes into the room of its user | realtime | `notifications.gateway.ts:61-104`; `apps/frontend/src/socket.ts` |
| 34 | Conversation room only for members; typing only into a joined room; username of the session | realtime | `notifications.gateway.ts:106-155` |
| 35 | `NotificationsService.emit` saves the row and then pushes it | realtime | `notifications.service.ts:23-40` |
| 36 | Redis adapter; one backend process in Docker; no test with two | realtime | `notifications.gateway.ts:55-59`; `docker-compose.yml`; no such case in the unit or integration tests |
| 37 | `GET /api/posts`, order of steps in `findAll` | feed | `posts/posts.controller.ts:52-71`; `posts.service.ts:187-226`; `apps/frontend/src/components/InfiniteFeed.tsx:25` |
| 38 | `chrono` BL0, `engagement` BL2, `social` H; three links | feed | `feed/feed.constants.ts:7-11`; `app/(board)/page.tsx:16-20, 61-75` |
| 39 | Unknown `algo` or another feed gives an error | feed | `feed/feed.options.ts:36-53` (400; a guest gets 401) |
| 40 | `FEED_DEFAULT_ALGO`; For You without it | feed | `feed/feed.config.ts:21-29`; `posts.service.ts:275-285`; IT `feed-algo.it-spec.ts:59` |
| 41 | BL0 stands for the live For You but is not the same feed: followees first, then the rest of the pool | feed | `packages/ranking/src/scorers.ts:123-125`; the live query: `posts.service.ts:275-285` (`communityId: null`, user and followees only) |
| 42 | `FeedService.rank` and `lst:impl-rank-call` | feed | `feed/feed.service.ts:53-158`. Shortened: no types, no queries, no early return for an empty pool |
| 43 | First query: root posts, no limit, deleted and pending rows included. Only in the queries: root posts only, deleted comments and reposts left out. In both places: the window, and "before t" for the positives | feed | `feed.service.ts:57-64` and `:77, 81, 85, 128, 132, 136`; `packages/ranking/src/pool.ts:5, 24-36`; `packages/ranking/src/types.ts:25-31` (no field for a deleted comment); `packages/ranking/src/features.ts:62, 92` |
| 44 | Window, cap, m, α, β in one file, compared by unit tests | feed | `feed/feed.constants.ts:14-23`; `feed/feed.constants.spec.ts:17-38` |
| 45 | α/β = `\tuneWTwoMHChosen` | feed | `results-macros.tex:247`; `eval/config/runs/p7-main.json` `datasetParams["syn-W2M-M"].H` |
| 46 | The cursor holds t, the score and the id (page size, 24 hours and 10 seconds are in Chapter 4) | feed | `posts.service.ts:156-185`; `feed/feed.cursor.ts` |
| 47 | Taking back a like, a follow or a membership deletes its row; blocks, deletions and approvals are read as they are now | feed | `interactions.service.ts:34`; `users.service.ts:314` (unfollow), `:355` (a block deletes the follows); `communities.service.ts:156` (leave), `:399` (an approval keeps `createdAt`); `feed.service.ts:62, 81, 85, 103`; `packages/ranking/src/pool.ts:27-32` |
| 48 | `asOf` refused in production | feed | `feed/feed.config.ts:39-41` |
| 49 | Explore: the score of BL2 from the package, its own choice of posts (FR22) | feed | `posts.service.ts:240-246, 328-357`; `packages/ranking/src/scorers.ts:128-136` |
| 50 | Forbidden calls found by a test | ranking | `packages/ranking/src/determinism.spec.ts:7-17` |
| 51 | The as-of rule; the evaluation passes t_u and the event id, the live feed only t | ranking | `packages/ranking/src/asof.ts:7-10`; `eval/src/harness/run.ts:180` passes the id; `feed.service.ts:54` passes none |
| 52 | Whole-number scores (times 100, rounded down), ties by larger id | ranking | `scorers.ts:17-20`; `rank.ts:8-17`. BL0 and BL1 score by time and are not multiplied, so "most methods" |
| 53 | Errors for an unknown method, a missing parameter, NaN | ranking | `scorers.ts:23-27, 176`; `rank.ts:11` |
| 54 | 13 methods; H and four ablations are one function | ranking | `types.ts:58-71`; `scorers.ts:108-118, 165-174` |
| 55 | Four functions are shared (`userFeaturesAsOf`, `buildPool`, `scorer`, `rankPool`). Runs read post features from an index and not from `postFeaturesAsOf`; the index also selects the posts of the window and the history; tests compare each with the plain rule; same bytes on two small datasets | ranking, eval | `eval/src/harness/run.ts:1, 166-176, 194-215`; `eval/src/harness/post-features.ts:12-25`; `eval/src/harness/index-data.ts` (`visiblePrefix`, `postCounts`, `followeeEngagement`, `windowCandidates`, `userEventCount`); all 13 files of `eval/config/runs` have `"mode": "fast"`; `index-data.test.ts:16, 44, 57`; `post-features.test.ts:45, 67`; `run.test.ts:324` (the golden dataset and `syn-W2M-S`) |
| 55b | The expected orders of the parity test come from the index | eval | `eval/src/parity/write.ts:140` (`prepare(..., "fast")`); `eval/src/parity/expected.ts:49` |
| 56 | "Tens of thousands of users" | ranking | `.docs/results/p7-main/manifest.json`: 586,026 rows of `per_user.csv` for 9 methods, about 65,000 users |
| 57 | Parity: 100 pairs, 25 per history group, 3 values of `algo`; whole order by hash; first 20 posts from two pages | ranking | `eval/src/parity/write.ts:39-40`; `apps/backend/test/parity/parity.parity-spec.ts:104-150` |
| 58 | Parity covers the settings | ranking | `parity.parity-spec.ts:92-102` |
| 59 | Limits of the parity test: a sample at random times, one synthetic dataset, three methods, no event id, no Digg 2009; the data has no blocked users, no deleted posts, comments or reposts, and nothing that waits for approval | ranking | `eval/src/parity/sample.ts:66-69`; `eval/src/parity/write.ts:136-140`; `eval/src/parity/expected.ts:9-13, 49`; `eval/src/cli/load.ts:36` (synthetic only); `eval/src/loader/map.ts:117, 130, 144`; other tests: IT `feed-algo.it-spec.ts:83-146`, `feed.service.spec.ts:189-209`, `pool.spec.ts:53-58` |
| 60 | `eval` runs with no build step; the loader refuses a schema without `eval_` | eval | `eval/tsconfig.json` (`noEmit`); `eval/src/loader/target.ts:9-17` |
| 61 | Six tables, sorted, integers, SHA-256 in a manifest | eval | `eval/src/canonical/schema.ts`; `eval/data/syn-W2M-M/manifest.json` |
| 62 | Digg archives checked by SHA-256 | eval | `eval/config/digg2009.json`; `eval/src/adapters/digg.ts:241-245` |
| 63 | `check`: format and calibration | eval | `eval/src/checks/run.ts` |
| 64 | One master seed, one stream for each stage, the same streams for every world | eval | `eval/src/rng.ts:4-15, 47-54`; `eval/src/generator/generate.ts:55-72` |
| 65 | 13 run files; unknown key or missing parameter stops; approval for the test split; no option for the split | eval | `ls eval/config/runs` = 13; `eval/src/harness/config.ts:63-112`; `eval/README.md` 1.2 |
| 66 | Ten test files written from the tuning | eval | `eval/src/harness/freeze.ts:14-16, 60-80` |
| 67 | Hand-worked ranks, future events changed, run twice | eval | `eval/src/harness/run.test.ts:123, 165, 285, 300`; `commands.test.ts:104` |
| 68 | The report checks each file against its manifest | eval | `eval/src/report/read.ts:44-54` |
| 69 | Steps, needs and stop rules of `npm run thesis:repro`, with `orient` (the groups added after the test) before the report | repro | `scripts/repro/thesis-repro.mjs:89-145, 165-190` (`orient` at 185-186), `228-273` |
| 69b | The parity test passes for all 100 pairs; run by hand or by `thesis:repro`, not by the commit hook | ranking | `tab:test-levels` in Chapter 8 (102 tests, all pass); `scripts/repro/thesis-repro.mjs:181-184`; `.husky/pre-commit` |
| 69c | The numbers of BL0, BL2 and H hold for the three `algo` feeds; no default is set; H uses the W2M weights | intro, tests | `feed/feed.constants.ts:7-11, 23`; `docker-compose.yml:55`; other worlds have other weights: `eval/config/runs/p7-e5-worlds.json` |
| 69d | The guards of the test split prevent a mistake, not a second run | eval | `eval/src/harness/config.ts:94` (any name that is not empty); `scripts/repro/thesis-repro.mjs:180` |
| 70 | About three hours | repro | `scripts/repro/thesis-repro.mjs:3` (Class R, not a result) |
| 71 | E7 is kept as an input and not compared; `npm run bench:e7` | repro | `thesis-repro.mjs:240`; `eval/src/repro/merged.ts:17`; `eval/src/report/report.ts:24-39`; root `package.json` |
| 72 | Unit and integration tests, own schema and Redis database, real Socket.IO clients | tests | `apps/backend/jest.config.js`; `test/it/env.ts`; `socket.it-spec.ts` |
| 73 | The frontend has no tests | tests | no `*.test.*` or `*.spec.*` file in `apps/frontend`; scripts `lint` and `typecheck` |

Not verified here: neither the parity test nor `thesis:repro` was run for this chapter. That the parity test passes is taken from Chapter 8 (`tab:test-levels`).
