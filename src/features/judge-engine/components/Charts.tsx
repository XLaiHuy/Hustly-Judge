import { total, type Rubric } from "../contracts";
const colors: Record<string, string> = {
  "Thực tế": "#34d399",
  "Tầm nhìn": "#fbbf24",
  "Sáng tạo": "#d48266",
  Prototype: "#6ee7b7",
  "Chiến lược": "#34d399",
  "Tài chính": "#fbbf24",
  "Bằng chứng": "#d48266",
  "Hình ảnh": "#34d399",
  "Sản xuất": "#fbbf24",
};

export function ScoreSummary({
  rubric,
  scores,
}: {
  rubric: Rubric;
  scores: number[];
}) {
  const value = Math.round(total(rubric, scores));
  return (
    <>
      <div className="score-summary">
        <div>
          <div className="xs muted">Điểm tạm tính</div>
          <div>
            <span
              className="score-num score-pop"
              id="totalScoreTxt"
              key={value}
              aria-live="polite"
              style={{
                color:
                  value >= 75
                    ? "var(--green)"
                    : value >= 60
                      ? "var(--text)"
                      : "var(--red)",
              }}
            >
              {value}
            </span>{" "}
            <span className="xs dim">/ 100</span>
          </div>
        </div>
        <span className="badge badge-brand mono">Thang 1–5</span>
      </div>
      <div
        className="weighted-track"
        id="weightedTrack"
        role="meter"
        aria-label="Điểm quy đổi"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {rubric.map(({ name, weight }, i) => (
          <div
            className="weighted-seg"
            key={name}
            style={{
              width: (scores[i] / 5) * weight + "%",
              background: colors[name] ?? "#7aa2f7",
            }}
          />
        ))}
      </div>
    </>
  );
}
