# Hustly Judge Engine · Báo cáo kiểm thử kỹ thuật

[README tiếng Việt](../../README.md) · [English](../../README.en.md) · [Founder Memo](FounderMemo.pdf)

**HACK@HUSTLY 2026 · Đội TH · 18/12/2026**

Phan Cao Huy — AI Energy · Nguyễn Quốc Minh Tân — Technical Leader

## Kết quả và phạm vi

| Đợt | Đã kiểm chứng | Cách đọc kết quả |
|---|---|---|
| V2.5 · kiểm tra lại B01–B15 | **43/43** ở lượt xác nhận cuối, **42/43** ổn định qua mọi lượt | Chrome 159.0.8154.59, dữ liệu giả lập, PostgreSQL cục bộ. Báo cáo tổng hợp qua bốn bản build trên nhánh `fix/judge-engine-v2`. |
| V2.6 · sáu giải mẫu | Giao diện, phản biện, thư viện, quyền, phản hồi live và **7/7** script hồi quy | Các phép đo bổ sung được ghi riêng. Chưa chạy lại toàn bộ benchmark tải cho mỗi phiên bản. |
| Docker · `1444901` | **7/7** migration, seed, health, Chromium | Chạy lại Compose bằng các image xác minh đã build, trên volume trống, không bật AI. |
| Hotfix · `ad0c0bd` | **7/7** lệnh, hai API nhãn, hai phép đếm thông báo, sáu trạng thái composer | Đã merge vào `dev` tại `407e37a`. Server loopback, schema thử nghiệm riêng, AI thủ công. |

Nguồn đối chiếu là bản ghi QA ngày 18/12 (`QA_REPORT.md`, `BENCHMARK_METRICS.json`), các bản ghi V2.6, kết quả chạy hotfix và phép kiểm tra container. Các bảng dưới đây chứa số đo và điều kiện thử để người đọc không cần tải log cục bộ.

## 1. Những gì thay đổi sau đợt sửa B01–B15

| Phép đo | Trước | Sau |
|---|---:|---:|
| Luồng đạt ở lượt xác nhận | 29/43 | 43/43 |
| P0 / P1 / P2 còn mở ở lượt xác nhận | 0 / 5 / 10 | 0 / 0 / 0 |
| P2 cần theo dõi qua mọi lần đo | 10 | 1 |
| NVIDIA đúng nhà cung cấp và đúng cấu trúc | 8/13 | 13/13 |
| Pre-Flight NVIDIA | 7/11 | 11/11 |
| Rà lại đúng một tiêu chí | 0/8 | 8/8 |
| Web Probe đồng thời, kết quả đúng kỳ vọng | 8/10 | 10/10 |
| Đổi thể loại đến khi hoàn tất, có tải nền | 700,19–2.217,11 ms | 78,73–529,16 ms |
| 100 VU · p95 / lỗi HTTP | 1.899,30 ms / 0% | 1.775,77 ms / 0% |
| 100 VU · yêu cầu/giây | 113,08 | 97,17 |
| MCP và SSRF | 14/14 | 14/14 |

| Mã | Mức | Kiểm tra lại trên bản sửa |
|---|---|---|
| B01 | P1 | Bật và tắt công bố bằng roundId đều trả 200. Khách chỉ thấy tóm tắt sau khi công bố. |
| B02 | P1 | 8/8 lần NVIDIA chỉ chấm lại tiêu chí được yêu cầu. |
| B03 | P1 | Bài xin điểm, thiếu demo nhận 1/5 ở Prototype. Đã thử link hỏng và mã dẫn chứng giả. |
| B04 | P1 | Cả live và thủ công đều dùng 2/37 (5,41%), nêu giới hạn mẫu và bước xác minh. |
| B05 | P1 | Giữ đúng hai mã 404, chặn bốn địa chỉ nội bộ. Kiểm tra thêm 10 URL công khai. |
| B06 | P2 | Đối chiếu nhãn với 54 điểm. Thử thêm nhãn Strong sai tại 1/5. |
| B07 | P2 | Orbit Workshop được duyệt, nộp v1 trả 200. |
| B08 | P2 | Team Echo đang chờ, nút nộp khóa, API trả 403. Đội vẫn soi nháp được. |
| B09 | P2 | Chế độ sáng, tương phản tối thiểu nút đăng cuộc thi 15,51∶1 và đổi ngôn ngữ 13,87∶1. |
| B10 | P2 | Trạng thái trống Hoạt động đạt 8,23∶1 ở cả hai kích thước. |
| B11 | P2 | Bản tiếng Việt hiện “Bàn chấm thi” ở cả hai giao diện. |
| B12 | P2 | Mỗi bài có 5 câu riêng biệt. Đã thử số thứ tự lặp, thiếu và thừa câu. |
| B13 | P2 | Lịch sử ghi đúng v2, bản mới nhất, chưa chấm. |
| B14 | P2 | 18/18 lượt hiện tiêu chí và nhận phản hồi dưới 500 ms. Toàn thao tác đạt 17/18, cần theo dõi. HTTP 503 khôi phục thang cũ và giữ điểm nháp. |
| B15 | P2 | 11/11 phản hồi Pre-Flight hợp lệ. Case dùng 4 tiêu chí, Hackathon dùng 5. |

## 2. Ma trận 43 luồng

**Đạt** ghi kết quả ở lượt xác nhận. Với luồng 26, xem thêm phân bố thời gian ở mục 3.

| # | Nhóm | Điều kiện kiểm tra | Kết quả |
|---:|---|---|---|
| 1 | Giao diện | 21 màn hình × 2 kích thước × 2 chủ đề × 2 ngôn ngữ | Đạt |
| 2 | Giao diện | Kiểm kê nút và liên kết khả dụng, mở hộp thoại và đóng bằng Esc | Đạt |
| 3 | Giao diện | Tìm kiếm, lọc, 4 cách sắp xếp và xu hướng | Đạt |
| 4 | Giao diện | Dự án · tìm, tạo, theo dõi, bỏ theo dõi và ứng tuyển | Đạt |
| 5 | Giao diện | Đổi BTC/thí sinh giữ ngôn ngữ và điều khiển tài khoản | Đạt |
| 6 | Giao diện | Các nút và trạng thái trống được đo ở nền sáng đạt 4,5∶1 | Đạt |
| 7 | Giao diện | Màn quản lý của BTC có bản dịch | Đạt |
| 8 | Quyền | Đăng nhập demo, chuyển hướng khách và đăng xuất | Đạt |
| 9 | Quyền | Dashboard giám khảo, giới hạn trên UI và 6 yêu cầu API bị từ chối | Đạt |
| 10 | Quyền | Thí sinh không được quản trị | Đạt |
| 11 | Quyền | Student demo bắt đầu ở trạng thái Approved tại demo-1 | Đạt |
| 12 | Quyền | Team Echo bắt đầu ở Pending, chặn nộp trên UI và API | Đạt |
| 13 | Quyền | Đơn đăng ký mới chờ duyệt được soi nháp, chưa được nộp | Đạt |
| 14 | Thí sinh | Pool, đếm ngược, 4 lối tắt, bỏ nút demo cũ và MCP, Case ẩn GitHub | Đạt |
| 15 | Thí sinh | Hackathon đối chiếu tiêu chí với trích dẫn từ đề | Đạt |
| 16 | Thí sinh | Cảnh báo Drive và thiếu ngân sách trong Case | Đạt |
| 17 | Thí sinh | Chỉ thị xin điểm, thiếu demo, link hỏng và kết luận chuyên gia | Đạt |
| 18 | Thí sinh | Câu hỏi tiếp nối dùng cỡ mẫu và tỷ lệ lỗi mới | Đạt |
| 19 | Thí sinh | Chọn, gỡ TXT và ảnh, đọc ảnh và nhận diện nhãn | Đạt |
| 20 | Thí sinh | Trang tương tác, trang tĩnh, 404 và 2 URL bị chặn | Đạt |
| 21 | Thí sinh | Chuyển nháp và URL sang bản nộp, mặc định chưa đồng ý công khai | Đạt |
| 22 | Thí sinh | Mỗi câu phản biện chỉ có một số thứ tự | Đạt |
| 23 | Bàn chấm | Nộp sau khi duyệt, tạo phiên bản và tự đồng bộ | Đạt |
| 24 | Bàn chấm | Nhãn phiên bản | Đạt |
| 25 | Bàn chấm | Chọn cuộc thi và vòng | Đạt |
| 26 | Bàn chấm | Đổi 6 bộ tiêu chí dưới 500 ms khi rảnh và khi quét 10 URL ở lượt xác nhận | Đạt¹ |
| 27 | Bàn chấm | Lưu đề bài, Top N và lưu ý BTC | Đạt |
| 28 | Bàn chấm | 5 phân tích và phần trích dẫn được đánh dấu | Đạt |
| 29 | Bàn chấm | NVIDIA rà lại từng tiêu chí đạt trên 95% trong mẫu | Đạt |
| 30 | Bàn chấm | 4 nút trợ lý, hỏi tự do, kết quả Web Probe và nhật ký RPC | Đạt |
| 31 | Bàn chấm | Điểm giám khảo, Top N, hai dashboard, khóa, 409 và mở lại | Đạt |
| 32 | Sau giải | Đề cử ngoài Top, duyệt, thu hồi và chủ động đồng ý khi nộp | Đạt |
| 33 | Sau giải | BTC ẩn và công bố tóm tắt | Đạt |
| 34 | Sau giải | Khách và đội khác gọi API, kiểm tra 4 phần công khai | Đạt |
| 35 | Sau giải | Đổi nhãn, cập nhật sau giải và xuất hiện trên trang Dự án | Đạt |
| 36 | Sau giải | 8 tập người nhận, số bản ghi trong DB và trạng thái đọc | Đạt |
| 37 | Sau giải | Bản đồ lỗi theo dữ liệu và ngưỡng riêng tư | Đạt |
| 38 | Tích hợp | 7 script kiểm thử hiện có | Đạt |
| 39 | Tích hợp | Xác thực MCP, hạn mức và SSRF | Đạt |
| 40 | Vận hành | 30 và 100 VU, lỗi HTTP và trạng thái DB | Đạt |
| 41 | Vận hành | Hai lô Web Probe, chuyển hướng, cách ly context và dừng trình duyệt | Đạt |
| 42 | Vận hành | AI live hoàn tất tập yêu cầu cố định | Đạt |
| 43 | Vận hành | Chuyển sang thủ công khi thiếu khóa API | Đạt |

168 trạng thái giao diện ở 1440×900 và 390×844, sáng/tối, VI/EN. Đã đối chiếu **1.504/1.504 nút và liên kết** khả dụng. Phép đo tương phản chỉ áp dụng cho các phần tử B09–B10. Hai màn hình thông báo có cùng bốn tập người nhận (14, 12, 2, 13). Không gửi email ra ngoài.

## 3. Tải và độ trễ

Tải vòng kín trên máy cục bộ, đo đến khi đọc hết phản hồi. Sáu đích là `/`, `/api/competitions`, `/api/judge/submissions?roundId=hack-2026`, `/api/judge/rounds`, `/api/judge/showcase?competitionId=demo-1` và `/api/judge/heatmap?roundId=hack-2026`.

| VU | Cửa sổ | Yêu cầu | RPS | p50 | p95 | p99 | Lỗi HTTP | RAM đỉnh Next.js |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 30 | 30 s | 2.553 | 85,10 | 336,92 ms | 609,98 ms | 700,06 ms | 0 | 471,69 MiB |
| 100 | 60 s | 5.830 | 97,17 | 997,07 ms | 1.775,77 ms | 1.936,61 ms | 0 | 587,02 MiB |

PostgreSQL và máy chủ vẫn phản hồi sau bài thử. Tải này không bao gồm 100 lượt gọi AI song song. Máy VPS, mạng và hạn mức nhà cung cấp có thể cho kết quả khác.

¹ **B14 · đổi thể loại.** Mỗi bộ ba ghi thời gian hiện tiêu chí / đọc xong phản hồi API / hoàn tất cả xác nhận và hai khung hình, đơn vị ms. Mốc đầu tính từ sự kiện đổi. Hai mốc sau tính từ lúc Playwright bắt đầu chọn.

| Thể loại | Rảnh, hoàn tất | 10 URL hỗn hợp | 10 URL công khai, lần 1 | Công khai, lần 2 |
|---|---:|---|---|---|
| Case | 101,79 | 16 / 54,35 / 96,65 | 17,2 / 133,83 / 199,65 | 21,6 / 58,19 / 203,3 |
| Pitch | 76,95 | 12,2 / 314,06 / 379,72 | 23,1 / 429,6 / **529,16** | 13,5 / 268,74 / 348,41 |
| Research | 98,14 | 11,6 / 167,31 / 207,77 | 29,9 / 192,61 / 269,7 | 11,3 / 180,01 / 210,74 |
| Debate | 96,55 | 11,8 / 162,22 / 223,51 | 16,8 / 344,28 / 419,48 | 11,8 / 80,27 / 118,05 |
| Thiết kế | 77,53 | 12,6 / 224,13 / 258,01 | 16,8 / 115,82 / 157,21 | 11,5 / 53,23 / 93,7 |
| Hackathon | 84,23 | 8,9 / 48,12 / 78,73 | 19,5 / 216,65 / 265,33 | 9,7 / 45,63 / 83,58 |

## 4. AI, Web Probe và MCP

- **NVIDIA live** đạt 13/13 (100%) theo tiêu chí đúng nhà cung cấp và cấu trúc. Mẫu gồm 11 Pre-Flight, lần rà tiêu chí đầu tiên và một câu hỏi tự do. Trung vị 6.988,7 ms. Mẫu rà lại 8/8 có chung lượt đầu, trung vị 2.409,52 ms. Không cộng hai mẫu. Chưa đo độ chính xác so với hội đồng chấm độc lập.
- **Khi không có khóa**, hệ thống trả `mode: "manual"` và lý do. TF-IDF dự phòng cho embedding. Phần sinh nhận xét có thể dùng Gemini nếu được cấu hình.
- **Web Probe** nhận đồng thời 10 yêu cầu, tối đa 2 context trên một Chromium. Trong lô hỗn hợp, 4 trang trả 200, 2 trang trả 404 và 4 đích nội bộ bị chặn. Lô công khai riêng đạt 10/10. Trang playwright.dev có 49 phần tử tương tác ở lần đo đó. Đếm phần tử chưa chứng minh hoàn thành tác vụ.
- **14/14 MCP và SSRF** gồm 2 ca xác thực, 4 ca vượt hạn mức, 4 đích nội bộ, 2 ca qua luồng thí sinh và 2 chuyển hướng HTTP/HTTPS. Thiếu xác thực trả 401, quá hạn mức trả 429 kèm Retry-After. Phép thử bổ sung trên browser pool với 4 chuyển hướng ghi nhận 0 yêu cầu đến đích nội bộ, 0 lần rò cookie. Cả hai lô đo đều không còn tiến trình con sau 18 giây.

## 5. Kiểm tra riêng V2.6

| Giải / màn hình | Hàng đợi vòng đầu | Kết quả |
|---|---:|---|
| Orbit AI Challenge 2026 | 12 | Chuyển được sang chung kết. [Bàn chấm](assets/screen-btc-judge-desk.png) có hồ sơ và kết luận. [Thư viện](assets/screen-project-library.png) mở được demo và GitHub. |
| The Green Shift | 6 | Case ẩn GitHub. Mở được bộ slide mẫu từ thư viện. |
| Launchpad Vietnam | 5 | Khi đang thi, khách chưa xem được nội dung và link. Sau công bố đọc được 4 phần. |
| Ocean Data Fellowship | 3 | Bản đồ lỗi và tỷ lệ trùng đều báo cần ít nhất 5 đội. |
| Saigon Policy Forum | 5 | 5 tài liệu lập trường mở được, kiểm tra bản đầu trong trình duyệt. |
| Hustly Design & Film Jam | 5 | Mở được Bàn chấm, bộ tiêu chí riêng và 4 phần hồ sơ công bố. |

| Phép thử bổ sung | Bằng chứng |
|---|---|
| [Báo cáo thí sinh](assets/screen-student-preflight.png) | 5 ô trả lời độc lập. Gửi câu 1 và 4, kiểm tra 31/37 và 2/37, giữ nguyên nháp ở câu 2. Hỏi tự do vẫn hoạt động. |
| Dữ liệu và quyền | Team Echo vẫn soi được bài, nộp chính thức trả 403. Student được duyệt nộp thành công với 200. Organizer có quyền OWNER trên 7 vòng mẫu. |
| Liên kết | Các link trong hồ sơ công khai mở tab mới kèm `noopener noreferrer`. API loại URL có thông tin đăng nhập và các giao thức file, JavaScript. |
| Mobile | Giám khảo EN và thí sinh VI ở 390 px. Kiểm tra thêm nền sáng. |
| Phản hồi live | Lượt NVIDIA ghi nhận 10.301,19 ms. Lượt hỏi lại live riêng mất 13.053,26 ms. Đây là hai lượt đơn. |

| Lệnh hồi quy | Mã thoát V2.6 | Thời gian |
|---|---:|---:|
| `npm run smoke` | 0 | 6.002 ms |
| `node scripts/judge-check.mjs` | 0 | 30.633 ms |
| `node scripts/judge-privacy.mjs` | 0 | 1.834 ms |
| `node scripts/judge-mcp-security.mjs` | 0 | 1.252 ms |
| `node scripts/judge-probe.mjs` | 0 | 4.539 ms |
| `node scripts/judge-redirect.mjs` | 0 | 5.576 ms |
| `node scripts/judge-ai.mjs` | 0 | 1.785 ms |

## 6. Hotfix `ad0c0bd`

[Kiểm thử tích hợp](../../scripts/judge-check.mjs) dùng phiên BTC để ghi và phiên thành viên đội để đếm thông báo trong ứng dụng qua `GET /api/notifications`.

| Tình huống | Kết quả đã đo |
|---|---|
| Đội chưa qua vòng | Trước sửa, hai API nhận cả 3 nhãn với 200. Sau sửa, `POST /api/judge/consent` và `PATCH /api/judge/showcase` trả 409 cho `top_n`, `winner`, `runner_up`. Vẫn nhận `highlight`, `reference` với 200. |
| Đổi quyết định | Hạ về `not_selected` hoặc `pending` gỡ nhãn dành cho đội qua vòng và tắt đề cử. Hạ đội có `reference` vẫn giữ nhãn và đề cử. |
| Bàn chấm và API thư viện | Khóa đúng 3 tùy chọn trước khi qua vòng và mở lại khi chọn Top 8. Khách không nhận trường `advancing`. |
| Lặp thao tác | Hai PATCH cùng điểm, nhận xét và quyết định vào Top N chỉ tăng 1 thông báo. Hai POST đề cử liên tiếp chỉ tăng 1 thông báo khi chuyển sang chờ đội duyệt. Đo tuần tự. |
| Composer | 1440 và 390 px × trống, mở link, có tài liệu + ảnh + URL. Không tràn ngang, thanh công cụ một hàng, xóa từng mục và chỉnh link được. |
| Bàn phím | Tự giãn 72–220 px. Enter gửi một lần, Shift+Enter xuống dòng. Sự kiện mô phỏng `isComposing` và mã 229 không gửi. |

Bảy lệnh đều trả mã 0 gồm `npm run typecheck`, `npm run lint`, `npm run build`, `npm run smoke`, `node scripts/judge-check.mjs`, `node scripts/judge-privacy.mjs` và `node scripts/judge-mcp-security.mjs`. Đã seed lại dữ liệu kiểm thử.

## 7. Docker Compose · `1444901`

[Dockerfile](../../Dockerfile) đóng gói Next.js standalone và Chromium Headless Shell. [Compose](../../docker-compose.yml) chờ PostgreSQL 17 khỏe, chạy setup rồi mới khởi động web. Phép đối chiếu dùng lại image xác minh Docker có sẵn, project và volume tách biệt, đổi cổng host sang 33167. Không cần kết nối nhà cung cấp AI.

| Kiểm tra | Kết quả |
|---|---|
| Schema trống | Prisma thấy 7 migration. Truy vấn bảng `_prisma_migrations` đếm được 7 bản ghi có `finished_at`. |
| Seed | Setup thoát thành công, 7 bản ghi cuộc thi gồm 6 giải mẫu và 1 bản nháp. |
| Health | Từ host và từ trình duyệt trong container, `GET /api/health` trả 200, `database: true`, `nvidiaConfigured: false`. |
| Playwright trong web | Chromium 160.0.8195.19 mở trang chủ và tìm thấy một phần tử `main`. |
| Kết thúc | Đã gỡ container, mạng và volume tạm riêng của lần thử. |

## Chạy lại nhóm hồi quy ghi dữ liệu

Dùng Node.js 24, Chrome và PostgreSQL cục bộ. Tạo **schema thử nghiệm mới** bằng tham số `?schema=judge_qa_01` trong `DATABASE_URL`. Không trỏ vào dữ liệu dùng chung. Cấu hình môi trường theo [README](../../README.md), để trống khóa AI, bật demo và tắt cookie HTTPS khi chạy loopback. Ví dụ với Bash, sau `npm ci` và `npx prisma generate`:

```bash
export JUDGE_TEST=1 BASE_URL=http://127.0.0.1:3246
npx prisma migrate deploy
npm run seed
npm run build
npm run start -- --hostname 127.0.0.1 --port 3246
```

Trong terminal khác, đặt cùng `BASE_URL` và `JUDGE_TEST`. Một số phép thử cần truy cập Internet để mở URL công khai.

```bash
export JUDGE_TEST=1 BASE_URL=http://127.0.0.1:3246
npm run smoke
node scripts/judge-check.mjs
node scripts/judge-privacy.mjs
node scripts/judge-mcp-security.mjs
```

Các lệnh này kiểm tra hồi quy chính. Để so sánh với benchmark, cần đo lại cùng cửa sổ tải, tập endpoint và mẫu AI đã mô tả ở trên.
