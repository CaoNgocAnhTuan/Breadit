# Plan: refactor toàn bộ report bằng sub-agent, có review và vẽ lại diagram

## Context

Report hiện có 9 chapter, 80 trang, cả file là 105 trang và khoảng 26,000 từ (Chapter 1–9). Tác giả muốn cả report nằm trong 80–95 trang. Kết quả đã chốt, nhưng text dài và kể lại quá trình, Chapter 4 có hình không đọc được khi in (3 flowchart chỉ rộng khoảng 4–5 cm), và chưa bàn về so sánh với For You hiện tại (BL0). Tác giả muốn chạy một lượt: agent viết từng chapter, reviewer góp ý, sửa theo góp ý, vẽ lại diagram bằng draw.io. Tác giả vắng mặt, khi quay lại chỉ đọc **một PDF cuối cùng**: `.docs/Thesis-Report/main.pdf`.

**Không đổi:** kết quả, RQ1/RQ2, H0/H1/H2, claim và thông điệp trong `thesis-plan.md`, giá trị frozen, tên đề tài. Không push, không tag, không branch mới.

## Giới hạn số từ và số trang

Tính cho **cả file PDF**, gồm phần đầu, references và appendix: mục tiêu 92 trang, trần 95. Số từ đếm bằng `texcount` (tính cả chữ trong bảng dài), cùng một cách cho bản cũ và bản mới. Một trang chỉ có chữ chứa khoảng 430 từ.

| Phần | Từ: nay → tối đa | Trang: nay → tối đa | Hình, bảng, algorithm chiếm chỗ |
|---|---|---|---|
| Abstract | 318 → 250 | 1 → 1 | không có |
| 1 Introduction | 2,049 → 1,900 | 5 → 5 | không có |
| 2 Literature Review | 3,342 → 2,400 | 9 → 7 | 1 bảng |
| 3 Methodology | 2,287 → 2,500 | 6 → 8 | 1 algorithm, 1 timeline, 2 bảng, công thức |
| 4 System Analysis and Design | 5,115 → 3,100 | 19 → 13 | 8–9 hình, 2 algorithm, bảng use case gọn |
| 5 Implementation | 4,577 → 3,300 | 12 → 9 | tối đa 3 bảng, 2 listing |
| 6 Experiments and Results | 2,544 → 2,600 | 11 → 12 | 3 biểu đồ, các bảng kết quả, thêm bảng `for-you` |
| 7 Discussion | 2,410 → 2,500 | 5 → 6 | không có |
| 8 Test Cases and Demonstration | 2,422 → 1,600 | 9 → 7 | 8 ảnh màn hình, 1–2 bảng |
| 9 Conclusion and Future Works | 1,261 → 1,100 | 4 → 3 | không có |
| **Chapter 1–9** | **26,007 → 21,000** | **80 → 70** | |
| Phần đầu (bìa, mục lục, danh sách) | | 11 → 11 | |
| References | 44 mục → 28 (luôn dưới 30) | 4 → 3 | |
| Appendix | 3,242 → 2,600 | 10 → 8 | bảng |
| **Cả file** | | **105 → 92** | |

- Đây là mức trần, không phải mức phải viết cho đủ.
- Thiếu chỗ thì cắt theo thứ tự: chỗ lặp, chuyện quá trình, mô tả code. **Không cắt** kết quả H1, giới hạn của nghiên cứu, và nguồn trích dẫn.
- `thesis:check` tự kiểm: chapter vượt số từ là WARN, vượt quá 10% là FAIL; cả file trên 95 trang là FAIL; từ 30 reference trở lên là FAIL.

## References: 44 → 28

**Giữ 28:**
- **Phương pháp và số liệu (14):** `castellano2020`, `meng2020`, `ji2023`, `krichene2020`, `ferraridacrema2019`, `ge2010`, `mcsherry2008`, `smucker2007`, `holm1979`, `sandve2013`, `chaney2018`, `anagnostopoulos2008`, `lerman-digg-archive`, `hogg2012`.
- **Feed ranking thật (6):** `kamath2014`, `twitter2023`, `twitter-code2023`, `xai-x-algorithm`, `reddit-hot`, `shirriff2013`.
- **Social recommendation (8):** `tang2013`, `ma2008`, `wu2019`, `sharma2024`, `sedhain2014`, `chen2009`, và hai bài gần đề tài nhất: `zhou2024`, `jaspal2025`.

**Bỏ 16:**
- Trùng vai trò: `lerman-digg` (cùng bộ dữ liệu với `lerman-digg-archive`), `cestnik1990` (đã có `castellano2020`, bài đọc toàn văn), `canamares2020` (đã có `krichene2020`), `jamali2010` (đã có `ma2008`).
- Chỉ nhắc tên, không đỡ cho lựa chọn nào của thesis: `weyl2025`, `jiang2025`, `dadgar2022`, `akpinar2025`, `stefanopoulos2025`, `lee2022`, `cinus2023`, `chen2026`, `milli2025`, `gauthier2026`, `satuluri2020`, `elkishky2022`.

Trừ `lerman-digg`, 15 mục bị bỏ đều chưa đọc toàn văn (chỉ abstract hoặc bản ghi thư mục).

**Câu về khoảng trống nghiên cứu** phải viết lại cho đúng: nói rõ cách tìm, tìm được 12 bài từ 2022, không abstract nào cộng cả hai tín hiệu vào điểm engagement, và chỉ cite hai bài gần nhất. Không được viết như thể thesis đã bàn về cả 12 bài. Không thêm reference mới. Super-plan §10 giữ nguyên, vì đó là sổ ghi nguồn.

## Phase 0. Chuẩn bị (tác giả còn ở máy, khoảng 15 phút)

Hook sẽ hỏi khi mình sửa `.claude/` và `scripts/`, nên phần này cần tác giả bấm đồng ý.

1. **Lệnh `/approve report`** (chỉ tác giả gõ được, duyệt trước cho một lượt refactor):
   - `on-prompt.cjs`: xử lý `report` trước khi xét task đang mở (để không duyệt nhầm task Orientation cũ), rồi ghi `.claude/state/report-run`.
   - `lib.cjs` (`thesisReason`): khi lượt này đang mở, cho sửa `chapters/*.tex`, `drafts/` và `scripts/thesis-check/allow-numbers.tsv`. Code khác vẫn bị hỏi như cũ. Tự hết hạn sau 3 ngày.
   - `pre-edit.cjs`, `pre-bash.cjs`: chặn Claude tự ghi file trạng thái này. `task.cjs`: lệnh đóng lượt chạy.
   - Thêm test vào `test-hooks.cjs`; cập nhật `approve.md`, `.claude/README.md`, đoạn "The report" trong `CLAUDE.md`.
2. **Sửa `thesis:check`:** `check.mjs` (hằng `SLIDES`) trỏ tới `docs/slides/Latex/`. Trong file slide, sửa hai đường dẫn `../../` thành `../../../`. Thêm file build của thư mục này vào `.gitignore`. Commit việc chuyển slide (chỉ file `.tex`).
3. **Thêm hai kiểm tra vào `thesis:check`:** giới hạn số từ và số trang ở bảng trên (đổi `TOTAL_PAGES_MAX` từ 120 thành 95), và mở rộng kiểm tra đạo văn (mục riêng bên dưới). Ghi giới hạn mới vào `thesis-plan.md` (Ch.2 còn 7 trang, Ch.4 còn 13), `Report Architecture.md` và super-plan §11 mục 2 (kèm một dòng change log).
4. **Cài draw.io** (`brew install --cask drawio`) và thử xuất PDF bằng dòng lệnh. Xem hình bằng Ghostscript (đã có trên máy).
5. **Vẽ hình mẫu:** hình kiến trúc (`fig4-9-components`), có icon. Hình này chốt font, màu, nét, cỡ chữ cho mọi hình sau. Bảng màu đọc được với người mù màu, mỗi màu một ý nghĩa, xanh dương là phần mới của thesis.
6. **Cập nhật `thesis-report.md`:** rẽ nhánh dùng algorithm, thứ tự gọi dùng sequence, cấu trúc dùng component/ERD; bảng nguồn số liệu để ở file riêng; số reference dưới 30 (nay ghi "about 35").

**Tác giả làm trước khi đi:** xem hình mẫu → gõ `/approve report` → bật auto mode → cắm sạc, mở nắp máy. Mình chạy `caffeinate` để máy không ngủ.

## Phase 1. Bản đồ chung (mình viết)

Thư mục `.docs/works/2026-12-23-report-refactor/`:
- `report-map.md`: với mỗi section có thông điệp một câu, bằng chứng, macro và bảng, hình (tên file, label, caption), trần số từ (chia từ trần của chapter). Kèm danh sách label dùng chung, bảng thuật ngữ, và ai nói gì để không trùng (Chapter 3 định nghĩa, 6 báo số, 7 giải thích; 4 thiết kế, 5 mô tả cái đã xây).
- `facts/chN.md`: bảng nguồn của từng số và tên. `reviews/chN.md`: góp ý và cách xử lý.
- `decisions.md`: việc để tác giả quyết. `progress.md`: đang ở bước nào, để chạy tiếp nếu bị ngắt.

## Phase 2. Viết, vẽ, review theo ba đợt

| Đợt | Agent viết (mỗi dòng một agent) | Chạy song song |
|---|---|---|
| 1 | Ch.2 · Ch.3 · Ch.4 · Ch.5 · Ch.6 | 2 agent diagram |
| 2 | Ch.7 · Ch.8 | sửa diagram |
| 3 | Ch.1 · Ch.9 và abstract · Appendix | |

**Agent viết** (Opus) nhận: bản đồ, `thesis-plan.md`, `thesis-report.md`, danh sách nguồn. Mỗi agent có trần số từ ở bảng trên và chạy `texcount` trước khi nộp. Viết mới từ nguồn, không sửa câu cũ; `.tex` cũ chỉ để biết chủ đề. Mỗi agent chỉ sửa chapter của mình và file `facts/` của mình. Không build, không commit. Số cần thêm vào `allow-numbers.tsv` thì báo lại cho mình.

**Sau mỗi đợt:**
1. Mình build và chạy `thesis:check`.
2. Mỗi chapter có **một reviewer mới** (không biết bài được viết ra sao), chỉ đọc. Reviewer so từng dòng trong bảng nguồn với file gốc, tìm claim quá mức, kết quả âm bị giấu, câu quá giống nguồn, chỗ khó hiểu, chỗ trùng chapter khác. Góp ý xếp BLOCKER / MAJOR / MINOR.
3. Mình kiểm lại từng BLOCKER ở nguồn gốc, lọc góp ý, rồi gửi cho **chính agent đã viết** để sửa. Tối đa hai vòng mỗi chapter.
4. Mình commit từng chapter trên `test-app`.

**Khi gặp việc cần tác giả quyết:** chọn cách viết thận trọng hơn và ghi vào `decisions.md`. Nếu một số không khớp nguồn kết quả: không sửa kết quả, dùng macro và ghi lại.

## Diagram và algorithm

| Hiện tại | Sau refactor |
|---|---|
| 4.3 Đăng bài, 4.4 Lấy trang feed | Algorithm (LaTeX; `main.tex` đã có sẵn package) |
| Chưa có | Algorithm cho cách hybrid xếp hạng, Chapter 3 |
| 4.1 Use case, 4.2 Đăng ký | draw.io, đúng UML; 4.2 chỉ giữ luồng chính và vòng nhập lại mã |
| 4.5–4.8 Sequence | draw.io, bỏ nhánh lỗi nhỏ (ghi vào text) |
| 4.9 Kiến trúc, 4.10 Ranking package | draw.io, có icon SVG |
| 4.11 ERD | draw.io, tách hai hình nếu một hình không đọc được ở A4 |
| Chưa có | Một hình timeline của protocol (cửa sổ, thời điểm t, bài test), Chapter 3 |

- Agent A vẽ nhóm UML (6 hình). Agent B vẽ kiến trúc, ERD và timeline (4 hình). Mỗi nhãn được so với code và `schema.prisma`.
- Icon: Lucide (ISC) và Simple Icons (CC0), nhúng thẳng vào `.drawio`; ghi giấy phép trong `diagrams.md`.
- Giữ tên file cũ, nên `\thesisdiagram` tự lấy PDF mới. Bỏ PNG và `.mmd` cũ của hình đã thay (git vẫn giữ).
- Mình xem từng hình trong PDF thật ở cỡ A4. Nếu một hình xuất lỗi thì giữ PNG cũ và ghi vào `decisions.md`.
- Ba biểu đồ kết quả ở Chapter 6 vẫn là pgfplots đọc CSV. Ảnh màn hình ở Chapter 8 giữ nguyên.

## Đạo văn

**Đã có** (không phải hook hay Python): check 4 của `npm run thesis:check`, code ở `checkOverlap` trong `scripts/thesis-check/lib.mjs`. Nó tìm chuỗi từ 8 từ trùng với pre-thesis và với các câu trích trong ghi chú paper. **Hiện nó không chạy được** vì lỗi đường dẫn slide.

**Thiếu:** nó không thấy toàn văn paper. **Thêm:** tải bản mở hợp pháp của các paper được cite (arXiv, trang tác giả) vào `refs-manual/` (đã git-ignore), trong 28 mục, lấy text bằng `pdftxt.swift` có sẵn ở task p1, rồi thêm nguồn `paper` vào `checkOverlap` (mức WARN) và in ra số paper đã so. Có test. Mỗi WARN được viết lại, trừ câu trích, công thức, tên riêng và tựa đề.

**Vẫn không kiểm được:** paper trả phí, web, luận văn khác. Tác giả cần chạy công cụ của trường, ở chế độ không lưu bài.

## Phase 3. Ghép và kiểm tra cuối

1. Reviewer A đọc cả PDF như hội đồng: mạch chuyện, lặp, mâu thuẫn, thuật ngữ. Reviewer B dò số, trích dẫn và độ giống nguồn trên cả report.
2. Sửa theo góp ý. Kiểm lại còn 28 reference, mục nào cũng được cite, xếp theo thứ tự xuất hiện, cập nhật số `[n]` trong Guidance Manual 14 (cả `en` và `vi`).
3. Sửa câu "eleven of the twelve tables" trong appendix (nay có 13 bảng). Cập nhật `diagrams.md`, `Report Architecture.md`, và `System_Architecture.md` hoặc Guidance Manual nếu tìm ra chỗ sai.
4. Đóng lượt `/approve report`, commit.

## File chính

- `.claude/hooks/{on-prompt,lib,pre-edit,pre-bash,task,test-hooks}.cjs`, `.claude/commands/approve.md`, `.claude/rules/thesis-report.md`, `.claude/README.md`, `CLAUDE.md`
- `scripts/thesis-check/{check.mjs,lib.mjs,lib.test.mjs,allow-numbers.tsv}`, `docs/slides/Latex/progress-2026-11-30.tex`, `.gitignore`
- `.docs/Thesis-Report/chapters/*.tex`, `images/*.{drawio,pdf}`, `diagrams.md`

## Kiểm tra khi xong

- `node .claude/hooks/test-hooks.cjs` và `node --test 'scripts/thesis-check/*.test.mjs'` đều pass.
- `npm run thesis:check`: 0 FAIL; mỗi WARN về trùng chữ đã sửa hoặc có lý do.
- `npm run results:manifest -w @breadit/eval`: "equal", nghĩa là không kết quả nào đổi.
- Log LaTeX: không có reference hay citation bị thiếu, không còn ô "Figure to be drawn", không còn `[FACT?`.
- Xem từng trang PDF thành ảnh: hình và bảng đọc được ở A4, không tràn lề. Cả file từ 80 đến 95 trang (mục tiêu 92), và không chapter nào vượt trần số từ.

## Khi tác giả quay lại

- `main.pdf` để đọc, và `decisions.md` tối đa một trang: việc cần quyết, chỗ mình đã chọn cách viết thận trọng, các câu hội đồng có thể hỏi.
- Trạng thái là **đã refactor, chờ tác giả duyệt**. Mình không ghi "approved" thay tác giả.
- Còn để tác giả điền: lời cảm ơn, tên hội đồng. Còn để tác giả làm: chạy công cụ kiểm tra của trường.

Phần chạy một mình khoảng 2 giờ. Nếu chạm usage limit thì dừng lại; tác giả gõ "tiếp tục" và mình chạy tiếp từ `progress.md`.
