# Plan: Frontend layout after X

Status: approved · 2026-12-30
Design: [design.md](design.md) · Folder: `.docs/works/2026-12-30-p10-x-layout/`

The work has two parts, with a stop after each one. Sonnet writes the code of a part, and then the main session (Opus) checks it in Chrome. **At Stop A the author looks at Home and says "go on" before Part B starts**, because the other pages copy its look.

The frontend has no tests, so its checks are the Acceptance items. Between the two parts the app has two styles at the same time. That is expected.

All commits go on `test-app` and are never pushed. Approving this plan approves the commits it lists, and also small fix commits for a check that fails at a stop, or for a detail of the look that the author asks for, as long as they stay inside the design. Anything outside the design goes to the author first.

`docs/Report_draft.pdf`, `docs/Report_draft_2.pdf` and `.vscode/` are not part of this task and stay uncommitted. The pictures of X stay outside the repo.

## Steps

### Part A: the rules, the frame, the post and Home

- [x] 1. **Before (Opus).** Take pictures of every board page and every window at 1440 px, and of Home, a thread and a profile at 375 px. They stay outside the repo. Copy the Chrome checks of `p10-frontend-fixes` into `checks/` of this folder. The React error was measured on the present code already: 8 of 600 loads (F10).

- [x] 2. **The size of a picture (backend).** Write TC1 to TC4 in the new `post-media.it-spec.ts` and see TC1 and TC2 fail because the size is null. Then add `saveMedia` to `uploads.service.ts` and use it in `create` and `update` of `posts.service.ts` (Design: F; F4; Code files). Commit: `feat(backend): posts store the size of their pictures`.

- [x] 3. **The rules and the shared parts.** The six text sizes, the variant `wide:` and the font. `lib/ui.ts` and `lib/format.ts`. `PageHeader`, `BackButton` and `Tabs`. The new default picture, and `Avatar` as the one place that names it (Design: A, D; F13 to F15). Nothing uses the new parts yet, except `Avatar`. Commit: `feat(frontend): one set of text sizes and shared parts for every page`.

- [x] 4. **The three columns.** The widths of `BoardLayoutClient`, without the two hide buttons. `LeftMenu` with the open page marked, the badges and the account row, and the filled icons. The right column with the search box, "Who to follow", the popular hashtags and the chat button (Design: B, C; F1, F9, F11, F16). Commit: `feat(frontend): columns, menu and right column with the proportions of X`.

- [x] 5. **The post.** The spaces, the one line with name and time, the line of the community or the repost above it, and the counts. `PostMediaGrid` with the real shape of a picture (Design: E, F; F2, F3, F12). The buttons stay at least 24 px. Commit: `feat(frontend): compact posts, and pictures in their real shape`.

- [x] 6. **Home.** `Tabs` with four equal columns, the row of the three algo links under it, and the compose box (Design: D, Code files). The search box on Explore under 988 px stays. Commit: `feat(frontend): tabs and compose box of Home`.

- [x] **Stop A.** Sonnet reports. Opus does A1 to A10, and shows the author Home before and after. Part B starts when the checks pass and the author says go on.
  - *2026-12-30, the author:* no wait at this stop. Part B follows when the checks of part A are done, and the author looks at everything at the end.
  - A7 has one open point: the profile is 1 px too wide at 320 px with the wider font. Step 8 changes this page.

### Part B: the other pages, the windows and Messages

- [x] 7. **Headers and lists.** `PageHeader` on Notifications, Bookmarks, Connect, Search, Settings, Blocked accounts, Hashtag, Followers and Following. Their rows of people and notifications get the new sizes and `Avatar`. "Mark all as read" moves into the header (Design: D, Code files). Commit: `feat(frontend): the same header and rows on every list page`.

- [x] 8. **Profile and the page of a post.** Cover, picture, buttons and `Tabs` of the profile. The page of a post with its larger text, and the sizes of the comments. The tree of replies stays (Design: Code files). Commit: `feat(frontend): profile and post page with the proportions of X`.

- [x] 9. **Communities.** The community page with cover, gray block and `Tabs`, the page About, and the list in one column (Design: Code files). Commit: `feat(frontend): community pages with the proportions of X`.

- [x] 10. **One frame for the windows.** `Window` and `Field`. Move Compose, Edit post, Edit profile, New message, the image editor, Report and Repost to them, and the form for a new community to `Field` (Design: D). What the last task fixed must stay: Esc, the scroll lock, the @mention list, the place of the feed. Commit: `feat(frontend): one frame for every window`.

- [x] 11. **The picture viewer.** `MediaViewer` on `Modal`, with the panel from 988 px (Design: G; F5 to F8). Commit: `feat(frontend): the picture viewer shows the post and its comments`.

- [ ] 12. **Messages.** The small menu, the wider list with its search, the empty page with its button, and the sizes of the thread, the drawer and the popups. `ConversationSearch` and `ConversationRow` serve the drawer and the list (Design: H). Commit: `feat(frontend): Messages with a small menu, a search box and a wider list`.

- [ ] 13. **Clean up.** No old text size, no `text-md` and no `noAvatar` in the board pages and their components. Remove `noAvatar.png` and every file and icon that nothing uses any more. Commit: `refactor(frontend): remove the old sizes and unused files`.

- [ ] **Stop B.** Sonnet reports. Opus does A11 to A23. The author looks at the pictures (A24).

### Close

- [ ] 14. **Docs (Opus).** `docs/System_Architecture.md` §4.1, `scripts/demo/CHECKLIST.md` and `docs/slides/demo-workflow.md` where a name or a place changed, the note on two of the small things in the Frontend Bugs Report §4.7 if this task fixes them, and implementation plan §5 with a row and a change log line. Commit: `docs: p10-x-layout in the architecture and the demo guides`.

- [ ] 15. **Close the task (Opus).** Fill in Result, with the lines of the thesis that this task makes wrong and the new number of tests, for the author to decide. Commit: `docs: close p10-x-layout`.

After every step: typecheck, lint (0 errors, not more than 20 warnings), and a look at the changed pages at 375 and 1440 px.

## Tests

All IT, in the new `apps/backend/test/it/post-media.it-spec.ts`. They need Docker db and redis. The pictures are made in the test with `sharp`.

| ID | Covers | What it checks |
|---|---|---|
| TC1 | DW13, F4 | A post with a picture of 1600 x 900: the answer and `GET /api/posts/:id` have the size of the saved file. `original` and `wide` give 600 x 338, `square` gives 600 x 600 |
| TC2 | DW13 | An edit that adds a picture of 600 x 1600 stores 600 x 1600. The size of the old picture does not change |
| TC3 | DW13, F2 | A post with a video is created, and its size is null |
| TC4 | F4 | A file that says it is a picture but is not still gives 400, and no post is made |

The mock in `posts.service.spec.ts` gets the new function. The present tests stay green: 239 unit, 188 IT, 85 ranking, 444 eval, 22 demo and 102 parity.

## Acceptance

Opus does these on the production demo (`npm run demo:start`), at most two browsers at once. Sizes are measured in the page and may differ by 2 px (5 px on Messages).

**After part A**

- [x] A1 (DW1, F1). Home at 1440, 1265, 1264, 1078, 1077, 988, 987 and 690 px → the widths of the table in Design B. The logo is at the same place on Home and on Messages.
- [x] A2 (DW2, F9, F11). The menu at 1440 px → 50 px between items, text 20 px, icons 26 px, Post as wide as the menu and 52 px high. The right item is bold with `aria-current="page"` on all 7 places of the menu, and stays marked behind Compose. As admin at heights of 600, 650 and 720 px → Post, Admin Console and Logout can be used.
- [x] A3 (DW3). Home → one row of 53 px with four equal tabs. The three algo links work and can be reached at 375 and 1440 px.
- [x] A4 (DW4, F12). A post with one line → not higher than 100 px, 8 px from avatar to text, one line of 1 px between posts, no "0". A community post, a repost, a very long name and an edited post → nothing breaks. The buttons are at least 24 px and have a label with the number.
- [x] A5 (DW13, F2, F3). A wide, a square and a tall picture (600 x 1600), a picture with no size, a video, and two pictures, on a slow network → each single picture keeps its shape, no box is higher than 510 px, and the text under it does not move.
- [x] A6 (DW1, F16). The right column → "Who to follow" shows. The hashtag box is not there without hashtags, and is there after two posts with one. Two popups are open → the chat button can still be clicked.
- [ ] A7 (DW8, F13). Home, a post page and a profile at 18 widths from 320 to 1920 px, and again with a wider font → no sideways overflow.
- [x] A8 (F10). The React error: 600 loads with six tabs → not more than 8. 40 loads with one new browser → 0.
- [x] A9 (DW9). The checks `shell`, `extra`, `account`, `a-live`, `a-lists`, `a-state` and `a-send` of the last task → all pass, or the check changed because of the Spec and Result names it (F17).
- [ ] A10 (DW10). The steps of `verify.sh` and the parity test → all pass.

**After part B**

- [ ] A11 (DW6, F15). The header on every page with a header → 53 px, title 20 px bold, on top after a scroll. The back arrow goes back inside the app, and to the given page after a direct load.
- [ ] A12. Own and other profile, and the page of a post, at 375, 690, 988 and 1440 px → the sizes of the Spec at 1440, nothing covers the text, layout shift under 0.01.
- [ ] A13 (DW14). The community page → cover 598 x 239, two equal tabs of 53 px. Join, Leave, Manage and the page About work. The list has one community per row.
- [ ] A14 (DW11). Compose, Edit post, Edit profile and New message → 600 px wide with the same frame. Report and Repost → 400 px. All close on Esc, on the button and on a page change, and fit 375 x 600.
- [ ] A15 (DW12, F5 to F8). The viewer at 1440 and 375 px → the whole picture, with the panel only at 1440. A like, a reply and a report work in the panel, and the page behind has the new numbers. Esc closes only the @mention list first. A link in the panel closes the viewer. The panel asks for nothing before the first click.
- [ ] A16 (DW5). Messages at 1440 px → 68, 415 and 770 px. The search finds a person and a message, and opens the thread. The empty page opens "New message". At 375, 690 and 987 px the list or the thread shows, as before.
- [ ] A17 (DW7, F14). The code of the board pages → at most 7 text sizes, all from the design. No `text-md` and no `noAvatar`.
- [ ] A18 (DW8, F13). Every board page at 18 widths from 320 to 1920 px, and at 600 px height, once more with a wider font → no sideways overflow.
- [ ] A19 (DW9). All Chrome checks of the last task → all pass. Changed checks are named in Result with the reason.
- [ ] A20 (DW10). The steps of `verify.sh` and the parity test → all pass, lint with 0 errors and not more than 20 warnings.
- [ ] A21 (F10). A8 again on the final code → the same limits.
- [ ] A22. The first open of 20 pages → the median stays under 150 ms (64 ms today).
- [ ] A23. The steps of `scripts/demo/CHECKLIST.md` in two real windows, and one real window dragged from 1440 to 500 px and back → every expected result is right.
- [ ] A24 (DW15). The pictures of every page before and after, next to X → the author accepts the look.

## Result

Not started.
