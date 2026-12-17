# HustlySpace · giao diện tối

Ngày 17/12/2026, rea inspect-web-page qua CDP trên Chrome tạm, chỉ GET tài liệu và CSS cùng nguồn. Cả năm đường dẫn công khai trả 200. CSP chặn script, không lấy nội dung tài khoản, bundle hoặc API. HTML tĩnh chưa dựng các component động. Font và biến .dark lấy từ CSS công khai, bố cục và trạng thái dựa trên 25 ảnh 01–25 và PRODUCT_AUDIT.md. Các kích thước dưới đây là ước lượng theo tỉ lệ ảnh 1024×640.

| Thành phần | Giá trị |
|---|---|
| Nền / card CSS | hsl(220 13% 9%) / hsl(220 13% 12%) |
| Pixel ảnh 03 | feed #0a0b0d, filter #131417, card #1c1e22, viền khoảng #303237 |
| Primary / muted / accent | trắng trên nền tối, chữ phụ #999, accent hsl(220 13% 18%), quầng xanh dương–tím đầu trang |
| Pill theo ảnh 03,06,09 (xấp xỉ) | Open xanh lá #268625, Ongoing xanh dương #60a5fa trên navy, Completed xám #aaa trên than, hustly buddy chấm tím viền cam–tím |
| Chữ | Inter 16px gốc, heading 20–28/700, body 14, nhãn 12, badge 10–12 |
| Hình khối | lưới 4/8/12/16/24, card bo 14–16, input 10, pill tròn, viền 1px, bóng nhẹ chủ yếu ở modal |

- /welcome (01–02) hero chữ gradient. / (03–05,19) nav giữa, search toàn chiều ngang, filter 17%, feed co giãn, trending/deadlines 21%. Count theo các nhóm lọc khác.
- /?c=id mở modal, /c/[id] permalink (06–08,14). Ảnh vuông, thông tin lịch/địa điểm, đăng ký, Overview, Rounds, Prizes, Organizers, Updates.
- /competition/[id]/pool (09–11) Teams, Rounds & submit, Announcements, Discussion, module thay Coming soon. /projects (12–13) thống kê và tìm dự án.
- Chỉ tham khảo ảnh cho các màn nội bộ. 15–19 profile, activities Joined/Hosted, settings và thông báo. /create-competition (20–25) bước Competition Info có preview bên phải, bước Registration Form có câu hỏi và xem trước. Theme editor ngoài phạm vi khung.
