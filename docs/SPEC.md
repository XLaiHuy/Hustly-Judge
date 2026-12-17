# SPEC — Software Requirements & Use Cases (Hustly Judge Engine)

> **Bước 3 | Specification.** Gộp SRS, Use Case, User Flow, Business Rules và Acceptance Criteria cho 4 Must-Have `F-01..F-04`.

| Thông tin | Giá trị |
|---|---|
| Project | **Hustly Judge Engine** |
| Status | IN_REVIEW (Chờ Team duyệt trước khi code) |
| Version | 1.0 |
| Input | `inputs/BRIEF.md`, `docs/PRD.md`, `research/RESULTS.md` |

---

## 1. Actors & Feature Mapping

| Actor ID | Actor | Mục tiêu & Quyền hạn |
|---|---|---|
| **ACT-01** | Ban Tổ Chức (BTC / Organizer) | Cấu hình loại giải, barem động (`F-01`), nạp batch bài nộp mẫu (`F-03`), xem `Triage Queue`, xem bằng chứng & duyệt điểm/Feedback, chốt Top N và bật `Opt-in` (`F-03`). |
| **ACT-02** | Ban Giám Khảo / Nhà Tài Trợ | Nhận link thao tác 15s (không cần tạo tài khoản phức tạp) để bấm tick/sửa/skip các thẻ *Official Clarification* công khai (`F-01`); xem Briefing lỗ hổng mùa giải (`F-03`). |
| **ACT-03** | Thí sinh / Đội thi | Mở `Rounds & submit` trong `/pool` (kể cả giải `External link`), nộp bản nháp vào hộp cát riêng tư, đối đáp 2 lượt với 3 BGK AI, xem `Cliché/Crowd Alert` (`F-04`). |
| **ACT-04** | AI Agent / IDE Client (via MCP) | Gọi `/api/mcp` để chạy `probe_web_prototype`, `extract_rubric_evidence`, `stress_test_draft` phục vụ demo kỹ thuật & tự động hóa (`F-02`). |

---

## 2. Functional Requirements (FR)

| FR ID | Feature | Hành vi hệ thống phải thực hiện | Priority | UC / AC |
|---|---|---|---|---|
| **FR-01** | F-01 | Cho phép BTC chọn 3 template Rubric (*Hackathon*, *Case*, *Research*) hoặc tạo mới `+ Custom Category/Rubric` (tên tiêu chí, trọng số tổng = 100%, điều khoản liệt, định dạng đầu vào cho phép). | Must | UC-01 / AC-01 |
| **FR-02** | F-01 | AI sinh tối đa 6 thẻ *Quick-Pick* từ đề/barem hiện tại; BTC/BGK/Sponsor qua link 15s có thể **Tick**, **Sửa chữ**, **Thêm dòng mới**, hoặc bấm **Skip**; mọi thẻ duyệt đều hiển thị **công khai** cho thí sinh. | Must | UC-01 / AC-02 |
| **FR-03** | F-02 | `Evidence Engine` bóc PDF/DOCX/Text theo từng trang thành `evidence_chunks` (`Trang X, Đoạn Y`), map với tiêu chí Rubric, phát hiện tiêu chí thiếu dữ liệu, tìm các đoạn tương tự trong vòng chấm (`similarity >= 0.78`). | Must | UC-02 / AC-03 |
| **FR-04** | F-02 | `Playwright Web Probe + Vision` mở URL prototype thật, trả về `httpStatus`, `consoleErrors`, `interactiveCount` (bắt lỗi trang ảnh tĩnh), chụp screenshot gửi Vision AI; với giải Tech đọc thêm Public GitHub `README` + cây thư mục. Expose các tool qua `/api/mcp`. | Must | UC-02 / AC-04 |
| **FR-05** | F-03 | `Judge Desk` nhận 8–12 bài mẫu → gọi `AI Judge` sinh điểm gợi ý + `confidence` + trích dẫn `chunk_id` + Feedback nháp → sắp xếp `Triage Queue` theo 4 cờ (`Sát ngưỡng`, `Thiếu bằng chứng/Lỗi Demo`, `Lệch điểm`, `Tương tự`) → cho BTC sửa điểm/Feedback, chốt Top N và bật `Opt-in Showcase`. | Must | UC-03 / AC-05 |
| **FR-06** | F-04 | `Pre-Flight Stress-Test` trong `/pool -> Rounds & submit` chạy trên hộp cát riêng tư (BTC không xem được bản nháp): 3 BGK AI chất vấn 2 lượt (phản biện 60s cập nhật rủi ro 🔴/🟡/🟢) + `Cliché Radar` (`< 5` đội) hoặc `Crowded Idea Alert` (`>= 5` đội). | Must | UC-04 / AC-06 |

---

## 3. Non-Functional Requirements (NFR)

| NFR ID | Yêu cầu chất lượng | Target & Điều kiện đo |
|---|---|---|
| **NFR-01** | **Độ trễ phản hồi AI** | Bóc Evidence + Web Probe + 3 BGK chạy song song hoàn tất trong `< 15 giây` ở điều kiện mạng chuẩn (timeout 12s mỗi LLM call; Playwright timeout 15s). |
| **NFR-02** | **Độ tin cậy & Fallback** | Khi thiếu `NVIDIA_API_KEY` hoặc LLM timeout, 100% API trả về `mode: "manual"` kèm lý do; UI vẫn cho xem PDF theo trang, kiểm tra link HTTP và chấm tay bình thường. |
| **NFR-03** | **Bảo mật & Riêng tư** | 0 PII người dùng HustlySpace; 0 secret lộ ra client; bản nháp `Pre-Flight` của thí sinh không bao giờ xuất hiện trong danh sách `Judge Desk` của BTC. |
| **NFR-04** | **Tính tương thích đa ngành** | 100% văn phong của 3 BGK và `Quick-Pick` tự đổi theo `Competition Type` + `Rubric` (không dùng từ vựng kỹ thuật code khi chấm bài Case/Marketing/Research). |

---

## 4. Business Rules (BR)

| BR ID | Business Rule | FR áp dụng |
|---|---|---|
| **BR-01** | **Human-in-the-Loop tuyệt đối:** AI Judge không được phép trả `"pass": true/false` hay `"final_rank"`, không tự loại bài và không tự gửi Feedback khi chưa có thao tác xác nhận của BTC. | FR-05 |
| **BR-02** | **Fairness 100%:** Không tồn tại tiêu chuẩn ẩn cho riêng một số đội. Mọi thẻ *Quick-Pick* được BTC/BGK chọn đều là *Official Clarification* công khai cho toàn bộ thí sinh của giải. | FR-02, FR-06 |
| **BR-03** | **Chính sách k-Anonymity (`k >= 5`):** Chỉ hiển thị tỷ lệ % *Crowded Idea Alert* cho thí sinh và *Blind-Spot Heatmap* cho BTC khi số đội độc lập đã test đạt `>= 5`. Khi `< 5` đội, tự động chuyển sang `Domain Cliché Radar` (đối chiếu lối mòn ngành, khóa heatmap). | FR-05, FR-06 |
| **BR-04** | **Phân biệt Trùng lõi vs Gần nhau:** Độ tương đồng vector/chủ đề `>= 0.82` cảnh báo *Đụng hàng trực diện*; `0.65 - 0.81` cảnh báo *Cùng bài toán nhưng khác góc — hãy nhấn mạnh điểm khác biệt 30 giây đầu Pitch*. | FR-06 |
| **BR-05** | **Không kết luận đạo văn:** Với cờ 🔵 trong `Triage Queue`, nhãn bắt buộc là *"Có đoạn nội dung tương tự để giám khảo rà lại"*, kèm đoạn đối chiếu; tuyệt đối không dán nhãn *"Đạo văn / Gian lận"*. | FR-03, FR-05 |
| **BR-06** | **Ngôn ngữ tự nhiên 4 dòng:** Mọi thẻ chất vấn của BGK AI phải bám cấu trúc: *(1) Trích câu/đoạn hở*, *(2) 1 câu hỏi xoáy trực diện*, *(3) Điều khoản Rubric bị ảnh hưởng*, *(4) Sau phản biện: Đã bịt ✓ / Còn hở ⚠ + 1 câu sửa mẫu*. | FR-05, FR-06 |

---

## 5. Use Cases Trọng Tâm

### UC-01 — Cấu hình Barem Động & Link 15s Quick-Pick (`F-01`)
- **Actor:** ACT-01 (BTC), ACT-02 (BGK/Sponsor)
- **Trigger:** BTC mở `/create-competition` (Extension Slot 3) hoặc màn Setup của `/organizer/judge-desk`.
- **Main flow:**
  1. Chọn 1 trong 3 template sẵn hoặc bấm `+ Custom Category/Rubric`, nhập tiêu chí (tổng trọng số = `100%`) và chọn định dạng cho phép (`PDF/Text`, `Live Web URL`, `GitHub Repo`).
  2. Hệ thống gọi AI sinh 3 Judge Personas + 6 thẻ `Quick-Pick` theo đúng đề & barem vừa nhập.
  3. BTC copy link 15 giây gửi cho BGK/Sponsor (hoặc tự tick/sửa/skip ngay tại chỗ) → lưu `Official Clarification` công khai.
- **Alternate flow:** Tổng trọng số $\neq 100\%$ → chặn lưu & báo lệch %; BGK bấm `Skip` → dùng cấu hình mặc định từ Booklet.

### UC-02 — Bóc Bằng Chứng PDF + Playwright Web Probe (`F-02`)
- **Actor:** Hệ thống / ACT-04 (via `/api/mcp`)
- **Main flow:**
  1. Nhận file PDF/DOCX/Text + (tùy chọn) `demoUrl` + `repoUrl`.
  2. `pdf-parse`/`mammoth` tách văn bản theo từng trang (`Trang X, Đoạn Y`) -> map vào `criterion_id` tương ứng -> tạo `missing_criteria`.
  3. Nếu có `demoUrl`: Playwright mở trang headless (timeout 15s), ghi nhận `httpStatus`, `consoleErrors`, `interactiveCount`, `isStaticShell` (`interactiveCount < 2` hoặc toàn ảnh), chụp PNG screenshot -> gửi Vision AI nhận xét bố cục/trạng thái thật.
  4. Nếu là giải Tech và có `repoUrl`: gọi GitHub Public API lấy `README.md` + danh sách thư mục tầng 1–2.
- **Alternate flow:** `demoUrl` trả `404` / timeout → gắn cờ 🔴 `broken_or_unreachable_demo` vào `Triage Queue` để BTC biết ngay không mất công mở tay.

### UC-03 — BTC Rà Soát `Triage Queue`, Chốt `Top N` & `Opt-in` (`F-03`)
- **Actor:** ACT-01 (BTC)
- **Main flow:**
  1. BTC nạp batch 8–12 bài mẫu (hỗ trợ kéo thả thêm 1 file PDF mới live lúc demo).
  2. Vào `Triage Queue`, lọc theo 4 cờ ưu tiên (🟡 Sát ngưỡng, 🔴 Thiếu bằng chứng/Demo lỗi, 🟣 Lệch điểm, 🔵 Tương tự) hoặc gõ tìm nhanh trong vòng.
  3. Mở chi tiết 1 bài: bấm vào tiêu chí ở cột phải → cột trái nhảy & highlight đúng `Trang X, Đoạn Y` + hiển thị ảnh chụp thật từ Web Probe.
  4. BTC tự chỉnh điểm gợi ý, sửa bản nháp Feedback, chọn `Top N` / `Chưa đạt`, và nếu đội bật `Opt-in Showcase` thì đẩy bản tóm tắt (đã tách dữ liệu mật) sang `Project library` của `/pool`.

### UC-04 — Thí Sinh `Pre-Flight Stress-Test` 2 Lượt (`F-04`)
- **Actor:** ACT-03 (Đội thi)
- **Main flow:**
  1. Mở tab `Rounds & submit` trong `/competition/[id]/pool` (kể cả giải `External link`).
  2. Dán bản nháp / tải PDF (+ `demoUrl`/`repoUrl` nếu có) trong Private Sandbox.
  3. Hệ thống chạy chung lõi `UC-02` + 3 BGK AI chất vấn (chỉ ra 🔴/🟡/🟢) + `Cliché Radar` (`<5`) hoặc `Crowded Alert` (`>=5`).
  4. Đội nhập câu trả lời phản biện 60 giây → `Defense Verifier` đối chiếu câu gốc với câu mới → cập nhật trạng thái Before → After + câu gợi ý sửa dán vào bài.

---

## 6. User Flow Tổng Thể

```mermaid
flowchart TD
    A["BTC Setup Barem & Quick-Pick 15s (UC-01)"] --> B{"Ai đang thao tác?"}
    B -->|"Thí sinh (Trước hạn nộp)"| C["Pre-Flight Sandbox ở /pool (UC-04)"]
    C --> D["Core: Evidence + Web Probe + 3 BGK AI + Cliché/Crowd"]
    D --> E["Phản biện 60s -> Cập nhật Rủi ro Before/After"]
    B -->|"BTC (Sau hạn nộp)"| F["Upload Batch 8-12 bài vào Judge Desk (UC-03)"]
    F --> G["Core: Evidence + Web Probe + AI Judge Draft"]
    G --> H["Triage Queue (4 cờ ưu tiên) -> Evidence Review"]
    H --> I["BTC Sửa điểm, Duyệt Feedback, Chốt Top N + Opt-in"]
```

---

## 7. Acceptance Criteria & Test IDs

| AC ID | FR | Given | When | Then | Test ID |
|---|---|---|---|---|---|
| **AC-01** | FR-01 | BTC ở màn Setup | Chọn `+ Custom Category` và nhập 3 tiêu chí tổng 100% | Hệ thống lưu barem và sinh đúng 3 BGK AI không có lỗi | `TEST-01` |
| **AC-02** | FR-02 | Link 15s Quick-Pick | BGK bấm sửa 1 thẻ hoặc bấm `Skip` | Lưu thành công, hiển thị công khai ở màn Thí sinh | `TEST-02` |
| **AC-03** | FR-03 | File PDF 3 trang | Gọi `extract_rubric_evidence` | Mọi chunk giữ đúng `pageNumber` & `snippetText` thật từ PDF | `TEST-03` |
| **AC-04** | FR-04 | `demoUrl` là trang `404` hoặc chỉ có 1 thẻ `<img>` | Gọi `probe_web_prototype` | Trả `isBrokenOrStatic: true` + ảnh PNG chụp thật | `TEST-04` |
| **AC-05** | FR-05 | Batch 10 bài mẫu | BTC mở `Triage Queue`, sửa điểm & bật `Opt-in` | AI không tự loại bài; chỉ các bài bật `Opt-in` mới hiện ở `Project library` | `TEST-05` |
| **AC-06** | FR-06 | Phòng Stress-Test có `<5` đội vs `>=5` đội | Chạy phân tích ý tưởng | `<5` hiện `Cliché Radar` (khóa % giải); `>=5` mới mở `Crowded Idea Alert` | `TEST-06` |
