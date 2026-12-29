# Frontend fixes after the demo

Spec status: approved · 2026-12-29
Design status: approved · 2026-12-29
Type: feature · Folder: `.docs/works/2026-12-29-p10-frontend-fixes/`

## 1. Spec

### Problem

In the demo of 2026-12-28 the layout broke when the window changed size, and some actions felt slow. The investigation of 2026-12-29 found 35 problems in the frontend, and the work on the first fixes found 3 more. They are all in [Frontend Bugs Report.md](../../Frontend%20Bugs%20Report.md) (IDs `FE-…`): what the user sees, the steps to see it, the cause in the code, the screenshots. This file does not repeat that text.

**Round 1 is done** (11 findings, below). **27 findings are open:** 3 High, 17 Medium, 7 Low.

The three High ones are the reason for this task. People meet them in normal use, on every screen size:

| ID | What is wrong today | Where |
|---|---|---|
| **FE-F3** | The message badge goes up while the user reads that same conversation. Opening one conversation sets the badge to 0, even when others are unread (code only). Opening `/notifications` does not lower its badge. A new conversation does not show in an open list. | `MessagesBadge.tsx`, `ChatToggleButton.tsx` and `Notification.tsx` each keep their own counter. `ConversationList.tsx` updates only rows it already has. |
| **FE-F4** | A list whose first page fits in the window never loads page 2. Followers stops at 10 of 77 at a height of 900 px or more. | `react-infinite-scroll-component` waits for a scroll. It is used in 6 files. |
| **FE-F5** | Bookmarks shows 3 posts of 8, with no way to load more, and a deleted post stays in the list. | `app/(board)/bookmarks/page.tsx` loads page 1 only. `UsersService.getSavedPosts` has 3 posts per page and no `deletedAt` filter. |

### Already done: round 1

Fixed on 2026-12-29, before this task existed. The author approved that plan in chat. All commits are on `test-app`, not pushed.

| ID | What changed | Main files (`apps/frontend/src/` unless said) | Commit | Measured after the fix |
|---|---|---|---|---|
| FE-R1 | The middle column can shrink. Long names are cut. The algo tabs fit. | `app/(board)/BoardLayoutClient.tsx`, `app/(board)/page.tsx`, `Recommendations.tsx`, `FollowButton.tsx` | `cee7fb7`, `f8ee83d` | Home: no sideways overflow at 18 widths, 320–1920 px (before: up to 74 px) |
| FE-R2 | The admin sidebar becomes a column of icons, and the tables drop the less important columns. | `app/admin-console/layout.tsx`, `UserTable.tsx`, `ReportTable.tsx` | `4510d54` | Ban and Delete Post 100% visible at 13 widths, 375–1440 px |
| FE-R3 | Below 988 px, Messages shows the list or the thread. | `app/(board)/messages/MessagesShell.tsx` (new), `messages/layout.tsx`, `MessageThread.tsx` | `f898824`, `f8ee83d` | The thread fits at 375, 690 and 987 px, and the back arrow works |
| FE-R4 | The account menu opens to the right. Avatar and button are stacked when narrow. | `Logout.tsx`, `LeftBar.tsx` | `cee7fb7` | The menu is inside the window at 7 widths, 320–1440 px |
| FE-R5 | The right column depends on the open page, not on a saved state. | `BoardLayoutClient.tsx` | `cee7fb7`, `f8ee83d` | The column is back after Messages, also behind Compose |
| FE-R6 | No more width animation on the columns. | `BoardLayoutClient.tsx` | `cee7fb7` | 0 too-wide frames of 146 while resizing |
| FE-R7 | The gaps of the left bar follow the window height. Post and Admin Console are outside the scroll area. | `LeftBar.tsx` | `cee7fb7` | Both 100% visible at 600, 650 and 720 px height |
| FE-S1 | The demo runs a production build. | `scripts/demo/demo.mjs`, the demo docs | `70790bd` | First open of a page: median 50 ms, max 119 ms (dev server before: 563 and 1,580 ms) |
| FE-F1 | Login, logout and a ban load the page fully. | `Logout.tsx`, `Socket.tsx`, `app/sign-in/[[...sign-in]]/page.tsx` | `340e9e0` | 0 events of the old user after the switch |
| FE-F2 | The cursor is taken before the list is reversed. | `apps/backend/src/messages/messages.service.ts`, `quick-wins.it-spec.ts` | `1198b7d` | 70 of 70 messages, each once. 1 new IT test |
| FE-F10 | No button inside a button. Message times are written in the browser only. | `ChatPopup.tsx`, `LocalTime.tsx` (new), `MessageThread.tsx`, the admin tables, 4 lists | `276a6a7` | No React error on 7 pages with Chrome in Vietnamese |

Checks after round 1: 96 checks in Chrome, 239 unit tests, 183 integration tests, 85 ranking tests, 444 eval tests and 22 demo tests, all passed.

### Scope

**In scope (26 findings):**
- **Round 2, wrong in daily use (9):** FE-F3, FE-F4, FE-F5, FE-F6, FE-F8, FE-F9, FE-F16, FE-S2, FE-S3.
- **Round 3, the rest (17):** FE-R8 to FE-R15, FE-S4, FE-S5, FE-S6, FE-F7, FE-F11, FE-F12, FE-F13, FE-F14, FE-F17.
- The docs that describe these parts: the Frontend Bugs Report, `docs/System_Architecture.md` §4.1, and Guidance Manual documents 08 and 12 in both languages where they change.

**Out of scope:**
- FE-F15 (a rare React error on a busy computer). The user sees nothing, it was there before round 1, and the cause inside Next.js is not known.
- A second open tab of a user who logged out. It stays connected until it is reloaded (the limit of FE-F1).
- The ranking, `packages/ranking`, `eval/`, the Prisma schema and every frozen value.
- Open items of `.docs/Bugs Report.md`: T6, N3, N7, N9, N10, B8, R4, R5.
- The text and the pictures of the thesis (see Open questions).
- Tests on Windows, Safari, Firefox and real phones.

### Done when

The frontend has no tests, so its checks run in Chrome on the production demo (`npm run demo:start`). Backend checks are IT tests.

**Round 2**

| # | Check | Expected result |
|---|---|---|
| DW1 | FE-F3: user A has a conversation open, user B sends 3 messages in it | A's Messages badge and the dot in the list stay at 0 |
| DW2 | FE-F3: A has unread messages in two conversations and opens one | The badge goes down by that conversation only. After a reload it shows the same number |
| DW3 | FE-F3: A clicks one unread notification, then "mark all" | The badge goes down by 1, then to 0. After a reload it shows the same number |
| DW4 | FE-F3: A has `/messages` open, B starts a new conversation with A | It appears at the top of A's list without a reload |
| DW5 | FE-F4: `/u0000000787/followers` at 1440 x 1080, and a profile at 1440 x 1300 | All 77 followers and all posts can be reached |
| DW6 | FE-F5, IT: save 12 posts, then delete one | The pages together return the 11 live posts, each once. In Chrome all 11 can be reached |
| DW7 | FE-F6: like a post, change the tab, come back within 10 s | The heart is full and the count is right. A click then removes the like once |
| DW8 | FE-F8: the server answers 429 or 500 to one refetch of a thread, the conversation list, the notifications, the chat drawer and the comments | What was on the screen stays. An empty list shows an error, not "No comments yet" |
| DW9 | FE-F9: send a message, then sign in, with the network off. Then sign in 11 times in a minute | The text of the message stays and an error shows. No button stays blocked. The 11th sign-in says "too many", not "invalid password" |
| DW10 | FE-F16: reproduce first, then press ⌘ + Enter in the chat popup | One message is sent |
| DW11 | FE-S2: the server answers 1.5 s late, click a page link and an algo tab | The page shows a loading state within 200 ms |
| DW12 | FE-S3: load Home; then go back to a feed with 16 loaded pages within 10 s | The first page is requested once, not twice. Going back sends no request |

**Round 3**

| # | Check | Expected result |
|---|---|---|
| DW13 | FE-R8: Home and `/search` at 375 px | A search box can be reached, and all four feed tabs too |
| DW14 | FE-R9: Compose at 375, 690 and 1440 px | It covers the whole window and is centred. It closes on Esc, on X, after posting and when the page changes. The feed keeps its place |
| DW15 | FE-R10, FE-R14: image editor, two chat popups and the drawer with 12 conversations, at 375 px width and at 600 px height | Everything is inside the window or can be scrolled to. Save, close and search are visible |
| DW16 | FE-R11: own and other profile at 375, 690, 988 and 1440 px | No button covers text. The cover fills the column. CLS is under 0.01 (0.022 today) |
| DW17 | FE-R12: a post with a 150-letter word, and a thread of 7 reply levels, at 375 and 768 px | No sideways overflow of the page |
| DW18 | FE-R13, FE-S5: default avatar and default cover | The avatar is a full circle everywhere. Each file is under 200 KB |
| DW19 | FE-R15: sign-in, sign-up, forgot and reset at 375, 768 and 844 x 390 | The form is centred and no text is cut. The buttons under a post are at least 24 px |
| DW20 | FE-S4: load a post with a 16:9 picture on a slow network | The content under it does not move |
| DW21 | FE-S6: type in a thread of 1,000 messages | The median time per key is under 50 ms |
| DW22 | FE-F7: open an unknown address with the light theme on | The app's own "not found" page, dark, with a link to Home |
| DW23 | FE-F11: cut the socket for 5 s while B sends a message | The message shows in A's open thread, and the typing dots work again |
| DW24 | FE-F12: edit a post on its page, delete a comment, delete the post | The new text shows, the count goes down by 1, and the user lands on the feed, not on a 404 |
| DW25 | FE-F13: Esc in each window; scroll behind it; click outside the post menu | It closes, the page behind does not move, and the menu closes |
| DW26 | FE-F14: click every item of the left bar, the compose box and the footer | No control does nothing (see question 2) |
| DW27 | FE-F17: a post page, with the server on UTC and Chrome on Asia/Ho_Chi_Minh | No React error, and the time is the local one |

**Both rounds**

| # | Check | Expected result |
|---|---|---|
| DW28 | The 96 checks of round 1 again | All pass |
| DW29 | `bash .claude/hooks/verify.sh`, and `npm run test:parity -w @breadit/backend` | All pass. Lint has 0 errors and not more than 20 warnings |

### Open questions

1. **FE-F6: may a like refresh the feed cache on the server?** The thesis says no: "A like, a repost, an edit or a new post of another user does not raise it, so a feed page can be up to 10 seconds old. We accept this for a simpler cache" (`system-analysis-and-design.tex`, line 278). *Recommendation: keep the server as it is and fix this in the browser only.* Then the sentence stays true.
2. **FE-F14: remove the controls that do nothing, or keep them?** They are "More", GIF, poll, emoji, schedule, location, "Drafts" and the four footer links. *Recommendation: remove them.* They make a demo look unfinished, and building them is not part of the thesis.
3. **FE-F5: should Bookmarks also hide the saved posts of users with a block?** `getSavedPosts` does not filter them, and `CLAUDE.md` says that every listing should. *Recommendation: yes.* It is the same query.
4. **The pictures of Chapter 8** (`fig8-1` to `fig8-8`) show the old look. The changes are small: the left bar, and the avatars after FE-R13. *Recommendation: take them again once, after round 3, as a separate step that you approve.*

## 2. Impact

**Who it affects.** Everyone who uses the app or watches a demo. The bugs of round 2 show in the demo steps for messages and notifications. `p10-defense-package` (implementation plan §5, row 30) also needs a demo, so this task should end before it.

**If we do nothing.** The round 1 fixes stay, and the demo path works. The badges stay wrong during a live demo of messages, and Followers, profiles and Bookmarks hide most of their content on a large screen.

**Code it touches.**

| Area | Findings | Note |
|---|---|---|
| Messages, badges, sockets | FE-F3, F8, F9, F11, F16, S6 | `MessageThread.tsx` and `ChatPopup.tsx` have almost the same send code. The backend routes for the counts and for "read" exist already |
| Lists and React Query | FE-F4, F5, F6, S2, S3 | `react-infinite-scroll-component` is in 6 files. `QueryProvider.tsx` sets no defaults |
| Windows on top of the page | FE-R9, R10, R14, F13 | 9 files draw their own overlay |
| Posts, comments, profile | FE-R11, R12, R13, S4, F12, F17 | layout, and the state after an action |
| Backend | FE-F5, S3 | `UsersService.getSavedPosts` and the page size `POST_LIMIT = 3` in `users.service.ts`, also used by the profile posts and the profile tabs |

**Other bugs in the same code.** T6 (double rows after two fast likes, saves or follows) stays open and can still show a user twice in Followers. FE-F8 is the old bug B4 in files it had missed. FE-F4 changes the list that V1 fixed (`ConversationList.tsx`), so V1 is checked again.

**Thesis.**
- No research question, hypothesis, frozen value (super-plan §7) or evaluation number changes. The feed order does not change, and the parity test must still pass (DW29).
- The number of integration tests goes up again. The thesis says 182 (`test-cases-and-demonstration.tex` line 38, `appendix.tex` line 70). It is 183 now and will be higher after DW6. Guidance Manual document 12 also says 182, and this task updates that one.
- The task has no row in implementation plan §5 yet. The last step adds one.

## 3. Design

The author approved the Spec without a comment on the four open questions, so the design follows the four recommendations: FE-F6 is fixed in the browser only, the controls that do nothing are removed, Bookmarks hides blocked users, and the pictures of Chapter 8 are a later step.

File paths start at `apps/frontend/src/` unless they say otherwise.

### Approach

Most of the 26 findings come from the same thing being written several times: four counters, nine overlays, six endless lists, two copies of the send code. So the design adds a few shared parts and moves the old code to them. It adds no new package and removes one.

**A. One set of rules for loaded data (FE-S3, FE-F6, FE-F8).**
- `QueryProvider` gets defaults: `staleTime` 10 s, `refetchOnWindowFocus: false`, `retry: 1`. The 10 s are not a guess. They equal the time a feed page lives in the server cache.
- This also fixes FE-F6 with no server change. A like at time t writes the new state into every loaded feed, which makes those feeds fresh until t + 10 s. The server page that does not know the like was stored before t, so it is gone by t + 10 s.
- Every fetch function uses `jsonOrThrow` (`lib/api.ts`). A failed refetch then keeps the old data, and an error shows only when there is no data.

**B. One place for live events (FE-F3, FE-F11).** A new component `LiveUpdates` in the board layout is the only listener for `newMessage`, `getNotification` and a new `connect`. It writes into the React Query cache. The badges, the conversation list, the drawer, the thread and the popup only read from there. The window events `messages:clear-badge` and `notifications:clear-badge` go away.
- The server counts **conversations** with unread messages (`MessagesService.getUnreadCount`), while the badge adds 1 per **message** today. The badge will show the server's number.
- A conversation counts as open when its thread is on the screen, or its popup is open and not minimized. A new message in an open conversation is marked as read at once.

**C. One message box (FE-F9, FE-F16, FE-S6, part of FE-F14).** `MessageComposer` holds the text, the files and the send code for the thread and the popup. Typing then redraws only this box, not the whole thread. The text stays until the server has the message. Enter sends and Shift + Enter makes a new line, in both places. ⌘ or Ctrl + Enter sends too.

**D. One endless list (FE-F4, FE-F5).** `InfiniteList` watches a small element at the end of the list with an `IntersectionObserver`. When that element is visible, it loads the next page, so a tall window simply loads more pages. It replaces `react-infinite-scroll-component` in six files, and Bookmarks uses it too.

**E. One window (FE-R9, FE-R10, FE-F13).** `Modal` is built on the browser's `<dialog>` with `showModal()`. The browser then handles Esc, makes the page behind inactive, and draws it above everything, so the z-index problems go away. A small hook stops the page behind from scrolling.

**F. Feedback after a click (FE-S2).** `loading.tsx` files show a skeleton for a page. The tabs use `useLinkStatus` from `next/link` (it is in 15.5.29), because `loading.tsx` does not run when only `?algo=` or `?feed=` changes.

> **Changed on 2026-12-30 (the author's decision).** The skeleton of the board pages is removed, because it made FE-F15 more frequent. All menu links use `useLinkStatus` instead. The skeletons of a conversation and of the admin pages stay. See Result in plan.md.

**G. Layout and small fixes (the rest of round 3).** Local changes in the files below. Notes on the ones with a choice:
- **FE-R8:** the Explore tab shows the search box (`Search.tsx`) on top below 988 px. The magnifier in the left bar already leads there. `/search` shows the box too.
- **FE-S4:** one picture gets a 16:9 box and is cut to fit, as pictures in a group are today. A click still opens the whole picture. The real size is not stored, and a schema change is out of scope.
- **FE-R13, FE-S5:** new files `noAvatar.png` (square) and `noCover.webp`, made from the present pictures. The avatar places that lack `object-cover` use a small `Avatar` component.
- **FE-F17:** `LocalTime` from round 1 also writes a full date.

**Rejected options:**

| Option | Why not |
|---|---|
| Raise `v:user` on a like, so the server cache refreshes | The thesis says a like does not do this (Spec, question 1). It would also drop the user's cached feeds on every like |
| `staleTime` of 30–60 s, as the bug report proposed | A feed would hide new posts longer than today, and 10 s is enough for FE-F6 |
| Keep `react-infinite-scroll-component` and load page 2 by hand on a tall window | Each of the six lists would need its own height check, and it breaks again after a resize |
| Our own overlay with a focus trap and z-index values | More code for what `<dialog>` does already |
| Fix the counters one by one | There are four counters and three window events. The next event would break one of them again |

### Workflow and sequence diagrams

**A new message (FE-F3, FE-F11)**

```mermaid
sequenceDiagram
    participant B as User B
    participant S as Backend
    participant L as LiveUpdates (user A)
    participant Q as React Query cache
    participant U as Badge, list, thread, popup
    B->>S: POST /api/conversations/:id/messages
    S-->>L: newMessage {conversationId, message, sender}
    L->>Q: appendMessage (skip an id that is there)
    alt the conversation is open for A
        L->>S: PATCH /api/conversations/:id/read
        S-->>L: 200
    end
    alt the conversation is in the loaded list
        L->>Q: move it to the top, new preview, unread +1 or 0
    else it is new
        L->>S: GET /api/conversations
    end
    L->>S: GET /api/conversations/unread-count
    S-->>Q: number of conversations with unread messages
    Q-->>U: draw again
    Note over L,Q: On a reconnect: reload messages, conversations and both counts
```

**A like, then another tab and back (FE-F6)**

```mermaid
sequenceDiagram
    participant U as User
    participant P as PostInteractions
    participant Q as React Query cache
    participant S as Backend
    U->>P: click the heart at time t
    P->>P: show the new state at once
    P->>S: POST /api/posts/:id/like
    S-->>P: {liked, count}
    P->>Q: updatePostInCaches (feeds, profile, hashtag, saved)
    Note over Q: these feeds are fresh until t + 10 s
    U->>Q: other tab, then back before t + 10 s
    Q-->>U: the stored feed with the full heart, no request
    U->>Q: back after t + 10 s
    Q->>S: GET /api/posts (the server page from before t is gone)
    S-->>U: a new page that has the like
```

**An endless list (FE-F4)**

```mermaid
sequenceDiagram
    participant W as Window
    participant I as InfiniteList
    participant Q as useInfiniteQuery
    I->>W: observe the end element
    loop while the end is visible, there is a next page, and nothing is loading
        W-->>I: the end is visible
        I->>Q: fetchNextPage()
        Q-->>I: new rows, observe again
    end
    alt a page fails
        Q-->>I: error
        I-->>W: "Could not load more" and a Try again button, no automatic retry
    end
```

### Failure modes

| # | What can go wrong | How we notice | How we resolve it |
|---|---|---|---|
| FM1 | A user leaves a thread, gets a message, and returns within 10 s. The stored thread is "fresh" and the message is missing. | Chrome: DW1 with a page change in between | `LiveUpdates` also writes into threads that are not on the screen, and `["messages", id]` keeps `staleTime: 0` |
| FM2 | The same message arrives twice: from the socket and from a refetch, or from the answer of the sender's own request. | Two equal rows, a React key warning | `appendMessage` skips an id that is already there |
| FM3 | The badge asks for the count before the "read" request is done, and shows 1 for a moment. | DW1: the badge jumps | For an open conversation, first wait for the PATCH, then ask for the count |
| FM4 | The notification count is cached 10 s on the server, and a new event does not refresh that cache. | The badge jumps back | A live event adds 1 in the browser only. A click takes 1 off, "mark all" sets 0, and both already raise `v:user` on the server |
| FM5 | Two fast key presses or ⌘ + Enter send one message twice. | DW10 | A `ref` lock in `MessageComposer`, set before the request. State alone is too late |
| FM6 | Vietnamese typing: Enter ends the word that is being typed, and the message leaves too early. | Try with the macOS Telex keyboard | Ignore Enter while `event.nativeEvent.isComposing` is true |
| FM7 | Text is sent, then the second of two files fails. | A sent text comes back into the box | Take each part out of the box when the server has it. Only what failed stays, with the error |
| FM8 | A failing next page starts an endless loop of requests, because the end stays visible. | The network list fills up | `InfiniteList` stops on an error and shows "Try again" |
| FM9 | A list shows the same row twice: T6 rows in the database, or a row that moved to the next page. | A React key warning | `SavedFeed` and `UserList` drop a repeated id. T6 itself stays open |
| FM10 | A like fails on the server after the heart changed. | The heart stays full, the count is wrong | The caches change only after the answer. On an error the shown state goes back, as today |
| FM11 | After a full reload within 10 s of a like, the server page is still old, and a click removes the like. | By hand | Accepted. It is the limit the thesis names, and it lasts at most 10 s |
| FM12 | Compose stays open after a page change, because Next.js keeps the last state of a slot with no match. | DW14 | `@modal/page.tsx` and `@modal/[...catchAll]/page.tsx` return `null` |
| FM13 | Esc closes the list of @mentions and the whole window with it. | Type `@u` in Compose, press Esc | `MentionInput` calls `preventDefault` when it uses the key, and the dialog then stays |
| FM14 | On Windows the page moves sideways when a window opens, because the scrollbar goes away. | Chrome with visible scrollbars | `useScrollLock` adds the width of the scrollbar as padding. It counts the open windows, so closing one of two does not unlock the page |
| FM15 | With `loading.tsx`, a missing profile or post answers with status 200, not 404, because the page has already started. | `curl` on an unknown profile | Accepted. The user still sees "not found", and the pages are behind a login. No script checks these codes on port 3000 |
| FM16 | `[...catchAll]` in the slot makes Next.js treat an address like `/a/b/c` as known. | DW22 | `(board)/not-found.tsx` and `app/not-found.tsx` both exist, and the check uses `/nobody_here` and `/a/b/c` |
| FM17 | A page of Bookmarks shifts by one when the user unsaves a post while reading. | One post is skipped until a reload | Accepted. The same is true for every page by number in the app |
| FM18 | A socket reconnects many times on a bad network, and each time reloads every loaded page of a thread. | Many requests in the network list | Only a reconnect counts, not the first connect. React Query joins equal requests that run at the same time |
| FM19 | A test of round 1 breaks, because the avatar or the left bar changes. | DW28 | The checks look for roles and names, not for sizes. If a check must change, plan.md says why |

### Code files

**New**

| File | Purpose |
|---|---|
| `lib/postCache.ts` | `updatePostInCaches(qc, postId, fn)` and `removePostFromCaches(qc, postId)` for the keys `posts`, `profile-posts`, `hashtag`, `saved-posts`, also inside a repost. The code comes from `PostInfo.tsx` |
| `lib/messageCache.ts` | `appendMessage`, `applyNewMessage(old, payload, isOpen)` for the two conversation lists, and `markConversationRead(qc, id)` |
| `lib/openConversations.ts` | `registerOpen(id): () => void` and `isOpen(id)`: which conversations are on the screen |
| `hooks/useUnread.ts` | `useUnreadMessages(): number` and `useUnreadNotifications(): number`, keys `["unread", "messages"]` and `["unread", "notifications"]` |
| `hooks/useMessages.ts` | The query of one conversation, for the thread (with server data) and the popup (without) |
| `hooks/useScrollLock.ts` | Stops the page from scrolling while a window is open |
| `components/LiveUpdates.tsx` | The one listener of section B |
| `components/MessageComposer.tsx` | Section C. Props: `conversationId`, `variant: "page" \| "popup"`, `onTyping`, `onSent`. A `ref` gives `addFiles` for paste and drop |
| `components/InfiniteList.tsx` | Section D. Props: `hasMore`, `isLoading`, `isError`, `onLoadMore`, `root?`, `end?`, `children` |
| `components/SavedFeed.tsx` | The list of Bookmarks, key `["saved-posts"]` |
| `components/Modal.tsx` | Section E. Props: `label`, `onClose`, `children`, `className?` |
| `components/Avatar.tsx` | A round picture. Props: `img`, `size`, `className?` |
| `components/PendingLabel.tsx` | The text of a tab, dimmed while its page loads |
| `app/(board)/loading.tsx`, `app/(board)/messages/[conversationId]/loading.tsx`, `app/admin-console/loading.tsx` | Skeletons |
| `app/not-found.tsx`, `app/(board)/not-found.tsx` | The "not found" page, outside and inside the three columns (FE-F7) |
| `app/(board)/@modal/page.tsx`, `app/(board)/@modal/[...catchAll]/page.tsx` | Return `null` (FM12) |
| `public/general/noCover.webp` | Under 200 KB. It replaces `noCover.png` (10 MB) |
| `checks/*.mjs` in this task folder | The Chrome checks of round 1 and of this task, so that they can run again. `playwright-core` is installed outside the repo |

**Changed**

| File | Change | Findings |
|---|---|---|
| `providers/QueryProvider.tsx` | The defaults of section A | S3, F6 |
| `components/MessagesBadge.tsx`, `ChatToggleButton.tsx`, `Notification.tsx` | Read the count from `useUnread` | F3 |
| `components/ConversationList.tsx`, `ChatDrawer.tsx` | No own listener, `jsonOrThrow`, `InfiniteList`. The drawer shows "Loading" and fits the window height | F3, F4, F8, S2, R14 |
| `components/ChatPopupManager.tsx`, `ChatPopup.tsx` | Use `useMessages` and `MessageComposer`. The number of popups follows the window width: 1 below 690 px, then 2, and 3 from 1078 px | F3, F9, F11, F16, R14 |
| `components/MessageThread.tsx` | Same parts. The "Seen" row is found once, not once per message | F3, F8, F9, F11, S6 |
| `hooks/useTypingIndicator.ts` | Joins the room again on `connect` | F11 |
| `components/NotificationsFeed.tsx` | `InfiniteList`, `jsonOrThrow`. A click marks the row at once | F3, F4, F8 |
| `components/InfiniteFeed.tsx`, `UserList.tsx`, `ProfileTabFeed.tsx`, `app/(board)/hashtag/[tag]/page.tsx` | `InfiniteList` | F4, S3 |
| `app/(board)/bookmarks/page.tsx` | Uses `SavedFeed` | F5 |
| `components/PostInteractions.tsx` | Shows the props, with its own state only between the click and the answer. Then `updatePostInCaches` | F6 |
| `components/Comments.tsx` | Shows an error with "Try again". The count event also works for a delete. Smaller indent when narrow, words can break | F8, F12, R12 |
| `components/PostInfo.tsx`, `EditPostModal.tsx` | `removePostFromCaches`. After a delete on the post's own page, go to `/`. After an edit, `router.refresh()`. The menu closes on a click outside, as in `Logout.tsx` | F12, F13 |
| `EditPostModal.tsx`, `EditProfileModal.tsx`, `QuoteRepostModal.tsx`, `NewConversationModal.tsx`, `ImageEditor.tsx`, the report window in `PostInfo.tsx`, `app/(board)/@modal/(.)compose/post/page.tsx` | Drawn inside `Modal`. The image editor fits the window and scrolls | F13, R9, R10 |
| `components/MediaViewer.tsx` | Uses `useScrollLock` | F13 |
| `components/MentionInput.tsx` | `preventDefault` on Esc when the list is open | F13 |
| `components/Share.tsx` | `onDone?: () => void`, called after a post. No dead icons, words can break | R9, R12, F14 |
| `components/LeftBar.tsx`, `RightBar.tsx` | No "More", no dead footer links. `scroll={false}` on the Compose links | R9, F14 |
| `app/(board)/page.tsx`, `app/(board)/search/page.tsx` | All four tabs at every width, `PendingLabel`, the search box when narrow | R8, S2 |
| `app/(board)/[username]/page.tsx` | The header is built again: the cover fills its box, and the name starts under the buttons | R11, S5 |
| `components/Post.tsx`, `LocalTime.tsx` | 16:9 box, words can break, the date through `LocalTime` | S4, R12, F17 |
| Places with a half avatar: `Recommendations`, `ConnectFeed`, `ProfileTabFeed`, `TypingDots`, `MentionInput`, `UserTable`, `Comments`, the chat files | Use `Avatar` | R13 |
| `app/sign-in`, `sign-up`, `forgot-password`, `reset`, `verify` pages | Centred, `min-h-screen`. Sign-in: one text for 401, one for 429, one for no network | R15, F9 |
| `public/general/noAvatar.png` | Square, under 200 KB | R13 |
| `apps/frontend/package.json`, `package-lock.json` | Without `react-infinite-scroll-component` | F4 |
| `apps/backend/src/users/users.service.ts` | `POST_LIMIT` from 3 to 10. `getSavedPosts(userId, cursor)` leaves out deleted posts and posts of blocked users (`BlockService.getAllBlockedPeerIds`), and also returns `nextCursor` | F5, S3 |
| `apps/backend/test/it/saved-posts.it-spec.ts` (new) | 12 saved, 1 deleted, 1 author with a block in each direction, the pages together, no repeat | F5 |

**Docs:** `.docs/Frontend Bugs Report.md` (status, commit and result of each finding), `docs/System_Architecture.md` §4.1, Guidance Manual 12 in `en/` and `vi/` (live events and the test count) and 08 if its text on the cache changes, `scripts/demo/CHECKLIST.md` and `docs/slides/demo-workflow.md` where a step names a removed control, implementation plan §5.

### Data, schema and cache changes

- **Schema and migrations:** none.
- **Server cache:** none. No key, time or version changes. A like still does not raise `v:user`.
- **API:** `GET /api/users/me/saved` returns 10 posts per page, not 3, and a new field `nextCursor`. `GET /api/users/:username/posts` returns 10 per page, not 3. The fields that exist stay.
- **Browser cache (React Query):** `staleTime` 10 s for all keys except `["messages", id]`, which keeps 0. New keys: `["unread", "messages"]`, `["unread", "notifications"]`, `["saved-posts"]`.
- **Checked in Chrome 159** (a small test page, 2026-12-29): `preventDefault` on the Esc key keeps a `<dialog>` open (FM13). The page behind an open dialog still scrolls, so `useScrollLock` is needed. When Esc is pressed several times, Chrome closes the dialog itself, so `Modal` must listen to `close` as well as `cancel`.
- **Not verified yet:** that `useLinkStatus` reacts within 200 ms in a production build (DW11). It is tried first in its step, before other code depends on it.
