# 13 · Bản đồ code và các luồng chính

[Guidance Manual](../Guidance-Manual.md) · [English](../en/13-codebase-map.md) · Tiếng Việt

**Đọc xong bạn có thể:** nói được mỗi tính năng nằm ở đâu, lần theo năm luồng trong code thật, giải thích frontend và database, và biết phải mở file nào khi hội đồng bảo "cho xem".

Đọc [12](12-platform-and-real-time.md) cho đường đi của một request, socket và cache, và [08](08-system-and-feed.md) cho feed. File này nói phần còn lại.

**Số dòng** lấy theo commit `a37d75d` (2026-11-28). Khi code đổi, hãy tìm theo tên hàm.

---

## 1. Repository

| Thư mục | Là gì |
|---|---|
| `apps/frontend` | App Next.js 15 (React 19). Không có database và không có API route riêng |
| `apps/backend` | NestJS 10 trên Fastify, Prisma 6, PostgreSQL 16, Redis 7, Socket.IO |
| `packages/shared` | Các kiểu TypeScript mà frontend import |
| `packages/ranking` | Code xếp hạng của thesis. Thuần: không database, đồng hồ hay ngẫu nhiên |
| `eval` | Phần đánh giá offline. Không ai import nó |
| `scripts` | Demo, repro, benchmark E7, load test và các kiểm tra thesis |
| `docs`, `.docs` | Tài liệu. Không có code ứng dụng |

**Một quy tắc:** logic xếp hạng chỉ nằm trong `packages/ranking`. Backend và `eval` đều gọi nó.

## 2. Backend

Mọi route bắt đầu bằng `/api`. Có **13 controller và 72 route**. Một module thường gồm `x.controller.ts` (route và guard) và `x.service.ts` (phần việc).

| Module (`apps/backend/src/`) | Số route | Làm gì |
|---|---:|---|
| `auth` | 8 | đăng ký, đăng nhập, đăng xuất, me, mã email, đặt lại mật khẩu; các guard |
| `posts` | 6 | các feed, một bài, tạo, sửa, xoá, report |
| `feed` | 0 | các feed `algo`: nạp dữ liệu và gọi `@breadit/ranking` (được `posts` gọi) |
| `interactions` | 3 | like, lưu, repost |
| `comments` | 5 | liệt kê, tạo, sửa, xoá, like một comment |
| `users` | 12 | hồ sơ, follow, block, bài đã lưu, gợi ý |
| `communities` | 16 | tạo, tham gia, nội quy, vai trò, ban trong community, duyệt bài |
| `messages` | 8 | cuộc trò chuyện, tin nhắn, trạng thái đã đọc |
| `notifications` | 3 | danh sách và "đánh dấu đã đọc"; đồng thời chứa **gateway Socket.IO** |
| `search` | 1 | bài, user, hashtag và community |
| `hashtags` | 2 | tag thịnh hành, bài của một tag |
| `uploads` | 1 | tải file lên |
| `admin` | 6 | user, ban và unban, report |
| `health` | 1 | trạng thái |

Module phụ không có route: `cache`, `redis`, `prisma`, `block`, `throttle`, `common`.

### 2.1 Một request đi vào thế nào

```
giới hạn tốc độ (toàn cục) → guard của route → ValidationPipe → controller → service → AllExceptionsFilter khi có lỗi
```

- **Giới hạn tốc độ:** 1,000 request trong 60 giây cho mỗi route và mỗi IP (đổi bằng `THROTTLE_LIMIT`, `throttle/throttle.config.ts`). Các route auth có giới hạn riêng: register, login và verify 10 lần mỗi phút; resend, forgot và reset 5 lần mỗi phút. `GET /api/auth/me` không bị giới hạn.
- **Thiết lập chung** (`app.setup.ts:17`): cookie; multipart tối đa 500 MB và 10 file; `/uploads/` được phục vụ kèm `nosniff`; CORS cho `FRONTEND_URL` có cookie; validation pipe bỏ các trường mà DTO không khai báo.

### 2.2 Các guard

| Guard | Kiểm tra gì | Đọc từ đâu |
|---|---|---|
| `JwtAuthGuard` | cookie phiên hợp lệ, nếu không thì 401 | Redis; database nếu thiếu bản sao phiên bản |
| `OptionalJwtAuthGuard` | cùng phép kiểm tra, nhưng cookie hỏng thì coi là "khách" | như trên |
| `BannedUserGuard` | user không bị ban, nếu không thì 403 | database, mỗi lần |
| `EmailVerifiedGuard` | email đã xác minh, nếu không thì 403. Token ghi "đã xác minh" thì qua mà không cần đọc | database, chỉ khi token ghi "chưa xác minh" |
| `RolesGuard` + `@Roles('ADMIN')` | vai trò | vai trò **ghi trong token** |

Hai guard đầu điền `req.user`, nên phải đứng trước. Một thao tác ghi điển hình có: `JwtAuthGuard, BannedUserGuard, EmailVerifiedGuard`.

## 3. Năm luồng đi qua code

### 3.1 Đăng ký, đăng nhập, đăng xuất

| Bước | Chuyện gì xảy ra | Code |
|---|---|---|
| Đăng ký | kiểm tra email và username còn trống; băm mật khẩu bằng bcrypt (cost 10); tạo user; tạo mã 6 số (`crypto.randomInt`), sống 15 phút, trong `VerificationToken`; gửi email | `auth.service.ts:185`, `:104` |
| Xác minh | đếm lần thử trong Redis (`auth:verify-tries:<email>`, tối đa 5 lần trong 15 phút, sau đó 429); kiểm tra mã; đặt `emailVerified` | `auth.service.ts:296` |
| Đăng nhập | so mật khẩu; ký JWT (HS256, 30 ngày) gồm user id, username, email, `emailVerified`, role, `banned`, `pwv` và một `jti` ngẫu nhiên; đặt cookie `breadit_session` (httpOnly, sameSite lax, secure khi production) | `auth.service.ts:207` |
| Mỗi request | kiểm tra chữ ký; một lệnh `MGET` đọc key blacklist và bản sao phiên bản mật khẩu; từ chối token đã logout hoặc token có `pwv` cũ | `session.ts:51` (`readSession`) |
| Đăng xuất | ghi `jti` vào `auth:blacklist:<jti>` cho tới khi token hết hạn; xoá cookie | `auth.service.ts:251` |
| Đặt lại mật khẩu | lưu hash mới và cộng 1 vào `passwordVersion` trong một lần update; chép số đó vào Redis. Mọi phiên cũ ngừng hoạt động | `auth.service.ts:349` |

**Vì sao cần cả blacklist lẫn phiên bản?** JWT còn hiệu lực tới khi hết hạn, và server không giữ bảng phiên. Đăng xuất phải chặn **một** token (blacklist). Đặt lại mật khẩu phải chặn **tất cả** token cũ (phiên bản). `readSession` là phép kiểm tra duy nhất cho cả HTTP và socket.

### 3.2 Đăng một bài

`POST /api/posts` · guard: JWT, banned, đã xác minh email · `posts.service.ts:458`

1. Kiểm tra chữ. Nếu là repost thì bài gốc phải tồn tại.
2. Nếu là bài community: community tồn tại, user không bị ban ở đó, và **là thành viên** (quy tắc D1).
3. Lưu file (`uploads.service.ts:57`): chỉ nhận loại ảnh và video. Nếu có cấu hình Cloudinary thì lưu lên đó; nếu không thì lưu xuống đĩa, ảnh được mã hoá lại thành JPEG.
4. Tạo `Post`. Bài community chỉ được duyệt ngay nếu người đăng là OWNER hoặc MOD; nếu không thì chờ duyệt.
5. Cộng 1 vào `v:user` của tác giả, để feed đã cache của tác giả bị miss.
6. Đọc các `#hashtag` và lưu.
7. Đọc các `@mention`. **Chỉ những user mà tác giả follow** mới có mention và nhận thông báo.
8. Bài community: nếu người quản lý đăng thì báo cho mọi thành viên khác; nếu không thì báo cho owner và mod.

**Duyệt bài** (`communities.service.ts:385`): chỉ OWNER hoặc MOD. APPROVE giữ nguyên `updatedAt` (để bài không hiện "đã sửa"), tăng `v:user` của người duyệt và tác giả, rồi báo cho thành viên. REMOVE là xoá mềm. Bài đang chờ chỉ hiện với tác giả và người quản lý community (`visibility.ts:10`, `canSeePost`); người khác nhận 404.

### 3.3 Một lượt like, và thông báo trực tiếp

```
nút bấm → POST /api/posts/:id/like → các guard → InteractionsService.toggleLike
       → tạo dòng Like → NotificationsService.emit('LIKE') (không chờ)
       → lưu dòng Notification → gateway.server.to(<username người nhận>).emit('getNotification')
       → components/LiveUpdates.tsx trên trình duyệt của người nhận
```

- `interactions.service.ts:29`: bài phải còn sống và tôi được phép thấy. Gọi lần hai thì bỏ like.
- `notifications.service.ts:17`: không tự gửi thông báo cho chính mình. Dòng được lưu **trước** khi đẩy, nên user đang offline vẫn thấy sau.
- Câu trả lời cho người like không bị chậm: lời gọi thông báo không được chờ.

Follow (`users.service.ts:305`) và report (`posts.service.ts:755`, báo cho mọi admin) dùng cùng hàm `emit`.

### 3.4 Một tin nhắn riêng

1. **Mở cuộc trò chuyện** (`messages.service.ts:201`): bị từ chối nếu một trong hai đã block người kia. Dùng lại cuộc trò chuyện đã có hoặc tạo mới.
2. **Gửi** (`messages.service.ts:277`): tôi phải là thành viên, không có block, và tin phải có chữ hoặc media. Một transaction lưu tin và cập nhật thời gian cuộc trò chuyện. Sau đó `newMessage` được gửi vào **room của người kia** (username của họ).
3. **Đã đọc** (`messages.service.ts:329`): lưu `lastReadAt` và gửi `messageRead` cho người kia.
4. **Đang gõ:** không đụng database. Socket chỉ vào được `conversation:<id>` khi database xác nhận nó là thành viên (`notifications.gateway.ts:107`). `userTyping` mang username lấy từ phiên đăng nhập, không lấy từ client. Ở frontend: `hooks/useTypingIndicator.ts`.

**Nơi lắng nghe `newMessage`:** chỉ có `components/LiveUpdates.tsx`. Nó ghi vào cache của TanStack Query, còn khung chat, các danh sách, popup và badge đọc từ đó.

### 3.5 Admin ban một user

`POST /api/admin/users/:id/ban` · guard: JWT + vai trò ADMIN · `admin.service.ts:46`

1. Bị từ chối nếu là tài khoản của chính mình hoặc của admin khác (400).
2. Đặt `User.banned = true`.
3. Gửi `accountBanned` vào room của user đó.
4. Trên trình duyệt, `components/Socket.tsx` gọi logout và chuyển tới `/sign-in?banned=true`.

**Hai lớp phòng thủ.** Sự kiện socket chỉ để phản ứng nhanh. Chốt chặn thật là `BannedUserGuard`, vốn đọc database, nên user bị ban dù còn cookie cũ cũng không ghi được.

**Block** giữa hai user thì khác (`users.service.ts:335`): một transaction tạo block **và xoá follow theo cả hai chiều**. Sau đó xoá cache danh sách người bị block, cache follow và tăng `v:user` của cả hai. Các danh sách bài, user, tìm kiếm, thông báo và tin nhắn đều loại người bị block (`block.service.ts:59`).

## 4. Frontend

**29 page và 45 component** trong `apps/frontend/src/`.

| Phần | Làm gì |
|---|---|
| `middleware.ts` | chỉ kiểm tra cookie **có tồn tại**, nếu không thì chuyển tới `/sign-in`. Kiểm tra thật nằm ở backend |
| `app/(board)/` | app chính, ba cột. Layout là server component: đọc phiên, hiện "đã bị khoá" cho user bị ban, và hiện banner khi email chưa xác minh |
| `app/(board)/@modal` | parallel route: `compose/post` mở thành cửa sổ nằm trên trang hiện tại |
| `app/admin-console/` | các trang admin |
| `app/sign-in`, `sign-up`, `verify`, `forgot-password`, `reset` | các trang công khai |
| `components/` | giao diện. `Feed` và `InfiniteFeed` hiển thị bài |
| `lib/session.ts` | `getSession` và `serverFetch` (phía server) |
| `lib/api.ts` | `api`, `apiMultipart`, `jsonOrThrow` (phía trình duyệt) |
| `socket.ts` | **một** kết nối Socket.IO cho cả trang |
| `providers/` | phiên đăng nhập và TanStack Query |

**Hai cách gọi dữ liệu. Phải nắm chắc phần này.**

| | Server component | Client component |
|---|---|---|
| Hàm | `serverFetch()` | `api()`, `apiMultipart()` |
| Địa chỉ | `BACKEND_INTERNAL_URL` (trong Docker) | `NEXT_PUBLIC_BACKEND_URL` (từ trình duyệt) |
| Cookie | tự chép từ request đi vào | trình duyệt tự gửi (`credentials: 'include'`) |

Khi tải file lên, không đặt `Content-Type`, để trình duyệt tự thêm boundary của multipart. `jsonOrThrow` biến lỗi HTTP thành exception, nên phần thân của lỗi không bao giờ bị đọc nhầm thành một trang bài (bug B4).

**Cuộn vô hạn:** `Feed` render trang 1 ở server. `InfiniteFeed` dùng `useInfiniteQuery` với key `["posts", user, feed, communityId, algo]` và `nextCursor` của server.

## 5. Database

`apps/backend/prisma/schema.prisma` có **25 model**. ERD trong thesis (Figure 11) vẽ 23 cái: bỏ `Account` và `Session`, vì không code nào đọc chúng.

| Nhóm | Model |
|---|---|
| User | `User`, `Account`, `Session`, `VerificationToken`, `Follow`, `Block` |
| Bài viết | `Post`, `PostMedia`, `Like`, `SavedPosts`, `Hashtag`, `PostTag`, `Mention`, `Report` |
| Comment | `Comment`, `CommentMedia`, `CommentLike` |
| Community | `Community`, `CommunityMember`, `CommunityRule`, `CommunityBannedUser` |
| Tin nhắn và thông báo | `Conversation`, `ConversationMember`, `Message`, `Notification` |

**Năm điều cần biết:**
1. Một bảng `Post` chứa bài viết, **repost** (`rePostId`) và bài trả lời (`parentPostId`). Comment có bảng riêng.
2. Bài và comment bị **xoá mềm** (`deletedAt`). Bỏ like hoặc unfollow là **xoá cứng**.
3. `communityId` để trống với bài không thuộc community. `isApproved` là false khi bài community đang chờ duyệt.
4. `Follow` và `CommunityMember` có `createdAt`. Việc xếp hạng as-of cần cột này.
5. **Like, save, follow và plain repost chỉ được lưu một lần.** Database từ chối dòng thứ hai (unique key trên `Like`, `SavedPosts` và `Follow`, và một partial unique index cho plain repost) và từ chối tự follow mình. Bug T6, sửa ngày 2026-12-31.

**Phần xếp hạng đọc gì:** các bài gốc, follow và membership của user kèm thời gian, like, comment còn sống, repost, và danh sách người bị block.

**Đổi schema** phải có migration thật, vì Docker chạy `prisma migrate deploy`. Thesis thêm một cột, `User.passwordVersion`, và các luật ở điểm 5.

## 6. Redis chứa gì

| Việc | Key | Thời gian sống |
|---|---|---|
| Token đã đăng xuất | `auth:blacklist:<jti>` | tới khi token hết hạn |
| Bản sao phiên bản mật khẩu | `auth:pwv:<userId>` | 1 giờ |
| Số lần thử mã email | `auth:verify-tries:<email>` | 15 phút |
| JSON đã cache: feed và tìm kiếm | `feed:…`, `search:…` | 10 giây |
| Follow và community đã cache | `graph:follows:<id>`, `graph:communities:<id>` | 300 giây, bị xoá khi có thay đổi |
| JSON cache khác | tag thịnh hành, người bị block, số tin chưa đọc | ngắn |
| Phiên bản cache của một user | `v:user:<id>` | không giới hạn |
| Bộ đếm giới hạn tốc độ; adapter của Socket.IO | do thư viện đặt | |

`getOrSetJson` (`cache.service.ts:117`) giữ một khoá ngắn, để khi một mục hết hạn thì chỉ một request dựng lại, các request khác chờ. `REDIS_HTTP_CACHE_ENABLED=false` tắt cache JSON. Xem thêm: [12 §4](12-platform-and-real-time.md).

## 7. "Muốn đổi … thì mở đâu?"

| Muốn đổi … | Mở |
|---|---|
| công thức xếp hạng | `packages/ranking/src/scorers.ts` (phương pháp mới cần id mới, một lần chạy offline mới, và parity test) |
| dữ liệu mà feed live nạp | `apps/backend/src/feed/feed.service.ts:53` |
| α, β của feed live | `feed/feed.constants.ts` (một unit test so chúng với run config đã duyệt) |
| các chế độ feed và cursor | `posts/posts.service.ts:187` (`findAll`), `feed/feed.options.ts` |
| ai được thấy bài đang chờ duyệt | `posts/visibility.ts` |
| một sự kiện socket | `notifications/notifications.gateway.ts` và component lắng nghe nó |
| database | `prisma/schema.prisma`, rồi tạo migration |
| thêm host chứa ảnh | `next.config.ts` (`images.remotePatterns`) |

## 8. Điểm yếu: hãy tự nói trước khi bị hỏi

- **Không có unique key cho cặp người của một cuộc trò chuyện** (N3), nên các request cùng lúc có thể tạo hai luồng chat. Danh sách còn mở nằm trong `.docs/Bugs Report.md`.
- **`BannedUserGuard` không nằm trên mọi route.** Test của nó phủ các thao tác ghi như đăng bài, comment, tải file và nhắn tin. Một số route đọc, và "đánh dấu thông báo đã đọc", chỉ có `JwtAuthGuard`. Vì vậy user bị ban mà còn cookie hợp lệ vẫn đọc được qua các route đó.
- **`RolesGuard` tin vào vai trò ghi trong token.** App không có route nào đổi vai trò.
- **Mã email được lưu dạng chữ thường** trong `VerificationToken`, trong 15 phút. Nó được giới hạn bằng 5 lần thử.
- **Socket đã mở sẵn** vẫn mở sau khi đăng xuất hoặc đặt lại mật khẩu.
- **Không có test tự động cho frontend**, và không có test đo tin nhắn đến nhanh thế nào.
- **Các feed `algo` nạp cả cửa sổ 7 ngày** không giới hạn số dòng, để pool giống hệt phần đánh giá. Cách này chạy được ở cỡ demo. Load test (`npm run test:load`) gửi nhiều request cùng lúc trên dữ liệu 1.000 user, nhưng chưa thử dữ liệu lớn hơn.

## 9. Tự kiểm chứng

```bash
npm run test -w @breadit/backend          # unit test
npm run test:it -w @breadit/backend       # app thật trên Postgres và Redis (cần bật db và redis)
npm run test:load                         # nhiều request cùng lúc (cần thêm k6 và syn-W2M-M)
```

| Luồng | File test trong `apps/backend/test/it/` |
|---|---|
| phiên, ban, tải file, số lần thử mã | `security-fixes.it-spec.ts` |
| danh tính và sự kiện của socket | `socket.it-spec.ts` |
| ai thấy được bài đang chờ duyệt | `visibility.it-spec.ts` |
| các feed `algo` | `feed-algo.it-spec.ts`, `feed-default.it-spec.ts`, `feed-options.it-spec.ts` |
| bài community | `community-post.it-spec.ts` |
| like, save, repost và follow cùng một lúc | `toggle-race.it-spec.ts` |

## 10. Câu hỏi

1. Một user đặt lại mật khẩu trên điện thoại. Phiên trên laptop sẽ ra sao, và dòng code nào quyết định?
2. Vì sao dòng thông báo được lưu trước khi đẩy?
3. Vì sao frontend có hai hàm gọi dữ liệu?
4. Một user bấm like cùng một bài ở hai tab cùng một lúc. Cái gì chặn like trùng, và mỗi request nhận được gì?
5. Admin ban một user trong lúc trình duyệt của người đó đang offline. Sau này cái gì chặn người đó đăng bài?

**Đáp án.** 1: nó ngừng hoạt động ở request kế tiếp, vì `pwv` của nó đã cũ (`readSession`, `session.ts`); socket đã mở thì vẫn còn. 2: user offline vẫn tìm thấy nó trong danh sách. 3: code server chạy trong mạng nội bộ và phải tự chép cookie; code trình duyệt dùng địa chỉ công khai và trình duyệt tự gửi cookie. 4: unique key trên `Like(userId, postId)`: lệnh insert bỏ qua dòng đã có, nên cả hai nhận 200 và `liked: true`, và chỉ request tạo ra dòng đó mới gửi thông báo. 5: `BannedUserGuard`, vốn đọc database trên các route ghi.
