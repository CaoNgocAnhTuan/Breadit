# 13 · The codebase map and the main flows

[Guidance Manual](../Guidance-Manual.md) · English · [Tiếng Việt](../vi/13-codebase-map.md)

**After reading this you can:** say where each feature lives, follow five flows through the real code, explain the frontend and the database, and find the file to open when the committee asks "show me".

Read [12](12-platform-and-real-time.md) for the request pipeline, the socket and the cache, and [08](08-system-and-feed.md) for the feed. This file covers the rest.

**Line numbers** are from commit `a37d75d` (2026-11-28). When the code changes, search for the function name.

---

## 1. The repository

| Folder | What it is |
|---|---|
| `apps/frontend` | Next.js 15 app (React 19). No database and no API routes of its own |
| `apps/backend` | NestJS 10 on Fastify, Prisma 6, PostgreSQL 16, Redis 7, Socket.IO |
| `packages/shared` | TypeScript types that the frontend imports |
| `packages/ranking` | The ranking code of the thesis. Pure: no database, clock or randomness |
| `eval` | The offline evaluation. Nothing imports it |
| `scripts` | Demo, repro, the E7 benchmark, the load test and the thesis checks |
| `docs`, `.docs` | Documents. No application code |

**The one rule:** ranking logic lives only in `packages/ranking`. The backend and `eval` both call it.

## 2. The backend

All routes start with `/api`. There are **13 controllers and 72 routes**. A module is usually `x.controller.ts` (routes and guards) and `x.service.ts` (the work).

| Module (`apps/backend/src/`) | Routes | What it does |
|---|---:|---|
| `auth` | 8 | register, login, logout, me, email code, password reset; the guards |
| `posts` | 6 | feeds, one post, create, edit, delete, report |
| `feed` | 0 | the `algo` feeds: loads data and calls `@breadit/ranking` (called by `posts`) |
| `interactions` | 3 | like, save, repost |
| `comments` | 5 | list, create, edit, delete, like a comment |
| `users` | 12 | profile, follow, block, saved posts, suggestions |
| `communities` | 16 | create, join, rules, roles, community bans, post approval |
| `messages` | 8 | conversations, messages, read state |
| `notifications` | 3 | the list and "mark as read"; also the **Socket.IO gateway** |
| `search` | 1 | posts, users, hashtags and communities |
| `hashtags` | 2 | trending tags, posts of a tag |
| `uploads` | 1 | file upload |
| `admin` | 6 | users, ban and unban, reports |
| `health` | 1 | status |

Helpers with no route: `cache`, `redis`, `prisma`, `block`, `throttle`, `common`.

### 2.1 How a request enters

```
rate limit (global) → route guards → ValidationPipe → controller → service → AllExceptionsFilter on any error
```

- **Rate limit:** 1,000 requests per 60 s for each route and IP (`THROTTLE_LIMIT` changes it, `throttle/throttle.config.ts`). Auth routes have their own: register, login and verify 10 per minute; resend, forgot and reset 5 per minute. `GET /api/auth/me` has none.
- **Global setup** (`app.setup.ts:17`): cookies; multipart up to 500 MB and 10 files; `/uploads/` served with `nosniff`; CORS for `FRONTEND_URL` with cookies; the validation pipe drops fields that the DTO does not declare.

### 2.2 The guards

| Guard | What it checks | Reads |
|---|---|---|
| `JwtAuthGuard` | a good session cookie, else 401 | Redis; the database if the version copy is missing |
| `OptionalJwtAuthGuard` | the same check, but a bad cookie means "guest" | the same |
| `BannedUserGuard` | the user is not banned, else 403 | the database, each time |
| `EmailVerifiedGuard` | the email is verified, else 403. A token that says "verified" passes without a read | the database only when the token says "not verified" |
| `RolesGuard` + `@Roles('ADMIN')` | the role | the role **in the token** |

The first two fill `req.user`, so they must come first. A typical write has: `JwtAuthGuard, BannedUserGuard, EmailVerifiedGuard`.

## 3. Five flows through the code

### 3.1 Sign up, sign in, sign out

| Step | What happens | Code |
|---|---|---|
| Register | check that email and username are free; hash the password with bcrypt (cost 10); create the user; make a 6-digit code (`crypto.randomInt`), valid 15 minutes, in `VerificationToken`; send the email | `auth.service.ts:185`, `:104` |
| Verify | count the try in Redis (`auth:verify-tries:<email>`, at most 5 in 15 minutes, then 429); check the code; set `emailVerified` | `auth.service.ts:296` |
| Login | compare the password; sign a JWT (HS256, 30 days) with the user id, username, email, `emailVerified`, role, `banned`, `pwv` and a random `jti`; set the cookie `breadit_session` (httpOnly, sameSite lax, secure in production) | `auth.service.ts:207` |
| Each request | verify the signature; one `MGET` reads the blacklist key and the copy of the password version; refuse a logged-out token or a token whose `pwv` is old | `session.ts:51` (`readSession`) |
| Logout | write the `jti` to `auth:blacklist:<jti>` until the token would expire; clear the cookie | `auth.service.ts:251` |
| Reset password | save the new hash and add 1 to `passwordVersion` in one update; copy the number to Redis. All older sessions stop working | `auth.service.ts:349` |

**Why both a blacklist and a version?** A JWT is valid until it expires, and the server keeps no session table. Logout must stop **one** token (blacklist). A password reset must stop **all** older tokens (version). `readSession` is the one check for HTTP and for the socket.

### 3.2 Publish a post

`POST /api/posts` · guards: JWT, banned, email verified · `posts.service.ts:458`

1. Check the text. For a repost, the original must exist.
2. For a community post: the community exists, the user is not banned from it, and **is a member** (rule D1).
3. Save the files (`uploads.service.ts:57`): only image and video types. With Cloudinary configured they go there; else to local disk, where images are re-encoded to JPEG.
4. Create the `Post`. A community post is approved at once only for an OWNER or MOD; else it waits.
5. Add 1 to the author's `v:user`, so the author's cached feeds miss.
6. Read `#hashtags` and save them.
7. Read `@mentions`. **Only users the author follows** get a mention and a notification.
8. Community post: if staff wrote it, notify all other members; else notify the owner and mods.

**Approval** (`communities.service.ts:385`): only an OWNER or MOD. APPROVE keeps `updatedAt` (so the post does not show "edited"), bumps `v:user` of the approver and the author, and notifies the members. REMOVE is a soft delete. A waiting post is visible only to its author and the community staff (`visibility.ts:10`, `canSeePost`); others get 404.

### 3.3 A like, and the live notification

```
button → POST /api/posts/:id/like → guards → InteractionsService.toggleLike
      → Like row created → NotificationsService.emit('LIKE') (not awaited)
      → Notification row saved → gateway.server.to(<recipient username>).emit('getNotification')
      → components/LiveUpdates.tsx in the recipient's browser
```

- `interactions.service.ts:29`: the post must be live and visible to me. A second call removes the like.
- `notifications.service.ts:17`: no notification to yourself. The row is saved **before** the push, so an offline user finds it later.
- The answer to the liker is not delayed: the notification call is not awaited.

Follow (`users.service.ts:305`) and report (`posts.service.ts:755`, notifies every admin) use the same `emit`.

### 3.4 A direct message

1. **Open a conversation** (`messages.service.ts:201`): refused if either user blocked the other. It reuses the existing conversation or creates one.
2. **Send** (`messages.service.ts:277`): I must be a member, no block, and the message needs text or media. One transaction saves the message and updates the conversation time. Then `newMessage` goes to the **other user's room** (their username).
3. **Read** (`messages.service.ts:329`): saves `lastReadAt` and sends `messageRead` to the other user.
4. **Typing:** no database. The socket joins `conversation:<id>` only if the database says it is a member (`notifications.gateway.ts:107`). `userTyping` carries the username from the login, not from the client. In the frontend: `hooks/useTypingIndicator.ts`.

**Listeners of `newMessage`:** only `components/LiveUpdates.tsx`. It writes into the TanStack Query cache, and the thread, the lists, the popups and the badges read from there.

### 3.5 An admin bans a user

`POST /api/admin/users/:id/ban` · guards: JWT + role ADMIN · `admin.service.ts:46`

1. Refused for your own account or another admin (400).
2. Set `User.banned = true`.
3. Send `accountBanned` to the user's room.
4. In the browser, `components/Socket.tsx` calls logout and goes to `/sign-in?banned=true`.

**Two lines of defence.** The socket event is only for a fast reaction. The real block is `BannedUserGuard`, which reads the database, so a banned user with an old cookie cannot write.

**Block** between two users is different (`users.service.ts:335`): one transaction creates the block **and deletes the follows in both directions**. Then the cached blocked peers, the cached follows and `v:user` of both are cleared. Post, user, search, notification and message listings leave blocked users out (`block.service.ts:59`).

## 4. The frontend

**29 pages and 45 components** in `apps/frontend/src/`.

| Part | What it does |
|---|---|
| `middleware.ts` | only checks that the cookie **exists**, else goes to `/sign-in`. The real check is in the backend |
| `app/(board)/` | the main app, three columns. The layout is a server component: it reads the session, shows "suspended" for a banned user, and a banner for an unverified email |
| `app/(board)/@modal` | a parallel route: `compose/post` opens as a window over the current page |
| `app/admin-console/` | the admin pages |
| `app/sign-in`, `sign-up`, `verify`, `forgot-password`, `reset` | the public pages |
| `components/` | the UI. `Feed` and `InfiniteFeed` show posts |
| `lib/session.ts` | `getSession` and `serverFetch` (server side) |
| `lib/api.ts` | `api`, `apiMultipart`, `jsonOrThrow` (browser side) |
| `socket.ts` | **one** Socket.IO connection for the whole page |
| `providers/` | the session and TanStack Query |

**Two ways to fetch. Know this one well.**

| | Server component | Client component |
|---|---|---|
| Function | `serverFetch()` | `api()`, `apiMultipart()` |
| Address | `BACKEND_INTERNAL_URL` (inside Docker) | `NEXT_PUBLIC_BACKEND_URL` (from the browser) |
| Cookie | copied by hand from the incoming request | sent by the browser (`credentials: 'include'`) |

For uploads, `Content-Type` is not set, so the browser adds the multipart boundary. `jsonOrThrow` turns an HTTP error into an exception, so an error body is never read as a page of posts (bug B4).

**Infinite scroll:** `Feed` renders page 1 on the server. `InfiniteFeed` uses `useInfiniteQuery` with the key `["posts", user, feed, communityId, algo]` and the server's `nextCursor`.

## 5. The database

`apps/backend/prisma/schema.prisma` has **25 models**. The ERD in the thesis (Figure 11) shows 23: it leaves out `Account` and `Session`, which no code reads.

| Group | Models |
|---|---|
| Users | `User`, `Account`, `Session`, `VerificationToken`, `Follow`, `Block` |
| Posts | `Post`, `PostMedia`, `Like`, `SavedPosts`, `Hashtag`, `PostTag`, `Mention`, `Report` |
| Comments | `Comment`, `CommentMedia`, `CommentLike` |
| Communities | `Community`, `CommunityMember`, `CommunityRule`, `CommunityBannedUser` |
| Messages and notifications | `Conversation`, `ConversationMember`, `Message`, `Notification` |

**Five things to know:**
1. One `Post` table holds posts, **reposts** (`rePostId`) and post replies (`parentPostId`). Comments have their own table.
2. Posts and comments are **soft-deleted** (`deletedAt`). A like or an unfollow is a **hard delete**.
3. `communityId` is empty for a post outside communities. `isApproved` is false while a community post waits.
4. `Follow` and `CommunityMember` have a `createdAt`. The as-of ranking needs it.
5. **A like, a save, a follow and a plain repost are stored once.** The database refuses a second row (a unique key on `Like`, `SavedPosts` and `Follow`, a partial unique index for plain reposts) and a self-follow. Bug T6, fixed on 2026-12-31.

**What the ranking reads:** root posts, the user's follows and memberships with their times, likes, live comments, reposts, and the blocked peers.

**Changing the schema** needs a real migration, because Docker runs `prisma migrate deploy`. The thesis added one column, `User.passwordVersion`, and the rules of point 5.

## 6. What Redis holds

| Use | Key | Life |
|---|---|---|
| Logged-out tokens | `auth:blacklist:<jti>` | until the token expires |
| Copy of the password version | `auth:pwv:<userId>` | 1 hour |
| Tries of the email code | `auth:verify-tries:<email>` | 15 minutes |
| Cached JSON: feed and search | `feed:…`, `search:…` | 10 s |
| Cached follows and communities | `graph:follows:<id>`, `graph:communities:<id>` | 300 s, deleted on change |
| Other cached JSON | trending tags, blocked peers, unread message counts | short |
| Cache version of a user | `v:user:<id>` | no limit |
| Rate limit counters; Socket.IO adapter | set by the libraries | |

`getOrSetJson` (`cache.service.ts:117`) takes a short lock, so that when an entry expires, one request rebuilds it and the others wait. `REDIS_HTTP_CACHE_ENABLED=false` turns off the JSON cache. More: [12 §4](12-platform-and-real-time.md).

## 7. "Where do I change …?"

| I want to change … | Open |
|---|---|
| the ranking formula | `packages/ranking/src/scorers.ts` (a new method needs a new id, a new offline run, and the parity test) |
| what the live feed loads | `apps/backend/src/feed/feed.service.ts:53` |
| α, β of the live feed | `feed/feed.constants.ts` (a unit test compares them with the approved run config) |
| the feed modes and the cursor | `posts/posts.service.ts:187` (`findAll`), `feed/feed.options.ts` |
| who may see a waiting post | `posts/visibility.ts` |
| a socket event | `notifications/notifications.gateway.ts` and the component that listens |
| the database | `prisma/schema.prisma`, then a migration |
| a new image host | `next.config.ts` (`images.remotePatterns`) |

## 8. Weak points: say them before you are asked

- **No unique key for the pair of a conversation** (N3), so requests at the same moment can make two threads. The open list is in `.docs/Bugs Report.md`.
- **`BannedUserGuard` is not on every route.** Its test covers writes such as posting, commenting, uploading and messaging. Some read routes, and "mark notifications as read", have only `JwtAuthGuard`. So a banned user with a valid cookie can still read through them.
- **`RolesGuard` trusts the role in the token.** The app has no route that changes a role.
- **The email code is stored as plain text** in `VerificationToken`, for 15 minutes. It is limited by the 5 tries.
- **A socket that is already open** stays open after a logout or a password reset.
- **No automatic frontend tests**, and no test of how fast a message arrives.
- **The `algo` feeds load the whole 7-day window** with no row limit, so that the pool equals the evaluation's. This works at demo size. The load test (`npm run test:load`) sends many requests at once on the 1,000-user data, but no larger data was tried.

## 9. Check it yourself

```bash
npm run test -w @breadit/backend          # unit tests
npm run test:it -w @breadit/backend       # real app on Postgres and Redis (needs db and redis up)
npm run test:load                         # many requests at once (also needs k6 and syn-W2M-M)
```

| Flow | Test file in `apps/backend/test/it/` |
|---|---|
| sessions, bans, uploads, code tries | `security-fixes.it-spec.ts` |
| socket identity and events | `socket.it-spec.ts` |
| who can see a waiting post | `visibility.it-spec.ts` |
| the `algo` feeds | `feed-algo.it-spec.ts`, `feed-default.it-spec.ts`, `feed-options.it-spec.ts` |
| community posts | `community-post.it-spec.ts` |
| like, save, repost and follow at the same moment | `toggle-race.it-spec.ts` |

## 10. Questions

1. A user resets the password on the phone. What happens to the session on the laptop, and which line of code decides it?
2. Why is the notification row saved before the push?
3. Why does the frontend have two fetch functions?
4. A user likes a post in two browser tabs at the same moment. What stops a double like, and what does each request get?
5. An admin bans a user whose browser is offline. What stops that user from posting later?

**Answers.** 1: it stops working at its next request, because its `pwv` is old (`readSession`, `session.ts`); a socket that is already open stays. 2: an offline user still finds it in the list. 3: server code runs inside the server network and must copy the cookie; browser code uses the public address and the browser sends the cookie. 4: the unique key on `Like(userId, postId)`: the insert skips a row that is there, so both get 200 and `liked: true`, and only the request that made the row sends a notification. 5: `BannedUserGuard`, which reads the database on the write routes.
