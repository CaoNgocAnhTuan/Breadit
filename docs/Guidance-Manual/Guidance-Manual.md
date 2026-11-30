# Guidance Manual · Sổ tay hướng dẫn

Version 1.5 · 2026-11-30

A reading path for the author and for first-time reviewers of the Breadit thesis. It goes from **why** (the problem), to **how** (the score, the data, the protocol), to **how to defend it**. Each file answers one question and has a worked example you can check by hand.

Lộ trình đọc dành cho tác giả và cho reviewer lần đầu xem thesis Breadit. Đi từ **tại sao** (bài toán), đến **làm thế nào** (điểm số, dữ liệu, giao thức đánh giá), rồi đến **bảo vệ thế nào**. Mỗi file trả lời một câu hỏi và có ví dụ tính tay để tự kiểm tra.

Every file exists in English (`en/`) and Vietnamese (`vi/`) with the same content. The English version is the reference: if the two differ, English is right, and the Vietnamese one is fixed.

Mỗi file có hai bản cùng nội dung: tiếng Anh (`en/`) và tiếng Việt (`vi/`). Bản tiếng Anh là bản gốc: nếu hai bản khác nhau thì bản tiếng Anh đúng, và bản tiếng Việt được sửa theo.

---

## Reading order · Thứ tự đọc

✅ written · đã viết. 🔜 planned · sẽ viết.

| # | Topic · Chủ đề | Question · Câu hỏi | EN | VI | Status |
|---|---|---|---|---|---|
| 00 | The core in one file · Nền tảng trong một file | What do I need to know, in one thread from raw data to the verdict? · Cần biết gì, theo một mạch từ dữ liệu thô đến kết luận? | [en](en/00-core-in-one-file.md) | [vi](vi/00-core-in-one-file.md) | ✅ |
| 01 | Problem and research questions · Bài toán và câu hỏi nghiên cứu | Why this thesis? · Vì sao có thesis này? | [en](en/01-problem-and-questions.md) | [vi](vi/01-problem-and-questions.md) | ✅ |
| 02 | Recommender basics · Kiến thức nền về recommender | What words do I need? · Cần biết những khái niệm nào? | [en](en/02-recommender-basics.md) | [vi](vi/02-recommender-basics.md) | ✅ |
| 03 | The hybrid score and the baselines · Điểm hybrid và các baseline | How does the ranking work? · Xếp hạng hoạt động thế nào? | [en](en/03-hybrid-score.md) | [vi](vi/03-hybrid-score.md) | ✅ |
| 04 | Data · Dữ liệu | Where do the data come from? · Dữ liệu từ đâu ra? | [en](en/04-data.md) | [vi](vi/04-data.md) | ✅ |
| 05 | The evaluation protocol · Giao thức đánh giá | How is a result number made? · Một con số kết quả được tạo ra thế nào? | [en](en/05-evaluation-protocol.md) | [vi](vi/05-evaluation-protocol.md) | ✅ |
| 06 | Statistics · Thống kê | When is a gain real? · Khi nào một mức cải thiện là thật? | [en](en/06-statistics.md) | [vi](vi/06-statistics.md) | ✅ |
| 07 | Determinism · Tính tất định | Why is every run identical? · Vì sao mọi lần chạy giống hệt nhau? | [en](en/07-determinism.md) | [vi](vi/07-determinism.md) | ✅ |
| 08 | The system and the news feed · Hệ thống và news feed | How does the backend get the ranked feed, and how can the feed be optimized? · Backend lấy feed đã xếp hạng thế nào, và tối ưu feed ra sao? | [en](en/08-system-and-feed.md) | [vi](vi/08-system-and-feed.md) | ✅ |
| 09 | Glossary · Bảng thuật ngữ | What does this word mean? · Từ này nghĩa là gì? | [en](en/09-glossary.md) | [vi](vi/09-glossary.md) | ✅ |
| 10 | Defense question bank · Ngân hàng câu hỏi bảo vệ | What will the committee ask? · Hội đồng sẽ hỏi gì? | [en](en/10-defense-qa.md) | [vi](vi/10-defense-qa.md) | ✅ |
| 11 | The experiments and what the results mean · Các thí nghiệm và ý nghĩa kết quả | What did each experiment show, and what can the thesis claim? · Mỗi thí nghiệm cho thấy gì, và thesis được phép kết luận gì? | [en](en/11-experiments-and-results.md) | [vi](vi/11-experiments-and-results.md) | ✅ |
| 12 | The platform and the real-time layer · Nền tảng và lớp real-time | How does the whole system work, beyond the feed? · Toàn bộ hệ thống hoạt động thế nào, ngoài feed? | [en](en/12-platform-and-real-time.md) | [vi](vi/12-platform-and-real-time.md) | ✅ |
| 13 | The codebase map and the main flows · Bản đồ code và các luồng chính | Where is each feature, and how do the main flows run? · Mỗi tính năng nằm ở đâu, các luồng chính chạy thế nào? | [en](en/13-codebase-map.md) | [vi](vi/13-codebase-map.md) | ✅ |
| 14 | Reference cards · Thẻ tài liệu tham khảo | What does each source say, and what may I claim? · Mỗi nguồn nói gì, và mình được khẳng định gì? | [en](en/14-reference-cards.md) | [vi](vi/14-reference-cards.md) | ✅ |

**Start here · Bắt đầu từ đây:** [01](en/01-problem-and-questions.md) ([vi](vi/01-problem-and-questions.md)), then 02 → 06 in order. These files build the words and the ideas step by step · Đọc 01, rồi 02 → 06 theo thứ tự. Các file này dạy khái niệm và ý tưởng từng bước một.

**Then review with 00 · Sau đó ôn bằng 00:** [00](en/00-core-in-one-file.md) ([vi](vi/00-core-in-one-file.md)) puts the data, the five worlds, the nine methods, the metrics, one user from the data, and H0 to H2 in one thread. It is dense, so it is a review file, not the first file of a new reader · File 00 gom dữ liệu, năm thế giới, chín phương pháp, các metric, một user trong dữ liệu, và H0 đến H2 vào một mạch. Nó dày, nên dùng để ôn, không phải file đầu tiên của người mới.

**Full path · Lộ trình đầy đủ:** 01 → 06, then 00, then 07 → 14 in order · đọc 01 → 06, rồi 00, rồi 07 → 14 theo thứ tự. (About 5 hours for 01 to 12; 00, 13 and 14 add to it · Khoảng 5 giờ cho 01 đến 12; 00, 13 và 14 là phần thêm.)

**Short path · Lộ trình ngắn:** for a reader who already knows the words of [02](en/02-recommender-basics.md) ([vi](vi/02-recommender-basics.md)): 00 → 10 → 11. If those words are new, read 02 first. For the system add 13, then 08 and 12; for related work add 14 · Dành cho người đã biết các khái niệm trong file 02: 00 → 10 → 11. Nếu chưa biết thì đọc 02 trước. Muốn hiểu hệ thống thì thêm 13, rồi 08 và 12; phần related work thì thêm 14.

Also read · Đọc thêm: [System_Architecture.md](../System_Architecture.md) (the system, the diagrams and the annotated directory tree · hệ thống, sơ đồ và cây thư mục có chú thích).

---

## Study and verification path · Lộ trình học và kiểm chứng

For the author: learn the thesis and check it at the same time. Each stage is one loop: read the topic, open the code it names, run one command to see it with your own eyes, then answer "Check yourself" at the end of the topic.

Dành cho tác giả: vừa học vừa kiểm chứng thesis. Mỗi chặng là một vòng: đọc chủ đề, mở đúng file code mà chủ đề nói tới, chạy một lệnh để thấy tận mắt, rồi trả lời mục "Tự kiểm tra" ở cuối chủ đề.

| Stage · Chặng | Read · Đọc | Code | Run to check · Chạy để kiểm chứng |
|---|---|---|---|
| 1. The big picture · Bức tranh lớn (~30 min) | 01, [System_Architecture.md](../System_Architecture.md) §1–3; 09 when a word is new · 09 khi gặp từ lạ | the repo tree · cây thư mục của repo | — |
| 2. The hybrid score · Hybrid score (~1 h) | 02, 03 | `packages/ranking/src/scorers.ts`, `features.ts`, `pool.ts` | `nvm use`; `npm run test -w @breadit/ranking`; the worked example of 03 §4 by hand · tự tính tay ví dụ ở 03 §4; `npm run rank -w @breadit/eval -- --dataset syn-W2M-M --method H --user 844 --asof 21447443 --before-event 17930 --param alpha=1024 --param beta=1024 --param m=5 --top 10` (post 15863 is line 9 · bài 15863 ở dòng 9), then with `--method BL2`, without the `--param` options, and `--top 70` (line 67) · rồi chạy với `--method BL2`, bỏ các `--param`, và `--top 70` (dòng 67) |
| 3. Data, protocol, statistics · Dữ liệu, protocol, thống kê (~1.5 h) | 04, 05, 06; then 00 as a review (extra time) · rồi ôn bằng 00 (thêm thời gian) | `eval/src/generator/`, `eval/src/harness/`, `eval/src/stats.ts` | `npm run check -w @breadit/eval`; take the H1 row of `.docs/results/p7-main/compare.csv` and redo the Holm step by hand · lấy dòng H1 trong `compare.csv` và tự tính lại bước Holm (11 §6) |
| 4. Reproducibility · Tính tái lập (~45 min) | 07 | `scripts/repro/thesis-repro.mjs`, any `manifest.json` · một `manifest.json` bất kỳ | `npm run results:manifest -w @breadit/eval`; read the output of the last full run, `.docs/works/2026-11-19-p9-report-macros/repro_output.txt` · đọc output của lần chạy đầy đủ gần nhất, ở đường dẫn đó |
| 5. System and real-time · Hệ thống và real-time (~1.5 h) | 08, 12 | `apps/backend/src/notifications/notifications.gateway.ts`, `src/feed/`, `src/auth/` | run the app on the seed data (`user1` / `password`): the three `algo` options of For You, a direct message and a like between two browsers · chạy app trên dữ liệu seed: ba lựa chọn `algo` của For You, nhắn tin và like giữa hai trình duyệt; `npm run test:it -w @breadit/backend` |
| 6. Results and defense · Kết quả và bảo vệ (~1.5 h) | 11; Chapters 6 and 7 of the thesis in `.docs/Thesis-Report/main.pdf` (not in git: run `latexmk -pdf main.tex` in that folder; do not use `drafts/`, they are older than the thesis) · Chương 6 và 7 của thesis trong `main.pdf` (không có trong git: chạy `latexmk -pdf main.tex` trong thư mục đó; không dùng `drafts/` vì bản nháp cũ hơn thesis); then 10 · rồi 10 | `.docs/results/p7-report/results.md` | answer the questions of 10 aloud without looking at the answers, mark the weak ones · trả lời to các câu của 10 mà không nhìn đáp án, đánh dấu câu còn yếu |

**Then the demo · Sau đó chạy demo:** `nvm use`, `docker compose up db redis -d`, then `npm run demo:start`, follow [CHECKLIST.md](../../scripts/demo/CHECKLIST.md), and end with `npm run demo:stop`. The demo loads `syn-W2M-M` into its own schema `eval_demo` and uses Redis database 3. Stop any other server on ports 3000 and 4000 first, for example the app of stage 5. Do not load rebased data into `eval_load` by hand: the parity test needs `eval_load` loaded without `--rebase-to` · Chạy `nvm use`, `docker compose up db redis -d`, rồi `npm run demo:start`, làm theo CHECKLIST.md, và kết thúc bằng `npm run demo:stop`. Demo nạp `syn-W2M-M` vào schema riêng `eval_demo` và dùng Redis database 3. Trước đó hãy tắt server khác đang chạy ở cổng 3000 và 4000, ví dụ app của chặng 5. Đừng tự nạp dữ liệu đã rebase vào `eval_load`: parity test cần `eval_load` được nạp không có `--rebase-to`.

**Rules · Quy tắc:**
- Stages 1–4 and 6 do not need the database or Redis. Stage 5 and the demo do, so never run them while `npm run thesis:repro` runs: it uses the schema `eval_load` and Redis database 2. · Chặng 1–4 và chặng 6 không cần database hay Redis. Chặng 5 và demo thì cần, nên đừng chạy khi `npm run thesis:repro` đang chạy: nó dùng schema `eval_load` và Redis database 2.
- Write every question and every doubt into `.docs/study-notes.md`. Claude answers each one; a real error in the code or the docs becomes a bug in `.docs/Bugs Report.md` or a doc fix. So studying is also a check of the thesis. · Ghi mọi câu hỏi và mọi chỗ nghi ngờ vào `.docs/study-notes.md`. Claude trả lời từng câu; một lỗi thật trong code hoặc tài liệu sẽ thành một bug trong Bugs Report hoặc một lần sửa tài liệu. Như vậy việc học cũng là một lần kiểm chứng thesis.

---

## Rules for these files · Quy tắc cho các file này

- Names, numbers and frozen values are copied exactly from `.docs/super-plan.md` and `.docs/implementation-plan.md`, which stay the source of truth. · Tên, số liệu và giá trị frozen được chép đúng từ super-plan và implementation-plan; hai file đó vẫn là nguồn chuẩn.
- Worked examples are checked with the real code (`@breadit/ranking`). · Các ví dụ tính tay được kiểm bằng code thật.
- Answers marked **(after P7)** were filled in when the experiments were done. No answer has this mark since task 10 (2026-11-12). · Các câu trả lời có nhãn **(after P7)** đã được điền khi chạy xong thí nghiệm. Từ task 10 (2026-11-12) không còn câu nào mang nhãn này.
