export const judgeWords: Record<string, string[]> = {
  all_teams: ["Toàn bộ thí sinh", "All entrants"],
  approved_teams: ["Đội đã duyệt", "Approved teams"],
  advancing_teams: ["Đội vào vòng trong / Top N", "Advancing teams / Top N"],
  round_submitters: ["Đội đã nộp theo vòng", "Round submitters"],
  in_app_only: ["Trong ứng dụng", "In app"],
  queued: ["Email đang chờ gửi", "Email queued"],
  sent: ["Đã gửi email", "Email sent"],
  latest: ["Mới nhất", "Latest"],
  superseded: ["Đã thay thế", "Superseded"],
  locked: ["Đã khóa", "Locked"],
  pending_team: ["Chờ đội xác nhận", "Awaiting team"],
  approved: ["Đội đã đồng ý", "Approved by team"],
  declined: ["Đội đã từ chối", "Declined"],
  none: ["Chưa bật", "Off"],
  "Thiết kế / Sáng tạo": ["Thiết kế / Sáng tạo", "Design / Creative"],
  highlight: ["Ý tưởng nổi bật", "Highlight"],
  reference: ["Bài tham khảo", "Reference"],
  winner: ["Quán quân", "Winner"],
  runner_up: ["Á quân", "Runner-up"],
  "Missing evidence": ["Thiếu dẫn chứng", "Missing evidence"],
  "Static preview": ["Chỉ là ảnh tĩnh", "Static preview"],
  "Demo unavailable": ["Không truy cập được", "Demo unavailable"],
  "Thực tế": ["Thực tế", "Feasibility"],
  "Tầm nhìn": ["Tầm nhìn", "Vision"],
  "Sáng tạo": ["Sáng tạo", "Originality"],
  "Chiến lược": ["Chiến lược", "Strategy"],
  "Tài chính": ["Tài chính", "Financials"],
  "Bằng chứng": ["Bằng chứng", "Evidence"],
  "Đừng chỉ làm chatbot hỏi đáp PDF": [
    "Đừng chỉ làm chatbot hỏi đáp PDF",
    "Go beyond a PDF question bot",
  ],
  "Link demo phải bấm đi hết luồng chính": [
    "Link demo phải bấm đi hết luồng chính",
    "Make the full demo flow interactive",
  ],
  "Không đòi quyền đọc Drive cá nhân": [
    "Không đòi quyền đọc Drive cá nhân",
    "Do not request private Drive access",
  ],
  "Tránh đề xuất chỉ giảm giá để kéo số": [
    "Tránh đề xuất chỉ giảm giá để kéo số",
    "Go beyond discounts",
  ],
  "Ghi rõ ngân sách & kênh chạy": [
    "Ghi rõ ngân sách & kênh chạy",
    "Specify the budget and channels",
  ],
  "Thị trường": ["Thị trường", "Market"],
  "Mô hình kinh doanh": ["Mô hình kinh doanh", "Business model"],
  "Sức kéo": ["Sức kéo", "Traction"],
  "Đội ngũ": ["Đội ngũ", "Team"],
  "Giả thuyết": ["Giả thuyết", "Hypothesis"],
  "Phương pháp": ["Phương pháp", "Methods"],
  "Kết quả": ["Kết quả", "Results"],
  "Khả năng tái lập": ["Khả năng tái lập", "Reproducibility"],
  "Lập luận": ["Lập luận", "Argument"],
  "Phản biện": ["Phản biện", "Rebuttal"],
  "Đàm phán": ["Đàm phán", "Negotiation"],
  "Kịch bản": ["Kịch bản", "Script"],
  "Hình ảnh": ["Hình ảnh", "Visuals"],
  "Sản xuất": ["Sản xuất", "Production"],
  "Ghi rõ nguồn nhạc bản quyền": [
    "Ghi rõ nguồn nhạc bản quyền",
    "Credit licensed music",
  ],
  "Đối chiếu chi phí thu hút khách hàng với lợi nhuận.": [
    "Đối chiếu chi phí thu hút khách hàng với lợi nhuận.",
    "Compare acquisition costs and profits.",
  ],
  "Nêu cỡ mẫu, sai số và nguồn dữ liệu.": [
    "Nêu cỡ mẫu, sai số và nguồn dữ liệu.",
    "Include sample size, margin of error and data source.",
  ],
  "Dẫn nguồn và kiểm tra lập trường đối lập.": [
    "Dẫn nguồn và kiểm tra lập trường đối lập.",
    "Cite sources and examine opposing positions.",
  ],
  "Thiếu dẫn chứng": ["Thiếu dẫn chứng", "Missing evidence"],
  "Thuyết phục": ["Thuyết phục", "Convincing"],
  "Cần xác minh": ["Cần xác minh", "Verify evidence"],
  "Chỉ đội được BTC duyệt mới có thể nộp bài chính thức": [
    "Chỉ đội được BTC duyệt mới có thể nộp bài chính thức",
    "Only approved teams can submit",
  ],
  "Bài nộp vòng này đã được BTC chấm và khóa; hãy liên hệ BTC mở lại nộp bổ sung nếu cần":
    [
      "Bài nộp vòng này đã được BTC chấm và khóa; hãy liên hệ BTC mở lại nộp bổ sung nếu cần",
      "Grading is locked. Ask the organizer to reopen submissions.",
    ],
  "AI keys missing": ["Chưa cấu hình khóa AI", "AI keys missing"],
  "Không thể kết nối": ["Không thể kết nối", "Unable to connect"],
  "Không đọc được PDF, DOCX hoặc TXT": [
    "Không đọc được PDF, DOCX hoặc TXT",
    "Could not read PDF, DOCX or TXT",
  ],
  "Không thể kiểm tra bản nháp. Hãy thử lại.": [
    "Không thể kiểm tra bản nháp. Hãy thử lại.",
    "Could not review the draft. Please retry.",
  ],
};

const phrases: Record<string, string> = {
  "Nếu tắt dịch vụ AI, người dùng còn hoàn thành được bước nào?":
    "If the AI service goes offline, which task can users still complete?",
  "Đội chứng minh dữ liệu đầu vào được phép sử dụng bằng cách nào?":
    "How can the team prove it has permission to use the input data?",
  "Một người mới có thể chạy hết luồng nào mà không đăng nhập?":
    "Which flow can a new user complete without signing in?",
  "So với chatbot đọc PDF, thao tác nào thực sự tiết kiệm thời gian?":
    "Which step saves time compared with a PDF chatbot?",
  "Khi 100 đội cùng truy cập, chi phí và thời gian chờ tăng bao nhiêu?":
    "How do cost and latency change with 100 concurrent teams?",
  "Vì sao khách đổi nhãn nếu giữ nguyên giá?":
    "Why switch brands at the same price?",
  "Đo chất lượng bằng thử mù thế nào?":
    "How would a blind trial measure quality?",
  "Kênh nào bị cắt đầu tiên khi mất 30% ngân sách?":
    "Which channel would you cut if the budget fell by 30%?",
  "Bao nhiêu lần mua lại thì bù được chi phí thu hút khách?":
    "How many repeat orders recover the acquisition cost?",
  "Làm sao tách tác động giảm giá khỏi tác động thông điệp?":
    "How can you isolate the effect of the message from the discount?",
  "Ai là người trả tiền đầu tiên?": "Who will pay first?",
  "Chi phí thu hút một khách được hoàn vốn sau bao lâu?":
    "How long does it take to recover acquisition costs?",
  "Nếu đối thủ sao chép tính năng, lợi thế nào còn lại?":
    "If competitors copy the feature, what advantage remains?",
  "Thị trường tiếp cận được trong 12 tháng lớn đến đâu?":
    "How large is your reachable market over the next 12 months?",
  "Dấu hiệu nào buộc đội đổi mô hình?":
    "Which signal would make you change the business model?",
  "Quan sát nào bác bỏ giả thuyết?":
    "What observation would disprove your hypothesis?",
  "Cỡ mẫu được tính ra sao?": "How was sample size determined?",
  "Biến nhiễu nào chưa kiểm soát?": "Which confounder remains uncontrolled?",
  "Nhóm khác tái lập kết quả bằng dữ liệu nào?":
    "Which data can another team use to replicate the result?",
  "Khoảng tin cậy thay đổi kết luận thế nào?":
    "How does the confidence interval affect your conclusion?",
  "Luận điểm mạnh nhất của phe đối lập là gì?":
    "What is the strongest opposing argument?",
  "Nguồn nào độc lập xác nhận số liệu?":
    "Which independent source confirms the numbers?",
  "Ai chịu chi phí thực thi nghị quyết?":
    "Who bears the cost of the resolution?",
  "Điều khoản nào có thể nhượng bộ?": "Which clause is negotiable?",
  "Nếu liên minh rút lui thì đề xuất còn khả thi không?":
    "Would the proposal work if the coalition withdrew?",
  "Người xem nhớ điều gì sau năm giây?":
    "What will the audience remember after five seconds?",
  "Bố cục dẫn mắt qua những điểm nào?": "How does the layout guide the eye?",
  "Bản thu nhỏ mất thông tin gì?":
    "What information is lost at thumbnail size?",
  "Đội chứng minh quyền dùng tư liệu ra sao?":
    "How will you verify the rights to your materials?",
  "Thử nghiệm nào khiến đội thay đổi thiết kế?":
    "Which test made the team change the design?",
  "Thực tế. Đưa ra quy trình triển khai được trong sáu tuần, chi phí và giới hạn vận hành.":
    "Feasibility. Give a six-week implementation plan, costs and operating limits.",
  "Insight. Dẫn số liệu mô phỏng hoặc công khai, không yêu cầu quyền đọc Google Drive cá nhân hay dùng hồ sơ thật.":
    "Insight. Use public or simulated data. Do not request private Drive access or use real profiles.",
  "Tầm nhìn. Xác định mốc thử, điều kiện dừng và chi phí khi mở rộng.":
    "Vision. Specify milestones, stopping criteria and scaling costs.",
  "Sáng tạo. Chỉ rõ khác biệt so với chatbot PDF và bước người dùng thực hiện sau khi nhận câu trả lời.":
    "Originality. Explain how your approach differs from a PDF bot and what users do after getting an answer.",
  "Prototype. Demo công khai phải tương tác được, không cần tài khoản, ảnh tĩnh chỉ dùng minh họa.":
    "Prototype. Supply an interactive public demo without sign-in. Static images are illustrative only.",
  "Insight. Tìm rào cản mua lại tại trạm nạp chất tẩy ở Cần Thơ, chỉ dùng khảo sát mô phỏng.":
    "Insight. Use simulated surveys to identify barriers to repeat purchases at refill stations in Can Tho.",
  "Chiến lược. So sánh giá mỗi lần rửa và chất lượng ở cùng liều lượng, chọn kênh phù hợp từng phân khúc.":
    "Strategy. Compare cost per wash and performance at the same dose. Choose a channel for each segment.",
  "Tài chính. Ngân sách tối đa 50 triệu đồng trong 6 tuần, phân bổ theo kênh và đặt ngưỡng dừng.":
    "Financials. Allocate up to VND 50 million over six weeks by channel and set a stopping threshold.",
  "Bằng chứng. Dùng nhóm đối chứng cùng mức giá, báo cáo tỷ lệ mua lại và giải thích sai lệch.":
    "Evidence. Use a control group at the same price, report repeat purchases and explain bias.",
  "Chưa thấy ý tưởng gần": "No close matches",
  "Đụng hàng trực diện": "Strong overlap",
  "Cùng bài toán, hãy nhấn mạnh điểm khác biệt":
    "Similar problem. Explain how your approach differs.",
  "Trang ảnh tĩnh": "Static preview",
  "Đã chặn URL nội bộ": "Private URL blocked",
  "Không thể truy cập": "Unreachable",
  "Chưa có liên kết chạy thử công khai.": "No public demo link provided.",
  "Chưa chứng minh được luồng tương tác.":
    "The interactive flow has not been demonstrated.",
  "Yêu cầu đọc Drive cá nhân": "Private Drive access",
  "Chưa làm rõ khác biệt với giải pháp sẵn có.":
    "Differentiation from existing solutions is unclear.",
  "Tệp quá lớn": "File too large",
  "Không có demo": "No demo",
  "Chưa có link bản chạy thử công khai": "Public demo link missing",
  "Cần chỉnh": "Needs revision",
  "Cần làm rõ": "Needs clarity",
  "Thuyết phục": "Convincing",
  "Chỉ thị xin điểm không phải là bằng chứng.":
    "A grading request is not evidence.",
  "Không có bài": "Submission not found",
  "Kiểm tra lại barem": "Check the rubric",
  "Không tìm thấy vòng chấm": "Round not found",
  "Cần tối thiểu 5 đội": "At least 5 teams are required",
  "Cần văn bản có thể đọc được, tối đa 150.000 ký tự":
    "Provide readable text up to 150,000 characters",
  "Cần từ 1 đến 300 đoạn": "Provide 1 to 300 paragraphs",
  "Cần bổ sung luồng thao tác sau khi trả lời câu hỏi PDF.":
    "Show what the user can do after the PDF response.",
  "Chưa có đối chứng cùng mức giá.": "A same-price control is missing.",
  "Chưa phân bổ ngân sách theo kênh.": "Budget by channel is missing.",
  "Dùng tệp do đội chọn và giới hạn quyền đọc trong phiên thử.":
    "Use a team-selected file and restrict access to the session.",
  "Cung cấp bản chạy thử công khai và hướng dẫn thao tác từ đầu đến cuối.":
    "Provide a public demo and steps to complete its primary task.",
  "Không thể thực hiện. Thử lại sau.": "Unable to complete. Please retry.",
};
for (const [vi, en] of Object.entries(phrases)) {
  judgeWords[vi] = [vi, en];
  judgeWords[en] ??= [vi, en];
}
export function english(text: string) {
  return judgeWords[text]?.[1] ?? text;
}
