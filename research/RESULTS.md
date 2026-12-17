# R&D / Technical PoC Results — Hustly Judge Engine

> **Bước 2 | R&D + PoC.** Kiểm chứng các phần rủi ro cao trước khi triển khai logic đầy đủ. Không bịa benchmark khi chưa chạy thật với `NVIDIA_API_KEY`.

| Thông tin | Giá trị |
|---|---|
| Project | **Hustly Judge Engine** |
| Status | DRAFT (Chờ chạy PoC live với `NVIDIA_API_KEY`) |
| Owner / Reviewer | Team A (AI/Infra) & Team B |
| Input | `docs/PRD.md`, `inputs/BRIEF.md` |

---

## 1. Giả định kỹ thuật cần kiểm chứng
- **H-01 (NVIDIA NIM Structured JSON + Latency):** Gọi song song 3 Judge Personas (`Promise.all`) bằng `meta/llama-3.3-70b-instruct` qua `integrate.api.nvidia.com/v1` + `zod` mất `< 10 giây` và trả JSON hợp lệ `>= 95%` lượt gọi.
- **H-02 (Playwright Web Probe + Multimodal Vision):** Mở 1 URL prototype bằng Playwright headless, đo số phần tử tương tác (`button`, `a`, `input`, `form`), chụp PNG và gửi sang model Vision của NVIDIA NIM mất `< 12 giây` và phân biệt được app tương tác vs trang ảnh tĩnh.
- **H-03 (Embedding Cosine Similarity):** Gọi NVIDIA NIM embedding endpoint (hoặc fallback TF-IDF / token cosine thuần TypeScript nếu model embedding bị giới hạn) tính được độ tương đồng $\ge 0.82$ (trùng lõi) vs $0.65 - 0.81$ (cùng bài toán khác góc) trên 10 bài mẫu trong `< 1 giây`.

---

## 2. Phương án kỹ thuật & Fallback

| Hạng mục | Primary Option (NVIDIA NIM + Tools) | Fallback bắt buộc (khi API lỗi / hết quota / timeout) |
|---|---|---|
| **Chat / Reasoning AI** | `meta/llama-3.3-70b-instruct` (`openai` SDK -> `integrate.api.nvidia.com/v1`, `max_tokens: 1500`, `temperature: 0.15`) | Trả trạng thái `mode: "manual"` có nhãn rõ; giữ nguyên khung trích dẫn `Trang X, Đoạn Y` bằng keyword matching theo tiêu chí rubric để BTC vẫn rà soát được. |
| **Multimodal Vision** | Model Vision trên NVIDIA NIM (VD: `meta/llama-3.2-11b-vision-instruct` / `90b-vision-instruct` — **cần test model ID khả dụng**) nhận ảnh PNG từ Playwright | Dùng kết quả DOM inspection thuần từ Playwright (`httpStatus`, `interactiveCount`, `consoleErrors`, `textLength`) không cần Vision LLM. |
| **Similarity / Clustering** | Embedding API trên NVIDIA NIM (nếu bật) hoặc `BM25 / N-gram Cosine Similarity` chạy local in-process (0 độ trễ mạng, không tốn token) | Thuật toán N-gram + TF-IDF Cosine Similarity thuần TypeScript luôn sẵn sàng 100%. |

---

## 3. Kết quả kiểm chứng thực tế (Cập nhật sau khi chạy script PoC)

| Experiment | Target | Actual result | Evidence / Command | Status |
|---|---|---|---|---|
| **EXP-01** | `NVIDIA NIM` JSON output + `Promise.all` 3 BGK < 10s | [Chưa chạy — môi trường hiện chưa nạp `NVIDIA_API_KEY`] | `POST /api/ai/smoke` | **NOT RUN** |
| **EXP-02** | `Playwright Web Probe` kiểm tra URL sống/tĩnh + chụp screenshot | [Chưa chạy trên module Judge Engine] | `node scripts/probe-poc.mjs` | **NOT RUN** |
| **EXP-03** | `Vision Model` đọc screenshot từ Playwright | [Chưa kiểm chứng model ID Vision khả dụng trên key của bạn] | `node scripts/vision-poc.mjs` | **NOT RUN** |

**Hành động cần người dùng xác nhận:**
1. Nạp `NVIDIA_API_KEY` vào `hustly-shell/.env` (chỉ local, không commit) và chạy PoC xác nhận danh sách model khả dụng (`llama-3.3-70b-instruct` + 1 model Vision + 1 model Embedding).
2. Nếu tài khoản NVIDIA NIM chưa bật model Vision, chốt phương án **Fallback DOM Inspector + Text Summary** (vẫn chụp ảnh thật để BTC xem tận mắt ở cột trái `Evidence Review`, AI đánh giá dựa trên DOM telemetry + PDF).
