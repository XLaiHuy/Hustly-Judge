# Kiểm tra nền tảng ngày 17/12/2026

Ứng dụng dùng Next.js App Router 16.5.2, Tailwind, Prisma 6.19.3 và PostgreSQL. Dữ liệu thử nghiệm E2E nằm ở database platform_test. Bản standalone cổng 3217 sử dụng database demo hiện có. Các mutation được kiểm tra bằng phiên đăng nhập thật. Ký hiệu [id] đại diện mã bản ghi thực tế trong từng kịch bản.

Các lệnh npm run lint, npm run typecheck, npm run build và npm run smoke đều trả mã thoát 0. Bộ E2E chạy bằng node scripts/check.mjs qua Chrome headless. Sau lần chạy E2E đã điều chỉnh cấu hình đóng gói PDF worker và chạy lại lint, typecheck, build, smoke cùng scripts/preview.mjs.

## Kiểm tra trang

| Đường dẫn | Kiểm tra thực tế | Kết quả |
| --- | --- | --- |
| / | Đếm facet theo dữ liệu API, chọn Newest và Has Prize, bấm liên kết feature trên thẻ | Đạt |
| /?c=demo-1 | Mở modal, bấm Register, bấm liên kết feature | Đạt |
| /welcome | Hiển thị hero, tải trang desktop và mobile | Đạt |
| /auth/signup, /auth/login | Tạo Student mới, đăng xuất, đăng nhập lại, reload, đăng nhập nhanh, quay lại apply | Đạt |
| /user/[id] | Sửa bio, độ hoàn thiện 8% lên 17%, reload, xem chứng nhận và dự án đã tham gia | Đạt |
| Header và Settings | Đổi Light, tải lại, đọc thông báo và mở link | Đạt |
| /c/[id], /c/[id]?edit=true | Lưu Sora, màu #acf123 và Grid, xác nhận trong phiên ẩn danh. External link trỏ đúng URL và mở tab mới | Đạt |
| /competition/[id]/apply | Đăng ký đội hai bước và nộp đơn cá nhân. Đối chiếu đủ 8 câu trả lời trong PostgreSQL | Đạt |
| /competition/[id]/pool | Kiểm tra đội, tạo topic, xem thông báo, nộp link và đọc lịch sử, điểm 93, Advancing | Đạt |
| /your-activities | Xem cuộc thi đã tham gia, dự án đã tạo và được nhận | Đạt |
| /create-competition và ?draft=[id] | Lưu và mở lại nháp, tạo cuộc thi cá nhân, thêm 8 loại câu hỏi và xuất bản | Đạt |
| /organizer | Tìm cuộc thi vừa xuất bản | Đạt |
| /organizer/competitions/[id] | Duyệt đơn, tải applicants.csv, chấm điểm, đánh dấu qua vòng, cấp Finalist | Đạt |
| /projects và ?create=1 | Tìm dự án, tạo qua modal hai bước | Đạt |
| /projects/[id] | Ứng tuyển, chủ dự án chấp nhận, đồng bộ cả hai tài khoản | Đạt |
| /feature-demo, /feature-demo?id=demo-1 | Bấm Explore feature demo từ card, modal, detail và pool không đăng nhập. ID được giữ | Đạt |

Ở chiều rộng 390 px, document có chiều rộng 390 px trên Discover, Welcome, Projects, chi tiết cuộc thi và Pool.

## Kiểm tra giao diện tiếng Việt

Chạy `node scripts/discovery-check.mjs` trên cơ sở dữ liệu thử nghiệm `discovery_qa` đã migrate và seed. Kịch bản thay đổi trạng thái đọc, theo dõi và ứng tuyển của tài khoản mẫu trong cơ sở dữ liệu này.

- Kiểm tra lưu đề xuất của khách, mở danh mục con, danh sách thịnh hành, hạn nộp và cẩm nang.
- Kiểm tra hồ sơ Student đạt 10/12 mục (83%), thông báo đơn lẻ, đánh dấu tất cả và mở cài đặt thông báo.
- Kiểm tra cuộc thi đang diễn ra, danh sách tổ chức trống, đổi bố cục dự án và tải lại sau khi ứng tuyển, theo dõi.
- Đo chiều rộng trang ở 390 px trên trang chủ, dự án, hoạt động, phòng thi, hồ sơ và trang chào mừng.

## Kiểm tra API

| Phương thức và đường dẫn | Phản hồi thực tế |
| --- | --- |
| GET /api/health | 200, database true |
| GET /api/feature/health | 200, ok true, modules có feature-slot |
| POST /api/ai/smoke | 200, manual |
| POST /api/auth/signup, /api/auth/login, /api/auth/logout, /api/auth/demo | 200 |
| PATCH /api/users/[id] | 200 cho chính chủ, 403 khi sửa người khác |
| PATCH /api/settings và /api/notifications | 200 |
| GET /api/competitions | 200, không trả bản nháp |
| GET /api/competitions/[id] | 200 với demo-1, 404 với not-found |
| POST /api/competitions | 200 tạo nháp, xuất bản đăng ký ngoài. 401 thiếu phiên, 403 sai vai trò |
| PATCH /api/competitions | 200 xuất bản bản nháp và lưu theme |
| POST /api/competitions/autofill | 200 TXT, PDF và DOCX. PDF và DOCX đều trả đúng tiêu đề Demo Orbit sau khi đóng gói worker của pdfjs-dist |
| GET /api/competitions/[id]/teams | 200 |
| POST /api/competitions/[id]/teams | 200 với match, tạo đội, xin và duyệt tham gia, đăng ký, topic, vote, reply, link và PDF. 409 đăng ký trùng |
| POST /api/competitions/[id]/manage | 200 duyệt đơn, chấm, qua vòng, đăng thông báo, cấp giải, cấp VIEWER. 403 khi Viewer hoặc người ngoài đăng thông báo |
| GET, POST, PATCH /api/projects | 200 liệt kê, tạo hai vai trò, ứng tuyển và chấp nhận |

## Hàng đợi và nhắc hạn

Sau khi bật Email me each submission, PostgreSQL ghi một thông báo chờ gửi email cho đơn cá nhân. Đã chạy npm run notifications hai lần với tùy chọn nhắc 7 ngày. Chỉ có một bản ghi nhắc hạn cho cùng người và vòng. Chưa cài lịch tự động trên máy.

## Phạm vi

Chrome headless chạy qua Playwright. Smoke theo redirect nên các trang cần đăng nhập được kiểm tra thêm bằng phiên E2E. Kiểm tra link ngoài chỉ xác minh đích và thuộc tính mở tab. Không gửi hồ sơ ra website khác. Không chạy LLM với khóa thật, gửi email ra ngoài hoặc triển khai public. Chưa kiểm thử hết mọi tổ hợp câu hỏi, vai trò, định dạng tải lên hay hiệu ứng. Các logo trường và CLB dùng tên và chữ viết tắt giả lập.

Bản cục bộ bật DEMO_LOGIN. Tắt khi triển khai ngoài môi trường demo. Thiết lập lịch chạy npm run notifications và webhook nếu cần gửi thư. Thông tin chi tiết trong README.md.

npm audit --omit=dev báo 4 mục high trong cây phụ thuộc Prisma CLI, gồm effect và deepmerge-ts. Bản sửa do npm đề xuất đổi Prisma lên dòng 7. Giữ Prisma 6 để tương thích với thiết lập hiện tại.

Mã kiểm thử nằm ở scripts/check.mjs, scripts/questions.mjs, scripts/preview.mjs và scripts/smoke.mjs. Script preview chạy trên cổng 3217 và dùng tài khoản demo Organizer. Ảnh giao diện thực tế nằm ở thư mục output/playwright cạnh hustly-shell.