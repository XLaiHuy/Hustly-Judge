# Hustly Judge Engine — HACK@HUSTLY 2026

> **If you were hustlyspace's founder tomorrow, what would you build next?**  
> Một lõi thẩm định & soi bài đa ngành (**Enhance + Expand**) giúp **Ban Tổ Chức (BTC)** rà soát, chấm điểm và trả feedback có dẫn chứng cho 100% đội thi — đồng thời giúp **Thí sinh** tự kiểm tra bài nháp theo đúng thang điểm trước giờ nộp, không phụ thuộc quyền Google Drive cá nhân hay giả định cuộc thi phải có source code.

---

## 1. Bài toán & Giải pháp (1 Lõi Chung — 2 Mặt Trải Nghiệm)

Qua khảo sát trực tiếp `hustlyspace.com`, **68.4%** cuộc thi trên nền tảng là phi-lập-trình (Case Competition, Pitch/Startup, Research, Debate, Marketing) và khâu nộp bài/chấm điểm thường phân mảnh ra ngoài (PDF, Slide, link demo rời rạc). **Hustly Judge Engine** tích hợp trực tiếp vào các luồng tự nhiên của HustlySpace:

| Vai trò | Điểm vào trên web | Chức năng chính |
|---|---|---|
| **Ban Tổ Chức (BTC)** | `/organizer/judge-desk` (từ Avatar menu & `/organizer`, hoặc nút **Chấm bài (Judge Desk)** tại `/organizer/competitions/[id]`) | • Hàng đợi phân loại (**Triage Queue**): thiếu dẫn chứng, link demo chết/ảnh tĩnh, sát ngưỡng Top N, ý tưởng tương tự.<br>• **Playwright Web Probe** (chặn SSRF): mở URL thật, đếm phần tử tương tác, chụp screenshot & đánh giá Vision.<br>• **Đọc bài PDF/DOCX theo trang & đoạn** (`Trang X, Đoạn Y`) kèm trích dẫn click nhảy thẳng tới bằng chứng.<br>• Chấm điểm rời rạc `1–5`, viết nhận xét, bật **Opt-in Project library**, cấu hình **Thang điểm & Lưu ý công khai (15s Quick-Pick)** và xem **Lỗi hay gặp cả giải** ẩn danh. |
| **Thí sinh** | Tab **Rounds & submit** tại `/competition/[id]/pool` (hoặc nút **Soi bài trước khi nộp →** trên `/c/[id]`) | • Nhập/nạp bản nháp bài giải, link demo & GitHub.<br>• **SSE Streaming** rà soát trước giờ nộp theo đúng thang điểm & lưu ý của BTC.<br>• Cảnh báo rủi ro dữ liệu riêng tư (VD: đòi đọc Google Drive cá nhân), link ảnh tĩnh/404, và độ trùng lặp ý tưởng (chỉ mở tỷ lệ % khi `k >= 5` đội để bảo vệ quyền riêng tư).<br>• Gợi ý chỉnh nhanh 1 chạm ngay trên bài nháp & tab **Thư viện bài làm** cho các bài BTC/đội đồng ý opt-in. |
| **Agent / MCP Inspector** | Drawer **Nhật ký quét & MCP** trên Judge Desk & `POST /api/mcp` | • Chuẩn **JSON-RPC 2.0** (`initialize`, `tools/list`, `tools/call`) cho 3 server tools: `extract_rubric_evidence`, `probe_web_prototype`, `stress_test_draft`. |

---

## 2. Kiến trúc & Tech Stack

```mermaid
flowchart LR
    U_BTC["BTC Judge Desk\n(/organizer/judge-desk)"] --> API["Next.js Route Handlers\n/api/judge/* & /api/mcp"]
    U_STU["Student Pre-Flight\n(/competition/[id]/pool)"] --> API
    API --> EVID["Evidence Engine\npdf-parse · mammoth · Cosine / TF-IDF"]
    API --> PROBE["Playwright Web Probe\nMax 2 tabs · 12s timeout · SSRF Guard"]
    API --> AI["Multi-Model AI Router\nNVIDIA NIM -> Gemini Fallback -> Manual"]
    EVID --> DB[("PostgreSQL 17\nPrisma 6.19")]
    API --> DB
```

| Tầng | Công nghệ sử dụng |
|---|---|
| **Frontend & UI** | Next.js `16.5.2` (App Router), React `19.2`, TypeScript `5`, Tailwind CSS `3.4`, font `Inter Variable` + `JetBrains Mono` |
| **Backend & Auth** | Next.js Route Handlers, `jose` (JWT HTTP-only session), `bcryptjs`, `zod` v4 |
| **Database** | Prisma `6.19` + PostgreSQL `17` (giữ nguyên các bảng nền tảng HustlySpace + 6 model cô lập cho Judge Engine) |
| **AI Multi-Model Router** | `openai` SDK v6 trỏ tới **NVIDIA NIM** (`meta/llama-3.3-70b-instruct`, `meta/llama-3.2-11b-vision-instruct`, `baai/bge-m3`), tự động fallback **Gemini** (`gemini-2.5-flash`) và chế độ **`mode: "manual"`** (TF-IDF + rule-based) khi thiếu key/mất mạng |
| **Document & Web Probe** | `pdf-parse`, `mammoth`, **Playwright Chromium** (tối đa 2 tab đồng thời, timeout 12s/URL, chặn SSRF dải IP nội bộ & loopback/metadata), GitHub Public REST API |
| **MCP Server** | JSON-RPC 2.0 tại `POST /api/mcp` (0 dependency ngoài) |
| **Hạ tầng triển khai** | VPS **Docker Compose** (`postgres:17-bookworm` + Next.js standalone kèm Chromium Headless Shell) |

Xem thiết kế chi tiết tại [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PRD.md](docs/PRD.md), [docs/SPEC.md](docs/SPEC.md) và [prototypes/ai-ui-preview.html](prototypes/ai-ui-preview.html).

---

## 3. Chạy thử nhanh (Local & Docker VPS)

### Cách A — Chạy Local (Node 24 + PostgreSQL)

1. Sao chép file biến môi trường mẫu và điền thông tin kết nối cục bộ (**không commit `.env`**):
   ```sh
   cp .env.example .env
   ```
   Tạo `JWT_SECRET` ngẫu nhiên:
   ```sh
   node -p "require('crypto').randomBytes(48).toString('hex')"
   ```
   *(Khuyến nghị bật `DEMO_LOGIN=true` ở môi trường local để hiện nút đăng nhập nhanh Student / Organizer tại `/auth/login`; các biến `NVIDIA_API_KEY` / `GEMINI_API_KEY` là tùy chọn — nếu bỏ trống, hệ thống tự chạy ở `mode: "manual"` không bị crash.)*

2. Cài đặt, migrate, seed dữ liệu giả lập và chạy dev server:
   ```sh
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   npm run seed
   npm run dev -- --hostname 127.0.0.1 --port 3217
   ```
   Mở `http://127.0.0.1:3217`:
   - Tài khoản **Organizer demo**: mở menu Avatar → **Bàn chấm thi (Judge Desk)** (`/organizer/judge-desk`).
   - Tài khoản **Student demo**: mở `/c/demo-1` → **Soi bài trước khi nộp →** (`/competition/demo-1/pool?tab=rounds`).

### Cách B — Chạy bằng Docker Compose (VPS Production / Chromium Headless)

Đặt `POSTGRES_PASSWORD`, `JWT_SECRET` (và các khóa AI tùy chọn) trong môi trường hoặc `.env`, sau đó khởi chạy:
```sh
docker compose up -d --build
```
Service `setup` sẽ tự chạy `prisma migrate deploy` và `npm run seed` khi PostgreSQL 17 sẵn sàng, sau đó `web` chạy bản Next.js standalone kèm Playwright Chromium tại `127.0.0.1:3000`. Kiểm tra health:
```sh
curl http://127.0.0.1:3000/api/health
curl http://127.0.0.1:3000/api/feature/health
```

---

## 4. Kiểm thử & Chất lượng (QA)

Các lệnh kiểm thử trong repo (xem log chạy thực tế và phạm vi từng phép thử tại [docs/VERIFICATION.md](docs/VERIFICATION.md)):

```sh
npm run typecheck          # Kiểm tra TypeScript (tsc --noEmit)
npm run lint               # Kiểm tra ESLint
npm run build              # Prisma generate + Next.js production build
npm run smoke              # Smoke test API nền tảng & fallback
npm run e2e                # E2E Playwright luồng nền tảng
node scripts/judge-check.mjs    # Kiểm thử Judge Desk, PDF/DOCX chunking, Pre-Flight & MCP
node scripts/judge-privacy.mjs  # Kiểm thử ngưỡng bảo vệ k >= 5 & quyền Quick-Pick
node scripts/judge-probe.mjs    # Kiểm thử Playwright Web Probe (200 tĩnh / tương tác / 404)
node scripts/judge-redirect.mjs # Kiểm thử chặn SSRF qua redirect 302
node scripts/judge-ai.mjs       # Kiểm thử Multi-Model Router (NVIDIA -> Gemini -> Manual)
node scripts/judge-ui.mjs       # Đối chiếu giao diện với prototypes/ai-ui-preview.html
```

---

## 5. Quy tắc dữ liệu & Bảo mật

- **100% Dữ liệu giả lập & công khai:** Toàn bộ thí sinh, đội thi, bài nộp PDF/DOCX và URL mẫu trong `prisma/seed.cjs` và `prisma/judge-samples.json` là dữ liệu tổng hợp (synthetic) hoặc tài nguyên công khai — **không sử dụng dữ liệu cá nhân thật của người dùng HustlySpace**.
- **Chống SSRF & giới hạn tài nguyên:** Web Probe cấm truy cập `localhost`, `127.0.0.1`, `::1`, IPv4-mapped IPv6, dải IP nội bộ (`10/8`, `172.16/12`, `192.168/16`, `169.254/16`), giao thức ngoài `http(s)` và kiểm tra lại đích chuyển hướng.
- **Human-in-the-loop:** AI không tự động loại bài hay công bố kết quả; mọi quyết định Top N và chia sẻ Opt-in đều do con người xác nhận.

---

## Giấy phép

Phát hành theo [MIT License](LICENSE).
