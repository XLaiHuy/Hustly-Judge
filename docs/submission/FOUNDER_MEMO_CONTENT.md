Prototype: <https://hustly-judge.example.com> · Repo: <https://github.com/XLaiHuy/Hustly-Judge>

# Hustly Judge Engine

*Khép kín vòng đời cuộc thi và giữ chân người dùng sau giải ngay trên HustlySpace*

**Đội TH**
- **Phan Cao Huy** · AI Energy
- **Nguyễn Quốc Minh Tân** · Technical Leader

---

## 01. Bạn thấy gì khi dùng hustlyspace?

HustlySpace giúp sinh viên tìm cuộc thi và ghép đội khá thuận tiện, nhưng **trải nghiệm lại đứt quãng ngay khi cuộc thi bắt đầu**. Phần lớn đơn vị tổ chức vẫn đẩy thí sinh sang Google Forms, Drive và Sheets để nộp bài và chấm điểm. Khi giải khép lại, bài thi nằm im trong ổ đĩa của ban tổ chức; thí sinh không nhận được góp ý chi tiết cũng chẳng có chỗ lưu hay làm tiếp sản phẩm nên rời nền tảng ngay sau giải — khiến **mục Dự án** trên chính HustlySpace trống trơn **0 dự án đang hoạt động** dù đã có hơn 200 cuộc thi.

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

1. **Trước khi nộp bài:** Đội thi gửi bản nháp (tài liệu, hình ảnh, trang trình chiếu hoặc đường dẫn sản phẩm) để được rà soát theo đề bài, thang điểm và mặt bằng chung của vòng thi, tự chỉnh sửa lỗ hổng rồi nộp bản chính thức ngay trên HustlySpace.
2. **Trong lúc chấm thi:** Bài nộp được đồng bộ trực tiếp sang bàn chấm của ban tổ chức. Giám khảo xem trọn hồ sơ cùng bằng chứng đi kèm, chấm theo từng tiêu chí, có thể nhờ AI rà lại điểm nghi ngờ và gửi nhận xét chi tiết về thẳng cho đội.
3. **Sau khi kết thúc giải:** Ban tổ chức đề cử những bài làm giá trị (kể cả ngoài nhóm đoạt giải); khi đội thi đồng ý, bài được mở trong **Thư viện bài làm** để người xem mùa sau học hỏi và tác giả có thể chuyển bài thi sang **mục Dự án** để gọi thêm đồng đội.

---

## 04. AI làm được gì ở đây mà cách cũ không làm được?

- **Phản biện theo ngữ cảnh cả mùa giải:** Một đội dán bài vào công cụ AI rời chỉ nhận góp ý chung chung trên từng bài lẻ. Nằm ngay trong HustlySpace, AI đối chiếu đồng thời đề bài, thang điểm ban tổ chức và mặt bằng các đội cùng thi (mọi lĩnh vực) để chỉ ra lối mòn hoặc điểm dễ mất điểm nhất, rồi đặt **5 câu hỏi phản biện sát thực tế** trước giờ nộp.
- **Kiểm chứng bài viết với sản phẩm và tài liệu đi kèm:** Thay vì chỉ kiểm tra đường dẫn có mở được hay không, AI đọc song song bài trình bày với ảnh chụp sản phẩm thực tế, trang trình chiếu hoặc bảng số liệu đi kèm để vạch rõ chỗ bài viết nói có nhưng bằng chứng chưa chứng minh được — áp dụng cho cả Giải tình huống, Nghiên cứu, Thiết kế lẫn Hackathon.
- **Nhận diện trùng ý cả giải và hỗ trợ giám khảo rà lại:** AI phát hiện những bài trùng hướng giải quyết dù diễn đạt khác nhau và tổng hợp các lỗi phổ biến nhất của cả mùa giải (ẩn danh hoàn toàn khi đủ số đội). Giám khảo có thể yêu cầu AI kiểm tra lại từng tiêu chí theo góc nhìn riêng, còn **quyền chốt điểm cuối cùng luôn thuộc về con người**.

---

## 05. Vì sao hustlyspace nên làm nó?

- **Giữ chân người dùng sau mỗi mùa giải:** Hết giải, thí sinh mới có sẵn kho bài chất lượng mùa trước để học hỏi, còn đội nào muốn đi tiếp có thể chuyển bài thi thành một dự án đang chạy ngay trên HustlySpace để tiếp tục cập nhật và tìm thêm đồng đội — giúp **mục Dự án** thực sự có sức sống thay vì bỏ trống.
- **Ai dùng và ai sẵn sàng trả tiền:** Sinh viên sử dụng miễn phí để nuôi lớn cộng đồng và giữ tần suất quay lại tự nhiên. Nguồn thu đến từ các **CLB, trường đại học và doanh nghiệp tổ chức giải** qua gói vận hành chấm thi, rà soát chất lượng bài nộp, tổng kết mùa giải và kết nối ứng viên qua sản phẩm thật.
- **Lộ trình 3 tháng và tầm nhìn mở rộng sau 6 tháng:** Trong **1–3 tháng đầu**, HustlySpace thí điểm cùng các CLB và giải đa ngành để giữ trọn luồng thi trong nhà. **Sau 6 tháng**, sản phẩm mở rộng thành **mạng lưới chứng thực năng lực sinh viên qua sản phẩm thật**: bài thi tốt được nuôi tiếp thành dự án dài hơi, còn doanh nghiệp tìm tài năng trẻ từ những sản phẩm đã qua mắt giám khảo thay vì chỉ đọc hồ sơ giấy.

---

Prototype: <https://hustly-judge.example.com> · Repo: <https://github.com/XLaiHuy/Hustly-Judge>
*Địa chỉ prototype tạm, sẽ thay bằng tên miền chính thức trước khi nộp.*
