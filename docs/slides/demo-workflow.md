# Breadit demo: how to run it and check it

This guide takes you from a fresh clone to every step of the demo. Each step says what to do, what you should see, and what it shows. The slide numbers refer to the slides of the meeting of 2026-12-01 (`progress-2026-11-30.pdf`, sent separately).

The data is **generated** (the synthetic dataset `syn-W2M-M`: 1,000 users and 20,000 posts). Nothing is real user data.

| What you can check | Where |
|---|---|
| The app runs, with three rankings of "For You" | Steps 1–3 |
| Real-time: messages, notifications, forced logout | Steps 4–6 |
| How one test user is measured in the evaluation | Step 7 |
| The live feed has the same order as the evaluation code | Section 5 (optional) |

## 1. What you need

- **macOS or Linux.** The demo scripts use `bash`, `lsof`, `ps` and `curl`. This guide was checked on macOS only. Windows was not tested.
- **git**, **nvm** (for Node.js `v22.23.4`, the version in `.nvmrc`), **Docker** with Docker Compose (Docker Desktop has both), and a browser (Chrome).
- Internet for the first install (npm packages and two Docker images).
- These ports must be free: **3000** (frontend), **4000** (backend), **5433** (Postgres), **6378** (Redis).

You do **not** need a `.env` file, an email server, a Cloudinary account or the Digg 2009 files.

## 2. Setup (once)

All commands run from the root folder of the repository. The code of the thesis is on the branch **`test-app`**, not on `main`.

```bash
git clone --branch test-app https://github.com/CaoNgocAnhTuan/Breadit.git
cd Breadit
nvm install        # only if this Node version is not installed yet
nvm use
npm ci
npx prisma generate --schema=apps/backend/prisma/schema.prisma
npm run build -w @breadit/ranking
```

The last command builds the ranking package. Step 7 and the checks of section 5 need it.

Start Postgres and Redis, and wait until both are `healthy`:

```bash
docker compose up db redis -d
docker compose ps
```

You may see the warning `The "JWT_SECRET" variable is not set`. It is harmless here: only the full Docker stack uses that variable, and this demo does not start it.

Generate the data:

```bash
npm run gen -w @breadit/eval
```

It prints one line for each of eight datasets. The line of `syn-W2M-M` must end with this hash:

```text
a144074779cbd1187c825a8c872c9d9e196a90da5061067d8488ae63224962ed
```

It is the same hash as in `.docs/results/p7-main/manifest.json`. So your data is exactly the data of the thesis results.

## 3. Start the demo

Run this **just before** the demo, because the newest post gets the time of the start:

```bash
npm run demo:start
```

It loads the data into the database schema `eval_demo` (moved to the current time), adds an admin, starts the backend and the frontend, and picks two users. It ends with `== the demo is up ==` (about half a minute on the test machine; the first run can be slower).

| Role | Name in this guide | Sign in with | Password |
|---|---|---|---|
| User with a long history (28 earlier interactions) | **User 64** | `u0000000064@example.com` | `password` |
| User with little history (2 earlier interactions) | **User 787** | `u0000000787@example.com` | `password` |
| Admin | **Admin** | `demo-admin@example.com` | `password` |

If the script prints other users, use those. For each group, the script picks a user who follows many accounts, so that the Social feeds of the two users differ clearly. So User 787 has little history, but follows 273 accounts.

Open two windows, each wider than about 1,270 px. In a narrower window, the left bar shows icons without text.

- **Window A:** a normal window.
- **Window B:** a private (incognito) window, so that it can hold a second user.

All posts are named `Post <number>`, and all users have the same default picture, because the data is generated.

## 4. The demo steps

### Step 1: sign in

**Do:** open `http://localhost:3000/sign-in` in both windows. Sign in as User 64 in A, and as User 787 in B. Use the email, not the username.

**See:** both windows show "For you" with posts.

If Chrome shows a pop-up about the password (for example a data-breach warning), close it. `password` is only the demo password.

### Step 2: the three rankings (slides 7 and 12)

**Do:** on "For you", click **Chronological**, then **Engagement**, then **Social**. Do it in A and in B. The first page is cached for 10 seconds.

**See:** right after the start, the first three posts are:

| Ranking | Window A (User 64) | Window B (User 787) |
|---|---|---|
| Chronological | 19994, 19992, 19991 | 19994, 19992, 19990 |
| Engagement | 19981, 19957, 19821 | 19981, 19957, 19821 |
| Social | 19479, 19445, 19168 | 19997, 19930, 19850 |

- **Chronological:** posts of followed accounts first, newest first.
- **Engagement:** one score for everyone, from likes, comments, reposts and age. The two users get the same top posts here.
- **Social:** the hybrid score of the thesis. It uses whom the user follows, the user's communities and earlier interactions, so the two lists differ. In A, you can see many posts with a community label (`c/c5`, `c/c6`) and few or no likes. This matches a result of the thesis: most of the gain comes from the community part of the score (slide 25).

The numbers can change after the later steps (a new like changes a score) or after many hours. To print the first 10 posts of each ranking for both users, run this in another terminal:

```bash
npm run demo:users
```

When no ranking is selected, "For you" is the same as before the thesis. The default did not change, because the main hypothesis failed.

### Step 3: Explore

**Do:** in A, click the **Explore** tab at the top.

**See:** posts from the last day. The list is close to Engagement but not identical: Explore uses the same score, on its own set of posts, and limits the number of posts per author.

### Step 4: a live direct message

**Do:**

1. In B, click **Messages** in the left bar. Click **+** (New message), type `u0000000064`, and click **User 64**.
2. In A, click **Messages**, then click the conversation with **User 787**.
3. In B, type a message slowly. Then send it with the arrow button.

**See:** in A, typing dots appear while B types. The message then appears **without reloading the page**.

Please start the conversation from the Messages page, not from the profile page (see "Known issue" in section 8).

### Step 5: a live notification

**Do:** keep A on any page. In B, open `http://localhost:3000/u0000000064` and click the **heart** of the first post.

**See:** in A, a number appears on **Notifications** without a reload. Open Notifications in A: it says **"User 787 liked your post"**.

### Step 6: an admin ban logs the user out

**Do:**

1. In A, open the account menu (the three dots at the bottom of the left bar) and click **Logout**.
2. In A, sign in as the **Admin**. The "For you" page of the admin is empty, because the admin follows nobody.
3. Click **Admin Console** in the left bar. It opens **Manage Users**. If it does not open, go to `http://localhost:3000/admin-console/users`.
4. Type `u0000000787`, click **Search**, and check that the list has only this user. Then click **Ban**.

**See:** window B, without any click, goes to the sign-in page with the message **"Your account has been suspended. Please contact support."** In A, the row shows **BANNED**. User 787 cannot sign in again.

Ban only User 787. `npm run demo:stop` lifts the ban.

### Step 7: how one test user is measured (slides 14 and 15)

This step runs in a terminal. It needs only the setup of section 2: no running app and no database.

The evaluation works like this. It hides one real interaction of a user, builds the list of candidate posts at that moment (up to 2,000 posts), ranks them using only earlier events, and reads the position of the hidden post. The command uses the same ranking package as the app, with the settings in `eval/config/runs/p7-main.json`. These commands use the **original** dataset with its own times, not the demo copy that was moved to today.

**User 521**, 2 earlier interactions. The hidden post is 18501. `BL2` is the score of the current Explore feed, and `H` is the new hybrid score.

```bash
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method BL2 --user 521 --asof 22177045 --before-event 20790 --top 2000 --config p7-main | grep -nx 18501
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method H   --user 521 --asof 22177045 --before-event 20790 --top 2000 --config p7-main | grep -nx 18501
```

**See** (the format is `position:post number`):

```text
272:18501
1:18501
```

The post has no likes. H puts it first mainly because the user's two earlier interactions were in the same community:

| Part of H for post 18501 | Points (rounded) |
|---|---:|
| engagement (no likes, about 16 hours old) | −4 |
| follow part (the author is followed) | 49 |
| community part | 475 |
| **H** | **520** |

**User 24**, 1 earlier interaction, where H does **not** help. The hidden post is 18971.

```bash
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method BL2 --user 24 --asof 22406405 --before-event 21935 --top 2000 --config p7-main | grep -nx 18971
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method H   --user 24 --asof 22406405 --before-event 21935 --top 2000 --config p7-main | grep -nx 18971
```

**See:** `835:18971` and `869:18971`.

These two are examples, not the average. They were chosen by a fixed rule: among test users with 1–4 earlier interactions who follow at least one account, the lowest user number where H puts the hidden post in its top 10, and the lowest where it does not. Of those 58 users, H puts the post in its top 10 for 4.

To see the first 10 posts of a ranking, use `--top 10` and remove `| grep ...`. The results of all test users are in `.docs/results/p7-report/results.md`.

## 5. Optional checks

**The live feed order equals the order of the evaluation code** (slide 7). Run `npm run demo:stop` first. Postgres and Redis must be running. The first command empties the schema `eval_load` and loads the original data into it. The test uses Redis database 2.

```bash
npm run load -w @breadit/eval -- syn-W2M-M
npm run test:parity -w @breadit/backend
```

**See:** `Tests: 102 passed, 102 total` (under a minute on the test machine). The test compares the full order and the first two pages of each ranking for 100 pairs of user and time.

**Unit tests of the ranking code and of the evaluation code:**

```bash
npm run test -w @breadit/ranking     # 85 tests pass
npm run verify -w @breadit/eval      # typecheck, then 444 tests pass
```

**What this guide does not do:** it does not run the experiments again. That is `npm run thesis:repro`. It needs the two Digg 2009 files, downloaded by hand, and takes about 3 hours. It also **deletes and rebuilds** the result files and `eval/data/`. See "Commands" in `CLAUDE.md` and section 4 of `.docs/datasets.md` before you run it.

## 6. Stop and clean up

```bash
npm run demo:stop
```

**See:** `bans: lifted for u0000000787` (if you did step 6), then the frontend and the backend stop, and Redis database 3 is emptied.

To stop Postgres and Redis too:

```bash
docker compose down
```

This keeps the database data. [Running_the_App.md](../Running_the_App.md), section 7, explains how to delete it.

The demo writes only to the database schema `eval_demo` and Redis database 3. It does not send any email.

## 7. If something goes wrong

| Problem | What to do |
|---|---|
| `port 3000 (or 4000) is in use` | `npm run demo:stop`. If another program uses the port, stop it (`lsof -nP -iTCP:3000 -sTCP:LISTEN` shows it) |
| `not Node 22`, or npm refuses to install | `nvm install`, then `nvm use` |
| Docker does not answer, or `db or redis is not running` | Start Docker, then `docker compose up db redis -d` |
| Port 5433 or 6378 is in use | Stop the other Postgres or Redis |
| `eval/data/syn-W2M-M` is missing | `npm run gen -w @breadit/eval` |
| An error about the Prisma client | Run the `npx prisma generate ...` command of section 2 again |
| `Cannot find package ... @breadit/ranking/dist/index.js` | `npm run build -w @breadit/ranking` |
| `Too many requests` at sign-in | The limit is 10 logins per minute. Wait one minute |
| A feed shows the old list after a click | Wait 10 seconds (cache) |
| The backend or frontend does not start | Read `.claude/state/backend.log` or `.claude/state/demo/frontend.log`, run `npm run demo:stop`, then start again |

If the demo ran many hours ago, run `npm run demo:stop` and `npm run demo:start` again.

## 8. Known issue

On a **profile page**, only a thin strip at the bottom of the **Message** and **Follow** buttons reacts to a click. The name block under the buttons covers the rest of them. This was found while checking this guide and is **not fixed yet**. The demo does not need these two buttons: step 4 uses the Messages page.

## 9. How this guide was checked

On 2026-12-01, on macOS, in a new clone of the `test-app` branch (cloned from the author's local copy, not downloaded from GitHub) with an empty database:

- The commands of sections 2, 3, 5 and 6 and of step 7 were run. The npm packages, Node and the Docker images were already on that machine. Section 2 and step 7 were also checked in a second new clone, without starting the demo.
- Steps 1–6 were run in separate headless Chrome windows controlled by a script, not by hand.
- In step 6, a script window that signed in as the admin through the form stopped receiving any click. The cause was not found. When the script set the admin session directly, the **Admin Console** link, the search, the ban and the forced logout all worked with simulated mouse clicks.
