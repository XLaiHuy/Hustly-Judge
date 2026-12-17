# Đề thi gốc / Hackathon Brief — HACK@HUSTLY 2026

> Nguồn chính thức: `../Documents/HACK@HUSTLY-Booklet.pdf` (16–20/12/2026).

## 1. Đề bài
**"If you were hustlyspace's founder tomorrow, what would you build next?"**
- Chọn 1 trong 3 hướng: **Enhance** (cải thiện sản phẩm hiện tại), **Expand** (mở rộng sang nhu cầu hoặc thị trường mới), hoặc **Pivot** (đề xuất hướng phát triển khác).
- Yêu cầu ứng dụng **AI một cách có ý nghĩa**, không chỉ gắn thêm chatbot.
- Không bắt buộc code, nhưng **bắt buộc có prototype tương tác bấm qua được luồng chính** (ảnh tĩnh và slide không tính), link mở được đến hết **20/12/2026**.

## 2. Judging Criteria / Rubric (Thang 1–5 quy đổi ra 100)

| Tiêu chí | Trọng số | Mô tả đạt điểm 5 (Xuất sắc) |
|---|---|---|
| **Tính thực tế** | **25%** | Gắn vào `hustlyspace` được ngay, chi phí hợp lý, ship được trong **1–3 tháng**; dữ liệu & vận hành khả thi. |
| **Insight** | **20%** | Thấy được điều team chưa thấy, có bằng chứng thuyết phục (phỏng vấn, số liệu). |
| **Tầm nhìn** | **20%** | Có vòng lặp tăng trưởng, có người trả tiền, hợp với hướng dài hạn của `hustlyspace`. |
| **Sáng tạo** | **15%** | Cách tiếp cận chưa ai làm, khiến giám khảo phải nghĩ lại về bài toán. |
| **Hiểu sản phẩm** | **10%** | Dùng cả vai sinh viên lẫn vai BTC, hiểu vì sao điểm nghẽn tồn tại kèm ảnh chụp. |
| **Prototype & AI** | **10%** | Dùng được thật, AI chạy với dữ liệu thật; bỏ AI đi thì ý tưởng không còn. |

## 3. Luật & Ràng buộc
- **Thời hạn nộp bài:** Trước `23:59 ngày 19/12/2026` (công bố Top 8 lúc `12:00 ngày 20/12/2026`, Demo Day `15:00 ngày 20/12/2026` — 5 phút demo + 3 phút Q&A).
- **Thành viên:** Đội 2 thành viên. Mỗi người chỉ ở 1 đội.
- **Quy định AI & Data:** Được dùng mọi công cụ (kể cả AI/no-code), code phải viết trong thời gian thi. **Không dùng dữ liệu cá nhân của người dùng HustlySpace**, chỉ dùng **dữ liệu công khai** hoặc **dữ liệu giả lập**.
- **Tài khoản demo BTC:** Dùng chỉ-đọc/sandbox an toàn, không đổi mật khẩu, không xóa/sửa dữ liệu đội khác, không lưu credentials vào repo.
- **Nguồn lực khả dụng:** Next.js shell (`hustly-shell/`), NVIDIA NIM API key (được cấu hình qua biến môi trường `.env`, không commit), Vercel/Supabase + VPS Docker backup.

## 4. Deliverables bắt buộc
Thư mục Google Drive công khai tên `TÊNĐỘI_HACK@HUSTLY_2026` (gửi link qua form trên HustlySpace) gồm đúng 2 file:
1. `FounderMemo.pdf` — Tối đa **1 trang A4**, dòng đầu ghi link `Prototype` và `Repo` (GitHub public có `README.md`), trả lời đủ **5 câu hỏi** ở trang 07 booklet.
2. `Video.mp4` — Tối đa **3 phút**, trình bày ý tưởng và cách sản phẩm hoạt động.

## 5. Dữ liệu, tài nguyên & làm rõ
- Tài liệu khảo sát & audit đã xác minh trong workspace gốc: `../research/PRODUCT_AUDIT.md`, `../research/DATA_FEASIBILITY.md`, `../evidence/screenshots/`, `../Documents/Hackathon_AI_Templates/Hackathon_AI_Templates/HUSTLY_VAULT_PLAN.md`.
- Xác nhận trực tiếp trên `hustlyspace.com`: `212` cuộc thi (`Hackathon: 67`, `Case Competition: 56`, `Pitch/Startup: 45`, `Research/Paper: 41`, `Debate/MUN: 3`; `140` Company/Corporate/NGO, `72` Student Org), pool HACK@HUSTLY có `73 teams / 159 participants`, thời gian chấm Vòng 1 xuyên đêm chỉ có `15 giờ` (`21:00 19/12` → `12:00 20/12`).
- Câu hỏi cần phỏng vấn xác minh trong 24h: 3–5 sinh viên + 2 BTC CLB + 1 đại diện tài trợ/DN.

## 6. Team
- **Thành viên A (Bạn):** Fullstack & AI Engineer — sở hữu Core Engine (`Evidence Engine`, `Playwright Web Probe + Vision`, `GitHub Inspector`, `/api/mcp`), Prisma DB & giao diện cắm vào `hustly-shell/`.
- **Thành viên B (Đồng đội):** AI Evaluation Prompting / Sample Data / User Interviews / Founder Memo & Video Demo.
