import { z } from "zod";

export function publicText(value: string) {
  return value
    .replace(/\[Chưa thấy[^\]]*\]/gi, "")
    .replace(/https?:\/\/\S+|\S+@\S+|(?:\+?\d[ .-]?){9,}/g, "")
    .replace(/\b\d{1,3}\s*\/\s*(?:100|5)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
const text = z.string().transform(publicText).pipe(z.string().min(1).max(380));
const section = z.object({ lead: text, bullets: z.array(text).min(2).max(3) });
const metrics = z
  .array(z.object({ label: text, value: text, note: text }))
  .length(3);
const stackLayers = z
  .array(z.object({ step: text, title: text, detail: text }))
  .min(3)
  .max(4);
const language = z.object({
  title: text.optional(),
  metrics,
  stackLayers,
  problem: section,
  solution: section,
  pros: section,
  cons: section,
  takeaway: section,
});
export const caseStudy = language
  .extend({ en: language })
  .refine(
    (p) =>
      p.stackLayers.length === p.en.stackLayers.length &&
      p.metrics.every(
        (m, i) =>
          digits(m.value).join(",") === digits(p.en.metrics[i].value).join(","),
      ),
    "Keep the same layers and figures in both languages",
  );

// Both previous versions stored plain paragraphs. Preserve the original wording.
const paragraph = z.union([section, z.string()]);
const archive = z.object({
  title: z.string().optional(),
  metrics: metrics.nullish().catch(undefined),
  stackLayers: stackLayers.nullish().catch(undefined),
  problem: paragraph,
  solution: paragraph,
  pros: paragraph.nullish(),
  cons: paragraph.nullish(),
  judgeHighlight: z.string().nullish(),
  takeaway: paragraph,
});
export const summary = archive.extend({
  en: archive.nullish().catch(undefined),
});
export type Profile = z.infer<typeof summary>;
export type Layer = z.infer<typeof stackLayers>[number];

export function sectionText(value: z.infer<typeof paragraph>) {
  return typeof value === "string"
    ? value
    : [value.lead, ...value.bullets].join(" ");
}
function digits(s: string) {
  return s.match(/\d+/g) ?? [];
}

export function groundedStudy(source: string) {
  const numbers = new Set(digits(source));
  return caseStudy.refine(
    (study) =>
      [study, study.en].every(
        (p) =>
          p.metrics.every(
            ({ value, label, note }) =>
              (value === "—" || digits(value).length > 0) &&
              digits([value, label, note].join(" ")).every((n) =>
                numbers.has(n),
              ),
          ) &&
          p.stackLayers.every(({ title, detail }) =>
            digits(title + " " + detail).every((n) => numbers.has(n)),
          ) &&
          [p.problem, p.solution, p.pros, p.cons, p.takeaway].every((item) =>
            digits(sectionText(item)).every((n) => numbers.has(n)),
          ),
      ),
    "Only cite figures present in the submission",
  );
}

// When a measure is missing, surface the gap instead of manufacturing a result.
export function studyFromEvidence(raw: string) {
  const source = publicText(raw);
  const lines = source
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .map((s) => s.slice(0, 215));
  const find = (re: RegExp, index: number) =>
    lines.find((s) => re.test(s)) ?? lines[index] ?? "";
  const issue = find(
    /thiếu|khó|mất|quên|bỏ sót|problem|missed|struggle|lost/i,
    0,
  );
  const action = find(
    /dùng|giúp|đối chiếu|tìm |ghép |tách |mở |cho phép|use[sd]? |allow|check|match|help/i,
    1,
  );
  const outcome = find(
    /giảm|tăng|sau |kết quả|hoàn tất|reduce|after |result|improved|increased/i,
    2,
  );
  const limit = find(
    /chưa|hạn chế|nhưng|rủi ro|không thể|only |still |cannot|not yet|however/i,
    -1,
  );
  const plan = find(
    /dự kiến|kế hoạch|sẽ |tuần|tháng tới|next |plan|will |weeks?/i,
    -1,
  );
  const facts: { value: string; line: string }[] = [];
  for (const line of lines) {
    for (const m of line.matchAll(
      /\d+(?:[.,]\d+)?(?:\s*(?:\/|trong|of)\s*\d+)?(?:\s*(?:%|°C|phút|giây|ngày|tuần|tháng|đội|người|lượt|triệu|giờ|minutes?|hours?|days?|weeks?|teams?|users?))?/giu,
    )) {
      if (!facts.some((f) => f.value === m[0]))
        facts.push({ value: m[0], line });
      if (facts.length === 3) break;
    }
    if (facts.length === 3) break;
  }
  function local(en: boolean) {
    const t = (vi: string, eng: string) => (en ? eng : vi);
    const gap = t(
      "Bài chưa mô tả bước này.",
      "This step is missing from the entry.",
    );
    const hint = (lead: string, first: string, second: string) => ({
      lead,
      bullets: [first, second],
    });
    const excerpt = (s: string) => s || gap;
    return {
      metrics: Array.from({ length: 3 }, (_, i) => {
        const f = facts[i];
        const label = !f
          ? t("Cần bổ sung", "Missing measure")
          : /phút|giây|giờ|minutes?|hours?/i.test(f.value)
            ? t("Thời gian", "Time")
            : /%|\/| trong | of /i.test(f.value)
              ? t("Tỷ lệ được nêu", "Reported share")
              : /tuần|ngày|tháng|days?|weeks?/i.test(f.value)
                ? t("Thời hạn", "Period")
                : t("Số liệu trong bài", "Reported figure");
        return {
          label,
          value: f?.value ?? "—",
          note:
            f?.line ?? t("Chưa có số liệu đối chiếu.", "No figure supplied."),
        };
      }),
      stackLayers: [
        {
          step: "01",
          title: t("Nhu cầu ban đầu", "Starting point"),
          detail: excerpt(issue),
        },
        {
          step: "02",
          title: t("Cách đội xử lý", "How the team helps"),
          detail: excerpt(action),
        },
        {
          step: "03",
          title: t("Kết quả ghi nhận", "Reported outcome"),
          detail: excerpt(outcome),
        },
      ],
      problem: hint(
        issue ||
          t("Bài chưa nêu trở ngại chính.", "The problem is still unclear."),
        facts[0]?.line !== issue && facts[0]
          ? facts[0].line
          : t(
              "Hỏi người gặp khó khăn kể lại lần gần nhất họ vướng ở bước này.",
              "Ask someone affected to walk through the last time this happened.",
            ),
        t(
          "Ghi riêng cách họ đang xoay xở để có mốc so sánh khi thử giải pháp.",
          "Record their current workaround as the baseline for the trial.",
        ),
      ),
      solution: hint(
        excerpt(action),
        excerpt(outcome),
        t(
          "Cho một người mới tự làm lại từ đầu và đánh dấu bước cần người hướng dẫn.",
          "Let a newcomer repeat the task and flag where assistance is needed.",
        ),
      ),
      pros: hint(
        outcome || excerpt(action),
        facts[1]?.line ?? excerpt(issue),
        t(
          "Giữ lại ví dụ này cùng bản gốc để người xem có thể kiểm tra từng bước.",
          "Keep this example with its source so readers can retrace each step.",
        ),
      ),
      cons: hint(
        limit ||
          t(
            "Chưa rõ kết quả có lặp lại ở nhóm khác hay không.",
            "It is unclear whether another group can repeat the result.",
          ),
        t(
          "Thử lại với người chưa từng dùng sản phẩm và ghi cả các lượt bỏ dở.",
          "Repeat with first-time users and count abandoned attempts.",
        ),
        facts[0]
          ? t(
              "Kiểm tra mẫu dùng để tính " +
                facts[0].value +
                " trước khi mở rộng.",
              "Check the sample behind " +
                facts[0].value +
                " before expanding.",
            )
          : excerpt(issue),
      ),
      takeaway: hint(
        plan ||
          t(
            "Hãy bắt đầu bằng một lượt đối chiếu với cách cũ.",
            "Start with a comparison against the old approach.",
          ),
        excerpt(action),
        t(
          "Dùng cùng một nhiệm vụ cho hai nhóm rồi so số người tự hoàn thành.",
          "Give both groups the same task and compare unaided completions.",
        ),
      ),
    };
  }
  return { ...local(false), en: local(true) };
}
