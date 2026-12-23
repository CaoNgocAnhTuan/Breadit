# Facts of Chapter 4

Each row was read in the code on 2026-12-23. Paths: `B/` = `apps/backend/src/`, `F/` = `apps/frontend/src/`, `R/` = `packages/ranking/src/`, `P` = `apps/backend/prisma/schema.prisma`. The chapter has no result number and no citation: every reason in it is our own design reason.

## Requirements (`tab:design-fr`)

| What the chapter says | Source |
|---|---|
| FR1: unique username and email, password; 409 when taken | `P:17-18`; `B/auth/auth.service.ts:185-189`; `B/auth/dto/register.dto.ts` |
| The thesis adds FR21, NFR5 and NFR6; the Explore score and its limits (FR22) were in the pre-thesis | checked in the pre-thesis tag by the coordinator on 2026-12-23 |
| FR2: a code by email; before it, no post, comment, reaction, upload, message or new community | `B/auth/email-verified.guard.ts`; guard on `B/posts/posts.controller.ts` (create, update), `B/comments/comments.controller.ts` (create, update, like), `B/interactions/interactions.controller.ts` (like, save, repost), `B/messages/messages.controller.ts` (create, send), `B/uploads/uploads.controller.ts`, `B/communities/communities.controller.ts` (create). Follow, block, join, delete, report and profile edit do not have it |
| FR3: sign in, sign out, reset by email | `B/auth/auth.controller.ts` (`login`, `logout`, `forgot-password`, `reset-password`) |
| FR4: 255 characters; 10 files; image or video | `B/common/limits.ts:2`; `B/app.setup.ts:24`; `B/uploads/media-types.ts` (`mediaKind`); text or media: `B/posts/posts.service.ts:143-150` |
| FR5: edit, soft delete | `B/posts/posts.service.ts` (`update`, `remove`), `P:105` |
| FR6: hashtags and mentions read at save; mention only for a followee, and notifies. Exception: a quote reads neither | `B/posts/posts.service.ts:532-592`; quote: `B/interactions/interactions.service.ts:67-76`. "A rule of the app": `docs/Pre-thesis/functional_requirements.md:91` states the rule and gives no reason |
| FR7: report with a reason, to the admins | `B/posts/dto/report.dto.ts`; `B/posts/posts.service.ts` (`createReport`) |
| FR8: like, save, plain repost are toggles; a quote is a new post | `B/interactions/interactions.service.ts` (`toggleLike`, `toggleSave`, `toggleRepost`) |
| FR9: comment, reply, like, edit, delete own | `B/comments/comments.controller.ts`, `B/comments/comments.service.ts` |
| FR10: follow, block; a block deletes the follows both ways and hides each from the other in the feeds, search, comments, messages and notifications. Exceptions: see "The open gaps" below | `B/users/users.service.ts:305-374`; the filters are in the row "Blocked users left out" |
| FR11: profile, followers, followees, saved posts, suggestions | `B/users/users.controller.ts` (12 routes) |
| FR12: the creator is OWNER; join and leave; an owner cannot leave | `B/communities/communities.service.ts:36, 139-172` |
| FR13: membership needed; staff post approved at once | `B/posts/posts.service.ts:480-495, 512-514` |
| FR14: approve or remove, rules, bans (owner and mods); promote, transfer, delete (owner) | `B/communities/communities.service.ts:109-428` |
| FR15: 1,000 characters or media; unread counts; read marks | `B/messages/dto/create-message.dto.ts`; `B/messages/messages.service.ts` (`getUnreadCount`, `markRead`) |
| FR16: types sent: LIKE, REPLY, REPOST, FOLLOW, MENTION, COMMUNITY_POST, COMMUNITY_NEW_POST, REPORT | `emit(` calls in `B/interactions`, `B/comments`, `B/users`, `B/posts`, `B/communities`. `COMMUNITY_MOD_ADDED` is in the enum and is never sent |
| FR17: search in four kinds; five most used hashtags | `B/search/search.service.ts`; `B/hashtags/hashtags.service.ts:34-56` |
| FR18: find, ban, unban; a banned user cannot write; the browser signs itself out; the token is not ended, so reading through the API stays possible | `B/admin/admin.service.ts:12-73`; `B/auth/banned-user.guard.ts`; `F/components/Socket.tsx:41-49`; `login` has no check of `banned` (`B/auth/auth.service.ts:207-249`) |
| FR19: open reports; dismiss, or delete the post | `B/admin/admin.service.ts` (`getReports`, `dismissReport`, `deleteReportedPost`) |
| FR20: the feeds, 10 posts a page | `B/posts/posts.service.ts:24, 206-293`; `F/app/(board)/page.tsx`, `F/app/(board)/c/[slug]/page.tsx:74`. The profile tabs are another route with 3 posts a page (`B/users/users.service.ts:9`), so the profile is in FR11 and not here |
| FR21: `chrono` = BL0, `engagement` = BL2, `social` = H; one default setting | `B/feed/feed.constants.ts:7-11`; `B/feed/feed.config.ts:21-29`; `B/feed/feed.options.ts:48-53` |
| FR22: 400 posts, 7 days, 3 per author, no community post | `B/posts/posts.service.ts:240-246, 328-357` |
| FR23: deleted, waiting and blocked posts are not listed | `B/posts/posts.service.ts:227-293` (query modes); `R/pool.ts:25-34` (`algo` feeds) |

## Non-functional requirements (`tab:design-nfr`)

| What | Source |
|---|---|
| NFR1: HS256 token, httpOnly cookie, 30 days; bcrypt | `B/auth/auth.service.ts:33-38, 58-67, 191` |
| NFR1: sign-out and password reset end a session | `B/auth/auth.service.ts:251-271, 349-374`; `B/auth/session.ts:51-92` |
| NFR2: a route that needs a user refuses a request with no valid session (401) | `B/auth/jwt.guard.ts` |
| NFR2: ban read from the database at a write | `B/auth/banned-user.guard.ts:12-20` |
| NFR2: the socket user comes from the cookie | `B/notifications/notifications.gateway.ts:75-104` |
| NFR3: unknown fields dropped | `B/app.setup.ts` (`ValidationPipe whitelist`); multipart routes pick only known fields (`B/posts/posts.controller.ts`) |
| NFR3: 1,000 a minute for each route and IP address; 5 to 10 for the auth routes | `B/throttle/throttle.config.ts:5-6`; `B/app.module.ts:51`; `B/auth/auth.controller.ts:27-83` (10, 10, 10, 5, 5, 5) |
| NFR4: events; Redis adapter; no delivery time measured; several processes not tested | `B/notifications/notifications.gateway.ts:55-68`; Chapter 5 (`sec:impl-realtime`), Chapter 8 ("Four things are not tested") |
| NFR5: the time is an argument; same package on both sides; parity test | `B/feed/feed.service.ts:41-54`; `R/index.ts`; `npm run test:parity` (`facts/test-counts.md`) |
| NFR6: the cost of a `social` page against the other two orders; no time limit | Chapter 3 (`sec:method-cost`). A search of the `.md` files in `.docs/` and `docs/` found no reason for "no limit", so the chapter gives none |
| NFR7: soft delete; block and follows in one transaction; message and conversation time in one transaction. Exceptions: a new post, its hashtags and its mentions are separate writes; so are the two writes of "delete the reported post" | `P:105, 361`; `B/users/users.service.ts:353-363`; `B/messages/messages.service.ts:289-301`; exceptions: `B/posts/posts.service.ts:506, 541-553, 578-584`, `B/admin/admin.service.ts:112-124` |

## Use cases and flows

| What | Where | Source |
|---|---|---|
| The web app sends a visitor with no session cookie to sign-in | 4.2, 4.5 | `F/middleware.ts:3-12` |
| The list of posts answers a guest | 4.2 | `B/posts/posts.controller.ts` (`findAll`, `OptionalJwtAuthGuard`) |
| The Social choice on For You, `GET /api/posts` with `algo=social` | `tab:design-uc-feed` | `F/app/(board)/page.tsx`; `F/components/Feed.tsx`; `F/components/InfiniteFeed.tsx` |
| 400 unknown `algo` or with another feed; 401 guest | `tab:design-uc-feed`, `alg:design-feedpage` line 1 | `B/feed/feed.options.ts:26-59` |
| 400 for a cursor older than 24 hours; format `t:score:id` | same | `B/feed/feed.cursor.ts:6-42`. "A limit that we chose": the design of the task gives no reason |
| The cursor of Explore is `score:id`, with no time; each page is scored at the clock (or `asOf`) | 4.3, `alg:design-feedpage` | `B/posts/posts.service.ts:49-61, 331, 359-367` |
| Each page of an `algo` feed ranks the whole pool | 4.3 | `B/posts/posts.service.ts:163-165` |
| No default set; For You is own posts and followees, newest first, no community post | same | `.env.example:20`; `docker-compose.yml:55`; `B/posts/posts.service.ts:275-285, 230` |
| BL0 stands for today's For You and is not the same feed (Chapter 3 gives the difference) | after `tab:design-uc-feed` | `R/scorers.ts` (case `BL0`); `B/feed/feed.service.ts` (the pool); `report-map.md` section 2 |
| Sign-up: account first, code second, a failed email is only logged | 4.3 | `B/auth/auth.service.ts:185-205` |
| A new code replaces the old one; six digits | 4.3 | `B/auth/auth.service.ts:28-31, 104-114` |
| 5 tries in 15 minutes for each email, then 429, also for the right code | 4.3 | `B/auth/auth.service.ts:55-56, 296-308` (the count is checked before the code) |
| A wrong and an old code get the same answer, 400 | 4.3 | `B/auth/auth.service.ts:116-129, 310-311` |
| `alg:design-publish`: order of the steps and codes 400, 400, 403, 400. The route also accepts `rePostId`, but the app never sends it: reposts and quotes use `POST /api/posts/:id/repost` | 4.3 | `B/posts/posts.service.ts:458-621`; `F/components/PostInteractions.tsx:102-107`; no `rePostId` in `F/`; guards `B/posts/posts.controller.ts` (`create`); file type 400 `B/uploads/uploads.service.ts` (`saveFile`) |
| `alg:design-feedpage`: options, default, clock once, key, hit, `t`, rank, 10 posts, store 10 s | 4.3 | `B/posts/posts.service.ts:156-225, 398-432`; `B/feed/feed.options.ts`; `B/feed/feed.cursor.ts` |
| `asOf` is a test time (that production refuses it is now only in Chapter 5) | `alg:design-feedpage` | `B/feed/feed.config.ts:31-41` |

## Interactions, architecture, cache

| What | Where | Source |
|---|---|---|
| Two values in Redis at each request: blacklist and password version; the database only when the copy is missing | 4.4 | `B/auth/session.ts:51-83` |
| What the token gives and costs: the identity is in the request and no table of sessions is read; each signed-in request needs Redis; Redis keeps the ended tokens (until they expire) and a copy of the version (1 hour) | 4.4 | first reason: `docs/Pre-thesis/Architecture_Decisions.md` section 4; `B/auth/session.ts:51-83`; `B/auth/auth.service.ts:51, 258-263` |
| 401, or a guest on open routes; 403 for a banned user | 4.4 | `B/auth/jwt.guard.ts`; `B/auth/optional-jwt.guard.ts`; `B/auth/banned-user.guard.ts:18-20` |
| Notification: saved, then pushed; own item skipped; not awaited; 404 only for a post that is deleted, or that waits for approval and is hidden from the user. Exception: a block is not checked, so a like from a blocked user is saved and pushed | 4.4 | `B/notifications/notifications.service.ts:17-43`; `B/interactions/interactions.service.ts:20-49` |
| One room for each user, named after the username, chosen by the server | 4.4 | `B/notifications/notifications.gateway.ts:87-104` |
| Message and conversation time in one transaction; 403 | 4.4 | `B/messages/messages.service.ts:277-301, 390-404`; `B/block/block.service.ts` (`assertNotBlockedPair`) |
| Unread count from the time of the last read | 4.4 | `B/messages/messages.service.ts:155-166, 353-387` |
| Why PostgreSQL: follows, memberships and replies are relations that the queries join | 4.5 | `docs/Pre-thesis/Architecture_Decisions.md` section 1 (idea, own words) |
| The feed service loads the reactions on the pool posts last, and the posts service loads the 10 full posts | 4.4 | `B/feed/feed.service.ts:52-158`; `B/posts/posts.service.ts:163-184` |
| 72 REST routes (13 controllers), one gateway in the same process | 4.5 | count of `@Get/@Post/@Patch/@Delete` in `B/*/*.controller.ts`: 6+8+5+16+2+1+3+8+3+6+1+1+12 |
| What Redis holds | 4.5 | `B/cache/cache.service.ts`; `B/auth/auth.service.ts:46-54`; `B/app.module.ts` (throttler storage); `B/notifications/notifications.gateway.ts:55-59` |
| `tab:design-events` | 4.5 | `getNotification` `B/notifications/notifications.service.ts:39`; `newMessage`, `messageRead` `B/messages/messages.service.ts:318, 349` (sent on `PATCH .../read`, which `F/components/MessageThread.tsx:96-100` calls when the conversation opens); typing `B/notifications/notifications.gateway.ts:143, 154`; `accountBanned` `B/admin/admin.service.ts:69` |
| Version in the key. Raised by an own post or its deletion, a follow, a block, a change of membership. Not raised by a like, a repost, a quote or an edit | 4.5 | key `B/posts/posts.service.ts:204-218`; raised: `B/posts/posts.service.ts:530, 790`, `B/users/users.service.ts:318-372`, `B/communities/communities.service.ts:133, 161, 170, 294`; none in `B/interactions` or `B/comments`, none in `update` (`B/posts/posts.service.ts:623-748`) |
| Blocked users left out: feeds, search, comments, notifications, conversations | 4.5 | `B/posts/posts.service.ts:227`; `B/search/search.service.ts`; `B/comments/comments.service.ts` (`findByPost`); `B/notifications/notifications.service.ts` (`findAll`); `B/messages/messages.service.ts` (`getConversations`) |
| The open gaps (read in the code, not run): (1) a repost shows a deleted original or one by a blocked user; (2) the saved list keeps deleted posts; (3) the hashtag page and the saved list do not filter blocked users; (4) a like or a comment from a blocked user is accepted | 4.5 | (1) `B/posts/posts.service.ts:172, 305, 337, 412` (`rePost: { include }`, no filter), `F/components/Post.tsx`; (2) `B/users/users.service.ts:404-420`; (3) `B/hashtags/hashtags.service.ts:58-88`, `B/users/users.service.ts:404-420`; (4) `B/interactions/interactions.service.ts:20-49`, `B/comments/comments.service.ts:49-58` |
| The package has no database, clock or randomness | 4.5 | `R/asof.ts`, `R/pool.ts`, `R/features.ts`, `R/scorers.ts`, `R/rank.ts` |
| Explore takes only its score from the package; its candidates and its limit per author are in the backend | 4.5 | `B/posts/posts.service.ts:17, 328-357`; `applyExploreDiversity` `B/posts/posts.service.ts:63-77` |
| `buildPool`, `userFeaturesAsOf`, `scorer` and `rankPool` are the same functions in the evaluation | 4.5 | `eval/src/harness/run.ts:1, 174, 200, 210` |
| The one exception: the evaluation counts the reactions to a post with a faster index (Chapter 5 explains it) | 4.5 | `eval/src/harness/post-features.ts:11-20`; `eval/src/harness/post-features.test.ts:45, 67` |
| Parity test: it compares the two orders | NFR5, `fig4-10-ranking-boundary` | `npm run test:parity`, 102 tests pass (`facts/test-counts.md`) |

## Database

| What | Source |
|---|---|
| 25 tables, 23 in the two figures | 25 `model` blocks in `P`; 15 in `fig4-11-erd`, 8 in `fig4-12-erd-community` (dashed tables not counted), `Account` and `Session` in none |
| No code reads `Account` and `Session` | search for `prisma.account`, `prisma.session` in `apps`, `packages`, `scripts`, `eval`: none |
| `followerId` follows `followingId` | `P:211-222`; `B/feed/feed.mapping.ts:38-40` |
| `createdAt` on posts, likes, comments, follows, memberships | `P:103, 161, 213, 323, 359` |
| Unlike, unfollow and leaving a community delete the row | `B/interactions/interactions.service.ts:41-42`; `B/users/users.service.ts:314`; `B/communities/communities.service.ts:156-158` |
| Blocks, deletions and approvals are read as they are now | `B/feed/feed.service.ts:60-63, 103`; `R/pool.ts:25-34` |
| A double follow counts once, a double like counts twice | `R/features.ts` (`followees` is a set; `likes++` for each row) |
| The pool leaves repost rows out and counts them on the original | `B/feed/feed.service.ts:57-61, 135-143` |
| The app never fills `parentPostId` | no write of it in `B/` (only `parentPostId: null` filters) |
| `isApproved` | `P:108`; `B/posts/posts.service.ts:512-514`; `B/communities/communities.service.ts:399` |
| Unique keys: membership, block, community ban; none on `Like`, `SavedPosts`, `Follow` | `P:234, 331, 353`; `P:159-181, 211-222` |

## Where the old chapter and the code differ

| Old text | Code |
|---|---|
| FR8: like, save, repost "plain or with a quote", "each action is a toggle" | A quote always makes a new post (`toggleRepost`) |
| FR20: a profile feed in pages of 10 | The profile tabs give 3 a page (`B/users/users.service.ts:9`); the app does not use `GET /api/posts?user=` |
| "Post, user, search, notification and message listings leave out blocked users" | The hashtag page, the likes tab, the saved list and the follower lists do not (`B/hashtags/hashtags.service.ts:58-88`, `B/users/users.service.ts`) |
| "A soft-deleted post is never shown" | The saved list has no `deletedAt` filter (`getSavedPosts`, `B/users/users.service.ts:404-420`), and a repost still carries a deleted original |
| "The likes and comments of other users do not raise your version" | Your own likes and comments do not raise it either |
| Step order of a feed page: 400 for an old cursor before the cache | The cursor is parsed after a cache miss (`findAll`, then `algoPage`) |
