import { useCopy } from "../i18n";

export function FallbackNote({
  result,
}: {
  result?: { mode: string; reason?: string | null };
}) {
  const t = useCopy();
  if (result?.mode !== "manual") return null;
  const temporary =
    /timeout|timed out|unavailable|busy|overloaded|rate limit/i.test(
      result.reason ?? "",
    );
  return (
    <small role="status" className="muted review-source">
      {temporary
        ? t(
            "Đang hiển thị gợi ý tiêu chuẩn — bấm rà lại để cập nhật nhận xét mới nhất.",
            "Showing standard review notes — retry to refresh commentary.",
          )
        : t(
            "Đang hiển thị nhận xét tiêu chuẩn theo thang điểm của vòng.",
            "Showing standard rubric-based review notes.",
          )}
    </small>
  );
}
