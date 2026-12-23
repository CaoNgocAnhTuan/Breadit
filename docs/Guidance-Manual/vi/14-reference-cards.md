# 14 · Thẻ tài liệu tham khảo

[Guidance Manual](../Guidance-Manual.md) · [English](../en/14-reference-cards.md) · Tiếng Việt

**Đọc xong bạn có thể:** nói được với mỗi tài liệu quan trọng: nó nói gì, vì sao thesis trích nó, và điều gì bạn **không được** khẳng định dựa trên nó; đồng thời tra được cả 28 tài liệu theo số của chúng trong thesis.

Nguồn: `.docs/literature.md` (ghi chú và các quyết định D1 đến D7), `.docs/super-plan.md` §10, `chapters/references.tex` và `chapters/literature-review.tex`. File này không thêm sự kiện nào ngoài những gì các file đó đã ghi.

---

## 1. Đọc phần này trước

**Có hai hệ đánh số.** `T[n]` là số **trong thesis**: hội đồng nhìn thấy số này. `S[n]` là số trong super-plan §10: `.docs/literature.md` và các tài liệu 01, 10 dùng số này. Ví dụ, "references [5], [7]" trong tài liệu 01 và 10 chính là `T[22]` và `T[3]`. Số của thesis là số trong bản report đã refactor (build ngày 2026-12-24), xếp theo thứ tự xuất hiện lần đầu, và sẽ đổi nếu danh sách thay đổi. Ngày 2026-12-23 danh sách giảm từ 44 xuống 28; 16 nguồn còn lại vẫn nằm trong super-plan §10.

**Cột độ sâu** cho biết một nguồn đã được đọc tới đâu **vào lúc lập ghi chú**:

| Độ sâu | Nghĩa | Bạn được khẳng định gì |
|---|---|---|
| **toàn văn** | đã mở và đọc bài, code hoặc trang; "các phần đã nêu" nghĩa là chỉ đọc đúng các phần đó | điều nó nói, ở phần đã đọc |
| **abstract** | chỉ đọc abstract | chỉ được nói "theo abstract, …" |
| **bản ghi** | chỉ xem bản ghi thư mục (tiêu đề, tác giả, nơi công bố) | tên và chủ đề, **không có kết quả nào** |

**Cột này không cho biết bạn đã tự đọc gì.** `.docs/literature.md` §3 ghi rằng agent AI đã đọc phần lớn các nguồn và chạy các lần tìm kiếm, còn Claude kiểm tra từng câu trích. Trước buổi bảo vệ, hãy tự đọc ít nhất các phần được nêu trong các thẻ ở §2. Nếu chưa đọc điều gì, hãy nói là chưa đọc.

**Đếm trên 28 tài liệu:** 15 toàn văn, 5 chỉ đọc các phần đã nêu, 5 abstract, 3 bản ghi. Tức là **8 trên 28** chỉ được xem abstract hoặc bản ghi. Chương 2 nói điều này ngay phần mở đầu.

## 2. Các thẻ chính

### Trust term

**RealGraph** · Kamath và cộng sự 2014 · `T[22]` `S[5]` · toàn văn (§1, §2, §3)
- **Nói gì:** mỗi quan hệ một chiều giữa hai user có một trọng số: xác suất người thứ nhất sẽ tương tác với người thứ hai **trong tương lai**. Nó được học bằng logistic regression, và các tương tác cũ bị giảm dần trọng số.
- **Ta dùng:** trust của ta cũng đánh trọng số một tài khoản đã follow theo hành vi của chính user; author term theo cùng ý đó.
- **Đừng nói:** "trust của em là RealGraph". Hãy nói "**theo tinh thần của** RealGraph": của ta là một phép đếm có làm trơn, không học và không giảm dần.

**Blog Twitter 2023** `T[3]` `S[7]` · **Code Twitter 2023** `T[18]` `S[6]` · **Code X 2026** `T[19]` `S[30]` · toàn văn (các phần đã nêu)
- **Nên nói:** blog khẳng định Real Graph là thành phần quan trọng nhất khi xếp hạng bài của các tài khoản đã follow, và không đưa công thức. Code 2023 cho thấy điểm RealGraph là **đầu vào**, không cho thấy chúng được đánh trọng số ra sao. README 2026 nói một transformer xếp hạng mọi bài, và cây file của nó không có file RealGraph.
- **Ta dùng:** để cho thấy trọng số tương tác giữa hai user từng quan trọng trong một feed production thời đó.
- **Đừng nói:** "ngày nay X dùng RealGraph".

**m-estimate** · Castellano và cộng sự 2020 `T[21]` `S[29]` toàn văn · Cestnik 1990 (không còn trong danh sách) `S[28]` bản ghi
- **Nói gì (Castellano, công thức 19):** `(count + m × prior) / (total + m)`, dùng cho phân loại. Bài toán càng nhiễu thì cần m càng lớn. Họ cho biết Cestnik không khuyến nghị giá trị m nào.
- **Ta dùng:** **dạng** công thức cho trust và community. Việc dùng nó ở đó, và `m = 5`, là **thiết kế của chính ta**.
- **Đừng nói:** là bạn đã đọc Cestnik 1990, hay có bài báo nào khuyến nghị `m = 5`. Prior của ta còn là chia đều, không phải được ước lượng.

**SoRec** · Ma và cộng sự 2008 `T[11]` `S[2]` · abstract
- **Theo abstract:** matrix factorization dùng cả mạng xã hội và dữ liệu rating; có ích nhất khi rating ít.
- **Ta dùng:** chỉ làm bối cảnh.
- **Đừng nói:** H là "kiểu SoRec". Orientation dùng tên đó cho Option A, nhưng SoRec là mô hình học để dự đoán rating, còn H là công thức cố định.

### Community term và đồ thị

**Community trên Orkut** · Chen và cộng sự 2009 `T[23]` `S[10]` · toàn văn
- **Nói gì:** gợi ý **community** cho user dựa trên các community họ đã vào (1 hoặc 0); 492,104 user, 118,002 community. Phép test xếp một community bị giấu giữa 1,000 cái được lấy mẫu.
- **Ta dùng:** bằng chứng yếu rằng việc là thành viên là một tín hiệu có ích.
- **Đừng nói:** bài này xếp hạng bài viết. Cơ sở cho community term của ta là yếu, và Chương 2 có nói như vậy.

**DiffNet** · Wu và cộng sự 2019 `T[20]` `S[3]` · toàn văn
- **Nói gì:** một mô hình embedding được học, lan truyền ảnh hưởng qua K lớp. K = 2 tốt nhất; trên HR@10, K = 1 thấp hơn K = 2 là 2.50% (Yelp) và 2.96% (Flickr).
- **Ta dùng:** một lập luận trung thực **chống lại** việc chỉ dùng 1 hop. Ta giữ 1 hop vì phạm vi đề tài.
- **Đừng nói:** 2 hop sẽ đem lại cho phép đếm của ta mức tăng tương tự.

### Các baseline

**"Hot" của Reddit** `T[1]` `S[11]` · toàn văn (file mã nguồn)
- **Nói gì:** `sign(s) · log10(max(|s|, 1)) + (thời gian bài − 1134028003) / 45000`, với s = số vote lên − số vote xuống. Chương 2 in nó thành công thức.
- **BL4 của ta:** coi like là vote lên, không có vote xuống, divisor được tune. Thời gian được tính từ thời điểm xếp hạng, tức chỉ cộng cùng một hằng số cho mọi bài trong một pool.

**Xếp hạng của Hacker News** · Shirriff 2013 `T[2]` `S[12]` · toàn văn (một bài blog)
- **Nói gì:** `(votes − 1)^0.8 / (tuổi tính bằng giờ + 2)^1.8 × các hệ số phạt`; hệ thống phạt thật phức tạp hơn code đã công bố.
- **BL5 của ta:** không có hệ số phạt, gravity được tune, viết bằng logarit với `votes − 1 = likes`.

**Ferrari Dacrema và cộng sự 2019** `T[7]` `S[25]` · toàn văn
- **Nói gì:** 18 phương pháp neural, tái lập được 7; trong 6 trên 7, chúng không thắng ổn định các baseline đơn giản được tune tốt.
- **Ta dùng:** lý do để tune BL2t, BL4, BL5 và BL6 như H.
- **Đừng nói:** bài này cho biết điều gì về công thức xếp hạng feed. Nó nghiên cứu recommender top-n.

### Giao thức đánh giá

**Meng và cộng sự 2020** `T[24]` `S[13]` · toàn văn
- **Nói gì:** thứ hạng của các mô hình thay đổi theo cách chia dữ liệu. Nên mặc định dùng cách chia theo thời gian **chung cho mọi người**. Giấu item cuối của từng user có thể làm rò tương lai.
- **Ta dùng:** một mốc cắt T chung tách phần tune khỏi phần test. Mỗi user có thời điểm test riêng, và mọi feature được tính tại thời điểm đó.

**Ji và cộng sự 2023** `T[5]` `S[14]` · toàn văn (bản preprint)
- **Nói gì:** train trên dữ liệu tương lai làm độ chính xác đổi tới 89.5%, không theo quy luật nào, và làm đổi thứ tự các mô hình.
- **Ta dùng:** lý do có các quy tắc chống leakage.
- **Đừng nói:** Ji đề xuất **quy tắc as-of** cho feature của ta. Quy tắc đó là thiết kế của ta.

**Krichene và Rendle 2020** `T[6]` `S[15]` · toàn văn
- **Nói gì:** metric tính trên một mẫu nhỏ item ngẫu nhiên có thể trái ngược với metric chính xác; chỉ AUC giữ được nhất quán. Nên tránh lấy mẫu.
- **Ta dùng:** ta xếp hạng cả pool.

**McSherry và Najork 2008** `T[25]` `S[18]` · toàn văn
- **Nói gì:** khi điểm bằng nhau, thứ tự giữa các mục hoà làm đổi giá trị metric. Họ đưa ra phiên bản có tính đến hoà cho sáu metric.
- **Ta dùng:** đây là rủi ro đằng sau quy tắc phá hoà cố định và E6 của ta.
- **Đừng nói:** ta dùng các metric tính đến hoà của họ. Ta không dùng.

### Thống kê, nguyên nhân và giới hạn

**Holm 1979** `T[8]` `S[22]` bản ghi · **Smucker và cộng sự 2007** `T[15]` `S[21]` bản ghi
- **Ta dùng:** chỉ trích **theo tên**. Bạn giải thích được các bước Holm theo [06 §6](06-statistics.md), vì chính bạn áp dụng nó.
- **Đừng nói:** Smucker và cộng sự phát hiện điều gì. Mới chỉ xem bản ghi.

**Anagnostopoulos và cộng sự 2008** `T[9]` `S[23]` · chỉ đọc §3.2
- **Nói gì:** shuffle test. Trộn ngẫu nhiên thời điểm của các hành động, rồi xem những user có kết nối còn hành động giống nhau không. Nếu kết quả vẫn giữ, thì không cần ảnh hưởng để giải thích nó.
- **Ta dùng:** E5 làm theo phép test này. Trong bản của ta, các user đã tương tác với cùng một bài đổi thời điểm cho nhau. Việc này làm đổi cả test item, nên hai mức gain không được so theo từng user.
- **Đừng nói:** shuffle test là ý tưởng của ta (report tháng 11 đã viết nhầm như vậy), hay gain còn lại sau khi trộn chứng minh rằng không có ảnh hưởng.

**Chaney và cộng sự 2018** `T[27]` `S[24]` · toàn văn
- **Nói gì:** trong một mô phỏng (100 user, 1,000 bước thời gian, sáu phương pháp), việc train đi train lại trên dữ liệu do chính recommender góp phần tạo ra làm các user giống nhau hơn mà không tăng lợi ích.
- **Ta dùng:** một giới hạn: các thế giới của ta không mô phỏng vòng phản hồi.

### Công trình gần đây gần nhất

**Zhou và cộng sự 2024** `T[13]` `S[33]` · abstract
- **Theo abstract:** một mô hình matrix factorization để **dự đoán rating**, có độ mạnh tương tác giữa các user và việc tham gia nhóm.
- **Khác nhau:** của họ là mô hình học và dự đoán rating; của ta là công thức cố định để xếp hạng bài viết.
- **Đừng nói:** bất cứ điều gì vượt quá abstract. Đây là bài tạp chí viết bằng tiếng Trung.

### Dữ liệu

**Digg 2009** · Lerman, trang lưu trữ `T[28]` `S[49]` · Hogg và Lerman 2012 `T[16]` `S[50]` bản ghi
- Hai file zip được mở và đọc toàn bộ từ bản lưu của Internet Archive (`.docs/datasets.md`). Trang dữ liệu ghi "research purposes only" và yêu cầu trích dẫn Hogg và Lerman (2012), nên ta trích bài đó như nguồn của dữ liệu. **Không lấy kết quả nào** từ bài đó.

## 3. Cả 28 tài liệu

| T | S | Nguồn | Độ sâu | Thesis dùng để làm gì |
|---:|---:|---|---|---|
| 1 | 11 | Reddit hot sort | toàn văn | BL4 |
| 2 | 12 | Shirriff 2013 (Hacker News) | toàn văn | BL5 |
| 3 | 7 | Twitter blog 2023 | toàn văn | Real Graph trong production |
| 4 | 4 | Sharma et al. 2024 | các phần đã nêu | khảo sát mô hình đồ thị |
| 5 | 14 | Ji et al. 2023 | toàn văn | data leakage |
| 6 | 15 | Krichene and Rendle 2020 | toàn văn | không lấy mẫu metric |
| 7 | 25 | Ferrari Dacrema et al. 2019 | toàn văn | phải tune baseline |
| 8 | 22 | Holm 1979 | bản ghi | phép hiệu chỉnh, theo tên |
| 9 | 23 | Anagnostopoulos et al. 2008 | chỉ §3.2 | shuffle test của E5 |
| 10 | 1 | Tang et al. 2013 | abstract | bức tranh chung về social recommendation |
| 11 | 2 | Ma et al. 2008 (SoRec) | abstract | recommender social có học |
| 12 | 9 | Sedhain et al. 2014 | abstract | cold start với dữ liệu social |
| 13 | 33 | Zhou et al. 2024 | abstract | ý tưởng gần nhất |
| 14 | 31 | Jaspal et al. 2025 (SocRipple) | abstract | cold start nhờ social |
| 15 | 21 | Smucker et al. 2007 | bản ghi | chủ đề: kiểm định ý nghĩa |
| 16 | 50 | Hogg and Lerman 2012 | bản ghi | trích dẫn mà trang dữ liệu yêu cầu |
| 17 | 27 | Sandve et al. 2013 | các phần đã nêu (quy tắc 1 và 6) | nghiên cứu tái lập được |
| 18 | 6 | Twitter code 2023 | các phần đã nêu (file) | điểm RealGraph là đầu vào |
| 19 | 30 | xai-org 2026 | các phần đã nêu | cách xếp hạng mới của X |
| 20 | 3 | Wu et al. 2019 (DiffNet) | toàn văn | số hop |
| 21 | 29 | Castellano et al. 2020 | toàn văn | dạng của phép làm trơn |
| 22 | 5 | Kamath et al. 2014 (RealGraph) | toàn văn | trust, theo tinh thần của nó |
| 23 | 10 | Chen et al. 2009 (Orkut) | toàn văn | thành viên community |
| 24 | 13 | Meng et al. 2020 | toàn văn | cách chia dữ liệu |
| 25 | 18 | McSherry and Najork 2008 | toàn văn | điểm bằng nhau |
| 26 | 17 | Ge et al. 2010 | toàn văn | định nghĩa coverage |
| 27 | 24 | Chaney et al. 2018 | toàn văn | giới hạn của mô phỏng và log |
| 28 | 49 | Digg data page (archive copy) | toàn văn | điều khoản và file |

## 4. Câu hỏi về related work

**Công trình nào gần với của em nhất?**
Zhou và cộng sự 2024 (`T[13]`), trong phạm vi chúng em tìm được. Theo abstract, bài đó dự đoán rating bằng một mô hình học, có dùng độ mạnh tương tác và việc tham gia nhóm. Chúng em xếp hạng bài viết bằng một điểm số cố định. Chúng em mới chỉ đọc abstract.

**Trước đây chưa ai làm việc này à?**
Nói đúng câu này: "Trong lần tìm ngày 2026-10-24, abstract của các bài tìm được không cho thấy bài nào từ 2022 trở đi cộng follow trust và community affinity vào engagement trong cùng một điểm xếp hạng feed. Lần tìm có thể bỏ sót." **Đừng** nói "chưa ai làm".

**Trust của em có giống RealGraph không?**
Không. Chỉ theo tinh thần của nó. RealGraph được học, dự đoán tương tác trong tương lai và giảm dần tương tác cũ. Của chúng em là phép đếm có làm trơn, không giảm dần.

**Vậy cái mới là gì?**
Là việc kết hợp trong một điểm số tường minh, việc dùng m-estimate cho trust và community (thiết kế riêng), và cách kiểm tra: một code xếp hạng dùng chung cho app và phần đánh giá, có thế giới null và một dataset thật. Kết quả của phép kiểm tra là âm.

**Sao không có baseline dạng học (SoRec, DiffNet)?**
App live không có dữ liệu train, và thời gian ít. Đây là một giới hạn, Chương 7 có nêu.

**Sao chỉ 1 hop, trong khi DiffNet cho thấy 2 hop tốt hơn?**
DiffNet học embedding; trust của chúng em là phép đếm, nên so sánh chỉ mang tính tương tự. Đếm 2 hop cần một quy tắc cho trust với bạn của bạn, và không nguồn nào chúng em tìm được đưa ra quy tắc đó. Đây là một giới hạn.

**Em có đọc hết các bài này không?**
Trả lời đúng sự thật về việc đọc của chính bạn. Chương 2 nêu rõ các nguồn chỉ đọc abstract (5), chỉ xem bản ghi thư mục (3) và chỉ đọc một phần (5). Với hai loại đầu, thesis chỉ nói công trình đó làm về gì và không báo kết quả nào.

## 5. Tự kiểm tra

1. Hội đồng chỉ vào tài liệu [3] trong thesis. Đó là nguồn nào, và số S của nó là bao nhiêu?
2. Công thức nào lấy từ Castellano và cộng sự, còn phần nào trong phép làm trơn là của ta?
3. E5 lấy gì từ Anagnostopoulos và cộng sự, và bản của ta khác ở điểm nào?
4. Thesis lấy gì từ Chen và cộng sự 2009, và vì sao cơ sở đó yếu?

**Đáp án.** 1: bài blog kỹ thuật của Twitter năm 2023, S[7]. 2: dạng `(count + m × prior) / (total + m)`; việc dùng nó cho trust và community, prior chia đều và m = 5 là của ta. 3: shuffle test (mục 3.2 của họ); ở bản của ta, các user đã tương tác với cùng một bài đổi thời điểm cho nhau, nên test item cũng đổi. 4: việc là thành viên là một tín hiệu; bài đó gợi ý community chứ không xếp hạng bài viết, và phép test của nó dùng item lấy mẫu.
