import { useCopy } from "../i18n";
export function AiModeBadge({
  mode,
  provider,
  reason,
}: {
  mode: string;
  provider: string;
  reason?: string | null;
}) {
  const t = useCopy(),
    live = mode === "live" && provider !== "fallback";
  return (
    <span className={"mode-tag" + (live ? " live" : "")}>
      <i />
      {live
        ? t("AI trực tiếp", "Live AI") +
          " · " +
          (provider === "nvidia" ? "NVIDIA NIM" : "Gemini")
        : t(
            "Chế độ thủ công · Chưa kết nối AI",
            "Manual mode · AI disconnected",
          )}
      {!live && reason && <small>· {t(reason)}</small>}
    </span>
  );
}
