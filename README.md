# Hustly Shell

Bản demo clean-room cho HACK@HUSTLY. Next.js App Router, TypeScript, Tailwind, Prisma 6 và PostgreSQL. Chỉ dùng dữ liệu giả lập. Xem [hệ thống giao diện](docs/DESIGN_SYSTEM.md).

## 1. Chạy local

Dùng Node 24, npm và một database PostgreSQL riêng đã tạo. Mở terminal trong hustly-shell. Đặt DATABASE_URL trong môi trường terminal hoặc tự sao chép .env.example thành .env cục bộ rồi điền chuỗi kết nối. Không đưa .env lên Git.

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Đặt `JWT_SECRET` ngẫu nhiên trong .env trước khi khởi động. Có thể tạo bằng `node -p "require('crypto').randomBytes(48).toString('hex')"`. Chỉ bật `DEMO_LOGIN=true` trên bản demo cục bộ. Hai nút ở `/auth/login` cấp phiên cho tài khoản mẫu Student và Organizer. Seed dùng mật khẩu ngẫu nhiên đã băm, tạo sáu cuộc thi cùng một nháp. Với HTTPS đặt `SECURE_COOKIE=true`.

Mở `http://127.0.0.1:3000`. Để dùng cổng 3217 chạy `npm run dev -- --hostname 127.0.0.1 --port 3217`. Dừng server trước khi build lại trên Windows nếu DLL của Prisma đang được sử dụng.

- Dùng `/welcome` và `/` để xem cuộc thi, `/competition/demo-1/apply` để đăng ký và `/competition/demo-1/pool` để tìm đội, thảo luận và gửi bài. File lưu trong PostgreSQL dưới dạng data URL, tối đa 5 MB mỗi file. Cấu hình giới hạn request phù hợp ở proxy.
- Vào `/create-competition` bằng tài khoản Organizer. Auto-fill mặc định trích xuất PDF văn bản, DOCX và TXT, nhận ngày YYYY-MM-DD. Khi cấu hình `GEMINI_API_KEY` hoặc `OPENAI_API_KEY`, nội dung tài liệu hoặc ảnh sẽ được gửi đến nhà cung cấp đã chọn. Chỉ sử dụng dữ liệu giả lập. Ngày trong wizard dùng UTC+7.
- `/organizer` liệt kê sự kiện sở hữu và được chia sẻ. Chỉ chủ sở hữu có thể tùy biến sự kiện và cấp quyền cho tài khoản đã đăng ký. ADMIN vận hành sự kiện, JUDGE chấm bài, VIEWER chỉ đọc. Xem dự án tại `/projects`, theo dõi đơn và chứng nhận qua `/your-activities` và Profile.
- Chạy `npm run notifications` theo lịch để tạo lời nhắc hạn và xử lý hàng đợi email. Giờ yên lặng dùng múi giờ của tài khoản. Khi có cả `MAIL_WEBHOOK_URL` HTTPS và `MAIL_WEBHOOK_TOKEN`, worker POST JSON gồm to, message, href đến dịch vụ gửi thư với Bearer token và Idempotency-Key. Dịch vụ cần xử lý khóa chống trùng và ghép đường dẫn tương đối với URL ứng dụng. Địa chỉ .test được bỏ qua. Không cần webhook cho chuông trong web.
- Kiểm tra bằng `npm run lint`, `npm run typecheck`, `npm run build`. Smoke dùng `BASE_URL` trỏ đến server đang chạy, mặc định ở cổng 3000. `npm run smoke` cũng gọi AI smoke nếu đã cấu hình NVIDIA. Với E2E, đặt biến môi trường DATABASE_URL trỏ tới cơ sở dữ liệu riêng tên platform_test, chạy migrate deploy và seed trên đó, bật demo, cài Chrome và chạy `npm run e2e` sau khi build. Script tự chạy server cổng 3229, tạo dữ liệu giả và giữ lại trong DB thử nghiệm. Dùng seed mới có demo-1 còn mở.

### Dữ liệu và kiểm thử giao diện EN/VI

`npm run seed` nạp thêm bốn dự án, các tài khoản giả lập, phiên ghép đội và thông báo. Các bản ghi mẫu dùng ID ổn định. Chạy lại seed giữ nguyên trạng thái đã đọc, đơn ứng tuyển và hồ sơ đã chỉnh sửa. Có thể chuyển ngôn ngữ trên thanh điều hướng hoặc trong Cài đặt. Các lựa chọn lưu bằng mã gốc để không đổi bộ lọc khi chuyển ngôn ngữ. Văn bản do người dùng tạo và tên riêng được giữ nguyên.

Thẻ cuộc thi dùng chung ở trang chủ và Hoạt động. Bảng xếp hạng cộng 100 điểm cho mỗi hồ sơ tìm đội và 1 điểm cho mỗi lượt xem. Dự án xếp theo số người theo dõi. Số vai trò mở tính theo loại vai trò còn chỗ. Tiến độ thành viên tính cả người tạo và các đơn đã được nhận. Mức hoàn thiện hồ sơ tính theo 12 mục trong src/lib/options.ts, gồm dự án và cuộc thi tự đồng bộ.

Để kiểm tra thay đổi giao diện bằng Chrome, dùng database PostgreSQL thử nghiệm riêng tên `discovery_qa`, bật DEMO_LOGIN và đặt DATABASE_URL trong môi trường terminal. Chạy migrate deploy, seed, build rồi `node scripts/discovery-check.mjs`. Script khởi động server cổng 3230 và đặt lại trạng thái thông báo, ứng tuyển và theo dõi của Student trên database thử nghiệm. Không dùng dữ liệu thật. Kịch bản hồi quy toàn hệ thống vẫn dùng platform_test như hướng dẫn trên.

Đề xuất ở trang chủ lưu vào bảng CompetitionRequest. Người quản trị cần xử lý các đề xuất để đáp ứng mốc 24 giờ hiển thị trên banner.

## 2. Vercel + Supabase

1. Tạo Supabase project riêng. Dùng chuỗi PostgreSQL trực tiếp hoặc Session pooler hỗ trợ migration, SSL và mật khẩu đã URL-encode. Đặt DATABASE_URL trong terminal quản trị, chạy các bước cài đặt, generate, migrate deploy và seed ở trên. Không dùng transaction pooler để migrate.
2. Import repo vào Vercel, chọn root hustly-shell nếu dùng monorepo, chọn Next.js, Node 24 và build command `npm run build`. Đặt DATABASE_URL và JWT_SECRET phía server. Với transaction pooler thêm pgbouncer=true và connection_limit=1 vào query. Không dùng tiền tố NEXT_PUBLIC_ cho biến bí mật.
3. Có thể đặt NVIDIA_API_KEY và NVIDIA_MODEL (mặc định meta/llama-3.3-70b-instruct). Trước khi công khai hãy giới hạn tần suất POST và bảo vệ endpoint smoke ở lớp proxy. Dùng DB riêng cho demo và hạn chế quyền truy cập trực tiếp các bảng qua Supabase Data API.
4. Deploy, đặt BASE_URL bằng URL deployment và chạy smoke. Kiểm tra lại trang chủ, đăng ký và health trước khi nộp bài. Giữ deployment và DB hoạt động đến hết 20/12.

## 3. VPS Docker Compose

Trên VPS có Docker Engine và Compose v2+, đặt JWT_SECRET và POSTGRES_PASSWORD bằng chuỗi hex ngẫu nhiên dài, lưu trong trình quản lý bí mật của VPS và tái sử dụng cho volume này. NVIDIA_API_KEY và NVIDIA_MODEL là tùy chọn. Compose tạo DATABASE_URL nội bộ.

```sh
docker compose up -d --build
```

PostgreSQL dùng named volume pgdata. Khi DB healthy, setup chạy migration và seed rồi thoát, sau đó web chạy Next standalone tại 127.0.0.1:3000. Dùng reverse proxy HTTPS phía trước. Kiểm tra bằng `docker compose ps -a`, `docker compose logs setup web` và `curl http://127.0.0.1:3000/api/health`. Dừng bằng `docker compose down` để giữ volume. DB VPS độc lập với Supabase, không tự đồng bộ.

## Gắn module

Tạo thư mục trong src/features, triển khai Feature ở registry.ts và đăng ký một entry. Banner và Tab nhận competitionId, Panel nhận tiêu đề bản nháp. Tạo page và route handler App Router tương ứng với route/api đã khai báo. Mẫu feature-slot mở /feature-demo và /api/feature/health. FeatureSession có code duy nhất, type, competitionId, payloadJson, status và createdAt. Module mới tự kiểm tra payload và quyền truy cập. Khung chưa chọn tính năng chính.