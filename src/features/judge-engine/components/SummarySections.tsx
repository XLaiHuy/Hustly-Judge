import type { Profile } from "../caseStudy";
import { useCopy } from "../i18n";
import { StackDiagram3D } from "./StackDiagram3D";
export type { Profile } from "../caseStudy";

export function SummarySections({
  summary,
  screenshot,
}: {
  summary?: Profile | null;
  screenshot?: string;
}) {
  const t = useCopy();
  const data = t("vi", "en") === "en" && summary?.en ? summary.en : summary;
  const sections = [
    [t("Bài toán & Insight", "Problem & insight"), data?.problem, ""],
    [
      t("Giải pháp & Cách triển khai", "Solution & implementation"),
      data?.solution,
      "",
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
    [
      t("Bài học cho đội mùa sau", "Lessons for next season"),
      data?.takeaway,
      "lessons",
    ],
  ] as const;
  return (
    <div className="study">
      {(data?.metrics?.length || screenshot) && (
        <div className="study-overview">
          {screenshot && (
            <img
              alt={t("Ảnh xem trước sản phẩm", "Product preview")}
              src={screenshot}
            />
          )}
          {data?.metrics && (
            <dl>
              {data.metrics.map(({ label, value, note }, i) => (
                <div key={i}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  <dd>{note}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      {data?.stackLayers && <StackDiagram3D layers={data.stackLayers} />}
      <div className="study-sections">
        {sections.map(([heading, body, tone], i) => (
          <section className={"project-section " + tone} key={heading}>
            <h3>
              {i + 1}. {heading}
            </h3>
            {body && typeof body === "object" ? (
              <>
                <p>{body.lead}</p>
                <ul>
                  {body.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p>
                {body?.trim() ||
                  t(
                    "Bản công bố chưa có nhận xét riêng cho mục này.",
                    "No separate comment was published for this section.",
                  )}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
