[Tiếng Việt](README.md) · [English](README.en.md) &nbsp; / &nbsp; [Founder Memo (1 trang A4 PDF)](docs/submission/FounderMemo.pdf) · [Báo cáo kiểm thử kỹ thuật](docs/submission/TECHNICAL_QA_REPORT.md)

# Hustly Judge Engine

**Dự án dự thi HACK@HUSTLY 2026 — Đội TH**

Phan Cao Huy · AI Energy &nbsp; / &nbsp; Nguyễn Quốc Minh Tân · Technical Leader

## 1. Điều gì xảy ra với bài làm sau ngày công bố?

Khi đội mở trang kết quả, họ muốn biết vì sao mình dừng ở vòng đầu, nên sửa gì và có thể học từ bài nào. Nếu bản nộp nằm trong Drive, điểm nằm trên Sheet và nhận xét nằm trong tin nhắn riêng, trang cuộc thi khó trả lời cả ba câu hỏi.

Trong ảnh chụp Discover của đội, **145/212 cuộc thi (68,4%)** nằm ngoài nhóm Hackathon. Đây là cách ước lượng tỷ trọng giải phi lập trình theo phân loại trên trang. Một đội Case cần chứng minh ngân sách khả thi. Một đội Debate phải bảo vệ lập luận. Yêu cầu cả hai nộp GitHub sẽ bỏ sót phần đáng chấm nhất.

| Đăng ký qua liên kết ngoài | Sau cuộc thi |
|---|---|
| [MIT $50K Vietnam](docs/submission/assets/evidence-external-dropoff.png) dùng luồng đăng ký ngoài nền tảng. | [Dự án](docs/submission/assets/evidence-projects-empty.png) hiển thị 0 đang hoạt động và 6 đã hoàn thành vào thời điểm chụp. |

**Enhance + Expand.** Đội soi nháp ngay trong Pool. Giám khảo chấm bản mới nhất và trả điểm kèm trích dẫn. Thư viện giữ kín chi tiết lúc thi (t), mở hồ sơ được đồng ý sau công bố (t+1). Chủ bài có thể tạo dự án tại `/projects` rồi cập nhật tiến độ. Chỉ số đội muốn đo sau thí điểm là tỷ lệ đội cập nhật dự án trong 30 ngày sau giải.

## 2. Trải nghiệm trực tuyến cho Ban Giám khảo

**Prototype** · <a data-live-url href="https://hustly-judge.example.com">https://hustly-judge.example.com</a> · Địa chỉ tạm, sẽ thay bằng tên miền VPS HTTPS trước khi nộp Drive.

Mở `/auth/login` trên bản demo, chọn nút đăng nhập nhanh. Dùng hai hồ sơ trình duyệt khác nhau để xem cả hai phía. Thanh trên cùng chuyển BTC / Thí sinh và VI / EN. Đổi góc nhìn vẫn giữ quyền của tài khoản đang đăng nhập.

| Tài khoản demo | Trạng thái | Thao tác nên thử |
|---|---|---|
| Organizer demo | OWNER | Vào `/organizer/judge-desk`, chọn vòng, chỉnh tiêu chí, chốt Top N và chọn nhóm nhận thông báo. |
| Judge demo | JUDGE | Chấm 1–5, mở trích dẫn, rà lại một tiêu chí. Quyền công bố thuộc BTC. |
| Student demo | Approved · Orbit Workshop | Vào `/competition/demo-1/pool?tab=rounds`, thử soi nháp rồi chuyển sang nộp chính thức. |
| Team Echo demo | Pending | Thử cùng một bản nháp. Đội được soi bài nhưng chưa thể nộp, API trả 403. |

| Giải mẫu | Thể loại | Kịch bản kiểm tra |
|---|---|---|
| `demo-1` · Orbit AI Challenge 2026 | Hackathon | 12 bài ở vòng 1, Top 8. Chuyển sang chung kết, Top 3. Thử demo lỗi và xem tác động lên điểm Prototype. |
| `demo-2` · The Green Shift · Business Case | Case Competition | 6 bài. GitHub được ẩn. Xem slide và hỏi đội đã tính chi phí thu hồi chai chưa. |
| `demo-3` · Launchpad Vietnam · Startup Pitch | Pitch / Startup | 5 bài. Xem Thư viện bằng tài khoản khách trước và sau khi BTC công bố. |
| `demo-4` · Ocean Data Fellowship | Research / Paper | 3 bài. Khi k < 5, tỷ lệ trùng và bản đồ lỗi bị ẩn. |
| `demo-5` · Saigon Policy Forum · MUN | Debate / MUN | 5 bài. Đọc văn bản lập trường, đối chiếu bằng chứng và phương án đàm phán. |
| `demo-6` · Hustly Design & Film Jam | Thiết kế / Sáng tạo | 5 bài. Kiểm tra kịch bản, hình ảnh, kế hoạch sản xuất và tài liệu công khai. |

## 3. Từ bản nháp đến dự án Hustly

![Năm bước từ khám phá đến dự án và mùa thi kế tiếp](docs/submission/assets/hustly-3d-flow.gif)

| Màn hình thật · V2.6 | Điều cần quan sát |
|---|---|
| [![Soi bài](docs/submission/assets/screen-student-preflight.png)](docs/submission/assets/screen-student-preflight.png) | **Thí sinh · Soi bài** — Đính kèm ảnh, PDF, DOCX, TXT hoặc link. Xem kết luận trước, mở từng tiêu chí để đọc bằng chứng và cách sửa. Năm câu phản biện có ô trả lời riêng. Nháp chưa được gửi cho BTC. |
| [![Bàn chấm](docs/submission/assets/screen-btc-judge-desk.png)](docs/submission/assets/screen-btc-judge-desk.png) | **BTC · Bàn chấm** — Chọn đội ở cột trái, đọc hồ sơ 4 mục ở giữa, đối chiếu gợi ý và ghi điểm bên phải. Nộp v2 thay v1 trong hàng đợi. Sau khi chấm, đội cần BTC mở khóa để nộp lại. |
| [![Thư viện](docs/submission/assets/screen-project-library.png)](docs/submission/assets/screen-project-library.png) | **Thư viện · Dự án** — BTC đề cử, đội đồng ý và BTC công bố vòng. Khách xem 4 phần tóm tắt, mở bản chạy thử hoặc GitHub. Chủ bài cập nhật tiến độ, tạo Dự án Hustly hoặc thu hồi đồng ý công khai. |

## 4. Kiến trúc và quy tắc chấm

![Bốn tầng kiến trúc Hustly Judge Engine](docs/submission/assets/architecture-stack-diagram.png)

Sơ đồ dựng theo [stack-diagram](https://github.com/caru-ini/stack-diagram), dùng logo từ [SVGL](https://svgl.app/) và [Devicon](https://devicon.dev/).

> **Hybrid AI + Deterministic Guardrails**
>
> AI tìm dẫn chứng và gợi ý. Thiếu demo công khai hoặc demo hỏng, điểm **AI đề xuất** cho Prototype tối đa 2/5, còn 1/5 nếu thiếu cả demo, repo và ảnh. Giám khảo chấm, BTC chốt Top N.
>
> API trả 409 nếu đội chưa qua vòng nhận nhãn Top N, Quán quân hoặc Á quân. Đội vẫn có thể được gắn Ý tưởng nổi bật hoặc Bài tham khảo. Hạ quyết định sẽ gỡ nhãn yêu cầu qua vòng. Lưu lại cùng điểm, nhận xét và trạng thái qua vòng hoặc đề cử lại khi đang chờ duyệt không tạo thông báo trùng.
>
> Web Probe chặn SSRF. MCP yêu cầu xác thực (401) và giới hạn tần suất (429). Thống kê lỗi và tỷ lệ trùng chỉ mở khi k ≥ 5 đội.

| Tầng | Công nghệ | Trách nhiệm |
|---|---|---|
| Web | Next.js 16.5, React 19, TypeScript, Tailwind CSS 3.4 | Một header, hai góc nhìn, VI/EN, sáng/tối. Phản hồi soi bài truyền qua SSE. |
| API và quyền | Route Handlers, Zod v4, jose JWT, Playwright Chromium | OWNER / ADMIN / JUDGE / VIEWER. `POST /api/mcp` dùng JSON-RPC 2.0, phiên đăng nhập hoặc Bearer `MCP_API_KEY`. Web Probe chạy tối đa 2 context cùng lúc. |
| AI và tài liệu | NVIDIA NIM, Gemini 2.5 Flash, pdf-parse, mammoth | RAG theo đề và thể lệ. Cấu hình Compose dùng `nvidia/nemotron-3.5-lightning-30b-a3b` cho văn bản, `nvidia/nemotron-3.5-super-vl-120b-a12b` cho ảnh. Gemini dự phòng khi có khóa, sau đó chuyển sang luật thủ công. Embedding `baai/bge-m3` có TF-IDF dự phòng. |
| Dữ liệu và triển khai | PostgreSQL 17, Prisma 6.19, Docker Compose | 7 migration, 6 bảng riêng. Đồng bộ Round, Submission và kết quả chấm, tạo Project khi chủ bài yêu cầu. Next.js standalone kèm Chromium Headless. |

<details>
<summary>Cấu trúc mã nguồn</summary>

```text
hustly-shell/
├── src/app/api/
│   ├── judge/                    # evaluate, consent, showcase, stress-test
│   └── mcp/route.ts              # JSON-RPC 2.0
├── src/features/
│   ├── registry.ts
│   └── judge-engine/
│       ├── components/           # Student, JudgeDesk, Library
│       ├── judgeOrchestrator.ts
│       ├── ragEngine.ts
│       ├── webProbe.ts
│       ├── probeGuard.ts
│       ├── accessControl.ts
│       └── syncSubmission.ts
├── src/lib/ai/nvidiaClient.ts
├── prisma/                       # schema.prisma, migrations, seed-judge.cjs
├── scripts/                      # judge-*.mjs, export-submission.mjs
├── docs/submission/
├── Dockerfile
└── docker-compose.yml
```

Sáu bảng gồm `JudgeRound`, `JudgeSubmission`, `EvidenceChunk`, `JudgeReview`, `StressTestRun` và `ThemeClusterStat`. Xem [schema](prisma/schema.prisma), [luồng đồng bộ](src/features/judge-engine/syncSubmission.ts) và [hợp đồng MCP](src/app/api/mcp/route.ts).

</details>

## 5. Chạy local và Docker Compose

Các lệnh dưới đây dùng Bash và Node.js 24. Chạy một lần trên bản clone mới. Đoạn lệnh tạo `.env` từ [mẫu](.env.example), sinh hai chuỗi ngẫu nhiên khác nhau và bật đăng nhập demo. Nếu đã có `.env`, lệnh dừng để giữ nguyên cấu hình.

```bash
git clone -b dev https://github.com/XLaiHuy/Hustly-Judge.git
cd Hustly-Judge
node <<'NODE'
const fs = require('node:fs')
const secret = () => require('node:crypto').randomBytes(32).toString('hex')
const env = fs.readFileSync('.env.example', 'utf8')
  .replace(/^POSTGRES_PASSWORD=.*/m, 'POSTGRES_PASSWORD=' + secret())
  .replace(/^JWT_SECRET=.*/m, 'JWT_SECRET=' + secret())
  .replace(/^DEMO_LOGIN=.*/m, 'DEMO_LOGIN=true')
fs.writeFileSync('.env', env, { flag: 'wx' })
NODE
```

### Docker Compose

```bash
docker compose up -d --build
docker compose logs setup
```

Khi PostgreSQL 17 sẵn sàng, `setup` chạy migration và seed rồi thoát. `web` lắng nghe tại <http://127.0.0.1:3000>. Kiểm tra bằng `curl -fsS http://127.0.0.1:3000/api/health`. Nếu đã dùng volume cũ, giữ nguyên mật khẩu PostgreSQL của volume đó.

### Node.js và PostgreSQL cục bộ

Chọn cách này nếu muốn chạy mã nguồn ở chế độ phát triển. Tạo database PostgreSQL 17 riêng và đặt `DATABASE_URL` trong `.env` theo mẫu `postgresql://USER:PASSWORD@127.0.0.1:5432/DB_NAME`. Dừng bản Docker trước nếu đang dùng cổng 3000.

Nếu chưa có PostgreSQL, có thể chỉ chạy dịch vụ DB của Compose và đặt URL trong terminal hiện tại. Dùng volume mới hoặc mật khẩu khớp với volume đã có.

```bash
docker compose run -d --name hustly-local-pg -p 127.0.0.1:55439:5432 db
until docker exec hustly-local-pg pg_isready -U hustly -d hustly; do sleep 2; done
export DATABASE_URL="$(node --env-file=.env -p "'postgresql://hustly:' + process.env.POSTGRES_PASSWORD + '@127.0.0.1:55439/hustly'")"
```

Khi DB đã sẵn sàng, chạy trong cùng terminal.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npx playwright install chromium
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Trong terminal thứ hai tại thư mục repo, kiểm tra kết nối và các route chính.

```bash
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS http://127.0.0.1:3000/api/feature/health
npm run smoke
```

Khóa NVIDIA và Gemini là tùy chọn. Để trống cả hai để thử chế độ thủ công. Bản demo chỉ dùng dữ liệu giả lập. Với VPS, đặt reverse proxy HTTPS trước cổng loopback, bật `SECURE_COOKIE=true` và tắt `DEMO_LOGIN` cho hệ thống dùng dữ liệu thật.

## 6. Kết quả kiểm chứng kỹ thuật

| Hạng mục | Kết quả thực đo ngày 18/12/2026 |
|---|---|
| Hồi quy giao diện và nghiệp vụ | 43/43 ở lượt xác nhận, 42/43 qua mọi lần đo. Đổi thể loại Pitch có một lần mất 529,16 ms. |
| Giao diện | 168 trạng thái, 1.504 nút và liên kết khả dụng. |
| Tải cục bộ | 100 VU · 60 s · 5.830 yêu cầu · p95 **1.776 ms** · 0% lỗi HTTP trên 6 endpoint. |
| Web Probe | 10/10 yêu cầu đồng thời đúng kỳ vọng, gồm cả 404 và đích bị chặn. |
| AI | NVIDIA live 13/13 (100%) đúng nhà cung cấp và định dạng. Kiểm tra riêng chế độ thủ công khi thiếu khóa. |
| MCP và SSRF | 14/14 ca đạt. |
| V2.6 và hotfix `ad0c0bd` | 6 giải mẫu, kiểm tra nhãn, chống trùng thông báo và composer ở 1440/390 px. |
| Docker `1444901` | 7/7 migration, seed thành công, health 200 và Chromium chạy trong container. |

[Đọc phương pháp đo, 43 luồng và giới hạn](docs/submission/TECHNICAL_QA_REPORT.md). Số liệu tải và NVIDIA thuộc đợt QA V2.5 trên máy cục bộ. V2.6, hotfix và Docker có bộ xác nhận riêng.

## 7. Quyền riêng tư, dữ liệu và giấy phép

Các đội, hồ sơ và kết quả trong demo là giả lập. Hai ảnh bằng chứng chụp giao diện công khai. Chỉ tải tài liệu được phép chia sẻ. Khi bật AI, nội dung có thể được gửi tới nhà cung cấp đã cấu hình. BTC không có màn hình đọc nháp cá nhân. Hồ sơ công khai không kèm điểm, nhận xét nội bộ hay bài gốc.

Mã nguồn theo [MIT](LICENSE). Logo và ảnh giao diện thuộc các chủ sở hữu tương ứng.

<details>
<summary>Xuất Founder Memo và kiểm tra bộ nộp TH</summary>

Cài dependency và Chromium như trên. Xem [bản nội dung](docs/submission/FOUNDER_MEMO_CONTENT.md) và [bản dàn trang](docs/submission/FounderMemo.html). Thay URL mẫu bằng tên miền VPS HTTPS thật.

```bash
node scripts/export-submission.mjs --url=https://your-domain --previews-dir=output/qa-audit/submission-preview
```

Lệnh xuất [FounderMemo.pdf](docs/submission/FounderMemo.pdf), kiểm tra A4, ảnh, liên kết và kết xuất ảnh xem trước. `--url` chỉ thay trong bản xuất. Cập nhật `data-live-url` ở hai README và HTML, đồng thời sửa link trong Markdown trước khi phát hành.

Thư mục Drive `TH_HACK@HUSTLY_2026` chỉ chứa `FounderMemo.pdf` (1 trang A4) và `Video.mp4` (tối đa 3 phút). Bật quyền xem cho người có liên kết, thử cả hai URL bằng cửa sổ chưa đăng nhập và nộp link thư mục qua HustlySpace trước **23:59 ngày 19/12/2026**. Giữ prototype truy cập được đến hết 20/12/2026.

</details>
