Prototype: <https://fincopilot-tht.me> · Repo: <https://github.com/XLaiHuy/Hustly-Judge>

# Hustly Judge Engine

*Khép kín vòng đời cuộc thi và giữ chân người dùng sau giải ngay trên HustlySpace*

**Đội TH**
- **Phan Cao Huy** · AI Energy
- **Nguyễn Quốc Minh Tân** · Technical Leader

---

## 01. Bạn thấy gì khi dùng hustlyspace?

Trải nghiệm trực tiếp cả hai vai thí sinh lẫn ban tổ chức trên HustlySpace cho thấy **hành trình lại đứt quãng ngay khi cuộc thi bắt đầu**. Phần lớn đơn vị tổ chức vẫn đẩy thí sinh sang Google Forms, Drive và Sheets để nộp bài và chấm điểm. Khi giải khép lại, bài thi nằm im trong ổ đĩa của ban tổ chức; thí sinh không nhận được góp ý chi tiết cũng chẳng có chỗ lưu hay làm tiếp sản phẩm nên rời nền tảng ngay sau giải — khiến **mục Dự án** trên chính HustlySpace trống trơn **0 dự án đang hoạt động** dù đã có hơn 200 cuộc thi.

- **68,4%** — *145 trong 212 cuộc thi trên HustlySpace không phải Hackathon (Giải tình huống, Khởi nghiệp, Nghiên cứu, Tranh biện, Thiết kế).*

1. **Trong giải · Rời khỏi nền tảng:** ![MIT $50K Vietnam — Đăng ký và nộp bài qua liên kết ngoài.](assets/evidence-external-dropoff.png)
   *MIT $50K Vietnam: Đăng ký và nộp bài văng sang liên kết ngoài, đứt mạch theo dõi trên HustlySpace.*
2. **Hệ quả sau giải · Đứt mạch dự án:** ![Mục Dự án trên HustlySpace trống 0 đang hoạt động.](assets/evidence-projects-empty.png)
   *Mục Dự án: Trống 0 đang hoạt động vì bài thi mùa trước không có đường quay lại nền tảng.*

---

## 02. Ai đang gặp vấn đề này?

- **Sinh viên và đội thi:** Trước hạn nộp, các đội thường dán bài vào những công cụ AI phổ thông vốn không hiểu thể lệ hay tiêu chí chấm của từng vòng nên chỉ nhận lại lời khuyên chung chung. Nộp xong, đa số chỉ thấy điểm tổng hoặc kết quả qua vòng mà không biết bài mình yếu ở đâu — hết giải là bỏ ngang, không có lý do quay lại nền tảng.
- **Ban tổ chức (CLB, Trường đại học, Doanh nghiệp):** Phải tự gom hàng chục đến hàng trăm bài qua nhiều biểu mẫu rời rạc, mở tay từng đường dẫn để xem sản phẩm có chạy thật hay không, khó nhận ra những đội trùng ý tưởng và mất nhiều ngày tổng hợp nhận xét; xong mùa giải là đứt hoàn toàn kết nối với cộng đồng thí sinh.

---

## 03. Bạn đề xuất gì?

**Enhance + Expand** — Xây dựng **Hustly Judge Engine** ngay trong HustlySpace cho **mọi loại hình cuộc thi**, đưa nền tảng từ bảng tin tìm giải trở thành **không gian khép kín từ lúc chuẩn bị bài, chấm thi cho tới khi nuôi tiếp dự án sau giải**:

1. **Trước khi nộp bài:** Đội thi gửi bản nháp (tài liệu, hình ảnh, trang trình chiếu hoặc đường dẫn sản phẩm) để được rà soát theo đề bài, thang điểm và mặt bằng chung của vòng thi, lưu lại từng lượt rà soát và phiên bản nộp ngay trên HustlySpace.
2. **Trong lúc chấm thi:** Bài nộp được đồng bộ trực tiếp sang bàn chấm của ban tổ chức. Giám khảo xem trọn hồ sơ cùng bằng chứng đi kèm, chấm theo từng tiêu chí, nhờ AI rà lại điểm nghi ngờ, quản lý suất vào vòng trong và gửi nhận xét về thẳng cho đội.
3. **Sau khi kết thúc giải:** Bài đang thi được bảo vệ ẩn chi tiết; khi giải xong và đội đồng ý, bài mở trong **Thư viện bài làm** để mùa sau học hỏi và chuyển thẳng sang **mục Dự án** gọi thêm đồng đội.

---

## 04. AI làm được gì ở đây mà cách cũ không làm được?

- **Phản biện theo ngữ cảnh cả mùa giải:** Công cụ AI rời chỉ đọc từng bài lẻ nên dễ góp ý chung chung. Nằm trong HustlySpace, AI đối chiếu đồng thời đề bài, thang điểm từng vòng và mặt bằng hàng trăm đội cùng thi để vạch lối mòn, rồi đặt **5 câu hỏi phản biện sát thực tế** trước giờ nộp.
- **Đối chiếu lời hứa với sản phẩm và tài liệu thật:** Thay vì chỉ chấm trên mặt chữ, AI đọc song song bài viết với bản chạy thử đang hoạt động, ảnh chụp, trang trình chiếu hoặc bảng số liệu để chỉ rõ chỗ bài nói có nhưng bằng chứng chưa đủ — **bỏ AI đi, ban tổ chức không thể tự kiểm chứng hàng trăm bài trong vài ngày**.
- **Phát hiện trùng ý cả giải và hỗ trợ giám khảo rà lại:** AI nhận diện những bài trùng hướng giải quyết dù diễn đạt khác nhau, tổng hợp lỗi hay gặp ẩn danh của cả giải và hỗ trợ giám khảo rà lại từng tiêu chí theo góc nhìn riêng, còn **quyền chốt điểm cuối cùng luôn thuộc về con người**.

---

## 05. Vì sao hustlyspace nên làm nó?

- **Vòng lặp giữ chân sau mỗi mùa giải:** Bài hay mùa trước mở trong Thư viện kéo thí sinh mùa sau quay lại học và tìm đồng đội; đội muốn đi tiếp chuyển thẳng bài thi thành dự án đang chạy ngay trên HustlySpace — giúp **mục Dự án** có sức sống thay vì bỏ trống.
- **Ai dùng, ai trả tiền và kiểm soát chi phí:** Sinh viên dùng miễn phí để nuôi lớn cộng đồng. Nguồn thu đến từ **CLB, trường đại học và doanh nghiệp** qua gói vận hành chấm thi trọn gói của HustlySpace, hoặc ban tổ chức tự gắn nguồn AI riêng kèm hạn mức theo từng vòng để chủ động chi phí.
- **Khả thi 1–3 tháng và tầm nhìn sau 6 tháng:** Gắn gọn vào đúng khu vực vòng thi và quản lý giải hiện có, triển khai thí điểm được ngay trong **1–3 tháng**. **Sau 6 tháng**, nền tảng mở rộng thành **mạng lưới chứng thực năng lực sinh viên qua sản phẩm thật** đã qua mắt giám khảo thay vì chỉ đọc hồ sơ giấy.

---

Prototype: <https://fincopilot-tht.me> · Repo: <https://github.com/XLaiHuy/Hustly-Judge>
