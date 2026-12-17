# TASKS — Module Breakdown & 48h Execution Plan (Hustly Judge Engine)

> **Bước 5–7 | Setup, Development, QA.** Phân công 2 thành viên chạy song song trên `hustly-shell/` (không dẫm chân lên file của nhau).

| Thông tin | Giá trị |
|---|---|
| Project | **Hustly Judge Engine** |
| Status | Đã kiểm thử local ngày 17/12/2026. Xem [VERIFICATION.md](VERIFICATION.md) |
| Team | **A (Bạn):** Fullstack, Evidence Engine, Playwright/MCP, DB & UI Wiring · **B (Đồng đội):** AI Prompts, Sample Data, Phỏng vấn 24h, Memo & Video |
| Deadline nộp bài | **23:59 ngày 19/12/2026** |

---

## 1. Milestones (48 Giờ)

| Mốc | Thời gian | Mục tiêu đạt được |
|---|---|---|
| **M1 — Prototype HTML & Tài liệu duyệt** | Trưa–Chiều 17/12 | Bạn mở duyệt `prototypes/ai-ui-preview.html` + Gate 1–4; chạy PoC NVIDIA NIM (`RESULTS.md`). |
| **M2 — Core Engine + BTC Judge Desk (70%)** | Tối 17/12 – Trưa 18/12 | Prisma migration + `Evidence Engine` + `Playwright Web Probe` + `/api/mcp` + 3 màn `Judge Desk` chạy thật. |
| **M3 — Student Pre-Flight (30%) + Phỏng vấn 24h** | Chiều–Tối 18/12 | Gắn tab `Pre-Flight` vào `/pool`, chạy `Cliché/Crowd Alert`, gửi link cho 2–3 SV/BTC bấm thử lấy trích dẫn thật. |
| **M4 — Freeze, Deploy & Đóng gói Nộp bài** | Ngày 19/12 (xong trước 21:00) | Deploy Vercel + Supabase (hoặc VPS Docker backup), chạy `npm run e2e`, quay `Video.mp4 <= 3 phút`, xuất `FounderMemo.pdf` 1 trang A4. |

---

## 2. Backlog (Phân công Song song)

| Task ID | Feature / FR | Module | Owner | Branch | Est. | Status |
|---|---|---|---|---|---|---|
| **TASK-01** | F-01..F-04 | R&D PoC NVIDIA NIM (Chat + Vision + Embedding/Fallback) -> `research/RESULTS.md` | **A** | `dev` | 45m | PARTIAL · fallback và mock, chưa có key live |
| **TASK-02** | Schema | Cập nhật `prisma/schema.prisma` (6 bảng Judge Engine) + `prisma db push` + seed chuẩn | **A** | `feature/task-02-db` | 60m | DONE |
| **TASK-03** | FR-03, FR-04 | Xây `evidenceEngine.ts` (`pdf-parse`, `mammoth`, `Trang X, Đoạn Y`, similarity nội bộ) + `webProbe.ts` (Playwright + Vision) + `githubInspector.ts` | **A** | `feature/task-03-core-tools` | 120m | DONE |
| **TASK-04** | FR-02, FR-05, FR-06 | Mở rộng `nvidiaClient.ts` + viết prompts (`rubricCompiler`, `aiJudgeEvaluate`, `stressTestJudges`, `defenseVerifier`) kèm Zod schema | **B** *(cùng A review)* | `feature/task-04-ai-prompts` | 120m | DONE |
| **TASK-05** | FR-01..FR-05 | API Routes `/api/judge/**` + `POST /api/mcp` JSON-RPC (3 tools) | **A** | `feature/task-05-api-mcp` | 120m | DONE |
| **TASK-06** | Sample Data | Chuẩn bị bộ **10 bài PDF/Memo + Live URL giả lập** đa ngành (Case *The MARVEL* + Hackathon *HACK@HUSTLY*: tốt, sát ngưỡng, thiếu doanh thu, link 404/ảnh tĩnh, 2 bài tương tự) | **B** | `feature/task-06-sample-data` | 90m | PARTIAL · 12 bài mẫu public_demo, chưa có bộ PDF đa ngành |
| **TASK-07** | FR-01, FR-05 | UI **BTC Judge Desk** (Setup/15s Quick-Pick, `Triage Queue` 4 cờ, `Evidence Review` highlight trang + ảnh Web Probe + `Opt-in`) | **A** | `feature/task-07-judge-desk-ui` | 150m | DONE |
| **TASK-08** | FR-06 | UI **Student Pre-Flight** + **MoMo-inspired `AgentMcpDrawer`** (MCP tool trace + 2-turn defense + `Cliché/Crowd Alert`) gắn vào `src/features/registry.ts` | **A** | `feature/task-08-preflight-drawer` | 120m | DONE |
| **TASK-09** | Insight 20% | Phỏng vấn nhanh **3–5 SV + 2 BTC CLB + 1 Sponsor**, tổng hợp số liệu & trích dẫn thật vào `FounderMemo.pdf` | **B** | `docs` | 90m | TODO |
| **TASK-10** | QA & Release | Chạy `npm run typecheck`, `npm run lint`, `npm run build`, `npm run e2e` (Playwright), deploy Vercel + test VPS Docker, quay `Video.mp4 <= 3 phút` | **A + B** | `main` | 120m | PARTIAL · kiểm thử local, chưa phát hành |

---

## 3. QA / Test Matrix Bắt Buộc Trước Release

| Test ID | AC / FR | Kịch bản kiểm thử | Kết quả kỳ vọng | Status |
|---|---|---|---|---|
| **TEST-01** | AC-01 / FR-01 | Tạo Custom Category + 3 tiêu chí tổng 100% | Sinh đủ 3 vai giám khảo + 6 Quick-Pick theo barem (manual) | PASS |
| **TEST-02** | AC-02 / FR-02 | BGK mở link 15s sửa 1 thẻ / bấm `Skip` | Lưu thành công, hiển thị công khai ở màn Thí sinh | PASS |
| **TEST-03** | AC-03 / FR-03 | Upload PDF mẫu 3 trang | Chunk giữ đúng `pageNumber` & trích dẫn nguyên văn | PASS |
| **TEST-04** | AC-04 / FR-04 | Nhập `demoUrl` là trang tĩnh / `404` | `probe_web_prototype` gắn cờ 🔴 + chụp PNG thật | PASS |
| **TEST-05** | AC-05 / FR-05 | BTC lọc `Triage Queue`, sửa điểm & bật `Opt-in` | AI không tự loại bài; bài bật `Opt-in` xuất hiện ở `Project library` | PASS |
| **TEST-06** | AC-06 / FR-06 | Test `Pre-Flight` khi `teamCount = 2` vs `teamCount = 6` | `<5` hiện `Cliché Radar` (khóa % giải); `>=5` mới mở `Crowded Idea Alert` | PASS |
| **TEST-07** | NFR-02 | Xóa tạm `NVIDIA_API_KEY` | Trả `mode: "manual"` có nhãn rõ, app không crash | PASS |
| **TEST-08** | FR-04 | Gọi `POST /api/mcp` (`tools/list` & `tools/call`) | Trả JSON-RPC 2.0 hợp lệ với kết quả tool thật | PASS |

---

## 4. Release Checklist (Ngày 19/12)
- [x] `npm run typecheck`, `npm run lint`, `npm run build` PASS.
- [ ] Test live đủ 1 luồng BTC `Judge Desk` + 1 luồng SV `Pre-Flight` + 1 lệnh `/api/mcp` với `NVIDIA_API_KEY` thật.
- [ ] Deploy public lên Vercel (hoặc VPS Docker), kiểm tra link chạy ổn định từ máy khác.
- [ ] Repo GitHub public sạch: có `README.md`, `.env.example`, **0 secret**, **0 PII**, **0 file từ `.tools/rea`**.
- [ ] Thư mục Google Drive `TÊNĐỘI_HACK@HUSTLY_2026` có đúng 2 file: `FounderMemo.pdf` (1 trang A4, dòng đầu ghi link Prototype & GitHub) + `Video.mp4` ($\le 3$ phút).
