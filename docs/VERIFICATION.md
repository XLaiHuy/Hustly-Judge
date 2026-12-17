# Hustly Judge Engine · 17/12/2026

## Chạy thử

Đăng nhập bằng vai Organizer demo và chọn **Bàn chấm thi (Judge Desk)** trong menu tài khoản. Chủ cuộc thi có thể mở hoặc tạo vòng chấm từ trang quản lý từng cuộc thi. Để xem phía thí sinh, vào `/c/demo-1` và chọn **Soi bài trước khi nộp →**. Vòng mẫu `hack-2026` gắn với Pool `demo-1`. Link Quick-Pick cấp quyền sửa lưu ý cho người giữ link, nên chỉ chuyển cho người được mời.

Chạy `node scripts/judge-ui.mjs` trên bản đã seed ở `BASE_URL` trước các bài kiểm thử ghi điểm. Script mở trực tiếp `prototypes/ai-ui-preview.html` trong Chrome ở 1440×900, dùng cùng font cục bộ cho cả hai bản, ghi ảnh và số đo tại `output/playwright/judge-repo/`. Đặt `JUDGE_TEST=1` trên cơ sở dữ liệu thử nghiệm để kiểm tra thêm luồng SSE.

### Đối chiếu giao diện

Mẫu chuẩn là bản HTML trong repo có nút cam `#d48266` và thanh điểm theo trọng số. Tại 1440×900, ba cột BTC rộng 288, 710 và 392 px. Cột trái cuộn khi danh sách dài. Màn hình thí sinh chia thành 380 và 1010 px. Di chuột lên vùng kiểm tra link hoặc kết quả soi bài mẫu để xem chú thích dữ liệu giả lập. URL minh họa là gợi ý nhập liệu, chỉ URL tự nhập mới được gửi đi kiểm tra.

File `typography.json` ghi font CSS và font Chrome thực sự dùng cho chữ ở đầu trang, cuối trang và hai màn hình Judge Engine. Inter Variable dùng cỡ 14 px với chiều cao dòng 21 px trong Judge Engine. Tiêu đề có độ đậm 650. Khối JSON của MCP dùng JetBrains Mono. Bản HTML tải Inter qua Google Fonts, gồm cả trọng số 650. Trình tùy chỉnh sự kiện vẫn dùng Plus Jakarta Sans và Space Grotesk nên giữ các import trong `layout.tsx`.

Script kiểm tra các khai báo CSS và ghi số đo 41 vùng vào `comparison.json`. File `pixels.json` ghi số pixel khác nhau trên toàn ảnh, không che vùng hay đặt ngưỡng màu. Ảnh `desk.png` và `student.png` dùng API của ứng dụng. Ảnh `fixture-*.png` dùng trang trình duyệt riêng với hàng đợi, cờ phân loại và số bài trong thư viện giống mẫu HTML. Lượt này chỉ thay dữ liệu phản hồi trong Playwright, không sửa cơ sở dữ liệu hoặc DOM.

Kết quả Chrome 1440×900 trên bản dựng cục bộ ngày 17/12/2026. Với cấu hình Chrome mặc định, màu nền có thể lệch một mức ở một pixel giữa các lượt chụp. Bộ kiểm thử dùng kết xuất CPU, vẽ lại toàn ảnh và giảm chuyển động trên cả hai trang. Cả 190 selector của mẫu và 41 vùng đo đều khớp. Hai ảnh dùng cùng dữ liệu với HTML được kiểm tra với ngưỡng 0 pixel khác biệt.

| Màn hình | Pixel khác, cùng dữ liệu | Pixel khác, dữ liệu seed | Vùng thay đổi trong bản seed |
|---|---:|---:|---|
| Judge Desk | 0 / 1.296.000 | 5.213 / 1.296.000 | Bộ đếm, bộ lọc và danh sách 12 đội so với 4 đội trong HTML |
| Rounds & submit | 0 / 1.296.000 | 64 / 1.296.000 | Số bài hiển thị ở tab thư viện là 0 so với 3 trong HTML |

### Kết quả trên Windows, Node 24.18.0, Prisma 6.19.3, Next.js 16.5.2 và Chrome 159

| Lệnh | Kết quả thực tế |
|---|---|
| `npx prisma generate`, `npx prisma validate` | PASS. Prisma Client được tạo và schema hợp lệ. |
| `npx prisma migrate status`, `npx prisma db push --skip-generate` | PASS. PostgreSQL local đã đồng bộ cả 6 migration, gồm `20261217102512_judge_engine`. Không reset dữ liệu. |
| `npx prisma migrate deploy` | PASS. Cả 6 migration chạy từ đầu trên các schema kiểm thử riêng của `platform_test`. |
| `npm run seed` hai lần | PASS. 3 vòng mẫu, HACK có 12 bài công khai giả lập, 5 thống kê. Bốn bài đầu lấy nội dung mẫu từ HTML. Điểm và Web Probe trong seed là dữ liệu giả lập. |
| `npm run typecheck` | PASS, 0 lỗi TypeScript. |
| `npm run lint` | PASS, ESLint thoát 0. |
| `npm run build` | PASS, 25/25 trang trong bước static generation và đầy đủ route Judge/MCP. Lần đầu lỗi EPERM rồi EBUSY do demo cũ giữ DLL và thư mục standalone. Đã dừng đúng tiến trình cũ, build lại và chạy demo từ bản sao trong `output/demo-inter-final-3217`. |
| `node scripts/judge-ui.mjs` | PASS. Trang chủ, modal, chi tiết, chuyển hướng theo vai trò, dashboard, Judge Desk, Pre-Flight, luồng SSE và hiển thị trên thiết bị rộng 390 px. |
| `npm run smoke` | PASS. Các trang nền, API dự án, competition, team, health và manual fallback hoạt động. `/api/feature/health` trả cả `feature-slot` và `judge-engine`. |
| `npm run e2e` | PASS trên bản cuối, gồm đăng nhập, hồ sơ, đơn dự thi, nộp revision, phân quyền, dự án, dashboard, wizard và mobile. Script đợi tiêu đề chủ đề đã đăng, phản hồi POST và nội dung bản sửa đã lưu trước khi tải lại trang. |
| `node scripts/judge-ai.mjs` | PASS. Không có key trả manual cho text và vision. Vector offline chuẩn hóa. Dùng phản hồi mô phỏng để kiểm tra NVIDIA trả sai schema chuyển sang Gemini, cả hai mất mạng trả manual. |
| `node scripts/judge-check.mjs` | PASS. JSON-RPC 2.0 initialize, tools/list và 3 tools/call, PDF 3 trang tạo bằng Chrome giữ đúng nguyên văn và mã đoạn, DOCX có ngắt trang, Case, quick picks, quyền BTC, chấm tay, nhảy dẫn chứng, drawer gọi MCP, sửa inline, Pre-Flight, Quick Fix, opt-in và thu hồi. Ảnh desktop 1440 px và mobile 390 px ở `output/playwright/`. |
| `node scripts/judge-privacy.mjs` | PASS. 1–4 đội khóa tỷ lệ và heatmap, 5–6 đội mở. Nộp lặp cùng tên đội chỉ tính một lần. Tham số tự khai số đội không nâng ngưỡng. Nháp Announcement được ẩn ở Pool cho tới khi BTC đăng. |
| `node scripts/judge-redirect.mjs` | PASS. Chrome nhận 302 do test tạo tới HTTP và HTTPS loopback qua cùng proxy của Web Probe. Máy chủ đích nội bộ nhận 0 request. Dịch vụ redirect bên ngoài thử trước đó trả 403 nên không dùng để kết luận. |
| `node scripts/judge-probe.mjs` | PASS sau khi thử lại. example.com trả 200, 1 liên kết và được đánh dấu tĩnh. playwright.dev trả 200, 49 phần tử tương tác ở lượt cuối trên Windows. Đường dẫn thiếu trả HTTP 404. Cả ba có PNG thật. Một lượt trước đó trả unreachable cho playwright.dev. |
| `docker compose --env-file .env.example config --quiet` | PASS với POSTGRES_PASSWORD và JWT_SECRET tạm trong môi trường. |
| `docker compose up -d --build` | PASS trên Docker Desktop Linux Engine 29.10.1, project `hustlyjudgeqa` và cổng thử riêng `127.0.0.1:3251`. PostgreSQL 17 healthy, setup chạy migrate deploy và seed xong, web khởi động thành công. |
| `docker exec` và các script qua cổng 3251 | PASS. `uid=1000(node)` chạy Chromium Headless Shell 160.0.8195.19 từ cache `/ms-playwright`, chụp PNG 5.306 byte với HTML kiểm thử. Smoke, judge-check và judge-privacy đều qua. Probe lần đầu báo unreachable cho playwright.dev. Chạy lại được 200 tĩnh, 200 tương tác (49 phần tử), 404 và 3 ảnh PNG. |

Lần build image đầu bị CDN đóng kết nối trong lúc tải Chrome đầy đủ, các lần thử tiếp theo báo ENOTFOUND. Dockerfile cuối tách `install-deps chromium` và `install chromium --only-shell` thành hai lớp để tái sử dụng thư viện hệ thống. Các phép thử Docker ở trên dùng đúng image cuối và đường dẫn Playwright mặc định khi chạy headless.

Khi gọi trực tiếp `POST /api/judge/submissions` với văn bản mẫu, link example.com và repo công khai microsoft/playwright, API trả 200, review ở trạng thái pending, có 2 đoạn, README và 27 mục cấp đầu của repo. Không chạy mã repo. Kiểm tra SSE trả 12 sự kiện mỗi lượt, gồm tiến độ, góp ý và kết quả cuối. Với 3 đội không có trường percent, với 12 đội có percent. Đã kiểm tra riêng `http://127.0.0.1:3000`, `http://169.254.169.254`, IPv6 loopback, IPv4-mapped IPv6, dải nội bộ và giao thức file đều bị chặn.

Trên schema QA, tab thí sinh hiển thị đúng lưu ý đã bật qua link Quick-Pick. Bốn yêu cầu MCP sai lần lượt trả mã `-32700`, `-32600`, `-32601` và `-32602` cho JSON hỏng, envelope sai, method không hỗ trợ và tham số thiếu. Khi kiểm tra phần chặn SSRF, nhóm ca thử địa chỉ và chuyển hướng dựa trên [hướng dẫn OWASP về SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

### Cách lặp kiểm thử

1. Dùng database PostgreSQL local tên `platform_test` với schema trống riêng cho từng bộ test ghi. Cấu hình DATABASE_URL, JWT_SECRET ngẫu nhiên, DEMO_LOGIN=true, SECURE_COOKIE=false, không đặt khóa AI. Chạy migrate deploy và seed, sau đó build.
2. `npm run e2e` tự mở cổng 3229. Bộ kiểm thử Judge dùng server riêng, mặc định `http://127.0.0.1:3246`. Đặt BASE_URL để đổi cổng. Chỉ đặt JUDGE_TEST=1 cho server thử nghiệm vì judge-check và judge-privacy ghi dữ liệu. Chạy từng script bằng Node 24. Cần Chrome cho kiểm thử giao diện và Internet cho ba URL công khai.
3. Dùng `docker compose up -d --build` với POSTGRES_PASSWORD và JWT_SECRET riêng trên máy đích. Compose chạy migrate deploy và seed trước web. Đặt DEMO_LOGIN=false trên hệ thống thật. Không chia sẻ file môi trường hoặc mở công khai các công cụ tốn tài nguyên khi chưa có giới hạn truy cập tại reverse proxy.

### Giới hạn đã biết

- Máy local không có khóa NVIDIA/Gemini. Chưa xác nhận quyền gọi model, chất lượng suy luận, Vision hoặc embedding live. Nhánh thủ công dùng TF-IDF và quy tắc văn bản. Số phần tử hiển thị chỉ gợi ý khả năng tương tác, chưa xác minh hoàn tất từng nghiệp vụ trên trang đích.
- DOCX giữ ngắt trang do tác giả hoặc Word ghi vào tệp. Dòng tự dàn theo phông chữ và máy in có thể khác. PDF ảnh không có lớp chữ cần OCR bên ngoài.
- Tập so sánh là các bài public_demo hoặc opt-in, phân biệt đội theo tên đã chuẩn hóa trong vòng. Nút demo dưới 5 đội chỉ thu hẹp tập so sánh. BTC không có API đọc nội dung StressTestRun. Bản nháp có lưu trong PostgreSQL và được gửi tới nhà cung cấp khi bật AI.
- Chưa triển khai lên VPS công khai. Phỏng vấn, video và Founder Memo ở backlog phát hành.

---

## Bản ghi trước khi nâng cấp tài khoản và nghiệp vụ

Xem [kết quả mới](PLATFORM_CHECKS.md) cho bản hiện tại.

- Git clone morluto/rea thành công trong .tools ngoài app. npx rea-agents@latest từ chối Node 24.18. CLI npm 6.5.0 chạy inspect-web-page thành công trên cả 5 URL công khai sau khi đổi cách chặn script sang CSP. Đã cài thêm CLI 7.1.0 cục bộ và chạy --help bằng Node 24.24.0.
- Đối chiếu bộ ảnh 01–25 và PRODUCT_AUDIT.md. Chi tiết tokens trong DESIGN_SYSTEM.md. Không có dữ liệu cá nhân hay bundle của trang gốc trong app.
- npm run build đạt với Next 16.5.2 và Prisma 6.19.3. PostgreSQL 19 riêng, migration init và npm run seed tạo 6 cuộc thi. Smoke trên standalone đạt cả SMOKE_WRITE=1, gồm tạo cuộc thi và đội 201, trùng 409, dữ liệu không hợp lệ 400 và mã không tồn tại 404. Đã dọn cuộc thi thử.
- Playwright Chromium qua Chrome desktop 1440×900 và mobile 390×844. Đã kiểm tra bộ lọc Business & Economics hiện 2 thẻ, reset, modal và Escape, đổi EN/VI, tìm kiếm, chọn Organizer, nhập wizard, thêm câu hỏi, publish, đăng ký, pool, tab feature, Joined và Hosted. Lần cuối không có lỗi console. Ảnh kiểm thử ở output/playwright ngoài thư mục app.
- Feed giữ lưới và độ tương phản của ảnh 03. Poster, logo, banner và menu demo tự dựng. Wizard và pool giản lược. Đây là đối chiếu trực quan, không có phép đo sai số từng pixel.
- Docker Desktop chạy compose up -d --build với PostgreSQL 17, setup xong, web trả database=true và 6 cuộc thi. npm run smoke đạt trong lúc stack chạy. Đã hạ stack thử nghiệm, giữ volume.
- Chưa có NVIDIA_API_KEY. Smoke trả manual, không có xác nhận NIM live. Chưa triển khai lên dịch vụ công khai.
