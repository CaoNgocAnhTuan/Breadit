# Breadit demo: how to run it and check it

**English** (below) · [Bản tiếng Việt](#bản-tiếng-việt). The two have the same content. English is the reference: if they differ, follow the English one.

This guide takes you from a fresh clone to every step of the demo. Each step says what to do, what you should see, and what it shows. The slide numbers refer to the slides of the meeting of 2026-12-01 (`progress-2026-11-30.pdf`, sent separately).

The data is **generated** (the synthetic dataset `syn-W2M-M`: 1,000 users and 20,000 posts). Nothing is real user data.

| What you can check | Where |
|---|---|
| The app runs, with three rankings of "For You" | Steps 1–3 |
| Real-time: messages, notifications, forced logout | Steps 4–6 |
| How one test user is measured in the evaluation | Step 7 |
| The live feed has the same order as the evaluation code | Section 5 (optional) |

## 1. What you need

- **Windows 11, or Windows 10 version 2004 or later**, with **WSL2** (it runs Ubuntu, a Linux system, inside Windows). The demo scripts need Linux tools, so they do not run in PowerShell or Git Bash. Section 2.1 sets this up. macOS and Linux also work: skip section 2.1.
- **Docker Desktop** and a browser (Chrome), both installed on Windows as usual.
- **git** and **nvm** (for Node.js `v22.23.4`, the version in `.nvmrc`). On Windows, section 2.1 installs them inside Ubuntu.
- Internet for the first install (npm packages and two Docker images).
- These ports must be free: **3000** (frontend), **4000** (backend), **5433** (Postgres), **6378** (Redis).

You do **not** need a `.env` file, an email server, a Cloudinary account or the Digg 2009 files.

## 2. Setup (once)

### 2.1 Windows only: prepare Ubuntu

**1. Install WSL2.** Open PowerShell with "Run as administrator" and run:

```powershell
wsl --install
```

Restart Windows. Then open **Ubuntu** from the Start menu and choose a username and a password for it. If WSL was already on the machine without Ubuntu, run `wsl --update` and `wsl --install -d Ubuntu` instead.

To check, run `wsl -l -v` in PowerShell. The line of `Ubuntu` must show `2` under `VERSION`.

**2. Connect Docker Desktop to Ubuntu.** Start Docker Desktop. Go to **Settings > Resources > WSL Integration**, turn on **Ubuntu**, and click **Apply**.

**3. Install the tools.** In the Ubuntu window:

```bash
sudo apt update
sudo apt install -y git curl lsof procps iproute2 openssl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

Close the Ubuntu window and open it again. Then check that both commands answer without an error:

```bash
nvm --version
docker ps
```

**From here on, run every command in the Ubuntu window**, not in PowerShell. Only the browser runs on Windows. Keep the Ubuntu window open during the demo.

### 2.2 Get the code and install

All commands run from the root folder of the repository. The code of the thesis is on the branch **`test-app`**, not on `main`.

On Windows, clone into the home folder of Ubuntu (`cd ~` goes there), not into `C:\` (`/mnt/c`), where everything is slower. If you already have a copy on `C:\`, clone again in Ubuntu.

```bash
git clone --branch test-app https://github.com/CaoNgocAnhTuan/Breadit.git
cd Breadit
nvm install        # only if this Node version is not installed yet
nvm use
npm ci
npx prisma generate --schema=apps/backend/prisma/schema.prisma
npm run build -w @breadit/ranking
```

In every new terminal window, first go back to this folder (`cd ~/Breadit` if you cloned into the home folder) and run `nvm use`.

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

On Windows, use Chrome on Windows as usual. `http://localhost:3000` reaches the app that runs in Ubuntu.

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
| A command fails in PowerShell or Git Bash | Run it in the Ubuntu window (section 2.1) |
| Ubuntu says that `docker` is not found | Start Docker Desktop, check **Settings > Resources > WSL Integration**, then open a new Ubuntu window |
| `port 3000 (or 4000) is in use`, or the frontend does not start because of `EADDRINUSE` | `npm run demo:stop`. If another program uses the port, stop it. To find it: `ss -ltnp \| grep :3000` in Ubuntu (`lsof` does not show the Next.js server there), `netstat -ano \| findstr :3000` in PowerShell for a Windows program, `lsof -nP -iTCP:3000 -sTCP:LISTEN` on macOS |
| The browser on Windows cannot open `http://localhost:3000` | In Ubuntu, run `curl -I http://localhost:3000/sign-in`. If it answers `200`, the app is fine and the link to Windows is not: run `wsl --shutdown` in PowerShell, start Docker Desktop again, then repeat section 3 |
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

## 8. How this guide was checked

**On 2026-12-28, for Windows.** The part inside Ubuntu was checked, but not on a Windows machine:

- In a new Ubuntu 24.04 container with its own Docker, on a virtual machine with 8 GB of memory, with a new clone from GitHub: the tools of section 2.1 (step 3), section 2.2, section 3, step 7, and the commands of sections 5 and 6. All the numbers in this guide were the same. For steps 1–6, only the sign-in, the three rankings and the loading of the pages were checked, by a script.
- That container was ARM. On an x64 Ubuntu (the type of most Windows machines), the install, the data hash and one ranking of step 7 were checked too, but not the app.
- **Not checked:** steps 1 and 2 of section 2.1, and Chrome on Windows opening the app in Ubuntu. These follow the official pages of [WSL](https://learn.microsoft.com/en-us/windows/wsl/install) and [Docker Desktop](https://docs.docker.com/desktop/features/wsl/).

**On 2026-12-01, on macOS**, in a new clone of the `test-app` branch (cloned from the author's local copy, not downloaded from GitHub) with an empty database:

- The commands of sections 2, 3, 5 and 6 and of step 7 were run. The npm packages, Node and the Docker images were already on that machine. Section 2 and step 7 were also checked in a second new clone, without starting the demo.
- Steps 1–6 were run in separate headless Chrome windows controlled by a script, not by hand.
- This run found that the buttons on a profile page (Message, Follow, Edit profile) reacted only on a thin strip at the bottom. It was fixed afterwards. The fix was checked with a script on the author's copy, at five window widths.
- In step 6, a script window that signed in as the admin through the form stopped receiving any click. The cause was not found. When the script set the admin session directly, the **Admin Console** link, the search, the ban and the forced logout all worked with simulated mouse clicks.

---

# Bản tiếng Việt

[English](#breadit-demo-how-to-run-it-and-check-it). Hai bản có cùng nội dung. Bản tiếng Anh là bản chuẩn: nếu hai bản khác nhau, làm theo bản tiếng Anh. Tên nút trên giao diện và các thông báo của chương trình được giữ nguyên tiếng Anh.

Hướng dẫn này đi từ lúc clone mới repo đến hết các bước demo. Mỗi bước ghi rõ cần làm gì, sẽ thấy gì, và bước đó cho thấy điều gì. Số slide là số slide của buổi gặp ngày 2026-12-01 (`progress-2026-11-30.pdf`, gửi riêng).

Dữ liệu là dữ liệu **được sinh ra** (bộ dữ liệu synthetic `syn-W2M-M`: 1,000 user và 20,000 bài). Không có dữ liệu của người dùng thật.

| Có thể kiểm tra | Ở đâu |
|---|---|
| App chạy được, "For You" có ba cách xếp hạng | Bước 1–3 |
| Real-time (thời gian thực): tin nhắn, thông báo, buộc đăng xuất | Bước 4–6 |
| Một test user được đo thế nào trong phần đánh giá | Bước 7 |
| Feed thật có cùng thứ tự với code đánh giá | Mục 5 (tuỳ chọn) |

## 1. Cần có gì

- **Windows 11, hoặc Windows 10 từ version 2004 trở lên**, có **WSL2** (cho phép chạy Ubuntu, một hệ Linux, bên trong Windows). Các script demo cần công cụ của Linux, nên không chạy được trong PowerShell hay Git Bash. Mục 2.1 hướng dẫn cài. macOS và Linux cũng chạy được: bỏ qua mục 2.1.
- **Docker Desktop** và một trình duyệt (Chrome), cả hai cài trên Windows như bình thường.
- **git** và **nvm** (để dùng Node.js `v22.23.4`, đúng phiên bản trong `.nvmrc`). Trên Windows, mục 2.1 cài chúng bên trong Ubuntu.
- Có Internet cho lần cài đầu tiên (các package npm và hai Docker image).
- Các port sau phải đang trống: **3000** (frontend), **4000** (backend), **5433** (Postgres), **6378** (Redis).

**Không** cần file `.env`, máy chủ email, tài khoản Cloudinary hay các file Digg 2009.

## 2. Cài đặt (làm một lần)

### 2.1 Chỉ dành cho Windows: chuẩn bị Ubuntu

**1. Cài WSL2.** Mở PowerShell bằng "Run as administrator" và chạy:

```powershell
wsl --install
```

Khởi động lại Windows. Sau đó mở **Ubuntu** từ Start menu và đặt username, mật khẩu cho nó. Nếu máy đã có WSL nhưng chưa có Ubuntu, thay lệnh trên bằng `wsl --update` và `wsl --install -d Ubuntu`.

Để kiểm tra, chạy `wsl -l -v` trong PowerShell. Dòng `Ubuntu` phải có số `2` ở cột `VERSION`.

**2. Nối Docker Desktop với Ubuntu.** Mở Docker Desktop. Vào **Settings > Resources > WSL Integration**, bật **Ubuntu**, rồi bấm **Apply**.

**3. Cài công cụ.** Trong cửa sổ Ubuntu:

```bash
sudo apt update
sudo apt install -y git curl lsof procps iproute2 openssl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

Đóng cửa sổ Ubuntu rồi mở lại. Sau đó kiểm tra để chắc rằng cả hai lệnh đều trả lời, không báo lỗi:

```bash
nvm --version
docker ps
```

**Từ đây trở đi, chạy mọi lệnh trong cửa sổ Ubuntu**, không chạy trong PowerShell. Chỉ có trình duyệt chạy trên Windows. Giữ cửa sổ Ubuntu mở trong suốt buổi demo.

### 2.2 Lấy code và cài đặt

Mọi lệnh chạy từ thư mục gốc của repo. Code của luận văn nằm ở nhánh **`test-app`**, không phải `main`.

Trên Windows, hãy clone vào thư mục home của Ubuntu (lệnh `cd ~` đưa tới đó), không clone vào ổ `C:\` (`/mnt/c`), vì ở đó mọi thứ chậm hơn. Nếu đã có một bản trên ổ `C:\`, hãy clone lại trong Ubuntu.

```bash
git clone --branch test-app https://github.com/CaoNgocAnhTuan/Breadit.git
cd Breadit
nvm install        # only if this Node version is not installed yet
nvm use
npm ci
npx prisma generate --schema=apps/backend/prisma/schema.prisma
npm run build -w @breadit/ranking
```

Mỗi khi mở cửa sổ terminal mới, trước hết quay lại thư mục này (`cd ~/Breadit` nếu đã clone vào thư mục home) và chạy `nvm use`.

Dòng `nvm install` chỉ cần khi máy chưa có phiên bản Node này. Lệnh cuối cùng build package ranking. Bước 7 và các kiểm tra ở mục 5 cần nó.

Bật Postgres và Redis, rồi đợi đến khi cả hai ở trạng thái `healthy`:

```bash
docker compose up db redis -d
docker compose ps
```

Có thể thấy cảnh báo `The "JWT_SECRET" variable is not set`. Ở đây cảnh báo này vô hại: chỉ bản chạy toàn bộ bằng Docker mới dùng biến đó, và demo này không chạy bản đó.

Sinh dữ liệu:

```bash
npm run gen -w @breadit/eval
```

Lệnh in một dòng cho mỗi bộ trong tám bộ dữ liệu. Dòng của `syn-W2M-M` phải kết thúc bằng mã hash (chuỗi dùng để kiểm tra nội dung) sau:

```text
a144074779cbd1187c825a8c872c9d9e196a90da5061067d8488ae63224962ed
```

Đây là cùng mã hash ghi trong `.docs/results/p7-main/manifest.json`. Như vậy dữ liệu vừa sinh đúng bằng dữ liệu đã dùng cho kết quả luận văn.

## 3. Khởi động demo

Chạy lệnh này **ngay trước** khi demo, vì bài mới nhất sẽ mang giờ lúc khởi động:

```bash
npm run demo:start
```

Lệnh này nạp dữ liệu vào database schema `eval_demo` (dời mốc thời gian về hiện tại), thêm một admin, bật backend và frontend, rồi chọn hai user. Nó kết thúc bằng dòng `== the demo is up ==` (khoảng nửa phút trên máy đã thử; lần chạy đầu có thể lâu hơn).

| Vai trò | Tên gọi trong hướng dẫn | Đăng nhập bằng | Mật khẩu |
|---|---|---|---|
| User có lịch sử dài (28 tương tác trước đó) | **User 64** | `u0000000064@example.com` | `password` |
| User có ít lịch sử (2 tương tác trước đó) | **User 787** | `u0000000787@example.com` | `password` |
| Admin | **Admin** | `demo-admin@example.com` | `password` |

Nếu script in ra user khác thì dùng user đó. Trong mỗi nhóm, script chọn user follow nhiều tài khoản, để feed Social của hai user khác nhau rõ ràng. Vì vậy User 787 có ít lịch sử nhưng vẫn follow 273 tài khoản.

Mở hai cửa sổ, mỗi cửa sổ rộng hơn khoảng 1,270 px. Ở cửa sổ hẹp hơn, thanh bên trái chỉ hiện icon, không có chữ.

- **Cửa sổ A:** cửa sổ thường.
- **Cửa sổ B:** cửa sổ ẩn danh (private/incognito), để đăng nhập được user thứ hai.

Trên Windows, dùng Chrome của Windows như bình thường. Địa chỉ `http://localhost:3000` sẽ tới được app đang chạy trong Ubuntu.

Mọi bài đều có tên dạng `Post <số>`, và mọi user dùng chung một ảnh mặc định, vì dữ liệu được sinh ra.

## 4. Các bước demo

### Bước 1: đăng nhập

**Làm:** mở `http://localhost:3000/sign-in` ở cả hai cửa sổ. Ở A đăng nhập User 64, ở B đăng nhập User 787. Đăng nhập bằng email, không dùng username.

**Sẽ thấy:** cả hai cửa sổ hiện "For you" có bài.

Nếu Chrome hiện pop-up về mật khẩu (ví dụ cảnh báo mật khẩu bị lộ), hãy đóng nó. `password` chỉ là mật khẩu demo.

### Bước 2: ba cách xếp hạng (slide 7 và 12)

**Làm:** ở "For you", bấm **Chronological**, rồi **Engagement**, rồi **Social**. Làm ở cả A và B. Trang đầu tiên được cache 10 giây.

**Sẽ thấy:** ngay sau khi khởi động, ba bài đầu tiên là:

| Cách xếp hạng | Cửa sổ A (User 64) | Cửa sổ B (User 787) |
|---|---|---|
| Chronological | 19994, 19992, 19991 | 19994, 19992, 19990 |
| Engagement | 19981, 19957, 19821 | 19981, 19957, 19821 |
| Social | 19479, 19445, 19168 | 19997, 19930, 19850 |

- **Chronological:** bài của tài khoản đang follow đứng trước, mới nhất trước.
- **Engagement:** một điểm chung cho mọi người, tính từ like, comment, repost và tuổi bài. Ở đây hai user thấy các bài đầu giống nhau.
- **Social:** hybrid score (điểm kết hợp) của luận văn. Nó dùng việc user follow ai, community của user và các tương tác trước đó, nên hai danh sách khác nhau. Ở A thấy nhiều bài có nhãn community (`c/c5`, `c/c6`) và ít hoặc không có like. Điều này khớp với một kết quả của luận văn: phần lớn mức cải thiện đến từ phần community của điểm (slide 25).

Các số bài có thể đổi sau những bước tiếp theo (một like mới làm đổi điểm) hoặc sau nhiều giờ. Muốn in 10 bài đầu của mỗi cách xếp hạng cho cả hai user, chạy lệnh sau ở một terminal khác:

```bash
npm run demo:users
```

Khi không chọn cách xếp hạng nào, "For you" giống như trước khi có luận văn. Feed mặc định không đổi, vì giả thuyết chính không đạt.

### Bước 3: Explore

**Làm:** ở A, bấm tab **Explore** phía trên.

**Sẽ thấy:** các bài trong một ngày gần nhất. Danh sách gần giống Engagement nhưng không trùng hoàn toàn: Explore dùng cùng điểm số, trên tập bài riêng của nó, và giới hạn số bài của mỗi tác giả.

### Bước 4: tin nhắn trực tiếp theo thời gian thực

**Làm:**

1. Ở B, bấm **Messages** ở thanh bên trái. Bấm **+** (New message), gõ `u0000000064`, rồi bấm **User 64**.
2. Ở A, bấm **Messages**, rồi bấm vào cuộc trò chuyện với **User 787**.
3. Ở B, gõ tin nhắn chậm, rồi gửi bằng nút mũi tên.

**Sẽ thấy:** ở A hiện dấu ba chấm "đang gõ" khi B gõ. Sau đó tin nhắn hiện ra **mà không cần tải lại trang**.

### Bước 5: thông báo theo thời gian thực

**Làm:** để A ở trang bất kỳ. Ở B, mở `http://localhost:3000/u0000000064` và bấm **trái tim** của bài đầu tiên.

**Sẽ thấy:** ở A, một con số hiện trên **Notifications** mà không cần tải lại trang. Mở Notifications ở A: có dòng **"User 787 liked your post"**.

### Bước 6: admin ban thì user bị đăng xuất

**Làm:**

1. Ở A, mở menu tài khoản (nút ba chấm ở cuối thanh bên trái) và bấm **Logout**.
2. Ở A, đăng nhập bằng **Admin**. Trang "For you" của admin trống, vì admin không follow ai.
3. Bấm **Admin Console** ở thanh bên trái. Nó mở trang **Manage Users**. Nếu không mở được, vào thẳng `http://localhost:3000/admin-console/users`.
4. Gõ `u0000000787`, bấm **Search**, và kiểm tra danh sách chỉ còn user này. Sau đó bấm **Ban**.

**Sẽ thấy:** cửa sổ B, không cần bấm gì, chuyển về trang đăng nhập với thông báo **"Your account has been suspended. Please contact support."** Ở A, dòng của user hiện **BANNED**. User 787 không đăng nhập lại được.

Chỉ ban User 787. Lệnh `npm run demo:stop` sẽ gỡ ban.

### Bước 7: một test user được đo thế nào (slide 14 và 15)

Bước này chạy trong terminal. Nó chỉ cần phần cài đặt ở mục 2: không cần app đang chạy và không cần database.

Cách đánh giá như sau. Giấu đi một tương tác thật của user, dựng danh sách bài ứng viên tại thời điểm đó (tối đa 2,000 bài), xếp hạng chúng chỉ bằng các sự kiện xảy ra trước đó, rồi xem bài bị giấu đứng ở vị trí nào. Lệnh dùng cùng package ranking với app, với thiết lập trong `eval/config/runs/p7-main.json`. Các lệnh này dùng bộ dữ liệu **gốc** với mốc thời gian gốc, không dùng bản demo đã dời về hôm nay.

**User 521**, có 2 tương tác trước đó. Bài bị giấu là 18501. `BL2` là điểm của feed Explore hiện tại, còn `H` là hybrid score mới.

```bash
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method BL2 --user 521 --asof 22177045 --before-event 20790 --top 2000 --config p7-main | grep -nx 18501
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method H   --user 521 --asof 22177045 --before-event 20790 --top 2000 --config p7-main | grep -nx 18501
```

**Sẽ thấy** (định dạng là `vị trí:số bài`):

```text
272:18501
1:18501
```

Bài này không có like nào. H đưa nó lên đầu chủ yếu vì hai tương tác trước đó của user đều ở cùng community với nó:

| Phần của H với bài 18501 | Điểm (làm tròn) |
|---|---:|
| engagement (không có like, khoảng 16 giờ tuổi) | −4 |
| phần follow (user có follow tác giả) | 49 |
| phần community | 475 |
| **H** | **520** |

**User 24**, có 1 tương tác trước đó, là trường hợp H **không** giúp được. Bài bị giấu là 18971.

```bash
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method BL2 --user 24 --asof 22406405 --before-event 21935 --top 2000 --config p7-main | grep -nx 18971
npm run -s rank -w @breadit/eval -- --dataset syn-W2M-M --method H   --user 24 --asof 22406405 --before-event 21935 --top 2000 --config p7-main | grep -nx 18971
```

**Sẽ thấy:** `835:18971` và `869:18971`.

Đây là hai ví dụ, không đại diện cho trung bình. Chúng được chọn theo một quy tắc cố định: trong các test user có 1–4 tương tác trước đó và follow ít nhất một tài khoản, lấy user số nhỏ nhất mà H đưa bài bị giấu vào top 10, và user số nhỏ nhất mà H không đưa được. Trong 58 user như vậy, H đưa bài vào top 10 cho 4 user.

Muốn xem 10 bài đầu của một cách xếp hạng, dùng `--top 10` và bỏ phần `| grep ...`. Kết quả của toàn bộ test user nằm trong `.docs/results/p7-report/results.md`.

## 5. Kiểm tra tuỳ chọn

**Thứ tự của feed thật bằng thứ tự của code đánh giá** (slide 7). Chạy `npm run demo:stop` trước. Postgres và Redis phải đang chạy. Lệnh đầu tiên xoá sạch schema `eval_load` rồi nạp dữ liệu gốc vào đó. Test dùng Redis database 2.

```bash
npm run load -w @breadit/eval -- syn-W2M-M
npm run test:parity -w @breadit/backend
```

**Sẽ thấy:** `Tests: 102 passed, 102 total` (chưa tới một phút trên máy đã thử). Test so sánh toàn bộ thứ tự và hai trang đầu của mỗi cách xếp hạng, với 100 cặp user và thời điểm.

**Unit test của code ranking và code đánh giá:**

```bash
npm run test -w @breadit/ranking     # 85 tests pass
npm run verify -w @breadit/eval      # typecheck, then 444 tests pass
```

Lệnh thứ nhất có 85 test đạt. Lệnh thứ hai chạy typecheck, sau đó có 444 test đạt.

**Những gì hướng dẫn này không làm:** nó không chạy lại các thí nghiệm. Việc đó là lệnh `npm run thesis:repro`. Lệnh này cần hai file Digg 2009 tải bằng tay, và chạy khoảng 3 giờ. Nó cũng **xoá rồi tạo lại** các file kết quả và `eval/data/`. Trước khi chạy, hãy đọc phần "Commands" trong `CLAUDE.md` và mục 4 của `.docs/datasets.md`.

## 6. Tắt và dọn dẹp

```bash
npm run demo:stop
```

**Sẽ thấy:** `bans: lifted for u0000000787` (nếu đã làm bước 6), sau đó frontend và backend tắt, và Redis database 3 được xoá sạch.

Muốn tắt cả Postgres và Redis:

```bash
docker compose down
```

Lệnh này vẫn giữ dữ liệu trong database. Mục 7 của [Running_the_App.md](../Running_the_App.md) (bản tiếng Anh) giải thích cách xoá dữ liệu.

Demo chỉ ghi vào database schema `eval_demo` và Redis database 3. Nó không gửi email nào.

## 7. Khi có lỗi

| Vấn đề | Cách xử lý |
|---|---|
| Lệnh báo lỗi trong PowerShell hoặc Git Bash | Chạy lệnh đó trong cửa sổ Ubuntu (mục 2.1) |
| Ubuntu báo không tìm thấy `docker` | Mở Docker Desktop, kiểm tra **Settings > Resources > WSL Integration**, rồi mở cửa sổ Ubuntu mới |
| `port 3000 (or 4000) is in use`, hoặc frontend không khởi động vì `EADDRINUSE` | `npm run demo:stop`. Nếu chương trình khác đang dùng port, hãy tắt nó. Để tìm nó: `ss -ltnp \| grep :3000` trong Ubuntu (ở đó `lsof` không hiện server Next.js), `netstat -ano \| findstr :3000` trong PowerShell nếu là chương trình của Windows, `lsof -nP -iTCP:3000 -sTCP:LISTEN` trên macOS |
| Trình duyệt trên Windows không mở được `http://localhost:3000` | Trong Ubuntu, chạy `curl -I http://localhost:3000/sign-in`. Nếu trả về `200` thì app vẫn chạy, chỉ phần nối sang Windows bị lỗi: chạy `wsl --shutdown` trong PowerShell, mở lại Docker Desktop, rồi làm lại mục 3 |
| `not Node 22`, hoặc npm từ chối cài | `nvm install`, rồi `nvm use` |
| Docker không phản hồi, hoặc `db or redis is not running` | Mở Docker, rồi `docker compose up db redis -d` |
| Port 5433 hoặc 6378 đang bị dùng | Tắt Postgres hoặc Redis khác đang chạy |
| Thiếu `eval/data/syn-W2M-M` | `npm run gen -w @breadit/eval` |
| Lỗi liên quan tới Prisma client | Chạy lại lệnh `npx prisma generate ...` ở mục 2 |
| `Cannot find package ... @breadit/ranking/dist/index.js` | `npm run build -w @breadit/ranking` |
| `Too many requests` khi đăng nhập | Giới hạn là 10 lần đăng nhập mỗi phút. Đợi một phút |
| Bấm đổi feed mà vẫn thấy danh sách cũ | Đợi 10 giây (cache) |
| Backend hoặc frontend không khởi động | Đọc `.claude/state/backend.log` hoặc `.claude/state/demo/frontend.log`, chạy `npm run demo:stop`, rồi khởi động lại |

Nếu demo đã được khởi động từ nhiều giờ trước, chạy `npm run demo:stop` rồi `npm run demo:start` lại.

## 8. Hướng dẫn này đã được kiểm tra thế nào

**Ngày 2026-12-28, cho Windows.** Phần chạy bên trong Ubuntu đã được kiểm tra, nhưng không phải trên máy Windows:

- Trong một container Ubuntu 24.04 mới có Docker riêng, trên máy ảo 8 GB bộ nhớ, với bản clone mới từ GitHub: các công cụ của mục 2.1 (bước 3), mục 2.2, mục 3, bước 7, và các lệnh của mục 5 và 6. Mọi con số trong hướng dẫn đều giống. Với bước 1–6, script chỉ kiểm tra việc đăng nhập, ba cách xếp hạng và việc tải các trang.
- Container đó là ARM. Trên Ubuntu x64 (loại của phần lớn máy Windows) cũng đã kiểm tra phần cài đặt, mã hash của dữ liệu và một lần xếp hạng của bước 7, nhưng chưa chạy app.
- **Chưa kiểm tra:** bước 1 và 2 của mục 2.1, và việc Chrome trên Windows mở app chạy trong Ubuntu. Các phần này viết theo trang chính thức của [WSL](https://learn.microsoft.com/en-us/windows/wsl/install) và [Docker Desktop](https://docs.docker.com/desktop/features/wsl/).

**Ngày 2026-12-01, trên macOS**, trong một bản clone mới của nhánh `test-app` (clone từ bản trên máy của tác giả, không tải từ GitHub), với database trống:

- Đã chạy các lệnh của mục 2, 3, 5, 6 và bước 7. Các package npm, Node và Docker image đã có sẵn trên máy đó. Mục 2 và bước 7 còn được kiểm tra thêm trong một bản clone mới thứ hai, không khởi động demo.
- Bước 1–6 được chạy trong các cửa sổ Chrome ẩn (headless) riêng biệt do script điều khiển, không bấm bằng tay.
- Lần chạy này phát hiện các nút trên trang profile (Message, Follow, Edit profile) chỉ phản hồi ở một dải mỏng phía dưới. Lỗi đã được sửa sau đó. Bản sửa được kiểm tra bằng script trên máy của tác giả, ở năm chiều rộng cửa sổ.
- Ở bước 6, cửa sổ của script đăng nhập admin qua form thì không nhận được cú click nào nữa. Chưa tìm ra nguyên nhân. Khi script đặt thẳng phiên đăng nhập của admin, link **Admin Console**, tìm kiếm, ban và buộc đăng xuất đều chạy đúng với click chuột giả lập.
