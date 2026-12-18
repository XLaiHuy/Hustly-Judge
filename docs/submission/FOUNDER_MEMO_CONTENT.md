Prototype: <https://hustly-judge.example.com> · Repo: <https://github.com/XLaiHuy/Hustly-Judge>

# Hustly Judge Engine · HACK@HUSTLY 2026 · Đội TH

Phan Cao Huy — AI Energy · Nguyễn Quốc Minh Tân — Technical Leader

## 1. Bạn thấy gì khi dùng hustlyspace?

Discover có 67 Hackathon trong 212 cuộc thi. Nếu dùng loại hình làm chỉ dấu, **68,4%** còn lại là các giải phi lập trình. Đội Case nộp slide, đội Debate bảo vệ lập luận. Khi BTC nhận bài qua Google Forms, đọc trên Drive và chấm bằng Sheets, cả đội lẫn giám khảo phải rời HustlySpace.

![MIT $50K Vietnam · Đăng ký qua liên kết ngoài.](assets/evidence-external-dropoff.png)

*MIT $50K Vietnam · Đăng ký qua liên kết ngoài.*
![Bộ lọc Active · 0 dự án đang hoạt động, 6 đã xong.](assets/evidence-projects-empty.png)

*Bộ lọc Active · 0 dự án đang hoạt động, 6 đã xong.*

Hết giải, đội khó tìm lại nhận xét và bài mẫu. Lúc chúng tôi mở Dự án, bộ lọc Active trả về 0 kết quả. Một bài thi tốt có thể thành dự án đang tuyển người, nhưng đội phải bắt đầu lại.

## 2. Ai đang gặp vấn đề này?

**Sinh viên** có thể bị loại ngay vòng đầu mà chưa biết bài thiếu gì. Chỉ một con điểm khó giữ họ ở lại để sửa bài.

**BTC ở CLB, trường và doanh nghiệp** ghép link Drive với điểm trên Sheet. Với 100 bài × 12 phút đọc, mỗi giám khảo đã mất 20 giờ, chưa kể thống nhất cách chấm và viết phản hồi.

## 3. Bạn đề xuất gì?

**Enhance + Expand.** Hustly Judge Engine cho đội soi bản nháp tại Pool, rồi đồng bộ bài và kết quả hai chiều với Bàn chấm trên Dashboard.

Giám khảo trả điểm kèm trích dẫn, còn đội có thể chuyển bài từ mùa thi (t) sang Thư viện sau công bố (t+1), rồi tạo Dự án Hustly mà không cần nhập lại.

## 4. AI làm được gì ở đây mà cách cũ không làm được?

**Đọc theo đúng vòng.** Dán riêng một bài vào ChatGPT sẽ thiếu đề, thể lệ và thang điểm BTC đã chỉnh. Hệ thống truy xuất các đoạn liên quan cho 6 thể loại, dẫn về trang gốc và cho giám khảo rà lại từng tiêu chí.

**Kiểm tra sản phẩm.** Chromium mở demo thật, phân biệt trang tĩnh với lỗi 404 và chặn truy cập mạng nội bộ (SSRF). Lần thử playwright.dev ghi nhận 49 phần tử tương tác. Vision đọc thêm ảnh slide và giao diện.

**Đặt bài trong cả vòng.** AI hỏi 5 câu phản biện ngay dưới bài, so ý tưởng và gom lỗi ẩn danh từ 5 đội (k ≥ 5). BTC chốt Top N. Muốn công khai một bài, BTC phải đề cử và đội phải đồng ý.

## 5. Vì sao hustlyspace nên làm nó?

**Lý do quay lại.** Sinh viên dùng miễn phí. Sau giải, đội bấm một lần để chuyển bài sang /projects, cập nhật tiến độ và dùng làm portfolio. Mùa sau, đội mới có thể xem bản chạy thử và tìm đồng đội từ chính dự án ấy.

**Người trả tiền.** Đội sẽ thử bán gói B2B cho CLB lớn, trường và doanh nghiệp tài trợ. Họ có thể sơ loại nhiều thể loại, phân quyền giám khảo, xem lỗi toàn giải và tìm ứng viên từ hồ sơ được phép chia sẻ.

**Trong 1–3 tháng**, chạy thử một mùa với 6 bảng riêng và một lệnh Docker Compose. Mất API, hệ thống tự chuyển sang chế độ thủ công. **Sau 6 tháng**, nối các dự án thành mạng lưới hồ sơ năng lực có dẫn chứng. Đo tỷ lệ đội cập nhật dự án trong 30 ngày sau giải.

**43/43 luồng QA xác nhận · 100 VU · 60 giây · 0% lỗi HTTP · 14/14 kiểm tra MCP và SSRF**

*Link prototype tạm. Đội TH sẽ thay bằng tên miền VPS HTTPS trước khi nộp Drive.*
