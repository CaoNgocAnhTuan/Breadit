# Plan: Frontend fixes after the demo

Status: done · 2026-12-30
Design: [design.md](design.md) · Folder: `.docs/works/2026-12-29-p10-frontend-fixes/`

The work has two parts, with a stop after each one. Sonnet writes the code of a part. Then the main session (Opus) checks that part in Chrome, before the next part starts. The frontend has no tests, so its checks are the Acceptance items.

All commits go on `test-app` and are never pushed. Approving this plan approves the commits it lists, and also small fix commits for a check that fails at a stop, as long as the fix stays inside the design. Anything outside the design goes to the author first.

`docs/Report_draft.pdf`, `docs/Report_draft_2.pdf` and `.vscode/` are not part of this task and stay uncommitted.

## Steps

### Part A: round 2, wrong in daily use

- [x] 1. **Backend: Bookmarks and page sizes (FE-F5, FE-S3).** Write TC1 to TC4 in the new `saved-posts.it-spec.ts` and see them fail for the right reason. Then change `getSavedPosts` and `POST_LIMIT` in `users.service.ts` (Design: Code files; Data changes). Run the unit tests of the users service and the IT files on visibility and counts too, because the page size also changes the profile tabs. Commit, with this task folder: `fix(users): Bookmarks leaves out deleted and blocked posts, 10 posts per page (FE-F5, FE-S3)`.

- [x] 2. **Rules for loaded data (FE-S3, FE-F8).** The defaults in `QueryProvider`, with a comment that ties the 10 s to the server cache. `jsonOrThrow` in the fetch functions of `ConversationList`, `ChatDrawer`, `MessageThread` and `NotificationsFeed`. An error state with "Try again" in `Comments`, and a loading state in the drawer (Design: A). Messages keep `staleTime: 0` (FM1). Commit: `fix(frontend): loaded data stays fresh for 10 s, and a failed request keeps what is on screen (FE-S3, FE-F8)`.

- [x] 3. **One endless list (FE-F4, FE-F5).** Write `InfiniteList`, with the stop on an error (FM8). Move the six lists to it. Add `SavedFeed` and use it in Bookmarks, without repeated ids (FM9). Then remove the package `react-infinite-scroll-component`. The lock file must change only for that package (Design: D). Commit: `fix(frontend): lists load on tall windows, and Bookmarks loads every saved post (FE-F4, FE-F5)`.

- [x] 4. **Live events in one place (FE-F3, FE-F11).** Write `messageCache`, `openConversations`, `useUnread`, `useMessages` and `LiveUpdates`. Move the three badges, the conversation list, the drawer, the notification list, the thread and the popups to them, and remove the two `clear-badge` window events and the old listeners. `useTypingIndicator` joins the room again on `connect` (Design: B, first diagram; FM1 to FM4, FM18). At the end, `newMessage` and `getNotification` have one listener each. Commit: `fix(frontend): badges, lists and open threads follow live events and reconnects (FE-F3, FE-F11)`.

- [x] 5. **One message box (FE-F9, FE-F16, FE-S6).** First read the two copies of the send code and note how they differ. Write `MessageComposer` and use it in the thread and the popup. The text stays until it is sent, a lock stops double sends, and Enter is ignored while a word is being typed (FM5 to FM7). In `MessageThread`, find the "Seen" row once (Design: C). Commit: `fix(frontend): a failed message is kept, and one key press sends one message (FE-F9, FE-F16, FE-S6)`.

- [x] 6. **Likes stay (FE-F6).** Write `postCache` from the code in `PostInfo`, and use it there and in `PostInteractions`. The buttons show the props, with their own state only between the click and the answer (Design: A, second diagram; FM10). Commit: `fix(frontend): a like stays after a tab change (FE-F6)`.

- [x] 7. **Feedback after a click, and sign-in errors (FE-S2, FE-F9).** First try `useLinkStatus` on one tab in a production build. If it does not react at once, stop and report, because the design depends on it. Then add `PendingLabel` to the tabs and the three `loading.tsx` files. The skeletons have the size of the real content. The sign-in page gets its three error texts, and its button always comes back (Design: F, Code files). Commit: `fix(frontend): loading states for pages and tabs, and clear sign-in errors (FE-S2, FE-F9)`.

- [x] **Stop A.** Sonnet reports. Opus does A1 to A13. Part B starts when they pass.

### Part B: round 3

- [x] 8. **One window (FE-F13, FE-R9, FE-R10).** Write `Modal` and `useScrollLock`. `Modal` listens to `cancel` and to `close`. Move the seven windows of the design to it. Add the two slot pages that return `null`, `onDone` in `Share`, and `scroll={false}` on the Compose links. Esc in `MentionInput` closes only its list. The post menu closes on a click outside (Design: E; FM12 to FM14). Commit: `fix(frontend): windows close on Esc, fit the screen and stop the page behind (FE-F13, FE-R9, FE-R10)`.

- [x] 9. **The right state after an action (FE-F12).** Refresh after an edit, go to the feed after a delete on the post's own page, and lower the count after a comment is deleted. The count event covers both directions (Design: Code files, `PostInfo`, `EditPostModal`, `Comments`). Commit: `fix(frontend): edits, deletes and comment counts show at once (FE-F12)`.

- [x] 10. **Pictures (FE-R13, FE-S4, FE-S5).** Make the square `noAvatar.png` and `noCover.webp` from the present files with `sharp`, which is already installed, and remove `noCover.png`. Add `Avatar` and use it in the places of the design. One picture in a post gets the 16:9 box (Design: G). Commit: `fix(frontend): round default avatars, a small cover, and pictures that do not move the page (FE-R13, FE-S4, FE-S5)`.

- [x] 11. **Layout of profile, posts and chat (FE-R11, FE-R12, FE-R14).** Build the profile header again. Long words break, and deep replies use a smaller indent when narrow. The number of popups follows the window width, and the drawer follows its height (Design: Code files). Commit: `fix(frontend): profile header, long words and chat windows fit every size (FE-R11, FE-R12, FE-R14)`.

- [x] 12. **Navigation when narrow, and dead controls (FE-R8, FE-F14).** All four tabs at every width, and the search box on Explore and on `/search` below 988 px. Remove "More", the five icons, "Drafts" and the four footer links. Keep the copyright line (Design: G). Commit: `fix(frontend): search and all tabs on narrow windows, no dead controls (FE-R8, FE-F14)`.

- [x] 13. **The last small ones (FE-R15, FE-F7, FE-F17).** Centre the five sign-in pages, make the post buttons at least 24 px, add the two "not found" pages (FM16), and write the date of a post through `LocalTime`. Commit: `fix(frontend): centred sign-in pages, our own 404 page, and local post dates (FE-R15, FE-F7, FE-F17)`.

- [x] **Stop B.** Sonnet reports. Opus does A14 to A31.

### Close

- [x] 14. **Docs (Opus).** The Frontend Bugs Report (status, commit and result of each finding, and the counts), `docs/System_Architecture.md` §4.1, the Guidance Manual (12 in both languages: live events and the number of integration tests; 08 only if its text on the cache is no longer right), `scripts/demo/CHECKLIST.md` and `docs/slides/demo-workflow.md` where a step changed, and implementation plan §5 with a row and a change log line. Commit: `docs: p10-frontend-fixes in the bug report, the architecture and the manuals`.

- [x] 15. **Close the task (Opus).** Fill in Result, with the lines of the thesis that name the number of tests, for the author to decide. Commit: `docs: close p10-frontend-fixes`.

After every step: typecheck, lint (0 errors, not more than 20 warnings), and the tests that the step names.

## Tests

All IT, in the new `apps/backend/test/it/saved-posts.it-spec.ts`. They need Docker db and redis.

| ID | Covers | What it checks |
|---|---|---|
| TC1 | DW6 | A user saves 12 posts and one is deleted. The pages, read with `nextCursor` until it is `null`, give the 11 live posts, each once, newest save first |
| TC2 | DW6 | Page 1 has 10 posts and `hasMore` is true. The last page has `hasMore` false and `nextCursor` null. The counts leave the deleted post out |
| TC3 | DW6, question 3 | A saved post is hidden when its author is blocked by the user, and when its author blocked the user. After the unblock it is back |
| TC4 | FE-S3 | `GET /api/users/:username/posts` gives 10 posts on page 1 of 12, and the other 2 on page 2 |

The present tests stay green: 239 unit and 183 IT. A test that names the old page size of 3 may change, and Result says which one.

## Acceptance

Opus does these on the production demo (`npm run demo:start`), with the scripts in `checks/`. They run two at a time, because four browsers at once overloaded the computer in round 1. FE-F16 is reproduced on the old code before step 5.

**After part A**

- [x] A1 (DW1, FM1, FM3). B sends 3 messages into the thread that A has open → A's badge and list dot stay 0, with no jump. A goes to Home and back within 10 s while B sends one more → it is in the thread, once.
- [x] A2 (DW2). Two conversations with unread messages, A opens one → the badge goes from 2 to 1, and is 1 after a reload.
- [x] A3 (DW3, FM4). A clicks one of 3 unread notifications, then "mark all" → 3, 2, 0, and the same after a reload.
- [x] A4 (DW4). B starts a new conversation while A has `/messages` open → it is at the top of A's list. After A answers, A's own list shows the new text too.
- [x] A5 (DW5, FM8). Followers at 1440 x 1080 and a profile at 1440 x 1300 → all 77 followers and all posts are reached. When page 2 answers 500 → "Try again" shows, and not more than 2 requests are sent.
- [x] A6 (DW6). Bookmarks with 12 saved posts and one deleted → 11 can be reached. The deleted one is not there.
- [x] A7 (DW7). Like, change the tab, come back within 10 s → full heart and the right count. One more click → the like is gone, once.
- [x] A8 (DW8). A 429 and a 500 on one refetch of the thread, the list, the notifications, the drawer and the comments → the old content stays. With no content → an error text.
- [x] A9 (DW9, FM7). Send with the network off → the text stays, an error shows, and Send works again. Sign-in with the network off, and an 11th sign-in within a minute → the right text for each.
- [x] A10 (DW10, FM5, FM6). ⌘ + Enter, Ctrl + Enter and Enter in the popup and in the thread → one message each. Shift + Enter → a new line. Enter while a word is being composed → nothing is sent.
- [x] A11 (DW11). Every answer 1.5 s late, then a click on a page link and on an algo tab → a loading state within 200 ms.
- [x] A12 (DW12). A load of Home → the first page is requested once. Back to a feed with 16 pages within 10 s → no request.
- [x] A13 (DW28, DW29). The 96 checks of round 1, `verify.sh` and the parity test → all pass.

**After part B**

- [x] A14 (DW13). 375 px → a search box on Explore and on `/search`, and four tabs that can be reached.
- [x] A15 (DW14, FM12, FM13). Compose at 375, 690 and 1440 px → it covers the window and is centred. Esc, X, a post and a page change close it, and the feed keeps its place. Esc with the list of @mentions open → only the list closes.
- [x] A16 (DW15). Image editor, two popups, and the drawer with 12 conversations, at 375 px width and 600 px height → everything is inside or can be scrolled to.
- [x] A17 (DW16). Own and other profile at 375, 690, 988 and 1440 px → nothing covers the text, and CLS is under 0.01.
- [x] A18 (DW17). A word of 150 letters, and 7 reply levels, at 375 and 768 px → no sideways overflow.
- [x] A19 (DW18). The default avatar is a full circle in every place of the design. Both files are under 200 KB.
- [x] A20 (DW19). Four sign-in pages at 375, 768 and 844 x 390 → centred, no text cut. The post buttons are at least 24 px.
- [x] A21 (DW20). A 16:9 and a tall picture on a slow network → the content under them does not move.
- [x] A22 (DW21). A thread of 1,000 messages → a median under 50 ms per key.
- [x] A23 (DW22, FM16). `/nobody_here` and `/a/b/c` with the light theme → our own dark page with a link to Home.
- [x] A24 (DW23, FM2, FM18). The socket is cut for 5 s while B sends one message → it is in A's thread, once, and typing dots work again.
- [x] A25 (DW24). Edit a post on its page, delete a comment, delete the post → the new text, a count that is 1 lower, then the feed.
- [x] A26 (DW25, FM14). Every window closes on Esc and the page behind stays still. Two windows, close one → still locked. With visible scrollbars → no sideways jump. A click outside closes the post menu.
- [x] A27 (DW26). Every control in the left bar, the compose box and the footer does something.
- [x] A28 (DW27). The server on UTC and Chrome on Asia/Ho_Chi_Minh → no React error on a post page, and the local time.
- [x] A29 (DW28). The 96 checks of round 1, and A1 to A12 again → all pass. A check that must change because of the design is named in Result, with the reason (FM19).
- [x] A30 (DW29). `verify.sh` and the parity test → all pass, and lint has 0 errors and not more than 20 warnings.
- [x] A31. The steps of `scripts/demo/CHECKLIST.md`, once with a real pair of windows → every expected result is right.

## Result

Done 2026-12-30. Rounds 2 and 3 of the Frontend Bugs Report are fixed: 26 findings here, and 11 in round 1 before the task. Two are open: FE-F15 (out of scope) and FE-F18 (new).

**Tests.** Integration 183 → 188 (15 → 16 files, TC1 to TC4 in `saved-posts.it-spec.ts`, 5 tests, all failed first). Backend unit 239, ranking 85, eval 444, demo 22, parity 102 of 102. Typecheck passes. Lint: 0 errors, 20 warnings. The steps of `verify.sh` were run in parallel parts, not through the script. All of this ran on `851cd40`. After it only the frontend changed (`488d908`), and typecheck and lint were run again.

**Acceptance.** A1 to A31 pass, on the production demo in real Chrome. The checks that matter were run again after the last code change. Details that the item text does not say:
- A11: seven menu links and the algo tabs are dimmed within 200 ms. A click on a post or a name shows nothing until the page is there.
- A16: the drawer opens only from 988 px, so it was checked at 988 x 600, 1440 x 600 and 988 x 500, not at 375 px.
- A18: a thread shows five levels, not seven (FE-F18). The check uses the deepest level shown.
- A22: median 6 ms per key, slowest 24 ms.
- A29: 96 of 96. Two scripts changed because of the design: `extra` closes Compose with the new Close button, and `shell` looks at Profile, because "More" is removed. `a-state` now also looks at the menu for a loading state.
- A31: the checklist in two visible Chrome windows (13 of 13), and a real window from 1440 to 500 px and back on three pages, with no overflowing frame.

**Commits.** Part A: `7c9d42a` · `a14ad82` · `e17fdd7` · `851f7c3` · `97cf8f3` · `85da80a` · `1532739`. Part B: `8397937` · `7805e21` · `d2fbd0b` · `58ab0c4` · `e7146c0` · `851cd40`. After the check of part B: `488d908`. Then the docs commit and the closing commit.

**Different from the plan.**
1. **The page skeleton is removed** (the author decided on 2026-12-30). It passed at Stop A, but it made React error 418 (FE-F15) more frequent: 17 of 300 loads with six tabs open, against 0 of 300 before the task. Without it: 8 of 600. At Stop A the main session saw 7 of 120 against 3 of 120 and called it too few to judge. It should have measured more then.
2. Three more bugs in the same code were fixed: a picture pasted once was added twice, the followers list skipped page 2, and long words in message bubbles scrolled sideways.
3. Popups that do not fit are hidden, not closed, so what was typed in them stays.

**Docs updated.** `.docs/Frontend Bugs Report.md`, `docs/System_Architecture.md` §4.1, Guidance Manual 12 (en, vi), `scripts/demo/CHECKLIST.md`, `docs/slides/demo-workflow.md`, `.docs/implementation-plan.md` (row 29b, change log 1.32). Guidance Manual 08 is still right and did not change.

**Open for the author.**
1. **The thesis still says 182 integration tests in 15 files.** It is now 188 in 16. The total 1,064 becomes 1,070. Lines: `chapters/test-cases-and-demonstration.tex` 38, `chapters/appendix.tex` 70 (and a row for the new file), `drafts/08-test-cases-and-demonstration.md` 25 and 33, `drafts/10-appendix.md` 60 and 81.
2. The pictures of Chapter 8 (fig8-1 to fig8-8) show the old layout. Taking them again is a separate step.
3. Not tried: the demo on Windows, and Enter with a real Vietnamese keyboard (Telex).
4. FE-F18, and the small things in section 4.7 of the report, with the question about the default avatar picture.
