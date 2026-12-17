# PRD — Hustly Judge Engine

> **Bước 1 | Problem + Product.** Trả lời: làm sản phẩm gì, cho ai, vì sao và demo bằng cách nào?

| Thông tin | Giá trị |
|---|---|
| Tên dự án | **Hustly Judge Engine** (Fuse 70/30: `BTC Judge Desk` + `Student Pre-Flight Stress-Test` + `Web Probe/MCP`) |
| Hướng chọn | **EXPAND** — Mở rộng HustlySpace từ nền tảng đăng tin/mở đơn thành hệ thống **Kiểm thử & Chấm thi có dẫn chứng bằng AI** cho mọi loại cuộc thi |
| Status | IN_REVIEW (Chờ Team duyệt UI preview & Gate 1) |
| Version | 1.0 |
| Input | `inputs/BRIEF.md`, `../research/PRODUCT_AUDIT.md`, `../research/FINAL_SUMMARY_JUDGE_ENGINE.md` |
| Owner / Reviewer | Team A (Fullstack/AI) & Team B |
| Người duyệt / ngày | [TBD: Duyệt trước khi viết code feature] |

---

## 1. Problem Analysis

- **Context:** HustlySpace đã có **AI đọc PDF đầu vào** ở `/create-competition` (*"Drop a file here to auto-fill"*), nhưng lại **bỏ trống 0/6 quy trình chấm thi & phản hồi ở đầu ra**; đồng thời `Rounds & submit` ở `/pool` chỉ có đồng hồ đếm ngược, còn `Project library` vẫn `"In development"`.
- **Problem statement (1 câu):** BTC tốn hàng chục giờ đọc/chấm gấp hàng trăm bài nộp PDF/Drive thiếu nhất quán và không kịp viết feedback, trong khi 80–90% thí sinh làm bài trong "hộp kín" bị đụng hàng hoặc dính lỗi kỹ thuật/lệch đề mà không biết trước giờ nộp.
- **Target users:**
  - **Primary (70%):** Ban Tổ Chức (BTC) & Ban Giám Khảo (BGK) các cuộc thi đa ngành (`72` giải CLB + `140` giải Doanh nghiệp/NGO).
  - **Secondary (30%):** Thí sinh / Đội thi (bao gồm cả đội thi các giải `External link` muốn kiểm tra bài trước khi nộp).
  - **Buyer (B2B Revenue):** CLB sử dụng gói tài trợ có Branded AI Judge / Doanh nghiệp tổ chức giải.
- **Pain points (ưu tiên 1–3):**
  1. **BTC/BGK:** Phải đọc thủ công nhiều định dạng (PDF/Memo/Link Demo) trong thời gian gấp (VD: HACK@HUSTLY có `73` đội và chỉ `15 giờ` xuyên đêm lọc Top 8 + hứa gửi `Judge Feedback`), chưa có bảng Rubric động, không có hàng đợi ưu tiên (`Triage Queue`) hay công cụ mở kiểm tra link demo chết/ảnh tĩnh.
  2. **Thí sinh:** Không biết bài mình yếu ở tiêu chí nào hay có đang đụng hàng với đa số đội khác không; hỏi ChatGPT cá nhân không có bối cảnh giải, không check được đụng hàng tập thể và không kiểm được prototype live.
  3. **HustlySpace Ecosystem:** Kho `Project library` trống (`Coming soon`) vì chưa có luồng `Opt-in` sạch ngay sau khi chốt Top N và duyệt Feedback.
- **Root cause (Fact vs. Hypothesis):**
  - *Fact:* `/create-competition` mục `Rounds & Timeline` chỉ có 4 trường cơ bản, thiếu cấu hình Rubric/Deliverable; `/pool` có tab `Coming soon`; ngay cả HACK@HUSTLY vẫn phải nộp Drive và điều phối trên Discord.
  - *Hypothesis (cần xác nhận bằng phỏng vấn 24h):* Khâu đọc lọc vòng 1 và viết feedback là nguyên nhân lớn nhất khiến BTC ngại dùng form quản lý phức tạp và khiến thí sinh bị loại rời bỏ nền tảng.

---

## 2. Judging Criteria & Constraints

| Tiêu chí | Trọng số | Bằng chứng sẽ trình bày |
|---|---|---|
| **Tính thực tế** | **25%** | Cắm trực tiếp vào 3 Extension Slots của `hustly-shell/`, tận dụng 100% thư viện đã có (`pdf-parse`, `mammoth`, `playwright`, `prisma`, `openai`, `zod`), không crawl Google Drive riêng tư. |
| **Insight** | **20%** | Nghịch lý AI đầu vào có nhưng đầu ra 0/6 + `73 teams / 15h` + kết quả phỏng vấn nhanh 3–5 SV và 2 BTC trong 24h. |
| **Tầm nhìn** | **20%** | Vòng lặp 3 phía (*Pre-Flight kéo SV → Judge Desk giữ BTC → Opt-in nuôi Project Library → Branded/Enterprise thu tiền*) + MCP Server cho IDE. |
| **Sáng tạo** | **15%** | 1 lõi chung giải quyết cả Trước & Sau nộp bài + **Playwright Web Probe + Multimodal Vision** tự bấm thử prototype thật + **k-Anonymous Crowded Idea Alert**. |
| **Hiểu sản phẩm** | **10%** | Dùng thật cả vai SV & BTC trên `hustlyspace.com` kèm ảnh chụp minh chứng. |
| **Prototype & AI** | **10%** | Chạy AI live qua NVIDIA NIM + Playwright Web Probe + MCP trên 10 bài giả lập đa ngành; rút AI đi thì mất trích dẫn `Trang X, Đoạn Y`, soi screenshot prototype và chất vấn 2 lượt. |

---

## 3. Solution Options & Selected Architecture

| Phương án | Giá trị | Effort / Khả thi | Risk |
|---|---|---|---|
| **Option A:** Chỉ `Hustly Replay` (Thử đội 2 người) | Nhẹ, tập trung team matching | Thấp (2.5 ngày) | Bị hỏi "A nhắn trực tiếp cho B qua Messenger cũng được". |
| **Option B:** `Vault + Hidden Gems + Talent Radar` 4-trong-1 | Tham vọng lớn cho B2B | Quá nặng (47/100 Red-Team) | Thiếu dữ liệu bảng điểm; điểm đội $\neq$ năng lực cá nhân. |
| **Option C (CHỌN): `Hustly Judge Engine` (Fuse 70/30)** | **Giải quyết trọn vẹn cả Trước (SV) & Sau (BTC) bằng 1 lõi chung** | **Vừa khít 48h trên `hustly-shell/`** | Cần giữ chặt scope 70/30, tránh phình UI. |

- **USP:** Nền tảng duy nhất vừa giúp BTC **mở kiểm tra thật cả PDF lẫn Live Web Prototype** để sàng lọc công bằng theo Rubric, vừa dùng đúng lõi đó làm **Phòng phản biện có cảnh báo đụng hàng ẩn danh (`k >= 5`)** cho thí sinh trước giờ nộp.

---

## 4. MVP Scope (MoSCoW)

| Feature ID | Feature / User outcome | Priority | Vai trò & Rubric |
|---|---|---|---|
| **F-01** | **Dynamic Rubric & 15s Quick-Pick (BTC/BGK):** Chọn 3 template sẵn hoặc tự tạo loại giải/barem mới + gửi link 15s cho BGK/Sponsor bấm tick/sửa/skip lỗi thường gặp (công khai 100%). | **Must** | Thực tế 25%, Sáng tạo 15% |
| **F-02** | **Core Evidence Engine + Playwright Web Probe & MCP (`/api/mcp`):** Bóc PDF/DOCX theo `Trang X, Đoạn Y`, check GitHub Public README (nếu là Tech), mở Link Demo thật bằng Playwright (HTTP status, đếm nút tương tác bắt lỗi ảnh tĩnh, chụp ảnh đưa Vision AI soi), expose qua `/api/mcp`. | **Must** | Sáng tạo 15%, Prototype & AI 10% |
| **F-03** | **BTC `Judge Desk` (70% trọng tâm):** Upload batch 8–12 bài mẫu → `Triage Queue` (4 cờ: Sát ngưỡng / Thiếu bằng chứng hoặc Lỗi Demo / Lệch điểm / Đoạn tương tự + Blind-Spot summary) → `Evidence Review` (nhảy tới `Trang X, Đoạn Y` + ảnh Web Probe, sửa điểm & Feedback nháp, chốt Top N + `Opt-in Showcase`). | **Must** | Thực tế 25%, Hiểu SP 10%, Insight 20% |
| **F-04** | **Student `Pre-Flight Stress-Test` (30% cộng thêm):** Gắn trong `/pool -> Rounds & submit` (Private Sandbox): chạy chung lõi `F-02` → 3 Giám khảo AI sinh từ barem chất vấn 2 lượt (60s) cập nhật rủi ro 🔴/🟡/🟢 + `Domain Cliché Radar (<5)` / `Crowded Idea Alert (>=5)`. | **Must** | Tầm nhìn 20%, Sáng tạo 15% |

- **Won't Have (Cắt khỏi MVP 48h):** Crawl Google Drive riêng tư; chạy container test code repo nặng; phân tích Video 3 phút; AI tự động loại bài; OAuth MCP & Discord Bot 2 chiều (để Roadmap Tháng 4–6).

---

## 5. User Stories (Cốt lõi)
- **US-01 (F-01):** As a BTC/Sponsor, I want to configure a dynamic rubric (or pick/edit AI-generated Quick-Pick cards in 15s) so that both AI Judge and Pre-Flight align fairly with my contest's exact criteria.
- **US-02 (F-02, F-03):** As a BTC facing 73 submissions overnight, I want AI to extract page-level evidence, probe live prototype URLs with Playwright, and prioritize borderline/broken-link entries in a Triage Queue so that human judges decide faster without losing control.
- **US-03 (F-04):** As a participating team, I want to stress-test my draft privately against the contest's 3 AI Judge Personas and check anonymous crowding (`k >= 5`) before submitting so that I fix blind spots and avoid cliché ideas.

---

## 6. Demo Scenario (5 Phút) & Success Criteria
1. **0:00–1:00:** Nêu bằng chứng audit thật (`73` đội / `15h` xuyên đêm + `0/6` quy trình chấm ở đầu ra) → Mở `Setup` chọn Rubric (hoặc tạo Custom Category) + link 15s Quick-Pick.
2. **1:00–3:00 (BTC Judge Desk — 70%):** Nạp bộ 10 bài mẫu (kéo thả thêm 1 bài mới live) → vào `Triage Queue` mở bài bị cờ 🔴 (`Link Demo ảnh tĩnh / thiếu doanh thu`) → bấm vào tiêu chí nhảy thẳng tới `Trang X, Đoạn Y` + **ảnh chụp thật từ Playwright Web Probe** → BTC sửa điểm, duyệt Feedback, chốt Top N + bật `Opt-in Showcase`.
3. **3:00–4:30 (Student Pre-Flight — 30%):** Mở tab `Rounds & submit` trong `/pool` → dán bản nháp Case/Hackathon → xem 3 BGK AI chất vấn + `Crowded Idea Alert` / `Cliché Radar` → gõ phản biện 60s thấy rủi ro chuyển 🔴 → 🟢.
4. **4:30–5:00 (MCP & Vision):** Chạy nhanh 1 lệnh gọi `/api/mcp` (`probe_web_prototype`) + tóm tắt mô hình 2 nấc (Add-on tài trợ CLB → Enterprise) & kết quả phỏng vấn 24h.

| Success Criterion | Target | Cách đo |
|---|---|---|
| Trích dẫn chính xác (`F-02`) | 100% trích dẫn thuộc về đúng `chunk_id` / `page_number` thật | Unit test + kiểm tra thủ công khi click tiêu chí |
| Web Probe thật (`F-02`) | Phân biệt được URL `200` tương tác thật vs `404` / trang tĩnh | E2E test trên 2 URL mẫu |
| Chạy được đa ngành (`F-01`, `F-04`) | Hoạt động mượt với cả Case/Marketing (PDF/Text) lẫn Hackathon (+ URL/Repo) | Demo & test matrix |

---

## 7. Facts / Assumptions / Open Questions

| ID | Loại | Nội dung | Cách xác minh |
|---|---|---|---|
| **Q-01** | Question | `NVIDIA_API_KEY` hiện có quyền gọi model Vision nào ngoài `meta/llama-3.3-70b-instruct` (VD: `meta/llama-3.2-90b-vision-instruct`)? | Chạy `RESULTS.md` PoC với key thật của team |
| **Q-02** | Assumption | Các CLB/BTC đồng ý dùng Add-on Branded AI Judge trong gói tài trợ 2–5 triệu/mùa | Phỏng vấn nhanh 2 BTC + 1 Sponsor trong 24h |
| **Q-03** | Assumption | Tỷ lệ bài nộp Vòng 1 bị lỗi thiếu tiêu chí/link hỏng đủ lớn để `Triage Queue` tiết kiệm rõ rệt thời gian chấm | Hỏi 2 BTC từng chấm 50+ bài trong 24h |
