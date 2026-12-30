# Plan: Compose window, viewer, menus and feed tabs

Status: done · 2026-12-30
Design: [design.md](design.md) · Folder: `.docs/works/2026-12-30-p10-compose-format/`

The work has two parts, with a stop after each one. Sonnet writes the code of a part, and then the main session (Opus) checks it in Chrome. **At Stop A the author tries the app and says "go on" before Part 2 starts.** Part 1 can be used without Part 2.

All commits go on `test-app` and are never pushed. Approving this plan approves the commits it lists, and also small fix commits for a check that fails at a stop, or for a detail that the author asks for, as long as they stay inside the design.

The task `p10-x-layout` waits for the look of the author. Its checks run again here, so nothing of it may break. `docs/Report_draft.pdf`, `docs/Report_draft_2.pdf` and `.vscode/` are not part of this task and stay uncommitted.

## Steps

### Part 1: menus, viewer, feed tabs, load again

- [x] 1. **Before (Opus).** Take pictures of Home, Communities, the page of a post with its sort menu, and the viewer, at 1440 and 375 px. They stay outside the repo. Copy the Chrome checks of `p10-x-layout` into `checks/` of this folder.

- [x] 2. **The option `seen` (backend).** Write TC1 to TC5 and see them fail. Then read and check the option in `feed.options.ts`, next to `algo` and `asOf`, and pass it from `posts.controller.ts`. In `posts.service.ts`, `algoPage` leaves the ids out after `feedService.rank`, and the feeds in time order leave them out in the query. A request with `seen` neither reads nor writes the page cache (Design: D; F23 to F26). `packages/ranking` and `feed.service.ts` do not change. Run the parity test. Commit: `feat(feed): a request can leave out the posts that were seen`.

- [x] 3. **The two groups of communities (backend).** Write TC6 and see it fail. Then `GET /api/users/me/communities` with `joined` and `suggested` (Design: D, Code files). Commit: `feat(communities): the joined and the suggested communities of a user`.

- [x] 4. **Menus.** `Popover` and `Menu`, used by the sort of the replies, the "…" of a post and the "…" of a profile. `MentionList` out of `MentionInput`, on `Popover` (Design: A; F7, F14, F15). Commit: `fix(frontend): a menu does not make the page longer`.

- [x] 5. **The viewer and videos.** `MediaViewer` with slides, arrows, keys and the counter. `PostMediaGrid` opens it for pictures and videos. `FeedVideo` plays without sound while it is in view. The thread and the chat popup give a list with one file (Design: B; F16 to F20, F30). Commit: `feat(frontend): the viewer goes through all pictures and videos of a post`.

- [x] 6. **The tabs of Home, and Communities.** Five tabs in one row, a header on Explore, and the old address of the community feed leads to `/communities`. That page gets the posts and the list in two groups, with `CommunityRow` (Design: D; F22, F28, F29). Commit: `feat(frontend): one row of feed tabs, and Communities with its posts`.

- [x] 7. **Load again.** `seenPosts.ts`, `FeedTabs` and `InfiniteFeed`: the posts on the screen are noted, a second click and a reload leave them out, and the seen ones follow at the end. The cookie for the server, and the clean-up at sign-out and ban (Design: D; F27, F31 to F34). Commit: `feat(frontend): a second click on a tab loads posts that were not seen`.

- [x] **Stop A.** Sonnet reports. Opus does A1 to A13. The author tries the app. Part 2 starts when the checks pass and the author says go on.

### Part 2: the compose window

- [x] 8. **The stored format.** Write TC7 and see it fail. Then `lib/postText.ts`, `PostText`, and `plainText()` in the seven places (Design: C; F2, F3, F10, F11). Commit: `feat(frontend): posts show headings, quotes, lists, bold and italic`.

- [x] 9. **Line breaks (backend).** Write TC8 to TC10 and see TC8 and TC10 fail. Then `normalizeNewlines` in `limits.ts`, used first in `create` and `update` (Design: F1, F4). Commit: `fix(posts): a line break counts as one character`.

- [x] 10. **The editor.** Install the Tiptap packages of the design with exact versions, and take `timeago.js` out. `PostEditor` with the five formats and the list of names, and `FormatBar` (Design: C; F5, F7, F13). Commit: `feat(frontend): a text editor for posts`.

- [x] 11. **The window.** `Modal` can stay open (F6). `ComposeWindow` from `Share.tsx`, with the buttons for pictures and videos, the counter and the question before a text is lost. `ComposeBox` on Home and on a community page. The two compose pages use the window, and `Share.tsx` goes away (Design: C; F6, F8, F12). Commit: `feat(frontend): a compose window with pictures, videos and text format`.

- [x] 12. **Edit post.** `EditPostModal` with the same editor, loaded on the first click (Design: Code files). Commit: `feat(frontend): Edit post keeps and changes the text format`.

- [x] **Stop B.** Sonnet reports. Opus does A14 to A24. The author types with Telex and looks at the window (A25).

### Close

- [x] 13. (Left out: the author decided on 2026-12-30 that the docs are not updated in this task.) **Docs (Opus).** The docs that the design names, with the new test command in `CLAUDE.md` and a new browser tab in the demo guides. Commit: `docs: p10-compose-format in the architecture, the manuals and the demo guides`.

- [x] 14. **Close the task (Opus).** Fill in Result, with the sentences of the thesis that get wrong, the one that should be added, and the new number of tests, for the author to decide. Commit: `docs: close p10-compose-format`.

After every step: typecheck, lint (0 errors, not more than 18 warnings), and a look at the changed pages at 375 and 1440 px.

## Tests

IT tests are in `apps/backend/test/it/` and need Docker db and redis: `feed-seen.it-spec.ts` (TC1 to TC6) and `post-text.it-spec.ts` (TC8 to TC10).

| ID | Covers | Level | What it checks |
|---|---|---|---|
| TC1 | DW24, DW27, F23 | IT | For each `algo`, at one `asOf`: page 1 with the ids of page 1 as `seen` has the same posts, in the same order, as page 2 without `seen`. The pages after it follow without a gap and without a repeat |
| TC2 | DW24 | IT | For you, Following and Communities with `seen`: these posts are gone, the others keep their order on two pages |
| TC3 | F24 | unit, IT | `seen=abc`, `seen=1,,2` and 501 ids give 400. So does `seen` with Explore, a profile or one community. 500 ids work |
| TC4 | F25, F26 | IT | A post of a followee, made right after the first page was cached, is on the page with `seen` at once |
| TC5 | DW27 | IT | Without `seen` the answer is the same as before, from the cache too. The present feed tests stay as they are |
| TC6 | DW23 | IT | `joined` has the role. `suggested` has no joined and no banned community, and the order is followees inside, then members, then id. A guest gets 401 |
| TC7 | DW4, DW5, DW8, F2 | `node --test` | `scripts/post-text/post-text.test.mjs`: examples of every block and mark, typed marks, old texts, `plainText`, and 20,000 random texts that are written, read and written again with 0 differences |
| TC8 | DW10, F1 | unit, IT | 255 characters on six lines, sent with `\r\n`, are accepted and stored with `\n`. 256 give 400 |
| TC9 | DW6, F4 | IT | `**#tag**`, `> @user_name` and `# Title` in one post: one hashtag, one mention with its notification, and no hashtag from the heading |
| TC10 | DW5 | IT | The same as TC8 and TC9 for an edit |

The present tests stay green: 239 unit, 195 IT, 85 ranking, 444 eval, 22 demo and 102 parity.

## Acceptance

Opus does these on the production demo (`npm run demo:start`), at most two browsers at once, at 1440 and 375 px unless the item says something else.

**After part 1**

- [x] A1 (DW15, F14). The four menus at the end of a page, at 1440 x 783 and 375 x 600 → the page keeps its height, and the menu is inside the window. A second click on the button closes it.
- [x] A2 (DW16). The sort menu → at most 140 px high, and it sorts. Esc in the viewer closes the menu first.
- [x] A3 (DW17, DW29). A click on a picture and on a playing video, in a feed, on a profile and on a post page → the viewer opens on that file, the video goes on within one second of the same place, and the page behind does not move.
- [x] A4 (DW18, F17 to F19). A post with two pictures and two videos → arrows, keys, trackpad and touch reach all four, the counter is right, the ends have no arrow, a left video stops, and a new window size keeps the slide.
- [x] A5 (DW19, F16). ← and → in the comment box → only the cursor moves.
- [x] A6 (DW28, F18, F30). A feed with ten videos → one plays, without sound, only while it is in view. The sound button works. With "less motion" and on a sensitive post nothing plays by itself.
- [x] A7 (DW20, DW21, F22). Home at 1440, 375 and 320 px → one row with five tabs, the open one in view, no overflow. Explore has the same first 20 posts as before.
- [x] A8 (DW22, DW23, F28, F29). Communities of User 787, User 717 and User 64 → the right posts, the two groups, Join and Leave, the role for an owner, and the text for a user with none.
- [x] A9 (DW24, F26, F27). Scroll 25 posts in each of the five feeds and in Communities, let a followee post, then click the tab again → top of the page, the new post is there, none of the posts from the screen, the rest in the old order. Five fast clicks → one request.
- [x] A10 (DW25, F31 to F33). Another tab and back → the same list. Reload → unseen posts, and no old post shows for a moment. A new browser tab, and a new sign-in → the full list in the order of `npm run demo:users`.
- [x] A11 (DW26, F32). User 717, For you → the line and the seen posts under it, no post twice, never an empty page.
- [x] A12 (F21). React error 418: 600 loads with six tabs → not more than 8. 40 loads with one new browser → 0.
- [x] A13 (DW14, DW27). All Chrome checks of `p10-x-layout`, the steps of `verify.sh`, and the parity test → all pass. A check that changed because of the design is named in Result.

**After part 2**

- [x] A14 (DW1). The box on Home, the box of a community, and the Post button → the same window with the cursor in the text. From a community the post goes there.
- [x] A15 (DW2). A picture and a video chosen, one removed, then posted → only the other one is in the post. The settings of a picture work.
- [x] A16 (DW3). Each format button on a selected text, twice, and ⌘/Ctrl + B and I → on and off, and the button shows it.
- [x] A17 (DW4, DW7). One post with every format → the same look on Home, the post page, a profile and the viewer. Search, reports, waiting posts and the row above a reply show plain text.
- [x] A18 (DW5). Edit post, one word changed → the rest is the same, format included.
- [x] A19 (DW6, DW8). A bold hashtag, a mention in a quote, a name with `_`, `<script>`, and a paste from a web page → links work, nothing runs.
- [x] A20 (DW9). An old post → 99 px high as today, and the 22,212 posts of the demo show no mark.
- [x] A21 (DW10, DW11, F6, F12). The counter at 255 and 256. Esc five times in a row with a text → the text is never lost without the answer. A double click on Post → one post.
- [x] A22 (DW13). The files that Home loads → no Tiptap before the window opens. The size of the editor is written in Result.
- [x] A23. The first open of 20 pages → the median stays under 150 ms (57 ms today). The steps of `scripts/demo/CHECKLIST.md` in two real windows → every expected result is right.
- [x] A24 (DW14, DW27). A12 and A13 again on the final code → the same limits.
- [x] A25 (DW12). **The author** types Vietnamese with real Telex in the window, with and without a format → no letter is lost. The author accepts the look.

## Result

**Stop A, 2026-12-30.** The author tried the app and said go on. Part 1 is built (`9a2cf5f` to `58c3b14`) and checked by Opus. A1 to A11 and A13 pass. A12 passes in part, and the author accepted it as it is.

- **Tests:** 245 unit, 225 IT, 85 ranking, 102 parity, 22 demo, and the eval checks pass. Lint has 0 errors and 18 warnings.
- **A12:** 4 errors in 600 loads with six tabs (the limit is 8). With one new browser it is 2 in 100 loads, and the plan asks for 0 in 40. The build before this task gave 0 in 60 in the same way, so the two are too close to say that it got worse. React starts before the whole HTML is there, and the error names the left or the right bar. The page was right after each error. **Decision of the author, 2026-12-30:** this level is accepted. A24 measures it again after part 2, and a clear rise goes back to the author.
- **A13:** five old scripts were changed because the design changed: `shell`, `b-layout` and `x-a` (five tabs, and the row scrolls when it is narrow), `a-state` (a reload hides seen posts), `x-b` (the list of communities is on the second tab, and there are more posts in the test data). `a-live` failed only while a second browser used the same user.
- **Speed:** the first open of 20 pages has a median of 60 ms and a maximum of 134 ms.

**Stop B, 2026-12-30.** Part 2 is built (`831eba4` to `a58665e`) and checked by Opus. A14 to A23 pass. A24 passes, except the React error. A25 waits for the author.

- **Tests:** 246 unit, 230 IT, 85 ranking, 102 parity, 22 demo, 15 post-text, and the eval checks pass. Lint has 0 errors and 18 warnings.
- **Fixed by Opus:** after five Esc in a row the question "Discard this post?" was under the window, so the close button did nothing (`f6a05e2`).
- **A24, React error 418:** 18 errors in 600 loads (the limit is 8), and 0 in 40 with a new browser. In turns on the Chronological page, six tabs: the build before this task 25 in 360, part 1 40 in 360, the final build 29 in 360. So the rate changes with the state of the computer, and the new code is not clearly worse than the old one. The page was right after each error.
- **The trial of the format was weaker than the design says.** Its random numbers repeated after about 14,000 draws, so the "200,000 random texts" were few different ones, and it missed real errors with empty lines and single stars. They are fixed. The test in the repo has a proper generator, and a run with 300,000 texts from real random numbers has 0 differences.
- **Speed:** the first open of 20 pages has a median of 47 ms and a maximum of 139 ms. The editor is 121 KB (gzip, measured by Sonnet), and no page loads it before a window opens.
- **Old checks changed because of the new window:** `b-win`, `b-layout`, `b-media`, `b-state`, `x-b`.

**Closed, 2026-12-30.** Decisions of the author:

- Real Telex works well in the window, and the look is accepted (A25).
- The React error level of A24 is accepted as it is.
- Edit post asks "Discard your changes?" too, when a text, a picture or a video was changed (`5c5b667`, `DiscardWindow.tsx`, checked with `checks/d-c.mjs`).
- The docs are not updated in this task (step 13). So `docs/System_Architecture.md`, the Guidance Manual, `CLAUDE.md`, `scripts/demo/CHECKLIST.md` and `docs/slides/demo-workflow.md` do not describe the five tabs, the seen posts, the viewer and the compose window. `demo-workflow.md` line 162 still calls Explore a tab. It is in the left menu.

**For the author to decide in the thesis** (nothing was changed there, paths under `.docs/Thesis-Report/`):

- `chapters/implementation.tex` 116 says "The four tabs of the home page". There are five now: For you, Chronological, Engagement, Social, Following. The posts of the communities have their own page.
- `chapters/implementation.tex` 118 says the three orders are "links under the tab". They are tabs in the same row.
- One sentence to add there: the app leaves out the posts that the user has seen in the same browser tab, after the ranking, so the order of the rest does not change. A request without this option is the one that the parity test compares.
- Tests: 246 unit in 22 files (the text says 239 in 22), 230 integration in 19 files (the text says 182 in 15). The total 1,064 becomes 1,119, or 1,134 with the 15 tests of the text format. Lines: `chapters/test-cases-and-demonstration.tex` 37 and 38, `chapters/appendix.tex` 46 and 70, and the places of the total named in the plan of `p10-x-layout`.
- The pictures of Chapter 8 show the old look.
