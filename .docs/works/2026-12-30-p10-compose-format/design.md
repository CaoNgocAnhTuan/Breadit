# Compose window, viewer, menus and feed tabs

Spec status: approved · 2026-12-30
Design status: approved · 2026-12-30
Type: feature · Folder: `.docs/works/2026-12-30-p10-compose-format/`

## 1. Spec

### Problem

On 2026-12-30 the author looked at the new layout (`p10-x-layout`) and asked for two things. The first one, full icons for a like and a bookmark, is done (`1b32b53`). The second one is this task: **the place where a user writes a post should open a window, and in that window the user picks pictures and videos and formats the text** (heading, quote, bold, normal, italic).

What we have today:

| Part | Today | Where |
|---|---|---|
| The box on Home and on a community page | A field of one line inside the page. A click types there, and no window opens. A post cannot have a second line. | `Share.tsx` (`MentionInput` with `variant="input"`) |
| The window "New post" | It opens only from the Post button of the menu. It holds the same field of one line and one icon for pictures and videos. | `@modal/(.)compose/post/page.tsx`, `Window.tsx` |
| Text format | None. The text is plain, and only `@mention` and `#hashtag` become links. | `RichText.tsx` |
| Line breaks | They are stored, but a post does not show them. | `Post.tsx` |
| Edit post | A plain text field. | `EditPostModal.tsx` |

A post is stored as plain text in `Post.desc`, at most 255 characters (`POST_DESC_MAX` in `common/limits.ts`, the same as the column `VarChar(255)`). The backend finds hashtags and mentions in this text when a post is written or changed (`posts.service.ts`).

### Scope

**In scope:**
- A click on the compose box of Home, or of a community page, opens the window. The Post button of the menu opens the same window.
- The window: a text area of several lines, a row of buttons for pictures, videos and format, previews of the chosen files, a counter, and the Post button.
- The formats of question 2. They show in every feed, on the page of a post, in the picture viewer and in Edit post.
- `@mention` with its list, `#hashtag`, up to 10 files, and the settings of a picture (shape, sensitive) work as today.
- Places that show a post in one or two lines (search, reports, waiting posts, the post above a reply on a profile) show the text without format marks.

**Out of scope:**
- Format in comments, messages, bios and the text of a quote repost.
- Links with their own text, tables, colors, fonts, pictures between two paragraphs, drafts on the server.
- The ranking, `eval/` and every frozen value. The ranking code never reads the text of a post. (Added later: the option `seen` leaves posts out after the ranking, see DW24 and DW27.)
- The acceptance of `p10-x-layout`. That task stays open until the author accepts the look.

### Done when

Checked in Chrome on the demo, at 1440 and 375 px, unless the row says something else.

| # | Check | Expected result |
|---|---|---|
| DW1 | Click the compose box on Home, on a community page, and the Post button | The same window opens with the cursor in the text. From a community page the post goes to that community |
| DW2 | Choose a picture and a video in the window, remove one, and post | Both show as previews in the window. Only what is left is in the post |
| DW3 | Use each format button on a selected text, and press it again | The format goes on and off. The button shows when it is on. ⌘/Ctrl + B and I work for bold and italic |
| DW4 | Post a text with a heading, a quote, bold, italic and an empty line | Home, the page of the post, a profile and the viewer show the same format as the window |
| DW5 | Open Edit post on that post, change one word and save | The format is there in the window, and nothing else changed |
| DW6 | A bold `#hashtag`, an `@mention` in a quote, a user name with `_` in it | The links work, the hashtag page finds the post, and the user is told |
| DW7 | The same post in search, reports, waiting posts, and above a reply on a profile | Plain text, with no format marks |
| DW8 | A text with `<script>`, `<b>` and a single `*` | It shows as it was typed. Nothing runs |
| DW9 | An old post without format, and the 22,212 posts of the demo | They look the same as today. A post with one line is still not higher than 100 px |
| DW10 | A text at the limit, and one character more | The counter shows what is left. Over the limit Post is off, and the backend answers 400 |
| DW11 | Close the window with a text inside (Esc, the close button) | The window asks before the text is lost (question 5) |
| DW12 | Type Vietnamese with Telex, with and without a format on, by hand | No letter is lost or doubled |
| DW13 | First load of Home, before and after | The editor is not part of it. It loads when the window opens |
| DW14 | The Chrome checks of `p10-x-layout`, `verify.sh` and `npm run test:parity -w @breadit/backend` | All pass. A check that uses the old field on Home is changed, and Result says why |

### Added by the author on 2026-12-30, after the approval

While trying the new layout, the author found more things and asked to fix them in this task.

**Menus that make the page longer.** The menu "Sort replies" opens inside the page. On a post with a video at 1440 x 783 px the page grows by **188 px**, and the lines of the middle column end above the menu. The menu is also large: 288 x 257 px for three choices (`SortDropdown` in `Comments.tsx`). The list of `@mention` has the same fault (34 px). The "…" menus of a post and of a profile are built the same way.

**No quick look at the pictures and videos of a post.** A click on a picture opens the viewer, but it shows only this one picture, with no way to the next one. A video does not open there at all (`PostMediaGrid.tsx` gives the click to pictures only). So the user must go to the page of the post.

**The feeds are spread over too many buttons.** Home has four tabs, a second row with three links, and Explore and Communities are in the menu at the left as well. The author asked for this:

- **One row on Home:** For you, Chronological, Engagement, Social, Following. The second row goes away.
- **No tab Explore.** Its score is the one of Engagement. It stays in the menu, because the thesis uses it: BL2 is "the score of today's Explore feed", FR20 and FR22 describe it, and Chapter 8 and the demo show it.
- **No tab Communities.** Communities in the menu opens the posts of the joined communities. A second tab there shows the communities themselves, in two groups: joined and suggested. Today that page shows the first 20 of all communities, in no order, and does not say which ones the user has joined.

**A feed cannot be made new.** A click on the open tab does nothing. The author wants a second click to load the feed again, without the posts that were shown already.

| # | Check | Expected result |
|---|---|---|
| DW15 | Open each of these at the end of a page, at 1440 x 783 and 375 x 600: sort of replies, "…" of a post, "…" of a profile, the `@mention` list | The height of the page does not change. The menu is completely inside the window, above its button when there is no room below |
| DW16 | The sort menu | One line for each choice, not higher than 140 px. It closes on Esc, on a click outside and after a choice. In the viewer, Esc closes only the menu |
| DW17 | Click a picture or a video in a feed, on a profile and on the page of a post | The viewer opens on that one, with the post and its comments beside it from 988 px. The page behind stays where it is |
| DW18 | A post with two pictures and two videos in the viewer | Arrow buttons, the keys ← and →, a trackpad and a finger go through all four. It shows "2 / 4". There is no arrow past the first and the last. A video stops when it is left |
| DW19 | ← and → while typing in the comment box of the viewer | They move the cursor, not the pictures |
| DW20 | Home at 1440 px, and Explore in the menu | One row with five equal tabs, and no second row. Explore opens from the menu with its own header, with the same posts in the same order as today, and the search box under 988 px |
| DW21 | Home at 375 and 320 px | The row of tabs scrolls sideways, and the open tab is in view. The page does not overflow |
| DW22 | Communities in the menu | The posts of the joined communities, newest first, the same as `/?feed=communities` today. The old address leads there |
| DW23 | The tab "Communities" on that page | "Joined" and "Suggested". Each row has a button that joins or leaves, and the server confirms it. A user with no community gets a text and a way to this tab |
| DW24 | Scroll a feed, then click its tab again (each of the five tabs, and the posts of Communities) | The page goes to the top. The posts that were on the screen are gone, new posts are there, and the others keep their order |
| DW25 | Then open another tab of Home and come back. After that, reload the page | Coming back shows the list as the user left it. The reload hides the posts that were seen, like a second click. A new browser tab, or a new sign-in, starts with the full list in the normal order |
| DW26 | Go on until no unseen post is left (For you of User 717 has only 6 posts) | A line "You have seen the posts below", and under it the seen posts in the normal order. The page is never empty because of this, and no post shows twice |
| DW27 | `npm run test:parity -w @breadit/backend` | 102 of 102. A request without the new option gives the same answer as before |
| DW28 | Scroll a feed with three videos, without a click | A video plays without sound when at least half of it is on the screen, and stops when it leaves. Only one plays at a time. A button on the video turns the sound on and off |
| DW29 | Click a video that plays in the feed | The viewer opens and goes on from the same second, with sound and controls. The one in the feed stops |

### Open questions

Each one has a proposal. If you agree with all of them, just approve.

1. **Does the user see the format while typing?** Proposal: yes, as in Word: bold text looks bold in the window. It needs a new library, because a good text editor is hard to write, most of all for Telex. I propose Tiptap (free, MIT license, and it allows React 19). The other way needs no library: the user types marks like `**bold**`, the buttons add them, and a preview shows the result. It is simpler, but it looks less finished.
2. **Which formats?** Proposal: heading (one size), quote, bold, italic, and a list with dots. "Normal" is a button that takes the format away.
3. **How long can a post be?** Proposal: 255 characters stay, and the format marks count too. Nothing in the database changes. The other way is 1,000 characters, like a comment. It needs a migration of `Post.desc`, a "Show more" in the feed, and one line of the thesis (`implementation.tex` 48 says 19 migrations).
4. **The box on Home.** Proposal: it stays where it is and looks the same, but a click opens the window, and nobody types in the page any more. The picture icon of the box opens the window too.
5. **A text that is not posted.** Today Esc closes the window and the text is lost. Proposal: the window asks "Discard this post?" when there is a text or a file in it.

6. **A click on the text of a post** (new, with the additions above). Proposal: it still goes to the page of the post, as on X. Only pictures and videos open the viewer. The other way is that every click on a post opens it in a window.

7. **How long is a seen post hidden?** (new) **Decided by the author on 2026-12-30:** also after a reload, until the browser tab is closed or the user signs out. There is no button "Show all again": when the unseen posts end, the seen ones follow.

## 2. Impact

**Users.** Writing a post gets one more click on Home, and in return there is room for a longer text, files and format. Old posts do not change. If we do nothing, posts stay plain text on one line.

**The thesis.** No research question, hypothesis, frozen value or evaluation number changes. The feed order does not change. With the proposal of question 3 the database does not change either. The number of integration tests grows again (195 today), so the lines that say 182 should be corrected once, after this task. The same is true for the pictures of Chapter 8. Two sentences of `implementation.tex` get wrong: line 116, "The four tabs of the home page", and line 118, the three orders "as links under the tab". FR20 to FR23 stay right. The author corrects them, or approves the correction, after this task. The thesis should also say in one sentence that the app hides posts that were seen in the same browser tab, after the ranking. The evaluation has no such step.

**Code areas.**
- The window and the box: `Share.tsx`, `Window.tsx`, the two compose pages, `c/[slug]/page.tsx`, `EditPostModal.tsx`, `MentionInput.tsx`.
- Showing a post: `RichText.tsx`, `Post.tsx`, `ProfileTabFeed.tsx`.
- Plain text: `Search.tsx`, `search/page.tsx`, `PendingPostsBanner.tsx`, `CommunityAboutAdmin.tsx`, `ReportTable.tsx`.
- Backend: finding hashtags and mentions in `posts.service.ts`, and the search in `search.service.ts` and `users.service.ts`.

**Risks.**
- A `#` can mean a heading or a hashtag, and `_` is part of user names and hashtags, so the marks must not use them in a way that mixes them up.
- The search looks at the stored text. A search for "good morning" does not find "good **morning**" if the marks are stored inside it.
- Comments use `RichText.tsx` too, and a comment must not get format by accident.
- Typing with Telex was never tried by hand, in the old field either.

**What was checked.** No post in the demo data (22,212) or in the dev data (930) has a `*`, a line that starts like a heading or a quote, or a line break. The longest dev post has 255 characters. The version and the license of Tiptap come from the npm registry. **Not checked:** its size, and how it behaves with Telex.

**Size and time.** It is one feature with a new part (the editor) and a small change in many places. It comes before `p10-defense-package` (row 30), because the slides use pictures of the app. It has no row in the implementation plan yet.

## 3. Design

### Approach

The work has four parts that do not need each other: **A** menus, **B** the viewer, **C** writing and showing formatted text, **D** the feed tabs. They are built in the order A, B, D, C, with a stop after D, so the author can look before the largest part.

**A. Menus in the top layer.** The browser has a layer above the page for such things (the attribute `popover`). What is in it cannot make the page longer and cannot be cut by a scrolling box, and Esc closes it before the window under it. A new part `Popover` puts it next to its button: below, or above when there is no room, and always inside the window. It closes when the page scrolls. `Menu` is the button and its list on top of it. The sort menu becomes three lines without the descriptions.

**B. The viewer goes through all files of a post.** `MediaViewer` gets the list of files and the place to start. The files are slides in one row that scrolls sideways and stops at each slide (CSS scroll snap). So a finger and a trackpad work without code of ours, and the arrow buttons and keys only scroll the same row. **A video plays in the feed too**, as on X: without sound, when at least half of it is on the screen, and only one at a time. It has a sound button and no other control, because a click anywhere else opens the viewer, as for a picture. The viewer goes on from the same second, with sound and with the controls of the browser. A user who has asked the computer for less motion, and a sensitive post, get the first picture with a play sign, and nothing plays by itself.

**C. Formatted text.**

- **Storage.** `Post.desc` stays plain text, with a few marks. No column, no HTML. Each line is a block, and marks inside a line switch a format on and off:

| Block or mark | Stored as | Example |
|---|---|---|
| Heading | `# ` at the start of the line | `# Exam week` |
| Quote | `> ` | `> Read more` |
| List | `- ` | `- milk` |
| Bold, italic | `**` and `*`, on and off | `**now** and *here*` |
| A mark that was typed as text | `\` before it | `2 \* 3` |

  A `*` with a space on both sides, or one without a partner in its line, is text. `_` has no meaning, because user names and hashtags use it. `#tag` has no space, so it is never a heading.
- **One file knows the marks:** `lib/postText.ts` reads and writes them. Everything else works with blocks.
- **Showing.** `PostText` draws the blocks as React elements, never as HTML from the text. Inside a line it uses `RichText` of today, so mentions and hashtags stay the same. A text without marks and line breaks gives the same elements as today. Comments keep using `RichText` alone.
- **Writing.** `PostEditor` is Tiptap with our five formats only. Tiptap is loaded when a window opens (119 KB compressed, measured), never with a page.
- **The window.** `ComposeWindow` takes the logic of `Share.tsx` (files, media settings, sending). `ComposeBox` is the row on Home and on a community page that opens it. `EditPostModal` uses the same editor.

**D. The feed tabs.**

- **Home.** `app/(board)/page.tsx` has one `Tabs` row with five links: `/`, `/?algo=chrono`, `/?algo=engagement`, `/?algo=social`, `/?feed=following`. The addresses do not change. `/?feed=explore` stays too and shows `PageHeader` with the title "Explore" in place of the tabs.
- **Communities.** `/communities` shows the feed `communities` of today, and `/communities?view=list` the two groups. `/?feed=communities` leads to the first one. **Suggested** means: not joined, not banned, first the communities with most people that the user follows, then the ones with most members, at most 20. This is a plain sort for a list. It is not part of the ranking of the thesis.
- **Load again.** The browser remembers which posts of the open feed were on the screen (at least half of the post). A second click on the tab asks for the first page with these ids in a new option, `seen`. The backend ranks as always and then **leaves these posts out**. So the score, the pool and the order of the rest do not change.
- **How long it remembers.** Each feed has its own memory, so a post seen in Engagement still shows in Social, and the three can be compared. The memory is in `sessionStorage`, for each user and feed: it stays after a reload, and it is gone with the browser tab or at sign-out. Another tab of Home and back keeps the list as it was.
- **After the last unseen post** the list goes on with the seen ones, under the line "You have seen the posts below". So nothing is lost and no button is needed. There are enough posts before that: the pool of the three `algo` feeds has 2,000 for each demo user, which is 200 pages.
- **The first look at a feed in a new browser tab is always the order that the thesis measures.** The presenter opens a new tab to show the same first ten posts again. `CHECKLIST.md` and the demo guide will say so.
- **No flash after a reload.** The server draws the first page, and it does not know the memory. So a small cookie names the feeds that have one. For these the server sends no posts, and the browser loads the right list.

**Rejected options:**

| Option | Why not |
|---|---|
| Hide the posts that were loaded, not only the ones on the screen | The next page loads early, 200 px before the end. The user would lose posts that they never saw |
| Keep "seen" in the database for ever | A new table, and then nobody can see the feed that the thesis measured |
| Forget at every reload | Rejected by the author: a reload should bring new posts, as on X |
| A button "Show all again" | Not needed when the seen posts follow the unseen ones |
| Filter only in the browser | After 100 posts it must load 10 pages to find one new post |
| Remove Explore completely | It is the baseline of the thesis (BL2, FR20, FR22, a figure of Chapter 8) |
| Store HTML | The backend must clean it, and one mistake runs a script of another user |
| Store the JSON of the editor in a new column | A migration, two copies of the text, and old posts need a second way |
| A Markdown package for showing | It does more than we need (links, tables, HTML), and `#`, `_` and mentions clash with it |
| Only close the big gap: `overflow: hidden` around the menu | It cuts the menu instead of moving it |
| A package for menus (Floating UI, Radix) | One more package for about 40 lines, and the browser does the hard part |
| The viewer as its own address | It needs one more slot page in `@modal`, where windows got stuck before (rejected in `p10-x-layout` too) |

### Workflow and sequence diagrams

**Write a post with format**

```mermaid
sequenceDiagram
    participant U as User
    participant B as ComposeBox
    participant W as ComposeWindow (loaded now)
    participant E as PostEditor
    participant P as PostsService
    participant D as Postgres
    U->>B: click the box, or Post in the menu
    B->>W: open (community id and name, if any)
    U->>E: type, press Bold, pick files
    E-->>W: text with marks, length
    W-->>U: counter, Post is off above 255
    U->>W: Post
    W->>P: POST /api/posts (desc, files, communityId)
    P->>P: line breaks to \n, then the length check
    P->>D: Post, hashtags, mentions (as today)
    D-->>W: 201
    W-->>U: closes, the feed loads again
    Note over U,W: Esc or close with something inside: "Discard this post?"
```

**Look at the files of a post**

```mermaid
sequenceDiagram
    participant U as User
    participant G as PostMediaGrid
    participant V as MediaViewer (on Modal)
    participant C as ViewerPanel
    U->>G: click the second picture
    G->>V: files of the post, start = 1
    V-->>U: slide 2 of 4, arrows
    V->>C: post and comments (from 988 px, as today)
    U->>V: swipe, arrow button, or the key →
    V->>V: scroll to slide 3, stop the video of slide 2
    V-->>U: "3 / 4"
    U->>V: Esc or close
    V-->>G: closed, the feed did not move
```

**Load a feed again**

```mermaid
sequenceDiagram
    participant U as User
    participant T as FeedTabs
    participant F as InfiniteFeed
    participant P as PostsService
    participant R as FeedService (ranking package)
    U->>F: scroll (posts on the screen are noted)
    U->>T: click the open tab again
    T->>F: load again
    F->>P: GET /api/posts?algo=social&cursor=1&seen=19479,19445,...
    P->>R: rank(user, algo, now), as always
    R-->>P: the whole ranked pool
    P->>P: leave out the seen ids, then take 10
    P-->>F: 10 posts, next cursor
    F-->>U: top of the page, new list
    Note over F,P: later pages of this list send the same seen ids
```

### Failure modes

| # | What can go wrong | How we notice | How we resolve it |
|---|---|---|---|
| F1 | The browser sends each line break as two characters (`\r\n`) in a form. Measured in Chrome. A post of 255 with five lines would be refused with 400. | IT test with 255 characters on six lines | The backend turns `\r\n` into `\n` before the check, in `create` and `update` |
| F2 | A typed `*` or `# ` turns into a format, or a format is lost after Edit. | 200,000 random texts: write, read, write again. 0 differences in the trial | The editor always writes a typed mark with `\` before it. The same test stays in the repo |
| F3 | Text of another user runs a script. | A post with `<script>` and one pasted from a web page with `onerror` | React writes text, never HTML. The editor drops what it does not know. No link has its own address |
| F4 | A hashtag or mention is not found inside a format, or a user name with `_` breaks. | IT test: `**#tag**`, `> @user_name` | The backend reads the stored text with today's patterns. `*`, `>` and spaces end a name. `_` is not a mark |
| F5 | Vietnamese typing loses letters. | Both kinds of input method were simulated, with and without bold: all right | The author types with real Telex before the task closes (DW12) |
| F6 | Esc closes the window while the text is still there. `Modal` asks to close only once, so a second Esc would do nothing. | Esc five times in a row | `onClose` may answer `false`: then `Modal` stays open and can ask again. If Chrome closed the dialog itself, `Modal` opens it again |
| F7 | Esc with the list of names open closes the window. | The old check of A15 | The editor takes the key first, as `MentionInput` does |
| F8 | A page change or the Back button closes the window without the question. | By hand | Accepted. Only Esc and the close button ask |
| F9 | A search for words around a mark finds nothing (`good **morning**`). | Search for "good morning" | Accepted, and written in the docs. One word is always found |
| F10 | Marks show in a place that prints `desc` as it is. | DW7, and a search for `desc` in the code | `plainText()` in the seven places, the title of the page of a post included |
| F11 | A post with 100 short lines makes the feed very high. | 127 lines of one letter fit in 255 characters | Several empty lines count as one. The rest is accepted, because the limit keeps it under about 2,600 px |
| F12 | The user double-clicks Post. | Two fast clicks | The button is off while sending, as today |
| F13 | A quote reaches into a list, or Tab makes a list in a list, which we cannot store. | Tab in a list raised an error in the trial | The editor allows only text in a quote and in a list item, and Tab moves to the next button |
| F14 | The click that closes a menu opens it again. | Click the button twice | The button is tied to its menu in the browser (`popoverTarget`). Tried: it closes |
| F15 | An old browser has no `popover`. | Safari before 17, Firefox before 125 | Accepted. The app already needs a new browser (`<dialog>`, `:has`) |
| F16 | ← and → change the picture while the user types, or move a video. | DW19 | The keys work only when the focus is not in a text field and not on a video |
| F17 | The trackpad swipe goes back in the browser. | Swipe past the last picture | `overscroll-behavior-x: contain`. Tried: it stays |
| F18 | Two videos play at once, or a video plays on after closing or under a window. | A feed with three videos, a post with two, the viewer over a feed | One place decides which video plays: the one that is most in view. An open window stops the feed. In the viewer only the slide in view plays |
| F19 | The window changes size and the viewer stands between two pictures. | Drag the window | It scrolls to its slide again. Tried |
| F20 | A blurred (sensitive) picture shows clearly after a swipe. | A sensitive post with two pictures | Same rule as today: a click opens it clearly. The user has asked to see this post |
| F21 | React error 418 gets more frequent. | `rate.mjs`, 600 loads | The box on Home has less code than today. The limit stays 8 of 600 |
| F22 | An old link or a check looks for the tabs Explore and Communities, or for the second row. | Search in the checks, `scripts/demo/` and `docs/` | The addresses still work. The demo guide says "menu" in place of "tab", and the changed checks are named in Result |
| F23 | "Load again" changes the feed that the thesis measured. | Parity test. IT test: page 1 with the first 10 ids as `seen` is equal to page 2 without it, at the same `asOf` | The posts are left out after the ranking, and only when `seen` is in the request |
| F24 | The list of seen ids gets very long, or holds nonsense. | 501 ids, `seen=abc` | At most 500 numbers, else 400, as for the other feed options. The browser sends the last 500 |
| F25 | A page with `seen` stays in the Redis cache, or fills it. | Two different lists within 10 s | Answers with `seen` are not cached. The 10 s cache of the normal pages stays |
| F26 | A second click within 10 s shows no new post, because the normal page is cached. | Post from another user, click again | A request with `seen` does not read the cache either |
| F27 | The user clicks the tab many times. | Five fast clicks | One request at a time. A click while it loads does nothing |
| F28 | Join on a list that is not up to date: the call is a switch, so a second Join would leave. | Join in one window, then in the other | The button shows what the server answers, and the list loads again. The switch itself does not change |
| F29 | An owner or a mod presses Leave in the list. | The own community in "Joined" | The row shows the role in place of the button, as the community page does |
| F30 | The browser refuses to play, or the feed loads many large videos at once. | A feed with ten videos | Without sound browsers allow it. If one refuses, the play sign stays. A video loads only its first data until it is near the screen |
| F31 | After a reload the old posts show for a moment, and then change. | Reload on a slow network | The cookie above. If it is there and the memory is not (a new tab), the browser loads the normal list |
| F32 | A seen post comes a second time in the part "You have seen the posts below". | User 717, For you | This part leaves out what is on the page already |
| F33 | The next user on this computer gets the memory of the last one. | Sign out, sign in as another user | The memory has the user id in its key, and sign-out clears it |
| F34 | A check, or a presenter, reloads a feed and expects the same first posts. | The checks of the last tasks | They use a new browser tab. Result names the changed checks |

Blocked users, banned users, soft delete, waiting posts, `v:user` and `asOf` keep their rules. The only change of a feed query is the list of seen ids.

### Code files

Paths start at `apps/frontend/src/`, unless they say something else.

**New**

| File | Purpose |
|---|---|
| `components/Popover.tsx` | Top layer and place: `Popover({ id, anchor, mode: "auto" \| "manual", children })` (A) |
| `components/Menu.tsx` | `Menu({ label, button, items: { label, active?, danger?, onSelect }[] })` for the three menus |
| `lib/postText.ts` | `parsePost(text): Block[]`, `formatPost(blocks): string`, `plainText(text): string`, `POST_MAX = 255`. No import, so Node can test it |
| `components/PostText.tsx` | `PostText({ text, mentions, large? })`: heading 17 px bold in a feed and 20 px on the page of a post, quote with a gray line at the left, list with dots |
| `components/PostEditor.tsx` | Tiptap with our formats, ⌘/Ctrl + B, I and Enter, the list of names. Gives `getText()` and `isEmpty()` |
| `components/FormatBar.tsx` | Buttons Normal, Heading, Quote, Bold, Italic, List, each with a label and `aria-pressed` |
| `components/MentionList.tsx` | The list of names and its search, out of `MentionInput.tsx`. The field and the editor use it, on `Popover` |
| `components/ComposeWindow.tsx`, `components/ComposeBox.tsx` | The window (from `Share.tsx`), and the row that opens it |
| `apps/frontend/public/icons/video.svg` | The icon of the video button, drawn for Breadit |
| `components/FeedVideo.tsx` | A video in a post: plays without sound while it is in view, one at a time, with a sound button (B) |
| `components/FeedTabs.tsx` | The tabs of Home and of Communities. A click on the open one tells `InfiniteFeed` to load again |
| `lib/seenPosts.ts` | The memory of a feed: `sessionStorage` and the cookie. `add`, `list` (at most 500), `clear` |
| `components/CommunityRow.tsx` | One community with Join, Leave or the role |
| `scripts/post-text/post-text.test.mjs` | Tests of `postText.ts` with `node --test`, like `scripts/demo/` |
| `apps/backend/test/it/post-text.it-spec.ts` | IT tests for F1 and F4 |
| `apps/backend/test/it/feed-seen.it-spec.ts` | IT tests for F23 to F26, and for the two groups of communities |

**Changed**

| File | Change |
|---|---|
| `components/Comments.tsx`, `PostInfo.tsx`, `UserActions.tsx` | Their menus use `Menu`. `PostInfo` loads `EditPostModal` on the first click |
| `components/MentionInput.tsx` | The list moves to `MentionList` |
| `components/MediaViewer.tsx` | `MediaViewer({ items, start, second?, post?, onClose })`: slides, arrows, keys, counter |
| `components/PostMediaGrid.tsx`, `Video.tsx` | `onOpen(index, second?)` for pictures and videos. `Video` keeps its controls for the viewer and the messages |
| `components/MessageThread.tsx`, `ChatPopup.tsx` | They give the viewer a list with one file |
| `components/Modal.tsx` | `onClose` may return `false` (F6) |
| `components/Post.tsx` | `PostText`, and the viewer with all files |
| `components/EditPostModal.tsx` | `PostEditor` and `FormatBar` |
| `app/(board)/page.tsx`, `c/[slug]/page.tsx` | `ComposeBox`. Five tabs on Home, and a header on Explore. `components/Share.tsx` is removed |
| `components/InfiniteFeed.tsx`, `Tabs.tsx` | Notes the posts on the screen, loads again, and goes on with the seen posts. The open tab scrolls into view |
| `app/(board)/communities/page.tsx` | The posts, and the list in two groups |
| `components/Feed.tsx`, `Logout.tsx`, `Socket.tsx` | No first page from the server for a feed with a memory. Sign-out and a ban clear it |
| `app/(board)/compose/post/page.tsx`, `@modal/(.)compose/post/page.tsx` | `ComposeWindow` |
| `components/Search.tsx`, `ProfileTabFeed.tsx`, `app/(board)/search/page.tsx`, `c/[slug]/PendingPostsBanner.tsx`, `c/[slug]/about/CommunityAboutAdmin.tsx`, `app/admin-console/reports/ReportTable.tsx`, `app/(board)/[username]/status/[postId]/page.tsx` | `plainText()` (F10) |
| `apps/frontend/package.json`, `package-lock.json` | Tiptap 3.35.3: `react`, `pm`, `core`, the extensions we use. Installed with `--legacy-peer-deps`. `timeago.js` goes out, nothing uses it |
| `apps/backend/src/common/limits.ts`, `limits.spec.ts` | `normalizeNewlines(text)` |
| `apps/backend/src/posts/posts.service.ts` | `create` and `update` use it first. `findAll` and `algoPage` leave out the seen ids |
| `apps/backend/src/posts/posts.controller.ts`, `src/feed/feed.config.ts` | The option `seen`, checked like `algo` and `asOf`. It works for For you, the three `algo`, Following and Communities. With Explore, a profile or one community it gives 400 |
| `apps/backend/src/users/users.controller.ts`, `src/communities/communities.service.ts` | `GET /api/users/me/communities` → `{ joined, suggested }`, each with `role`, `membersCount` and `followees` |
| `docs/System_Architecture.md` §4.1, Guidance Manual 12 and 13 (en, vi), `CLAUDE.md` (the new test command), `docs/slides/demo-workflow.md` and `scripts/demo/CHECKLIST.md` (Explore in the menu, a new browser tab for the same list again), `.docs/implementation-plan.md` | The docs that name these parts |

### Data, schema and cache changes

- **Schema:** none, no migration. `Post.desc` stays `VarChar(255)`, and the marks count.
- **Old posts:** they stay as they are. None of the 23,142 posts in the demo and dev data has a mark or a line break.
- **API:** one new option (`seen`) and one new route (`GET /api/users/me/communities`). No field of today changes. A client that does not know the marks shows them as text.
- **Cache:** no new key. Requests with `seen` do not use the cache.
- **Ranking:** nothing changes in `packages/ranking` and `feed.service.ts`. The ranking never reads `desc`.

### Checked and not checked

- **Tried in real Chrome, outside the repo:** Tiptap 3.35.3 with our formats (20 checks), both kinds of Vietnamese input (simulated), paste from a web page, the stored format with 200,000 random texts, `popover` in a page and in a window, and the swipe with a trackpad.
- **From the package:** Tiptap allows React 17 to 19, license MIT.
- **Not checked:** real Telex by hand, Safari and Firefox, a real touch screen, and the size of the editor after the build of Next.js.
