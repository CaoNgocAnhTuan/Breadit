# Bugs Report

2026-10-21 · branch `test-app` · baseline tag `v1-prethesis` (commit `6f7b884`)

All known bugs of the pre-thesis app, in one place: what was **resolved**, what is **still open**, and **which to fix first**. It replaces the two older files `Pre-thesis check.md` and `prethesis-corrections.md`. The run that tested every finding is in [Pre-thesis verify.md](Pre-thesis%20verify.md). The fix plan is [works/2026-10-21-bugs-sweep/plan.md](works/2026-10-21-bugs-sweep/plan.md).

How the report was made: first I read the code and listed 26 suspected problems. Then I ran the whole system (curl, Socket.IO scripts, Chrome) and tested them. The run confirmed 25 and half confirmed 1, and found 10 new ones, so the review has **36 findings**. During the fixes I found 6 more small items (R1–R6). IDs: **T** = on the thesis path, **S** = security, **B** = other bugs, **N** = new in the run, **R** = found during the fixes.

---

## 1. Summary

| | Count |
|---|---|
| Findings in the review | 36 (T1–T10, S1–S6, B1–B10, N1–N10) |
| **Resolved** | **41** (14 in the bug sweep, T3, T4 and B6 in task `p6-social-feed`, N6 in task `p7-cost-benchmark`, 11 in task `p9-bug-quick-wins`: R2, S5, N2, R1, B7, B10, B2, B9, N5, N8, R7, 5 in task `p10-demo-fixes`: V1–V5, 6 in task `p10-security-fixes`: B1, S4, S6, B5, R3, R6, and T6 in task `t6-unique-likes-follows`) |
| **Still open** | **5 of the 36, plus 2 found later (R4, R5) = 7** |
| Open decision | 0 (D1 decided on 2026-10-28 and built on 2026-11-10, section 4) |

Open items by priority: **P1 = 0, P2 = 0, P3 = 1, P4 = 6.** What the levels mean is in section 2.

The fixes were checked like this:
- The same curl script ran on the unfixed code (**42 passed, 53 failed**) and on the final code on a freshly seeded database (**95 passed, 0 failed**). Output: [works/2026-10-21-bugs-sweep/sweep-before.txt](works/2026-10-21-bugs-sweep/sweep-before.txt) and [works/2026-10-21-bugs-sweep/sweep-after.txt](works/2026-10-21-bugs-sweep/sweep-after.txt).
- 99 unit tests and 108 integration tests pass. Each fix started with a test that failed.
- Task `p9-bug-quick-wins` (2026-11-20) added 7 unit tests and 22 integration tests (`quick-wins.it-spec.ts`). Task `p10-demo-fixes` (2026-11-20) added 3 integration tests (`demo-fixes.it-spec.ts`). Task `p10-security-fixes` (2026-11-25) added 28 unit tests and 11 integration tests (`security-fixes.it-spec.ts`). Task `t6-unique-likes-follows` (2026-12-31) added 11 unit tests and 13 integration tests (`toggle-race.it-spec.ts`), and removed one that stored a double follow. The backend now has 257 unit tests and 242 integration tests.
- In Chrome: B4, T1 and T8 were confirmed in the UI. A sweep of 26 page checks gave the expected status codes.
- The demo sweep (task `p10-demo-sweep`, 2026-11-20) walked all 28 pages and 15 flows in Chrome: 5 new findings (V1–V5, fixed in task `p10-demo-fixes`, §5.5) and a new symptom of T6. Record: [works/2026-11-20-p10-demo-sweep/sweep.md](works/2026-11-20-p10-demo-sweep/sweep.md).

---

## 2. Priority guide and fix order

| Level | Meaning | When to fix |
|---|---|---|
| **P1** | On the thesis path. It changes thesis results or a thesis phase needs it. | Inside the phase named in the row (P6 or E7 of the super plan). T6 was the exception: its schema migration had been cut from the super plan (v0.2, §9), and it was fixed after P11. |
| **P2** | Security or data loss. Harmless on one local machine. | **Before** anyone else uses the app: a demo on a shared server, or any deploy. |
| **P3** | A bug that users see: wrong or broken behavior. | When time allows. |
| **P4** | Small wrong behavior, cleanup or performance. | Last. |

Effort guess: **XS** under 30 min, **S** under 2 hours, **M** half a day, **L** over a day.

**Suggested order**
1. **By thesis phase:** T4, T3, B6, the pool part of R2 and the D1 product rule are done in **P6** (task `p6-social-feed`, 2026-11-10). N6 is done in **E7** (task `p7-cost-benchmark`, 2026-11-12). The interaction part of R2 is done in **P9** (task `p9-bug-quick-wins`, 2026-11-20). T6, which needed the schema migration that the super plan had cut (v0.2, §9), is done in task `t6-unique-likes-follows` (2026-12-31).
2. **Before sharing the app:** B1, S4, S6, B5, R3, R6. Done in **P10** (task `p10-security-fixes`, 2026-11-25). (The S5 HTTP part was done in P9.)
3. **Quick wins** (each XS or S, about half a day together). Done in **P9** (task `p9-bug-quick-wins`, 2026-11-20): R2 (interaction part), S5 (HTTP part), N2, R1, B7, B10, B2, B9, N5, N8, R7. Still open from this list: N7.
4. The rest of P3 and P4.

---

## 3. Open bugs

Code locations use function and file names, because line numbers moved during the fixes.

### 3.1 P1: thesis path

None. T6 is resolved in task `t6-unique-likes-follows` (2026-12-31), see §5.1.

### 3.2 P2: before anyone else uses the app

None. B1, S4, S6, B5 and R3 are resolved in task `p10-security-fixes` (2026-11-25), see §5.6. What is left of R3 (packages that need a major version) is listed there.

### 3.3 P3: bugs that users see

| ID | Problem and effect | Evidence from the run | How to fix | Effort |
|---|---|---|---|---|
| **N3** | `findOrCreateConversation` checks, then creates, with no unique pair. Parallel requests make duplicate threads. | 5 parallel creates made 5 conversations. DM search returned the same person 4 times. | A unique pair key with an upsert (needs a new migration), or a lock. | M |

### 3.4 P4: minor

| ID | Problem and effect | Evidence from the run | How to fix | Effort |
|---|---|---|---|---|
| **B8** | A comment like is sent as `LIKE` with the post ID, so the text says "liked your post". `Notification.commentId` is never filled. | New `LIKE` rows had `postId` set and no `commentId`. | Fill `commentId` and use text "liked your comment". | S |
| **N7** | Small API mistakes: an unknown profile name returns 200 with an empty list, `%` in search works as a wildcard, and an empty search returns no `communities` key. | `GET /api/users/user1_nope/posts` gave 200. `q=%` returned 5 posts. `q=` returned only `hashtags`, `posts`, `users`. | Return 404, escape `%` and `_`, keep one response shape. | S |
| **N9** | Every new follow row sends a notification, so follow, unfollow, follow again repeats it. | bob had 8 FOLLOW notifications from 3 people (6 from alice's parallel requests). | Skip the notification if one from the same actor already exists. Since the T6 fix, parallel requests send only one. | S |
| **N10** | One user can report the same post many times, and each report notifies every admin. | carol's two reports on one post made 2 rows and 2 notifications. | Unique key on (reporter, post) with an upsert (needs a new migration). | S |
| **R4** | Dead code and unused config: the `Account` and `Session` models, `Post.parentPostId` and its relation (queries still filter `parentPostId: null`), the `resend` npm package, the env names `STORAGE_DRIVER`, `RESEND_API_KEY` and `EMAIL_FROM`, and frontend lint warnings (unused variables in six components). | From code and `npm run lint` (warnings only, 0 errors). | Remove them. The schema parts need a new migration. | S–M |
| **R5** | `getConnectUsers` builds the whole user list in memory and slices it. Fine now, slow at 5,000 users. | Code only. The connect list had 9 pages for 107 users. | Page in the database. | M |

### 3.5 Found in the demo sweep (task `p10-demo-sweep`, 2026-11-20)

V1–V5 are resolved in task `p10-demo-fixes` (2026-11-20). See §5.5.

---

## 4. Decisions

**D1. Can a non-member post into a community? Decided on 2026-10-28: no, a community post needs membership.** Today anyone can submit a post to any community and it goes to the approval queue (`PostsService.create`). The community term in the hybrid score assumes that "member" means something. The synthetic generator follows the rule (task `p3-synthetic-generator`, 2026-11-02). **The product rule is built** (task `p6-social-feed`, 2026-11-10): `PostsService.create` answers 403 "Join the community to post in it" to a non-member, after the ban check (`cb1db27`), and a community page shows the compose box only to members (`50f7da5`).

---

## 5. Resolved bugs

The 41 items below are fixed on `test-app`: 14 in the bug sweep, T3, T4 and B6 in task `p6-social-feed` (2026-11-10), N6 in task `p7-cost-benchmark` (2026-11-12), 11 in task `p9-bug-quick-wins` (2026-11-20): R2, S5, N2, R1, B7, B10, B2, B9, N5, N8, R7, 5 in task `p10-demo-fixes` (2026-11-20): V1–V5, 6 in task `p10-security-fixes` (2026-11-25): B1, S4, S6, B5, R3, R6, and T6 in task `t6-unique-likes-follows` (2026-12-31). "Where" is the code at the tag `v1-prethesis`. Details of each sweep test are in [Pre-thesis verify.md](Pre-thesis%20verify.md).

### 5.1 Thesis path

| ID | Problem (where) | Evidence before the fix | Fix | Commit |
|---|---|---|---|---|
| **T1** | Repost count and the "I reposted" flag counted soft-deleted reposts (`posts.service.ts`, and the same include in `users`, `search` and `hashtags` services). The Explore score reads the count. | After un-repost, the API said `count:0` but the post still showed `_count.rePosts:1` and my flag. In Chrome, after "Undo Repost" and a reload, it showed `1` and a green icon. | One `engagementSelect()` (`posts/engagement.ts`) counts only live reposts and is used by posts, profile tabs, search and hashtag pages. After the fix: count 0 and a grey icon (checked in Chrome). | `e48a289` |
| **T2** | The comment count included deleted comments. | A comment and a reply gave 2. After deleting the reply it stayed 2 while the thread showed 1. | The same helper counts non-deleted comments (replies included). | `e48a289` |
| **T5** | Self-follow and self-block were allowed. An unknown user ID gave 500 (`users.service.ts`). | alice following herself returned `following:true` and made 1 row. Self-block returned `blocked:true`. | 400 for yourself, 404 for an unknown user. The block and the follow clean-up run in one transaction. | `db5a8f4` |
| **T6** | Like, save, plain repost and follow did "check, then write" and the database had no rule against a second row (`toggleLike`, `toggleSave`, `toggleRepost` in `interactions.service.ts`, `toggleFollow` in `users.service.ts`). The repost part was found on 2026-12-31. | 6 parallel requests: like 2 rows and 2 answers of 404; save, plain repost and follow 6 rows each; one unfollow left 5 rows. The clean seed already had duplicates: 54 extra like rows, 48 extra follow rows, 3 extra saved rows. The followers page showed a user twice (demo sweep), and the duplicates changed the Explore top 10 of 8 of 8 seed users. `npm run test:load` on the old code: 6,762 answers of 404 and 57 duplicate rows. | Migration `20261231120000_unique_interactions` deletes the duplicates (the lowest `id` stays), marks a double plain repost as deleted, and adds unique keys on `Like(userId, postId)`, `SavedPosts(userId, postId)` and `Follow(followerId, followingId)`, a partial unique index for one live plain repost per user and post, and a CHECK against self-follow. The four toggles insert with `skipDuplicates` and delete by the pair, so colliding requests get 200, and only the one that made the row sends a notification. IT test `toggle-race.it-spec.ts`, load test `npm run test:load`. | `0ad6b82` |
| **T7** | Missing or deleted posts and comments were not checked. Bad IDs and cursors gave 500. | Missing post 99999999: like, save, repost, report gave 500. `/api/posts/abc` gave 500. On a deleted post: like, save, repost 200 and comment 201. Bad `cursor` on notifications, admin users, profile posts, hashtag pages: 500. Unknown user in follow, block or DM: 500. | `ParseIntPipe` on IDs and a `@Cursor()` decorator (400). Existence checks (404). Prisma errors map to 404, 409 or 400 in `AllExceptionsFilter`. | `c4d5d46` |
| **T8** | "Most popular" users were sorted by `_count.followers`, which in this schema means "accounts this user follows" (`users.service.ts`). | Recommendations: user32, user3, user48. The most followed: user16, user40, user31. | Rank by followers received, with `id` as tie-break. Connect keeps the field `_count.followers` that the UI reads, now with the real number. Chrome now shows User 16, 31, 40. | `db5a8f4` |
| **T9** | Recommendations and Connect showed blocked and banned users. | After carol blocked user32, it was still in recommendations and on the connect list (9 pages, 107 users). A banned user was in connect. | Exclude yourself, people you follow, blocked peers (both directions) and banned accounts. | `db5a8f4` |
| **T10** | A pending community post could be opened by URL and showed in the Likes tab (`findOne`, `getPostsByTab`). | A user outside the community got post 901. A pending post liked by `t_cat` showed in her public Likes tab. | Visible only to the author and the community owner or mods (404 for everyone else). The Likes tab skips pending posts. | `53fb757` |
| **T4** | Explore used `Date.now()` for the 7-day window and again for the age (`posts.service.ts`, Explore branch), so it could not be replayed at a past time. | The same Explore page 1 gave `nextCursor` `699:557`, and about ten minutes later `696:557`. | The score moved to `@breadit/ranking` with time as an argument (task `p5-ranking-package`). Then Explore got one time per request: the clock read once, or the test-only `asOf`. IT test: two calls with the same `asOf` give byte-identical pages (`explore-asof.it-spec.ts`). | `e4a62da` |
| **T3** | The feed cache lives 10 s and is keyed by `v:user`. Creating or deleting a post did not change that counter, so a new post could be missing from the author's feed for up to 10 s. | bob posted and his feed still returned 0 posts for 11 s. With the cache off it showed at once. | `PostsService.create` and `remove` bump the author's `v:user` (unit test `posts.service.spec.ts`). Likes, reposts and comments still do not bump anyone's version: other users' feeds can be up to 10 s old. The parity test runs with `REDIS_HTTP_CACHE_ENABLED=false`, and E7 ran with the cache off too (`.docs/results/p7-e7/manifest.json`, `cacheEnabled: false`). | `cb1db27` |
| **B6** | A community ban did not clear the banned member's cached community list (5 min). | In `club-two`, dave's Communities feed showed post 905 for 11 s after the mod banned him. | `banUser` deletes `graph:communities` for the target and bumps their `v:user`. `deleteCommunity` does the same for every former member, read inside its transaction (unit test `communities.service.spec.ts`). | `cb1db27` |
| **N6** | The rate limit (1,000 per minute, `app.module.ts`) was counted **per route** per IP and was hard-coded. The Next server calls from one IP, so all its users share each counter. It is the likely cause of the 71% failures in the old k6 file (not proven: that file stores no status codes). | After 1,300 calls to `/api/posts`, that route gave 429, while `/api/search`, `/api/hashtags/trending` and `/api/communities` gave 200. | `readThrottleLimit` (`throttle/throttle.config.ts`) reads `THROTTLE_LIMIT`: a positive whole number, default 1,000, and any other value stops the app at start. The E7 runner sets it to 1,000,000, and a run counts only if `http_req_failed` is 0 (the first failed request stops E7). | `c5cdec4` |
| **R2** | Pending community posts (not yet approved) could still be liked, saved, reposted and commented on by ID, and their comments could be read (`assertPostLive`, `CommentsService`). The post itself was hidden since the fix for T10. | The like was accepted: a pending post showed in the Likes tab before the T10 fix. The comment parts are from code. | **Pool part**, task `p6-social-feed` (2026-11-10): the feed module passes `isApproved` to `buildPool`, which drops pending posts (IT test in `feed-algo.it-spec.ts`). **Interaction part**, task `p9-bug-quick-wins` (2026-11-20): one function `canSeePost` (`posts/visibility.ts`) is used by `findOne`, like, save, repost, comment create, comment list and comment like. Only the author, the community owner and the mods get through; everyone else gets 404. IT test TC3 in `quick-wins.it-spec.ts`. Not covered: a repost sent as `POST /api/posts` with `rePostId` (`PostsService.create` checks only `deletedAt`); the web app uses `POST /api/posts/:id/repost`. | `9e72a56` (interaction part) |

### 5.2 Security

| ID | Problem (where) | Evidence before the fix | Fix | Commit |
|---|---|---|---|---|
| **S1** | `newUser` joined any room by a username the client sent. `sendNotification` faked notifications. `joinConversation` had no member check (`notifications.gateway.ts`). | alice sent `newUser: "t_bob"` and received bob's private DM. Her fake notification reached carol. A non-member got typing events. | The server checks the login cookie before the socket connects, joins it to its own room, and ignores the username the client sends. `joinConversation` is for members only. Typing events use the real username. `sendNotification` is removed. | `3b62928` |
| **S2** | `GET /api/users/:username` returned the whole user row except the password, to anyone (`findByUsername`). | With no cookie it returned email, `emailVerified`, `role` and `banned` of bob. | `email`, `emailVerified` and `banned` are removed for everyone except the owner. | `53fb757` |
| **S3** | No `BannedUserGuard` on several writes. | Banned `t_eve` with her old cookie: post, comment, upload, new DM and create community all gave 201. Like, follow, report, delete gave 403. | The guard is added to post create, comment create, uploads, community create and all DM routes. A unit test keeps it there. (Admins banning themselves: fixed as R6, §5.6.) | `53fb757` |
| **S5** | A logged-out token still worked. The socket part was fixed in the sweep (`3b62928`). The HTTP part: `optional-jwt.guard.ts` did not check the logout blacklist, so a logged-out cookie still got personal data on public routes. | After logout, `/me` and like gave 401, but `GET /api/posts/1` still returned `likes:[{id:2001}]`. A guest gets nothing. | One shared function `readSession(token, redis)` (`auth/session.ts`) does the check: verify the token, read `auth:blacklist:<jti>`, build the user. `JwtAuthGuard` answers 401 on `null`. `OptionalJwtAuthGuard` goes on as a guest on `null` and on a Redis error. Unit test `session.spec.ts` (TC1) and IT test TC2. | `1d6247f` (HTTP part) |

### 5.3 Other bugs

| ID | Problem (where) | Evidence before the fix | Fix | Commit |
|---|---|---|---|---|
| **N1** | A post with no text and no media, and an empty comment, were accepted. | Post 885 and comment 754 were created empty. | 400 "must have text or media". An image-only post and a plain repost still work. Editing cannot empty them. | `c4d5d46` |
| **N4** | Any text was accepted as an avatar or cover (`update-user.dto.ts`). `next/image` throws for unknown hosts, so pages returned 500. | With `img = https://evil.example/x.png`, every page was 500 for that user. For another user, her profile and **their notifications page** were 500. | `@IsImageRef()`: an uploaded file name, or `https` on `res.cloudinary.com` or `picsum.photos`. Used for users and communities. A unit test checks the hosts match `next.config.ts`. | `91f0aea` |
| **B3** | Text over the column size gave 500 (post 255, comment 1,000). | A 300-char post, 400-char quote repost and 1,200-char comment gave 500. A report with no reason gave 500. | Limits checked (counted in characters, so an emoji is 1) and answered with 400. The report needs a reason. | `c4d5d46` |
| **B4** | The feed fetch never checked `res.ok` (`InfiniteFeed.tsx`). | After 1,300 requests, `/api/posts` gave 429 and the home page showed the crash screen "Something went wrong. Try again". | `jsonOrThrow()` in the home feed, the hashtag page and the followers lists. A failed refetch keeps the posts already shown. Chrome now keeps the page and shows "Something went wrong!" in the feed area. | `5db92b8` |
| **N2** | `findByPost` in `comments.service.ts` had no block filter. A blocked user's comment was still shown to the person who blocked them. | carol blocked dave. On bob's post, carol still saw dave's comment. | `findByPost` reads `blockService.getAllBlockedPeerIds` once and leaves out the blocked users' comments at all five levels. The replies under a hidden comment go with it. A block counts in both directions. IT test TC4. | `2c0535a` |
| **N5** | `Post.tsx` wrapped the post text in a link to the status page, and `RichText.tsx` put a link for each `@mention` and `#tag` inside it: `<a>` inside `<a>`. React logged a hydration error and rebuilt the tree on the client. | Chrome console: "In HTML, `<a>` cannot be a descendant of `<a>`" and "Hydration failed…", on a post with mentions. | The text is a `div` with `role="link"` and `tabIndex` 0, not a `Link`. A click opens the post; Ctrl or Cmd click and middle click open a new tab; Enter does what a click does; a click that ends a text selection does nothing. The mention and tag links keep their own click. | `8241cef` |
| **N8** | Opening or refreshing `/compose/post` directly gave 404. It only worked as an in-app modal. | `GET /compose/post` with a session cookie gave 404. | The modal is now the intercepting route `@modal/(.)compose/post`, and the new page `(board)/compose/post/page.tsx` serves a direct load or a reload. Its close button goes to `/`. | `8241cef` |
| **B2** | The community slug had no format rule. Spaces, `/` or capitals broke `/c/<slug>` links. | Slug `Has Space/And Slash` was created (201). | `@Matches(/^[a-z0-9_-]{3,30}$/)` on `CreateCommunityDto.slug`, so the form and the API agree. Old rows are not changed. IT test TC8. | `9d8cd90` |
| **B7** | `getTrending` counted tags of community posts and deleted posts, and was not cached. Trending numbers were wrong. | Reported vs real: music 38 vs 16, photography 36 vs 12, books 36 vs 13, productivity 133 vs 113, coffee 82 vs 62. | `getTrending` counts only posts that are not deleted, not in a community and approved, and caches the top 5 for 60 s (`hashtags:trending:top5`, no version key). IT tests TC6 and a cache check. | `9d8cd90` |
| **R1** | `_count.replies` on comments also counted deleted replies, the same bug as T1. The UI only uses it at the nesting limit. | Found while fixing T1 (code). | `commentInclude` counts `replies: { where: { deletedAt: null } }`. IT test TC5. | `2c0535a` |
| **B9** | The "Explore" menu item linked to `/`, not `/?feed=explore` (`LeftBar.tsx`). | In the page HTML, Explore, Homepage and More all link to `/`. | The `href` is `/?feed=explore`. | `8241cef` |
| **B10** | `GET messages` set `lastReadAt` but did not clear the `dm:unreadCount` cache (60 s). | After `GET messages` the list showed `unread:2` while `unread-count` said 1. | `getMessages` deletes `dm:unreadCount` for the reader, as `sendMessage` already does for the other member. The IT test boots a second app with the HTTP cache on, because the shared IT app runs with the cache off (TC7). | `9d8cd90` |
| **R7** | `npm run dev:reset` (root script, defined in `apps/frontend/package.json`) ran `prisma db push --force-reset` and then the seed. `db push` builds the schema without the migrations, so the `*_data_humans_v1*` data migrations never ran and the database could drift from what Docker deploys with `migrate deploy`. The old README told new developers to use it, and the harness hook refuses `db push`. | Code only (found 2026-11-02 while updating the README). | The script is removed from the root and the frontend `package.json`, and the README names only `prisma migrate deploy` and `prisma db seed`. The hook `pre-bash.cjs` still refuses the name. | `fdaed58` |

### 5.4 What the fixes mean for the thesis baseline

- The thesis baselines BL0 to BL5 are computed from events by the harness. The fixes change the **live** counts only when deleted rows exist, and the synthetic generator writes none. So the harness results do not change.
- The Explore numbers in the old pre-thesis report were measured with the buggy counts and the old rate limit. They are not comparable with new runs (see section 7).
- The P9 fixes (`p9-bug-quick-wins`) do not change the harness results either: the harness reads events, not the API, and the synthetic data have no pending interactions, deleted tags or blocked comments.
- The `p10-demo-fixes` changes do not change the harness results either: they touch the approve path of a community post and four frontend files, not the ranking or the pool.
- The `p10-security-fixes` changes do not change the harness results either: they touch moderation, bans, uploads, sessions, the email code and the dependencies, not the ranking or the pool. The parity test gives 102 of 102.
- The `t6-unique-likes-follows` changes do not change the harness results either: the harness reads dataset files, which have no duplicate rows. In the live app, counts and feed order change only where duplicate rows existed.
- The setup commit `84e84a7` added the Jest tests, `app.setup.ts` and the two verify scripts (`scripts/verify-bug-sweep.sh`, `scripts/verify-socket.cjs`). No behavior change.

### 5.5 Demo fixes (task `p10-demo-fixes`, 2026-11-20)

Found by the demo sweep (task `p10-demo-sweep`, record in [works/2026-11-20-p10-demo-sweep/sweep.md](works/2026-11-20-p10-demo-sweep/sweep.md)). The backend parts have IT tests (`demo-fixes.it-spec.ts`: TC1 to TC3, each failed before the fix). The frontend has no tests; its Chrome checks are items A1 to A4 of [works/2026-11-20-p10-demo-fixes/plan.md](works/2026-11-20-p10-demo-fixes/plan.md).

| ID | Problem (where) | Evidence before the fix | Fix | Commit |
|---|---|---|---|---|
| **V1** (P3) | `/messages` and `/messages/:id` failed hydration in `ConversationList`: the server HTML said "No conversations yet", the client showed the list. Likely cause (not proven): `ChatDrawer` and `ConversationList` used the same query key `["conversations"]`, and the drawer has no `initialData`. | P20 and P21: console EXCEPTION "Hydration failed …", diff `<button>` (client) against `<p>` "No conversations yet" (server). | `ChatDrawer` uses its own key `["conversations", "drawer"]`. `ConversationList` keeps `["conversations"]` with its `initialData`. | `b0782fe` |
| **V2** (P4) | After a new comment, the comment count on the post stayed the same until a reload (`PostInteractions.tsx`, `Comments.tsx`). | W6: comment 772 shown at once; the header count stayed 1, then 2 after a reload. | `Comments.tsx` sends the window event `post:comment-added` with `{ postId }` after a comment or a reply is created. `PostInteractions` listens (removed on unmount) and adds 1 for its own `postId`. | `b0782fe` |
| **V3** (P4) | An approved community post showed "(edited)": `moderatePost` moved `updatedAt`, and `Post.tsx` shows "(edited)" when `updatedAt` is more than 1 s after `createdAt`. | W9: post 929, approved by the owner, shows "(edited)". | The APPROVE branch writes `updatedAt: post.updatedAt` with `isApproved: true`. IT test TC1: before the fix `updatedAt` moved by 70 ms; after it, it equals `createdAt`. | `8a28bbc` |
| **V4** (P4) | After the owner approved a post, the community feed did not show it until the 10 s feed cache ran out and the page was reloaded. | W9: after Approve the header said "1 Posts" and the feed was empty; after 10 s and a reload the post was there. | Backend: approve bumps `v:user` of the approver and the author (one bump if they are the same user). Other members see the post within 10 s (the T3 rule). Frontend: `PendingPostsBanner` also invalidates the `["posts"]` queries after an approve. IT tests TC2 (owner) and TC3 (mod and author), with the cache on. | `8a28bbc`, `b0782fe` |
| **V5** (P3) | `app/sign-in/layout.tsx` rendered its own `<html>` and `<body>` inside the root layout. On every client navigation to `/sign-in` (logout, a ban), React logged "In HTML, `<html>` cannot be a child of `<body>`" and "You are mounting a new html component …". | W13 and W15: three console errors right after the page reached `/sign-in`. | The sign-in layout returns only its children and keeps the `metadata` export (title "Breadit"). | `b0782fe` |

### 5.6 Security fixes (task `p10-security-fixes`, 2026-11-25)

Done so the app can be shown on a shared server. Each fix started with a test that failed: integration tests in `security-fixes.it-spec.ts` (TC1 to TC4, TC7, TC8, TC11, TC13, TC14, TC16) and unit tests next to the changed files (TC5, TC6, TC9, TC10, TC12, TC15, TC17). `test:parity` still gives 102 of 102.

| ID | Problem (where) | Evidence before the fix | Fix | Commit |
|---|---|---|---|---|
| **B1** | `moderatePost` removed the post for any `action` other than `APPROVE`. The `promote` role was not checked (`communities.controller.ts`). | `{"action":"APROVE"}` returned 201 and the post was soft-deleted. `{}` did too. On 2026-11-25 a promote with `role:"ADMIN"` gave 400 (the Prisma error map of T7), but a missing role gave 201 and changed nothing. | `communities/dto/moderation.dto.ts`: `ModeratePostDto` (`@IsIn(['APPROVE','REMOVE'])`) and `PromoteMemberDto` (`@IsEnum(CommunityRole)`). `moderatePost` has an explicit `REMOVE` branch and a 400 after it, so a direct call cannot delete by mistake. The APPROVE path (V3, V4) is not changed. IT tests TC1 and TC2, unit test TC5. | `8d94cee` |
| **R6** | An admin could ban their own account or another admin (`AdminService.setBanStatus`). | The run of 2026-10-21: the admin banned their own account (200). | `setBanStatus(actorId, id, banned)` answers 400 for a ban of the own account or of an admin, before the update and before the `accountBanned` push. Unban is not limited. IT tests TC3 (self, another admin, and two admins banning each other: `banned` stays false, no event) and TC4 (a normal user is still banned and unbanned). | `8d94cee` |
| **S4** | On local disk, non-image uploads kept the extension of the client's file name and `/uploads/` had no `X-Content-Type-Options` (`uploads.service.ts`, `app.setup.ts`). | `evil.html` uploaded as `video/mp4` was saved as `<uuid>.html` and served as `text/html` (200). | `uploads/media-types.ts` (`VIDEO_EXT`, `mediaKind`). `saveFile`, the one entry of every upload, answers 400 "Unsupported file type" for a type that is not `image/*` or in `VIDEO_EXT`. The stored video extension comes from the type. A file that claims an image type but cannot be read by `sharp` is a 400 and nothing is written. `/uploads/` sends `X-Content-Type-Options: nosniff`. Unit test TC6, IT tests TC7 and TC8. Files saved before the fix are not changed. | `9becaf5` |
| **S6** | Four parts: the fallback secret, `Math.random` for the email code, code tries limited only per IP, and a password reset that did not end old sessions (`auth.service.ts`, `session.ts`). | After a password reset, the older session cookie still worked (`/me` 200). The other parts are from code. | (1) `readJwtSecret` (`auth/auth.config.ts`): with `NODE_ENV=production` a missing, empty or shorter than 32 characters `JWT_SECRET` stops the backend at start (`main.ts`). (2) `randomInt` from `crypto`. (3) `verifyEmail` counts tries per email in Redis (`auth:verify-tries:<email>`, 5 tries, 15 minutes) and answers 429 above that, even for the right code. (4) New column `User.passwordVersion` (migration `20261125041656_user_password_version`). A reset adds 1; the token carries it as claim `pwv`; `readSession` refuses a token with another value, for HTTP and for the socket handshake. The version is read from a Redis copy (`auth:pwv:<userId>`) in the same `MGET` as the blacklist, and from the column only on a miss. Unit tests TC9, TC10, TC12, TC15, IT tests TC11, TC13, TC14. Prices: five wrong codes sent for someone else's email block that email for up to 15 minutes, and then a new code is needed (F6). A socket that is already open stays open after a reset, like after a logout. | `c12bc14` |
| **B5** | The banner linked to `/verify` with no email, and the token kept `emailVerified: null` after the user verified. | After verifying, the old cookie got `/me` "verified" but `POST /api/posts` gave 403. | The banner link is `/verify?email=<email>`. `EmailVerifiedGuard` reads the database only for a token that says "not verified" and fills `req.user.emailVerified`. IT test TC16 (403, verify, then 201 with the same cookie), unit test TC17. | `731af00` |
| **R3** | `npm audit` on 2026-11-25: 54 issues (6 low, 19 moderate, 26 high, 3 critical). | The count of 2026-10-21 was 66. | `npm audit fix --legacy-peer-deps` (never `--force`) and `next` with `eslint-config-next` from 15.1.0 to 15.5.29 (same major, still exact pins). Result: **30 issues (3 low, 12 moderate, 14 high, 1 critical)**. Full output: [works/2026-11-25-p10-security-fixes/audit-after.txt](works/2026-11-25-p10-security-fixes/audit-after.txt). `@prisma/client` stays at 6.2.1. `resend` and `uuid` are not flagged any more. | `fc60d2a` |

**What is left of R3.** Every issue left needs a major version. This task takes none (the design excludes them: a large change late in the thesis, with risk for the parity test and the demo). They are future work.
- **NestJS 10 → 12:** `@nestjs/platform-fastify`, `@nestjs/core`, `@nestjs/testing`, `@nestjs/schematics` and `@nestjs/config` (through `lodash`). `@nestjs/common` is flagged through `file-type`: `@nestjs/common` 10.4.22, the latest 10.x, pins the old `file-type`. The Nest CLI chain, used to build and not at run time: `@nestjs/cli` and, through it, `@angular-devkit/*`, `glob`, `minimatch`, `picomatch`, `tmp`, `ajv`, `webpack`, `inquirer`, `external-editor`.
- **Fastify 4 → 5:** `fastify`, `find-my-way`, and `@fastify/static` 7 → 10. **The one critical issue is `@fastify/middie`** (path and authentication bypass of Fastify middleware). `@nestjs/platform-fastify` 10 pins it to 8.3.3, so the fix is NestJS 12 with Fastify 5. The backend registers no Nest or Fastify middleware (read in the code, not tested), so there is nothing for the bypass to skip.
- **Single packages:** `nodemailer` 8 → 10, `sharp` 0.34 → 0.35 (libvips advisories), `zod` 3 → 4, and `next` (moderate, through its own `postcss`): the fix is Next 16.
- **`nestjs-throttler-storage-redis`:** deprecated and flagged through `@nestjs/core`. It stays: the replacement is a new package.

---

## 6. Where each open bug is handled

| Phase | Bugs |
|---|---|
| **A later schema migration** | N3, N10, R4 (schema part) |
| **After P11** (task `t6-unique-likes-follows`) | done on 2026-12-31: T6 |
| **P6** (hybrid scorer) | done in task `p6-social-feed` (2026-11-10): T4, T3, B6, the pool part of R2, and the D1 product rule. The interaction part of R2 was done in `p9-bug-quick-wins` |
| **E7** (cost run) | done in task `p7-cost-benchmark` (2026-11-12): N6, and the T3 note (E7 ran with the cache off) |
| **P9, before the demo** (task `p9-bug-quick-wins`, implementation-plan §5 row 20) | done on 2026-11-20: R2 (interaction part), N5, N8, B9, B10, B2, R1, N2, B7, S5 (HTTP part), R7, and the README corrections of section 7 |
| **P10, before sharing the app** (task `p10-security-fixes`, row 29) | done on 2026-11-25: B1, S4, S6, B5, R3 (the part that needs no major version), R6 |
| **P10, before the demo** (task `p10-demo-fixes`, row 21b) | done on 2026-11-20: V1–V5 |
| **Future work** (thesis Chapter 9) | the schema migration above, R5, N7, N9, B8, and the packages of R3 that need a major version (§5.6) |

---

## 7. Documentation and text corrections

**Done.** `CLAUDE.md`: the seed makes `user1` to `user50` (it said `user1` to `user5`). The test commands, the verify scripts and the `--legacy-peer-deps` note are added, and "There is no test suite" is removed. New dev dependencies must be installed with `npm install --legacy-peer-deps`, because `@nestjs/core` 10 and `@nestjs/websockets` 11 conflict (this was already so before the sweep).

**Still to write in P0** (pre-thesis text, only listed here):
1. The LightFM sentence (`Latex/chapters/conclusion.tex:88`, `docs/chapter7_conclusion.md:64`).
2. The abstract numbers that do not match chapter 5.
3. The k6 failure explanation. New evidence (N6): the rate limit is per route, so a k6 run on one Explore route fails fast under the old limit of 120 per minute.
4. The NFR doc that still says 120 per minute.

**Also found, for the same list:**
- **Done** (task `p9-bug-quick-wins`, 2026-11-20): `README.md` said `npm run dev:reset` for local work. The README now names `prisma migrate deploy` and `prisma db seed`, and the script is removed (R7).
- **Done**: `README.md` called Explore "trending by likes". It now says the engagement score.
- Not changed: `docs/testcase.md` says verify returns a session cookie (the code only returns `ok`, and the user must sign in), and `docs/feed_implementation_now.md` says page size 3 (the code uses 10). Both files are now in `docs/Pre-thesis/`, which is frozen.

---

## Appendix A. What was built (system inventory)

This is the state of the app that the bugs above were found in.

### A.1 Backend

13 controllers, **72 REST routes**, one Socket.IO gateway. All routes are under `/api/...`. Guards are per route: login, email verified, not banned, admin role.

| Module | What it does | Routes |
|---|---|---|
| auth | Register, email code (OTP) verify and resend, login, logout, `me`, forgot and reset password. Sensitive routes are limited to 5–10 per minute. | 8 |
| posts | Feeds, one post, create with up to 10 images or videos, edit, soft delete, report. | 6 |
| interactions | Like, save, repost and quote-repost. Each one is a toggle. | 3 |
| comments | Threaded comments (5 levels), media, edit, soft delete, like, sort by relevant, top or recent. | 5 |
| users | Profile, profile tabs (posts, replies, media, likes), followers and following, follow, block, saved posts, edit profile, recommendations, "connect" list. | 12 |
| communities | Create, list and search, join and leave, edit, images, rules, ban and unban, promote, transfer owner, delete, post approval queue. | 16 |
| messages | 1-to-1 DMs, unread counts, search, read receipts. | 8 |
| notifications | List, mark one or all as read. Also pushed live over the socket. | 3 |
| search | One call: top 5 users, posts, hashtags and communities. | 1 |
| hashtags | Top 5 trending tags, posts by tag. | 2 |
| admin | User list, ban and unban, report list, dismiss a report, delete a reported post. | 6 |
| uploads | One file upload. | 1 |
| health | Status and cache hit counts. | 1 |

Four support modules have no routes: `block`, `cache` (Redis JSON and version counters), `redis` and `prisma`.

**Feeds** (`GET /api/posts`, page size 10):
- **For You** (no `feed` param): posts from you and your followees, newest first. No community posts.
- **Explore**: posts from the last 7 days (the newest 400 are scored). Score = likes + 2·comments + 3·reposts − 0.25·age in hours. At most 3 posts per author in the candidate list.
- **Following** and **Communities**: followees only, or approved posts from your communities.
- **Profile** (`user=<id>`) and **community** (`communityId=`): one author, or one community.
- Cursors: time-ordered feeds use `"{createdAtMs}:{id}"`, Explore uses `"{score}:{id}"`, and old page numbers still work. A bad `feed` or `communityId` is ignored and the first page is returned.

**Other behavior** (all seen in the run):
- **Delete rules.** Posts and comments are soft-deleted (`deletedAt`). Likes, saves, follows, blocks and community membership are hard-deleted.
- **Blocking.** Feed, Explore, search, DMs, profile views and direct post links hide blocked peers. Blocking removes follows in both directions. Comments (N2) are the gap.
- **Community posts.** A post from a regular member starts with `isApproved=false` and stays out of the community feed until an owner or mod approves it.
- **Notifications.** 8 types are sent: like, reply, repost, follow, mention (post and comment), community post, community new post, report. `COMMUNITY_MOD_ADDED` exists but is never sent.
- **Uploads.** With Cloudinary set, files go there. Otherwise images are re-encoded with sharp (JPEG, width 600) onto local disk and videos are stored as they are. Limit: 10 files, 500 MB each.
- **Email.** Sent over SMTP. If SMTP is not set, register still works (201) and the code is not sent. In local work, read the code from the `VerificationToken` table, or use seed users, who are already verified.
- **Rate limit.** 1,000 per minute per route per IP. Login and register stop at 10 per minute.
- **Real-time.** Client to server: `newUser`, `joinConversation`, `leaveConversation`, `startTyping`, `stopTyping`. Server to client: `getNotification`, `newMessage`, `messageRead`, `accountBanned`, `userTyping`, `userStopTyping`.

**Cache** (Redis): `feed`, `search`, `notifications` 10 s. `graph:follows` and `graph:communities` 5 min. `graph:blockedPeers` and `dm:unreadCount` 60 s. `v:user` version counters never expire. `REDIS_HTTP_CACHE_ENABLED=false` turns the JSON cache off.

### A.2 Frontend

28 pages and 45 components (about 10,000 lines).
- **Auth pages:** sign-in, sign-up, verify, forgot password, reset.
- **Main app (`(board)`):** home with four tabs (For you, Explore, Following, Communities), compose modal, profile with followers and following pages, post page with comments, bookmarks, "connect" list, search, hashtag page, notifications, messages, communities (list, create, view, about and admin), settings (blocked accounts).
- **Admin console:** user table (ban and unban) and report table (dismiss or delete post). Non-admins are redirected.
- **Other parts:** left bar, right bar, a Socket.IO singleton, three DM surfaces (page, popup, drawer).
- **Routes with no UI.** Four community routes are never called by the frontend: edit name and description, promote a member, transfer ownership, delete a rule. They work with curl.

### A.3 Data and tooling

- **Database:** 25 models, 18 migrations. The code is about 6,100 lines (backend).
- **Seed** (`prisma/seed.ts`): `admin` / `123456` and 50 users `user1`–`user50` / `password`. A clean run creates 500 posts, 488 follow rows, 2,000 likes, 500 saves, 81 reposts and 750 comments. Two runs gave the same totals.
- **`humans_v1`:** two data migrations add 50 demo users `human01`–`human50` (no password, so they cannot log in) with communities and posts. They have 0 follows and 0 likes. Their tags (for example `productivity`, 133) dominate the trending top 5.
- **Docker:** `db` (Postgres 16, port 5433) and `redis` (port 6378) ran from the compose file. The `backend` and `app` images were not built in the run.
- **Git hook:** pre-commit runs ESLint on the frontend and `tsc --noEmit`. It does not run the backend tests.
- **Environment:** no `.nvmrc`. Local Node is v22.14.0 and the Docker image is `node:20-alpine`. `.env` has real SMTP and Cloudinary values and `STORAGE_DRIVER=cloudinary`, which the code never reads. Sign-in works in Chrome with the `Domain=localhost` cookie.

---

## Appendix B. How complete is this report

- **Read in full:** every backend controller and service, the Prisma schema, the seed, the Docker files, `Makefile`, the env examples, the frontend fetch layer, middleware, layouts, the home and feed components, the post card, compose box, post interactions, profile page, notifications, community page and the admin layout.
- **Mapped by search only:** the other frontend components (chat popup and drawer, comments UI, image editor, community admin UI, admin tables). Every `/api/...` path in the frontend (59 patterns) exists in the backend.
- **Run:** hundreds of curl requests over all 13 modules, two Socket.IO scripts, a Chrome session and a sweep of 26 pages. A second, short run on a clean database rechecked the seed duplicates, MENTION notifications, the Likes tab, admin self-ban and the logged-out socket.
- **Not run:** real email and Cloudinary (off on purpose), the chat and image-editor UI, infinite scroll, the avatar upload through the browser file chooser (an integration test covers it), `next build`, the Docker image builds, load tests, mobile layout, expired codes and expired tokens. Parts that are code only are marked in the Evidence cells.
