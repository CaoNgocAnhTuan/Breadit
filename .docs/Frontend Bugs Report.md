# Frontend Bugs Report

2026-12-29 · branch `test-app` · investigated at commit `d2d8cd5` · status: **round 1 is fixed and checked (11 findings), 27 are open**

All frontend problems found after the demo of 2026-12-28, where the layout broke when the window changed size and some actions felt slow. The investigation gave **35 findings: 13 High, 17 Medium, 5 Low**. The work on round 1 added 3 more (FE-F15 to FE-F17), so the list has 38.

The text of section 4 describes the bugs **before** the fixes, with the line numbers of commit `d2d8cd5`. A fixed finding has a line that starts with **Fixed**.

The IDs start with `FE-`, because [Bugs Report.md](Bugs%20Report.md) already uses R1, S1 and so on for other bugs. **FE-R** = responsive layout, **FE-S** = slow or jumping, **FE-F** = wrong behavior.

---

## 1. The short answer

- **Layout.** The three columns have fixed widths that do not fit the breakpoints where they appear. Messages and the admin pages have no narrow layout at all.
- **Slow pages.** Most of it comes from the way the demo runs. `next dev` compiles a page when it is opened. A production build opens the same pages about 10 times faster (section 5).
- **The most serious bug is FE-F1.** After a logout and a login as another user in the same tab, the window still receives the old user's private messages. This is a step of the demo.

The demo itself was not recorded. The link between these findings and what was seen that day is a conclusion, not a measurement.

## 2. All findings

**High** = visible in a demo, or it blocks a feature. **Medium** = users see it, but there is a way around. **Low** = small.
Effort: **XS** under 30 min, **S** under 2 hours, **M** half a day. The round is a proposal (section 6). **Status** is "fixed" with the commit, or open. The last column is for your decision on the open ones.

| ID | Problem | Level | Effort | Round | Status | Decision |
|---|---|---|---|---|---|---|
| FE-R1 | Right column cut off at 988–1077 px | High | S | 1 | **fixed** `cee7fb7`, `f8ee83d` | – |
| FE-R2 | Admin cannot reach the Ban button in a narrow window | High | S | 1 | **fixed** `4510d54` | – |
| FE-R3 | Messages has no narrow layout | High | S–M | 1 | **fixed** `f898824`, `f8ee83d` | – |
| FE-R4 | Account menu (Logout) partly off screen | High | S | 1 | **fixed** `cee7fb7` | – |
| FE-R5 | Right panel is gone after a visit to Messages | High | XS | 1 | **fixed** `cee7fb7`, `f8ee83d` | – |
| FE-R6 | Layout slides while the window is resized | High | XS | 1 | **fixed** `cee7fb7` | – |
| FE-R7 | Left bar items hidden in a short window | High | S | 1 | **fixed** `cee7fb7` | – |
| FE-S1 | The demo runs on the dev server | High | S | 1 | **fixed** `70790bd` | – |
| FE-F1 | Old user's private messages after an account switch | High | S | 1 | **fixed** `340e9e0` | – |
| FE-F2 | "Load older messages" repeats messages (backend) | High | XS | 1 | **fixed** `1198b7d` | – |
| FE-F3 | Message and notification badges are wrong | High | M | 2 | open | |
| FE-F4 | Endless lists stop on a tall window | High | S | 2 | open | |
| FE-F5 | Bookmarks shows 3 posts, and deleted ones too (part backend) | High | S | 2 | open | |
| FE-R8 | Search and two feed tabs missing when narrow | Medium | S | 3 | open | |
| FE-R9 | Compose window is off centre and does not close | Medium | S | 3 | open | |
| FE-R10 | Image editor too big for the window | Medium | S | 3 | open | |
| FE-R11 | Profile buttons cover the bio | Medium | S | 3 | open | |
| FE-R12 | Long words and deep replies push the page wide | Medium | S | 3 | open | |
| FE-R13 | Default avatar looks like a half circle | Medium | XS | 3 | open | |
| FE-R14 | Chat popups and drawer go off screen | Medium | S | 3 | open | |
| FE-S2 | A click gives no feedback while loading | Medium | S–M | 2 | open | |
| FE-S3 | Too many repeated requests (part backend) | Medium | XS–S | 2 | open | |
| FE-S4 | Posts jump when a picture loads | Medium | S | 3 | open | |
| FE-F6 | A like seems to vanish (part backend) | Medium | S–M | 2 | open | |
| FE-F7 | The 404 page turns the app white | Medium | XS | 3 | open | |
| FE-F8 | One failed request breaks a whole page | Medium | XS–S | 2 | open | |
| FE-F9 | Failed actions show no error | Medium | S | 2 | open | |
| FE-F10 | React errors, shown as a red "Issues" badge in dev | Medium | XS–S | 1 | **fixed** `276a6a7` | – |
| FE-F11 | Typing dots stop after a network drop | Medium | S | 3 | open | |
| FE-F12 | Old data stays after edit or delete | Medium | S | 3 | open | |
| FE-R15 | Sign-in pages stick to the left when narrow | Low | S | 3 | open | |
| FE-S5 | Default cover picture is 10 MB | Low | XS | 3 | open | |
| FE-S6 | Typing is slow in a very long thread | Low | S | 3 | open | |
| FE-F13 | Esc does not close most windows | Low | S–M | 3 | open | |
| FE-F14 | Controls that do nothing | Low | XS–S | 3 | open | |
| FE-F15 | A rare React error on a production page when the computer is busy (new) | Low | not known | 3 | open | |
| FE-F16 | ⌘ or Ctrl + Enter in the chat popup sends the message twice (new) | Medium | XS | 2 | open | |
| FE-F17 | The date on a post page can raise a React error in Docker (new) | Low | XS | 3 | open | |

## 3. How it was tested

An agent ran the demo (`npm run demo:start`) and drove real Chrome with scripts, on the dev server and on a production build. It opened the pages, popups and windows at 13 widths from 320 to 1920 px and at a height of 600 px, then resized live windows with popups open.

After that, the main session read the code behind the findings again and looked at the main screenshots. It did not repeat the browser tests.

Every finding was seen or measured in Chrome, except the parts marked **code only**, which were read in the code and not tried.

**After the fixes** (2026-12-29), the main session ran 96 checks in Chrome against the production demo, with three users: 18 widths from 320 to 1920 px, heights of 600, 650 and 720 px, live resizing, the account switch, the ban, and the steps of `scripts/demo/CHECKLIST.md`. All passed. The React check of FE-F10 also ran on the dev server, with Chrome in Vietnamese. All steps of `verify.sh` pass, with 183 integration tests (one is new, for FE-F2).

**Not tested:** Windows, Safari, Firefox, real phones, video upload, real email, Cloudinary. Windows shows a scrollbar that takes space, so there the FE-R1 range is probably about 17 px wider.

File paths below start at `apps/frontend/src/` unless they say `apps/backend`.

---

## 4. Details

### 4.1 High

**FE-R1. Right column cut off.**
- **See it:** open Home at 1024 px. The Follow buttons are cut in half. The page is 74 px too wide at 988 px, 56 at 1024 and 30 at 1077. It is also 4 px too wide at 1265.
- **Cause:** `app/(board)/BoardLayoutClient.tsx:63-83`. The columns need 68 + 12 + 600 + 32 + 350 = 1062 px, but the right column already appears at 988. With the wide left bar they need 1269 px, but it appears at 1265. A very long display name makes it worse, because `components/Recommendations.tsx` does not cut names.
- **Fix:** remove `lg:min-w-[600px]`, add `min-w-0`, let the right column shrink or appear later, cut long names.
- [Screenshot](frontend-bugs-img/fe-r1-right-column-cut-1024.png)
- **Fixed.** Home has no sideways overflow at any of the 18 widths from 320 to 1920 px. The Follow buttons are fully visible from 988 px. Long names are now cut too (code only, not tried with a long name). The row of algo tabs, which was 4 px too wide at 375 px, fits too.

**FE-R2. Admin cannot reach the Ban button.** Demo step.
- **See it:** open `/admin-console/users` as admin at 900 px or less. The Ban button is not on the screen, and the table does not scroll sideways. "Delete Post" on the reports page is gone at 1024 px or less.
- **Cause:** `overflow-hidden` around both tables (`app/admin-console/users/UserTable.tsx:63`, `app/admin-console/reports/ReportTable.tsx:43`) and a fixed 256 px sidebar (`app/admin-console/layout.tsx:20`).
- **Fix:** `overflow-x-auto`, hide the email and date columns when narrow, make the sidebar small.
- [Screenshot](frontend-bugs-img/fe-r2-admin-no-ban-720.png)
- **Fixed.** Ban and Delete Post are 100% visible at 13 widths from 375 to 1440 px. Below 1078 px the sidebar is a column of icons. Narrow windows hide the less important columns first.

**FE-R3. Messages has no narrow layout.** Demo step.
- **See it:** open a conversation below about 770 px. The thread runs off the screen, 42 px at 690 and 232 px at 500. At 375 px a click on a conversation seems to do nothing, because the thread opens outside the window.
- **Cause:** the list is always 360 px wide and never hidden (`app/(board)/messages/layout.tsx:20`). A back arrow exists in `components/MessageThread.tsx`.
- **Fix:** on a narrow window, show the list or the thread, not both.
- [Screenshot](frontend-bugs-img/fe-r3-messages-690.png)
- **Fixed.** Below 988 px, Messages shows the list or the thread, and the back arrow returns to the list. Checked at 375, 690 and 987 px. Compose on top of a thread does not change the layout behind it.

**FE-R4. Account menu partly off screen.** Demo step (Logout).
- **See it:** below 1265 px, click the three dots at the bottom left. The left part of the menu is outside the window. The "hide menu" button also covers part of the avatar, and the three dots stick into the feed.
- **Cause:** the menu opens to the left (`components/Logout.tsx:44`, `right-0`). The avatar and the button need more space than the 68 px bar has (`components/LeftBar.tsx`), and the floating button sits on the same spot (`BoardLayoutClient.tsx:27`).
- **Fix:** open the menu to the right when narrow, put the avatar above the button, move or remove the floating button.
- [Screenshot](frontend-bugs-img/fe-r4-account-menu-690.png)
- **Fixed.** The menu is inside the window at 7 widths from 320 to 1440 px, and on the admin pages. Nothing covers the avatar or the three dots.

**FE-R5. Right panel is gone after a visit to Messages.**
- **See it:** open Messages, then go back to Home. Search, suggestions and the chat button are gone until a reload or a click on the small arrow. The middle column jumps from 600 to 978 px.
- **Cause:** `BoardLayoutClient.tsx:20-22` sets `showRight` to false and never sets it back.
- **Fix:** use `showRight && !isMessages` when drawing, with no effect.
- [Screenshot](frontend-bugs-img/fe-r5-right-panel-gone.png)
- **Fixed.** After Messages the right column is back, and the middle column returns from 978 to 596 px.

**FE-R6. Layout slides while the window is resized.**
- **See it:** drag the window across 1265 px. The columns move for about 300 ms, and the page is up to about 100 px too wide during that time.
- **Cause:** `transition-all duration-300` on all three columns (`BoardLayoutClient.tsx:63,70,79`).
- **Fix:** remove it, or use it only when a toggle button is clicked.
- **Fixed.** No frame is too wide while the window moves across 1265, 1078 and 988 px (146 frames).

**FE-R7. Left bar items hidden in a short window.**
- **See it:** at 720 px height the Post button is not fully visible. At 650 px More and Post are hidden, at 600 px Profile too. Nothing shows that the bar scrolls.
- **Code only:** "Admin Console" comes after More, so it should be hidden for an admin too.
- **Cause:** `components/LeftBar.tsx:65-67`: fixed gaps, and a scroll area with a hidden scrollbar.
- **Fix:** smaller gaps in a short window, and keep Post and Admin Console outside the scroll area.
- **Fixed.** Post is fully visible at heights of 600, 650 and 720 px, and Admin Console too for an admin.

**FE-S1. The demo runs on the dev server.**
- **See it:** the first open of a page takes 0.56 s in the middle case and up to 1.58 s. On a production build it is 0.06 s and 0.12 s.
- **Cause:** `scripts/demo/demo.mjs:212` starts `npm run dev`. It warms up 8 pages, but not a conversation, a post page, a community or Compose. Warm pages were also compiled again later. The Windows guide (`docs/slides/demo-workflow.md`) uses `npm run dev` too.
- **Fix:** run the demo with `next build` and `next start`. The build works and takes about 15 s. `NEXT_PUBLIC_BACKEND_URL` must be set when it builds. The demo guides change too.
- **Fixed.** `npm run demo:start` builds the frontend first and then runs it. It takes about 25 s, or 32 s for a first build. The first open of a page now takes 50 ms in the middle case and 119 ms at most (20 pages). The Windows guide has the new commands, but nobody has tried them on Windows.

**FE-F1. Old user's private messages after an account switch.** Demo step (log out, sign in as admin).
- **See it:** sign in as user 64, log out, sign in as admin in the same tab, then send user 64 a message. The admin window opens a chat popup with that message. It also counts user 64's notifications. It happens on dev and on production.
- **Cause:** logout only changes the page (`components/Logout.tsx:24-29`). The socket (`socket.ts`) stays connected with the old login, and the saved query data is kept. The ban path in `components/Socket.tsx:41-45` does the same.
- **Fix:** on logout and on a ban, close the socket and clear the query cache, or load the page fully. Connect again after login.
- [Screenshot](frontend-bugs-img/fe-f1-old-user-dm.png)
- **Fixed.** Login, logout and a ban now load the page fully. After the switch, the tab received no event of the old user, on the sign-in page and as admin. The admin still gets their own messages. **Limit:** if the old user is still open in a **second tab**, that tab stays connected until it is reloaded.

**FE-F2. "Load older messages" repeats messages.** Backend bug.
- **See it:** open a conversation with more than 30 messages and click "Load older messages". Each click adds 1 older message and 29 repeats.
- **Cause:** `getMessages` in `apps/backend/src/messages/messages.service.ts`. `messages.reverse()` changes the list itself, so the next line takes the id of the newest message as the cursor, not the oldest.
- **Fix:** take the cursor before `reverse()`. Add a test.
- [Screenshot](frontend-bugs-img/fe-f2-older-messages-repeat.png)
- **Fixed.** A thread of 70 messages loads fully with two clicks, each message once and in order. A new integration test covers it; it failed before the fix.

**FE-F3. Badges are wrong.**
- **See it:** while user A reads a conversation, each new message in it still raises the Messages badge. Opening `/notifications`, or clicking one item there, does not lower its badge. A new conversation does not appear in an open Messages list.
- **Code only:** opening one conversation sets the Messages badge to 0, even when other conversations have unread messages.
- **Cause:** each badge keeps its own counter and adds 1 for every event (`components/MessagesBadge.tsx`, `ChatToggleButton.tsx`, `Notification.tsx`). `ConversationList.tsx` updates only the conversations it already has.
- **Fix:** keep the counts in one place (React Query), mark a message as read when its thread is open, and reload the list for an unknown conversation.
- [Screenshot](frontend-bugs-img/fe-f3-badge-while-reading.png)

**FE-F4. Endless lists stop on a tall window.**
- **See it:** open the followers page of a user with 77 followers at a height of 900 px or more. It shows 10, and there is no way to load more. A profile stops at 3 posts at 1300 px.
- **Cause:** `react-infinite-scroll-component` waits for a scroll. When the first page fits in the window, nothing can scroll (`components/UserList.tsx:54`, `ProfileTabFeed.tsx:165`).
- **Fix:** load more when the end of the list is visible (IntersectionObserver), in one shared component.
- [Screenshot](frontend-bugs-img/fe-f4-followers-stuck-1080.png)

**FE-F5. Bookmarks shows only 3 posts.** Part backend.
- **See it:** save 8 posts and open Bookmarks. It shows 3, with no way to load more. A deleted post stays in the list and opens a 404 page.
- **Cause:** `app/(board)/bookmarks/page.tsx` loads only page 1. `getSavedPosts` in `apps/backend/src/users/users.service.ts` has 3 posts per page and does not leave out deleted posts.
- **Fix:** use the endless list here too, 10 posts per page, and filter on `deletedAt`.

### 4.2 Medium: layout

**FE-R8. Search and two feed tabs missing when narrow.** Below 988 px there is no search box, no suggestions and no chat button. Below 690 px the Following and Communities tabs are hidden.
- **Cause:** the right column is hidden, `/search` has no box of its own, and the tabs are `hidden md:flex` (`app/(board)/page.tsx`).
- **Fix:** put a search box on `/search` and link it from the left bar. Let the tabs scroll sideways.

**FE-R9. Compose window.** It is 88 px too far right at 1440 px, and the left bar stays bright above it. It stays open after posting and when you click Notifications, and it ignores Esc.
- **Cause:** `app/(board)/@modal/(.)compose/post/page.tsx:10` is `absolute w-screen z-20`, there is no catch-all page in `@modal`, and `Share.tsx` does not tell the window that the post is done.
- **Fix:** `fixed inset-0` with a higher z-index, add the catch-all page, close after posting.
- [Screenshot](frontend-bugs-img/fe-r9-compose-stays-open.png)

**FE-R10. Image editor too big.** It is always 696 px wide and 796 px high. At a height of 600 px the Save button is off screen.
- **Cause:** a fixed 600 x 600 picture box plus padding (`components/ImageEditor.tsx`).
- **Fix:** limit the size to the window, let it scroll, raise the z-index.
- [Screenshot](frontend-bugs-img/fe-r10-image-editor-h600.png)

**FE-R11. Profile buttons cover the bio.** This happens at every width. The content also jumps down 137 px on each load, and the cover does not fill the column at 690–987 px.
- **Cause:** a `-5rem` margin and an avatar that is both `relative` and `absolute` (`app/(board)/[username]/page.tsx:115-154`).
- **Fix:** rebuild this block.
- [Screenshot](frontend-bugs-img/fe-r11-profile-1440.png)

**FE-R12. Long words and deep replies push the page wide.** A long word or link makes the page 364 px too wide at 768 px. A comment thread of seven levels is 101 px too wide at 375 px.
- **Cause:** no `min-w-0` or `break-words` on the text columns of `Post.tsx` and `Share.tsx` and on parts of `Comments.tsx`. Each reply level adds the same indent.
- **Fix:** add both classes, and make the indent smaller on a narrow window.
- [Screenshot](frontend-bugs-img/fe-r12-long-word-768.png)

**FE-R13. Default avatar looks like a half circle** in suggestions, comments, Connect, the admin table and the chat popup.
- **Cause:** `public/general/noAvatar.png` is 1024 x 576, not square, and these places do not use `object-cover`.
- **Fix:** a square picture, plus `object-cover`.

**FE-R14. Chat popups and drawer go off screen.** Two popups go 68 px past the left edge at 600 px. With many conversations, the top of the drawer (search and close) is off screen at a height of 720 px or less.
- **Cause:** always up to 3 popups of 320 px (`ChatPopupManager.tsx:20`), and a drawer body of up to 520 px (`ChatDrawer.tsx:239`).
- **Fix:** choose the number of popups by the window width, and the drawer height by the window height.
- [Screenshot](frontend-bugs-img/fe-r14-chat-drawer-h600.png)

### 4.3 Medium: slow or jumping

**FE-S2. A click gives no feedback while loading.** With an answer 1.5 s late, nothing on the page had changed 1 s after the click. The chat drawer also shows its "empty" text while it is still loading.
- **Cause:** there is no `loading.tsx` in the app, and the tabs show no waiting state.
- **Fix:** loading skeletons per page, and a waiting state on the tabs. `loading.tsx` does not run when only `?algo=` changes, so the tabs need their own solution.

**FE-S3. Too many repeated requests.** Part backend. The first feed page is loaded by the server and again by the browser. Going back to a feed with 16 loaded pages sends 17 requests, one after another.
- **Cause:** `QueryProvider` sets no `staleTime`, and `InfiniteFeed.tsx` has `refetchOnMount: true`. A profile page has only 3 posts (`POST_LIMIT` in `apps/backend/src/users/users.service.ts`).
- **Fix:** `staleTime` of 30–60 s, no refetch on window focus, 10 posts per page.

**FE-S4. Posts jump when a picture loads.** A 16:9 picture moved the content by 246 px.
- **Cause:** each picture first takes a 600 x 600 square (`Post.tsx:223-231`).
- **Fix:** a box with a fixed shape, or save the real size of the picture.

### 4.4 Medium: wrong behavior

**FE-F6. A like seems to vanish.** Part backend. Like a post, change the tab and come back within 10 s: the heart is empty. A second click then removes the like.
- **Cause:** a like does not clear the 10 s feed cache (`interactions.service.ts`), and `PostInteractions.tsx` copies the counts only once.
- **Fix:** update the saved feed data on a like, and read the counts from it.

**FE-F7. The 404 page turns the app white** when the computer uses a light theme. White text and icons disappear.
- **Cause:** there is no `not-found.tsx`, so Next.js shows its own page.
- **Fix:** add one.
- [Screenshot](frontend-bugs-img/fe-f7-404-white.png)

**FE-F8. One failed request breaks a whole page.** One 429 or 500 answer replaces an open thread with "Something went wrong". When comments fail to load, the page says "No comments yet".
- **Cause:** no `res.ok` check in `NotificationsFeed.tsx`, `ConversationList.tsx`, `ChatDrawer.tsx` and `MessageThread.tsx`. `Comments.tsx` ignores the error. This is the old bug B4, still there in these files.
- **Fix:** use the existing `jsonOrThrow`, and show the error.

**FE-F9. Failed actions show no error.** A message that fails is lost. After a network drop the Send button stays off. Sign-in without a network hangs on "Signing in…". Too many logins show "Invalid email or password".
- **Cause:** `handleSend` in `MessageThread.tsx` and `ChatPopup.tsx` empties the box first and has no error path. The sign-in page shows one text for every error.
- **Fix:** keep the text when sending fails, show the error, and always switch the button on again.

**FE-F10. React errors.** In dev they show as a red "Issues" badge at the bottom left, which is visible in a demo.
- **Cause:** a button inside a button in `ChatPopup.tsx`. With Chrome in Vietnamese, the browser writes dates in another format than the server (`MessageThread.tsx:23`, `UserTable.tsx:98`, `ReportTable.tsx:73`).
- **Fix:** two separate buttons, and one fixed date format.
- **Fixed.** No React error on 7 pages (3 loads each) on the dev server with Chrome in Vietnamese, and none from the chat popup. Two rarer cases stay open: FE-F15 and FE-F17.

**FE-F11. Typing dots stop after a network drop.** Messages sent during the drop do not appear in the open thread. New ones do.
- **Cause:** `hooks/useTypingIndicator.ts:21` joins the conversation room only once.
- **Fix:** join again and reload the thread on every `connect`.

**FE-F12. Old data stays after edit or delete.** After you edit a post on its own page, the old text stays. After you delete it there, you land on the 404 page. Deleting a comment does not lower the count.
- **Cause:** `EditPostModal.tsx` does not refresh the page, `PostInfo.tsx` refreshes a page that no longer exists, and `Comments.tsx` does not report the change.
- **Fix:** refresh after an edit, go back after a delete, lower the count.

### 4.5 Low

- **FE-R15.** Sign-in, sign-up, forgot and reset pages stick to the left below 988 px. At 844 x 390 the heading is cut. The buttons under a post are 16–20 px, which is small for a finger.
- **FE-S5.** "Edit profile" loads `noCover.png`: 3840 x 2160, 10 MB. Use a small file.
- **FE-S6.** Typing is fine with 30 messages. With 1,344 rows each key took about 360 ms, because `MessageThread.tsx:353-361` goes through all messages once per message. That row count came from the repeats of FE-F2.
- **FE-F13.** Edit profile, edit post, repost, report and new message ignore Esc, and the page behind most of them still scrolls. One shared window component would fix them all.
- **FE-F14.** "More" and the footer links go to Home. The GIF, poll, emoji, schedule and location icons and "Drafts" do nothing. Enter sends in the chat popup, but the full thread needs ⌘ or Ctrl + Enter. The footer links are **code only**.

### 4.6 New, found while round 1 was fixed and checked

- **FE-F15. Low.** On a production page React sometimes reports error 418 and draws the page again. The user sees no difference. It needs a busy computer: under heavy load it happened in 1 of 180 page loads on the old code and in 4 of 180 on the new code, too few to say that one is worse. React starts before the browser has read all of the HTML, and the element it complains about is a different one each time. Why Next.js allows this is not known yet.
- **FE-F16. Medium, code only.** In `ChatPopup.tsx`, `onKeyDown` has one rule for ⌘ or Ctrl + Enter and one for Enter. ⌘ + Enter matches both, so the message should be sent twice. Fix: return after the first rule.
- **FE-F17. Low, code only.** `Post.tsx` writes the full date of a post in the local time of the server. In Docker the server runs on UTC, so the browser gets another text. Fix: use `LocalTime.tsx`, made for FE-F10, for this date too.

---

## 5. Dev against production

"Dev" is `next dev`: it compiles a page when you open it. "Production" is `next build` and then `next start`: everything is compiled before. Both ran on the same M1 Mac, on `localhost`.

| Measure | Dev | Production |
|---|---|---|
| First open of a page, median of 21 pages | 563 ms | 55 ms |
| First open of a page, slowest | 1,580 ms | 121 ms |
| Second open, median | 78 ms | 27 ms |
| Change between the algo tabs, median | 108 ms | 55 ms |
| JavaScript loaded on Home | 2,621 KB | 170 KB |
| Loading one more page while scrolling, median | 138 ms | 80 ms |
| Times the page froze for 50 ms or more, over 15 scrolled pages | 12 | 0 |
| Open the chat drawer | 142 ms | 84 ms |

These numbers are from before the fixes. The layout bugs and FE-F1 were the same on both. A production build only removes the waiting.

**What is fine:** the typecheck passes, lint has 0 errors and 20 warnings, and `next build` works. Live messages, typing dots, live notifications and the ban with its automatic logout all work. The media viewer, edit post and edit profile fit at every width.

## 6. Proposed order

1. **Round 1, what a demo shows (11): done on 2026-12-29.** FE-R1 to FE-R7, FE-S1, FE-F1, FE-F2, FE-F10.
2. **Round 2, wrong in daily use (9):** FE-F3 to FE-F6, FE-F8, FE-F9, FE-F16, FE-S2, FE-S3.
3. **Round 3 (18):** the rest.

FE-F5, FE-F6 and FE-S3 also change the backend.
