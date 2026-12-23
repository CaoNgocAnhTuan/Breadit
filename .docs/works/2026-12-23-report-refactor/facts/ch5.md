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
| 7 | WebSocket packages 11, core 10, `--legacy-peer-deps` | stack | `package-lock.json`: @nestjs/websockets and platform-socket.io 11.1.19, core 10.4.22; `CLAUDE.md` "Commands" |
| 8 | Four Docker services; migrations run first | stack | `docker-compose.yml`; `apps/backend/Dockerfile` `CMD` (`prisma migrate deploy && node dist/main.js`) |
| 9 | 19 migrations | stack | `ls -d apps/backend/prisma/migrations/*/` = 19 (the last is `20261125041656_user_password_version`) |
| 10 | Five packages and what each uses | `tab:impl-workspaces` | root `package.json` `workspaces`; the `dependencies` of each package; `@breadit/shared` is imported by 9 files of `apps/frontend/src/components` (it is not listed in the frontend `package.json`) and by no backend file |
| 11 | No package imports `eval` | monorepo | grep for imports of `@breadit/eval` in `apps`, `packages`, `scripts`: none. Backend unit tests read two JSON files of `eval/config` |
| 12 | A test on the imports of the ranking package | monorepo, ranking | `packages/ranking/src/determinism.spec.ts:33-35, 83-90` |
| 13 | The Prisma client in one file of `eval` | monorepo | `eval/src/imports.test.ts:47-63`; `eval/src/loader/db.ts:2` |
| 14 | 18 modules (15 and 3), one root module | backend | 19 files with `@Module(` in `apps/backend/src`, one is `app.module.ts`; infrastructure: `prisma`, `redis`, `cache` |
| 15 | 13 controllers, 72 routes under `/api` | backend | 13 `@Controller('api...')`; 72 `@Get/@Post/@Patch/@Delete` in the `*.controller.ts` files |
| 16 | `setupApp`: cookies, uploads, origin, validation, error shape; the integration tests call it | backend | `apps/backend/src/app.setup.ts:17-47`; `test/it/helpers/app.ts` |
| 17 | Rate limit 1,000 per minute, per route and IP, in Redis | backend | `throttle/throttle.config.ts:5-6`; `app.module.ts:28-33` |
| 18 | A wrong setting stops the backend | backend | `auth/auth.config.ts:14-22` (32 characters in production); `feed/feed.config.ts:21-43`; `throttle.config.ts` |
| 19 | bcrypt, signed token, cookie not readable by scripts, 30 days | backend | `auth/auth.service.ts:34-37, 60-62, 224` |
| 20 | Logout list until the token expires | backend | `auth/auth.service.ts:257-262`; `auth/session.ts:65-70` |
| 21 | Password version in the user row and the token | backend | `auth/session.ts:72-83`; `auth/auth.service.ts:234, 353-361` |
| 22 | `readSession` is used by both guards and the socket | backend, realtime | `auth/jwt.guard.ts:28`; `auth/optional-jwt.guard.ts:27`; `notifications.gateway.ts:80` |
| 23 | `BannedUserGuard` reads the database | backend | `auth/banned-user.guard.ts:12-16` |
| 24 | `EmailVerifiedGuard` on posting, reacting (like, save, repost) and messaging | backend | `auth/email-verified.guard.ts`; the `@UseGuards` lines of the posts, interactions, comments, messages, uploads and communities controllers. Not on follow, block, join, profile edit |
| 25 | `RolesGuard` on the admin routes | backend | `admin/admin.controller.ts:24` |
| 26 | `v:user` in the key, raised by writes (post, follow, block, join, read a notification) | backend | `posts.service.ts:205, 216, 530`; `users.service.ts:318-372`; `communities.service.ts:161`; `notifications.service.ts:94, 103` |
| 27 | Lists with a known key are deleted | backend | `users.service.ts:316, 327`; `communities.service.ts:160`; `block.service.ts:82` |
| 28 | Lock on rebuild, others wait | backend | `cache/cache.service.ts:117-157` |
| 29 | Cache off in the parity test and in E7 | backend | `test/parity/env.ts:23`; `scripts/e7/run-e7.mjs:219` with `.claude/hooks/run-safe.sh:75` |
| 30 | Seven services use `getAllBlockedPeerIds` | backend | comments, feed, messages, notifications, posts, search, users (`*.service.ts`) |
| 31 | `engagementSelect`, `canSeePost` | backend | `posts/engagement.ts`; used in posts, search, users, hashtags; `posts/visibility.ts:10` |
| 32 | One gateway, same process | realtime | `notifications/notifications.gateway.ts:37-43`; `app.setup.ts:44` |
| 33 | Session checked before the connection; room = username; `newUser` value ignored | realtime | `notifications.gateway.ts:61-104`; `apps/frontend/src/socket.ts`; `components/Socket.tsx:30` |
| 34 | Conversation room only for members; typing only into a joined room; username of the session | realtime | `notifications.gateway.ts:106-155` |
| 35 | Row first, push second; no notification to oneself | realtime | `notifications.service.ts:23-40`; `messages.service.ts` `$transaction` and then `newMessage` (line 318) |
| 36 | Redis adapter; one backend process in Docker; no test with two | realtime | `notifications.gateway.ts:55-59`; `docker-compose.yml`; no such case in the unit or integration tests |
| 37 | `GET /api/posts`, order of steps in `findAll` | feed | `posts/posts.controller.ts:52-71`; `posts.service.ts:187-226`; `apps/frontend/src/components/InfiniteFeed.tsx:25` |
| 38 | `chrono` BL0, `engagement` BL2, `social` H; three links | feed | `feed/feed.constants.ts:7-11`; `app/(board)/page.tsx:16-20, 61-75` |
| 39 | Unknown `algo` or another feed gives an error | feed | `feed/feed.options.ts:36-53` (400; a guest gets 401) |
| 40 | `FEED_DEFAULT_ALGO`; For You without it | feed | `feed/feed.config.ts:21-29`; `posts.service.ts:275-285`; IT `feed-algo.it-spec.ts:59` |
| 41 | BL0 stands for the live For You but is not the same feed: followees first, then the rest of the pool | feed | `packages/ranking/src/scorers.ts:123-125`; the live query: `posts.service.ts:275-285` (`communityId: null`, user and followees only) |
| 42 | `FeedService.rank` and `lst:impl-rank-call` | feed | `feed/feed.service.ts:53-158`. Shortened: no types, no queries, no early return for an empty pool |
| 43 | First query: root posts, no limit, deleted and pending rows included; the window in both places | feed | `feed.service.ts:57-64`; `packages/ranking/src/pool.ts:24-36` |
| 44 | Window, cap, m, α, β in one file, compared by unit tests | feed | `feed/feed.constants.ts:14-23`; `feed/feed.constants.spec.ts:17-38` |
| 45 | α/β = `\tuneWTwoMHChosen` | feed | `results-macros.tex:247`; `eval/config/runs/p7-main.json` `datasetParams["syn-W2M-M"].H` |
| 46 | 10 posts per page; cursor with t, score, id; 24 hours; 10 seconds in the cache | feed | `posts.service.ts:23, 156-185, 213`; `feed/feed.cursor.ts` |
| 47 | A removed like has no row | feed | `interactions.service.ts:34`; `posts/engagement.ts` comment |
| 48 | `asOf` refused in production | feed | `feed/feed.config.ts:39-41` |
| 49 | Explore: 400 newest, 7 days, no community posts, at most 3 per author, BL2 score | feed | `posts.service.ts:240-246, 328-357`; `packages/ranking/src/scorers.ts:128-136` |
| 50 | Forbidden calls found by a test | ranking | `packages/ranking/src/determinism.spec.ts:7-17` |
| 51 | The as-of rule; the evaluation passes t_u and the event id, the live feed only t | ranking | `packages/ranking/src/asof.ts:7-10`; `eval/src/harness/run.ts:180` passes the id; `feed.service.ts:54` passes none |
| 52 | Whole-number scores (times 100, rounded down), ties by larger id | ranking | `scorers.ts:17-20`; `rank.ts:8-17`. BL0 and BL1 score by time and are not multiplied, so "most methods" |
| 53 | Errors for an unknown method, a missing parameter, NaN | ranking | `scorers.ts:23-27, 176`; `rank.ts:11` |
| 54 | 13 methods; H and four ablations are one function | ranking | `types.ts:58-71`; `scorers.ts:108-118, 165-174` |
| 55 | Four functions are shared (`userFeaturesAsOf`, `buildPool`, `scorer`, `rankPool`); runs read post features from an index and not from `postFeaturesAsOf`; same scores, same bytes on two small datasets | ranking, eval | `eval/src/harness/run.ts:1, 174, 194-215`; `eval/src/harness/post-features.ts:12-25`; all 13 files of `eval/config/runs` have `"mode": "fast"`; `post-features.test.ts:45, 67`; `run.test.ts:324` (the golden dataset and `syn-W2M-S`) |
| 55b | The expected orders of the parity test come from the index | eval | `eval/src/parity/write.ts:140` (`prepare(..., "fast")`); `eval/src/parity/expected.ts:49` |
| 56 | "Tens of thousands of users" | ranking | `.docs/results/p7-main/manifest.json`: 586,026 rows of `per_user.csv` for 9 methods, about 65,000 users |
| 57 | Parity: 100 pairs, 25 per history group, 3 values of `algo`; whole order by hash; first 20 posts from two pages | ranking | `eval/src/parity/write.ts:39-40`; `apps/backend/test/parity/parity.parity-spec.ts:104-150` |
| 58 | Parity covers the settings | ranking | `parity.parity-spec.ts:92-102` |
| 59 | Synthetic data has no blocked, deleted or pending rows; integration tests cover the rules | ranking | `eval/src/harness/run.ts:25-26`; `eval/src/loader/map.ts:116-144`; IT `feed-algo.it-spec.ts:83-146` |
| 60 | `eval` runs with no build step; the loader refuses a schema without `eval_` | eval | `eval/tsconfig.json` (`noEmit`); `eval/src/loader/target.ts:9-17` |
| 61 | Six tables, sorted, integers, SHA-256 in a manifest | eval | `eval/src/canonical/schema.ts`; `eval/data/syn-W2M-M/manifest.json` |
| 62 | Digg archives checked by SHA-256 | eval | `eval/config/digg2009.json`; `eval/src/adapters/digg.ts:241-245` |
| 63 | `check`: format and calibration | eval | `eval/src/checks/run.ts` |
| 64 | One master seed, one stream for each stage, the same streams for every world | eval | `eval/src/rng.ts:4-15, 47-54`; `eval/src/generator/generate.ts:55-72` |
| 65 | 13 run files; unknown key or missing parameter stops; approval for the test split; no option for the split | eval | `ls eval/config/runs` = 13; `eval/src/harness/config.ts:63-112`; `eval/README.md` 1.2 |
| 66 | Ten test files written from the tuning | eval | `eval/src/harness/freeze.ts:14-16, 60-80` |
| 67 | Hand-worked ranks, future events changed, run twice | eval | `eval/src/harness/run.test.ts:123, 165, 285, 300`; `commands.test.ts:104` |
| 68 | The report checks each file against its manifest | eval | `eval/src/report/read.ts:44-54` |
| 69 | Steps, needs and stop rules of `npm run thesis:repro` | repro | `scripts/repro/thesis-repro.mjs:89-145, 165-190, 228-273` |
| 70 | About three hours | repro | `scripts/repro/thesis-repro.mjs:3` (Class R, not a result) |
| 71 | E7 is kept as an input and not compared; `npm run bench:e7` | repro | `thesis-repro.mjs:240`; `eval/src/repro/merged.ts:17`; `eval/src/report/report.ts:24-39`; root `package.json` |
| 72 | Unit and integration tests, own schema and Redis database, real Socket.IO clients | tests | `apps/backend/jest.config.js`; `test/it/env.ts`; `socket.it-spec.ts` |
| 73 | The frontend has no tests | tests | no `*.test.*` or `*.spec.*` file in `apps/frontend`; scripts `lint` and `typecheck` |

Not verified here: that the parity test and `thesis:repro` pass today. Neither was run for this chapter, so the text says what they check, not that they pass. Chapter 8 (parity) and Chapter 6 give the outcome.
