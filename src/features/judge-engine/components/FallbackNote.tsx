import { useCopy } from "../i18n";

export function FallbackNote({
  result,
}: {
  result?: { mode: string; reason?: string | null };
}) {
  const t = useCopy();
  if (
    result?.mode !== "manual" ||
    !["AI timeout", "AI unavailable"].includes(result.reason ?? "")
  )
    return null;
  return (
    <small role="status" className="muted">
      {t(
        "Tạm hiển thị gợi ý dự phòng — bấm rà lại để gọi AI",
        "Showing backup suggestions for now — retry to ask AI.",
      )}
    </small>
  );
}
