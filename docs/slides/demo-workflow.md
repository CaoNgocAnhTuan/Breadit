# Chạy demo Breadit trên Windows

Hướng dẫn này đi từ lúc đã có code trên máy đến hết các bước demo. Mỗi bước ghi rõ cần làm gì, sẽ thấy gì, và bước đó cho thấy điều gì. Tên nút và thông báo của chương trình được giữ nguyên tiếng Anh.

| Phần | Chạy ở đâu |
|---|---|
| Postgres, Redis | Docker |
| Backend (port 4000) | Cửa sổ PowerShell thứ nhất |
| Frontend (port 3000) | Cửa sổ PowerShell thứ hai |

Dữ liệu demo là dữ liệu **được sinh ra** (bộ synthetic `syn-W2M-M`): 1.000 user và 20.000 bài. Không có dữ liệu của người dùng thật. Vì vậy mọi bài có tên dạng `Post <số>`, và mọi user dùng chung một ảnh mặc định.

## 1. Cần có gì

- **Docker Desktop**, đang mở.
- **Node.js 22 hoặc 24.** Kiểm tra bằng `node -v`. Với Node 24, lệnh `npm ci` ở mục 2 phải thêm một tuỳ chọn.
- **git** và **Chrome**.
- **Code** ở nhánh `test-app`, không phải `main`, đã cập nhật bản mới nhất (mục 2).
- **File `.env`** đã được gửi. Giữ nguyên, không cần sửa.
- **Dữ liệu demo** đã có sẵn trong repo: `datasets/breadit-demo.sql` (3,6 MB).

Các port sau phải đang trống: 3000, 4000, 5433 (Postgres) và 6378 (Redis).

## 2. Cài đặt (làm một lần)

Mọi lệnh chạy trong PowerShell, từ thư mục gốc của repo.

Nếu chưa có code:

```powershell
git clone --branch test-app https://github.com/CaoNgocAnhTuan/Breadit.git
cd Breadit
```

Nếu đã có code, lấy bản mới nhất:

```powershell
git checkout test-app
git pull
```

Cài package và build hai package dùng chung:

```powershell
npm ci
npx prisma generate --schema=apps/backend/prisma/schema.prisma
npm run build -w "@breadit/shared"
npm run build -w "@breadit/ranking"
```

**Nếu dùng Node 24**, thay lệnh đầu tiên bằng lệnh dưới đây, vì repo được khoá ở Node 22. Ba lệnh sau giữ nguyên.

```powershell
npm ci --engine-strict=false
```

Khi đó npm vẫn hiện cảnh báo `EBADENGINE`, và lúc chạy app có thêm vài dòng `DeprecationWarning`. Có thể bỏ qua cả hai.

Mỗi khi chạy lại `npm ci`, phải chạy lại cả ba lệnh sau nó.

## 3. Khởi động (mỗi lần demo)

### 3.1 Bật database và nạp dữ liệu

```powershell
docker compose up db redis -d
docker compose ps
```

Đợi đến khi `db` và `redis` đều ở trạng thái `healthy`, rồi nạp dữ liệu:

```powershell
docker compose cp datasets/breadit-demo.sql db:/tmp/demo.sql
docker compose exec db psql -U breadit -d breadit -q -f /tmp/demo.sql
```

**Sẽ thấy:** dòng cuối có `demo data ready`, 1001 user (1.000 user và một admin) và 22212 bài (20.000 bài và 2.212 repost).

Sau đó chạy các migration (thay đổi cấu trúc database) mà file SQL chưa có. Chúng thêm luật chặn like, save, repost và follow trùng (bug T6):

```powershell
$env:DATABASE_URL="postgresql://breadit:breaditpassword@localhost:5433/breadit?schema=eval_demo"
npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
```

**Sẽ thấy:** `20261231120000_unique_interactions` trong danh sách, rồi `All migrations have been successfully applied.`

Luôn chạy đủ cả hai dòng: thiếu dòng `$env:`, lệnh sẽ chạy trên database thường. Mỗi lần nạp lại file SQL phải chạy lại, vì file đưa `eval_demo` về cấu trúc cũ.

Hãy nạp lại file này **ngay trước mỗi buổi demo**. File tự dời thời gian để hoạt động mới nhất rơi vào lúc nạp, vì feed chỉ xếp hạng các bài trong 7 ngày gần nhất. Nó chỉ thay dữ liệu trong schema `eval_demo` (một vùng riêng trong database), không đụng tới dữ liệu khác.

### 3.2 Cửa sổ 1: backend

```powershell
$env:DATABASE_URL="postgresql://breadit:breaditpassword@localhost:5433/breadit?schema=eval_demo"
$env:REDIS_URL="redis://localhost:6378"
npm run dev -w "@breadit/backend"
```

**Sẽ thấy:** dòng `Backend listening on http://0.0.0.0:4000`.

Hai dòng `$env:` chỉ có tác dụng trong cửa sổ này và được ưu tiên hơn file `.env`. Nếu thiếu dòng `DATABASE_URL`, app sẽ mở dữ liệu thường, không phải dữ liệu demo.

### 3.3 Cửa sổ 2: frontend

Frontend chạy bản production: build trước, rồi chạy bản đã build.

```powershell
$env:BACKEND_INTERNAL_URL="http://localhost:4000"
npm run build
npm run start
```

**Sẽ thấy:** lệnh build chạy xong và in ra bảng các trang. Sau đó là dòng `Ready in ...` và địa chỉ `http://localhost:3000`.

Phải build lại sau mỗi lần `git pull`, nếu không frontend vẫn chạy code cũ. Khi code không đổi, chỉ cần chạy dòng `$env:` và `npm run start`.

### 3.4 Tài khoản và cửa sổ trình duyệt

| Vai trò | Tên gọi ở đây | Đăng nhập bằng | Mật khẩu |
|---|---|---|---|
| User có nhiều lịch sử (28 tương tác, follow 426 tài khoản) | **User 64** | `u0000000064@example.com` | `password` |
| User có ít lịch sử (2 tương tác, follow 273 tài khoản) | **User 787** | `u0000000787@example.com` | `password` |
| Admin | **Admin** | `demo-admin@example.com` | `password` |

Mở hai cửa sổ Chrome, mỗi cửa sổ rộng hơn khoảng 1.270 px (hẹp hơn thì thanh bên trái chỉ còn icon):

- **Cửa sổ A:** cửa sổ thường, dùng cho User 64.
- **Cửa sổ B:** cửa sổ ẩn danh (Ctrl+Shift+N), dùng cho User 787.

Không cần mở trước từng trang: với bản đã build, lần mở đầu tiên không phải chờ biên dịch.

## 4. Các bước demo

### Bước 1: đăng nhập

**Làm:** mở `http://localhost:3000/sign-in` ở cả hai cửa sổ. Ở A đăng nhập User 64, ở B đăng nhập User 787. Dùng email, không dùng username.

**Sẽ thấy:** cả hai cửa sổ hiện "For you" có bài. Nếu Chrome hiện cảnh báo về mật khẩu thì đóng lại: `password` chỉ là mật khẩu demo.

### Bước 2: ba cách xếp hạng

**Làm:** ở "For you", bấm **Chronological**, rồi **Engagement**, rồi **Social**. Làm ở cả A và B.

**Sẽ thấy:** ngay sau khi nạp dữ liệu, ba bài đầu tiên là:

| Cách xếp hạng | Cửa sổ A (User 64) | Cửa sổ B (User 787) |
|---|---|---|
| Chronological | 19994, 19992, 19991 | 19994, 19992, 19990 |
| Engagement | 19981, 19957, 19821 | 19981, 19957, 19821 |
| Social | 19479, 19445, 19168 | 19997, 19930, 19850 |

- **Chronological:** bài của tài khoản đang follow đứng trước, mới nhất trước.
- **Engagement:** một điểm chung cho mọi người, tính từ like, comment, repost và tuổi bài. Vì vậy hai user thấy các bài đầu giống nhau.
- **Social:** điểm kết hợp (hybrid) của luận văn. Nó cộng thêm việc user follow ai, và user đã tương tác với tác giả và community nào. Vì vậy hai danh sách khác nhau.

Khi không chọn cách nào, "For you" giống như trước khi có luận văn. Feed mặc định không đổi, vì giả thuyết chính (H1) không đạt.

### Bước 3: hai like làm đổi feed Social

**Làm, ở cửa sổ B (User 787):**

1. Bấm **Social**. Mười bài đầu đều có nhãn **Community 4**.
2. Mở `http://localhost:3000/c/c1` và bấm **trái tim** của hai bài đầu tiên (19961 và 19947).
3. Đợi 10 giây (trang đầu của feed được cache 10 giây), rồi mở lại "For you" và bấm **Social**.

**Sẽ thấy:** mười bài đầu giờ đều có nhãn **Community 1**, bắt đầu bằng 19783, 19754, 19679.

Bước này cho thấy feed Social dùng ngay hành vi mới của user. Nó cũng cho thấy một điểm yếu: với user có ít lịch sử, chỉ hai like là đủ để một community chiếm cả mười bài đầu. Với User 64 (28 tương tác), hai like như vậy không làm đổi mười bài đầu.

### Bước 4: Explore

**Làm:** ở A, bấm tab **Explore** phía trên.

**Sẽ thấy:** danh sách gần giống Engagement nhưng không trùng hoàn toàn. Explore dùng cùng điểm số, trên tập bài riêng của nó, và giới hạn số bài của mỗi tác giả.

### Bước 5: tin nhắn theo thời gian thực

**Làm:**

1. Ở B, bấm **Messages** ở thanh bên trái. Bấm **+** (New message), gõ `u0000000064`, rồi bấm **User 64**.
2. Ở A, bấm **Messages**, rồi bấm vào cuộc trò chuyện với **User 787**.
3. Ở B, gõ tin nhắn chậm, rồi bấm Enter (hoặc nút mũi tên) để gửi.

**Sẽ thấy:** ở A hiện dấu ba chấm "đang gõ" khi B gõ. Sau đó tin nhắn hiện ra mà không cần tải lại trang.

### Bước 6: thông báo theo thời gian thực

**Làm:** để A ở trang bất kỳ. Ở B, mở `http://localhost:3000/u0000000064` và bấm **trái tim** của bài đầu tiên.

**Sẽ thấy:** ở A, một con số hiện trên **Notifications** mà không cần tải lại trang. Mở Notifications ở A: có dòng "User 787 liked your post".

### Bước 7: admin ban thì user bị đăng xuất

**Làm:**

1. Ở A, bấm vào tên của mình ở cuối thanh bên trái, rồi bấm **Logout**.
2. Ở A, đăng nhập bằng **Admin**. "For you" của admin trống, vì admin không follow ai.
3. Bấm **Admin Console** ở thanh bên trái để mở trang **Manage Users**. Nếu không mở được, vào thẳng `http://localhost:3000/admin-console/users`.
4. Gõ `u0000000787`, bấm **Search**, kiểm tra danh sách chỉ còn user này, rồi bấm **Ban**.

**Sẽ thấy:** cửa sổ B, không cần bấm gì, chuyển về trang đăng nhập với thông báo "Your account has been suspended. Please contact support." Ở A, dòng của user hiện **BANNED**. Nếu User 787 đăng nhập lại, app chỉ hiện "Your account has been suspended."

Chỉ ban User 787. Muốn gỡ ban, bấm **Unban** ở cùng chỗ, hoặc nạp lại dữ liệu (mục 5).

## 5. Tắt và chạy lại

**Tắt:** bấm Ctrl+C ở hai cửa sổ PowerShell (nếu được hỏi `Terminate batch job (Y/N)?` thì gõ `Y`), rồi chạy:

```powershell
docker compose down
```

Lệnh này vẫn giữ dữ liệu trong database.

**Chạy lại từ đầu:** tắt backend và frontend trước, rồi làm lại từ mục 3.1. Nạp lại file SQL sẽ xoá các like, tin nhắn và ban của lần demo trước, và dời thời gian về hiện tại.

## 6. Một test user được đo thế nào

Phần này chạy trên máy của tác giả. Code đánh giá hiện chưa chạy được trên Windows, còn app thì không bị ảnh hưởng.

Cách đánh giá: giấu đi một tương tác thật của user, dựng danh sách bài ứng viên tại thời điểm đó (tối đa 2.000 bài), xếp hạng chúng chỉ bằng các sự kiện xảy ra trước đó, rồi xem bài bị giấu đứng thứ mấy. Phần đánh giá và app dùng cùng một package ranking.

| User | Tương tác trước đó | Bài bị giấu | Điểm của Explore (BL2) | Điểm hybrid (H) |
|---|---:|---:|---:|---:|
| 521 | 2 | 18501 | hạng 272 | **hạng 1** |
| 24 | 1 | 18971 | hạng 835 | hạng 869 |

Bài 18501 không có like nào. H đưa nó lên đầu chủ yếu vì hai tương tác trước đó của User 521 đều ở cùng community với nó. User 24 là trường hợp H không giúp được.

Đây là hai ví dụ, không đại diện cho trung bình. Trong 58 test user có 1–4 tương tác trước đó và follow ít nhất một tài khoản, H đưa bài bị giấu vào top 10 cho 4 user. Kết quả đầy đủ nằm trong `.docs/results/p7-report/results.md`.

## 7. Khi có lỗi

| Vấn đề | Cách xử lý |
|---|---|
| `running scripts is disabled on this system` | Chạy `Set-ExecutionPolicy -Scope Process Bypass` trong cửa sổ đó, rồi chạy lại lệnh |
| `npm ci` dừng với lỗi `Unsupported engine` | Node không phải bản 22. Với Node 24, chạy `npm ci --engine-strict=false`. Với bản khác, cài Node 22 rồi mở cửa sổ PowerShell mới |
| Lỗi `EPERM` khi chạy `npx prisma generate` | Tắt backend (Ctrl+C), rồi chạy lại |
| Không tìm thấy `@breadit/ranking` hoặc `@breadit/shared` | Chạy lại hai lệnh `npm run build` ở mục 2 |
| Docker không phản hồi | Mở Docker Desktop, đợi nó chạy xong, rồi thử lại |
| Port đang bị dùng (`EADDRINUSE`, `port is already allocated`) | Tìm chương trình đang dùng: `netstat -ano \| findstr :3000` (đổi số port nếu cần). Số cuối dòng là PID, tắt nó trong Task Manager |
| Đăng nhập báo sai email hoặc mật khẩu | Backend đang mở database thường. Tắt backend, đặt lại `$env:DATABASE_URL` như mục 3.2. Nếu vẫn sai, nạp lại file SQL |
| Backend báo không kết nối được `redis` | Đặt lại `$env:REDIS_URL` như mục 3.2 |
| Đăng nhập được nhưng trang trống hoặc lại về trang đăng nhập | Kiểm tra `$env:BACKEND_INTERNAL_URL` ở cửa sổ 2 (mục 3.3), và backend còn đang chạy |
| Feed trống hoặc rất ít bài | Dữ liệu đã nạp từ nhiều ngày trước. Nạp lại file SQL |
| `Too many requests` khi đăng nhập | Giới hạn là 10 lần đăng nhập mỗi phút. Đợi một phút |
| Bấm đổi feed mà vẫn thấy danh sách cũ | Đợi 10 giây (cache) |

## 8. Hướng dẫn này đã được kiểm tra thế nào

Ngày 2026-12-28, trên **macOS**, với một bản clone mới từ GitHub và database trống:

- Đã chạy các lệnh ở mục 2, 3 và 5 bằng terminal của macOS (ở đó biến môi trường được đặt theo cú pháp khác với `$env:`). Lần đó mục 3.3 còn dùng `npm run dev`.
- Một script đã gọi backend và tải các trang của frontend. Danh sách bài ở bước 2 và 3 đúng như trong hướng dẫn. Tín hiệu đang gõ, tin nhắn, thông báo và lệnh buộc đăng xuất đều tới nơi. Sau khi nạp lại file SQL, ban và tin nhắn cũ đã mất.
- Đã thử như trên với cả Node 22.23.4 và Node 24.24.0, kết quả giống nhau. Riêng việc nạp lại dữ liệu sau khi ban chỉ thử với Node 22.
- Các số ở mục 6 được chạy lại trên máy của tác giả và vẫn đúng.

Ngày 2026-12-31, mục 3.1 có thêm bước chạy migration (bug T6). **Bước này chưa được thử trên Windows.**

Ngày 2026-12-29, mục 3.3 đổi sang bản production (`npm run build`, rồi `npm run start`). Trên macOS, hai lệnh này đã chạy được và trang đăng nhập mở được. **Chúng chưa được thử trên Windows.**

**Chưa kiểm tra:** chạy trên máy Windows thật, và bấm tay từng bước trên trình duyệt trong lần này. Vì vậy hãy chạy thử một lần trước buổi demo.
