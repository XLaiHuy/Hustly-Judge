# Mega Prompt cho Codex — Triển khai Fullstack Hustly Judge Engine trên `hustly-shell/`

> **Cách dùng:** Đảm bảo bạn đang đứng ở nhánh `feat/judge-engine` (đã tách từ `dev` <- `main`). Copy nguyên văn khối prompt bên dưới giao cho Codex thực hiện trọn gói.

---

```text
Bạn là Principal Fullstack & AI Systems Engineer. Nhiệm vụ của bạn là triển khai hoàn chỉnh **Hustly Judge Engine** (cả Backend, Database, Multi-Model AI Router, Embeddings, Playwright Web Probe chống SSRF, MCP JSON-RPC Server, Docker VPS và Frontend) ngay trên repo `hustly-shell/` hiện tại.

======================================================================
BƯỚC 0 — ĐỌC NGUỒN SỰ THẬT & KHÓA NGUYÊN TẮC (LÀM TRƯỚC KHI CODE)
======================================================================
Trước khi sửa bất kỳ file nào, hãy đọc kỹ:
1. `AGENTS.md`, `package.json`, `Dockerfile`, `docker-compose.yml`, `.env.example`
2. `docs/PRD.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/TASKS.md`
3. `prisma/schema.prisma`, `prisma/seed.cjs`, `src/lib/ai/nvidiaClient.ts`, `src/features/registry.ts`, `src/features/feature-slot.tsx`
4. **`prototypes/ai-ui-preview.html`** — ĐÂY LÀ NGUỒN SỰ THẬT DUY NHẤT CHO GIAO DIỆN FRONTEND (FE).

NGUYÊN TẮC BẮT BUỘC:
- KHÔNG phá vỡ bất kỳ trang, API, Auth (`jose` + `bcryptjs`) hay luồng hiện có nào của `hustly-shell` (`/`, `/projects`, `/your-activities`, `/create-competition`, `/competition/[id]/pool`, `/organizer`, `/user/[id]`).
- KHÔNG làm hỏng `/api/feature/health` và luôn giữ kết nối qua `src/features/registry.ts`.
- KHÔNG commit secret, API key thật hay dữ liệu cá nhân thật của người dùng HustlySpace. Dùng dữ liệu mẫu giả lập (synthetic) + dữ liệu cuộc thi công khai.
- Tất cả lệnh AI đều phải có **graceful fallback** (`mode: "manual"`) khi thiếu API key hoặc lỗi mạng — web KHÔNG BAO GIỜ được crash.

======================================================================
PHẦN 1 — HẠ TẦNG DOCKER VPS & ENVIRONMENT
======================================================================
1. Cập nhật `Dockerfile`:
   - Ở stage `runner` (hoặc cài ở layer phù hợp trên `node:24-bookworm-slim`), cài Chromium và đầy đủ system dependencies để **Playwright chạy headless browser thật** trên VPS (`npx playwright install chromium --with-deps` hoặc cài thư viện hệ thống cần thiết cho Chromium + copy cache browser cho user `node`).
   - Đảm bảo `PLAYWRIGHT_BROWSERS_PATH` hoạt động đúng với `USER node` trong image production.
2. Cập nhật `docker-compose.yml`:
   - Truyền đủ các biến mới vào service `web`:
     `NVIDIA_API_KEY`, `NVIDIA_MODEL`, `NVIDIA_VISION_MODEL`, `NVIDIA_EMBED_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
   - Khớp với `.env.example`.

======================================================================
PHẦN 2 — DATABASE PRISMA & SEED (`prisma/schema.prisma`, `prisma/seed.cjs`)
======================================================================
1. Giữ nguyên 100% các model hiện có trong `prisma/schema.prisma`.
2. Bổ sung **6 model cô lập** của Hustly Judge Engine:
   - `JudgeRound`: `id`, `competitionId` (nullable), `name`, `categoryType` (`Hackathon | Case | Pitch | Research | Debate | Custom`), `allowedInputs` (`String[]`), `topN` (`Int @default(8)`), `rubricJson` (`Json`), `personasJson` (`Json`), `quickPicksJson` (`Json`), `quickPickToken` (`String @unique`), `createdAt`, quan hệ tới `submissions`, `stressRuns`, `themeClusters`.
   - `JudgeSubmission`: `id`, `roundId` (FK cascade), `teamName`, `title`, `sourceType` (`synthetic | public_demo`), `rawText`, `demoUrl` (nullable), `repoUrl` (nullable), `webProbeJson` (`Json?`), `repoInspectJson` (`Json?`), `embeddingJson` (`Json?` — lưu vector số thực trực tiếp trong PostgreSQL để tính cosine trong Node, không cần đổi image sang `pgvector`), `extractionStatus` (`ok | partial_missing | error`), `missingCriteria` (`String[]`), `similarRefsJson` (`Json`), `triageReasons` (`String[]`), `triagePriority` (`Int @default(0)`), `chunks` (`EvidenceChunk[]`), `review` (`JudgeReview?`), `createdAt`.
   - `EvidenceChunk`: `id`, `submissionId` (FK cascade), `pageNumber` (`Int`), `chunkIndex` (`Int`), `chunkKey` (`String`, VD `"p1_1"`), `content` (`String`), `embeddingJson` (`Json?`).
   - `JudgeReview`: `id`, `submissionId` (`@unique`, FK cascade), `aiScoresJson` (`Json`), `humanScoresJson` (`Json?`), `totalScore` (`Float`), `aiFeedback` (`String`), `humanFeedback` (`String?`), `decision` (`String @default("pending")` — `pending | selected_top_n | not_selected`), `optInShowcase` (`Boolean @default(false)`), `updatedAt`.
   - `StressTestRun`: `id`, `roundId` (FK cascade), `teamDraftText`, `demoUrl` (nullable), `repoUrl` (nullable), `poolCountSnapshot` (`Int`), `verdictJson` (`Json`), `historyJson` (`Json`), `createdAt`.
   - `ThemeClusterStat`: `id`, `roundId` (FK cascade), `criterionName`, `issueSummary`, `affectedCount` (`Int`), `totalChecked` (`Int`), `updatedAt`.
3. Cập nhật `prisma/seed.cjs`:
   - Idempotent (`upsert` hoặc kiểm tra trước khi tạo).
   - Seed ít nhất 1 `JudgeRound` mặc định (`HACK@HUSTLY 2026`, `topN: 8`, 3 presets Hackathon / Case Marketing / Phim ngắn) và **4+ bài nộp giả lập** khớp nội dung trong `prototypes/ai-ui-preview.html` (`Team Nova — Hustly Mentor Clinic`, `Team Pixel — Hustly Auto-FAQ Bot`, `Team Atlas — Hustly Rubric Radar`, `Team Delta — Hustly Helper Chat`) kèm `EvidenceChunk`, `JudgeReview`, `ThemeClusterStat` và seed vector/TF-IDF để chạy thử được ngay cả khi chưa nhập API key.

======================================================================
PHẦN 3 — AI MULTI-MODEL ROUTER, EMBEDDINGS & PLAYWRIGHT SSRF-SAFE CORE
======================================================================
1. Nâng cấp `src/lib/ai/nvidiaClient.ts` thành **Multi-Model Router**:
   - Đọc `NVIDIA_API_KEY`, `NVIDIA_MODEL` (mặc định `meta/llama-3.3-70b-instruct`), `NVIDIA_VISION_MODEL` (mặc định `meta/llama-3.2-11b-vision-instruct`), `NVIDIA_EMBED_MODEL` (mặc định `baai/bge-m3`), và fallback `GEMINI_API_KEY` (`GEMINI_MODEL=gemini-2.5-flash`).
   - Hỗ trợ `maxTokens` cấu hình linh hoạt (mặc định `1500`, không bó cứng `128`), `temperature: 0`, `response_format: { type: "json_object" }` và validate bằng **Zod v4**.
   - Hàm `generateJsonWithFallback<T>(prompt, schema, opts)`: thử NVIDIA NIM trước -> nếu lỗi/timeout/thiếu key và có `GEMINI_API_KEY` thì tự fallback sang Gemini REST/SDK -> nếu vẫn thiếu key/lỗi thì trả `{ mode: "manual", provider: "fallback", reason, data: null }`.
   - Hàm `analyzeScreenshotVision(imageBase64, prompt, schema)`: gọi `NVIDIA_VISION_MODEL` (hoặc fallback Gemini Multimodal) để đánh giá screenshot chụp từ Playwright (phát hiện ảnh tĩnh/lỗi hiển thị vs app tương tác thật).
   - Hàm `createEmbedding(text)`: gọi `NVIDIA_EMBED_MODEL` (`baai/bge-m3`), fallback về vector **TF-IDF chuẩn hóa** trong Node nếu offline; kèm hàm `cosineSimilarity(vecA, vecB)`.
   - Hàm `streamReasoningSSE(...)`: stream tiến độ agent & góp ý theo từng chunk qua `ReadableStream` (`text/event-stream`).

2. Xây dựng các module trong `src/features/judge-engine/`:
   - `evidenceEngine.ts`:
     * Nhận file PDF (`pdf-parse`), DOCX (`mammoth`) hoặc text thô.
     * Bóc tách giữ nguyên `pageNumber` và sinh `chunkKey` (`p1_1`, `p1_2`...), tạo embedding để tìm trích dẫn bằng chứng + tính **Crowd Similarity** (chỉ so trên bài opt-in/public; **k >= 5** mới mở tỷ lệ % toàn giải, `< 5` khóa % chỉ báo Cliché Radar).
   - `webProbe.ts`:
     * **Playwright Pool** quản lý semaphore tối đa **2 tab Chromium đồng thời**, timeout cứng **12.000ms / URL**.
     * **SSRF Guard bắt buộc** (kiểm tra trước khi điều hướng VÀ chặn các redirect tới IP nội bộ): cấm tuyệt đối `localhost`, `127.0.0.1`, `0.0.0.0`, `::1`, `169.254.0.0/16` (cloud metadata), `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`, và protocol ngoài `http:`/`https:`.
     * Thu thập: `httpStatus`, `interactiveCount` (đếm button/input/a/form/select thật), `isStaticShell`, `consoleErrors`, chụp screenshot PNG base64/file tạm, gửi qua Vision model (nếu bật) -> trả về `webProbeJson`.
     * Nếu URL bị chặn SSRF hoặc Playwright không mở được trong môi trường test nhẹ, trả status rõ ràng (`blocked_ssrf` / `unreachable`) mà không làm sập API.
   - `githubInspector.ts`:
     * Chỉ đọc repo **GitHub public** qua REST API công khai (`README`, danh sách cây file cấp 1) với timeout 6s; không đọc private repo.
   - `judgeOrchestrator.ts`:
     * Compiled Rubric & 15s Quick-Pick generator (`rubricCompiler`)
     * Chấm đa tiêu chí kèm trích dẫn `chunkKey` (`aiJudgeEvaluate`)
     * Pre-flight stress test cho thí sinh (`stressTestDraft` — phát hiện rủi ro dữ liệu như đòi đọc Google Drive cá nhân, lối mòn chatbot PDF, link ảnh tĩnh/404, và đề xuất 1-click Quick Fix).

======================================================================
PHẦN 4 — API ROUTES & MCP JSON-RPC SERVER (`src/app/api/**`)
======================================================================
1. REST API cho Judge Engine:
   - `GET/POST /api/judge/rounds`: lấy danh sách/chi tiết round, đổi preset (`Hackathon | Case | Custom`), lưu thay đổi tiêu chí (check tổng 100%) & Quick-Picks 15s.
   - `GET/POST /api/judge/submissions`: lấy hàng đợi triage (lọc theo `flag`, search), nạp bài mới (PDF/DOCX/text + `demoUrl` + `repoUrl`) -> tự chạy `evidenceEngine` + `webProbe` + `aiJudgeEvaluate`.
   - `POST /api/judge/probe`: chạy lại kiểm tra Web Probe cho 1 bài nộp hoặc URL thử nghiệm.
   - `PATCH /api/judge/evaluate`: BTC chỉnh điểm `1–5`, viết nhận xét, bật `optInShowcase`, chốt `selected_top_n` / `not_selected` (AI không bao giờ tự chốt thay người).
   - `POST /api/judge/stress-test`: chạy kiểm tra bài nháp thí sinh — hỗ trợ **`Accept: text/event-stream` (SSE Streaming)** trả về từng bước tiến độ + kết quả cuối (`verdict`, `probe`, `similarity` tuân thủ ngưỡng `k >= 5`, `dataPolicy`, `quickFixes`).
   - `GET /api/judge/heatmap`: trả dữ liệu điểm mù toàn giải ẩn danh (`ThemeClusterStat`) và tạo nháp thông báo `/pool`.
2. **MCP Server chuẩn JSON-RPC 2.0 tại `POST /api/mcp`**:
   - Hỗ trợ đầy đủ các method: `initialize`, `tools/list`, `tools/call`.
   - Đăng ký 3 tools thật:
     1. `extract_rubric_evidence`: bóc tách & đối chiếu đoạn trích PDF theo tiêu chí barem.
     2. `probe_web_prototype`: chạy Playwright Web Probe SSRF-safe kiểm tra URL.
     3. `stress_test_draft`: rà soát bài nháp thí sinh (quyền dữ liệu, độ trùng, link demo).

======================================================================
PHẦN 5 — FRONTEND TUÂN THỦ CHẶT CHẼ `prototypes/ai-ui-preview.html`
======================================================================
Xây dựng toàn bộ UI React/Next.js trong `src/features/judge-engine/components/` và nối vào:
- Trang BTC: `/organizer/judge-desk` (và link điều hướng rõ ràng từ `/organizer` + `/feature-demo`).
- Tab Thí sinh: tích hợp vào `/competition/[id]/pool` (tab `Rounds & submit` / `Pre-Flight`) và truy cập nhanh từ `/feature-demo`.

YÊU CẦU TUÂN THỦ GIAO DIỆN CỦA `prototypes/ai-ui-preview.html`:
1. **Giữ đúng bố cục, hệ màu, font chữ và từng khối tương tác của `prototypes/ai-ui-preview.html`:**
   - Palette Dark Mode chuẩn file mẫu: `--bg: #0a0b0d`, `--surface: #131417`, `--elevated: #1c1e22`, `--hover: #23262d`, `--line: #272930`, `--text: #f7f7f8`, `--muted: #989ca6`, `--accent: #89aaff`, `--green: #34d399`, `--amber: #fbbf24`, `--red: #f87171`. Font `Inter` (`14px/1.55`, `tabular-nums`, heading `-0.02em`).
   - **BTC View (`/organizer/judge-desk`):**
     * Top bar: Tiêu đề cuộc thi + pill số đội, dropdown preset (`Hackathon`, `Case Marketing`, `Custom: Phim ngắn`), nút `Barem & Lưu ý`, nút `Điểm mù giải`, nút mở Drawer `Trợ lý`.
     * Grid 3 cột `.desk-grid` (`272px` | `minmax(0, 1.25fr)` | `390px`):
       - **Cột trái:** Header `HÀNG ĐỢI` + nút `+ Nạp PDF` (mở form upload PDF/DOCX/text + URL thật), **SVG Triage Donut (`84×84`)** + legend bấm lọc (`Tất cả`, `Thiếu / Lỗi`, `Sát Top 8`, `Tương tự`), ô tìm đội, danh sách thẻ `.q-item`.
       - **Cột giữa:** Tiêu đề đội + badge trạng thái, thanh **`.probe-strip`** (chấm màu, URL, tag `200 · N nút thật` / `Trang ảnh tĩnh` / `HTTP 404`, mô tả + nút `Kiểm tra lại` gọi `POST /api/judge/probe` kèm thumbnail screenshot Playwright nếu có), và khung **`#pdfPages`** hiển thị từng `Trang X` với hiệu ứng `.passage.active` tự cuộn & highlight khi click tiêu chí.
       - **Cột phải:** **SVG Radar 5 trục (`210×176`)** có đường threshold nét đứt `3/5` + đỉnh bấm được, **SVG Score Ring (`86×86`)** hiển thị điểm quy đổi `/ 100`, danh sách 5 tiêu chí `.crit-item` có slider `1–5` cập nhật radar & điểm tức thì, ô nhận xét `#fbInput`, checkbox `Chia sẻ tóm tắt lên Project library (Opt-in)`, 2 nút `Duyệt Top N` & `Chưa đạt` gọi `PATCH /api/judge/evaluate`.
     * **Modal `Barem & Lưu ý nhanh (15s)`:** Chỉnh tên/trọng số tiêu chí (tổng 100%), danh sách `LƯU Ý HAY GẶP` có `Bỏ qua`, `Sửa` (nâng cấp thành inline edit sạch thay `window.prompt`), `+ Thêm`.
     * **Modal `Điểm mù toàn giải (ẩn danh)`:** Số liệu thực từ `/api/judge/heatmap` + nút `Tạo nháp thông báo /pool` tạo `Announcement` thật trong DB.
   - **Student View (trong `/competition/[id]/pool` & chế độ `Thí sinh`):**
     * Tab bar `.pool-tabs` (`Teams`, `Rounds & submit`, `Announcements`, `Discussion`, `Project library`) + nút `Đổi sang đề Case` và toggle `12 đội đã thử` / `< 5 đội` (để demo ngưỡng riêng tư `k >= 5`).
     * Grid 2 cột `.stu-layout` (`360px` | `1fr`):
       - **Cột trái (`Hồ sơ nộp thử`):** Pill lưu ý công khai từ BTC, textarea `Tóm tắt giải pháp`, input `Link demo`, input `GitHub (nếu có)`, nút `Kiểm tra trước khi nộp` (gọi `POST /api/judge/stress-test` SSE), và khối **`TÓM TẮT KIỂM TRA`** (`Link demo` pill, `Độ trùng ý tưởng` thanh tiến độ, `Quyền dữ liệu` pill).
       - **Cột phải (`.copilot-panel` kiểu FinCopilot):** Stream từng dòng đánh giá theo barem qua SSE (`msg-bubble-ai`), **`Action Box`** với nút `Áp dụng vào hồ sơ` / `Dùng URL mẫu chạy thật`, `quick-chip` gợi ý ở đáy và form nhập hỏi đáp tiếp theo.
   - **Slide-over Drawer `Trợ lý` (`AgentMcpDrawer`):**
     * Hỗ trợ nút `Mở rộng` (`wide`) / `Đóng`, slash chips (`/probe`, `/feedback`, `/mcp`), chạy thật tool trace từng bước qua `POST /api/mcp` -> nút `Áp dụng vào ô nhận xét` + `Nhảy tới dẫn chứng` + khối `POST /api/mcp` JSON inspector.
   - **Đồng bộ Opt-in Showcase:** Khi BTC duyệt và bật `Opt-in` ở Judge Desk, bài đó xuất hiện trong tab `Project library` của `/competition/[id]/pool`.

======================================================================
PHẦN 6 — KIỂM THỬ & BÀN GIAO (BẮT BUỘC CHẠY THẬT)
======================================================================
Sau khi code xong, hãy thực hiện đầy đủ và ghi kết quả thật vào `docs/VERIFICATION.md`:
1. `npx prisma generate` và `npx prisma migrate dev` (hoặc `db push` nếu DB local đang chạy) + `npm run seed`.
2. `npm run typecheck` -> PASS (0 lỗi TypeScript).
3. `npm run lint` -> PASS.
4. `npm run build` -> PASS.
5. Kiểm thử `POST /api/mcp` (`tools/list`, `tools/call` cho 3 tools), kiểm thử SSRF Guard chặn `http://127.0.0.1:3000` / `http://169.254.169.254`, kiểm thử `SSE /api/judge/stress-test` với `k < 5` và `k >= 5`, kiểm thử fallback `mode: "manual"` khi thiếu API key.
6. Cập nhật `docs/TASKS.md` đánh dấu các task đã hoàn thành. Báo cáo trung thực lệnh nào đã chạy PASS, lệnh nào chưa chạy được do môi trường (VD nếu chưa có Postgres/API key thật lúc build) — tuyệt đối không bịa kết quả test.
```
