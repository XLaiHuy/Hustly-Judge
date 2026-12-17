# Bản ghi trước khi nâng cấp tài khoản và nghiệp vụ

Xem [kết quả mới](PLATFORM_CHECKS.md) cho bản hiện tại.

- Git clone morluto/rea thành công trong .tools ngoài app. npx rea-agents@latest từ chối Node 24.18. CLI npm 6.5.0 chạy inspect-web-page thành công trên cả 5 URL công khai sau khi đổi cách chặn script sang CSP. Đã cài thêm CLI 7.1.0 cục bộ và chạy --help bằng Node 24.24.0.
- Đối chiếu bộ ảnh 01–25 và PRODUCT_AUDIT.md. Chi tiết tokens trong DESIGN_SYSTEM.md. Không có dữ liệu cá nhân hay bundle của trang gốc trong app.
- npm run build đạt với Next 16.5.2 và Prisma 6.19.3. PostgreSQL 19 riêng, migration init và npm run seed tạo 6 cuộc thi. Smoke trên standalone đạt cả SMOKE_WRITE=1, gồm tạo cuộc thi và đội 201, trùng 409, dữ liệu không hợp lệ 400 và mã không tồn tại 404. Đã dọn cuộc thi thử.
- Playwright Chromium qua Chrome desktop 1440×900 và mobile 390×844. Đã kiểm tra bộ lọc Business & Economics hiện 2 thẻ, reset, modal và Escape, đổi EN/VI, tìm kiếm, chọn Organizer, nhập wizard, thêm câu hỏi, publish, đăng ký, pool, tab feature, Joined và Hosted. Lần cuối không có lỗi console. Ảnh kiểm thử ở output/playwright ngoài thư mục app.
- Feed giữ lưới và độ tương phản của ảnh 03. Poster, logo, banner và menu demo tự dựng. Wizard và pool giản lược. Đây là đối chiếu trực quan, không có phép đo sai số từng pixel.
- Docker Desktop chạy compose up -d --build với PostgreSQL 17, setup xong, web trả database=true và 6 cuộc thi. npm run smoke đạt trong lúc stack chạy. Đã hạ stack thử nghiệm, giữ volume.
- Chưa có NVIDIA_API_KEY. Smoke trả manual, không có xác nhận NIM live. Chưa triển khai lên dịch vụ công khai.