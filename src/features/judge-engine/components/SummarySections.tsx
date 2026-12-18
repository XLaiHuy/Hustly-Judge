import type { z } from "zod";
import type { summary as schema } from "../showcase";
import { useCopy } from "../i18n";

export type Profile = z.infer<typeof schema>;

export function SummarySections({ summary }: { summary?: Profile }) {
  const t = useCopy();
  const data = t("vi", "en") === "en" && summary?.en ? summary.en : summary;
  const sections = [
    [t("Bài toán & Insight", "Problem & insight"), data?.problem],
    [
      t("Giải pháp & Cách triển khai", "Solution & implementation"),
      data?.solution,
    ],
    [
      t("Điểm mạnh nổi bật (Pros)", "Strengths (Pros)"),
      data?.pros || data?.judgeHighlight,
      "positive",
    ],
    [
      t("Hạn chế cần cải thiện (Cons)", "Areas to improve (Cons)"),
      data?.cons,
      "risk",
    ],
    [t("Bài học cho đội mùa sau", "Lessons for next season"), data?.takeaway],
  ];
  return sections.map(([heading, body, tone], index) => (
    <section className={`project-section ${tone ?? ""}`} key={index}>
      <h3>
        {index + 1}. {heading}
      </h3>
      <p>
        {body?.trim() ||
          t(
            "Bản công bố chưa có nhận xét riêng cho mục này.",
            "No separate comment was published for this section.",
          )}
      </p>
    </section>
  ));
}
