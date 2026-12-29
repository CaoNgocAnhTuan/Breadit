# Frontend layout after X

Spec status: approved · 2026-12-30
Design status: approved · 2026-12-30
Type: feature · Folder: `.docs/works/2026-12-30-p10-x-layout/`

## 1. Spec

### Problem

The bugs of the frontend are fixed (task `p10-frontend-fixes`), but the app still looks rough. The author wants it to follow the proportions, the layout and the philosophy of X.

The author gave twelve pictures of X (2026-12-30): eleven at about 1440 px and one at 785 px. They were measured in pixels, and Home and Messages were measured the same way on our production demo at 1440 x 783. The pictures are not in the repo, because they show the accounts of other people.

| At 1440 px | X | Breadit today |
|---|---|---|
| Left bar, middle column, gap, right column | 275, 600, 30, 350 | 275, 596, 32, **273** |
| Distance between menu items | 50 px | **59 px** |
| Menu text and icon | 20 px, 26 px | 18 px, 24 px |
| Post button in the menu | 233 x 52, as wide as the menu | **151 x 44** |
| The open page in the menu | bold, filled icon | **not marked** |
| Row of tabs | 53 px high, equal columns | 57 px high, unequal columns |
| Space between avatar and text of a post | 8 px | **16 px** |
| Text of a post | about 15 px, lines 20 px | 16 px, lines 24 px |
| A post with one line of text | about 97 px high (computed from the spaces) | **138 px** |
| Line between two posts | 1 px | **2 px** |
| A count of 0 under a post | hidden | shown as "0" |
| Messages: menu, list, thread | **68**, 415, 771 | **275**, 359, 618 |
| Messages with nothing open | icon, title, text and a button | two lines of gray text |

**The profile and the post page of X** were measured on the live site on 2026-12-30, without a login, at 1440 px (the public account @NASA). The login version can differ a little.

| Page | X | Breadit today |
|---|---|---|
| Profile: header | 53 px, name in 17 px, number of posts under it in 13 px | name in 18 px, no number |
| Profile: cover | 598 x 239 | 594 x 198 |
| Profile: picture | about 140 px with its border, half over the cover | 112 px with its border |
| Profile: name, user name, bio | 20/24 px bold, 15/20, 15/20 | 24 px, 14 px, 16/24 px |
| Post page: text | 17/24 px | 18/28 px |
| Post page: name over user name | 15/20 px each, picture 40 px | 16 px and 14 px, picture 40 px |
| One picture or video in a post | 518 px wide, keeps its real shape (16:9 and 3:2 seen), round corners | always 16:9 for a picture, cut to fit |
| Icons under a post | 19 px, numbers 13 px | 20 px, numbers 14 px |

**Other pages and windows of X**, from the pictures:

| Part | X | Breadit today |
|---|---|---|
| Header of every page | 53 px: back arrow, title 20 px bold, search icon | 53 to 73 px, often without the arrow |
| A post from a community | the name of the community in small bold gray text, above the author and in line with the text | in line with the avatar |
| A portrait video or picture | keeps its shape, not higher than about 510 px (354 x 508 seen) | 16:9 for a picture |
| Community page | cover 239 px high, a gray block with the name (about 31 px), text, members and the join button, then equal tabs of 53 px | lower cover, square icon, two small tabs at the left |
| Bookmarks | header, tabs, then normal posts | header, then normal posts |
| Windows | 600 px wide, 650 px high, in the middle, corners 16 px, the label of a field inside its border, a wide main button of 52 px | five widths: 384, 448, 512, 576 and 600 px |
| Picture viewer | close button top left, the whole picture, a row of actions under it, and a panel of 350 px at the right with the post and its replies | only the picture, close button top right |
| Window of 785 px | menu of icons (68 px), one column of 599 px, no right column | menu of icons, one column |

Four causes explain most of the rough look:

1. **The right column is too narrow by accident.** `BoardLayoutClient.tsx` gives it 350 px, but the box of `RightBar.tsx` has no width of its own and shrinks to 273 px.
2. **There is too much empty space.** Posts are 40% higher than on X, so fewer of them fit on the screen.
3. **Each page has its own style.** The page headers are 53, 61 or 73 px high, some stay on top while scrolling and some do not, and the titles are 18, 20 or 24 px. The code uses 14 different text sizes. One of them, `text-md`, does not exist in Tailwind and does nothing.
4. **The default avatar is a dark film picture.** The demo users have no picture, so the same face repeats on every row. X uses a plain gray figure.

### The philosophy to follow

- **Content first.** Little space and thin lines, no boxes around posts, and color only for actions.
- **One rhythm.** The same header, the same text sizes and the same spaces on every page.
- **The layout gives room to the task.** On Messages the menu becomes a column of icons, so the thread gets the space.
- **The user always knows the place.** The open page is marked in the menu.

### Scope

**In scope:**
- One set of rules for text sizes, spaces, lines and column widths, used by every page in `app/(board)/` (20 pages).
- The three columns, the left bar, the right bar, the tabs of Home, the compose box, the post, the page header, and the lists of people and notifications.
- The picture viewer with the post and its comments beside the picture, one frame for all windows, and pictures and videos that keep their shape (question 5).
- The community page, and the list of communities in one column instead of two columns of boxes.
- The right column: a title "Who to follow", and the box of popular hashtags. `PopularTags.tsx` and `GET /api/hashtags/trending` exist already, but no page uses the component. It stays hidden when there are no hashtags, as in the demo data.
- Messages: menu as icons, wider list with a search box on top (the search of the chat drawer, used again), and an empty page with a "New message" button.
- The default avatar (question 2) and the font (question 3).
- The docs that describe or show the interface: `docs/System_Architecture.md`, `scripts/demo/CHECKLIST.md`, `docs/slides/demo-workflow.md`.

**Out of scope:**
- The logo, the name, the icons and the font of X. We follow its proportions and keep the Breadit brand.
- Features we do not have (Grok, calls, Premium, lists, GIF, polls). No control without a job comes back (FE-F14).
- The row "Chronological · Engagement · Social" stays on Home, although X has nothing like it. The demo and the thesis need it.
- The admin console and the sign-in pages. They get the font and the avatar, but no new layout.
- A light theme, a Vietnamese interface, and the bottom bar of the X phone app.
- The ranking, `eval/`, the Prisma schema and every frozen value. The backend changes in one place only (question 5).
- The topic buttons of Communities on X, and the "Likes" tab in Bookmarks. We have no topics, and Likes is a tab of the profile already.
- FE-F15 and FE-F18. The page skeleton does not come back.
- The text and the pictures of the thesis (see Impact).

### Done when

Measured in Chrome at 1440 px, unless the row says something else. "±2" means 2 px more or less is fine.

| # | Check | Expected result |
|---|---|---|
| DW1 | Widths of the columns on Home | 275, 600, a gap of 30, and a right column whose content is 350 px wide (±2) |
| DW2 | The left bar | Items 50 px apart (±2), text 20 px, icons 26 px. The Post button is as wide as the menu and 52 px high. The open page is bold, and its link has `aria-current="page"` |
| DW3 | The tabs on Home | One row of 53 px (±2) with four equal columns. The row of the three algo links is under it and works from 375 px |
| DW4 | A post with one line of text | Not higher than 100 px. 8 px between avatar and text, one line of 1 px between two posts, no "0" |
| DW5 | Messages | Menu 68 px, list 415 px, thread 770 px (±5). The search box finds a conversation. The empty page has a button that opens "New message" |
| DW6 | The header on the pages of `app/(board)/` | The same height (53 px), the same title size (20 px, bold), and it stays on top while scrolling |
| DW7 | Text sizes in the code of the board pages and their components | At most 7, all from the one set of rules. No `text-md` |
| DW8 | Widths from 320 to 1920 px, and heights of 600 px and more | No sideways overflow. Post, Logout and the algo links can always be reached |
| DW9 | The Chrome checks of `p10-frontend-fixes` | All pass. A check that names an old size or an old control is changed, and Result says why |
| DW10 | `verify.sh`, and `npm run test:parity -w @breadit/backend` | All pass. Lint has 0 errors and not more than 20 warnings |
| DW11 | The windows Compose, Edit post, Edit profile and New message | 600 px wide, the same frame, close button at the top left. Report and Repost share one smaller width. All of them still close on Esc |
| DW12 | The picture viewer | From 988 px: the whole picture, and a panel of 350 px with the post and its comments. Below that: the picture and the row of actions. Esc closes it |
| DW13 | A post with one wide, one square and one tall picture, and one with a video | Each keeps its shape and is not higher than 510 px. Nothing under it moves while it loads |
| DW14 | A community page and the list of communities | Cover 598 x 239 (±2), equal tabs of 53 px, one community per row |
| DW15 | Pictures of every page before and after, next to the X pictures | The author looks at them and accepts the look |

### Open questions

Each one has a proposal. If you agree with all of them, just approve.

1. **How far do we go?** Proposal: all board pages. If only Home and Messages change, the difference between pages gets bigger.
2. **The default avatar.** Proposal: a plain gray figure drawn for Breadit. It also removes the question of who owns the film picture. The other way is to keep the present one.
3. **The font.** Proposal: the font of the computer (San Francisco on a Mac, Segoe UI on Windows), as the X font is not free to use. It needs no download, but text looks a little different on each computer. The other way is one free font inside the repo, for example Inter.
4. **The two round buttons that hide the left and the right column.** Proposal: remove them. X has none, they float over the page, and Messages will make the menu small by itself.
5. **Pictures in their real shape.** Proposal: yes. The browser must know the size before the picture loads, or the page jumps again (FE-S4). `PostMedia` has the columns `width` and `height`, but nothing fills them. The backend would store them at the upload, with no migration. Old pictures without a size keep the 16:9 box. The other way is to keep 16:9 for all, with no backend change.

## 2. Impact

**Users.** Every board page looks different, but no feature is lost, except the two hide buttons (question 4). More posts fit on the screen. If we do nothing, the app works, but the defense shows an interface that looks unfinished.

**The thesis.** No research question, hypothesis, frozen value or evaluation number changes. The feed order does not change, only how a post is drawn. The pictures of Chapter 8 already show an old layout, so they should be taken **after** this task, once. That is a separate step that the author approves. Where the text of the thesis describes the interface was not checked fully.

**Code areas.**
- The frame: `BoardLayoutClient.tsx`, `LeftBar.tsx`, `RightBar.tsx`, `tailwind.config.ts`, `globals.css`.
- The content: `Post.tsx`, `PostInteractions.tsx`, `Share.tsx`, `Avatar.tsx`, `app/(board)/page.tsx`, and the header of each board page.
- Windows and media: `Modal.tsx` and the seven windows on it, `MediaViewer.tsx`, `Comments.tsx`, `Video.tsx`, and `uploads.service.ts` and `posts.service.ts` in the backend (question 5).
- Communities: `CommunityHeader.tsx`, the pages under `c/[slug]/` and `communities/`.
- Messages: `MessagesShell.tsx`, `ConversationList.tsx`, `messages/page.tsx`, `ChatDrawer.tsx` (its search).

**Risk.** The task `p10-frontend-fixes` changed the same files on 2026-12-29 and 2026-12-30, and its layout fixes must not break. That is why its Chrome checks run again (DW9). The frontend has no other tests.

**What was not seen.** The compose window, an open conversation, and a window of about 1,000 px. The compose window uses the frame of the other windows, an open conversation keeps its present form with the new sizes, and our breakpoints stay.

**Plan.** The work goes in parts. After the first one (the three columns, the menu, the posts and Home) the author looks at the result, before the other pages follow. The task has no row in the implementation plan yet. It comes before `p10-defense-package` (row 30), because the defense slides use pictures of the app.

## 3. Design

### Approach

**One set of rules first, then the pages.** The sizes live in `tailwind.config.ts`, and a few shared parts use them. Each page is then moved to these parts, so a page cannot have its own style any more. No new package is needed.

**A. Text sizes.** Six names replace the 14 sizes of today. The default Tailwind names (`text-sm` and so on) are no longer used on the board pages. The admin and sign-in pages keep them.

| Name | Size/line | Used for |
|---|---|---|
| `text-micro` | 11/13 px | numbers in badges, the footer |
| `text-meta` | 13/16 px | time, numbers under a post, small labels |
| `text-body` | 15/20 px | posts, names, lists, buttons |
| `text-read` | 17/24 px | the text on the page of a post |
| `text-title` | 20/24 px | titles of pages, windows and boxes, the menu, the compose box |
| `text-name` | 31/36 px | the name on a community page |

The font is the one of the computer: `-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`, set in `globals.css`.

**B. The three columns.** `BoardLayoutClient.tsx` keeps our breakpoints and gets fixed widths. The two hide buttons and their state are removed.

| Window | Menu | Middle | Gap and right column |
|---|---|---|---|
| from 1265 px | 275 px (68 px on Messages) | 600 px | 30 + 350 px, 10 px free at the edge |
| 1078 to 1264 px | 68 px | 600 px | 30 + 350 px |
| 988 to 1077 px | 68 px | the rest, 540 px or more | 30 + 350 px |
| 690 to 987 px | 68 px | 600 px, in the middle | none |
| under 690 px | 68 px | the rest | none |

On Messages the middle takes the room of the right column too: the list is 415 px (360 px under 1265) and the thread gets the rest.

**C. The menu.** `LeftBar.tsx` stays the server part that reads the session. The items move to one client component, `LeftMenu.tsx`, because the open page is known only in the browser. It uses `useSelectedLayoutSegments`, as `BoardLayoutClient` does today, so the marked item stays right when Compose changes the address. A small Tailwind variant, `wide:`, means "from 1265 px, and not on Messages". It replaces `xxl:` in the menu, so the menu becomes small on Messages without a second menu. The account row at the bottom is one button that opens the account menu.

**D. Shared parts.**

| Part | What it gives |
|---|---|
| `PageHeader` | 53 px, stays on top, title in `text-title`, an optional second line, back arrow and buttons at the right |
| `Tabs` | a row of 53 px with equal columns and a blue line as wide as the text. For Home, the profile and the community |
| `buttonClass(kind, size)` | round buttons: white or with a border, 32, 36 or 52 px high. It is a function, so a link can look like a button too |
| `Window` | the frame of a window on top of `Modal`: close button at the left, title, action at the right. 600 px wide, or 400 px for Report and Repost, and not higher than 650 px or the window. The inside scrolls |
| `Field` | a text field with its label inside the border and a counter. It moves out of `EditProfileModal.tsx` |
| `Avatar` | already there. Now every place uses it, so the default picture is named once |

**E. A post.** 12 px of space above and below, 8 px between avatar and text, and one line of 1 px between posts. Name, user name and time are on one line, and a long name is cut. The time is short (`5m`, `3h`, `2d`, then `Dec 15`). The function is the `timeAgo` that `ConversationList` and `ChatDrawer` both have today, moved to `lib/format.ts` together with `formatCount` of `PopularTags`. A count of 0 is hidden, and the button gets a label for screen readers. The buttons stay at least 24 px high (FE-R15).

**F. Pictures and videos.** The backend stores the size of the saved file in `PostMedia.width` and `height`. The browser then draws a box of the right shape before the picture comes: full width, or less when the height would pass 510 px. Two or more pictures keep the grid of today.

**G. The picture viewer.** `MediaViewer` moves onto `Modal`, so Esc, the scroll lock and other windows on top work like everywhere. From 988 px it shows a panel of 350 px with the post and its `Comments`. The panel is loaded only when it is opened (`next/dynamic`). Under 988 px, and for pictures in messages, there is no panel.

**H. Messages.** The search of `ChatDrawer` moves to `ConversationSearch.tsx`. The drawer uses it to open a popup, and the list of Messages to open the thread. The row of a conversation becomes one component for both lists.

**Rejected options:**

| Option | Why not |
|---|---|
| Copy the CSS or the markup of X | It belongs to X, its class names change, and we only want the proportions |
| Add a component library | A new package and a new look for every control, for a few shared parts |
| Change what `text-sm`, `text-lg` and the others mean | The admin and sign-in pages would change too, and the names would be wrong |
| Read the size of a picture in the browser | The browser knows it only after the load, so the page jumps (FE-S4) |
| The viewer as its own address, like `/photo/1` on X | It needs one more slot page in `@modal`, where windows got stuck before (FM12 of `p10-frontend-fixes`) |
| A second, small menu for Messages | Two menus with the same items and badges to keep equal |

### Workflow and sequence diagrams

**Upload a picture and show it without a jump (question 5)**

```mermaid
sequenceDiagram
    participant U as Browser
    participant P as PostsService
    participant S as UploadsService
    participant D as Postgres
    U->>P: POST /api/posts (text, picture)
    P->>S: saveMedia(file, imgType)
    S->>S: resize, save, take the size of the saved file
    S-->>P: {url, type, width, height}
    P->>D: PostMedia row with width and height
    D-->>U: the post with its media
    U->>U: box = 100% wide, height = width x shape, at most 510 px
    U->>S: GET /uploads/... (the picture fills the box, nothing moves)
    Note over P,U: no size (an old row, a video on disk): a 16:9 box as today
```

**Open the picture viewer**

```mermaid
sequenceDiagram
    participant U as User
    participant P as Post
    participant V as MediaViewer (on Modal)
    participant C as Comments
    participant S as Backend
    U->>P: click the picture
    P->>V: open with the picture and the post
    V-->>U: the whole picture at once
    alt window from 988 px
        V->>C: load the panel
        C->>S: GET /api/posts/:id/comments
        S-->>U: post and comments beside the picture
    end
    U->>V: like, reply or repost in the panel
    V->>P: the lists get the new numbers (postCache, post:comment-count)
    U->>V: Esc, the close button, or a link in the panel
    V-->>P: closed, and on the page of a post the page reloads its data
```

### Failure modes

| # | What can go wrong | How we notice | How we resolve it |
|---|---|---|---|
| F1 | The page jumps when the user goes from Home to Messages, because the menu gets smaller. | Position of the logo on both pages | The menu keeps its left edge at the same place, and only its right edge moves. No animation (FE-R6) |
| F2 | A media row has no size: an old picture, or a video on the local disk. | A row with `width` null in the check for DW13 | A 16:9 box. A picture fills it. A video is shown whole inside it, with black at the sides |
| F3 | A very tall or very wide picture. | A picture of 600 x 1600 | The height stops at 510 px and the width follows the shape. A size of 0 counts as no size |
| F4 | The stored size is the one of the original file, but the saved file has another shape (`imgType` wide or square). | IT test with 1600 x 900 and each `imgType` | The size comes from the output of `sharp`, or from the answer of Cloudinary |
| F5 | A like in the viewer is not on the page behind. The page of a post is drawn on the server. | Like in the viewer on that page, then close | Lists get it through `updatePostInCaches`. On the page of a post, closing the viewer calls `router.refresh()` |
| F6 | A link in the panel leads to the page that is already behind, and the viewer stays open. | Click the user name on that user's profile | A click on any link in the panel closes the viewer |
| F7 | Esc closes the @mention list in the panel and the viewer with it. | Type `@u` in the panel, press Esc | `Modal` handles it already, because `MentionInput` calls `preventDefault` |
| F8 | The feed gets slower, because every post could open a panel with comments. | JavaScript size of Home, requests on load | The panel is loaded on the first click, and only from 988 px |
| F9 | In a low window the menu, Post and the account row do not fit. | 600 px height, and an admin with one more item | The space inside the items shrinks with the height, then only the list scrolls (FE-R7) |
| F10 | React error 418 (FE-F15) gets more frequent, because the menu becomes a client component. | `rate.mjs` before and after, 600 loads each | Not more than 8 of 600, as today. If it is more, the work stops and the author decides |
| F11 | Compose opens over Explore and the menu marks Home, because the address has no `?feed=` any more. | Open Compose on Explore | Accepted. It lasts as long as the window is open |
| F12 | The short date of a post is different on the server (UTC) and in the browser. | A post near midnight, server on UTC | The short date is always written in UTC. The page of a post shows the full local time (`LocalTime`) |
| F13 | The Windows font is wider and breaks a line or a column. | The pages with a wider font (Verdana) at 375 and 1440 px | No width depends on a text. Names are cut, tabs scroll |
| F14 | An old default picture stays in the cache of the browser or of Next.js. | Look at the name of the file that is loaded | The new picture has a new name, `defaultAvatar.png` |
| F15 | The back arrow leaves the app after a direct load. | Open a post in a new tab, click the arrow | `BackButton` goes back only when the browser has a page of ours behind it (Navigation API). Else it goes to the page that is given |
| F16 | Chat popups cover the chat button. | Two popups at 1440 px | The button is at the right edge, outside the 80 px that the popups leave free |
| F17 | A check of the last task fails, because it names an old size or the hide buttons. | DW9 | The check is changed only if the Spec changed that thing, and Result names it |

Blocked users, banned users, soft delete, pending posts and `asOf` are not touched: no query changes.

### Code files

Paths start at `apps/frontend/src/`, unless they say something else.

**New**

| File | Purpose |
|---|---|
| `components/LeftMenu.tsx` | The menu in the browser: items, open page, badges, Post, account row (C) |
| `components/PageHeader.tsx`, `components/BackButton.tsx` | `PageHeader({ title, sub?, back?, children? })`. `back` is the page to go to when there is nothing behind |
| `components/Tabs.tsx` | `Tabs({ items: { label, active, href? , onClick? }[] })`, with `PendingLabel` for links |
| `components/Window.tsx` | `Window({ title, onClose, size?: "md" \| "sm", action?, children })` on `Modal` |
| `components/Field.tsx` | The text field from `EditProfileModal`, with the label inside |
| `components/PostMediaGrid.tsx` | The pictures and videos of a post, out of `Post.tsx` (F) |
| `components/ConversationSearch.tsx`, `components/ConversationRow.tsx` | Search and row for the drawer and for Messages (H) |
| `lib/ui.ts`, `lib/format.ts` | `buttonClass`. `shortTime(date)`, `formatCount(n)` |
| `apps/frontend/public/general/defaultAvatar.png` | A plain gray figure, drawn for Breadit as SVG and saved as PNG |
| `apps/frontend/public/icons/*-fill.svg`, and an outline of `home.svg` | The filled icon of the open page, made from our own icons |
| `apps/backend/test/it/post-media.it-spec.ts` | IT tests for the stored size |

**Changed**

| File | Change |
|---|---|
| `tailwind.config.ts`, `app/globals.css` | The six sizes, the variant `wide:`, the font |
| `app/(board)/BoardLayoutClient.tsx`, `layout.tsx` | Widths (B), no hide buttons, `data-nav` for `wide:` |
| `components/LeftBar.tsx`, `Notification.tsx`, `MessagesBadge.tsx`, `Logout.tsx` | The parts move to `LeftMenu`. The badge files are removed if nothing is left. `Logout` opens from the whole account row |
| `components/RightBar.tsx`, `Search.tsx`, `Recommendations.tsx`, `PopularTags.tsx`, `ChatToggleButton.tsx` | Full width, search with a border, "Who to follow", `PopularTags` on the page with 3 tags, chat button at the window edge |
| `app/(board)/page.tsx`, `components/Share.tsx` | `Tabs`, the algo row under it, the compose box |
| `components/Post.tsx`, `PostInfo.tsx`, `PostInteractions.tsx` | E, F and the panel of the viewer |
| `components/MediaViewer.tsx`, `ImageEditor.tsx` | G. The editor uses `Window` |
| `app/(board)/@modal/(.)compose/post/page.tsx`, `compose/post/page.tsx`, `EditPostModal.tsx`, `EditProfileModal.tsx`, `NewConversationModal.tsx`, `QuoteRepostModal.tsx`, the report window in `PostInfo.tsx` | `Window` and `Field` |
| `app/(board)/[username]/page.tsx`, `ProfileTabs.tsx`, `ProfileTabFeed.tsx`, `UserActions.tsx`, `MessageButton.tsx`, `FollowButton.tsx` | Profile: cover 5:2, picture 140 px, `Tabs`, button sizes |
| `app/(board)/[username]/status/[postId]/page.tsx`, `Comments.tsx` | Header, text in `text-read`, sizes of the comments. The tree of replies stays |
| `app/(board)/c/[slug]/CommunityHeader.tsx`, its two pages, `PendingPostsBanner.tsx`, `CommunityAboutAdmin.tsx`, `communities/page.tsx`, `communities/new/*` | Community page (cover 5:2, gray block, `Tabs`), list in one column, form with `Field` |
| `app/(board)/messages/MessagesShell.tsx`, `messages/page.tsx`, `ConversationList.tsx`, `ChatDrawer.tsx`, `MessageThread.tsx`, `ChatPopup.tsx`, `MessageComposer.tsx`, `TypingDots.tsx` | H, the empty page with its button, sizes |
| `notifications`, `bookmarks`, `connect`, `search`, `settings`, `settings/blocked`, `hashtag/[tag]`, `followers`, `following`, and `NotificationsFeed.tsx`, `UserCard.tsx`, `UserList.tsx`, `SavedFeed.tsx`, `ConnectFeed.tsx`, `ProfilePostSearch.tsx`, `MentionInput.tsx` | `PageHeader`, sizes, `Avatar` |
| `components/Avatar.tsx` | The one place that names the default picture. `noAvatar.png` is removed |
| `apps/backend/src/uploads/uploads.service.ts` | `saveMedia(file, imgType?): Promise<{ url, type, width: number \| null, height: number \| null }>`. `saveFile` calls it and returns the `url`, so its other callers do not change |
| `apps/backend/src/posts/posts.service.ts`, `posts.service.spec.ts` | `create` and `update` use `saveMedia` and store the size. The mock in the unit test gets the new function |
| `.docs/works/2026-12-29-p10-frontend-fixes/checks/` (copies in this folder) | Checks that name an old detail (F17) |
| `docs/System_Architecture.md` §4.1, `scripts/demo/CHECKLIST.md`, `docs/slides/demo-workflow.md`, `.docs/implementation-plan.md` | The docs of the Spec |

### Data, schema and cache changes

- **Schema:** none, and no migration. `PostMedia.width` and `height` exist. New uploads fill them. Old rows stay null (F2). `CommentMedia` has the same columns and is not changed.
- **API:** the posts already return every column of `media`, and the type in `packages/shared` has both fields. So no answer gets a new shape.
- **Cache:** no new key and no new version. A feed page in Redis that is up to 10 s old may hold a post without a size, and it gets the 16:9 box.
- **Ranking:** nothing. The feed order and the parity test do not change.

### Checked and not checked

- **Checked:** the variant `wide:` and the size names give the right CSS in Tailwind 3 (tried on 2026-12-30). `useSelectedLayoutSegment` already works behind Compose (`BoardLayoutClient`).
- **Not checked yet:** that Cloudinary returns `width` and `height` for videos. Its answer is used only if the numbers are there, and the demo does not use Cloudinary.
- **Not in our data:** the header of a profile on X shows the number of posts. Our user API does not return it, and the Spec allows one backend change only, so it is left out.
