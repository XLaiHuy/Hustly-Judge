const actions: Record<string, string> = {
  "Thực tế":
    "Lập bảng thời gian và chi phí cho một lượt xử lý. Chạy thử khi mất mạng và ghi lại ai tiếp quản, trong bao lâu.",
  Insight:
    "Trích một câu phỏng vấn ẩn danh và đếm số người gặp cùng vướng mắc trên tổng mẫu. So với nhóm bỏ cuộc để tìm nguyên nhân khác.",
  "Tầm nhìn":
    "Đặt mốc kiểm tra ở tuần thứ hai và thứ sáu. Tính chi phí nếu lượng người dùng tăng gấp đôi, rồi ghi rõ khi nào cần thu hẹp thử nghiệm.",
  "Sáng tạo":
    "Cho hai nhóm làm cùng một việc bằng công cụ cũ và bản mới. Đo số bước còn lại sau khi có câu trả lời và tỷ lệ hoàn thành.",
  Prototype:
    "Mở đường dẫn bằng cửa sổ ẩn danh, nhập dữ liệu mẫu và kiểm tra kết quả. Ghi lại cả trường hợp nhập sai để người chấm có thể thử lại.",
  "Chiến lược":
    "Gắn một mã riêng cho từng kênh. So sánh tỷ lệ quay lại của khách từ video và tại quầy trong cùng một tuần.",
  "Tài chính":
    "Tách chi phí cố định và chi phí theo lượt mua. Tính lại điểm hòa vốn khi số đơn giảm 20%.",
  "Bằng chứng":
    "Ghi tử số, mẫu số và ngày đo cho hai nhóm. Đối chiếu kết quả sau khi loại các lượt trùng để thấy độ nhạy.",
  "Thị trường":
    "Ước tính quy mô từ số điểm bán có thể tiếp cận nhân số khách trả tiền mỗi tháng. Đối chiếu với mức giá của một đối thủ trực tiếp.",
  "Mô hình kinh doanh":
    "Tính LTV theo lợi nhuận gộp và số tháng duy trì. Ghi cả chi phí tư vấn khi tính CAC và thử kịch bản khách rời đi sớm.",
  "Sức kéo":
    "Tách doanh thu đã thu tiền khỏi cam kết. Chia khách theo tháng bắt đầu và đo tỷ lệ gia hạn từng nhóm.",
  "Đội ngũ":
    "Giao một người theo dõi từng rủi ro của pilot. Nêu một lần người đó xử lý sự cố và kết quả sau một tuần.",
  "Giả thuyết":
    "Nêu biến đầu vào, chỉ số phản hồi và dự đoán chiều thay đổi. Xác định kết quả nào sẽ bác bỏ dự đoán trước khi phân tích.",
  "Phương pháp":
    "Tách trạm theo vùng và giữ lại một vùng để kiểm định. Chạy lại khi bỏ các ngày thiếu dữ liệu rồi so độ lệch.",
  "Kết quả":
    "Đặt khoảng tin cậy cạnh ước lượng và cỡ mẫu. Kiểm tra hiệu ứng còn giữ nguyên khi bỏ điểm ngoại lai hay không.",
  "Khả năng tái lập":
    "Ghim phiên bản bộ dữ liệu, mã trạm và tham số lọc. Nhờ một nhóm khác dựng lại biểu đồ từ một thư mục trống.",
  "Lập luận":
    "Nối một điều khoản với nhóm chịu tác động và chi phí thực thi. Thử áp dụng trên một quận trước khi đề xuất nhân rộng.",
  "Phản biện":
    "Trình bày phản đối mạnh nhất từ bên chịu phí. Nêu dữ kiện có thể khiến đoàn thay đổi lập trường.",
  "Đàm phán":
    "Soạn hai phương án phân bổ ngân sách. Chỉ ra bên được lợi, điều kiện nhượng bộ và mốc biểu quyết.",
  "Kịch bản":
    "Viết lại cảnh mở bằng một hành động có mục tiêu. Cho người xem kể lại xung đột sau 10 giây đầu.",
  "Hình ảnh":
    "Thử bản dựng trên màn hình nhỏ và tắt âm thanh. Hỏi người xem nhận ra điểm nhấn nào trước khi đọc chú thích.",
  "Sản xuất":
    "Lập bảng quyền sử dụng cho từng đoạn nhạc, ảnh và phông chữ. Xuất bản có phụ đề và thử phát trên thiết bị cấu hình thấp.",
};
const englishActions: Record<string, string> = {
  Feasibility:
    "List the time and cost of a single task. Try it offline and record who takes over and how long it takes.",
  Insight:
    "Quote one anonymous interview and count how many participants reported the same issue. Compare their answers with those who dropped out.",
  Vision:
    "Set checkpoints for weeks two and six. Estimate costs if usage doubles and specify when to scale back the trial.",
  Originality:
    "Give two groups the same task with the old and new tools. Compare the steps remaining after the answer and how often each group finishes.",
  Prototype:
    "Open the link in a private window, enter sample data and verify the result. Include an invalid entry so reviewers can repeat the test.",
};
export function practicalFix(name: string, en = false) {
  return en
    ? (englishActions[name] ??
        `Test “${name}” against a baseline using the same task. Record the sample size, result and a failure case so another team can repeat it.`)
    : (actions[name] ??
        `Chọn một tình huống để kiểm tra “${name}” trước và sau thay đổi. Ghi cỡ mẫu, kết quả và một trường hợp thất bại để nhóm khác thử lại.`);
}

type Finding = {
  name: string;
  score: number;
  strengths: string[];
  fatalFlaws: string[];
  suggestedFix: string;
};

const verificationReasons: Record<string, string> = {
  Insight:
    "Cách chọn mẫu có thể khiến nhóm khảo sát bỏ sót người dùng gặp khó khăn nhất.",
  "Thực tế":
    "Nếu số lượt dùng tăng, chi phí mỗi lượt và thời gian chờ có thể thay đổi.",
  "Tầm nhìn": "Kết quả thử nghiệm ngắn hạn có thể thay đổi khi tăng tải.",
  "Sáng tạo":
    "Chưa thể tách tác động của tính năng mới khỏi khác biệt giữa hai nhóm dùng thử.",
  Prototype:
    "Liên kết công khai chưa đủ để xác nhận người mới làm xong tác vụ.",
};
const englishReasons: Record<string, string> = {
  Insight: "The sample may exclude the people who had the most difficulty.",
  "Thực tế": "Costs and waiting times may change as usage grows.",
  "Tầm nhìn": "The results of a short trial may change under heavier use.",
  "Sáng tạo":
    "The comparison does not isolate the effect of the new feature from differences between groups.",
  Prototype:
    "A public link alone does not show that a first-time user can complete the task.",
};
export function evidenceGap(
  name: string,
  label: string,
  en: boolean,
  quote?: string,
) {
  const subject = quote
    ? "“" + quote + "”"
    : en
      ? "The available evidence"
      : "Dữ kiện hiện có";
  return en
    ? subject +
        " is insufficient to verify “" +
        label +
        "”. " +
        (englishReasons[name] ??
          "The result needs independent verification before it can be generalized.")
    : subject +
        " chưa đủ để xác minh tiêu chí “" +
        label +
        "”. " +
        (verificationReasons[name] ??
          "Kết quả cần được kiểm chứng độc lập trước khi có thể suy rộng.");
}

// Older reviews store formatted sentences. Only reconstruct our own templates.
// Free-form feedback, team quotes and the original criterion key stay intact.
export function localizeFinding(
  item: Finding,
  en: boolean,
  translate: (value: string) => string,
): Finding {
  const name = item.name,
    label = translate(name);
  const localizeGap = (line: string) => {
    const match = line.match(
      /^(?:Dữ kiện hiện có|The available evidence|“(.+)”) (?:chưa đủ để xác minh tiêu chí|is insufficient to verify) “([^”]+)”\. (.+)$/su,
    );
    if (!match) return translate(line);
    return evidenceGap(name, label, en, match[1]);
  };
  const fix = item.suggestedFix;
  const standard =
    fix === practicalFix(name) ||
    fix === practicalFix(name, true) ||
    Object.values(englishActions).includes(fix) ||
    /^Test “[^”]+” against a baseline using the same task\./.test(fix);
  return {
    ...item,
    name: label,
    fatalFlaws: item.fatalFlaws.map(localizeGap),
    suggestedFix: standard ? practicalFix(label, en) : translate(fix),
  };
}

export function overview(details: Finding[], en = false) {
  const sorted = [...details].sort((a, b) => a.score - b.score);
  const positives = sorted
    .slice()
    .reverse()
    .filter(
      (d, i, rows) =>
        d.strengths.length &&
        rows.findIndex((x) => x.strengths[0] === d.strengths[0]) === i,
    );
  const gaps = sorted
    .filter((d) => d.fatalFlaws.length)
    .sort(
      (a, b) => a.score - b.score || b.fatalFlaws.length - a.fatalFlaws.length,
    );
  const priorities = [...gaps, ...sorted.filter((d) => !d.fatalFlaws.length)];
  const best = positives[0],
    first = priorities[0];
  const conclusion = en
    ? (best
        ? `The clearest evidence supports “${best.name}”.`
        : "There is too little evidence to identify a strength.") +
      " " +
      (first
        ? `Check “${first.name}” first and document a repeatable result.`
        : "Add a measured outcome.")
    : (best
        ? `“${best.name}” có dẫn chứng rõ nhất trong bài.`
        : "Bài chưa đủ dữ kiện để xác định điểm mạnh.") +
      " " +
      (first
        ? `Ưu tiên kiểm chứng “${first.name}” (${first.score}/5) bằng một kết quả có thể tái hiện.`
        : "Bổ sung một kết quả đo được.");
  const brief = (s: string) =>
    s.length > 160 ? s.slice(0, 157).replace(/\s+\S*$/, "") + "…" : s;
  const highlights = positives
    .slice(0, 2)
    .map((d) => d.name + " · " + brief(d.strengths[0]));
  if (!highlights.length)
    highlights.push(
      en ? "No specific evidence yet." : "Chưa có dẫn chứng cụ thể.",
    );
  if (highlights.length < 2)
    highlights.push(
      en
        ? "Add a second independent example."
        : "Cần thêm một ví dụ độc lập để xác định điểm sáng thứ hai.",
    );
  const risks = priorities
    .slice(0, 2)
    .map(
      (d) =>
        d.name +
        " · " +
        brief(
          d.fatalFlaws.find(
            (f) => !/^(Missing evidence|Thiếu dẫn chứng)$/i.test(f),
          ) || d.suggestedFix,
        ),
    );
  if (risks.length === 1)
    risks.push(
      brief(
        first.fatalFlaws.length
          ? first.suggestedFix
          : en
            ? "Check for sampling bias."
            : "Kiểm tra sai lệch khi chọn mẫu.",
      ),
    );
  return { conclusion, highlights, risks };
}

export function repeatsRule(fix: string, rule: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const suggestion = normalize(fix),
    full = normalize(rule);
  return (
    !suggestion ||
    full.includes(suggestion) ||
    (full.length >= 12 && suggestion.includes(full))
  );
}

// A positive model flag cannot override a stated gap in the same answer.
export function hasOpenGap(feedback: string) {
  return /\b(?:missing|unresolved|insufficient|incomplete|partially|lacks?|still needs?|does not|not enough|cannot verify)\b|chưa|còn hở|còn thiếu|thiếu (?:số liệu|bằng chứng|minh chứng|dữ kiện|dữ liệu|thông tin)|không (?:đủ|cung cấp|chứng minh|trả lời)|cần (?:bổ sung|làm rõ|chứng minh)/iu.test(
    feedback,
  );
}
